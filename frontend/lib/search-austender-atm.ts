/**
 * AusTender ATM (Approach to Market) Open Tender Feed
 *
 * Fetches and parses live open Approaches to Market from AusTender's
 * /atm page via Jina Reader.
 *
 * REUSES the parsing algorithm from client-hunter's AusTenderAtmAdapter
 * (Nas20two/client-hunter → src/adapters/austender-atm.ts). The record
 * detection, field extraction, and candidate shape are preserved.
 *
 * What this provides:
 *   - Open Approaches to Market (ATM) — tenders currently accepting submissions
 *   - Each has a title, agency, category, description, and close date
 *
 * What this does NOT provide:
 *   - Awarded/active contract notices (use GET /api/tenders)
 *   - Full OCDS structured data (ATM page is a human-readable list)
 */

const JINA_BASE = 'https://r.jina.ai/http://www.tenders.gov.au';

/**
 * Shape of an open ATM tender returned by this module.
 */
export interface OpenTender {
  sourceId: string;
  title: string;
  agency: string;
  category: string;
  description: string;
  closeDate: string;
  lastUpdated: string;
  sourceUrl: string;
}

/**
 * Parse the Jina-rendered Markdown of the AusTender /atm page into
 * structured open-tender records.
 *
 * Record detection: each record is delimited by a title line, followed by
 * key:value pairs (Agency, Category, Description, Close Date & Time), and
 * terminated by a "**Last Updated:" marker.
 */
function parseAtmList(text: string, listUrl: string): OpenTender[] {
  const lines = text.split('\n');
  const tenders: OpenTender[] = [];

  const metaPrefixes = [
    '#',
    '*',
    'Title:',
    'URL Source:',
    'Final URL:',
    'Markdown Content:',
    'To access this element',
    'The AusTender Admin site',
    'An Approach to Market',
    'You can search or view',
    '[',
  ];
  const metaExact = new Set(['Search Results', 'Current ATM List']);

  let currentTitle: string | null = null;
  const fields: Record<string, string> = {};
  let currentKey: string | null = null;
  let recordHasAgency = false;

  const isMeta = (line: string): boolean => {
    if (line.startsWith('**Last Updated')) return false;
    if (metaExact.has(line)) return true;
    for (const prefix of metaPrefixes) {
      if (line.startsWith(prefix)) return true;
    }
    return false;
  };

  const flushRecord = (): void => {
    if (currentTitle && recordHasAgency) {
      const sourceId =
        `${fields['Agency']?.slice(0, 20) ?? 'unknown'}-${fields['Close Date & Time'] ?? 'unknown'}-${currentTitle.slice(0, 30)}`
          .replace(/\W+/g, '-')
          .toLowerCase();

      tenders.push({
        sourceId,
        title: currentTitle,
        agency: fields['Agency'] ?? '',
        category: fields['Category'] ?? '',
        description: fields['Description'] ?? '',
        closeDate: fields['Close Date & Time'] ?? '',
        lastUpdated: fields['lastUpdated'] ?? '',
        sourceUrl: listUrl,
      });
    }
  };

  const resetRecord = (): void => {
    currentTitle = null;
    recordHasAgency = false;
    currentKey = null;
    Object.keys(fields).forEach((k) => delete fields[k]);
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (isMeta(line)) continue;

    if (line.startsWith('**Last Updated')) {
      const lastUpdated = line.replace(/^\*\*Last Updated:\*\*/i, '').trim();
      if (lastUpdated) {
        fields['lastUpdated'] = lastUpdated;
      }
      flushRecord();
      resetRecord();
      continue;
    }

    if (line.endsWith(':')) {
      currentKey = line.slice(0, -1).trim();
      continue;
    }

    if (currentKey) {
      const key = currentKey.replace(/\s+/g, ' ').trim();
      fields[key] = line;
      if (key === 'Agency') {
        recordHasAgency = true;
      }
      currentKey = null;
      continue;
    }

    if (!currentTitle) {
      currentTitle = line;
    }
  }

  // Flush final record if file ends without a delimiter
  flushRecord();

  return tenders;
}

/**
 * Fetch open Approaches to Market from AusTender via Jina Reader.
 *
 * @returns A sorted list of open tenders (most recently updated first).
 */
export async function searchAusTenderAtm(): Promise<OpenTender[]> {
  const url = `${JINA_BASE}/atm`;
  console.error(`[AusTender ATM] Fetching: ${url}`);

  const response = await fetch(url, {
    signal: AbortSignal.timeout(30_000),
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; tender-intelligence/1.0)',
    },
  });

  if (!response.ok) {
    throw new Error(`AusTender /atm fetch failed: ${response.status} ${response.statusText}`);
  }

  const text = await response.text();
  const tenders = parseAtmList(text, url);

  // Sort: most recently updated first
  tenders.sort((a, b) => {
    // Items without a lastUpdated sort to end
    if (!a.lastUpdated && !b.lastUpdated) return 0;
    if (!a.lastUpdated) return 1;
    if (!b.lastUpdated) return -1;
    return b.lastUpdated.localeCompare(a.lastUpdated);
  });

  return tenders;
}
