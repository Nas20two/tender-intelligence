#!/usr/bin/env node
/**
 * Deterministic unit tests for the upgraded AusTender OCDS core (`frontend/lib/austender-ocds.ts`).
 * Run with Node 22+: `node --experimental-strip-types scripts/test-austender-core.mjs`
 */
import assert from 'node:assert/strict';
import {
  applyAccuracyGate,
  buildFindByIdUrl,
  chunkDateRange,
  classifyFederalCprDivision,
  filterTenderRows,
  getBaseCnId,
  isMoreRecentRow,
  normalizeOcdsRelease,
  renderNasyhubReportHtml,
  resolveValue,
  selectLatestNormalizedRow,
  toAmount,
} from '../frontend/lib/austender-ocds.ts';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

console.log('Running AusTender OCDS core tests...');

test('toAmount coerces OCDS numeric strings, formatted strings, numbers, and rejects invalid', () => {
  assert.equal(toAmount('1478508.00'), 1478508);
  assert.equal(toAmount({ amount: '902,000' }), 902000);
  assert.equal(toAmount(342904), 342904);
  assert.equal(toAmount(null), null);
  assert.equal(toAmount(''), null);
  assert.equal(toAmount(-5), null);
});

test('chunkDateRange splits FY-end windows cleanly', () => {
  const chunks = chunkDateRange('2027-06-01T00:00:00Z', '2027-06-30T00:00:00Z', 7);
  assert.equal(chunks.length, 5);
  assert.equal(chunks[0][0].toISOString(), '2027-06-01T00:00:00.000Z');
  assert.equal(chunks[4][1].toISOString(), '2027-06-30T00:00:00.000Z');
});

test('resolveValue follows awards[].value -> contracts[].value -> tender.value with provenance', () => {
  const fromAward = resolveValue({
    awards: [{ suppliers: [{ id: 'S1' }], value: { amount: '902000', currency: 'AUD' } }],
    contracts: [{ value: { amount: '800000' } }],
  }, 'S1');
  assert.deepEqual(fromAward, { value: 902000, currency: 'AUD', valueSource: 'awards[].value' });

  const fromContract = resolveValue({
    awards: [{ suppliers: [{ id: 'S1' }] }],
    contracts: [{ value: { amount: '1478508', currency: 'AUD' } }],
  }, 'S1');
  assert.deepEqual(fromContract, { value: 1478508, currency: 'AUD', valueSource: 'contracts[].value' });

  const fromTender = resolveValue({
    awards: [],
    contracts: [],
    tender: { value: { amount: '342904', currency: 'AUD' } },
  });
  assert.deepEqual(fromTender, { value: 342904, currency: 'AUD', valueSource: 'tender.value' });

  const missing = resolveValue({ awards: [], contracts: [], tender: {} });
  assert.deepEqual(missing, { value: null, currency: null, valueSource: null });
});

test('normalizeOcdsRelease builds findById URL, detects amendments, and tags CPR division', () => {
  const row = normalizeOcdsRelease({
    ocid: 'ocds-b5fd17-CN4205063-A1',
    id: 'rel-1',
    buyer: { name: 'Department of Defence' },
    parties: [
      { id: 'P1', name: 'Department of Defence', roles: ['procuringEntity'] },
      { id: 'S1', name: 'FENNEK GROUP PTY LTD', roles: ['supplier'] },
    ],
    awards: [{ suppliers: [{ id: 'S1', name: 'FENNEK GROUP PTY LTD' }] }],
    contracts: [{
      id: 'CN4205063-A1',
      title: 'Modernisation and Integration Services',
      value: { amount: '902000', currency: 'AUD' },
      period: { startDate: '2025-07-01T00:00:00Z', endDate: '2027-06-29T00:00:00Z' },
      status: 'active',
    }],
    tender: { mainProcurementCategory: 'Services' },
  }, { verifiedVia: 'findById' });

  assert.equal(row.cnId, 'CN4205063-A1');
  assert.equal(row.sourceUrl, buildFindByIdUrl('CN4205063-A1'));
  assert.equal(row.isAmendment, true);
  assert.equal(row.value, 902000);
  assert.equal(row.valueSource, 'contracts[].value');
  assert.equal(row.cprDivision, 'division2');
  assert.equal(classifyFederalCprDivision(50000, 'Services'), 'division1');
});

test('applyAccuracyGate counts rejects transparently and keeps only fully verified rows', () => {
  const valid = normalizeOcdsRelease({
    ocid: 'ocds-1',
    buyer: { name: 'NACC' },
    parties: [{ id: 'S1', name: 'Slalom Australia Pty Ltd', roles: ['supplier'] }],
    contracts: [{ id: 'CN4291946', title: 'Advisory', value: { amount: 1132835 } }],
  });
  const missingVal = normalizeOcdsRelease({
    ocid: 'ocds-2',
    buyer: { name: 'Defence' },
    parties: [{ id: 'S2', name: 'NoVal Pty Ltd', roles: ['supplier'] }],
    contracts: [{ id: 'CN999', title: 'Missing Value' }],
  });
  const missingSupplier = normalizeOcdsRelease({
    ocid: 'ocds-3',
    buyer: { name: 'APRA' },
    contracts: [{ id: 'CN888', title: 'Missing Supplier', value: { amount: 250000 } }],
  });

  const { kept, rejected, gateStats } = applyAccuracyGate([valid, missingVal, missingSupplier]);
  assert.equal(kept.length, 1);
  assert.equal(rejected.length, 2);
  assert.equal(gateStats.total, 3);
  assert.equal(gateStats.kept, 1);
  assert.equal(gateStats.rejected.noValue, 1);
  assert.equal(gateStats.rejected.noSupplier, 1);
});

test('filterTenderRows supports q, search alias, supplier, agency, and minValue honestly', () => {
  const r1 = normalizeOcdsRelease({
    ocid: 'ocds-1',
    buyer: { name: 'Department of Defence' },
    parties: [{ id: 'S1', name: 'FENNEK GROUP PTY LTD', roles: ['supplier'] }],
    contracts: [{ id: 'CN4205063-A1', title: 'Modernisation', value: { amount: 902000 } }],
  });
  const r2 = normalizeOcdsRelease({
    ocid: 'ocds-2',
    buyer: { name: 'IP Australia' },
    parties: [{ id: 'S2', name: 'CLEARED PTY LTD', roles: ['supplier'] }],
    contracts: [{ id: 'CN4292108', title: 'ML Engineer', value: { amount: 319686 } }],
  });

  assert.equal(filterTenderRows([r1, r2], { supplier: 'Fennek' }).length, 1);
  assert.equal(filterTenderRows([r1, r2], { search: 'Modernisation' }).length, 1);
  assert.equal(filterTenderRows([r1, r2], { agency: 'IP Australia' }).length, 1);
  assert.equal(filterTenderRows([r1, r2], { minValue: 500000 }).length, 1);
  assert.equal(filterTenderRows([r1, r2], { q: 'CN4205063-A1' }).length, 1);

  const cyberSpaced = normalizeOcdsRelease({
    ocid: 'ocds-3',
    buyer: { name: 'eSafety' },
    parties: [{ id: 'S3', name: 'Cyber Co', roles: ['supplier'] }],
    contracts: [{ id: 'CN4288178', title: 'Cyber Security Advisory', value: { amount: 150000 } }],
  });
  assert.equal(filterTenderRows([cyberSpaced], { q: 'cybersecurity' }).length, 1);
});

test('renderNasyhubReportHtml enforces nasyhub-only branding and clickable findById links', () => {
  const row = normalizeOcdsRelease({
    ocid: 'ocds-1',
    buyer: { name: 'Department of Defence' },
    parties: [{ id: 'S1', name: 'FENNEK GROUP PTY LTD', roles: ['supplier'] }],
    contracts: [{
      id: 'CN4205063-A1',
      title: 'Modernisation and Integration Services',
      value: { amount: 902000 },
      period: { endDate: '2027-06-29T00:00:00Z' },
    }],
  });
  const { kept, gateStats } = applyAccuracyGate([row]);
  const html = renderNasyhubReportHtml({
    title: 'Federal Consulting Slice',
    subtitle: 'Live-verified AusTender sample',
    rows: kept,
    gateStats,
    generatedAt: '2026-12-04T00:00:00Z',
  });

  assert.ok(html.includes('nasy<span>hub</span>'));
  assert.ok(html.includes('https://api.tenders.gov.au/ocds/findById/CN4205063-A1'));
  assert.ok(html.includes('contracts[].value'));
  assert.equal(/zeroth/i.test(html), false, 'Report HTML must never contain Zeroth+1 branding');
});

test('CN3877165 regression: discovery dedupe and findById emit identical latest-amendment value + valueSource', () => {
  // Exact 2-release structure returned by api.tenders.gov.au/ocds/findById/CN3877165
  const baseRelease = {
    ocid: 'prod-e7b0546b3fe642ce90b252aadb2da301',
    id: 'prod-e7b0546b3fe642ce90b252aadb2da301-base',
    date: '2022-05-26T05:09:25Z',
    tag: ['contract'],
    buyer: { name: 'Services Australia' },
    parties: [
      { id: 'P1', name: 'Services Australia', roles: ['procuringEntity'] },
      { id: 'S1', name: 'Consulting Co Pty Ltd', roles: ['supplier'] },
    ],
    awards: [{ id: 'CN3877165-aw', suppliers: [{ id: 'S1', name: 'Consulting Co Pty Ltd' }] }],
    contracts: [{
      id: 'CN3877165',
      title: 'Consulting Services',
      status: 'active',
      value: { amount: '10589131.00', currency: 'AUD' },
      period: { startDate: '2022-05-08T14:00:00Z', endDate: '2027-05-21T14:00:00Z' },
      amendments: [],
    }],
  };

  const amendedRelease = {
    ...baseRelease,
    id: 'prod-e7b0546b3fe642ce90b252aadb2da301-amend1',
    date: '2026-07-20T02:41:40Z',
    tag: ['contractAmendment'],
    contracts: [{
      ...baseRelease.contracts[0],
      value: { amount: '13080691.25', currency: 'AUD' },
      amendments: [{ date: '2026-07-20T02:41:40Z', id: '1' }],
    }],
  };

  // Path 1: findById multi-release resolution (base first, amendment second)
  const fromFindById = selectLatestNormalizedRow([baseRelease, amendedRelease], { verifiedVia: 'findById' });
  // Path 2: discovery dedupe (both orders: base->amend AND amend->base)
  const rowBase = normalizeOcdsRelease(baseRelease, { verifiedVia: 'discovery' });
  const rowAmend = normalizeOcdsRelease(amendedRelease, { verifiedVia: 'discovery' });
  const discoveryOrderA = isMoreRecentRow(rowAmend, rowBase) ? rowAmend : rowBase;
  const discoveryOrderB = isMoreRecentRow(rowBase, rowAmend) ? rowBase : rowAmend;

  assert.equal(getBaseCnId('CN3877165-A1'), 'CN3877165');
  assert.equal(fromFindById.value, 13080691.25);
  assert.equal(fromFindById.valueSource, 'contracts[].value');
  assert.equal(discoveryOrderA.value, fromFindById.value);
  assert.equal(discoveryOrderA.valueSource, fromFindById.valueSource);
  assert.equal(discoveryOrderB.value, fromFindById.value);
  assert.equal(discoveryOrderB.valueSource, fromFindById.valueSource);

  // Downward amendment: newer amendment with LOWER value must still win over older higher value
  const downwardAmend = {
    ...amendedRelease,
    date: '2026-09-01T00:00:00Z',
    contracts: [{
      ...amendedRelease.contracts[0],
      value: { amount: '9500000.00', currency: 'AUD' },
      amendments: [{ id: '1' }, { id: '2' }],
    }],
  };
  const latestDownward = selectLatestNormalizedRow([baseRelease, amendedRelease, downwardAmend]);
  assert.equal(latestDownward.value, 9500000);
});

console.log(`\nAll ${passed} tests passed.`);
