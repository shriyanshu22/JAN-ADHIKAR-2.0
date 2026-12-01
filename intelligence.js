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
  const CITY_SEEDS = [
    { city: 'Bhopal', state: 'Madhya Pradesh', code: 'BHO', localities: ['Arera Colony', 'Shahpura', 'Old Bhopal', 'TT Nagar'], water: 'PHED Bhopal', roads: 'BMC Roads', sanitation: 'BMC Sanitation', electrical: 'MPMKVVCL', public: 'BMC Works' },
    { city: 'Indore', state: 'Madhya Pradesh', code: 'IDR', localities: ['Vijay Nagar', 'Rajwada', 'Palasia', 'Rau'], water: 'IMC Water', roads: 'IMC Roads', sanitation: 'IMC Sanitation', electrical: 'MPEB Indore', public: 'IMC Works' },
    { city: 'Pune', state: 'Maharashtra', code: 'PUN', localities: ['Baner', 'Kothrud', 'Hadapsar', 'Viman Nagar'], water: 'PMC Water', roads: 'PMC Roads', sanitation: 'PMC Sanitation', electrical: 'MSEDCL Pune', public: 'PMC Works' },
    { city: 'Nagpur', state: 'Maharashtra', code: 'NGP', localities: ['Dharampeth', 'Sitabuldi', 'Manish Nagar', 'Hingna'], water: 'NMC Water', roads: 'NMC Roads', sanitation: 'NMC Sanitation', electrical: 'MSEDCL Nagpur', public: 'NMC Works' },
    { city: 'Jabalpur', state: 'Madhya Pradesh', code: 'JBP', localities: ['Wright Town', 'Napier Town', 'Gwarighat', 'Vijay Nagar'], water: 'JMC Water', roads: 'JMC Roads', sanitation: 'JMC Sanitation', electrical: 'MPMKVVCL Jabalpur', public: 'JMC Works' },
    { city: 'Gwalior', state: 'Madhya Pradesh', code: 'GWL', localities: ['Lashkar', 'City Centre', 'Thatipur', 'Morar'], water: 'GMC Water', roads: 'GMC Roads', sanitation: 'GMC Sanitation', electrical: 'MPMKVVCL Gwalior', public: 'GMC Works' },
    { city: 'Jaipur', state: 'Rajasthan', code: 'JAI', localities: ['Malviya Nagar', 'Mansarovar', 'Vaishali Nagar', 'Jagatpura'], water: 'PHED Jaipur', roads: 'JMC Roads', sanitation: 'JMC Sanitation', electrical: 'JVVNL', public: 'JMC Works' },
    { city: 'Lucknow', state: 'Uttar Pradesh', code: 'LKO', localities: ['Gomti Nagar', 'Aliganj', 'Hazratganj', 'Indira Nagar'], water: 'Jal Kal Lucknow', roads: 'LDA Roads', sanitation: 'LMC Sanitation', electrical: 'Madhyanchal DISCOM', public: 'LMC Works' },
    { city: 'Delhi', state: 'Delhi', code: 'DEL', localities: ['Dwarka Sector 10', 'Rohini Sector 16', 'Saket', 'Lajpat Nagar'], water: 'DJB', roads: 'PWD Delhi', sanitation: 'MCD Sanitation', electrical: 'BSES', public: 'MCD Works' }
  ];
  const CITY_RECORD_TYPES = ['water', 'water', 'roads', 'roads', 'garbage', 'lighting', 'drainage', 'electricity'];
  const CITY_DATES = [
    '09 Jan 2026', '22 Jan 2026', '04 Feb 2026', '19 Feb 2026', '07 Mar 2026',
    '21 Mar 2026', '05 Apr 2026', '18 Apr 2026', '02 May 2026', '16 May 2026',
    '03 Jun 2026', '17 Jul 2026', '08 Aug 2026', '12 Sep 2026', '05 Oct 2026'
  ];
  const TYPE_DETAILS = {
    water: { cat: '💧 Water Supply', dept: 'water', service: 'water', priority: ['high', 'medium', 'high', 'low'], statuses: ['Pending', 'Pending', 'In Progress', 'Resolved'], title: 'Intermittent water supply', description: 'Households report repeated low pressure and scheduled supply interruptions.', indicators: ['repeated_supply_interruption', 'shared_locality', 'water_network_review'] },
    roads: { cat: '🚧 Roads', dept: 'roads', service: 'roads', priority: ['high', 'medium', 'high'], statuses: ['Pending', 'In Progress', 'Resolved'], title: 'Recurring potholes and road surface damage', description: 'Residents report multiple potholes along the same road corridor after recent rain.', indicators: ['repeat_pothole_reports', 'shared_road_corridor', 'surface_drainage_review'] },
    garbage: { cat: '🗑️ Sanitation', dept: 'sanitation', service: 'sanitation', priority: ['medium', 'high'], statuses: ['Pending', 'In Progress'], title: 'Missed garbage collection', description: 'Waste collection has been missed repeatedly at the locality collection point.', indicators: ['missed_collection_pattern', 'shared_collection_route'] },
    lighting: { cat: 'Street Lighting', dept: 'electrical', service: 'street lighting', priority: ['medium'], statuses: ['Pending', 'In Progress', 'Resolved'], title: 'Street lights not working', description: 'Several street lights on the same lane are reported out after dusk.', indicators: ['multiple_lights_same_lane', 'electrical_maintenance_review'] },
    drainage: { cat: 'Drainage & Sewage', dept: 'public', service: 'drainage', priority: ['high'], statuses: ['Pending', 'In Progress', 'Resolved'], title: 'Drain overflow after rainfall', description: 'Drain overflow and standing water have recurred near the same junction.', indicators: ['repeat_overflow_location', 'rainfall_drainage_capacity'] },
    electricity: { cat: '💡 Electricity', dept: 'electrical', service: 'electricity', priority: ['high'], statuses: ['In Progress', 'Resolved', 'Pending'], title: 'Repeated electricity interruptions', description: 'Residents report recurring power interruptions affecting the same distribution area.', indicators: ['repeat_power_interruption', 'distribution_feeder_review'] },
    'public-sanitation': { cat: 'Public Sanitation', dept: 'sanitation', service: 'sanitation', priority: ['medium'], statuses: ['Pending', 'Resolved'], title: 'Public toilet maintenance issue', description: 'A public sanitation facility requires repeated cleaning and maintenance attention.', indicators: ['repeat_facility_maintenance', 'service_schedule_review'] },
    encroachment: { cat: 'Encroachment', dept: 'public', service: 'encroachment', priority: ['medium'], statuses: ['Pending', 'In Progress'], title: 'Footpath encroachment reported', description: 'Pedestrians report a recurring obstruction on a busy footpath segment.', indicators: ['repeat_obstruction_segment', 'footpath_access_review'] },
    infrastructure: { cat: 'Public Infrastructure', dept: 'public', service: 'infrastructure', priority: ['medium'], statuses: ['In Progress', 'Resolved', 'Pending'], title: 'Public infrastructure needs repair', description: 'A damaged public fixture has been reported for inspection and routine repair.', indicators: ['repeat_asset_maintenance', 'asset_condition_review'] }
  };

  function normalizeCity(value) {
    return text(value).replace(/[.,/]+/g, ' ').replace(/[-–—]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function resolveCity(value, knownCities) {
    const normalized = normalizeCity(value);
    if (!normalized) return '';
    const names = [...(knownCities || [])].sort((a, b) => normalizeCity(b).length - normalizeCity(a).length);
    const exact = names.find(city => normalizeCity(city) === normalized);
    if (exact) return exact;
    const raw = text(value).replace(/[.,/]+/g, ' ').replace(/[-–—]+/g, ' ').replace(/\s+/g, ' ').trim();
    return names.find(city => {
      const prefix = normalizeCity(city);
      return raw.startsWith(prefix + ' ') && /^(ward|sector|colony|nagar|area|district)\b/i.test(raw.slice(prefix.length).trim());
    }) || '';
  }
  function listCities(areaIssues) {
    const names = new Set();
    Object.entries(areaIssues || {}).forEach(([state, group]) => Object.entries(group.areas || {}).forEach(([area, issues]) => {
      issues.forEach(issue => names.add(issue.city || (state === 'Delhi' ? 'Delhi' : area)));
    }));
    return [...names].sort((a, b) => a.localeCompare(b));
  }
  function filterComplaints(records, filters) {
    filters = filters || {};
    const city = normalizeCity(filters.city || '');
    const category = text(filters.category || '').trim();
    return records.filter(record => (!city || normalizeCity(record.city) === city) &&
      (!category || text(record.category || record.cat || '').trim() === category));
  }
  function recordsFromAreaIssues(areaIssues) {
    const records = [];
    Object.entries(areaIssues || {}).forEach(([state, group]) => Object.entries(group.areas || {}).forEach(([area, issues]) => {
      issues.forEach(issue => records.push({
        ...issue,
        city: issue.city || (state === 'Delhi' ? 'Delhi' : area),
        district: issue.district || state,
        locality: issue.locality || area,
        location: issue.locality || issue.location || area,
        category: issue.category || issue.cat || 'Other',
        department: issue.department || issue.dept || 'Unassigned',
        synthetic: issue.synthetic !== false
      }));
    }));
    return records;
  }
  function inferIndicators(record) {
    const content = text([record.cat, record.title, record.description].join(' '));
    const indicators = [];
    if (/water|supply|पानी|जल/.test(content)) indicators.push('repeated_supply_interruption', 'shared_locality');
    if (/pothole|road|सड़क|गड्ढा/.test(content)) indicators.push('repeat_pothole_reports', 'shared_road_corridor');
    if (/garbage|waste|collection|कचरा/.test(content)) indicators.push('missed_collection_pattern', 'shared_collection_route');
    if (/drain|sewage|नाली|सीवर/.test(content)) indicators.push('repeat_overflow_location', 'drainage_review');
    return indicators.length ? [...new Set(indicators)] : ['service_complaint'];
  }
  function buildCityRecords() {
    const records = [];
    CITY_SEEDS.forEach((seed, cityIndex) => {
      const occurrence = new Map();
      CITY_RECORD_TYPES.forEach((type, rowIndex) => {
        const details = TYPE_DETAILS[type];
        const number = occurrence.get(type) || 0;
        occurrence.set(type, number + 1);
        const locality = type === 'water' ? seed.localities[0] : type === 'roads' ? seed.localities[1] :
          type === 'garbage' ? seed.localities[2] : type === 'lighting' ? seed.localities[3] :
          type === 'drainage' ? seed.localities[0] : type === 'electricity' ? seed.localities[2] :
          type === 'public-sanitation' ? seed.localities[3] : type === 'encroachment' ? seed.localities[1] : seed.localities[0];
        const department = details.dept === 'water' ? seed.water : details.dept === 'roads' ? seed.roads :
          details.dept === 'sanitation' ? seed.sanitation : details.dept === 'electrical' ? seed.electrical : seed.public;
        const date = CITY_DATES[(rowIndex + cityIndex * 2) % CITY_DATES.length];
        records.push({
          id: `JA-DEMO-2026-${seed.code}-${String(rowIndex + 1).padStart(3, '0')}`,
          title: `${details.title} in ${locality}`,
          description: details.description,
          city: seed.city,
          district: seed.state,
          locality,
          location: locality,
          dept: department,
          department,
          cat: details.cat,
          category: details.cat,
          service: details.service,
          date,
          createdAt: new Date(date).toISOString(),
          status: details.statuses[number % details.statuses.length],
          priority: details.priority[number % details.priority.length],
          rootCauseIndicators: details.indicators.slice(),
          synthetic: true
        });
      });
    });
    return records;
  }
  function installSyntheticCityRecords(areaIssues) {
    let added = 0;
    const ids = new Set();
    Object.entries(areaIssues).forEach(([state, group]) => Object.entries(group.areas || {}).forEach(([area, issues]) => {
      issues.forEach(issue => {
        const city = issue.city || (state === 'Delhi' ? 'Delhi' : area);
        if (ids.has(issue.id)) {
          const originalId = String(issue.id || 'JA-LEGACY');
          const suffix = normalizeCity(`${city}-${area}`).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase().slice(0, 18) || 'LEGACY';
          let replacement = `${originalId}-${suffix}`;
          let sequence = 2;
          while (ids.has(replacement)) replacement = `${originalId}-${suffix}-${sequence++}`;
          issue.legacyId = originalId;
          issue.id = replacement;
        }
        ids.add(issue.id);
        issue.city = city;
        issue.district = issue.district || state;
        issue.locality = issue.locality || (state === 'Delhi' && area !== 'Delhi' ? area : city);
        issue.description = issue.description || `Synthetic demonstration record: ${issue.title}.`;
        issue.priority = issue.priority || 'medium';
        issue.service = issue.service || issue.category || issue.cat || 'Other';
        issue.rootCauseIndicators = Array.isArray(issue.rootCauseIndicators) ? issue.rootCauseIndicators : inferIndicators(issue);
        issue.synthetic = true;
        if (issue.date && !issue.createdAt) issue.createdAt = new Date(issue.date).toISOString();
      });
    }));
    const cityRecords = buildCityRecords();
    const additions = [...SYNTHETIC_REPEAT_FIXTURES, ...cityRecords];
    additions.forEach(record => {
      if (ids.has(record.id)) return;
      const state = record.district;
      if (!areaIssues[state]) areaIssues[state] = { areas: {} };
      if (!areaIssues[state].areas[record.city]) areaIssues[state].areas[record.city] = [];
      areaIssues[state].areas[record.city].push({ ...record });
      ids.add(record.id);
      added++;
    });
    return { added, cityRecords: cityRecords.length, cities: CITY_SEEDS.map(seed => seed.city) };
  }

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
      city: String(item.city || defaults.city || item.location || item.loc || defaults.area || ''),
      locality: String(item.locality || defaults.locality || item.location || item.loc || ''),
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
      rootCauseIndicators: Array.isArray(item.rootCauseIndicators) ? item.rootCauseIndicators.slice() : [],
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
    return Array.isArray(records) ? records.filter(item => item && /^[A-Z0-9-]{1,100}$/i.test(String(item.id || '')) &&
      ['Proposed', 'Accepted', 'Rejected', 'Implemented'].includes(item.status) &&
      Array.isArray(item.history || []) && Array.isArray(item.evidence || [])) : [];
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
    loadComplaints, saveComplaints, loadInterventions, saveInterventions, upsertIntervention, beforeAfter, canonicalService,
    normalizeCity, resolveCity, listCities, filterComplaints, recordsFromAreaIssues, installSyntheticCityRecords, escapeHTML };
  global.JAIntelligence.SYNTHETIC_REPEAT_FIXTURES = SYNTHETIC_REPEAT_FIXTURES;
})(typeof window !== 'undefined' ? window : globalThis);
