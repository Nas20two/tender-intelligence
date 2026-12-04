/**
 * Shared AusTender OCDS API Search Module — backed by `austender-ocds.ts`.
 *
 * Upgraded from single-page `contractPublished` fetch to the two-stage,
 * accuracy-gated OCDS client supporting:
 *   - `contractEnd` (pre-RFT expiring contracts) AND `contractPublished`
 *   - `links.next` pagination with explicit `maxPages` + `truncated` reporting
 *   - Value provenance chain (`awards[].value` -> `contracts[].value` -> `tender.value`)
 *   - Exact CN ID lookup via `findById/<CN_ID>`
 *   - Real filters: `q` / `search`, `supplier`, `agency`, `category`, `minValue`, `maxValue`
 */

import {
  applyAccuracyGate,
  discoverOcdsContracts,
  filterTenderRows,
  formatAud,
  resolveContractById,
  type GateStats,
  type OcdsDateType,
  type TenderFilterOptions,
  type VerifiedTenderRow,
} from './austender-ocds';

export interface LegacyTenderRecord {
  CNID: string;
  Title: string;
  Agency: string;
  Category: string;
  PublishedDate: string;
  PeriodStart: string | null;
  PeriodEnd: string | null;
  DaysRemaining: number | null;
  Value: string;
  ValueAmount: number | null;
  ValueSource: string | null;
  CprDivision: string | null;
  description: string;
  status: string;
  ocid: string;
  sourceUrl: string;
  supplier: string;
  isAmendment: boolean;
}

export interface SearchAusTenderMeta {
  tenders: LegacyTenderRecord[];
  gateStats: GateStats;
  recordsScanned: number;
  pages: number;
  truncated: boolean;
  truncatedWindows: string[];
  mode: 'expiring' | 'published' | 'findById';
  fetchedAt: string;
}

function toLegacyRecord(row: VerifiedTenderRow): LegacyTenderRecord {
  return {
    CNID: row.cnId,
    Title: row.title,
    Agency: row.agency,
    Category: row.category,
    PublishedDate: row.publishedDate || '',
    PeriodStart: row.periodStart,
    PeriodEnd: row.periodEnd,
    DaysRemaining: row.daysRemaining,
    Value: formatAud(row.value, row.currency || 'AUD'),
    ValueAmount: row.value,
    ValueSource: row.valueSource,
    CprDivision: row.cprDivision,
    description: row.description,
    status: row.status,
    ocid: row.ocid,
    sourceUrl: row.sourceUrl,
    supplier: row.supplier,
    isAmendment: row.isAmendment,
  };
}

/**
 * Full-featured AusTender search with provenance, accuracy gate, and honest filters.
 */
export async function searchAusTenderVerified(opts: {
  mode?: 'expiring' | 'published';
  daysBack?: number;
  fromDays?: number;
  toDays?: number;
  maxPages?: number;
  limit?: number;
  filters?: TenderFilterOptions;
} = {}): Promise<SearchAusTenderMeta> {
  const keyword = (opts.filters?.q || opts.filters?.search || '').trim();
  const isDirectCnId = /^cn\d+(-a\d+)?$/i.test(keyword);

  // Fast path: exact CN ID lookup goes directly to Stage 2 `findById/<CN_ID>`
  if (isDirectCnId) {
    const resolved = await resolveContractById(keyword.toUpperCase());
    const rows = resolved ? [resolved] : [];
    const { kept, gateStats } = applyAccuracyGate(rows);
    return {
      tenders: kept.map(toLegacyRecord),
      gateStats,
      recordsScanned: rows.length,
      pages: 1,
      truncated: false,
      truncatedWindows: [],
      mode: 'findById',
      fetchedAt: new Date().toISOString(),
    };
  }

  const mode = opts.mode || 'expiring';
  const now = new Date();
  let dateType: OcdsDateType;
  let from: Date;
  let to: Date;

  if (mode === 'published') {
    const daysBack = Math.max(1, Math.min(opts.daysBack ?? 30, 180));
    dateType = 'contractPublished';
    to = now;
    from = new Date(now.getTime() - daysBack * 86_400_000);
  } else {
    const fromDays = Math.max(1, Math.min(opts.fromDays ?? 150, 730));
    const toDays = Math.max(fromDays + 1, Math.min(opts.toDays ?? 365, 900));
    dateType = 'contractEnd';
    from = new Date(now.getTime() + fromDays * 86_400_000);
    to = new Date(now.getTime() + toDays * 86_400_000);
  }

  const discovered = await discoverOcdsContracts({
    dateType,
    from,
    to,
    chunkDays: mode === 'expiring' ? 14 : 30,
    maxPages: Math.max(1, Math.min(opts.maxPages ?? 10, 50)),
  });

  const { kept, gateStats } = applyAccuracyGate(discovered.rows);
  const filtered = filterTenderRows(kept, opts.filters);

  if (mode === 'expiring') {
    filtered.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  } else {
    filtered.sort((a, b) => {
      const da = a.publishedDate ? new Date(a.publishedDate).getTime() : 0;
      const db = b.publishedDate ? new Date(b.publishedDate).getTime() : 0;
      return db - da;
    });
  }

  const limit = Math.max(1, Math.min(opts.limit ?? 50, 100));
  return {
    tenders: filtered.slice(0, limit).map(toLegacyRecord),
    gateStats,
    recordsScanned: discovered.recordsScanned,
    pages: discovered.pages,
    truncated: discovered.truncated,
    truncatedWindows: discovered.truncatedWindows,
    mode,
    fetchedAt: discovered.fetchedAt,
  };
}

/**
 * Backwards-compatible wrapper for existing callers (`searchAusTender(keyword, daysBack)`).
 */
export async function searchAusTender(
  keyword = '',
  daysBack = 30,
  options: { exactContractId?: boolean; mode?: 'expiring' | 'published' } = {}
): Promise<LegacyTenderRecord[]> {
  const res = await searchAusTenderVerified({
    mode: options.mode || 'published',
    daysBack,
    maxPages: 3,
    limit: 50,
    filters: {
      q: keyword,
      exactContractId: options.exactContractId,
    },
  });
  return res.tenders;
}
