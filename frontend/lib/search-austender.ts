/**
 * Shared AusTender OCDS API Search Module
 *
 * Single source of truth for fetching and parsing Australian Government
 * tenders from the AusTender OCDS API.
 *
 * All three callers (mcp-server.js, mcp-server-http.js, chat/route.ts)
 * should use this module instead of duplicating the fetch + parse logic.
 *
 * @module search-austender
 */

// AusTender OCDS API - Public, free, no auth required
const AUSTENDER_API = 'https://api.tenders.gov.au/ocds';

/**
 * Format a Date to the OCDS API format (ISO 8601 without milliseconds).
 * @param {Date} date
 * @returns {string}
 */
function formatDate(date: Date) {
  return date.toISOString().split('.')[0] + 'Z';
}

/**
 * Search AusTender for recently published contract notices.
 *
 * @param {string}  [keyword='']     - Optional keyword to filter results by.
 * @param {number}  [daysBack=30]    - How many days back to search.
 * @param {object}  [options={}]
 * @param {boolean} [options.exactContractId=false] - If true, treat keyword as exact CNID match.
 * @returns {Promise<Array<object>>} - Array of parsed tender objects.
 */
export async function searchAusTender(keyword = '', daysBack = 30, options: { exactContractId?: boolean } = {}) {
  const { exactContractId = false } = options;

  // Calculate date range
  const endDate = new Date();
  const startDate = new Date(endDate);
  startDate.setDate(endDate.getDate() - daysBack);

  const startDateStr = formatDate(startDate);
  const endDateStr = formatDate(endDate);

  const url = `${AUSTENDER_API}/findByDates/contractPublished/${startDateStr}/${endDateStr}`;

  console.error(`[AusTender] Fetching: ${url}`);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`AusTender API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const releases = data.releases || [];

  // Parse releases into a flat tender list
  let tenders = releases.map((release: any) => {
    const tender = release.tender || {};
    const contracts = release.contracts || [];
    const contract = contracts[0] || {};
    const awards = release.awards || [];
    const award = awards[0] || {};
    const parties = release.parties || [];

    const supplier = parties.find((p: any) => p.roles?.includes('supplier'));
    const procuringEntity = parties.find((p: any) => p.roles?.includes('procuringEntity'));

    return {
      CNID: contract.id || release.ocid || 'UNKNOWN',
      Title: contract.title || contract.description || tender.title || 'Government Contract',
      Agency: procuringEntity?.name || release.buyer?.name || 'Australian Government',
      Category: tender.mainProcurementCategory || 'Services',
      PublishedDate: contract.dateSigned || release.date,
      Value: contract.value?.amount
        ? `$${parseFloat(contract.value.amount).toLocaleString()} ${contract.value.currency}`
        : 'Not specified',
      description: contract.description || tender.description || '',
      status: contract.status || tender.status || 'active',
      ocid: release.ocid,
      supplier: supplier?.name || '',
    };
  });

  // Filter by keyword
  if (keyword && keyword.trim()) {
    const searchTerm = keyword.toLowerCase().trim();
    const isContractId = exactContractId || (searchTerm.startsWith('cn') && /^cn\d+$/.test(searchTerm));

    tenders = tenders.filter((t: any) => {
      const cnidLower = t.CNID.toLowerCase();
      if (isContractId) {
        return cnidLower === searchTerm;
      }
      return (
        cnidLower.includes(searchTerm) ||
        t.Title.toLowerCase().includes(searchTerm) ||
        t.Agency.toLowerCase().includes(searchTerm) ||
        t.Category.toLowerCase().includes(searchTerm) ||
        (t.description && t.description.toLowerCase().includes(searchTerm))
      );
    });
  }

  return tenders.slice(0, 10);
}