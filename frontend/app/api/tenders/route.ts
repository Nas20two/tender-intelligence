import { NextResponse } from 'next/server';
import { searchAusTenderVerified } from '@/lib/search-austender';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseOptionalNumber(raw: string | null): number | undefined {
  if (!raw || !raw.trim()) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * GET /api/tenders — Live, accuracy-gated Federal AusTender OCDS records
 *
 * Query params:
 *   mode      ('expiring' | 'published')  Default 'expiring' (contractEnd T+150..T+365)
 *   q         (string)  Keyword or exact CN ID (e.g. CN4205063-A1 -> findById)
 *   search    (string)  Alias for q
 *   supplier  (string)  Filter by incumbent supplier name
 *   agency    (string)  Filter by Federal agency name
 *   category  (string)  Filter by procurement category
 *   minValue  (number)  Minimum contract value (AUD)
 *   maxValue  (number)  Maximum contract value (AUD)
 *   fromDays  (number)  Expiring window start in days from today (default 150)
 *   toDays    (number)  Expiring window end in days from today (default 365)
 *   days      (number)  Published mode lookback days (default 30)
 *   maxPages  (number)  OCDS pagination cap (default 4, max 25)
 *   limit     (number)  Max results returned (default 20, max 100)
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const modeParam = url.searchParams.get('mode');
    const mode: 'expiring' | 'published' =
      modeParam === 'published' ? 'published' : 'expiring';

    const q = url.searchParams.get('q') || '';
    const search = url.searchParams.get('search') || '';
    const supplier = url.searchParams.get('supplier') || '';
    const agency = url.searchParams.get('agency') || '';
    const category = url.searchParams.get('category') || '';
    const minValue = parseOptionalNumber(url.searchParams.get('minValue'));
    const maxValue = parseOptionalNumber(url.searchParams.get('maxValue'));
    const fromDays = parseOptionalNumber(url.searchParams.get('fromDays')) ?? 150;
    const toDays = parseOptionalNumber(url.searchParams.get('toDays')) ?? 365;
    const daysBack =
      parseOptionalNumber(url.searchParams.get('daysBack')) ??
      parseOptionalNumber(url.searchParams.get('days')) ??
      30;
    const maxPages = parseOptionalNumber(url.searchParams.get('maxPages')) ?? 10;
    const limit = Math.max(1, Math.min(parseOptionalNumber(url.searchParams.get('limit')) ?? 20, 100));

    const result = await searchAusTenderVerified({
      mode,
      daysBack,
      fromDays,
      toDays,
      maxPages,
      limit,
      filters: {
        q,
        search,
        supplier,
        agency,
        category,
        minValue,
        maxValue,
      },
    });

    const categoryCounts: Record<string, number> = {};
    for (const t of result.tenders) {
      const cat = t.Category || 'Services';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    }

    return NextResponse.json({
      total: result.tenders.length,
      mode: result.mode,
      tenders: result.tenders,
      categories: categoryCounts,
      gateStats: result.gateStats,
      pagination: {
        recordsScanned: result.recordsScanned,
        pagesFetched: result.pages,
        truncated: result.truncated,
        truncatedWindows: result.truncatedWindows,
        coverageNote: result.truncated
          ? `Partial scan: scanned ${result.recordsScanned} OCDS records across ${result.pages} page(s). Window-ordered discovery may omit later records — widen maxPages (up to 50), narrow fromDays/toDays, or pass an exact CN ID in q for direct findById lookup.`
          : `Complete scan: ${result.recordsScanned} OCDS records across ${result.pages} page(s).`,
      },
      appliedFilters: {
        q: q || search || null,
        supplier: supplier || null,
        agency: agency || null,
        category: category || null,
        minValue: minValue ?? null,
        maxValue: maxValue ?? null,
      },
      source: 'AusTender OCDS API (https://api.tenders.gov.au/ocds)',
      fetched: result.fetchedAt,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown AusTender API error';
    console.error('[API Tenders] Error:', message);
    return NextResponse.json(
      { error: message, tenders: [], source: 'AusTender OCDS API' },
      { status: 500 }
    );
  }
}
