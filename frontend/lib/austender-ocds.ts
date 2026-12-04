/**
 * AusTender OCDS Two-Stage Engine — nasyhub Tender Intelligence
 *
 * Stage 1 (Discovery):
 *   Queries `findByDates/<dateType>/<from>/<to>` (default `contractEnd` for
 *   pre-RFT expiry intelligence), chunking wide date windows so FY-end cliffs
 *   (e.g., 2027-06-29 with 9,100+ releases) do not overwhelm a single request,
 *   and paginating via `links.next` with explicit `maxPages` + `truncated` reporting.
 *
 * Stage 2 (Resolution & Verification):
 *   Resolves candidate `CN_ID`s (including amendments `-A1`, `-A2`, `-A4`) via
 *   `https://api.tenders.gov.au/ocds/findById/<CN_ID>` where amended contract
 *   values and periods live authoritatively.
 *
 * Value Provenance Chain (never invents a number):
 *   1. `awards[].value` (matching supplier preferred)
 *   2. `contracts[].value`
 *   3. `tender.value`
 *   Amounts are strictly coerced from OCDS string/number fields.
 *
 * Accuracy Gate:
 *   Every emitted client row must carry `cnId`, `ocid`, `supplier`, and a numeric
 *   `value` with `valueSource`. Rejects are counted and reported in `gateStats`,
 *   never silently dropped.
 */

export const AUSTENDER_OCDS_API = 'https://api.tenders.gov.au/ocds';
export const AUSTENDER_USER_AGENT = 'nasyhub-tender-intelligence/2.0 (+https://www.nasyhub.com)';

export const VALID_DATE_TYPES = [
  'contractPublished',
  'contractLastModified',
  'contractStart',
  'contractEnd',
] as const;

export type OcdsDateType = (typeof VALID_DATE_TYPES)[number];
export type ValueSource = 'awards[].value' | 'contracts[].value' | 'tender.value';
export type CprDivision = 'division1' | 'division2';

export interface VerifiedTenderRow {
  // Identity & provenance
  cnId: string;
  ocid: string;
  releaseId: string;
  sourceUrl: string;
  ocdsApi: string;
  verifiedVia: 'discovery' | 'findById';
  fetchedAt: string;

  // Parties
  agency: string;
  supplier: string;
  supplierId: string;
  supplierContractsInSet: number;

  // Content
  title: string;
  description: string;
  category: string;
  isAmendment: boolean;
  amendmentCount: number;
  releaseDate: string | null;

  // Money (never guessed)
  value: number | null;
  currency: string | null;
  valueSource: ValueSource | null;

  // Dates
  periodStart: string | null;
  periodEnd: string | null;
  publishedDate: string | null;
  daysRemaining: number | null;

  // Internal procurement classification (Federal CPR Division 2 threshold)
  cprDivision: CprDivision | null;
  status: string;
}

export interface GateStats {
  total: number;
  kept: number;
  rejected: {
    noCnId: number;
    noOcid: number;
    noSupplier: number;
    noValue: number;
  };
}

export interface RejectedRow {
  cnId: string;
  ocid: string;
  agency: string;
  supplier: string;
  reason: 'noCnId' | 'noOcid' | 'noSupplier' | 'noValue';
}

export interface TenderFilterOptions {
  q?: string;
  search?: string;
  supplier?: string;
  agency?: string;
  category?: string;
  minValue?: number;
  maxValue?: number;
  exactContractId?: boolean;
}

export interface DiscoveryResult {
  rows: VerifiedTenderRow[];
  recordsScanned: number;
  pages: number;
  windowsScanned: number;
  truncated: boolean;
  truncatedWindows: string[];
  fetchedAt: string;
}

const FEDERAL_CPR_DIV2_NON_CORP_AUD = 80_000;
const FEDERAL_CPR_DIV2_CONSTRUCTION_AUD = 7_500_000;

function formatOcdsIso(d: Date | string): string {
  return new Date(d).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function cleanText(s: unknown): string {
  return typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '';
}

function isNumericRef(s: string): boolean {
  return /^\d{4,}$/.test(s.trim());
}

export function buildFindByIdUrl(cnId: string): string {
  return `${AUSTENDER_OCDS_API}/findById/${encodeURIComponent(cnId.trim())}`;
}

/**
 * Coerce OCDS monetary amounts cleanly — AusTender returns both numbers and numeric strings.
 */
export function toAmount(v: unknown): number | null {
  if (v == null) return null;
  const raw = typeof v === 'object' && v !== null && 'amount' in v
    ? (v as { amount?: unknown }).amount
    : v;
  if (raw == null || raw === '') return null;
  const n = typeof raw === 'number'
    ? raw
    : Number(String(raw).replace(/[$,\s]/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * Split a date range into bounded windows so FY-end cliffs (e.g. 2027-06-29)
 * are fetched in manageable chunks.
 */
export function chunkDateRange(from: Date | string, to: Date | string, chunkDays = 7): Array<[Date, Date]> {
  const safeDays = Math.max(1, Math.floor(chunkDays));
  const out: Array<[Date, Date]> = [];
  let start = new Date(from);
  const end = new Date(to);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
    return out;
  }

  const stepMs = safeDays * 86_400_000;
  while (start < end) {
    const next = new Date(Math.min(start.getTime() + stepMs, end.getTime()));
    out.push([new Date(start), new Date(next)]);
    start = next;
  }
  return out;
}

/**
 * Infer a procurement category when OCDS mainProcurementCategory is absent.
 */
export function inferCategory(title: string, desc: string, agency: string): string {
  const t = `${title} ${desc}`.toLowerCase();
  const a = agency.toLowerCase();

  if (/\b(health|medical|hospital|aged care|nursing|pharmaceutical|mental health|ambulance|disability)\b/.test(t)) return 'Health';
  if (/\b(education|school|university|tafe|student|curriculum|vocational|training)\b/.test(t)) return 'Education';
  if (/\b(ict |information technology|software|cloud|cyber|digital|data |telecomm|hardware|computer|api |platform|network|ai |machine learning)\b/.test(t)) {
    return 'Information and Communications Technology';
  }
  if (/\b(construction|building|infrastructure|civil |road |bridge |engineer|renovation|highway)\b/.test(t)) return 'Works';
  if (/\b(transport|logistics|fleet|bus|rail|shipping|aviation|warehouse|freight)\b/.test(t)) return 'Transport';
  if (/\b(energy|renewable|solar|environment|sustainability|water |waste|emissions)\b/.test(t)) return 'Energy';
  if (/\b(goods|supplies|equipment|machinery|furniture|supply of)\b/.test(t)) return 'Goods';
  if (/\b(consult|advisory|legal|financial|audit|hr |strategy|assessment|evaluation|review|monitoring)\b/.test(t)) return 'Services';

  if (/\b(defence|defense|military|armed|border force|asd|home affairs)\b/.test(a)) return 'Defence';
  if (/\b(health|hospital|medical)\b/.test(a)) return 'Health';
  if (/\b(education|training|school)\b/.test(a)) return 'Education';
  if (/\b(transport|infrastructure|road)\b/.test(a)) return 'Transport';

  return 'Services';
}

/**
 * Internal CPR Division classification (Federal non-corporate baseline).
 * Used silently for pre-RFT procurement pathway tagging.
 */
export function classifyFederalCprDivision(valueAud: number | null, category: string): CprDivision | null {
  if (valueAud == null) return null;
  const isWorks = category.toLowerCase().includes('works') || category.toLowerCase().includes('construction');
  const threshold = isWorks ? FEDERAL_CPR_DIV2_CONSTRUCTION_AUD : FEDERAL_CPR_DIV2_NON_CORP_AUD;
  return valueAud >= threshold ? 'division2' : 'division1';
}

function pickSupplier(release: any): { name: string; id: string; count: number } {
  const parties: any[] = release?.parties || [];
  const byRole = parties.filter((p) => Array.isArray(p?.roles) && p.roles.includes('supplier'));
  const awardSuppliers = (release?.awards || []).flatMap((a: any) => a?.suppliers || []);
  const chosen = awardSuppliers[0] || byRole[0] || null;
  return {
    name: cleanText(chosen?.name),
    id: cleanText(chosen?.id),
    count: Math.max(awardSuppliers.length, byRole.length),
  };
}

function pickAgency(release: any): string {
  const parties: any[] = release?.parties || [];
  const p = parties.find((x) => Array.isArray(x?.roles) && x.roles.includes('procuringEntity'));
  return cleanText(p?.name) || cleanText(release?.buyer?.name) || '';
}

/**
 * Value resolution chain with explicit provenance.
 * Order: awards[].value (matching supplier first) -> contracts[].value -> tender.value
 */
export function resolveValue(
  release: any,
  supplierId?: string
): { value: number | null; currency: string | null; valueSource: ValueSource | null } {
  const awards: any[] = release?.awards || [];
  const matching = awards.filter((a) =>
    (a?.suppliers || []).some((s: any) => (supplierId ? s?.id === supplierId : true))
  );
  const orderedAwards = [...matching, ...awards.filter((a) => !matching.includes(a))];

  for (const a of orderedAwards) {
    const amount = toAmount(a?.value);
    if (amount != null) {
      return {
        value: amount,
        currency: cleanText(a?.value?.currency) || 'AUD',
        valueSource: 'awards[].value',
      };
    }
  }

  for (const c of release?.contracts || []) {
    const amount = toAmount(c?.value);
    if (amount != null) {
      return {
        value: amount,
        currency: cleanText(c?.value?.currency) || 'AUD',
        valueSource: 'contracts[].value',
      };
    }
  }

  const tenderAmount = toAmount(release?.tender?.value);
  if (tenderAmount != null) {
    return {
      value: tenderAmount,
      currency: cleanText(release?.tender?.value?.currency) || 'AUD',
      valueSource: 'tender.value',
    };
  }

  return { value: null, currency: null, valueSource: null };
}

function pickPeriod(release: any): { start: string | null; end: string | null } {
  const c = (release?.contracts || [])[0];
  const a = (release?.awards || [])[0];
  const start = c?.period?.startDate || a?.period?.startDate || release?.tender?.contractPeriod?.startDate || null;
  const end = c?.period?.endDate || a?.period?.endDate || release?.tender?.contractPeriod?.endDate || null;
  return { start, end };
}

/**
 * Normalize one OCDS release into a canonical, auditable row.
 */
export function normalizeOcdsRelease(
  release: any,
  opts: { fetchedAt?: string; verifiedVia?: 'discovery' | 'findById'; fallbackCnId?: string } = {}
): VerifiedTenderRow {
  const fetchedAt = opts.fetchedAt || new Date().toISOString();
  const verifiedVia = opts.verifiedVia || 'discovery';
  const supplier = pickSupplier(release);
  const contract = (release?.contracts || [])[0] || {};
  const tender = release?.tender || {};
  const { start, end } = pickPeriod(release);

  const cnId = cleanText(contract?.id) || cleanText(opts.fallbackCnId) || '';
  const ocid = cleanText(release?.ocid);
  const agency = pickAgency(release);

  const rawTitle = cleanText(contract?.title) || cleanText(contract?.description) || cleanText(tender?.title) || 'Government Contract';
  const description = cleanText(contract?.description) || cleanText(tender?.description) || '';
  const title = isNumericRef(rawTitle) && description ? description : rawTitle;

  const rawCategory = cleanText(tender?.mainProcurementCategory);
  const category = rawCategory || inferCategory(title, description, agency);

  const { value, currency, valueSource } = resolveValue(release, supplier.id);
  const daysRemaining = end
    ? Math.round((new Date(end).getTime() - Date.now()) / 86_400_000)
    : null;

  const contractAmendments = Array.isArray(contract?.amendments) ? contract.amendments.length : 0;
  const suffixMatch = cnId.match(/-A(\d+)$/i);
  const suffixNum = suffixMatch ? parseInt(suffixMatch[1], 10) : 0;
  const tags: string[] = Array.isArray(release?.tag) ? release.tag : [];
  const hasAmendmentTag = tags.some((t) => String(t).toLowerCase().includes('amendment'));
  const amendmentCount = Math.max(contractAmendments, suffixNum, hasAmendmentTag ? 1 : 0);
  const releaseDate = cleanText(release?.date) || null;

  return {
    cnId,
    ocid,
    releaseId: cleanText(release?.id),
    sourceUrl: cnId ? buildFindByIdUrl(cnId) : '',
    ocdsApi: AUSTENDER_OCDS_API,
    verifiedVia,
    fetchedAt,

    agency,
    supplier: supplier.name,
    supplierId: supplier.id,
    supplierContractsInSet: supplier.count,

    title,
    description,
    category,
    isAmendment: amendmentCount > 0 || /-A\d+$/i.test(cnId),
    amendmentCount,
    releaseDate,

    value,
    currency,
    valueSource,

    periodStart: start,
    periodEnd: end,
    publishedDate: contract?.dateSigned || release?.date || null,
    daysRemaining: Number.isFinite(daysRemaining) ? daysRemaining : null,

    cprDivision: classifyFederalCprDivision(value, category),
    status: cleanText(contract?.status) || cleanText(tender?.status) || 'active',
  };
}

/**
 * Accuracy Gate: every emitted client row must carry cnId, ocid, supplier,
 * and a numeric value with recorded provenance. Rejects are counted, never silent.
 */
export function applyAccuracyGate(rows: VerifiedTenderRow[]): {
  kept: VerifiedTenderRow[];
  rejected: RejectedRow[];
  gateStats: GateStats;
} {
  const gateStats: GateStats = {
    total: rows.length,
    kept: 0,
    rejected: {
      noCnId: 0,
      noOcid: 0,
      noSupplier: 0,
      noValue: 0,
    },
  };
  const kept: VerifiedTenderRow[] = [];
  const rejected: RejectedRow[] = [];

  for (const row of rows) {
    if (!row.cnId) {
      gateStats.rejected.noCnId++;
      rejected.push({ cnId: row.cnId, ocid: row.ocid, agency: row.agency, supplier: row.supplier, reason: 'noCnId' });
      continue;
    }
    if (!row.ocid) {
      gateStats.rejected.noOcid++;
      rejected.push({ cnId: row.cnId, ocid: row.ocid, agency: row.agency, supplier: row.supplier, reason: 'noOcid' });
      continue;
    }
    if (!row.supplier) {
      gateStats.rejected.noSupplier++;
      rejected.push({ cnId: row.cnId, ocid: row.ocid, agency: row.agency, supplier: row.supplier, reason: 'noSupplier' });
      continue;
    }
    if (row.value == null || !row.valueSource) {
      gateStats.rejected.noValue++;
      rejected.push({ cnId: row.cnId, ocid: row.ocid, agency: row.agency, supplier: row.supplier, reason: 'noValue' });
      continue;
    }
    gateStats.kept++;
    kept.push(row);
  }

  return { kept, rejected, gateStats };
}

/**
 * Expand common procurement keyword variants (e.g., "cybersecurity" <-> "cyber security" <-> "cyber")
 * so spaced/unspaced compound terms never miss real AusTender records.
 */
export function expandKeywordVariants(keyword: string): string[] {
  const k = cleanText(keyword).toLowerCase();
  if (!k) return [];
  if (k === 'cyber' || k === 'cybersecurity' || k === 'cyber security') {
    return ['cybersecurity', 'cyber security', 'cyber'];
  }
  const variants = new Set<string>([k]);
  if (k.includes(' ')) {
    variants.add(k.replace(/\s+/g, ''));
  }
  return Array.from(variants);
}

/**
 * Filter normalized rows using honest, explicit query parameters:
 * `q` / `search`, `supplier`, `agency`, `category`, `minValue`, `maxValue`.
 */
export function filterTenderRows(
  rows: VerifiedTenderRow[],
  filters: TenderFilterOptions = {}
): VerifiedTenderRow[] {
  const keyword = cleanText(filters.q || filters.search || '').toLowerCase();
  const keywordVariants = expandKeywordVariants(keyword);
  const supplierTerm = cleanText(filters.supplier || '').toLowerCase();
  const agencyTerm = cleanText(filters.agency || '').toLowerCase();
  const categoryTerm = cleanText(filters.category || '').toLowerCase();
  const isContractId = Boolean(
    filters.exactContractId || (keyword && /^cn\d+(-a\d+)?$/i.test(keyword))
  );

  return rows.filter((row) => {
    if (keyword) {
      const cnLower = row.cnId.toLowerCase();
      if (isContractId) {
        if (cnLower !== keyword && !cnLower.startsWith(`${keyword}-`)) return false;
      } else {
        const hay = `${cnLower} ${row.ocid.toLowerCase()} ${row.title.toLowerCase()} ${row.description.toLowerCase()} ${row.agency.toLowerCase()} ${row.supplier.toLowerCase()} ${row.category.toLowerCase()}`;
        if (!keywordVariants.some((v) => hay.includes(v))) return false;
      }
    }

    if (supplierTerm && !row.supplier.toLowerCase().includes(supplierTerm)) {
      return false;
    }

    if (agencyTerm && !row.agency.toLowerCase().includes(agencyTerm)) {
      return false;
    }

    if (categoryTerm && !row.category.toLowerCase().includes(categoryTerm)) {
      return false;
    }

    if (typeof filters.minValue === 'number' && Number.isFinite(filters.minValue)) {
      if (row.value == null || row.value < filters.minValue) return false;
    }

    if (typeof filters.maxValue === 'number' && Number.isFinite(filters.maxValue)) {
      if (row.value == null || row.value > filters.maxValue) return false;
    }

    return true;
  });
}

async function fetchJsonWithRetry(
  url: string,
  { timeoutMs = 20_000, retries = 2 }: { timeoutMs?: number; retries?: number } = {}
): Promise<any> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': AUSTENDER_USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        throw new Error(`AusTender OCDS HTTP ${res.status} ${res.statusText} (${url})`);
      }
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (attempt === retries) break;
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

/**
 * Canonical base CN ID (strips `-A1`, `-A2`, `-A4` amendment suffix) for deduplication.
 */
export function getBaseCnId(cnId: string): string {
  return cleanText(cnId).replace(/-A\d+$/i, '').toUpperCase();
}

/**
 * Canonical recency comparator — ONE rule shared by both discovery (`findByDates`)
 * and exact resolution (`findById`):
 *   1. Higher `amendmentCount` (e.g. `-A4` > `-A1` > base) wins
 *   2. Newer `releaseDate` timestamp wins (handles downward value amendments cleanly)
 *   3. Row with a resolved monetary `value` beats `null` on ties
 */
export function isMoreRecentRow(candidate: VerifiedTenderRow, existing: VerifiedTenderRow): boolean {
  if (candidate.amendmentCount !== existing.amendmentCount) {
    return candidate.amendmentCount > existing.amendmentCount;
  }
  const candTs = candidate.releaseDate ? Date.parse(candidate.releaseDate) : 0;
  const existTs = existing.releaseDate ? Date.parse(existing.releaseDate) : 0;
  if (Number.isFinite(candTs) && Number.isFinite(existTs) && candTs !== existTs) {
    return candTs > existTs;
  }
  if (candidate.value != null && existing.value == null) return true;
  return false;
}

/**
 * Pick the single authoritative latest release from an OCDS `releases[]` array.
 */
export function selectLatestNormalizedRow(
  releases: any[],
  opts: { fetchedAt?: string; verifiedVia?: 'discovery' | 'findById'; fallbackCnId?: string } = {}
): VerifiedTenderRow | null {
  if (!Array.isArray(releases) || releases.length === 0) return null;
  let best: VerifiedTenderRow | null = null;
  for (const rel of releases) {
    const row = normalizeOcdsRelease(rel, opts);
    if (!best || isMoreRecentRow(row, best)) {
      best = row;
    }
  }
  return best;
}

/**
 * Stage 1 (Discovery): Fetch paginated releases across chunked date windows.
 * Deduplicates per base CN ID using the canonical `isMoreRecentRow` rule.
 */
export async function discoverOcdsContracts(opts: {
  dateType: OcdsDateType;
  from: Date | string;
  to: Date | string;
  chunkDays?: number;
  maxPages?: number;
  timeoutMs?: number;
}): Promise<DiscoveryResult> {
  if (!VALID_DATE_TYPES.includes(opts.dateType)) {
    throw new Error(`Invalid dateType "${opts.dateType}". Must be one of: ${VALID_DATE_TYPES.join(', ')}`);
  }

  const maxPages = Math.max(1, Math.min(opts.maxPages ?? 5, 200));
  const chunkDays = opts.chunkDays ?? 14;
  const windows = chunkDateRange(opts.from, opts.to, chunkDays);
  const fetchedAt = new Date().toISOString();

  const deduped = new Map<string, VerifiedTenderRow>();
  let totalPages = 0;
  let recordsScanned = 0;
  let truncated = false;
  const truncatedWindows: string[] = [];

  for (const [wStart, wEnd] of windows) {
    if (totalPages >= maxPages) {
      truncated = true;
      truncatedWindows.push(`${wStart.toISOString().slice(0, 10)} (global maxPages ${maxPages})`);
      break;
    }

    let url: string | null = `${AUSTENDER_OCDS_API}/findByDates/${opts.dateType}/${formatOcdsIso(wStart)}/${formatOcdsIso(wEnd)}`;
    while (url && totalPages < maxPages) {
      const payload = await fetchJsonWithRetry(url, { timeoutMs: opts.timeoutMs ?? 15_000 });
      const releases: any[] = payload?.releases || [];
      totalPages++;
      recordsScanned += releases.length;

      for (const rel of releases) {
        const row = normalizeOcdsRelease(rel, { fetchedAt, verifiedVia: 'discovery' });
        const key = getBaseCnId(row.cnId) || row.ocid;
        if (!key) continue;
        const prev = deduped.get(key);
        if (!prev || isMoreRecentRow(row, prev)) {
          deduped.set(key, row);
        }
      }

      const nextUrl: string | null = payload?.links?.next || null;
      if (nextUrl && totalPages >= maxPages) {
        truncated = true;
        truncatedWindows.push(`${wStart.toISOString().slice(0, 10)} (hit page cap ${maxPages})`);
        break;
      }
      url = nextUrl && nextUrl !== url ? nextUrl : null;
    }
  }

  return {
    rows: Array.from(deduped.values()),
    recordsScanned,
    pages: totalPages,
    windowsScanned: windows.length,
    truncated,
    truncatedWindows,
    fetchedAt,
  };
}

/**
 * Stage 2 (Resolution): Authoritatively resolve a single CN ID (including
 * amendments like `-A1`/`-A4`) via `https://api.tenders.gov.au/ocds/findById/<CN_ID>`.
 * Uses `selectLatestNormalizedRow` so multi-release payloads (base + amendments)
 * emit the exact same latest-amendment value as Stage 1 discovery.
 */
export async function resolveContractById(
  cnId: string,
  { timeoutMs = 15_000 }: { timeoutMs?: number } = {}
): Promise<VerifiedTenderRow | null> {
  const cleanId = cleanText(cnId);
  if (!cleanId) return null;

  const url = buildFindByIdUrl(cleanId);
  const payload = await fetchJsonWithRetry(url, { timeoutMs });
  const releases: any[] = payload?.releases || [];
  if (releases.length === 0) return null;

  return selectLatestNormalizedRow(releases, {
    fetchedAt: new Date().toISOString(),
    verifiedVia: 'findById',
    fallbackCnId: cleanId,
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatAud(value: number | null, currency = 'AUD'): string {
  if (value == null) return 'Not specified';
  const formatted = value.toLocaleString('en-AU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return currency === 'AUD' ? `A$${formatted}` : `${currency} ${formatted}`;
}

/**
 * Render a consulting-grade, 100% nasyhub-branded HTML report where every row
 * carries its clickable `findById/<CN_ID>` link and explicit value provenance.
 */
export function renderNasyhubReportHtml(opts: {
  title: string;
  subtitle: string;
  rows: VerifiedTenderRow[];
  gateStats: GateStats;
  generatedAt: string;
}): string {
  const totalValue = opts.rows.reduce((sum, r) => sum + (r.value ?? 0), 0);
  const rowsHtml = opts.rows
    .map(
      (r, idx) => `
      <tr>
        <td class="num">${idx + 1}</td>
        <td class="cn"><a href="${escapeHtml(r.sourceUrl)}">${escapeHtml(r.cnId)}</a></td>
        <td class="b">${escapeHtml(r.agency)}</td>
        <td>${escapeHtml(r.supplier)}</td>
        <td>${escapeHtml(r.title)}</td>
        <td class="num b">${escapeHtml(formatAud(r.value, r.currency || 'AUD'))}</td>
        <td class="num">${escapeHtml((r.periodEnd || '').slice(0, 10) || 'N/A')}</td>
        <td class="meta">${escapeHtml(r.valueSource || '')}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(opts.title)} — nasyhub Tender Intelligence</title>
<style>
  @page { size: A4; margin: 12mm 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 16px; background: #fff; color: #0f172a; font-family: -apple-system, "Helvetica Neue", Arial, sans-serif; font-size: 9.2pt; line-height: 1.4; }
  a { color: #0e7490; text-decoration: none; font-weight: 600; }
  a:hover { text-decoration: underline; }
  .head { border-bottom: 3px solid #0e7490; padding-bottom: 8px; margin-bottom: 12px; }
  .brand { font-size: 16pt; font-weight: 800; letter-spacing: -0.3px; }
  .brand span { color: #0e7490; }
  .sub { font-size: 8.6pt; color: #475569; margin-top: 3px; }
  table { width: 100%; border-collapse: collapse; font-size: 7.8pt; margin-top: 8px; }
  th { background: #f1f5f9; color: #0f172a; text-align: left; padding: 5px; border-bottom: 1.5px solid #cbd5e1; font-weight: 700; }
  td { padding: 4.5px 5px; border-bottom: 1px solid #e2e8f0; color: #475569; vertical-align: top; }
  td.num, th.num { text-align: right; white-space: nowrap; }
  td.cn { white-space: nowrap; font-family: "SF Mono", Menlo, monospace; font-size: 7.3pt; }
  td.b { color: #0f172a; font-weight: 600; }
  td.meta { font-family: "SF Mono", Menlo, monospace; font-size: 7pt; color: #64748b; }
  .foot { margin-top: 12px; padding-top: 8px; border-top: 1px solid #e2e8f0; font-size: 8pt; color: #475569; }
</style>
</head>
<body>
  <div class="head">
    <div class="brand">nasy<span>hub</span> — ${escapeHtml(opts.title)}</div>
    <div class="sub">${escapeHtml(opts.subtitle)} &nbsp;·&nbsp; <b>${opts.rows.length} verified contracts</b> &nbsp;·&nbsp; <b>${escapeHtml(formatAud(totalValue))} total</b> &nbsp;·&nbsp; Gate: ${opts.gateStats.kept}/${opts.gateStats.total} kept (${opts.gateStats.rejected.noValue} missing value, ${opts.gateStats.rejected.noSupplier} missing supplier)</div>
  </div>
  <table>
    <thead>
      <tr>
        <th class="num">#</th>
        <th>CN ID (Live)</th>
        <th>Agency</th>
        <th>Incumbent Supplier</th>
        <th>Scope / Reference</th>
        <th class="num">Value (AUD)</th>
        <th class="num">Expires</th>
        <th>Value Source</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="foot">
    <b>nasyhub</b> · AusTender OCDS API (Federal Government, public domain) · Generated ${escapeHtml(opts.generatedAt)} · www.nasyhub.com
  </div>
</body>
</html>`;
}
