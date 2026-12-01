const test = require('node:test');
const assert = require('node:assert/strict');
require('../intelligence.js');
const engine = globalThis.JAIntelligence;

test('normalizes legacy complaint fields while preserving complaint IDs', () => {
  const result = engine.normalizeComplaint({ id: 'JA-2026-38471', cat: '💧 Water Supply', loc: 'Ward 7', desc: 'No पानी' });
  assert.equal(result.id, 'JA-2026-38471');
  assert.equal(result.location, 'Ward 7');
  assert.equal(result.description, 'No पानी');
  assert.equal(result.synthetic, true);
});

test('clusters recurring English and Hindi service reports by normalized location', () => {
  const reports = [
    { id: 'A1', cat: 'Water Supply', loc: 'Ward 7', title: 'Water pipeline failure', dept: 'Water Dept' },
    { id: 'A2', cat: 'जल आपूर्ति', loc: 'ward-7', title: 'पानी नहीं आ रहा', dept: 'Water Dept' },
    { id: 'A3', cat: 'Roads', loc: 'Ward 7', title: 'Potholes on road', dept: 'PWD' }
  ];
  const clusters = engine.clusterComplaints(reports);
  assert.equal(clusters.length, 1);
  assert.deepEqual(clusters[0].complaintIds, ['A1', 'A2']);
  assert.match(clusters[0].hypothesis, /hypothesis/i);
  assert.ok(clusters[0].evidence.some(item => item.includes('A1, A2')));
});

test('repeat rate counts complaints that belong to repeated clusters', () => {
  const reports = [
    { id: '1', cat: 'Water', loc: 'Sector 4' },
    { id: '2', cat: 'Water', loc: 'Sector 4' },
    { id: '3', cat: 'Roads', loc: 'Sector 9' }
  ];
  assert.equal(engine.repeatRate(reports), 67);
});

test('clusters separate otherwise similar reports assigned to different departments', () => {
  const reports = [
    { id: '1', cat: 'Water Supply', loc: 'Ward 7', dept: 'Water Board' },
    { id: '2', cat: 'Water Supply', loc: 'Ward 7', dept: 'Public Works' }
  ];
  assert.equal(engine.clusterComplaints(reports).length, 0);
});

test('recommendations remain officer controlled and include their evidence', () => {
  const cluster = engine.clusterComplaints([
    { id: '1', cat: 'water', loc: 'A', dept: 'Water Board' },
    { id: '2', cat: 'water', loc: 'A', dept: 'Water Board' }
  ])[0];
  const [recommendation] = engine.recommendations([cluster]);
  assert.equal(recommendation.status, 'Proposed');
  assert.equal(recommendation.department, 'Water Board');
  assert.ok(recommendation.evidence.length > 0);
  assert.match(recommendation.rationale, /No automatic action/);
});

test('interventions validate statuses and keep status history', () => {
  const proposed = { id: 'PA-1', status: 'Proposed', history: [] };
  const updated = engine.upsertIntervention([proposed], { id: 'PA-1', status: 'Implemented' });
  assert.equal(updated[0].status, 'Implemented');
  assert.equal(updated[0].history.length, 1);
  const invalid = engine.upsertIntervention(updated, { id: 'PA-1', status: 'Punish officer' });
  assert.equal(invalid[0].status, 'Implemented');
});

test('demo complaints and interventions persist through the storage adapter', () => {
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => values.get(key) || null,
    setItem: (key, value) => values.set(key, value)
  };
  engine.saveComplaints([{ id: 'JA-2026-38471', cat: 'Water', loc: 'Ward 7', title: 'Supply issue', synthetic: false }]);
  assert.equal(engine.loadComplaints()[0].id, 'JA-2026-38471');
  engine.saveInterventions([{ id: 'PA-1', status: 'Accepted' }]);
  assert.equal(engine.loadInterventions()[0].status, 'Accepted');
  delete globalThis.localStorage;
});

test('malformed LocalStorage JSON and invalid stored complaint records fail closed', () => {
  globalThis.localStorage = { getItem: () => '{not json', setItem() {} };
  assert.deepEqual(engine.loadComplaints(), []);
  assert.deepEqual(engine.loadInterventions(), []);
  globalThis.localStorage = { getItem: () => JSON.stringify([
    { id: 'valid-1', category: 'Water' }, { id: '<img>', category: 'Water' }
  ]), setItem() {} };
  assert.deepEqual(engine.loadComplaints().map(item => item.id), ['valid-1']);
  delete globalThis.localStorage;
});

test('untrusted complaint and locality strings are safely HTML encoded', () => {
  const payload = '<img src=x onerror=alert(1)>';
  assert.equal(engine.escapeHTML(payload), '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(engine.escapeHTML('Delhi " onclick="x'), 'Delhi &quot; onclick=&quot;x');
});

test('before and after result explicitly avoids causal claims', () => {
  const result = engine.beforeAfter([], { createdAt: '2026-01-01T00:00:00.000Z' });
  assert.equal(result.before, 0);
  assert.equal(result.after, 0);
  assert.match(result.note, /does not establish/i);
});

test('before and after counts use the intervention window without claiming causation', () => {
  const result = engine.beforeAfter([
    { id: '1', cat: 'water', loc: 'Ward 7', createdAt: '2026-10-20T00:00:00.000Z' },
    { id: '2', cat: 'water', loc: 'Ward 7', createdAt: '2026-11-20T00:00:00.000Z' }
  ], { location: 'Ward 7', service: 'water', implementedAt: '2026-11-01T00:00:00.000Z' }, 30);
  assert.equal(result.before, 1);
  assert.equal(result.after, 1);
  assert.match(result.note, /does not establish/i);
});
