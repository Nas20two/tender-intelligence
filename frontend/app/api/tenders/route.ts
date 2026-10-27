import { NextResponse } from 'next/server';
import { searchAusTender } from '@/lib/search-austender';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/tenders — Fetch live tenders from AusTender OCDS API
 *
 * Query params:
 *   q      (string)  Optional keyword search
 *   limit  (number)  Max results (default 20)
 *   days   (number)  Days back to search (default 30)
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const keyword = url.searchParams.get('q') || '';
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20', 10), 50);
    const daysBack = Math.max(1, parseInt(url.searchParams.get('days') || '30', 10) || 30);

    const tenders = await searchAusTender(keyword, daysBack);
    const limited = tenders.slice(0, limit);

    // Calculate category counts from live data
    const categoryCounts: Record<string, number> = {};
    for (const t of limited) {
      const cat = t.Category || 'Services';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    }

    return NextResponse.json({
      total: limited.length,
      tenders: limited,
      categories: categoryCounts,
      source: 'AusTender OCDS API (https://api.tenders.gov.au/ocds)',
      fetched: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[API Tenders] Error:', error.message);
    return NextResponse.json(
      { error: error.message, tenders: [], source: 'AusTender OCDS API' },
      { status: 500 }
    );
  }
}
