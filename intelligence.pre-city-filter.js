(function (global) {
  'use strict';

  const STORAGE = {
    complaints: 'janAdhikar.demoComplaints.v2',
    interventions: 'janAdhikar.demoInterventions.v2'
  };
  const text = value => String(value == null ? '' : value).normalize('NFKC').toLocaleLowerCase('hi-IN');
  const EN = {
    water: ['water', 'supply', 'pipeline', 'pipe', 'पानी', 'जल', 'नल', 'पाइपलाइन'],
    roads: ['road', 'pothole', 'street', 'पथ', 'सड़क', 'गड्ढा'],
    sanitation: ['garbage', 'waste', 'drain', 'sewage', 'कचरा', 'नाली', 'सीवर', 'सफाई'],
    electricity: ['electricity', 'power', 'transformer', 'बिजली', 'विद्युत', 'ट्रांसफॉर्मर']
  };
  const SYNTHETIC_REPEAT_FIXTURES = [
    { id: 'JA-DEMO-REP-001', cat: 'Water Supply', title: 'Intermittent water supply in Pune', description: 'Residents report low water pressure and frequent interruptions.', location: 'Pune', district: 'Maharashtra', dept: 'PMC Water', status: 'Pending', createdAt: '2026-05-12T09:00:00.000Z', synthetic: true },
    { id: 'JA-DEMO-REP-002', cat: 'Water Supply', title: 'Low pressure continues in Pune', description: 'A second synthetic report describes recurring water supply interruption.', location: 'Pune', district: 'Maharashtra', dept: 'PMC Water', status: 'In Progress', createdAt: '2026-05-18T09:00:00.000Z', synthetic: true },
    { id: 'JA-DEMO-REP-003', cat: 'जल आपूर्ति', title: 'पुणे में पानी की आपूर्ति बार बार बाधित', description: 'जल आपूर्ति रुकने की एक और काल्पनिक शिकायत।', location: 'Pune', district: 'Maharashtra', dept: 'PMC Water', status: 'Pending', createdAt: '2026-05-24T09:00:00.000Z', synthetic: true }
  ];

  function safeRead(key, fallback) {
    try { const value = global.localStorage && global.localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch (_) { return fallback; }
  }
  function safeWrite(key, value) {
    try { if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  }
  function normalizeComplaint(item, defaults) {
    defaults = defaults || {};
    const id = String(item.id || defaults.id || '');
    if (!/^[A-Z0-9-]{1,64}$/i.test(id)) return null;
    return {
      id,
      category: String(item.category || item.cat || defaults.category || defaults.cat || 'Other'),
      service: String(item.service || item.category || item.cat || defaults.service || defaults.cat || 'Other'),
      location: String(item.location || item.loc || defaults.location || defaults.area || ''),
      district: String(item.district || defaults.district || defaults.state || ''),
      department: String(item.department || item.dept || defaults.department || defaults.dept || 'Unassigned'),
      title: String(item.title || ''),
      description: String(item.description || item.desc || ''),
      status: String(item.status || 'Filed'),
      priority: String(item.priority || 'medium'),
      priorityLabel: String(item.priorityLabel || item.priority || 'medium'),
      eta: String(item.eta || ''),
      etaNote: String(item.etaNote || ''),
      createdAt: String(item.createdAt || item.filed || item.date || defaults.createdAt || ''),
      filed: String(item.filed || item.createdAt || item.date || defaults.filed || ''),
      synthetic: item.synthetic !== undefined ? !!item.synthetic : defaults.synthetic !== undefined ? !!defaults.synthetic : true
    };
  }
  function terms(record) {
    return text([record.category, record.service, record.title, record.description]).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(word => word.length > 1);
  }
  function canonicalService(record) {
    const source = text(record.service + ' ' + record.category + ' ' + record.title + ' ' + record.description);
    for (const [service, words] of Object.entries(EN)) if (words.some(word => source.includes(word))) return service;
    return text(record.service || record.category).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  function locationKey(value) { return text(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
  function clusterComplaints(records, minimum = 2) {
    const clusters = new Map();
    records.map(item => normalizeComplaint(item)).filter(Boolean).forEach(record => {
      const service = canonicalService(record);
      const location = locationKey(record.location);
      if (!service || !location) return;
      const department = text(record.department).trim();
      const district = locationKey(record.district);
      const key = `${service}|${location}|${district}|${department}`;
      if (!clusters.has(key)) clusters.set(key, { key, service, location: record.location, department: record.department, records: [], sharedTerms: new Map() });
      const cluster = clusters.get(key);
      cluster.records.push(record);
      terms(record).forEach(term => cluster.sharedTerms.set(term, (cluster.sharedTerms.get(term) || 0) + 1));
    });
    return [...clusters.values()].filter(cluster => cluster.records.length >= minimum).map(cluster => {
      const ranked = [...cluster.sharedTerms].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([term]) => term);
      const ids = cluster.records.map(record => record.id);
      const hypothesis = `Repeated ${cluster.service} reports in ${cluster.location} may indicate a shared service failure. This is a hypothesis for officer review.`;
      return { ...cluster, count: cluster.records.length, complaintIds: ids, sharedTerms: ranked, hypothesis,
        evidence: [`${cluster.records.length} complaints share service and location`, `Records: ${ids.join(', ')}`] };
    });
  }
  function repeatRate(records) {
    const valid = records.map(record => normalizeComplaint(record)).filter(Boolean);
    if (!valid.length) return 0;
    const repeated = new Set(clusterComplaints(valid, 2).flatMap(cluster => cluster.complaintIds));
    return Math.round(repeated.size * 100 / valid.length);
  }
  function recommendations(clusters) {
    return clusters.map((cluster, index) => ({
      id: `PA-${cluster.key.replace(/[^a-z0-9]+/gi, '-').toUpperCase()}-${index + 1}`,
      clusterKey: cluster.key, title: `Review recurring ${cluster.service} reports`,
      department: cluster.department || 'Relevant local department', location: cluster.location, service: cluster.service,
      priority: cluster.count >= 4 ? 'High' : 'Medium',
      status: 'Proposed', createdAt: new Date().toISOString(),
      rationale: `Consider a joint site inspection and preventive maintenance review. ${cluster.evidence[0]}. No automatic action is taken.`,
      evidence: cluster.evidence.slice(), synthetic: cluster.records.every(record => record.synthetic)
    }));
  }
  function loadComplaints() {
    const records = safeRead(STORAGE.complaints, []);
    return Array.isArray(records) ? records.map(record => normalizeComplaint(record)).filter(Boolean) : [];
  }
  function saveComplaints(records) { return safeWrite(STORAGE.complaints, records.map(record => normalizeComplaint(record)).filter(Boolean)); }
  function loadInterventions() {
    const records = safeRead(STORAGE.interventions, []);
    return Array.isArray(records) ? records.filter(item => item && /^[A-Z0-9-]{1,100}$/i.test(String(item.id || ''))) : [];
  }
  function saveInterventions(records) { return safeWrite(STORAGE.interventions, records); }
  function upsertIntervention(records, update) {
    const existing = records.findIndex(item => item.id === update.id);
    const next = records.slice();
    const prior = existing >= 0 ? next[existing] : {};
    const status = ['Proposed', 'Accepted', 'Rejected', 'Implemented'].includes(update.status) ? update.status : prior.status || 'Proposed';
    next[existing >= 0 ? existing : next.length] = { ...prior, ...update, status,
      history: [...(prior.history || []), { status, at: new Date().toISOString() }] };
    return next;
  }
  function beforeAfter(records, intervention, windowDays = 30) {
    const end = Date.parse(intervention.implementedAt || intervention.updatedAt || intervention.createdAt);
    if (!Number.isFinite(end)) return { before: 0, after: 0, changePercent: null, note: 'Insufficient dated records for comparison.' };
    const start = end - windowDays * 86400000;
    const location = locationKey(intervention.location || '');
    const service = text(intervention.service || '');
    const relevant = records.map(item => normalizeComplaint(item)).filter(record =>
      Date.parse(record.createdAt) && (!location || locationKey(record.location) === location) && (!service || canonicalService(record) === service));
    const before = relevant.filter(record => Date.parse(record.createdAt) >= start && Date.parse(record.createdAt) < end).length;
    const after = relevant.filter(record => Date.parse(record.createdAt) >= end && Date.parse(record.createdAt) < end + windowDays * 86400000).length;
    return { before, after, changePercent: before ? Math.round((after - before) * 100 / before) : null,
      note: 'Descriptive comparison only; it does not establish that the intervention caused the change.' };
  }
  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  }

  global.JAIntelligence = { STORAGE, normalizeComplaint, clusterComplaints, repeatRate, recommendations,
    loadComplaints, saveComplaints, loadInterventions, saveInterventions, upsertIntervention, beforeAfter, canonicalService, escapeHTML };
  global.JAIntelligence.SYNTHETIC_REPEAT_FIXTURES = SYNTHETIC_REPEAT_FIXTURES;
})(typeof window !== 'undefined' ? window : globalThis);
