import { NextResponse } from 'next/server';
import { searchAusTenderVerified, type LegacyTenderRecord } from '@/lib/search-austender';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MCP_SERVER_URL = process.env.MCP_SERVER_URL;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = typeof body?.message === 'string' ? body.message : '';
    const userMessage = message.toLowerCase().trim();
    let searchKeyword = '';

    const normalizedMessage = userMessage.replace(/\s/g, '');
    const isContractId = /^cn\d+(-a\d+)?$/i.test(normalizedMessage);

    if (isContractId) {
      searchKeyword = normalizedMessage.toUpperCase();
    } else if (userMessage.includes('cyber')) searchKeyword = 'cybersecurity';
    else if (userMessage.includes('cloud')) searchKeyword = 'cloud';
    else if (userMessage.includes('health')) searchKeyword = 'health';
    else if (userMessage.includes('infrastructure')) searchKeyword = 'infrastructure';
    else if (userMessage.includes('consult')) searchKeyword = 'consulting';
    else if (userMessage.includes('software')) searchKeyword = 'software';
    else if (userMessage.includes('it ')) searchKeyword = 'IT';
    else if (
      userMessage === 'find all tenders' ||
      userMessage === 'show all' ||
      userMessage === 'all tenders'
    ) {
      searchKeyword = '';
    } else {
      searchKeyword = userMessage;
    }

    let tenders: LegacyTenderRecord[] = [];
    let recordsScanned = 0;
    let pagesFetched = 0;
    let truncated = false;
    let usedMcp = false;

    if (MCP_SERVER_URL) {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (process.env.MCP_AUTH_TOKEN) {
          headers['Authorization'] = `Bearer ${process.env.MCP_AUTH_TOKEN}`;
        }
        const mcpResponse = await fetch(`${MCP_SERVER_URL}/api/search`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ keyword: searchKeyword, daysBack: 30 }),
          signal: AbortSignal.timeout(10_000),
        });

        if (mcpResponse.ok) {
          const mcpData = await mcpResponse.json();
          if (mcpData.success && Array.isArray(mcpData.tenders) && mcpData.tenders.length > 0) {
            tenders = mcpData.tenders;
            recordsScanned = tenders.length;
            pagesFetched = 1;
            usedMcp = true;
          }
        }
      } catch {
        // Fall through to direct verified OCDS engine
      }
    }

    if (!usedMcp) {
      const result = await searchAusTenderVerified({
        mode: 'published',
        daysBack: 30,
        maxPages: 25,
        limit: 50,
        filters: { q: searchKeyword },
      });
      tenders = result.tenders;
      recordsScanned = result.recordsScanned;
      pagesFetched = result.pages;
      truncated = result.truncated;
    }

    const coverageTag = truncated
      ? `partial scan: ${recordsScanned.toLocaleString('en-AU')} OCDS records across ${pagesFetched} pages of the 30-day window`
      : `complete scan: ${recordsScanned.toLocaleString('en-AU')} OCDS records across ${pagesFetched} page(s)`;

    let agentResponse = '';
    let rawData: LegacyTenderRecord | null = null;

    if (tenders.length > 0) {
      const topTender = tenders[0];
      rawData = topTender;
      const previewList = tenders
        .slice(0, 5)
        .map(
          (t) =>
            `- **${t.CNID}** — ${t.Title} (${t.Agency} · ${t.Value || 'Value N/A'})`
        )
        .join('\n');

      agentResponse = `Found **${tenders.length}** matching Federal contract${tenders.length > 1 ? 's' : ''} (${coverageTag}).\n\n${previewList}\n\n${
        tenders.length > 5 ? `*Showing top 5 of ${tenders.length} matches.* ` : ''
      }${
        truncated
          ? 'Note: this 30-day window has additional pages beyond the scan cap; use an exact CN ID (e.g. `CN4205063-A1`) for direct `findById` lookup. '
          : ''
      }Details for **${topTender.CNID}** are loaded in the **Context Panel**.`;
    } else if (truncated) {
      agentResponse = `Scanned the most recent **${recordsScanned.toLocaleString('en-AU')} OCDS records** (${pagesFetched} pages — **partial** 30-day window) and found **0 matches** for "${searchKeyword || 'any'}" within that slice.\n\nBecause the 30-day AusTender window contains additional pages beyond this scan cap, matching contracts may exist outside the scanned slice. Try a broader term (e.g. "cyber", "cloud", "consulting") or enter an exact CN ID (e.g. \`CN4205063-A1\`) for a direct \`findById\` lookup.`;
    } else {
      agentResponse = `Scanned all **${recordsScanned.toLocaleString('en-AU')} OCDS records** (${pagesFetched} page(s)) in the last 30 days and found 0 verified matches for "${searchKeyword || 'any'}".\n\nTry a broader keyword (e.g. "cyber", "cloud", "consulting") or an exact CN ID (e.g. \`CN4205063-A1\`).`;
    }

    return NextResponse.json({
      role: 'assistant',
      content: agentResponse,
      rawData,
      allTenders: tenders,
      pagination: {
        recordsScanned,
        pagesFetched,
        truncated,
      },
      steps: [
        { id: '1', status: 'complete', label: `Parsed query (${searchKeyword || 'all'})` },
        { id: '2', status: 'complete', label: usedMcp ? 'Connected to MCP server' : 'Connected to AusTender OCDS API' },
        {
          id: '3',
          status: 'complete',
          label: `Scanned ${recordsScanned.toLocaleString('en-AU')} OCDS records (${pagesFetched}p${truncated ? ' — partial' : ''}) · ${tenders.length} match${tenders.length === 1 ? '' : 'es'}`,
        },
        { id: '4', status: 'complete', label: 'Formatted verified summary' },
      ],
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unexpected search error';
    console.error('[API Chat] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
