import { NextResponse } from 'next/server';
import { searchAusTenderAtm } from '@/lib/search-austender-atm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/tenders/open — Fetch live open Approaches to Market from AusTender
 *
 * Returns tenders currently accepting submissions, parsed from the
 * AusTender /atm page via Jina Reader. This is the complement to
 * GET /api/tenders which returns awarded/active contract notices.
 *
 * Query params:
 *   q      (string)  Optional keyword filter (matches title, agency, category)
 *   limit  (number)  Max results (default 50)
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const keyword = url.searchParams.get('q') || '';
    const limit = Math.min(
      parseInt(url.searchParams.get('limit') || '50', 10),
      100
    );

    const tenders = await searchAusTenderAtm();

    // Apply keyword filter if present
    let filtered = tenders;
    if (keyword && keyword.trim()) {
      const searchTerm = keyword.toLowerCase().trim();
      filtered = tenders.filter(
        (t) =>
          t.title.toLowerCase().includes(searchTerm) ||
          t.agency.toLowerCase().includes(searchTerm) ||
          t.category.toLowerCase().includes(searchTerm) ||
          (t.description && t.description.toLowerCase().includes(searchTerm))
      );
    }

    const limited = filtered.slice(0, limit);

    // Calculate category counts
    const categoryCounts: Record<string, number> = {};
    for (const t of limited) {
      const cat = t.category || 'Uncategorised';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    }

    return NextResponse.json({
      total: limited.length,
      tenders: limited,
      categories: categoryCounts,
      source: 'AusTender ATM via Jina Reader (https://r.jina.ai/http://www.tenders.gov.au/atm)',
      fetched: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[API Tenders Open] Error:', error.message);
    return NextResponse.json(
      {
        error: error.message,
        tenders: [],
        source: 'AusTender ATM via Jina Reader',
      },
      { status: 500 }
    );
  }
}
