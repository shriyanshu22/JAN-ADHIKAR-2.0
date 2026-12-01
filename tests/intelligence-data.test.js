const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
require('../intelligence.js');

test('bundled sample records normalize into recurring intelligence clusters', () => {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
  const match = html.match(/const AREA_ISSUES\s*=\s*(\{[\s\S]*?\n\s*\});/);
  assert.ok(match, 'AREA_ISSUES data block should remain present');
  const context = {};
  vm.runInNewContext(`globalThis.data = ${match[1]}`, context);
  const records = [];
  for (const [state, group] of Object.entries(context.data)) {
    for (const [area, issues] of Object.entries(group.areas)) {
      for (const issue of issues) records.push(globalThis.JAIntelligence.normalizeComplaint({
        ...issue, location: area, district: state, synthetic: true,
        createdAt: new Date(issue.date).toISOString()
      }));
    }
  }
  records.push(...globalThis.JAIntelligence.SYNTHETIC_REPEAT_FIXTURES.map(record => globalThis.JAIntelligence.normalizeComplaint(record)));
  assert.ok(records.length > 30);
  assert.ok(records.every(record => record.synthetic));
  assert.ok(globalThis.JAIntelligence.clusterComplaints(records).length > 0);
});

test('untrusted markup is escaped and malformed record IDs are rejected', () => {
  assert.equal(globalThis.JAIntelligence.escapeHTML('<img onerror="x">'), '&lt;img onerror=&quot;x&quot;&gt;');
  assert.equal(globalThis.JAIntelligence.normalizeComplaint({ id: '<svg onload=x>' }), null);
});

function loadInstalledDataset() {
  const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
  const match = html.match(/const AREA_ISSUES\s*=\s*(\{[\s\S]*?\n\s*\});/);
  assert.ok(match, 'AREA_ISSUES data block should remain present');
  const context = { JAIntelligence: globalThis.JAIntelligence };
  vm.runInNewContext(`globalThis.data = ${match[1]}`, context);
  const originalRecords = globalThis.JAIntelligence.recordsFromAreaIssues(context.data);
  const originalIds = originalRecords.map(record => record.id);
  const duplicateIds = originalIds.filter((id, index) => originalIds.indexOf(id) !== index);
  const report = globalThis.JAIntelligence.installSyntheticCityRecords(context.data);
  return { records: globalThis.JAIntelligence.recordsFromAreaIssues(context.data), report, originalRecords, duplicateIds };
}

test('all existing and generated grievance IDs are unique and stable', () => {
  const { records, report, originalRecords, duplicateIds } = loadInstalledDataset();
  assert.equal(originalRecords.length, 171, 'audit covers all 171 bundled source records');
  assert.equal(new Set(duplicateIds).size, 7, 'seven duplicate IDs were present in the source data');
  const ids = records.map(record => record.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(records.length, 246);
  assert.equal(report.cityRecords, 72);
  assert.equal(records.filter(record => record.legacyId).length, 7);
  const secondLoad = loadInstalledDataset().records.map(record => record.id);
  assert.deepEqual(ids, secondLoad);
});

test('city filters match exact normalized city names and never fall back to another city', () => {
  const { records } = loadInstalledDataset();
  const filter = globalThis.JAIntelligence.filterComplaints;
  const pune = filter(records, { city: '  PUNE  ' });
  assert.ok(pune.length > 0);
  assert.ok(pune.every(record => record.city === 'Pune'));
  assert.equal(filter(records, { city: 'unavailable city' }).length, 0);
  assert.equal(filter(records, { city: 'Pun' }).length, 0);
  assert.equal(filter(records, { city: 'New Pune' }).length, 0);
});

test('combined city and category filters preserve city boundaries and dashboard counts', () => {
  const { records } = loadInstalledDataset();
  const engine = globalThis.JAIntelligence;
  const puneWater = engine.filterComplaints(records, { city: 'Pune', category: '💧 Water Supply' });
  assert.ok(puneWater.length > 0);
  assert.ok(puneWater.every(record => record.city === 'Pune' && record.category === '💧 Water Supply'));
  const delhi = engine.filterComplaints(records, { city: ' Delhi ' });
  assert.ok(delhi.length > 0);
  assert.ok(delhi.every(record => record.city === 'Delhi'));
  assert.equal(engine.filterComplaints(records, { city: 'Pune', category: 'Unavailable' }).length, 0);
  const pune = engine.filterComplaints(records, { city: 'Pune' });
  const categoryCounts = [...new Set(pune.map(record => record.category))]
    .reduce((sum, category) => sum + engine.filterComplaints(records, { city: 'Pune', category }).length, 0);
  assert.equal(categoryCounts, pune.length);
});
