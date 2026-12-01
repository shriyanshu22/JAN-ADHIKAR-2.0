(function () {
  'use strict';
  const engine = window.JAIntelligence;
  const esc = engine.escapeHTML;
  let activeFilters = { city: '', category: '' };

  function applyTheme(theme, persist) {
    const selected = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = selected;
    if (persist) {
      try { localStorage.setItem('janAdhikar.theme', selected); } catch (_) { /* Theme remains active for this page. */ }
    }
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      const dark = selected === 'dark';
      button.setAttribute('aria-pressed', dark ? 'true' : 'false');
      button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      button.innerHTML = dark ? '◐ <span>Light mode</span>' : '◐ <span>Dark mode</span>';
    });
  }
  window.toggleTheme = function () {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
  };
  applyTheme(document.documentElement.dataset.theme, false);

  document.querySelectorAll('.form-group').forEach(group => {
    const label = group.querySelector('label');
    const control = group.querySelector('input, select, textarea');
    if (label && control && control.id) label.htmlFor = control.id;
  });
  document.querySelectorAll('a[onclick]:not([href])').forEach(link => {
    link.setAttribute('role', 'button');
    link.tabIndex = 0;
  });
  document.addEventListener('keydown', event => {
    const control = event.target.closest && event.target.closest('a[onclick]:not([href])');
    if (!control || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    control.click();
  });

  function collectRecords() {
    const records = engine.recordsFromAreaIssues(AREA_ISSUES).map(item => engine.normalizeComplaint({
      ...item, createdAt: item.createdAt || (item.date ? new Date(item.date).toISOString() : '')
    }));
    const cities = engine.listCities(AREA_ISSUES);
    Object.values(filedComplaints).forEach(item => records.push(engine.normalizeComplaint({
      ...item,
      city: item.city || engine.resolveCity(item.loc || item.location, cities),
      locality: item.locality || item.loc || item.location,
      district: item.district || '',
      synthetic: false
    })));
    return records.filter(Boolean);
  }

  function statCard(label, value, note) {
    return `<div class="admin-stat"><div class="admin-stat-num">${esc(value)}</div><div class="admin-stat-lbl">${esc(label)}</div><div class="intelligence-meta">${esc(note || '')}</div></div>`;
  }

  function refreshIntelligenceCenter() {
    const allRecords = collectRecords();
    const records = engine.filterComplaints(allRecords, activeFilters);
    const clusters = engine.clusterComplaints(records);
    let interventions = engine.loadInterventions();
    const generated = engine.recommendations(engine.clusterComplaints(allRecords));
    generated.forEach(rec => {
      const old = interventions.find(item => item.id === rec.id);
      if (old) Object.assign(rec, old);
      else interventions.push(rec);
    });
    engine.saveInterventions(interventions);
    const activeClusterKeys = new Set(clusters.map(cluster => cluster.key));
    const visibleInterventions = interventions.filter(item => activeClusterKeys.has(item.clusterKey));

    const citySelect = document.getElementById('intelligence-city-filter');
    const categorySelect = document.getElementById('intelligence-category-filter');
    const cities = engine.listCities(AREA_ISSUES);
    const categories = [...new Set(allRecords.map(record => record.category))].filter(Boolean).sort((a, b) => a.localeCompare(b));
    citySelect.innerHTML = '<option value="">All cities</option>' + cities.map(city => `<option value="${esc(city)}">${esc(city)}</option>`).join('');
    categorySelect.innerHTML = '<option value="">All categories</option>' + categories.map(category => `<option value="${esc(category)}">${esc(category)}</option>`).join('');
    citySelect.value = activeFilters.city;
    categorySelect.value = activeFilters.category;
    const filterLabel = document.getElementById('intelligence-data-label');
    filterLabel.textContent = activeFilters.city
      ? `Showing ${activeFilters.city}${activeFilters.category ? ` · ${activeFilters.category}` : ''}. Synthetic demonstration data; root causes are hypotheses.`
      : 'Synthetic demonstration records are clearly marked. Root causes are hypotheses for officer review.';

    const groups = new Map();
    records.forEach(record => {
      const value = groups.get(record.department) || { total: 0, resolved: 0 };
      value.total++;
      if (record.status === 'Resolved') value.resolved++;
      groups.set(record.department, value);
    });
    const repeatedClusters = clusters.length;
    document.getElementById('intelligence-stats').innerHTML = [
      statCard('Total grievances', records.length, 'Synthetic sample + locally saved demo submissions'),
      statCard('Repeat complaint rate', `${engine.repeatRate(records)}%`, 'Complaints in a repeated service and area cluster'),
      statCard('Departments represented', groups.size, 'Grouped from available sample records'),
      statCard('Emerging issue alerts', clusters.filter(item => item.count >= 3).length, 'Three or more related reports · review suggested'),
      statCard('Root-cause clusters', repeatedClusters, 'Explainable service and location groupings'),
      statCard('Actions implemented', visibleInterventions.filter(item => item.status === 'Implemented').length, 'Officer-updated intervention records')
    ].join('');

    const clusterBox = document.getElementById('intelligence-clusters');
    clusterBox.innerHTML = clusters.length ? clusters.map(cluster => `
      <article class="intelligence-card">
        <span class="intelligence-tag">${esc(cluster.count)} repeat reports</span><span class="intelligence-tag">Hypothesis</span>
        <h4>${esc(cluster.service)} · ${esc(cluster.location)}</h4>
        <p class="intelligence-meta">${esc(cluster.hypothesis)}</p>
        <p class="intelligence-meta"><strong>Evidence:</strong> ${esc(cluster.evidence[0])}; complaint references ${esc(cluster.complaintIds.join(', '))}.</p>
        <p class="intelligence-meta">Suggested review: ${esc(cluster.department)} · ${cluster.records.every(record => record.synthetic) ? 'Synthetic sample' : 'Includes citizen-entered demo record'}</p>
      </article>`).join('') : records.length ? '<p class="intelligence-meta">No repeat clusters meet the current threshold of two.</p>' : '<p class="intelligence-meta">No grievances found for this city and category selection.</p>';

    const hotspots = new Map();
    records.forEach(record => {
      const key = `${record.location} · ${record.district}`;
      const value = hotspots.get(key) || { count: 0, repeats: 0, synthetic: true };
      value.count++;
      value.synthetic = value.synthetic && record.synthetic;
      hotspots.set(key, value);
    });
    clusters.forEach(cluster => {
      const key = `${cluster.location} · ${cluster.records[0].district}`;
      const value = hotspots.get(key);
      if (value) value.repeats += cluster.count;
    });
    document.getElementById('intelligence-hotspots').innerHTML = hotspots.size ? [...hotspots.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 6).map(([place, value]) => `
      <article class="intelligence-card"><h4>📍 ${esc(place)}</h4><p class="intelligence-meta">${value.count} grievances · ${value.repeats} in repeat clusters</p><div class="intelligence-tag">${value.synthetic ? 'Synthetic sample' : 'Includes citizen-entered demo record'}</div></article>`).join('') : '<p class="intelligence-meta">No grievances found for this city.</p>';

    document.getElementById('intelligence-departments').innerHTML = [...groups.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 8).map(([department, value]) => {
      const resolution = value.total ? Math.round(value.resolved * 100 / value.total) : 0;
      return `<article class="intelligence-card"><h4>${esc(department)}</h4><p class="intelligence-meta">${value.total} records · ${value.resolved} resolved · ${resolution}% resolved in available sample</p><div class="intelligence-tag">Descriptive sample only</div></article>`;
    }).join('');

    const repeatedIds = new Set(clusters.flatMap(cluster => cluster.complaintIds));
    const monthly = new Map();
    records.filter(record => repeatedIds.has(record.id)).forEach(record => {
      const date = new Date(record.createdAt);
      if (Number.isNaN(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthly.set(key, (monthly.get(key) || 0) + 1);
    });
    const trendRows = [...monthly.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-6);
    const maxTrend = Math.max(1, ...trendRows.map(([, count]) => count));
    document.getElementById('intelligence-trends').innerHTML = trendRows.length ? trendRows.map(([month, count]) =>
      `<article class="intelligence-card"><div style="display:flex;justify-content:space-between;gap:12px"><span>${esc(month)}</span><strong>${count}</strong></div><div style="height:7px;background:var(--off-2);border-radius:8px;margin-top:8px"><div style="height:100%;width:${Math.round(count * 100 / maxTrend)}%;background:var(--saffron);border-radius:8px"></div></div><p class="intelligence-meta">Repeated-cluster records · ${records.every(record => record.synthetic) ? 'synthetic sample' : 'mixed demo records'}</p></article>`
    ).join('') : '<p class="intelligence-meta">No dated repeat-cluster records are available.</p>';

    const list = document.getElementById('intervention-list');
    list.innerHTML = visibleInterventions.length ? visibleInterventions.map(item => {
      const trend = item.status === 'Implemented' ? engine.beforeAfter(records, item) : null;
      const history = (item.history || []).map(entry => `${entry.status} · ${new Date(entry.at).toLocaleString()}`).join(' → ');
      return `<article class="intelligence-card">
        <span class="intelligence-tag">${esc(item.priority)} priority</span><span class="intelligence-tag">${esc(item.status)}</span>${item.synthetic ? '<span class="intelligence-tag">Synthetic evidence</span>' : ''}
        <h4>${esc(item.title)}</h4><p class="intelligence-meta">Responsible department: ${esc(item.department)} · Area: ${esc(item.location)}</p>
        <p class="intelligence-meta">${esc(item.rationale)}</p><p class="intelligence-meta"><strong>Evidence:</strong> ${esc((item.evidence || []).join(' · '))}</p>
        ${history ? `<p class="intelligence-meta"><strong>Progress:</strong> ${esc(history)}</p>` : ''}
        ${trend ? `<p class="intelligence-meta"><strong>Before/after (${30} day windows):</strong> ${trend.before} before · ${trend.after} after. ${esc(trend.note)}</p>` : ''}
        <div class="intelligence-actions" aria-label="Intervention controls">
          <button type="button" onclick="setInterventionStatus('${esc(item.id)}','Accepted')">Accept</button>
          <button type="button" onclick="setInterventionStatus('${esc(item.id)}','Rejected')">Reject</button>
          <button type="button" onclick="setInterventionStatus('${esc(item.id)}','Implemented')">Mark implemented</button>
        </div>
      </article>`;
    }).join('') : '<p class="intelligence-meta">No preventive actions are suggested until recurring patterns appear.</p>';
  }

  window.refreshIntelligenceCenter = refreshIntelligenceCenter;
  window.applyDashboardFilters = function () {
    activeFilters = {
      city: document.getElementById('intelligence-city-filter').value,
      category: document.getElementById('intelligence-category-filter').value
    };
    renderAdminDashboard();
  };
  window.setInterventionStatus = function (id, status) {
    const items = engine.loadInterventions();
    const target = items.find(item => item.id === id);
    if (!target) return;
    const updated = engine.upsertIntervention(items, { ...target, status, updatedAt: new Date().toISOString(),
      ...(status === 'Implemented' ? { implementedAt: new Date().toISOString() } : {}) });
    engine.saveInterventions(updated);
    refreshIntelligenceCenter();
  };

  let dashboardDataEscaped = false;
  const previousRender = renderAdminDashboard;
  renderAdminDashboard = function () {
    const originalEntries = Object.entries(filedComplaints);
    try {
      dashboardDataEscaped = true;
      originalEntries.forEach(([id, record]) => {
        filedComplaints[id] = Object.fromEntries(Object.entries(record).map(([key, value]) =>
          [key, typeof value === 'string' ? esc(value) : value]));
      });
      previousRender();
    } finally {
      originalEntries.forEach(([id, record]) => { filedComplaints[id] = record; });
      dashboardDataEscaped = false;
    }
    refreshIntelligenceCenter();
  };

  const previousRenderTable = renderAdminTable;
  renderAdminTable = function (items, filter) {
    const safeItems = dashboardDataEscaped ? items : items.map(item => Object.fromEntries(Object.entries(item).map(([key, value]) =>
      [key, typeof value === 'string' ? esc(value) : value])));
    previousRenderTable(safeItems, filter);
  };

  const previousRenderOfficerList = renderOfficerList;
  renderOfficerList = function (items, filter) {
    previousRenderOfficerList(items.map(item => Object.fromEntries(Object.entries(item).map(([key, value]) =>
      [key, typeof value === 'string' ? esc(value) : value]))), filter);
  };
})();
