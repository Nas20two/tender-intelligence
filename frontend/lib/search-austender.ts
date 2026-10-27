/**
 * Shared AusTender OCDS API Search Module
 *
 * Fetches and parses Australian Government contract notices from the
 * AusTender OCDS API (https://api.tenders.gov.au/ocds).
 *
 * What this API provides:
 *   - Contract Notices (awarded contracts published by federal agencies)
 *   - Published under the Open Contracting Data Standard (OCDS)
 *   - Public, free, no auth required
 *
 * What it does NOT provide:
 *   - Open Approaches to Market (ATM) — those require login on AusTender
 *   - State/territory procurement data (separate portals)
 *   - Future closing dates (contract notices are awarded/active contracts)
 */

const AUSTENDER_API = 'https://api.tenders.gov.au/ocds';

function fmtDate(d: Date): string {
  return d.toISOString().split('.')[0] + 'Z';
}

/** True if a string is a numeric reference ID (not a human-readable title) */
function isNumericRef(s: string): boolean {
  return /^\d{4,}$/.test(s.trim());
}

/**
 * Infer a procurement category from title + description + agency.
 * Description keywords take priority over agency, so "Software Support"
 * for Defence gets "Information and Communications Technology", not "Defence".
 * Falls back to 'Services'.
 */
function inferCategory(title: string, desc: string, agency: string): string {
  const t = `${title} ${desc}`.toLowerCase();
  const a = agency.toLowerCase();

  // First: check description/title for specific work type
  if (/\b(health|medical|hospital|aged care|nursing|pharmaceutical|mental health|ambulance|disability)\b/.test(t)) return 'Health';
  if (/\b(education|school|university|tafe|student|curriculum|vocational|training)\b/.test(t)) return 'Education';
  if (/\b(ict |information technology|software|cloud|cyber|digital|data |telecomm|hardware|computer|api |platform|network|ai |machine learning)\b/.test(t)) return 'Information and Communications Technology';
  if (/\b(construction|building|infrastructure|civil |road |bridge |engineer|renovation|highway)\b/.test(t)) return 'Works';
  if (/\b(transport|logistics|fleet|bus|rail|shipping|aviation|warehouse|freight)\b/.test(t)) return 'Transport';
  if (/\b(energy|renewable|solar|environment|sustainability|water |waste|emissions)\b/.test(t)) return 'Energy';
  if (/\b(goods|supplies|equipment|machinery|furniture|supply of|hardware)\b/.test(t)) return 'Goods';
  if (/\b(consult|advisory|legal|financial|audit|hr |strategy|assessment|evaluation|review|monitoring)\b/.test(t)) return 'Services';

  // Second: check agency for broad category
  if (/\b(defence|defense|military|armed|border force|asd|home affairs)\b/.test(a)) return 'Defence';
  if (/\b(health|hospital|medical)\b/.test(a)) return 'Health';
  if (/\b(education|training|school)\b/.test(a)) return 'Education';
  if (/\b(transport|infrastructure|road)\b/.test(a)) return 'Transport';
  if (/\b(defence|defense)\b/.test(a)) return 'Defence';

  return 'Services';
}

/**
 * Search AusTender for recently published contract notices.
 */
export async function searchAusTender(
  keyword = '',
  daysBack = 30,
  options: { exactContractId?: boolean } = {}
): Promise<any[]> {
  const { exactContractId = false } = options;
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - daysBack * 24 * 60 * 60 * 1000);
  const url = `${AUSTENDER_API}/findByDates/contractPublished/${fmtDate(startDate)}/${fmtDate(endDate)}`;

  console.error(`[AusTender] Fetching: ${url}`);

  // Timeout so a hung AusTender request cannot stall SSR or the API route.
  // (Verified 2026-10-27: endpoint needs no auth key, but CloudFront can be slow;
  // without this the page render would hang indefinitely on upstream failure.)
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15_000),
    headers: { 'User-Agent': 'tender-intelligence/1.0' },
  });
  if (!response.ok) {
    throw new Error(`AusTender API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const releases = data.releases || [];

  let tenders = releases.map((release: any) => {
    const tenderInfo = release.tender || {};
    const contracts = release.contracts || [];
    const contract = contracts[0] || {};
    const parties = release.parties || [];

    const supplier = parties.find((p: any) => p.roles?.includes('supplier'));
    const procuringEntity = parties.find((p: any) => p.roles?.includes('procuringEntity'));

    // Prefer descriptive title over numeric reference
    const rawTitle = contract.title || contract.description || tenderInfo.title || 'Government Contract';
    const desc = contract.description || tenderInfo.description || '';
    const title = isNumericRef(rawTitle) && desc ? desc : rawTitle;

    const agency = procuringEntity?.name || release.buyer?.name || 'Australian Government';

    // Use OCDS category when available; infer otherwise
    const rawCategory = tenderInfo.mainProcurementCategory || '';
    const category = rawCategory || inferCategory(title, desc, agency);

    // Format monetary value
    let valueStr = 'Not specified';
    if (contract.value?.amount) {
      const amt = contract.value.amount;
      const formatted = Number(amt).toLocaleString('en-AU', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });
      valueStr = `$${formatted} ${contract.value.currency || 'AUD'}`;
    }

    return {
      CNID: contract.id || release.ocid || 'UNKNOWN',
      Title: title,
      Agency: agency,
      Category: category,
      PublishedDate: contract.dateSigned || release.date,
      Value: valueStr,
      description: desc,
      status: contract.status || tenderInfo.status || 'active',
      ocid: release.ocid,
      supplier: supplier?.name || '',
    };
  });

  // Filter by keyword
  if (keyword && keyword.trim()) {
    const searchTerm = keyword.toLowerCase().trim();
    const isContractId = exactContractId || (searchTerm.startsWith('cn') && /^cn\d+$/i.test(searchTerm));

    tenders = tenders.filter((t: any) => {
      const cnidLower = t.CNID.toLowerCase();
      if (isContractId) return cnidLower === searchTerm;
      return (
        cnidLower.includes(searchTerm) ||
        t.Title.toLowerCase().includes(searchTerm) ||
        t.Agency.toLowerCase().includes(searchTerm) ||
        t.Category.toLowerCase().includes(searchTerm) ||
        (t.description && t.description.toLowerCase().includes(searchTerm)) ||
        (t.supplier && t.supplier.toLowerCase().includes(searchTerm))
      );
    });
  }

  // Sort: most recent first
  tenders.sort((a: any, b: any) => {
    const da = a.PublishedDate ? new Date(a.PublishedDate).getTime() : 0;
    const db = b.PublishedDate ? new Date(b.PublishedDate).getTime() : 0;
    return db - da;
  });

  return tenders.slice(0, 50);
}
