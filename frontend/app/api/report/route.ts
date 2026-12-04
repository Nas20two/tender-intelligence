import { NextResponse } from 'next/server';
import {
  applyAccuracyGate,
  discoverOcdsContracts,
  filterTenderRows,
  renderNasyhubReportHtml,
  resolveContractById,
  type VerifiedTenderRow,
} from '@/lib/austender-ocds';
import { checkRateLimit, getRateLimitKey } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/report — Generate a 100% accuracy-gated, nasyhub-branded slice report.
 *
 * Body:
 *   cnIds?: string[]        Explicit CN IDs (resolved via Stage 2 `findById/<CN_ID>`)
 *   title?: string          Report heading
 *   subtitle?: string       Report subtitle
 *   fromDays?: number       Discovery mode start (default 150)
 *   toDays?: number         Discovery mode end (default 365)
 *   q?: string              Optional keyword filter
 *   supplier?: string       Optional supplier filter
 *   agency?: string         Optional agency filter
 *   minValue?: number       Optional minimum AUD value
 *   maxRows?: number        Max rows (default 25, max 50)
 *   format?: 'json' | 'html' (default 'json')
 */
export async function POST(req: Request) {
  try {
    const rateKey = getRateLimitKey(req);
    const { allowed } = checkRateLimit(rateKey, { maxRequests: 10, windowMs: 60_000 });
    if (!allowed) {
      return NextResponse.json({ error: 'Too many requests. Try again in a minute.' }, { status: 429 });
    }

    const body = await req.json();
    const format: 'json' | 'html' = body?.format === 'html' ? 'html' : 'json';
    const title = typeof body?.title === 'string' && body.title.trim()
      ? body.title.trim()
      : 'Federal AusTender Pre-RFT Slice';
    const subtitle = typeof body?.subtitle === 'string' && body.subtitle.trim()
      ? body.subtitle.trim()
      : 'Live-verified against api.tenders.gov.au/ocds/findById/<CN_ID>';
    const maxRows = Math.max(1, Math.min(Number(body?.maxRows) || 25, 50));

    let rawRows: VerifiedTenderRow[] = [];
    const unresolvedCnIds: string[] = [];

    if (Array.isArray(body?.cnIds) && body.cnIds.length > 0) {
      const requestedIds: string[] = body.cnIds
        .map((id: unknown) => (typeof id === 'string' ? id.trim() : ''))
        .filter(Boolean)
        .slice(0, 50);

      for (const cnId of requestedIds) {
        try {
          const resolved = await resolveContractById(cnId);
          if (resolved) {
            rawRows.push(resolved);
          } else {
            unresolvedCnIds.push(cnId);
          }
        } catch {
          unresolvedCnIds.push(cnId);
        }
      }
    } else {
      const fromDays = Math.max(1, Math.min(Number(body?.fromDays) || 150, 730));
      const toDays = Math.max(fromDays + 1, Math.min(Number(body?.toDays) || 365, 900));
      const now = new Date();
      const discovered = await discoverOcdsContracts({
        dateType: 'contractEnd',
        from: new Date(now.getTime() + fromDays * 86_400_000),
        to: new Date(now.getTime() + toDays * 86_400_000),
        chunkDays: 14,
        maxPages: 6,
      });
      rawRows = discovered.rows;
    }

    const { kept, rejected, gateStats } = applyAccuracyGate(rawRows);
    const filtered = filterTenderRows(kept, {
      q: typeof body?.q === 'string' ? body.q : undefined,
      supplier: typeof body?.supplier === 'string' ? body.supplier : undefined,
      agency: typeof body?.agency === 'string' ? body.agency : undefined,
      minValue: typeof body?.minValue === 'number' ? body.minValue : undefined,
      maxValue: typeof body?.maxValue === 'number' ? body.maxValue : undefined,
    });

    filtered.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    const finalRows = filtered.slice(0, maxRows);
    const generatedAt = new Date().toISOString();

    if (format === 'html') {
      const html = renderNasyhubReportHtml({
        title,
        subtitle,
        rows: finalRows,
        gateStats,
        generatedAt,
      });
      return new NextResponse(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }

    const totalValueAud = finalRows.reduce((sum, r) => sum + (r.value ?? 0), 0);
    return NextResponse.json({
      brand: 'nasyhub',
      title,
      subtitle,
      generatedAt,
      totalContracts: finalRows.length,
      totalValueAud,
      gateStats,
      unresolvedCnIds,
      rejectedSample: rejected.slice(0, 20),
      rows: finalRows,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Report generation failed';
    console.error('[API Report] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
