/**
 * Shared AusTender OCDS API Search Module
 *
 * Single source of truth for fetching and parsing Australian Government
 * tenders from the AusTender OCDS API (Contract Notices).
 *
 * Data source: https://api.tenders.gov.au/ocds
 * Format: Open Contracting Data Standard (OCDS)
 * Type: Contract Notices (awarded contracts published by federal agencies)
 *
 * Note: The OCDS API publishes awarded Contract Notices, not open Approaches
 * to Market (ATM). These are real, live records of government procurement
 * showing who was awarded what contract, the value, and the agency.
 */

// AusTender OCDS API - Public, free, no auth required
const AUSTENDER_API = 'https://api.tenders.gov.au/ocds';

/**
 * Format a Date to the OCDS API format (ISO 8601 without milliseconds).
 */
function formatDate(d: Date): string {
  return d.toISOString().split('.')[0] + 'Z';
}

/**
 * Search AusTender for recently published contract notices.
 *
 * @param keyword   - Optional keyword to filter results by.
 * @param daysBack  - How many days back to search (default 30).
 * @param options   - { exactContractId: boolean }
 * @returns Array of parsed tender objects.
 */
export async function searchAusTender(
  keyword = '',
  daysBack = 30,
  options: { exactContractId?: boolean } = {}
): Promise<any[]> {
  const { exactContractId = false } = options;

  // Calculate date range using millisecond arithmetic (handles month boundaries)
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - daysBack * 24 * 60 * 60 * 1000);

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
        ? `$${parseFloat(contract.value.amount).toLocaleString('en-AU')} ${contract.value.currency || 'AUD'}`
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
    const isContractId = exactContractId || (searchTerm.startsWith('cn') && /^cn\d+$/i.test(searchTerm));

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

  // Sort by most recent first
  tenders.sort((a: any, b: any) => {
    const da = a.PublishedDate ? new Date(a.PublishedDate).getTime() : 0;
    const db = b.PublishedDate ? new Date(b.PublishedDate).getTime() : 0;
    return db - da;
  });

  return tenders.slice(0, 50);
}
