const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(require.resolve('../index.html'), 'utf8');
const bootstrap = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/i)[1];

function resolveInitialTheme(saved, systemDark, storageThrows = false) {
  const root = { dataset: {} };
  const context = {
    document: { documentElement: root },
    window: { matchMedia: () => ({ matches: systemDark }) },
    localStorage: { getItem: () => { if (storageThrows) throw new Error('storage blocked'); return saved; } }
  };
  vm.runInNewContext(bootstrap, context);
  return root.dataset.theme;
}

test('theme startup honors saved preference and otherwise follows the system', () => {
  assert.equal(resolveInitialTheme('light', true), 'light');
  assert.equal(resolveInitialTheme(null, true), 'dark');
  assert.equal(resolveInitialTheme(null, false), 'light');
  assert.equal(resolveInitialTheme(null, true, true), 'dark');
});

test('all application headers expose the theme toggle and both theme tokens', () => {
  assert.equal((html.match(/data-theme-toggle/g) || []).length, 5);
  assert.match(html, /--forest: #174C3C/);
  assert.match(html, /--forest-deep: #10382D/);
  assert.match(html, /:root\[data-theme="dark"\]/);
  assert.match(html, /prefers-reduced-motion: reduce/);
});

test('editorial landing uses the navy palette, responsive menu, and data-backed preview', () => {
  assert.match(html, /--forest: #354FE5/);
  assert.match(html, /--charcoal: #171C2B/);
  assert.match(html, /--off: #F2F0E9/);
  assert.match(html, /--border: #D9D9DF/);
  assert.match(html, /--off: #171C2B/);
  assert.match(html, /--border: #353B4A/);
  assert.match(html, /aria-controls="nav-panel"[^>]*onclick="toggleLandingMenu\(\)"/);
  assert.match(html, /@media \(max-width: 900px\)/);
  assert.match(html, /JAIntelligence\.clusterComplaints\(records\)/);
  assert.match(html, /landing-cluster-preview/);
  assert.match(html, /scroll-margin-top:88px/);
});
