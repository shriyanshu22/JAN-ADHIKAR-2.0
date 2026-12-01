const test = require('node:test');
const assert = require('node:assert/strict');
require('../intelligence.js');

test('command centre renders clusters and persists officer intervention decisions', () => {
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
  globalThis.window = globalThis;
  const themeButtons = [{ attributes: {}, setAttribute(name, value) { this.attributes[name] = value; }, innerHTML: '' }];
  globalThis.AREA_ISSUES = { 'Test District': { areas: { 'Ward 7': [
    { id: 'JA-1', cat: 'Water Supply', title: 'Pipeline failure', status: 'Pending', date: '02 May 2026', dept: 'Water Board' },
    { id: 'JA-2', cat: 'Water Supply', title: 'No water supply', status: 'Pending', date: '03 May 2026', dept: 'Water Board' }
  ] } } };
  globalThis.filedComplaints = {};
  globalThis.renderAdminDashboard = () => {};
  globalThis.renderAdminTable = () => {};
  globalThis.renderOfficerList = () => {};
  const elements = new Map();
  globalThis.document = { documentElement: { dataset: { theme: 'light' } }, querySelectorAll: selector => selector === '[data-theme-toggle]' ? themeButtons : [], addEventListener() {}, getElementById: id => {
    if (!elements.has(id)) elements.set(id, { innerHTML: '' });
    return elements.get(id);
  } };
  require('../intelligence-ui.js');
  assert.equal(document.documentElement.dataset.theme, 'light');
  globalThis.toggleTheme();
  assert.equal(document.documentElement.dataset.theme, 'dark');
  assert.equal(themeButtons[0].attributes['aria-pressed'], 'true');
  assert.equal(storage.get('janAdhikar.theme'), 'dark');
  globalThis.toggleTheme();
  assert.equal(document.documentElement.dataset.theme, 'light');
  globalThis.refreshIntelligenceCenter();
  assert.match(elements.get('intelligence-clusters').innerHTML, /Hypothesis/);
  globalThis.filedComplaints['JA-999'] = { id: 'JA-999', cat: 'Water Supply', loc: '<img src=x onerror=alert(1)>', title: '<script>bad()</script>', desc: 'unsafe text', createdAt: '2026-05-25T00:00:00.000Z', status: 'Filed' };
  globalThis.refreshIntelligenceCenter();
  assert.match(elements.get('intelligence-hotspots').innerHTML, /&lt;img/);
  assert.doesNotMatch(elements.get('intelligence-hotspots').innerHTML, /<img/);
  const intervention = globalThis.JAIntelligence.loadInterventions()[0];
  assert.ok(intervention);
  globalThis.setInterventionStatus(intervention.id, 'Implemented');
  assert.equal(globalThis.JAIntelligence.loadInterventions()[0].status, 'Implemented');
  delete globalThis.localStorage;
  delete globalThis.document;
  delete globalThis.AREA_ISSUES;
  delete globalThis.filedComplaints;
  delete globalThis.window;
});
