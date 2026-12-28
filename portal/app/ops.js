/* WeQuote Portal, team side: business tabs (Summary, Documents, Sales, Quotes, Invoicing, Expenses, Support, Disputes,
   Schedule, Actions, Insights, Marketing, Milestones). Projects stays in app.js.
   DEMO: fictional sample data, kept in this browser (localStorage). LIVE: each tab reads/writes its Operations Sheet tab
   through the Apps Script backend (see portal/README.md, "Team tabs"). Nothing here is real business data. */
(function () {
  'use strict';
  const KEY = 'wqp.ops.v1';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const isoOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const TODAY = isoOf(new Date());
  const addD = (n, from) => { const d = from ? new Date(from + 'T00:00:00') : new Date(); d.setDate(d.getDate() + n); return isoOf(d); };
  const days = iso => Math.round((new Date(iso + 'T00:00:00') - new Date(TODAY + 'T00:00:00')) / 864e5);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fd = iso => { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
  const fds = iso => { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return d.getDate() + ' ' + MON[d.getMonth()]; };
  const money = (n, dp) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-AU', { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 });
  const rel = iso => { const n = days(iso); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n < 0 ? Math.abs(n) + ' days ago' : 'In ' + n + ' days'; };
  const dueTag = iso => { if (!iso) return ''; const n = days(iso); const c = n < 0 ? 'red' : n <= 2 ? 'amber' : ''; return `<span class="flag ${c}">${n < 0 ? 'Overdue · ' : ''}${fds(iso)}</span>`; };
  const uid = p => p + '-' + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 4);
  const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
  const median = a => { const b = a.slice().sort((x, y) => x - y); const m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2) : 0; };

  const T = { PAINT: 'Painting', PLAST: 'Plasterboard', FLOOR: 'Floor coverings', TILE: 'Tiling', JOIN: 'Joinery', CEIL: 'Suspended ceilings', ELEC: 'Electrical', FIRE: 'Fire services' };
  /* ---------------------------------------------------------------- sample data (fictional) */
  function seed() {
    const clients = [
      { id: 'CUS-9001', name: 'Demo Builder Pty Ltd', contact: 'Sam Estimator' },
      { id: 'CUS-9002', name: 'Other Builder Pty Ltd', contact: 'Alex Contracts' },
      { id: 'CUS-9003', name: 'Sample Fitouts Pty Ltd', contact: 'Jordan Lee' },
      { id: 'CUS-9004', name: 'Example Constructions Pty Ltd', contact: 'Casey Ng' }
    ];
    const jobs = [
      { id: 'WQ-DEMO-0001', name: 'Office fit-out, Level 3', suburb: 'Richmond', client: 'CUS-9001', trades: ['PAINT', 'PLAST', 'FLOOR'], fee: 750, stage: 'Chasing', quotesDue: addD(2), close: addD(5), urgency: 'High', mins: 150, calls: 6, paidOnline: true },
      { id: 'WQ-DEMO-0002', name: 'Medical centre refurbishment', suburb: 'Box Hill', client: 'CUS-9001', trades: ['TILE', 'JOIN'], fee: 490, stage: 'Comparing', quotesDue: addD(1), close: addD(3), urgency: 'High', mins: 120, calls: 3, paidOnline: true },
      { id: 'WQ-DEMO-0004', name: 'Retail tenancy', suburb: 'Southbank', client: 'CUS-9003', trades: ['PAINT', 'CEIL'], fee: 390, stage: 'Delivered', quotesDue: addD(-8), close: addD(-5), delivered: addD(-6), urgency: 'Low', mins: 340, calls: 14 },
      { id: 'WQ-DEMO-0005', name: 'Warehouse office', suburb: 'Dandenong', client: 'CUS-9004', trades: ['ELEC', 'FIRE', 'PLAST'], fee: 950, stage: 'Delivered', quotesDue: addD(-14), close: addD(-10), delivered: addD(-12), urgency: 'Low', mins: 240, calls: 5, paidOnline: true },
      { id: 'WQ-DEMO-0006', name: 'Café fit-out', suburb: 'Fitzroy', client: 'CUS-9002', trades: ['PAINT', 'TILE', 'JOIN'], fee: 750, stage: 'Out to subbies', quotesDue: addD(8), close: addD(12), urgency: 'Medium', mins: 60, calls: 0 },
      { id: 'WQ-DEMO-0007', name: 'Dental surgery', suburb: 'Hawthorn', client: 'CUS-9003', trades: ['PLAST', 'PAINT'], fee: 490, stage: 'Received', quotesDue: addD(10), close: addD(14), urgency: 'Medium', mins: 20, calls: 0 }
    ];
    const Q = (job, code, invited, list, levelled, rec) => ({ id: job + '-' + code, job, code, trade: T[code], invited, quotes: list.map(([sub, amt, d, gaps]) => ({ sub, amt, d, gaps })), levelled, rec });
    const quotes = [
      Q('WQ-DEMO-0001', 'PAINT', 5, [['Alpha Painting', 18400, 3, 1], ['Charlie Paint Co', 21950, 5, 0]], 'Waiting', ''),
      Q('WQ-DEMO-0001', 'PLAST', 6, [['Foxtrot Linings', 64200, 4, 2], ['Golf Ceilings', 59800, 3, 0], ['Echo Interiors', 71500, 6, 1], ['Bravo Coatings', 62900, 5, 3]], 'In progress', ''),
      Q('WQ-DEMO-0001', 'FLOOR', 5, [['Hotel Floors', 23700, 2, 0], ['Echo Interiors', 26100, 4, 1], ['Mike Flooring', 21900, 6, 2]], 'In progress', ''),
      Q('WQ-DEMO-0002', 'TILE', 5, [['India Tiling', 31800, 2, 0], ['November Tiles', 29400, 4, 1], ['Oscar Stone', 36200, 5, 0], ['Papa Tiling', 33100, 3, 2]], 'Done', 'November Tiles'),
      Q('WQ-DEMO-0002', 'JOIN', 4, [['Quebec Joinery', 48600, 5, 1], ['Romeo Cabinets', 44900, 3, 0], ['Sierra Joinery', 52300, 6, 0]], 'Done', 'Romeo Cabinets'),
      Q('WQ-DEMO-0004', 'PAINT', 4, [['Alpha Painting', 9200, 2, 0], ['Delta Paint', 8650, 2, 0], ['Charlie Paint Co', 10400, 7, 1]], 'Delivered', 'Delta Paint'),
      Q('WQ-DEMO-0004', 'CEIL', 4, [['Golf Ceilings', 15800, 4, 0], ['Tango Ceilings', 17900, 8, 2]], 'Delivered', 'Golf Ceilings'),
      Q('WQ-DEMO-0005', 'ELEC', 5, [['Juliet Electrical', 86400, 3, 0], ['Uniform Electrical', 79200, 5, 1], ['Victor Power', 91800, 6, 0]], 'Delivered', 'Uniform Electrical'),
      Q('WQ-DEMO-0005', 'FIRE', 4, [['Kilo Fire Services', 38900, 4, 0], ['Whiskey Fire', 41200, 5, 1], ['Xray Fire Protection', 36700, 3, 0]], 'Delivered', 'Xray Fire Protection'),
      Q('WQ-DEMO-0005', 'PLAST', 6, [['Foxtrot Linings', 52400, 3, 0], ['Golf Ceilings', 49900, 2, 0], ['Bravo Coatings', 55100, 4, 1], ['Echo Interiors', 58700, 5, 2], ['Yankee Interiors', 51200, 6, 0]], 'Delivered', 'Golf Ceilings'),
      Q('WQ-DEMO-0006', 'PAINT', 5, [], 'Waiting', ''),
      Q('WQ-DEMO-0006', 'TILE', 5, [['India Tiling', 12400, 1, 0]], 'Waiting', ''),
      Q('WQ-DEMO-0006', 'JOIN', 4, [], 'Waiting', '')
    ];
    const invoices = [
      { id: 'INV-9001', job: 'WQ-DEMO-0005', client: 'CUS-9004', amt: 950, issued: addD(-14), due: addD(0), status: 'Paid', method: 'Card (online)', paid: addD(-14) },
      { id: 'INV-9002', job: 'WQ-DEMO-0001', client: 'CUS-9001', amt: 750, issued: addD(-9), due: addD(5), status: 'Paid', method: 'Card (online)', paid: addD(-9) },
      { id: 'INV-9003', job: 'WQ-DEMO-0002', client: 'CUS-9001', amt: 490, issued: addD(-7), due: addD(7), status: 'Paid', method: 'Card (online)', paid: addD(-7) },
      { id: 'INV-9004', job: 'WQ-DEMO-0004', client: 'CUS-9003', amt: 390, issued: addD(-6), due: addD(8), status: 'Sent', method: 'Bank transfer' },
      { id: 'INV-9005', job: 'WQ-DEMO-0000', client: 'CUS-9002', amt: 295, issued: addD(-40), due: addD(-26), status: 'Sent', method: 'Bank transfer', note: 'Bathroom refurb, Brunswick (Nov)' }
    ];
    const toInvoice = [
      { id: uid('TI'), job: 'WQ-DEMO-0006', client: 'CUS-9002', what: 'Café fit-out · 3 trades (ordered by phone)', amt: 750 },
      { id: uid('TI'), job: 'WQ-DEMO-0001', client: 'CUS-9001', what: 'Add-on trade: floor coverings (added after checkout)', amt: 250 },
      { id: uid('TI'), job: 'WQ-DEMO-0007', client: 'CUS-9003', what: 'Dental surgery · 2 trades (ordered by email)', amt: 490 }
    ];
    const actions = [
      { id: 'A-01', text: 'Chase 3 painters with no reply (calls)', job: 'WQ-DEMO-0001', owner: 'Tam', due: addD(0), pri: 'P1', status: 'Open', src: 'Quotes' },
      { id: 'A-02', text: 'Level plasterboard quotes and draft comparison', job: 'WQ-DEMO-0001', owner: 'Claude', due: addD(1), pri: 'P1', status: 'Open', src: 'Quotes' },
      { id: 'A-03', text: 'Send medical centre comparison report to Sam', job: 'WQ-DEMO-0002', owner: 'Tam', due: addD(1), pri: 'P1', status: 'Open', src: 'Projects' },
      { id: 'A-04', text: 'Approve RFQ pack for café fit-out', job: 'WQ-DEMO-0006', owner: 'Tam', due: addD(2), pri: 'P2', status: 'Open', src: 'Projects' },
      { id: 'A-05', text: 'Draft scope sheets for dental surgery', job: 'WQ-DEMO-0007', owner: 'Claude', due: addD(3), pri: 'P2', status: 'Open', src: 'Projects' },
      { id: 'A-06', text: 'Second reminder for INV-9005 (26 days overdue)', job: 'WQ-DEMO-0000', owner: 'Claude', due: addD(0), pri: 'P1', status: 'Open', src: 'Disputes' },
      { id: 'A-07', text: 'Reply to refund request (ceilings, only 2 quotes)', job: 'WQ-DEMO-0004', owner: 'Tam', due: addD(1), pri: 'P1', status: 'Open', src: 'Support' },
      { id: 'A-08', text: 'Post one LinkedIn case study (no client names)', job: '', owner: 'Tam', due: addD(4), pri: 'P3', status: 'Open', src: 'Marketing' },
      { id: 'A-09', text: 'Thank Golf Ceilings: won 2 jobs this month', job: '', owner: 'Tam', due: addD(5), pri: 'P3', status: 'Open', src: 'Insights' },
      { id: 'A-10', text: 'File December bills before BAS prep', job: '', owner: 'Tam', due: addD(14), pri: 'P3', status: 'Open', src: 'Expenses' },
      { id: 'A-11', text: 'Upload signed terms for Example Constructions', job: 'WQ-DEMO-0005', owner: 'Tam', due: addD(-2), pri: 'P2', status: 'Open', src: 'Disputes' },
      { id: 'A-12', text: 'Send warehouse office comparison', job: 'WQ-DEMO-0005', owner: 'Tam', due: addD(-12), pri: 'P1', status: 'Done', src: 'Projects', doneAt: addD(-12) }
    ];
    const tickets = [
      { id: 'SUP-9001', client: 'CUS-9003', who: 'Jordan Lee', ch: 'Email', subj: 'Refund request: only 2 ceiling quotes', opened: addD(-1) + 'T16:20', status: 'Open', owner: 'Tam', pri: 'High' },
      { id: 'SUP-9002', client: 'CUS-9001', who: 'Sam Estimator', ch: 'Website chat', subj: 'Can painting include the stairwell?', opened: addD(0) + 'T09:05', status: 'Waiting on us', owner: 'Tam', pri: 'Normal' },
      { id: 'SUP-9003', client: 'CUS-9002', who: 'Alex Contracts', ch: 'Phone', subj: 'Wants express turnaround on café fit-out', opened: addD(-2) + 'T11:40', status: 'Waiting on client', owner: 'Tam', pri: 'Normal' },
      { id: 'SUP-9004', client: '', who: 'Subbie (Tango Ceilings)', ch: 'Email', subj: 'Please stop sending us RFQs', opened: addD(-3) + 'T08:15', status: 'Resolved', owner: 'Claude', pri: 'High', note: 'Unsubscribed in B_Subcontractors (Spam Act).' },
      { id: 'SUP-9005', client: 'CUS-9004', who: 'Casey Ng', ch: 'Website chat', subj: 'How do I add a trade to an existing job?', opened: addD(-5) + 'T14:02', status: 'Resolved', owner: 'Claude', pri: 'Low' }
    ];
    const cases = [
      { id: 'DSP-9001', type: 'Overdue invoice', client: 'CUS-9002', ref: 'INV-9005', amt: 295, opened: addD(-26), step: 1, nextDue: addD(0), note: 'Bathroom refurb quotes delivered in November. First reminder sent.' },
      { id: 'DSP-9002', type: 'Refund request', client: 'CUS-9003', ref: 'WQ-DEMO-0004-CEIL', amt: 195, opened: addD(-1), step: 0, nextDue: addD(1), note: 'Only 2 ceiling quotes received. Check the terms (minimum quotes / partial refund) before replying.' },
      { id: 'DSP-9003', type: 'Privacy / unsubscribe', client: '', ref: 'SUP-9004', amt: 0, opened: addD(-3), step: 2, nextDue: '', note: 'Subbie asked to stop RFQs. Removed from mailing within 5 business days (Spam Act).', closed: true }
    ];
    const expenses = [
      { id: uid('EXP'), date: addD(-11), supplier: 'Domain registrar', file: 'domain-renewal-invoice.pdf', amt: 29.95, cat: 'Website & domain', sample: true },
      { id: uid('EXP'), date: addD(-9), supplier: 'Google Workspace', file: 'google-workspace-dec.pdf', amt: 9.9, cat: 'Software & subscriptions', sample: true },
      { id: uid('EXP'), date: addD(-6), supplier: 'Stripe', file: 'stripe-fees-statement.pdf', amt: 41.18, cat: 'Bank & payment fees', sample: true },
      { id: uid('EXP'), date: addD(-3), supplier: 'Mobile provider', file: 'mobile-bill-dec.pdf', amt: 45, cat: 'Phone & internet', sample: true }
    ];
    const leads = [
      { id: 'L-01', co: 'Lakeside Interiors (sample)', who: 'Estimator', stage: 'Trial', value: 750, next: 'Deliver trial package', due: addD(3), src: 'LinkedIn' },
      { id: 'L-02', co: 'Harbour Builders (sample)', who: 'Senior estimator', stage: 'Conversation', value: 1200, next: 'Call booked', due: addD(1), src: 'Website quiz' },
      { id: 'L-03', co: 'Gridline Projects (sample)', who: 'Estimating manager', stage: 'Conversation', value: 900, next: 'Send sample comparison', due: addD(2), src: 'Referral' },
      { id: 'L-04', co: 'Tallbox Construct (sample)', who: 'Estimator', stage: 'Contacted', value: 600, next: 'Follow up (they opted in)', due: addD(4), src: 'LinkedIn' },
      { id: 'L-05', co: 'Redline Group (sample)', who: 'Director', stage: 'Contacted', value: 1500, next: 'Wait for reply', due: addD(6), src: 'Event' },
      { id: 'L-06', co: 'Northgate Fitouts (sample)', who: 'Estimator', stage: 'New', value: 600, next: 'Ask permission to send info', due: addD(2), src: 'Website chat' },
      { id: 'L-07', co: 'Kestrel Build (sample)', who: 'Estimator', stage: 'New', value: 500, next: 'Research and personalise', due: addD(5), src: 'Public register' },
      { id: 'L-08', co: 'Sample Fitouts Pty Ltd', who: 'Jordan Lee', stage: 'Paying', value: 880, next: 'Ask for testimonial', due: addD(9), src: 'Trial' },
      { id: 'L-09', co: 'Example Constructions Pty Ltd', who: 'Casey Ng', stage: 'Paying', value: 950, next: 'Offer 5-trade credit pack', due: addD(7), src: 'Website quiz' },
      { id: 'L-10', co: 'Bluestone Projects (sample)', who: 'Estimator', stage: 'Lost', value: 600, next: 'Lost: does it in-house', due: '', src: 'LinkedIn' }
    ];
    const plan = ['A-01', 'A-06', 'A-03', 'A-07', 'A-02'];
    return { v: 1, clients, jobs, quotes, invoices, toInvoice, actions, tickets, cases, expenses, leads, plan, rate: 75, ms: null };
  }
  function load() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 1) return d; } catch (e) {} return seed(); }
  let DB = load();
  /* ---------------------------------------------------------------- LIVE (M8): the Operations Sheet through p.ops (Ops.gs)
     With an API_URL and a team sign-in, the Sheet-backed lists below are replaced by the real business. They are kept in
     memory only (never in localStorage) and edited in the Sheet. Action item stage changes are written back (p.action).
     Your own planner, notes and settings (week plan, comments, finance settings, milestones) stay in this browser. */
  const KEY_LIVE = 'wqp.ops.live.v1';
  const SHEET_KEYS = ['clients', 'jobs', 'quotes', 'invoices', 'toInvoice', 'expenses', 'leads', 'actions', 'contacts'];
  const LIVE = { on: false, started: false, loading: false, at: '', err: '', missing: [], prospects: 0, api: null };
  function liveLocal() { try { return JSON.parse(localStorage.getItem(KEY_LIVE) || 'null') || {}; } catch (e) { return {}; } }
  function liveSave() {
    const o = { v: 1, ov: { actions: {}, contacts: {} } };
    Object.keys(DB).forEach(k => { if (SHEET_KEYS.indexOf(k) < 0) o[k] = DB[k]; });
    (DB.actions || []).forEach(a => { if (a.log || a.note || a.calls) o.ov.actions[a.id] = { log: a.log, note: a.note, calls: a.calls }; });
    (DB.contacts || []).forEach(c => { if ((c.log && c.log.length) || (c.about && c.about.length)) o.ov.contacts[c.id] = { log: c.log, about: c.about }; });
    try { localStorage.setItem(KEY_LIVE, JSON.stringify(o)); } catch (e) {}
  }
  function applyLive(r) {
    const loc = liveLocal(), ov = loc.ov || { actions: {}, contacts: {} }, d = r.data || {};
    const next = { v: 1, tickets: [], cases: [], plan: [], rate: 75, ms: null, actV2: 1, actV3: 1 };
    Object.keys(loc).forEach(k => { if (k !== 'ov' && SHEET_KEYS.indexOf(k) < 0) next[k] = loc[k]; });
    SHEET_KEYS.forEach(k => { next[k] = Array.isArray(d[k]) ? d[k] : []; });
    next.actions.forEach(a => { const o = ov.actions[a.id]; if (o) { if (o.log) a.log = o.log; if (o.calls) a.calls = o.calls; if (o.note && !a.note) a.note = o.note; } });
    next.contacts.forEach(c => { const o = ov.contacts[c.id]; if (o) { c.log = o.log || []; c.about = o.about || []; } });
    const ids = {}; next.actions.forEach(a => { ids[a.id] = 1; });
    next.plan = (next.plan || []).filter(id => ids[id]);
    if (next.week) Object.keys(next.week).forEach(k => { next.week[k] = next.week[k].filter(id => ids[id]); });
    DB = next; LIVE.on = true; LIVE.at = r.synced || ''; LIVE.missing = r.missing || []; LIVE.prospects = r.prospects || 0;
    sample = '<span class="osample live">Live · Operations Sheet</span>'; CH.sample = sample;
  }
  function goLive(ctx, force) {
    if (!ctx || ctx.demo || !ctx.api || (LIVE.started && !force) || LIVE.loading) return;
    LIVE.started = true; LIVE.loading = true; LIVE.err = ''; LIVE.api = ctx.api;
    ctx.api('p.ops', {}).then(r => { LIVE.loading = false; if (!r || !r.ok) throw new Error((r && r.error) || 'No data'); applyLive(r); window.dispatchEvent(new HashChangeEvent('hashchange')); })
      .catch(e => { LIVE.loading = false; LIVE.err = e.message || String(e); ctx.refresh(); });
  }
  const STAGE_TO_SHEET = { 'Not started': 'To do', 'Started': 'In progress', 'In progress': 'In progress', 'Done': 'Done' };
  function liveStage(a, st) {
    if (!LIVE.on || !a.sheet || !LIVE.api || !a.job) return;
    LIVE.api('p.action', { op: 'update', jobNo: a.job, id: a.id, item: { status: STAGE_TO_SHEET[st] || 'To do' } })
      .then(r => { if (r && r.ok === false) throw new Error(r.error); })
      .catch(e => { (a.log = a.log || []).push({ by: 'System', at: nowStamp(), sys: true, text: 'Not saved to the Sheet: ' + (e.message || e) }); save(); });
  }
  function liveBar(ctx) {
    if (!ctx || ctx.demo) return '';
    if (LIVE.loading && !LIVE.on) return '<div class="olive">Loading the Operations Sheet…</div>';
    if (LIVE.err) return `<div class="olive err">Couldn't read the Operations Sheet: ${esc(LIVE.err)}. Showing sample data. <button type="button" class="btn ghost sm" data-live-refresh>Try again</button></div>`;
    if (!LIVE.on) return '';
    const t = LIVE.at ? fds(LIVE.at.slice(0, 10)) + (LIVE.at.slice(11, 16) ? ' ' + LIVE.at.slice(11, 16) : '') : '';
    return `<div class="olive on"><b>Live</b> from the Operations Sheet${t ? ' · read ' + esc(t) : ''}. Jobs, quotes, invoices, expenses, leads and contacts are edited in the Sheet; action stages save back to it.${LIVE.missing.length ? ' Missing tabs: ' + esc(LIVE.missing.join(', ')) + '.' : ''} <button type="button" class="btn ghost sm" data-live-refresh>Refresh</button></div>`;
  }
  function save() { if (LIVE.on) return liveSave(); try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }
  const client = id => (DB.clients.find(c => c.id === id) || { name: id ? id : '—', contact: '' });
  const job = id => DB.jobs.find(j => j.id === id);
  const jobName = id => { const j = job(id); return j ? j.name + ' · ' + j.suburb : (id === 'WQ-DEMO-0000' ? 'Bathroom refurb · Brunswick' : ''); };

  /* ---------------------------------------------------------------- milestones (draft 5-year plan) */
  function msSeed() {
    const Y = (y, theme, goal, qs) => ({ y, theme, goal, qs: qs.map((q, i) => ({ q: 'Q' + (i + 1), items: q })) });
    const years = [
      Y(2027, 'Prove it and launch', '10 paying builders, 40 trade packages a month by December', [
        ['20 estimator conversations', '5 paid trials, 3 convert', 'Online payments live'],
        ['Website live on wequote.com.au', '10 paying builders', '15 packages a month'],
        ['RFQ sending and chasing fully automated', '25 packages a month', 'Tam under 90 min per package'],
        ['40 packages a month', 'First part-time helper', 'Pty Ltd set up']]),
      Y(2028, 'Grow Melbourne', '30 active builders, 80 packages a month', [['Credit packs on 50% of clients'], ['Second trade category marketing'], ['60 packages a month'], ['80 packages a month']]),
      Y(2029, 'Scale the system', 'AI indicative estimates live, 150 packages a month', [['50+ consented quotes per main trade'], ['AI estimate tier beta'], ['Sydney pilot (2 builders)'], ['150 packages a month']]),
      Y(2030, 'Expand interstate', 'Sydney and Brisbane running, team of 4', [['Sydney subbie lists for top 10 trades'], ['Brisbane pilot'], ['Team of 4'], ['250 packages a month']]),
      Y(2031, 'Platform', '500 packages a month across 3 cities', [['Builder self-serve portal'], ['Subbie portal'], ['400 packages a month'], ['500 packages a month']])
    ];
    const start = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoOf(d); })();
    const wk = ['Book 5 estimator calls before the Christmas shutdown', 'Dry run of the RFQ engine on the sample job', 'Shutdown week: finish website V8 and legal review', 'Shutdown week: write 3 LinkedIn posts for January', 'Restart: 5 estimator calls', 'First paid trial delivered', '5 more estimator calls (15 total)', 'Second and third paid trials', 'Stripe live payments switched on', '20 conversations done: review pricing', 'Trials 4 and 5 delivered', 'Decide: 3 of 5 converting? Go or adjust', 'Quarter review and plan Q2'];
    const weeks = wk.map((t, i) => ({ id: 'W' + (i + 1), start: addD(i * 7, start), text: t, sent: false }));
    return { years, weeks, open: 2027 };
  }
  function MS() { if (!DB.ms) { DB.ms = msSeed(); save(); } return DB.ms; }

  /* ---------------------------------------------------------------- tabs */
  const I = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const TABS = [
    { k: 'summary', l: 'Summary', g: 'Overview', i: I('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>') },
    { k: 'documents', l: 'Documents', g: 'Overview', i: I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>') },
    { k: 'projects', l: 'Projects', g: 'Work', i: I('<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>') },
    { k: 'quotes', l: 'Quotes', g: 'Work', i: I('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>') },
    { k: 'schedule', l: 'Schedule', g: 'Work', i: I('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>') },
    { k: 'actions', l: 'Action items', g: 'Work', i: I('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>') },
    { k: 'finance', l: 'Finance', g: 'Money', i: I('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>') },
    { k: 'sales', l: 'Sales', g: 'Money', i: I('<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>') },
    { k: 'invoicing', l: 'Invoicing', g: 'Money', i: I('<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>') },
    { k: 'expenses', l: 'Expenses', g: 'Money', i: I('<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>') },
    { k: 'contacts', l: 'Contacts', g: 'Clients', i: I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>') },
    { k: 'support', l: 'Customer support', g: 'Clients', i: I('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>') },
    { k: 'disputes', l: 'Disputes & collections', g: 'Clients', i: I('<path d="M12 3v18M5 7h14M5 7l-3 7a4 4 0 0 0 6 0zM19 7l-3 7a4 4 0 0 0 6 0z"/>') },
    { k: 'insights', l: 'Insights & strategy', g: 'Growth', i: I('<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>') },
    { k: 'marketing', l: 'Marketing', g: 'Growth', i: I('<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>') },
    { k: 'milestones', l: 'Milestones', g: 'Growth', i: I('<path d="M4 21V4"/><path d="M4 4h12l-2 4 2 4H4"/>') }
  ];

  /* ---------------------------------------------------------------- small UI helpers */
  const head = (title, sub, right) => `<div class="oh"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${right ? `<div class="oh-r">${right}</div>` : ''}</div>`;
  const kpi = (n, l, cls, sub) => `<div class="okpi ${cls || ''}"><div class="n">${n}</div><div class="l">${l}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
  const kpis = list => `<div class="okpis">${list.join('')}</div>`;
  const card = (title, body, right, cls) => `<section class="ocard ${cls || ''}">${title ? `<div class="ocard-h"><h3>${title}</h3>${right || ''}</div>` : ''}${body}</section>`;
  const SAMPLE = '<span class="osample">Sample data</span>';
  let sample = SAMPLE;
  const pill = (t, c) => `<span class="flag ${c || ''}">${esc(t)}</span>`;
  const hbar = (rows, fmt) => { const max = Math.max(1, ...rows.map(r => Math.abs(r.v))); return `<div class="hbars">${rows.map(r => `<div class="hb"><span class="hb-l">${esc(r.l)}</span><span class="hb-t"><i style="width:${Math.max(2, Math.abs(r.v) / max * 100)}%;${r.c ? 'background:' + r.c : ''}"></i></span><span class="hb-v">${fmt ? fmt(r.v) : r.v}</span></div>`).join('')}</div>`; };
  const table = (cols, rows, cls) => `<div class="tscroll"><table class="tbl otbl ${cls || ''}"><thead><tr>${cols.map(c => `<th${c[1] ? ` class="${c[1]}"` : ''}>${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${cols.length}" class="empty">Nothing here.</td></tr>`}</tbody></table></div>`;

  /* ---------------------------------------------------------------- SUMMARY */
  function summary(ctx) {
    const mth = TODAY.slice(0, 7);
    const paidM = DB.invoices.filter(i => i.status === 'Paid' && (i.paid || '').slice(0, 7) === mth);
    const unpaid = DB.invoices.filter(i => i.status !== 'Paid');
    const overdue = unpaid.filter(i => days(i.due) < 0);
    const live = DB.jobs.filter(j => j.stage !== 'Delivered');
    const dueWk = live.filter(j => days(j.quotesDue) >= 0 && days(j.quotesDue) <= 7);
    const openA = DB.actions.filter(a => a.status !== 'Done');
    const lateA = openA.filter(a => a.due && days(a.due) < 0);
    const openT = DB.tickets.filter(t => t.status !== 'Resolved');
    const web = (window.WQBridge ? window.WQBridge.read().filter(e => e.from === 'client') : []);
    const alerts = [];
    overdue.forEach(i => alerts.push(['red', `${i.id} is ${Math.abs(days(i.due))} days overdue (${money(i.amt)}, ${client(i.client).name})`, 'disputes']));
    lateA.forEach(a => alerts.push(['red', `Overdue action: ${a.text}`, 'actions']));
    DB.quotes.filter(q => job(q.job) && job(q.job).stage !== 'Delivered' && q.quotes.length < 3 && days(job(q.job).quotesDue) <= 3).forEach(q => alerts.push(['amber', `${q.trade} on ${jobName(q.job)}: ${q.quotes.length} of ${q.invited} quotes in, due ${fds(job(q.job).quotesDue)}`, 'quotes']));
    openT.filter(t => t.pri === 'High').forEach(t => alerts.push(['amber', `Support: ${t.subj}`, 'support']));
    if (web.length) alerts.unshift(['blue', `${web.length} update${web.length === 1 ? '' : 's'} from builders on the website dashboard`, 'support']);
    const hr = new Date().getHours(), part = hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening', name = esc((ctx.me && ctx.me.name || 'Tam').split(' ')[0]);
    const all = (W()[TODAY] || []).map(id => DB.actions.find(a => a.id === id)).filter(Boolean), left = all.filter(a => a.status !== 'Done');
    const mins = sum(left, est), long = m => m < 60 ? m + ' minutes' : m % 60 < 10 ? Math.floor(m / 60) + (m < 120 ? ' hour' : ' hours') : m % 60 > 50 ? Math.ceil(m / 60) + ' hours' : Math.floor(m / 60) + '½ hours';
    const line = !all.length ? 'Nothing is planned for today. Open the schedule when you’re ready.' : !left.length ? 'Everything on today’s list is done. Nice work.' : `${left.length === 1 ? 'One thing' : left.length + ' things'} on today’s list, about ${long(mins)} of work.`;
    const full = new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
    const STG = ['Received', 'Out to subbies', 'Chasing', 'Comparing', 'Delivered'];
    const tick = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>';
    const jrow = j => {
      const q = DB.quotes.filter(x => x.job === j.id), got = sum(q, x => x.quotes.length), inv = sum(q, x => x.invited), n = STG.indexOf(j.stage), late = days(j.quotesDue) < 0;
      return `<li><a href="#/${PJ.includes(j.id) ? 'p/' + esc(j.id) : 'projects'}"><span>${esc(j.name)}<small>${esc(client(j.client).name)}${j.suburb ? ', ' + esc(j.suburb) : ''}</small></span>
        <span class="tk">${STG.map((s, i) => `<i class="${i <= n ? 'f' : ''}"></i>`).join('')}<em>${esc(j.stage)}</em></span><span class="n">${inv ? got + ' of ' + inv + ' quotes' : ''}</span><span class="n ${late ? 'late' : ''}">${j.quotesDue ? (late ? 'Late, ' : 'Due ') + fds(j.quotesDue) : ''}</span></a></li>`;
    };
    return {
      html: `<section class="hi9"><div class="hiSky"></div><div class="hiIn"><p>${full}</p><h1>Good ${part}, ${name}.</h1><p>${line}</p></div></section>` +
        kpis([kpi(money(sum(paidM, i => i.amt)), 'Paid this month'), kpi(money(sum(unpaid, i => i.amt)), 'Still to be paid', '', overdue.length ? overdue.length + ' overdue' : 'nothing overdue'),
          kpi(live.length, 'Live jobs', '', dueWk.length + ' with quotes due this week'), kpi(openT.length, 'Support tickets open')]) +
        `<div class="day9"><section><div class="sh9"><h2>Today</h2><a class="olink" href="#/schedule">Plan the week</a></div>
          ${all.length ? `<ol class="td9">${all.slice(0, 8).map(a => { const g = goOf(a), d = a.status === 'Done'; return `<li class="${d ? 'done' : ''}"><button data-tick="${esc(a.id)}" aria-pressed="${d}" aria-label="${d ? 'Mark not done: ' : 'Mark done: '}${esc(a.text)}"><i>${tick}</i></button><a href="${g.h}">${esc(a.text)}<small>${esc(a.owner)}${a.job ? ', ' + esc(jobName(a.job)) : ''}</small></a><span>${est(a)} min</span></li>`; }).join('')}</ol>` : '<p class="muted">Pick what matters in the schedule and it shows up here.</p>'}</section>
        <section><div class="sh9"><h2>Needs you</h2></div>${alerts.length ? `<ul class="at9">${alerts.slice(0, 6).map(a => `<li class="${a[0]}"><a href="#/${a[2]}">${esc(a[1])}</a></li>`).join('')}</ul>` : '<p class="muted">All clear.</p>'}</section></div>
        <section class="ps9"><div class="sh9"><h2>Live jobs</h2><a class="olink" href="#/projects">All projects</a></div>${live.length ? `<ul class="jb9">${live.sort((a, b) => a.quotesDue < b.quotesDue ? -1 : 1).map(jrow).join('')}</ul>` : '<p class="muted">No live jobs yet.</p>'}</section>
        <section class="ps9"><div class="sh9"><h2>Builders we’re talking to</h2><a class="olink" href="#/sales">Open sales</a></div><div class="pp9">${['New', 'Contacted', 'Conversation', 'Trial', 'Paying'].map(s => `<a href="#/sales"><b>${DB.leads.filter(l => l.stage === s).length}</b>${s}</a>`).join('')}</div></section>`,
      bind(el, re) {
        el.querySelectorAll('[data-tick]').forEach(b => b.onclick = () => {
          const a = DB.actions.find(x => x.id === b.dataset.tick); if (!a) return;
          const undo = a.status === 'Done'; if (!undo) wasStage[a.id] = a.status;
          setStage(a, undo ? wasStage[a.id] || 'Not started' : 'Done'); save(); re(undo ? 'Back on the list' : 'Done. Tap again to undo.');
        });
      }
    };
  }
  const wasStage = {}; // so a ticked-off task can go back to the stage it had

  /* ---------------------------------------------------------------- SALES */
  const STAGES = ['New', 'Contacted', 'Conversation', 'Trial', 'Paying', 'Lost'];
  function sales() {
    const act = DB.leads.filter(l => l.stage !== 'Lost' && l.stage !== 'Paying');
    const conv = DB.leads.filter(l => ['Conversation', 'Trial', 'Paying'].includes(l.stage)).length;
    const trials = DB.leads.filter(l => ['Trial', 'Paying'].includes(l.stage)).length;
    const sold = DB.jobs.filter(j => (j.paidOnline || DB.invoices.some(i => i.job === j.id))).length;
    const col = s => `<div class="kcol"><div class="kcol-h">${s}<span>${DB.leads.filter(l => l.stage === s).length}</span></div>${DB.leads.filter(l => l.stage === s).map(l => `<div class="kcard"><b>${esc(l.co)}</b><small>${esc(l.who)} · ${esc(l.src)}</small><div class="kc-n">${esc(l.next)}</div><div class="row">${l.due ? dueTag(l.due) : ''}<span class="sp"></span><b class="kc-v">${money(l.value)}/mo</b></div>
      <select class="sel" data-lead="${l.id}" aria-label="Move ${esc(l.co)}">${STAGES.map(x => `<option ${x === l.stage ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`).join('')}</div>`;
    return {
      html: head('Sales', 'Builders we are talking to, from first contact to paying. Outreach is permission-based only: no cold bulk email.', sample) +
        kpis([kpi(conv + ' / 20', 'Estimator conversations', conv >= 20 ? 'ok' : '', 'goal before launch'), kpi(trials + ' / 5', 'Paid trials', '', 'goal: 3 of 5 convert'), kpi(money(sum(act, l => l.value)), 'Open pipeline', '', 'est. monthly value'), kpi(sold, 'Jobs sold', '', 'this period')]) +
        `<div class="kanban">${STAGES.map(col).join('')}</div>` +
        card('Add a lead', `<form class="oform" id="leadF"><input class="inp" name="co" required placeholder="Company"><input class="inp" name="who" placeholder="Person / role"><select class="inp" name="src"><option>Website quiz</option><option>Website chat</option><option>Referral</option><option>LinkedIn</option><option>Event</option><option>Public register</option></select><input class="inp" name="next" placeholder="Next step"><input class="inp" type="date" name="due"><button class="btn">Add lead</button></form><p class="tiny">Only add people who asked to hear from us or that you contacted one-to-one. Record how they agreed in the Sheet.</p>`),
      bind(el, re) {
        el.querySelectorAll('[data-lead]').forEach(s => s.onchange = () => { DB.leads.find(l => l.id === s.dataset.lead).stage = s.value; save(); re('Moved to ' + s.value); });
        el.querySelector('#leadF').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); DB.leads.unshift({ id: uid('L'), co: f.get('co'), who: f.get('who') || '', stage: 'New', value: 600, next: f.get('next') || 'Research and personalise', due: f.get('due') || addD(3), src: f.get('src') }); save(); re('Lead added'); };
      }
    };
  }

  /* ---------------------------------------------------------------- QUOTES */
  let qFilter = 'live';
  function quotes() {
    let rows = DB.quotes.filter(q => job(q.job));
    if (qFilter === 'live') rows = rows.filter(q => job(q.job).stage !== 'Delivered');
    if (qFilter === 'short') rows = rows.filter(q => q.quotes.length < 3 && job(q.job).stage !== 'Delivered');
    const all = DB.quotes.filter(q => job(q.job) && job(q.job).stage !== 'Delivered');
    const inv = sum(all, q => q.invited), rec = sum(all, q => q.quotes.length);
    const tr = rows.map(q => {
      const a = q.quotes.map(x => x.amt), lo = a.length ? Math.min(...a) : 0, hi = a.length ? Math.max(...a) : 0, md = median(a);
      const spread = lo ? Math.round((hi - lo) / lo * 100) : 0, j = job(q.job);
      return `<tr class="oexp" data-q="${q.id}"><td><b>${esc(q.trade)}</b><small class="d">${esc(j.name)} · ${esc(j.suburb)}</small></td><td>${esc(client(j.client).name)}</td>
        <td><div class="qcov"><span class="qcov-b"><i style="width:${Math.min(100, q.quotes.length / Math.max(1, q.invited) * 100)}%" class="${q.quotes.length >= 3 ? 'ok' : ''}"></i></span>${q.quotes.length}/${q.invited}</div></td>
        <td>${a.length ? money(lo) : '–'}</td><td>${a.length ? money(md) : '–'}</td><td>${a.length > 1 ? spread + '%' : '–'}</td><td>${dueTag(j.quotesDue)}</td>
        <td>${pill(q.levelled, q.levelled === 'Done' || q.levelled === 'Delivered' ? 'green' : q.levelled === 'Waiting' ? '' : 'blue')}</td></tr>
        ${openQ[q.id] ? `<tr class="osub"><td colspan="8">${q.quotes.length ? table([['Subcontractor'], ['Price ex GST'], ['vs median'], ['Days to quote'], ['Scope gaps'], ['']], q.quotes.slice().sort((x, y) => x.amt - y.amt).map(x => `<tr><td>${esc(x.sub)}${q.rec === x.sub ? ' ' + pill('Recommended', 'green') : ''}</td><td>${money(x.amt)}</td><td>${md ? ((x.amt - md) / md * 100 > 0 ? '+' : '') + Math.round((x.amt - md) / md * 100) + '%' : ''}</td><td>${x.d}</td><td>${x.gaps ? pill(x.gaps + ' to check', 'amber') : pill('None', 'green')}</td><td class="tiny">${x.gaps ? 'Level before comparing' : ''}</td></tr>`), 'inner') : '<div class="empty">No quotes yet. Chasing runs automatically: emails day 2 and 4, calls day 5 and 6.</div>'}</td></tr>` : ''}`;
    });
    return {
      html: head('Quotes', 'Every trade package: how many quotes are in, the price range and where levelling is at. Click a row for each subbie\'s quote.', sample) +
        kpis([kpi(rec + '/' + inv, 'Quotes in (live jobs)', '', Math.round(rec / Math.max(1, inv) * 100) + '% response'), kpi(all.filter(q => q.quotes.length < 3).length, 'Packages under 3 quotes', 'warn'), kpi(all.filter(q => q.levelled === 'In progress').length, 'Being levelled'), kpi(DB.quotes.filter(q => q.levelled === 'Delivered' || q.levelled === 'Done').length, 'Compared and sent')]) +
        `<div class="chips" style="margin-bottom:12px">${[['live', 'Live'], ['short', 'Under 3 quotes'], ['all', 'All']].map(([k, l]) => `<button class="chip ${qFilter === k ? 'on' : ''}" data-qf="${k}">${l}</button>`).join('')}</div>` +
        card('', table([['Trade'], ['Client'], ['Quotes in'], ['Lowest'], ['Median'], ['Spread'], ['Due'], ['Levelling']], tr, 'clickable')),
      bind(el, re) {
        el.querySelectorAll('[data-qf]').forEach(b => b.onclick = () => { qFilter = b.dataset.qf; re(); });
        el.querySelectorAll('[data-q]').forEach(r => r.onclick = () => { openQ[r.dataset.q] = !openQ[r.dataset.q]; re(); });
      }
    };
  }
  const openQ = {};

  /* ---------------------------------------------------------------- INVOICING */
  function invoicing() {
    const mth = TODAY.slice(0, 7);
    const thisM = DB.invoices.filter(i => i.issued.slice(0, 7) === mth);
    const paidOnline = DB.invoices.filter(i => i.status === 'Paid' && /online/i.test(i.method));
    const unpaid = DB.invoices.filter(i => i.status !== 'Paid');
    const st = i => i.status === 'Paid' ? pill('Paid ' + fds(i.paid), 'green') : days(i.due) < 0 ? pill(Math.abs(days(i.due)) + ' days overdue', 'red') : pill('Due ' + fds(i.due), 'amber');
    const row = i => `<tr><td><b>${i.id}</b><small class="d">${esc(i.note || jobName(i.job))}</small></td><td>${esc(client(i.client).name)}</td><td>${fds(i.issued)}</td><td class="r">${money(i.amt, 2)}</td><td>${esc(i.method)}</td><td>${st(i)}</td>
      <td>${i.status !== 'Paid' ? `<button class="btn ghost sm" data-paid="${i.id}">Mark paid</button>` : ''}</td></tr>`;
    return {
      html: head('Invoicing', 'What we invoiced this month, what was paid online, and what still needs an invoice. 14-day terms.', sample) +
        `<div class="onote">GST: WeQuote is not registered for GST yet, so invoices show no GST. Once registered, prices become + GST and invoices become tax invoices.</div>` +
        kpis([kpi(money(sum(thisM, i => i.amt)), 'Invoiced this month', '', thisM.length + ' invoices'), kpi(money(sum(paidOnline, i => i.amt)), 'Paid online (card)', 'ok', paidOnline.length + ' payments'), kpi(money(sum(unpaid, i => i.amt)), 'Waiting for payment', unpaid.some(i => days(i.due) < 0) ? 'hot' : ''), kpi(money(sum(DB.toInvoice, t => t.amt)), 'Still to invoice', DB.toInvoice.length ? 'warn' : '', DB.toInvoice.length + ' jobs')]) +
        card('Needs an invoice', table([['Job'], ['Client'], ['Amount', 'r'], ['']], DB.toInvoice.map(t => `<tr><td><b>${esc(t.what)}</b><small class="d">${esc(t.job)}</small></td><td>${esc(client(t.client).name)}</td><td class="r">${money(t.amt, 2)}</td><td><button class="btn sm" data-inv="${t.id}">Create invoice</button></td></tr>`))) +
        card('Invoices', table([['Invoice'], ['Client'], ['Issued'], ['Amount', 'r'], ['Paid by'], ['Status'], ['']], DB.invoices.slice().sort((a, b) => b.issued.localeCompare(a.issued)).map(row))) +
        `<p class="tiny">Live: invoices come from C_Jobs / F_Invoices in the Operations Sheet; card payments are matched from Stripe automatically. "Create invoice" drafts it for Tam to check before it is emailed from accounts@.</p>`,
      bind(el, re) {
        el.querySelectorAll('[data-inv]').forEach(b => b.onclick = () => {
          const t = DB.toInvoice.find(x => x.id === b.dataset.inv); const n = 9000 + DB.invoices.length + 1;
          DB.invoices.push({ id: 'INV-' + n, job: t.job, client: t.client, amt: t.amt, issued: TODAY, due: addD(14), status: 'Sent', method: 'Bank transfer', note: t.what });
          DB.toInvoice = DB.toInvoice.filter(x => x !== t); save(); re('Invoice INV-' + n + ' created (demo: not emailed)');
        });
        el.querySelectorAll('[data-paid]').forEach(b => b.onclick = () => { const i = DB.invoices.find(x => x.id === b.dataset.paid); i.status = 'Paid'; i.paid = TODAY; save(); re(i.id + ' marked paid'); });
      }
    };
  }

  /* ---------------------------------------------------------------- EXPENSES */
  const CATS = ['Software & subscriptions', 'Website & domain', 'Registrations & licences', 'Phone & internet', 'Advertising & marketing', 'Professional fees (accountant, legal)', 'Insurance', 'Bank & payment fees', 'AI & calling services', 'Office & equipment', 'Travel & vehicle', 'Other'];
  const RULES = [[/google|workspace|microsoft|office ?365|canva|notion|n8n|zapier|github|cloudflare/i, 0], [/ventra|domain|hosting|godaddy|crazy ?domains/i, 1], [/asic|abn|business ?name|licen[cs]e|registration/i, 2], [/telstra|optus|vodafone|mobile|internet|nbn|phone/i, 3], [/linkedin|facebook|meta|ads|advert|print|flyer/i, 4], [/accountant|lawyer|legal|solicitor|bookkeep/i, 5], [/insur|biz ?cover|indemnity/i, 6], [/stripe|bank|paypal|fee/i, 7], [/anthropic|claude|openai|retell|twilio|vapi/i, 8], [/officeworks|laptop|monitor|printer|desk|chair/i, 9], [/fuel|uber|parking|myki|toll|bp|shell|ampol/i, 10]];
  const guessCat = s => { for (const [re, i] of RULES) if (re.test(s)) return CATS[i]; return 'Other'; };
  const fyOf = iso => { const d = new Date(iso + 'T00:00:00'); const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return 'FY' + y + '-' + String(y + 1).slice(2); };
  const qOf = iso => { const m = new Date(iso + 'T00:00:00').getMonth(); return ['Q3 Jan-Mar', 'Q3 Jan-Mar', 'Q3 Jan-Mar', 'Q4 Apr-Jun', 'Q4 Apr-Jun', 'Q4 Apr-Jun', 'Q1 Jul-Sep', 'Q1 Jul-Sep', 'Q1 Jul-Sep', 'Q2 Oct-Dec', 'Q2 Oct-Dec', 'Q2 Oct-Dec'][m]; };
  const folderOf = e => `F - Finance / Expenses / ${fyOf(e.date)} / ${qOf(e.date)} / ${e.cat}`;
  function expenses() {
    const fy = fyOf(TODAY), inFy = DB.expenses.filter(e => fyOf(e.date) === fy);
    const byCat = CATS.map(c => ({ l: c, v: sum(inFy.filter(e => e.cat === c), e => +e.amt || 0) })).filter(r => r.v > 0);
    return {
      html: head('Expenses', 'Attach a bill or receipt. It is sorted into the right category and folder for tax time.', sample) +
        `<label class="odrop" id="drop"><input type="file" id="billIn" multiple hidden accept=".pdf,.png,.jpg,.jpeg,.heic,.webp"><b>Drop bills here or tap to attach</b><span>PDF or photo. We read the supplier, date and amount and file it.</span></label>` +
        `<div class="onote">Not GST registered: no GST credits to claim yet. Keep every bill anyway (ATO record-keeping: 5 years). Once registered, the GST column fills in for BAS.</div>` +
        kpis([kpi(money(sum(inFy, e => +e.amt || 0), 2), 'Spent ' + fy.replace('FY', 'FY '), '', inFy.length + ' bills'), kpi(byCat.length, 'Categories used'), kpi(DB.expenses.filter(e => !e.amt).length, 'Need an amount', DB.expenses.some(e => !e.amt) ? 'warn' : '')]) +
        `<div class="ogrid2">` + card('Bills', table([['Date'], ['Supplier / file'], ['Amount', 'r'], ['Category'], ['Saved to']], DB.expenses.slice().sort((a, b) => b.date.localeCompare(a.date)).map(e => `<tr><td>${fds(e.date)}</td><td><b>${esc(e.supplier)}</b><small class="d">📎 ${esc(e.file)}</small></td>
          <td class="r"><input class="inp sm r" data-amt="${e.id}" inputmode="decimal" value="${e.amt ? (+e.amt).toFixed(2) : ''}" placeholder="0.00" aria-label="Amount"></td>
          <td><select class="sel" data-cat="${e.id}">${CATS.map(c => `<option ${c === e.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></td><td class="tiny">${esc(folderOf(e))}</td></tr>`)), '<button class="btn ghost sm" id="copyCsv">Copy CSV for accountant</button>') +
        card('This financial year by category', byCat.length ? hbar(byCat, v => money(v, 2)) : '<div class="empty">No bills yet.</div>') + `</div>` +
        `<p class="tiny">Live: files go to the shared drive folder shown, Claude reads each bill (supplier, ABN, date, amount, GST) into F_Expenses, and anything unclear becomes an action for Tam.</p>`,
      bind(el, re) {
        const add = files => {
          Array.from(files).forEach(f => {
            const name = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
            const m = f.name.match(/(\d+[.,]\d{2})/);
            DB.expenses.push({ id: uid('EXP'), date: TODAY, supplier: name.replace(/\b\w/g, c => c.toUpperCase()).slice(0, 40), file: f.name, amt: m ? +m[1].replace(',', '.') : 0, cat: guessCat(f.name) });
          });
          save(); re(files.length + ' bill' + (files.length === 1 ? '' : 's') + ' filed');
        };
        el.querySelector('#billIn').onchange = e => add(e.target.files);
        const d = el.querySelector('#drop');
        d.ondragover = e => { e.preventDefault(); d.classList.add('on'); }; d.ondragleave = () => d.classList.remove('on');
        d.ondrop = e => { e.preventDefault(); d.classList.remove('on'); if (e.dataTransfer.files.length) add(e.dataTransfer.files); };
        el.querySelectorAll('[data-cat]').forEach(s => s.onchange = () => { DB.expenses.find(x => x.id === s.dataset.cat).cat = s.value; save(); re('Moved to ' + s.value); });
        el.querySelectorAll('[data-amt]').forEach(s => s.onchange = () => { DB.expenses.find(x => x.id === s.dataset.amt).amt = parseFloat(s.value.replace(/[^0-9.]/g, '')) || 0; save(); re('Amount saved'); });
        el.querySelector('#copyCsv').onclick = () => {
          const csv = ['Date,Supplier,File,Amount,Category,Folder'].concat(DB.expenses.map(e => [e.date, e.supplier, e.file, (+e.amt || 0).toFixed(2), e.cat, folderOf(e)].map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','))).join('\n');
          (navigator.clipboard ? navigator.clipboard.writeText(csv) : Promise.reject()).then(() => re('CSV copied'), () => re('Copy blocked by the browser'));
        };
      }
    };
  }

  /* ---------------------------------------------------------------- SUPPORT */
  let tFilter = 'open';
  function support() {
    if (window.WQBridge) window.WQBridge.read().filter(e => e.from === 'client' && !DB.tickets.some(t => t.br === e.id)).forEach(e => {
      DB.tickets.unshift({ id: 'SUP-W' + e.id.slice(-4).toUpperCase(), br: e.id, client: 'CUS-9001', who: (e.name || 'Client') + ' (website)', ch: 'Website dashboard', subj: ({ chat: 'Message', urgent: 'Urgent follow-up', scope_ok: 'Scope approved', scope_change: 'Scope change', answer: 'Answered a subbie question', docs: 'New documents' }[e.kind] || 'Update') + (e.trade ? ' · ' + e.trade : '') + ': ' + String(e.text || '').slice(0, 70), opened: e.at.slice(0, 16), status: 'Open', owner: 'Tam', pri: e.kind === 'urgent' ? 'High' : 'Normal' });
      save();
    });
    const rows = DB.tickets.filter(t => tFilter === 'all' || (tFilter === 'open' ? t.status !== 'Resolved' : t.status === 'Resolved'));
    const age = t => { const h = Math.max(0, Math.round((Date.now() - new Date(t.opened).getTime()) / 36e5)); return h < 24 ? h + 'h' : Math.round(h / 24) + 'd'; };
    return {
      html: head('Customer support', 'Every question, request and complaint from builders and subbies, with who owns it. Target first reply: 2 business hours, Mon to Fri 8 am to 6 pm.', sample) +
        kpis([kpi(DB.tickets.filter(t => t.status === 'Open').length, 'Open', 'hot'), kpi(DB.tickets.filter(t => t.status === 'Waiting on us').length, 'Waiting on us', 'warn'), kpi(DB.tickets.filter(t => t.status === 'Waiting on client').length, 'Waiting on client'), kpi(DB.tickets.filter(t => t.status === 'Resolved').length, 'Resolved')]) +
        `<div class="chips" style="margin-bottom:12px">${[['open', 'Open'], ['done', 'Resolved'], ['all', 'All']].map(([k, l]) => `<button class="chip ${tFilter === k ? 'on' : ''}" data-tf="${k}">${l}</button>`).join('')}</div>` +
        card('', table([['Ticket'], ['From'], ['Channel'], ['Age'], ['Priority'], ['Owner'], ['Status']], rows.map(t => `<tr><td><b>${esc(t.subj)}</b><small class="d">${t.id}${t.note ? ' · ' + esc(t.note) : ''}</small></td><td>${esc(t.who)}<small class="d">${esc(client(t.client).name === '—' ? '' : client(t.client).name)}</small></td><td>${esc(t.ch)}</td><td>${age(t)}</td>
          <td>${pill(t.pri, t.pri === 'High' ? 'red' : '')}</td><td><select class="sel" data-own="${t.id}">${['Tam', 'Claude', 'Helper'].map(o => `<option ${o === t.owner ? 'selected' : ''}>${o}</option>`).join('')}</select></td>
          <td><select class="sel" data-st="${t.id}">${['Open', 'Waiting on us', 'Waiting on client', 'Resolved'].map(o => `<option ${o === t.status ? 'selected' : ''}>${o}</option>`).join('')}</select></td></tr>`))) +
        `<p class="tiny">Messages builders send from the website dashboard land here automatically. Reply to them from the project's "With client" chat.</p>`,
      bind(el, re) {
        el.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { tFilter = b.dataset.tf; re(); });
        el.querySelectorAll('[data-own]').forEach(s => s.onchange = () => { DB.tickets.find(t => t.id === s.dataset.own).owner = s.value; save(); re('Owner set'); });
        el.querySelectorAll('[data-st]').forEach(s => s.onchange = () => { DB.tickets.find(t => t.id === s.dataset.st).status = s.value; save(); re('Status: ' + s.value); });
      }
    };
  }

  /* ---------------------------------------------------------------- DISPUTES & COLLECTIONS */
  const FLOWS = {
    'Overdue invoice': ['Friendly reminder (day 1 overdue)', 'Second reminder + phone call (day 7)', 'Final notice: 7 days to pay (day 14)', 'Letter of demand (day 21)', 'Decide: payment plan, write off, or small claim at the Magistrates\' Court of Victoria'],
    'Refund request': ['Acknowledge within 1 business day', 'Check the terms and what was delivered', 'Offer: credit, partial or full refund', 'Confirm in writing and process', 'Note the lesson in Insights'],
    'Complaint': ['Acknowledge within 1 business day', 'Get the facts and documents', 'Propose a fix', 'Confirm in writing', 'Close and record'],
    'Privacy / unsubscribe': ['Acknowledge', 'Remove from lists within 5 business days', 'Confirm in writing'],
    'Contract question': ['Read the signed terms', 'Get advice if over $1,000 or unclear', 'Reply in writing']
  };
  function disputes() {
    const open = DB.cases.filter(c => !c.closed);
    const cardOf = c => { const f = FLOWS[c.type] || FLOWS.Complaint; return `<div class="dcase ${c.closed ? 'closed' : ''}"><div class="row wrapflex"><b>${esc(c.type)}</b>${pill(c.id)}<span class="sp"></span>${c.amt ? `<b>${money(c.amt)}</b>` : ''}${c.closed ? pill('Closed', 'green') : c.nextDue ? dueTag(c.nextDue) : ''}</div>
      <div class="tiny" style="margin:3px 0 8px">${esc(client(c.client).name === '—' ? '' : client(c.client).name + ' · ')}${esc(c.ref)} · opened ${fds(c.opened)}</div><div class="small">${esc(c.note)}</div>
      <ol class="dsteps">${f.map((s, i) => `<li class="${i < c.step || c.closed ? 'done' : i === c.step ? 'now' : ''}">${esc(s)}</li>`).join('')}</ol>
      ${c.closed ? '' : `<div class="row"><button class="btn sm" data-adv="${c.id}">${c.step >= f.length - 1 ? 'Close case' : 'Done: next step'}</button><button class="btn ghost sm" data-act="${c.id}">Make action item</button></div>`}</div>`; };
    return {
      html: head('Disputes & collections', 'Anything that might need a firm or legal response: overdue invoices, refund requests, complaints, privacy requests. Each one follows a set path so nothing is missed.', sample) +
        `<div class="onote">General process guide only, not legal advice. Check the signed WeQuote terms first, and get advice before a letter of demand or a claim.</div>` +
        kpis([kpi(open.length, 'Open cases', open.length ? 'hot' : ''), kpi(money(sum(open.filter(c => c.type === 'Overdue invoice'), c => c.amt)), 'Overdue money'), kpi(open.filter(c => c.nextDue && days(c.nextDue) <= 0).length, 'Step due today', 'warn')]) +
        `<div class="dgrid">${DB.cases.slice().sort((a, b) => (a.closed ? 1 : 0) - (b.closed ? 1 : 0)).map(cardOf).join('')}</div>` +
        card('Open a case', `<form class="oform" id="caseF"><select class="inp" name="type">${Object.keys(FLOWS).map(k => `<option>${k}</option>`).join('')}</select><select class="inp" name="client"><option value="">No client</option>${DB.clients.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select><input class="inp" name="ref" placeholder="Invoice / job / ticket ref"><input class="inp" name="amt" inputmode="decimal" placeholder="Amount $"><input class="inp" name="note" placeholder="What happened"><button class="btn">Open case</button></form>`),
      bind(el, re) {
        el.querySelectorAll('[data-adv]').forEach(b => b.onclick = () => { const c = DB.cases.find(x => x.id === b.dataset.adv), f = FLOWS[c.type] || FLOWS.Complaint; if (c.step >= f.length - 1) c.closed = true; else { c.step++; c.nextDue = addD(c.type === 'Overdue invoice' ? 7 : 1); } save(); re(c.closed ? 'Case closed' : 'Next step: ' + f[c.step]); });
        el.querySelectorAll('[data-act]').forEach(b => b.onclick = () => { const c = DB.cases.find(x => x.id === b.dataset.act), f = FLOWS[c.type] || FLOWS.Complaint; DB.actions.push({ id: uid('A'), text: f[c.step] + ' · ' + c.ref, job: '', owner: 'Tam', due: c.nextDue || addD(1), pri: 'P1', status: 'Open', src: 'Disputes' }); save(); re('Added to Action items'); });
        el.querySelector('#caseF').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); DB.cases.unshift({ id: 'DSP-' + (9001 + DB.cases.length), type: f.get('type'), client: f.get('client'), ref: f.get('ref') || '', amt: parseFloat(f.get('amt')) || 0, opened: TODAY, step: 0, nextDue: addD(1), note: f.get('note') || '' }); save(); re('Case opened'); };
      }
    };
  }

  /* ---------------------------------------------------------------- SCHEDULE (week planner) */
  const monOf = iso => addD(-((new Date(iso + 'T00:00:00').getDay() + 6) % 7), iso);
  let wkStart = monOf(TODAY), selDay = TODAY, pick = '';
  const PJ = ['WQ-DEMO-0001', 'WQ-DEMO-0002', 'WQ-DEMO-0003'];
  const SRC = { Contacts: 'contacts', Quotes: 'quotes', Projects: 'projects', Disputes: 'disputes', Support: 'support', Marketing: 'marketing', Insights: 'insights', Expenses: 'expenses', Milestone: 'milestones', 'Call notes': 'actions', Invoicing: 'invoicing', Sales: 'sales' };
  const NAME = { contacts: 'Contacts', quotes: 'Quotes', projects: 'Projects', disputes: 'Disputes', support: 'Support', marketing: 'Marketing', insights: 'Insights', expenses: 'Expenses', milestones: 'Milestones', invoicing: 'Invoicing', sales: 'Sales', actions: 'Action items' };
  const goOf = a => (a.job && PJ.includes(a.job) && ['Projects', 'Quotes'].includes(a.src)) ? { h: '#/p/' + a.job, l: 'Project' } : { h: '#/' + (SRC[a.src] || 'actions'), l: NAME[SRC[a.src] || 'actions'] };
  const est = a => a.mins || ({ P1: 45, P2: 30, P3: 20 }[a.pri] || 30);
  const fmtM = m => (m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') : m + 'm');
  const isWe = d => [0, 6].includes(new Date(d + 'T00:00:00').getDay());
  function W() {
    if (!DB.week) {
      DB.week = {}; DB.week[TODAY] = (DB.plan || []).slice();
      DB.actions.filter(a => a.status !== 'Done' && !DB.week[TODAY].includes(a.id) && a.due && days(a.due) >= 1 && days(a.due) <= 6).forEach(a => (DB.week[a.due] = DB.week[a.due] || []).push(a.id));
      save();
    }
    if (!DB.cap) DB.cap = { wd: 2, we: 4 };
    return DB.week;
  }
  const planOf = d => (W()[d] || []).map(id => DB.actions.find(a => a.id === id)).filter(Boolean);
  const whereIs = id => Object.keys(W()).find(d => W()[d].includes(id)) || '';
  const capOf = d => (isWe(d) ? DB.cap.we : DB.cap.wd) * 60;
  const loadOf = d => sum(planOf(d).filter(a => a.status !== 'Done'), est);
  function moveTo(id, d, idx) {
    const wk = W();
    Object.keys(wk).forEach(k => { wk[k] = wk[k].filter(x => x !== id); if (!wk[k].length) delete wk[k]; });
    if (d) { const l = wk[d] = wk[d] || []; l.splice(idx == null || idx > l.length ? l.length : idx, 0, id); }
    DB.plan = (wk[TODAY] || []).slice(); save();
  }
  if (!window.__wqSchedKey) { window.__wqSchedKey = 1; document.addEventListener('keydown', e => { if (e.key === 'Escape' && pick) { pick = ''; const c = document.querySelector('[data-pickcancel]'); c && c.click(); } }); }

  function schedule() {
    W();
    const ev = [];
    DB.jobs.filter(j => j.stage !== 'Delivered').forEach(j => { const h = PJ.includes(j.id) ? '#/p/' + j.id : '#/quotes', h2 = PJ.includes(j.id) ? '#/p/' + j.id : '#/projects'; ev.push({ d: j.quotesDue, t: 'Subbie quotes due', s: j.name, c: 'red', k: 'job', h }); ev.push({ d: j.close, t: 'Builder\'s tender closes', s: j.name, c: 'ink', k: 'job', h: h2 }); });
    DB.invoices.filter(i => i.status !== 'Paid').forEach(i => ev.push({ d: i.due, t: 'Invoice due ' + i.id, s: client(i.client).name, c: 'amber', k: 'money', h: days(i.due) < -6 ? '#/disputes' : '#/invoicing' }));
    DB.actions.filter(a => a.status !== 'Done' && a.due).forEach(a => ev.push({ d: a.due, t: a.text, s: a.owner, c: 'blue', k: 'action', h: goOf(a).h }));
    const wkDays = Array.from({ length: 7 }, (_, i) => addD(i, wkStart));
    const strip = Array.from({ length: 14 }, (_, i) => addD(i, wkStart));
    const late = ev.filter(e => days(e.d) < 0).sort((a, b) => a.d.localeCompare(b.d));
    const pickA = pick && DB.actions.find(a => a.id === pick);
    const roll = Object.keys(W()).filter(d => d < TODAY).flatMap(d => planOf(d).filter(a => a.status !== 'Done'));
    const backlog = DB.actions.filter(a => a.status !== 'Done' && !whereIs(a.id)).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
    const meta = (a, d) => `${esc(a.owner)} · ${fmtM(est(a))}${a.due && d && d > a.due ? ' · <em class="lateflag">after due ' + fds(a.due) + '</em>' : ''}`;
    const tcard = (a, d) => `<div class="wk-t ${a.status === 'Done' ? 'done' : ''} ${pick === a.id ? 'picked' : ''} p${a.pri.slice(1)}" data-drag="${a.id}" title="${esc(a.text)}"><button class="grip" data-pick="${a.id}" title="Move to another day" aria-label="Move to another day">⋮⋮</button><span class="dt"><b>${esc(a.text)}</b><small>${meta(a, d)}</small></span><span class="wgo" aria-hidden="true">${esc(goOf(a).l)} →</span></div>`;
    const col = d => {
      const past = d < TODAY, load = loadOf(d), cap = capOf(d), dl = ev.filter(e => e.d === d && e.k !== 'action');
      return `<div class="wcol ${past ? 'past' : ''} ${d === TODAY ? 'today' : ''} ${d === selDay ? 'cur' : ''} ${isWe(d) ? 'we' : ''} ${load > cap ? 'over' : ''}" data-drop="${d}" data-col="${d}">
        <button class="wcol-h" data-day="${d}"><span class="wd">${fd(d).split(' ')[0]}</span> <b>${new Date(d + 'T00:00:00').getDate()}</b>${d === TODAY ? ' <span class="wtoday">Today</span>' : ''}
          <span class="wload"><i style="width:${Math.min(100, load / Math.max(cap, 1) * 100)}%"></i></span><small>${fmtM(load)} of ${fmtM(cap)}${load > cap ? ' · over by ' + fmtM(load - cap) : ''}</small></button>
        ${dl.map(e => `<a class="wdl ${e.c}" href="${e.h}" title="Open">⚑ ${esc(e.t)}<small>${esc(e.s)}</small></a>`).join('')}
        ${planOf(d).map(a => tcard(a, d)).join('')}
        <div class="wdrop">${past ? 'Past day' : pickA ? 'Move here' : 'Drop here'}</div></div>`;
    };
    const dayItems = planOf(selDay);
    const dayLoad = loadOf(selDay), dayCap = capOf(selDay);
    const moveOpts = id => `<select class="inp sm" data-moveto="${id}" aria-label="Move to day"><option value="">Move to…</option>${strip.filter(d => d >= TODAY && d !== selDay).map(d => `<option value="${d}">${fd(d)}</option>`).join('')}<option value="-">Not scheduled</option></select>`;
    return {
      html: head('Schedule', 'Deadlines for every job and your plan for the week. Click a task to open it and act. Drag tasks between days, or tap ⋮⋮ then tap a day, so each day fits the hours you have.', sample) +
        `<div class="wstrip">${strip.map(d => { const n = ev.filter(e => e.d === d), p = planOf(d).filter(a => a.status !== 'Done').length; return `<button class="wday ${d === TODAY ? 'today' : ''} ${d === selDay ? 'cur' : ''} ${isWe(d) ? 'we' : ''} ${d < TODAY ? 'past' : ''} ${loadOf(d) > capOf(d) ? 'over' : ''}" data-day="${d}"><div class="wd">${fd(d).split(' ')[0]}</div><div class="wn">${new Date(d + 'T00:00:00').getDate()}</div>${n.slice(0, 3).map(e => `<i class="${e.c}" title="${esc(e.t + ' · ' + e.s)}"></i>`).join('')}${n.length > 3 ? `<small>+${n.length - 3}</small>` : ''}${p ? `<small class="wp">${p} planned</small>` : ''}</button>`; }).join('')}</div>` +
        (pickA ? `<div class="wpick">Moving <b>${esc(pickA.text)}</b>. Tap a day on the week or in the strip above. <button class="btn ghost sm" data-tobk>Unschedule</button> <button class="btn ghost sm" data-pickcancel>Cancel</button></div>` : '') +
        card(`Week plan · ${fds(wkDays[0])} – ${fds(wkDays[6])}`,
          (roll.length ? `<div class="wroll">${roll.length} unfinished from earlier days. <button class="btn sm" data-roll>Move to today</button></div>` : '') +
          `<div class="wkb ${pickA ? 'picking' : ''}">${wkDays.map(col).join('')}</div>
          <div class="wcap tiny">Hours a day for WeQuote: weekdays <input class="inp sm" data-cap="wd" value="${DB.cap.wd}" inputmode="decimal"> weekends <input class="inp sm" data-cap="we" value="${DB.cap.we}" inputmode="decimal"> · Time per task: P1 45m, P2 30m, P3 20m unless set on the task.</div>`,
          `<span class="wnav"><button class="btn ghost sm" data-wk="-7" aria-label="Previous week">‹</button><button class="btn ghost sm" data-wk="0">This week</button><button class="btn ghost sm" data-wk="7" aria-label="Next week">›</button></span>`) +
        `<div class="ogrid2">` +
        card(`Plan for ${selDay === TODAY ? 'today, ' : ''}${fd(selDay)}`, `<div class="wdaylist" data-drop="${selDay}"><ol class="dnd" id="dnd">${dayItems.map(a => `<li data-drag="${a.id}" data-id="${a.id}" class="${a.status === 'Done' ? 'done' : ''} ${pick === a.id ? 'picked' : ''}"><button class="grip" data-pick="${a.id}" title="Move to another day" aria-label="Move to another day">⋮⋮</button><input type="checkbox" data-done="${a.id}" ${a.status === 'Done' ? 'checked' : ''} aria-label="Done"><span class="dt"><b>${esc(a.text)}</b><small>${meta(a, selDay)}${a.job ? ' · ' + esc(jobName(a.job)) : ''}</small></span><span class="lictl">${pill(a.pri, a.pri === 'P1' ? 'red' : '')}<span class="wgo" title="Open in ${esc(goOf(a).l)}">${esc(goOf(a).l)} →</span><span class="sp"></span><span class="mv"><button data-up="${a.id}" aria-label="Move up">↑</button><button data-dn="${a.id}" aria-label="Move down">↓</button></span>${moveOpts(a.id)}</span></li>`).join('') || '<li class="empty">Nothing planned for this day. Drag a task here or add one below.</li>'}</ol></div>
          ${backlog.length && selDay >= TODAY ? `<div class="tiny" style="margin:10px 0 6px">Add to this day:</div>${backlog.slice(0, 6).map(a => `<button class="chip" data-addp="${a.id}">+ ${esc(a.text)}</button>`).join(' ')}` : ''}`,
          `<span class="tiny ${dayLoad > dayCap ? 'warn' : ''}">${dayItems.filter(a => a.status === 'Done').length}/${dayItems.length} done · ${fmtM(dayLoad)} of ${fmtM(dayCap)}</span>`) +
        card('Not scheduled yet', `<div class="wbk" data-drop="-">${backlog.map(a => `<div class="wk-t bk ${pick === a.id ? 'picked' : ''} p${a.pri.slice(1)}" data-drag="${a.id}"><button class="grip" data-pick="${a.id}" title="Move to another day" aria-label="Move to another day">⋮⋮</button><span class="dt"><b>${esc(a.text)}</b><small>${esc(a.owner)} · ${fmtM(est(a))}${a.job ? ' · ' + esc(jobName(a.job)) : ''}</small></span>${a.due ? dueTag(a.due) : ''}</div>`).join('') || '<div class="empty tiny">Every open task has a day.</div>'}</div><p class="tiny">Click a task to open it. Drag onto a day, or tap ⋮⋮ then a day. Drop a task here to take it off the plan.</p>`, `<span class="tiny">${backlog.length} open</span>`) +
        `</div>` +
        card('Coming up', `<ul class="olist">${late.map(e => `<li class="late"><a class="cu" href="${e.h}"><span><b>${esc(e.t)}</b><small>${esc(e.s)}</small></span>${dueTag(e.d)}<span class="cugo">→</span></a></li>`).join('')}${ev.filter(e => days(e.d) >= 0 && days(e.d) <= 14).sort((a, b) => a.d.localeCompare(b.d)).map(e => `<li><a class="cu" href="${e.h}"><span><b>${esc(e.t)}</b><small>${esc(e.s)}</small></span><span class="flag ${e.c === 'red' ? 'red' : e.c === 'amber' ? 'amber' : ''}">${rel(e.d)}</span><span class="cugo">→</span></a></li>`).join('')}</ul>`),
      bind(el, re) {
        const drop = (id, d, idx) => {
          if (d && d !== '-' && d < TODAY) { re('That day has passed. Pick today or later.'); return; }
          moveTo(id, d === '-' ? '' : d, idx); pick = '';
          const a = DB.actions.find(x => x.id === id);
          re(d === '-' ? 'Taken off the plan' : 'Planned for ' + (d === TODAY ? 'today' : fd(d)) + (a && a.due && d > a.due ? ' (after its due date)' : ''));
        };
        let justDragged = false;
        // click a task: open the page to act on it. Tap ⋮⋮ to pick it, then tap a day to move it
        el.querySelectorAll('[data-drag]').forEach(t => t.addEventListener('click', e => {
          if (justDragged || e.target.closest('button,input,select,label')) return;
          e.stopPropagation(); const a = DB.actions.find(x => x.id === t.dataset.drag); if (a) location.hash = goOf(a).h;
        }));
        el.querySelectorAll('[data-pick]').forEach(g => g.addEventListener('click', e => {
          e.stopPropagation(); if (justDragged) return; pick = pick === g.dataset.pick ? '' : g.dataset.pick; re();
        }));
        el.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', e => {
          e.stopPropagation(); const d = b.dataset.day;
          if (pick) return drop(pick, d);
          selDay = d; if (d < wkStart || d > addD(6, wkStart)) wkStart = monOf(d); re();
        }));
        el.querySelectorAll('.wcol').forEach(c => c.addEventListener('click', e => {
          if (justDragged || e.target.closest('[data-drag],button,input,select,a')) return;
          if (pick) return drop(pick, c.dataset.col);
          selDay = c.dataset.col; re();
        }));
        const pc = el.querySelector('[data-pickcancel]'); if (pc) pc.onclick = () => { pick = ''; re(); };
        const tb = el.querySelector('[data-tobk]'); if (tb) tb.onclick = () => drop(pick, '-');
        el.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => { const n = +b.dataset.wk; wkStart = n ? addD(n, wkStart) : monOf(TODAY); if (!n) selDay = TODAY; else if (selDay < wkStart || selDay > addD(6, wkStart)) selDay = wkStart < TODAY && addD(6, wkStart) >= TODAY ? TODAY : wkStart; re(); });
        const rb = el.querySelector('[data-roll]'); if (rb) rb.onclick = () => { roll.forEach(a => moveTo(a.id, TODAY)); re(roll.length + ' moved to today'); };
        el.querySelectorAll('[data-cap]').forEach(i => i.onchange = () => { DB.cap[i.dataset.cap] = Math.max(0, parseFloat(i.value) || 0); save(); re('Hours saved'); });
        el.querySelectorAll('[data-moveto]').forEach(s => s.onchange = () => { if (s.value) drop(s.dataset.moveto, s.value); });
        // drag: whole card with a mouse, the ⋮⋮ grip on touch
        el.onpointerdown = e => {
          const it = e.target.closest('[data-drag]'); if (!it || e.target.closest('button:not(.grip),input,select,label')) return;
          if (e.pointerType !== 'mouse' && !e.target.closest('.grip')) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          const id = it.dataset.drag, x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null;
          if (e.pointerType !== 'mouse') e.preventDefault();
          const mv = ev => {
            if (!ghost) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return; ghost = it.cloneNode(true); ghost.className += ' wghost'; ghost.style.width = it.offsetWidth + 'px'; document.body.appendChild(ghost); it.classList.add('drag'); }
            ev.preventDefault(); ghost.style.left = ev.clientX + 8 + 'px'; ghost.style.top = ev.clientY + 8 + 'px';
            const t = document.elementFromPoint(ev.clientX, ev.clientY); const z = t && t.closest && t.closest('[data-drop]');
            if (z !== over) { over && over.classList.remove('over-drop'); over = z && el.contains(z) ? z : null; over && over.classList.add('over-drop'); }
          };
          const up = ev => {
            document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
            if (!ghost) return; ghost.remove(); it.classList.remove('drag'); over && over.classList.remove('over-drop');
            justDragged = true; setTimeout(() => { justDragged = false; }, 50);
            if (!over || ev.type === 'pointercancel') return;
            const sibs = Array.from(over.querySelectorAll('[data-drag]')).filter(s => s.dataset.drag !== id);
            const idx = sibs.filter(s => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 < ev.clientY; }).length;
            drop(id, over.dataset.drop, idx);
          };
          document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
        };
        const mvd = (id, dlt) => { const l = W()[selDay] || [], i = l.indexOf(id), j = i + dlt; if (i < 0 || j < 0 || j >= l.length) return; l.splice(j, 0, l.splice(i, 1)[0]); DB.plan = (W()[TODAY] || []).slice(); save(); re(); };
        el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => mvd(b.dataset.up, -1));
        el.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => mvd(b.dataset.dn, 1));
        el.querySelectorAll('[data-addp]').forEach(b => b.onclick = () => drop(b.dataset.addp, selDay));
        el.querySelectorAll('[data-done]').forEach(c => c.onchange = () => { const a = DB.actions.find(x => x.id === c.dataset.done); setStage(a, c.checked ? 'Done' : 'In progress'); re(c.checked ? 'Done' : 'Reopened'); });
      }
    };
  }

  /* ---------------------------------------------------------------- ACTION ITEMS */
  const URG = { High: 3, Medium: 2, Low: 1 };
  const score = a => { const j = job(a.job); const u = j ? URG[j.urgency] || 1 : 1; const p = { P1: 3, P2: 2, P3: 1 }[a.pri] || 1; const d = a.due ? days(a.due) : 30; return p * 10 + u * 5 + (d < 0 ? 20 : d === 0 ? 12 : d <= 2 ? 6 : 0); };
  const ASTG = ['Not started', 'Started', 'In progress', 'Done'];
  const SPCT = { 'Not started': 0, Started: 25, 'In progress': 60, Done: 100 };
  const SCOL = { 'Not started': '#BDBDB8', Started: '#C9913A', 'In progress': '#5B84B1', Done: '#3F8F66' };
  const stOf = a => (ASTG.includes(a.status) ? a.status : 'Not started');
  const nowStamp = () => { const d = new Date(); return isoOf(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const fstamp = s => { if (!s) return ''; const [d, t] = s.split(' '); return (d === TODAY ? 'Today' : d === addD(-1) ? 'Yesterday' : fds(d)) + (t ? ' ' + t : ''); };
  function setStage(a, st, by) {
    const was = stOf(a); if (was === st) return;
    a.status = st; a.doneAt = st === 'Done' ? TODAY : ''; if (st !== 'Not started' && !a.startedAt) a.startedAt = TODAY;
    (a.log = a.log || []).push({ by: by || 'Tam', at: nowStamp(), sys: true, text: was + ' → ' + st }); save(); liveStage(a, st);
  }
  function migrateActions() {
    if (DB.actV2) return; DB.actV2 = 1;
    const s = (id, st, extra) => { const a = DB.actions.find(x => x.id === id); if (a && stOf(a) === 'Not started' && a.status !== 'Done') Object.assign(a, { status: st, startedAt: addD(-1) }, extra || {}); };
    s('A-02', 'In progress', { note: '2 of 3 plasterboard quotes in. Bravo Plastering still to come.', log: [{ by: 'Claude', at: addD(-1) + ' 16:10', sys: true, text: 'Not started → Started' }, { by: 'Claude', at: TODAY + ' 09:05', sys: true, text: 'Started → In progress' }, { by: 'Claude', at: TODAY + ' 09:06', text: 'Compared Alpha and Charlie. Charlie excludes patching to existing walls, adjusted +$1,850.' }] });
    s('A-04', 'Started', { log: [{ by: 'Tam', at: TODAY + ' 08:40', sys: true, text: 'Not started → Started' }, { by: 'Tam', at: TODAY + ' 08:41', text: 'Checking tile spec with the builder before I approve.' }] });
    s('A-05', 'Started', { log: [{ by: 'Claude', at: TODAY + ' 10:20', sys: true, text: 'Not started → Started' }] });
    s('A-07', 'In progress', { note: 'Offer: re-run ceilings to 2 more subbies at no charge, or 50% refund of that trade.', log: [{ by: 'Tam', at: addD(-1) + ' 15:30', sys: true, text: 'Not started → In progress' }] });
    save();
  }
  /* click-to-call: phone numbers below are ACMA-reserved fictional numbers (03 5550 xxxx, 0491 57x xxx) */
  const CALL_APPS = { tel: 'Phone app on this device', hubspot: 'HubSpot', aircall: 'Aircall', justcall: 'JustCall', dialpad: 'Dialpad' };
  function callCfg() { if (!DB.callCfg) { const c = (window.WQ_PORTAL_CONFIG || {}).CALLING || {}; DB.callCfg = { app: c.provider || 'hubspot', portalId: c.hubspotPortalId || '' }; } return DB.callCfg; }
  function migrateCalls() {
    if (DB.actV3) return; DB.actV3 = 1;
    const c = (id, list) => { const a = DB.actions.find(x => x.id === id); if (a && !a.calls) a.calls = list; };
    c('A-01', [{ n: 'Alpha Painting (sample)', r: 'Estimator', ph: '03 5550 1201' }, { n: 'Bravo Painters (sample)', r: 'Owner', ph: '0491 570 156' }, { n: 'Echo Coatings (sample)', r: 'Office', ph: '03 5550 1388' }]);
    c('A-03', [{ n: 'Sam Estimator', r: 'Demo Builder Pty Ltd', ph: '0491 570 157' }]);
    c('A-06', [{ n: 'Alex Contracts', r: 'Other Builder Pty Ltd (accounts)', ph: '03 5550 2290' }]);
    c('A-07', [{ n: 'Jordan Lee', r: 'Sample Fitouts Pty Ltd', ph: '0491 570 158' }]);
    c('A-04', [{ n: 'Alex Contracts', r: 'Other Builder Pty Ltd', ph: '03 5550 2290' }]);
    save();
  }
  const telOf = ph => 'tel:' + (ph || '').replace(/[^\d+]/g, '').replace(/^0/, '+61');
  const callHref = c => { const cfg = callCfg(); return cfg.app === 'hubspot' && cfg.portalId && c.hs ? `https://app.hubspot.com/contacts/${encodeURIComponent(cfg.portalId)}/record/0-1/${encodeURIComponent(c.hs)}` : telOf(c.ph); };
  /* ---------------------------------------------------------------- AI call notes (demo reader; live = Claude via Portal.gs) */
  const SAMPLE_TX = {
    '03 5550 1201': { tx: "Tam: Hi, it's Tam from WeQuote. Quick heads-up, this call is recorded and transcribed so I don't miss anything, is that OK?\nAlpha: Yeah, no worries.\nTam: Just checking on the painting quote for the Richmond office fit-out, Level 3.\nAlpha: We're on it. Can you email me the latest drawings? I've only got Rev B.\nTam: Sure, Rev C came out Monday. I'll send it through today.\nAlpha: Good. I'll have the quote to you by Friday.\nTam: Perfect, thanks mate.", sum: ['Alpha Painting is pricing the Richmond fit-out and will send the quote by Friday.', 'They only have drawings Rev B and need Rev C.'], props: j => [
      { t: 'email', to: 'Alpha Painting (sample)', subj: 'Office fit-out, Level 3 Richmond: drawings Rev C', body: "Hi,\n\nThanks for the chat today. Attached are the current drawings (Rev C, issued Monday) for the Level 3 office fit-out in Richmond.\n\nAs discussed, could you send your painting quote by Friday?\n\nCheers,\nTam\nWeQuote" },
      { t: 'action', text: 'Check Alpha Painting quote arrived (Richmond)', due: nextDow(5), owner: 'Claude', pri: 'P2' },
      { t: 'stage', st: 'In progress' }] },
    '0491 570 156': { tx: "Tam: Hi, Tam from WeQuote. This call is recorded and transcribed for my notes, all good?\nBravo: Yep.\nTam: Following up the painting RFQ for the Richmond office fit-out.\nBravo: Sorry mate, we're flat out until February. Can't price it.\nTam: No problem, thanks for letting me know. Keep you on the list for next year?\nBravo: Yeah, definitely.", sum: ['Bravo Painters declined: fully booked until February.', 'Happy to stay on the list for 2027 jobs.'], props: j => [
      { t: 'action', text: 'Find a replacement painter for Richmond (Bravo declined)', due: addD(1), owner: 'Claude', pri: 'P1' },
      { t: 'note', text: 'Bravo Painters: declined (busy until Feb). Keep on list for 2027.' }] },
    '0491 570 157': { tx: "Tam: Hi Sam, Tam here. I record and transcribe calls for my notes, that OK?\nSam: Sure.\nTam: The medical centre comparison is nearly done. Tiling and joinery both have 3-plus quotes.\nSam: Great. Can I have it by 10am tomorrow? We lodge at midday.\nTam: Yes, you'll have it by 10.\nSam: Also, can you add a vinyl flooring package? Same job.\nTam: Will do, I'll send the RFQ out today.", sum: ['Sam needs the medical centre comparison by 10am tomorrow (tender lodges midday).', 'Sam asked to add a vinyl flooring package to the same job.'], props: j => [
      { t: 'email', to: 'Sam Estimator', subj: 'Medical centre refurbishment: comparison by 10am + flooring added', body: "Hi Sam,\n\nThanks for the call. Confirming:\n- Tiling and joinery comparison to you by 10am tomorrow.\n- Vinyl flooring added as a new package. RFQs go out today. Pricing for the extra trade is in your account before you pay.\n\nCheers,\nTam" },
      { t: 'job', job: 'WQ-DEMO-0002', addTrade: 'FLOOR', label: 'Add Floor coverings package to Medical centre refurbishment' },
      { t: 'due', due: addD(1), label: 'Set this item due tomorrow (10am deadline)' },
      { t: 'stage', st: 'In progress' }] },
    '03 5550 2290': { tx: "Tam: Hi Alex, Tam from WeQuote. Heads-up this call is recorded and transcribed. Calling about invoice INV-9005.\nAlex: Yes, sorry, it got stuck in approvals. It's approved now and goes out in Tuesday's pay run.\nTam: Great, thanks. I'll pencil that in.", sum: ['INV-9005 is approved and will be paid in next Tuesday\'s pay run.'], props: j => [
      { t: 'email', to: 'Alex Contracts', subj: 'INV-9005: thanks for the update', body: "Hi Alex,\n\nThanks for the call. Noted that INV-9005 is approved and will be paid in Tuesday's pay run.\n\nCheers,\nTam\nWeQuote" },
      { t: 'action', text: 'Check INV-9005 paid (promised in Tuesday pay run)', due: nextDow(2), owner: 'Claude', pri: 'P2' },
      { t: 'stage', st: 'Done' }] },
    '0491 570 158': { tx: "Tam: Hi Jordan, Tam from WeQuote. Just so you know, I record and transcribe calls for my notes.\nJordan: That's fine.\nTam: About the ceilings, we only got 2 quotes. I can re-run it to 2 more subbies at no charge, or refund 50% of that trade.\nJordan: Re-run it please, I'd rather have the extra prices.\nTam: Done, I'll have them to you within 5 working days.", sum: ['Jordan chose the free re-run of the ceilings package (2 more subbies).', 'Promised extra quotes within 5 working days.'], props: j => [
      { t: 'email', to: 'Jordan Lee', subj: 'Retail tenancy ceilings: re-run confirmed', body: "Hi Jordan,\n\nThanks for the chat. Confirming we're re-running the ceilings package to 2 more subcontractors at no charge. You'll have the extra quotes within 5 working days.\n\nCheers,\nTam" },
      { t: 'action', text: 'Send ceilings RFQ to 2 more subbies (Southbank re-run)', due: addD(1), owner: 'Claude', pri: 'P1' },
      { t: 'stage', st: 'Done' }] }
  };
  const nextDow = dow => { let d = addD(1); while (new Date(d + 'T00:00:00').getDay() !== dow) d = addD(1, d); return d; };
  function readCall(a, c, tx) {
    const s = SAMPLE_TX[c.ph];
    if (s && tx.trim() === s.tx.trim()) return { sum: s.sum, props: s.props(a).map((p, i) => Object.assign({ k: i, st: p.st, status: 'new' }, p)) };
    // demo fallback: simple keyword reading so pasted text does something; live = Claude reads it properly
    const L = tx.toLowerCase(), props = [], sum = [];
    const day = (L.match(/\b(monday|tuesday|wednesday|thursday|friday)\b/) || [])[1];
    const due = day ? nextDow(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(day)) : addD(2);
    if (/\bquote\b/.test(L)) { sum.push('Quote discussed' + (day ? ', expected ' + day[0].toUpperCase() + day.slice(1) : '') + '.'); props.push({ t: 'action', text: 'Follow up quote from ' + c.n, due, owner: 'Claude', pri: 'P2' }); }
    if (/\b(email|send|drawings?|attach)/.test(L)) { sum.push('They asked for something by email.'); props.push({ t: 'email', to: c.n, subj: 'Following up our call', body: 'Hi,\n\nThanks for the call today. As discussed, please find the details attached.\n\nCheers,\nTam\nWeQuote' }); }
    if (/(can't|cannot|not interested|too busy|flat out|decline)/.test(L)) { sum.push(c.n + ' can\'t help this time.'); props.push({ t: 'note', text: c.n + ': declined on this job.' }); }
    if (/\b(paid|pay run|payment)\b/.test(L)) { sum.push('Payment discussed.'); props.push({ t: 'action', text: 'Check payment received', due, owner: 'Claude', pri: 'P2' }); }
    if (!sum.length) sum.push('No clear actions found. Add a comment if something needs doing.');
    props.push({ t: 'stage', st: 'In progress' });
    return { sum, props: props.map((p, i) => Object.assign({ k: i, status: 'new' }, p)) };
  }
  const propLabel = (p, a) => p.t === 'email' ? `Email ${esc(p.to)}: “${esc(p.subj)}”` : p.t === 'action' ? `New action: ${esc(p.text)} · ${esc(p.owner)} · due ${fd(p.due)}` : p.t === 'stage' ? `Move this item to ${esc(p.st)}` : p.t === 'job' || p.t === 'due' ? esc(p.label) : `Add note: ${esc(p.text)}`;
  const propIcon = { email: '✉️', action: '➕', stage: '⏩', job: '🏗️', due: '📅', note: '📝' };
  function applyProp(a, p) {
    const by = 'Tam', at = nowStamp(), L = m => (a.log = a.log || []).push({ by, at, ai: true, text: '🤖 From call notes: ' + m });
    if (p.t === 'email') L('email to ' + p.to + ' approved, queued to send from quotes@ (demo: nothing was sent)');
    if (p.t === 'action') { const id = uid('A'); DB.actions.push({ id, text: p.text, job: a.job, owner: p.owner, due: p.due, pri: p.pri, status: 'Not started', src: 'Call notes', log: [] }); const wk = W(); (wk[p.due] = wk[p.due] || []).push(id); L('added action "' + p.text + '", planned ' + fd(p.due)); }
    if (p.t === 'stage') setStage(a, p.st, 'Tam');
    if (p.t === 'due') { a.due = p.due; L('due date set to ' + fd(p.due)); }
    if (p.t === 'job') { const j = job(p.job); if (j && p.addTrade && !j.trades.includes(p.addTrade)) j.trades.push(p.addTrade); L(p.label); }
    if (p.t === 'note') { a.note = (a.note ? a.note + '\n' : '') + p.text; L('note added'); }
    p.status = 'done'; save();
  }
  let aNotes = null;
  function notesPanel(a) {
    if (!aNotes || aNotes.id !== a.id) return '';
    const c = a.calls[aNotes.i], cn = ((a.cn = a.cn || {})[aNotes.i] = a.cn[aNotes.i] || {});
    const s = SAMPLE_TX[c.ph];
    return `<div class="acn"><div class="acn-h"><b>📝 Call notes · ${esc(c.n)}</b><button type="button" class="btn ghost sm" data-cnx>Close</button></div>
      ${cn.res ? '' : `<label class="acn-ok"><input type="checkbox" data-cnok ${cn.ok ? 'checked' : ''}> I told them at the start that the call is recorded and transcribed, and they were OK with it</label>
      <textarea class="inp" data-cntx rows="6" placeholder="Live: the transcript arrives here by itself after the call (Pocket recorder or HubSpot). For now, paste a transcript or your rough notes.">${esc(cn.tx || '')}</textarea>
      <div class="row" style="gap:6px;flex-wrap:wrap">${s ? '<button type="button" class="btn ghost sm" data-cnsample>Load sample transcript</button>' : ''}<button type="button" class="btn sm" data-cnread ${cn.ok ? '' : 'disabled'}>🤖 Read and suggest actions</button>${cn.ok ? '' : '<span class="tiny">Tick the consent box first.</span>'}</div>`}
      ${cn.res ? `<div class="acn-sum"><div class="tiny b">Summary</div><ul>${cn.res.sum.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="tiny b">Suggested actions <span class="no">(nothing happens until you approve)</span></div>
        <ul class="acn-props">${cn.res.props.map(p => `<li class="${p.status}"><span class="pi">${propIcon[p.t]}</span><span class="pt">${propLabel(p, a)}${p.t === 'email' ? `<details><summary>Show draft</summary><pre>${esc(p.body)}</pre></details>` : ''}</span>${p.status === 'new' ? `<button type="button" class="btn sm" data-cnap="${p.k}">${p.t === 'email' ? 'Approve email' : 'Apply'}</button><button type="button" class="btn ghost sm" data-cndis="${p.k}">Dismiss</button>` : `<span class="${p.status === 'done' ? 'ok' : 'no'} small">${p.status === 'done' ? '✓ Done' : 'Dismissed'}</span>`}</li>`).join('')}</ul>
        <div class="row" style="gap:6px"><button type="button" class="btn ghost sm" data-cnall ${cn.res.props.some(p => p.status === 'new') ? '' : 'disabled'}>Apply all</button><button type="button" class="btn ghost sm" data-cnredo>Edit transcript</button></div>
        <details class="acn-tx"><summary>Transcript</summary><pre>${esc(cn.tx)}</pre></details>` : ''}
      <p class="tiny">Demo: sample transcripts and a simple keyword reader. Live: Claude reads the whole conversation and suggests the same kinds of actions. Emails are only drafts until you approve them.</p></div>`;
  }
  function bindNotes(el, re, A) {
    const cur = () => { const a = A(aNotes.id); return [a, a.cn[aNotes.i], a.calls[aNotes.i]]; };
    el.querySelectorAll('[data-cnopen]').forEach(b => b.onclick = e => { e.stopPropagation(); const [id, i] = b.dataset.cnopen.split('|'); aOpen = id; aNotes = { id, i: +i }; re(); });
    if (!aNotes) return;
    const q = s => el.querySelector(s);
    if (q('[data-cnx]')) q('[data-cnx]').onclick = () => { aNotes = null; re(); };
    if (q('[data-cntx]')) q('[data-cntx]').oninput = e => { cur()[1].tx = e.target.value; save(); };
    if (q('[data-cnok]')) q('[data-cnok]').onchange = e => { cur()[1].ok = e.target.checked; save(); re(); };
    if (q('[data-cnsample]')) q('[data-cnsample]').onclick = () => { const [, cn, c] = cur(); cn.tx = SAMPLE_TX[c.ph].tx; cn.ok = true; save(); re(); };
    if (q('[data-cnread]')) q('[data-cnread]').onclick = () => { const [a, cn, c] = cur(); if (!(cn.tx || '').trim()) { re('Paste a transcript or notes first'); return; } cn.res = readCall(a, c, cn.tx); (a.log = a.log || []).push({ by: 'Claude', at: nowStamp(), ai: true, text: '🤖 Read the call with ' + c.n + ': ' + cn.res.sum.join(' ') }); save(); re(cn.res.props.length + ' suggested actions'); };
    el.querySelectorAll('[data-cnap]').forEach(b => b.onclick = () => { const [a, cn] = cur(); applyProp(a, cn.res.props[+b.dataset.cnap]); re('Done'); });
    el.querySelectorAll('[data-cndis]').forEach(b => b.onclick = () => { const [, cn] = cur(); cn.res.props[+b.dataset.cndis].status = 'dismissed'; save(); re('Dismissed'); });
    if (q('[data-cnall]')) q('[data-cnall]').onclick = () => { const [a, cn] = cur(); cn.res.props.filter(p => p.status === 'new').forEach(p => applyProp(a, p)); re('All applied'); };
    if (q('[data-cnredo]')) q('[data-cnredo]').onclick = () => { const [, cn] = cur(); cn.res = null; save(); re(); };
  }

  let aOwner = 'All', aStatus = 'Open', aView = 'list', aOpen = '', aCall = null;
  function actions() {
    migrateActions(); migrateCalls(); const cfg = callCfg();
    const owners = ['All', 'Tam', 'Claude', 'Helper'];
    const inOwner = a => aOwner === 'All' || a.owner === aOwner;
    const pool = DB.actions.filter(inOwner);
    let rows = pool.filter(a => aStatus === 'All' || (aStatus === 'Open' ? stOf(a) !== 'Done' : stOf(a) === aStatus)).sort((a, b) => (stOf(a) === 'Done') - (stOf(b) === 'Done') || score(b) - score(a));
    const open = DB.actions.filter(a => stOf(a) !== 'Done');
    const cnt = st => pool.filter(a => stOf(a) === st).length;
    const overall = pool.length ? Math.round(sum(pool, a => SPCT[stOf(a)]) / pool.length) : 0;
    const bar = (list) => { const n = list.length || 1; return `<div class="pbar">${ASTG.map(st => { const c = list.filter(a => stOf(a) === st).length; return c ? `<i style="width:${c / n * 100}%;background:${SCOL[st]}" title="${st}: ${c}">${c}</i>` : ''; }).join('')}</div>`; };
    const stepper = a => `<div class="astep" role="group" aria-label="Stage">${ASTG.map((st, i) => `<button class="${ASTG.indexOf(stOf(a)) >= i ? 'on' : ''} ${stOf(a) === st ? 'cur' : ''}" style="--c:${SCOL[stOf(a)]}" data-stage="${a.id}|${st}" title="${st}">${st}</button>`).join('')}</div>`;
    const lastC = a => (a.log || []).filter(c => !c.sys).slice(-1)[0];
    const detail = a => { const log = (a.log || []).slice().reverse(); return `<div class="adet">
      <div class="adet-l"><label class="tiny b">Notes</label><textarea class="inp" data-anote="${a.id}" rows="4" placeholder="Working notes: what's done, what's blocking, links…">${esc(a.note || '')}</textarea>
        <div class="tiny">Saved automatically. ${a.startedAt ? 'Started ' + fds(a.startedAt) + '. ' : ''}${a.doneAt ? 'Done ' + fds(a.doneAt) + '.' : ''}</div>
        ${(a.calls || []).length ? `<label class="tiny b" style="margin-top:12px">Call</label><ul class="acalls">${a.calls.map((c, i) => `<li><span><b>${esc(c.n)}</b><small>${esc(c.r || '')} · ${esc(c.ph)}</small></span><button type="button" class="btn ghost sm" data-cnopen="${a.id}|${i}">📝 Notes</button><a class="btn sm callbtn" href="${callHref(c)}" target="_blank" rel="noopener" data-call="${a.id}|${i}">📞 Call</a></li>`).join('')}</ul>` : ''}
        ${aCall && aCall.id === a.id ? `<form class="alog" data-alog="${a.id}"><div class="tiny b">Log the call to ${esc(a.calls[aCall.i].n)}</div><div class="chips">${['Answered', 'Left voicemail', 'No answer', 'Wrong number'].map((o, k) => `<label class="chip"><input type="radio" name="o" value="${o}" ${k === 0 ? 'checked' : ''}>${o}</label>`).join('')}</div><input class="inp" name="t" placeholder="What was said or agreed (optional)"><div class="row" style="gap:6px"><button class="btn sm">Save to history</button><button type="button" class="btn ghost sm" data-alogx>Skip</button></div></form>` : ''}
        ${notesPanel(a)}
        <div class="adet-go"><a class="btn ghost sm" href="${goOf(a).h}">Open in ${esc(goOf(a).l)} →</a> <button class="btn ghost sm" data-aclose>Close</button></div></div>
      <div class="adet-r"><label class="tiny b">Comments and history</label>
        <form class="acf" data-acf="${a.id}"><select class="inp sm" name="by">${owners.slice(1).map(o => `<option>${o}</option>`).join('')}</select><input class="inp" name="t" placeholder="Write a comment…" autocomplete="off"><button class="btn sm">Post</button></form>
        <ul class="acl">${log.map(c => `<li class="${c.sys ? 'sys' : c.call ? 'call' : c.ai ? 'ai' : ''}"><b>${esc(c.by)}</b> ${c.sys ? '<span>moved it: ' + esc(c.text) + '</span>' : ''}<small>${fstamp(c.at)}</small>${c.sys ? '' : `<p>${esc(c.text)}</p>`}</li>`).join('') || '<li class="empty tiny">No comments yet.</li>'}</ul></div></div>`; };
    const listView = card('', table([['Action'], ['Stage'], ['Owner'], ['Due'], ['Priority'], ['Job urgency'], ['']], rows.flatMap(a => { const j = job(a.job), lc = lastC(a), nC = (a.log || []).filter(c => !c.sys).length; return [`<tr class="arow ${stOf(a) === 'Done' ? 'odone' : ''} ${aOpen === a.id ? 'aopen' : ''}" data-arow="${a.id}"><td><b>${esc(a.text)}</b><small class="d">${a.job ? esc(jobName(a.job)) : 'Business'} · from ${esc(a.src)}</small>${lc ? `<small class="alast">💬 ${esc(lc.by)}: ${esc(lc.text.length > 70 ? lc.text.slice(0, 70) + '…' : lc.text)}</small>` : a.note ? `<small class="alast">📝 ${esc(a.note.length > 70 ? a.note.slice(0, 70) + '…' : a.note)}</small>` : ''}</td>
          <td>${stepper(a)}</td>
          <td><select class="sel" data-aown="${a.id}">${owners.slice(1).map(o => `<option ${o === a.owner ? 'selected' : ''}>${o}</option>`).join('')}</select></td><td>${stOf(a) === 'Done' ? '<span class="ok">✓ ' + fds(a.doneAt || TODAY) + '</span>' : dueTag(a.due)}</td>
          <td><select class="sel" data-apri="${a.id}">${['P1', 'P2', 'P3'].map(o => `<option ${o === a.pri ? 'selected' : ''}>${o}</option>`).join('')}</select></td><td>${j ? pill(j.urgency, j.urgency === 'High' ? 'red' : j.urgency === 'Medium' ? 'amber' : '') : '<span class="no">–</span>'}</td>
          <td class="nowrap">${(a.calls || []).length ? `<a class="btn sm callbtn" href="${callHref(a.calls[0])}" target="_blank" rel="noopener" data-call="${a.id}|0" title="Call ${esc(a.calls[0].n)} · ${esc(a.calls[0].ph)}">📞${a.calls.length > 1 ? ' ' + a.calls.length : ''}</a> ` : ''}<button class="btn ghost sm" data-aexp="${a.id}">${aOpen === a.id ? 'Hide' : (nC ? '💬 ' + nC : 'Notes')}</button></td></tr>`].concat(aOpen === a.id ? [`<tr class="osub"><td colspan="7">${detail(a)}</td></tr>`] : []); }), 'atbl'));
    const boardView = `<div class="aboard">${ASTG.map(st => { const l = pool.filter(a => stOf(a) === st).sort((a, b) => score(b) - score(a)); return `<div class="acol" data-adrop="${st}"><div class="acol-h"><span class="dot" style="background:${SCOL[st]}"></span>${st}<span>${l.length}</span></div>${l.map(a => `<div class="acard ${aOpen === a.id ? 'aopen' : ''}" data-adrag="${a.id}"><b>${esc(a.text)}</b><small>${esc(a.owner)} · ${a.job ? esc(jobName(a.job)) : 'Business'}</small><div class="row">${pill(a.pri, a.pri === 'P1' ? 'red' : '')}${st === 'Done' ? '<span class="ok small">✓ ' + fds(a.doneAt || TODAY) + '</span>' : dueTag(a.due)}<span class="sp"></span>${(a.log || []).filter(c => !c.sys).length ? '<small>💬 ' + (a.log || []).filter(c => !c.sys).length + '</small>' : ''}${(a.calls || []).length ? `<a class="btn sm callbtn" href="${callHref(a.calls[0])}" target="_blank" rel="noopener" data-call="${a.id}|0" title="Call ${esc(a.calls[0].n)}">📞</a>` : ''}${st !== 'Done' ? `<button class="btn ghost sm" data-anext="${a.id}" title="Move to ${ASTG[ASTG.indexOf(st) + 1]}">→</button>` : ''}</div></div>`).join('') || '<div class="empty tiny">Nothing here</div>'}<div class="wdrop">Drop here</div></div>`; }).join('')}</div>${aOpen && DB.actions.find(a => a.id === aOpen) ? card(esc(DB.actions.find(a => a.id === aOpen).text), detail(DB.actions.find(a => a.id === aOpen))) : ''}`;
    return {
      html: head('Action items', 'Every task with who owns it, when it is due and how far along it is. Move each one through Not started → Started → In progress → Done, and leave notes and comments as you go.', sample) +
        kpis([kpi(open.length, 'Open'), kpi(open.filter(a => a.due && days(a.due) < 0).length, 'Overdue', 'hot'), kpi(open.filter(a => a.due && days(a.due) === 0).length, 'Due today', 'warn'), kpi(DB.actions.filter(a => stOf(a) === 'In progress').length, 'In progress'), kpi(DB.actions.filter(a => a.doneAt && days(a.doneAt) > -7).length, 'Done this week', '', 'last 7 days')]) +
        card('Progress', `<div class="aprog"><div class="aprog-big"><div class="ring" style="--p:${overall}"><span>${overall}%</span></div><small>overall progress${aOwner !== 'All' ? ' for ' + esc(aOwner) : ''}</small></div>
          <div class="aprog-bars"><div class="pl-row"><span>Everyone${aOwner !== 'All' ? ' (filtered: ' + esc(aOwner) + ')' : ''}</span>${bar(pool)}</div>${owners.slice(1).filter(o => DB.actions.some(a => a.owner === o)).map(o => `<div class="pl-row"><span>${o}</span>${bar(DB.actions.filter(a => a.owner === o))}</div>`).join('')}
          <div class="flegend">${ASTG.map(st => `<span><i style="background:${SCOL[st]}"></i>${st} ${cnt(st)}</span>`).join('')}</div></div></div>`) +
        `<div class="row wrapflex" style="margin-bottom:12px;gap:14px"><div class="seg">${[['list', 'List'], ['board', 'Board']].map(([k, l]) => `<button class="${aView === k ? 'on' : ''}" data-aview="${k}">${l}</button>`).join('')}</div><div class="chips">${owners.map(o => `<button class="chip ${aOwner === o ? 'on' : ''}" data-ow="${o}">${o === 'All' ? 'Everyone' : o}</button>`).join('')}</div>${aView === 'list' ? `<div class="chips">${['Open', ...ASTG, 'All'].map(o => `<button class="chip ${aStatus === o ? 'on' : ''}" data-as="${o}">${o === 'Open' ? 'All open' : o}${o !== 'Open' && o !== 'All' ? ' ' + cnt(o) : ''}</button>`).join('')}</div>` : ''}</div>` +
        (aView === 'list' ? listView : boardView) +
        card('Click-to-call', `<div class="ccfg"><label>Call with <select class="inp sm" id="callApp">${Object.entries(CALL_APPS).map(([k, l]) => `<option value="${k}" ${cfg.app === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${cfg.app === 'hubspot' ? `<label>HubSpot account ID <input class="inp sm" id="hsPortal" value="${esc(cfg.portalId)}" placeholder="e.g. 12345678" inputmode="numeric"></label>` : ''}</div>
          <p class="tiny">${cfg.app === 'hubspot' ? 'Live: each contact is synced to HubSpot, so 📞 opens their HubSpot record with the call button one click away, from your WeQuote business number, and HubSpot logs the call. Until HubSpot is connected, 📞 uses this device\'s phone app.' : cfg.app === 'tel' ? '📞 opens the phone app on this device (FaceTime/iPhone on a Mac, or your mobile).' : '📞 opens ' + CALL_APPS[cfg.app] + ' when it is set as this computer\'s default calling app (its desktop app offers this), so the call goes out on your WeQuote number.'} After each call, log the outcome here and it goes into the item's history.</p>`) +
        card('Add an action', `<form class="oform" id="actF"><input class="inp" name="text" required placeholder="What needs doing?"><select class="inp" name="job"><option value="">Business (no job)</option>${DB.jobs.map(j => `<option value="${j.id}">${esc(j.name)}</option>`).join('')}</select><select class="inp" name="owner"><option>Tam</option><option>Claude</option><option>Helper</option></select><input class="inp" type="date" name="due" value="${addD(1)}"><select class="inp" name="pri"><option>P1</option><option selected>P2</option><option>P3</option></select><button class="btn">Add</button></form><p class="tiny">P1 = do today, P2 = this week, P3 = when there is time. Milestones turn into actions from the Milestones tab.</p>`),
      bind(el, re) {
        const A = id => DB.actions.find(x => x.id === id);
        el.querySelectorAll('[data-ow]').forEach(b => b.onclick = () => { aOwner = b.dataset.ow; re(); });
        el.querySelectorAll('[data-as]').forEach(b => b.onclick = () => { aStatus = b.dataset.as; re(); });
        el.querySelectorAll('[data-aview]').forEach(b => b.onclick = () => { aView = b.dataset.aview; re(); });
        el.querySelectorAll('[data-stage]').forEach(b => b.onclick = e => { e.stopPropagation(); const [id, st] = b.dataset.stage.split('|'); setStage(A(id), st); re(st); });
        el.querySelectorAll('[data-anext]').forEach(b => b.onclick = e => { e.stopPropagation(); const a = A(b.dataset.anext), st = ASTG[ASTG.indexOf(stOf(a)) + 1]; setStage(a, st); re(st); });
        el.querySelectorAll('[data-aexp]').forEach(b => b.onclick = e => { e.stopPropagation(); aOpen = aOpen === b.dataset.aexp ? '' : b.dataset.aexp; re(); });
        el.querySelectorAll('[data-arow]').forEach(r => r.onclick = e => { if (e.target.closest('button,select,input,a')) return; aOpen = aOpen === r.dataset.arow ? '' : r.dataset.arow; re(); });
        el.querySelectorAll('[data-adrag]').forEach(c => c.addEventListener('click', e => { if (e.target.closest('button,a') || c.dataset.dragged) return; aOpen = aOpen === c.dataset.adrag ? '' : c.dataset.adrag; re(); }));
        el.querySelectorAll('[data-call]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const [id, i] = b.dataset.call.split('|'); setTimeout(() => { aOpen = id; aCall = { id, i: +i }; re('Calling ' + A(id).calls[+i].n + ' · log the outcome when you hang up'); }, 50); }));
        el.querySelectorAll('[data-alog]').forEach(f => f.onsubmit = e => { e.preventDefault(); const a = A(f.dataset.alog), c = a.calls[aCall.i], o = f.querySelector('[name=o]:checked').value, t = f.t.value.trim(); if (stOf(a) === 'Not started') setStage(a, 'Started'); (a.log = a.log || []).push({ by: 'Tam', at: nowStamp(), call: true, text: '📞 Called ' + c.n + ' (' + c.ph + '): ' + o + (t ? '. ' + t : '') }); if (o === 'Answered') aNotes = { id: a.id, i: aCall.i }; aCall = null; save(); re(o === 'Answered' ? 'Call logged. Add the transcript to get suggested actions' : 'Call logged'); });
        bindNotes(el, re, A);
        el.querySelectorAll('[data-alogx]').forEach(b => b.onclick = () => { aCall = null; re(); });
        const ca = el.querySelector('#callApp'); if (ca) ca.onchange = () => { callCfg().app = ca.value; save(); re('Calling with ' + CALL_APPS[ca.value]); };
        const hp = el.querySelector('#hsPortal'); if (hp) hp.onchange = () => { callCfg().portalId = hp.value.trim(); save(); re('Saved'); };
        el.querySelectorAll('[data-aclose]').forEach(b => b.onclick = () => { aOpen = ''; re(); });
        el.querySelectorAll('[data-anote]').forEach(t => { t.onchange = () => { A(t.dataset.anote).note = t.value.trim(); save(); re('Note saved'); }; });
        el.querySelectorAll('[data-acf]').forEach(f => f.onsubmit = e => { e.preventDefault(); const t = f.t.value.trim(); if (!t) return; const a = A(f.dataset.acf); (a.log = a.log || []).push({ by: f.by.value, at: nowStamp(), text: t }); save(); re('Comment posted'); });
        el.querySelectorAll('[data-aown]').forEach(s => s.onchange = () => { A(s.dataset.aown).owner = s.value; save(); re('Owner: ' + s.value); });
        el.querySelectorAll('[data-apri]').forEach(s => s.onchange = () => { A(s.dataset.apri).pri = s.value; save(); re('Priority ' + s.value); });
        // board: drag a card to another stage
        el.onpointerdown = e => {
          const it = e.target.closest('[data-adrag]'); if (!it || e.target.closest('button,a') || (e.pointerType === 'mouse' && e.button !== 0)) return;
          const x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null;
          const mv = ev => {
            if (!ghost) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return; ghost = it.cloneNode(true); ghost.className += ' wghost'; ghost.style.width = it.offsetWidth + 'px'; document.body.appendChild(ghost); it.classList.add('drag'); }
            ev.preventDefault(); ghost.style.left = ev.clientX + 8 + 'px'; ghost.style.top = ev.clientY + 8 + 'px';
            const t = document.elementFromPoint(ev.clientX, ev.clientY), z = t && t.closest && t.closest('[data-adrop]');
            if (z !== over) { over && over.classList.remove('over-drop'); over = z; over && over.classList.add('over-drop'); }
          };
          const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
            if (!ghost) return; ghost.remove(); it.classList.remove('drag'); it.dataset.dragged = 1; over && over.classList.remove('over-drop');
            if (over) { setStage(A(it.dataset.adrag), over.dataset.adrop); re(over.dataset.adrop); } };
          document.addEventListener('pointermove', mv, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
        };
        el.querySelector('#actF').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); DB.actions.push({ id: uid('A'), text: f.get('text'), job: f.get('job'), owner: f.get('owner'), due: f.get('due'), pri: f.get('pri'), status: 'Not started', src: 'Manual', log: [] }); save(); re('Action added'); };
      }
    };
  }


  /* ---------------------------------------------------------------- INSIGHTS & STRATEGY */
  function insights() {
    const R = DB.rate || 75;
    const jobs = DB.jobs.filter(j => j.mins > 0 && j.stage !== 'Received').map(j => {
      const pk = j.trades.length, stripe = j.paidOnline ? +(j.fee * 0.017 + 0.3).toFixed(2) : 0, callC = j.calls * 0.9, soft = pk * 6;
      const cost = stripe + callC + soft, timeC = j.mins / 60 * R, net = j.fee - cost - timeC, perHr = (j.fee - cost) / (j.mins / 60);
      return { j, pk, cost, timeC, net, perHr, minsPk: Math.round(j.mins / pk) };
    });
    const losing = jobs.filter(x => x.net < 0);
    const subs = {};
    DB.quotes.forEach(q => { const all = q.quotes.map(x => x.amt), md = median(all); q.quotes.forEach(x => { const s = subs[x.sub] || (subs[x.sub] = { n: 0, d: 0, vs: 0, gaps: 0, win: 0, trades: new Set() }); s.n++; s.d += x.d; s.vs += md ? (x.amt - md) / md : 0; s.gaps += x.gaps; if (q.rec === x.sub) s.win++; s.trades.add(q.trade); }); });
    const sc = Object.entries(subs).map(([name, s]) => ({ name, n: s.n, d: s.d / s.n, vs: s.vs / s.n * 100, gaps: s.gaps / s.n, win: s.win, trades: Array.from(s.trades).join(', ') }))
      .map(s => Object.assign(s, { score: Math.round(50 + (s.win * 15) - s.vs * 1.2 - (s.d - 3) * 6 - s.gaps * 8) }))
      .sort((a, b) => b.score - a.score);
    const rel = s => s.score >= 70 ? ['Keep close: thank them, invite first', 'green'] : s.score >= 45 ? ['Steady: keep inviting', ''] : ['Watch: slow or gaps, add a backup', 'amber'];
    const tr = {}; jobs.forEach(x => x.j.trades.forEach(t => { const r = tr[t] || (tr[t] = { fee: 0, mins: 0 }); r.fee += x.j.fee / x.pk; r.mins += x.j.mins / x.pk; }));
    const trRows = Object.entries(tr).map(([t, r]) => ({ l: T[t] || t, v: Math.round(r.fee / (r.mins / 60)) })).sort((a, b) => b.v - a.v);
    const avgMin = Math.round(sum(jobs, x => x.j.mins) / Math.max(1, sum(jobs, x => x.pk)));
    const tips = [];
    if (avgMin > 90) tips.push(`Average ${avgMin} min per trade package vs the 90 min target. The biggest saver is automating chase calls on jobs with 5+ calls.`);
    losing.forEach(x => tips.push(`${x.j.name} lost ${money(-x.net)} after your time: ${x.minsPk} min per package and ${x.j.calls} calls. Consider a minimum fee or charging the express rate when chasing is heavy.`));
    if (trRows.length) tips.push(`Best return per hour: ${trRows[0].l} (${money(trRows[0].v)}/hr). Lowest: ${trRows[trRows.length - 1].l} (${money(trRows[trRows.length - 1].v)}/hr).`);
    if (sc[0]) tips.push(`${sc[0].name} is your strongest subbie (${sc[0].win} recommended, quotes in ${sc[0].d.toFixed(1)} days). Build the relationship: thank them and give them first look on new jobs.`);
    return {
      html: head('Insights & strategy', 'How the business is really doing: which jobs make money after your time, which trades pay best, and which subbies to build relationships with.', sample) +
        `<div class="row wrapflex" style="margin-bottom:12px"><label class="small"><b>Value of Tam's time</b> <input class="inp sm" id="rate" style="width:90px;display:inline-block" value="${R}" inputmode="numeric"> $/hr</label><span class="tiny">Costs counted: card fees, AI call minutes (~$0.90 each), software (~$6 per package).</span></div>` +
        kpis([kpi(money(sum(jobs, x => x.j.fee)), 'Fees (jobs worked)'), kpi(money(Math.round(sum(jobs, x => x.net))), 'Profit after your time', sum(jobs, x => x.net) < 0 ? 'hot' : 'ok'), kpi(avgMin + ' min', 'Per trade package', avgMin > 90 ? 'warn' : 'ok', 'target 90'), kpi(losing.length, 'Jobs losing money', losing.length ? 'hot' : '')]) +
        card('What the numbers say', `<ul class="otips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`) +
        `<div class="ogrid2">` + card('Profit per job after your time', hbar(jobs.map(x => ({ l: x.j.name, v: Math.round(x.net), c: x.net < 0 ? 'var(--red)' : 'var(--green)' })), v => money(v))) +
        card('Return per hour by trade', hbar(trRows.map(r => Object.assign(r, { c: r.v < R ? 'var(--amber)' : 'var(--green)' })), v => money(v) + '/hr')) + `</div>` +
        card('Job detail', table([['Job'], ['Fee', 'r'], ['Costs', 'r'], ['Your time'], ['$/hr', 'r'], ['Profit after time', 'r']], jobs.map(x => `<tr><td><b>${esc(x.j.name)}</b><small class="d">${x.pk} trades · ${x.j.calls} calls</small></td><td class="r">${money(x.j.fee)}</td><td class="r">${money(x.cost, 2)}</td><td>${Math.round(x.j.mins)} min <small class="d">${x.minsPk}/package</small></td><td class="r">${money(Math.round(x.perHr))}</td><td class="r"><b style="color:${x.net < 0 ? 'var(--red)' : 'var(--green)'}">${money(Math.round(x.net))}</b></td></tr>`))) +
        card('Subbie scorecard', table([['Subcontractor'], ['Trades'], ['Quotes'], ['Avg days'], ['Price vs median', 'r'], ['Recommended'], ['Score', 'r'], ['Relationship']], sc.map(s => `<tr><td><b>${esc(s.name)}</b></td><td class="small">${esc(s.trades)}</td><td>${s.n}</td><td>${s.d.toFixed(1)}</td><td class="r">${s.vs > 0 ? '+' : ''}${s.vs.toFixed(0)}%</td><td>${s.win}</td><td class="r"><b>${s.score}</b></td><td>${pill(rel(s)[0], rel(s)[1])}</td></tr>`)), '<button class="btn ghost sm" id="thank">Thank the top 3 (make actions)</button>'),
      bind(el, re) {
        el.querySelector('#rate').onchange = e => { DB.rate = Math.max(1, parseFloat(e.target.value) || 75); save(); re('Rate updated'); };
        el.querySelector('#thank').onclick = () => { sc.slice(0, 3).forEach(s => DB.actions.push({ id: uid('A'), text: 'Thank ' + s.name + ' and offer first look on the next ' + s.trades.split(',')[0].toLowerCase() + ' job', job: '', owner: 'Tam', due: addD(3), pri: 'P3', status: 'Open', src: 'Insights' })); save(); re('3 actions added'); };
      }
    };
  }

  /* ---------------------------------------------------------------- MARKETING */
  function marketing() {
    const ch = [
      { c: 'Website', m: [['Visitors', 412], ['Price quiz started', 58], ['Quiz finished', 31], ['Paid', 4]], note: 'Connect Google Analytics 4 for live numbers.' },
      { c: 'Google search (SEO)', m: [['Impressions', 3260], ['Clicks', 88], ['Avg position', 18.4], ['Top query: "subcontractor quotes melbourne"', '']], note: 'Connect Google Search Console.' },
      { c: 'LinkedIn', m: [['Followers', 146], ['Posts this month', 5], ['Engagement rate', '4.1%'], ['Profile visits', 230]], note: 'Company page analytics export.' },
      { c: 'Google Business Profile', m: [['Searches', 190], ['Website clicks', 14], ['Calls', 3], ['Reviews', 2]], note: 'Business Profile insights.' },
      { c: 'Email (opted-in only)', m: [['Subscribers', 37], ['Open rate', '52%'], ['Click rate', '9%'], ['Unsubscribes', 0]], note: 'Only people who asked to hear from us (Spam Act).' }
    ];
    const funnel = [{ l: 'Website visitors', v: 412 }, { l: 'Started price quiz', v: 58 }, { l: 'Finished quiz', v: 31 }, { l: 'Paid online', v: 4 }];
    return {
      html: head('Marketing', 'How each channel is performing and whether it turns into paying builders.', SAMPLE) +
        `<div class="onote">These are sample numbers. Live numbers come in once Google Analytics, Search Console and LinkedIn are connected (all free).</div>` +
        kpis([kpi('412', 'Website visitors (30 days)'), kpi('7.5%', 'Visitor → quiz finished'), kpi('4', 'Paid from the website'), kpi('$0', 'Ad spend', '', 'organic only so far')]) +
        `<div class="ogrid2">` + card('From visit to paid', hbar(funnel, v => v.toLocaleString('en-AU'))) +
        card('Next marketing moves', `<ul class="otips"><li>Post one anonymised case study a week on LinkedIn (time saved, quotes compared). No client names without written OK.</li><li>Add 3 trade pages targeting "painting quotes Melbourne" style searches.</li><li>Ask the 2 paying builders for a Google review once their job is delivered.</li></ul>`) + `</div>` +
        `<div class="mgrid">${ch.map(x => card(x.c, `<dl class="mstat">${x.m.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v === '' ? '' : esc(typeof v === 'number' ? v.toLocaleString('en-AU') : v)}</dd></div>`).join('')}</dl><p class="tiny">${esc(x.note)}</p>`)).join('')}</div>`
    };
  }

  /* ---------------------------------------------------------------- MILESTONES */
  let msEdit = '';
  /* ---------------------------------------------------------------- our journey: real roadmap progress (as of JV date). No contact data. */
  const JV = '2026-12-19';
  const PHASES = [
    { n: 1, t: 'Set up', when: '9–19 Dec 2026', from: '2026-12-01', to: '2026-12-19', gate: 'Business name confirmed', gateMet: true },
    { n: 2, t: 'Build the engine', when: 'Late Dec – mid Jan', from: '2026-12-20', to: '2027-01-17', gate: 'Dry run on the sample job' },
    { n: 3, t: 'Prove demand', when: 'Mid Jan – Feb 2027', from: '2027-01-18', to: '2027-02-28', gate: '3 of 5 paid trials pay and want more' },
    { n: 4, t: 'Launch: website + payments', when: 'Mar – Apr 2027', from: '2027-03-01', to: '2027-04-30', gate: 'Domain live, Stripe live' },
    { n: 5, t: 'AI estimate tier', when: 'Once 50+ quotes per trade', from: '2027-05-01', to: '2099-01-01', gate: '50+ consented quotes in one trade' }];
  const T_ = (w, t, d, at) => ({ w, t, d: !!d, at: at || '' });
  function jSeed() { return { v: JV, ms: [
    { id: 'M1', t: 'Name and legal setup', ph: '1', due: '19 Dec 2026', st: 'In progress', items: [T_('Claude', 'Trade mark, ABN and domain checks on the name', 1, '5 Dec'), T_('Claude', 'Structure advice (Pty Ltd before first paid trial)', 1, '5 Dec'), T_('Tam', 'Decide the name and run the ASIC check', 1, '5 Dec'), T_('Tam', 'Register the business name', 1, '5 Dec'), T_('Claude', 'Confirm WEQUOTE shows as registered', 1, '9 Dec'), T_('Tam', 'Register the Pty Ltd and get its ABN'), T_('Tam', 'Decide on GST registration'), T_('Tam', 'Open a business bank account'), T_('Tam', 'Get PI and public liability insurance quotes')] },
    { id: 'M2', t: 'Domain and Google Workspace', ph: '1', due: '19 Dec 2026', st: 'Done', items: [T_('Tam', 'Buy wequote.com.au', 1, '5 Dec'), T_('Tam', 'Google Workspace, mailbox and aliases (quotes@, hello@, accounts@)', 1, '7 Dec'), T_('Tam', 'Shared drive with A–F folders', 1, '7 Dec'), T_('Tam', 'SPF, DMARC and DKIM all live', 1, '11 Dec'), T_('Tam', 'Ask VentraIP to cancel and refund the duplicate Workspace')] },
    { id: 'M3', t: 'System of record (Sheet A–F)', ph: '2', due: 'Mid Jan 2027', st: 'Done', items: [T_('Claude', 'Modules A–C: builders, subbies, jobs, packages, docs', 1, '5 Dec'), T_('Claude', 'Modules D–F: RFQ log, levelling, money and time', 1, '5 Dec'), T_('Claude', 'Quote-form importer into levelling', 1, '6 Dec'), T_('Claude', 'Moved into Google Sheets as the system of record', 1, '7 Dec'), T_('Claude', 'Benchmark and rates tabs', 1, '12 Dec')] },
    { id: 'M4', t: 'Builder and subbie lists', ph: '2', due: 'Mid Jan 2027', st: 'In progress', items: [T_('Claude', 'First builders from the public BPC register', 1, '5 Dec'), T_('Claude', '100+ subbies across starter trades from public sources', 1, '7 Dec'), T_('Claude', 'Grow builders to about 100'), T_('Tam', 'Add your own legitimate subbie contacts'), T_('Claude', 'Verify licences, ABNs and areas served'), T_('Claude', 'Record source and consent basis for every contact')] },
    { id: 'M5', t: 'RFQ engine: send, chase, level', ph: '2', due: 'Mid Jan 2027', st: 'In progress', items: [T_('Claude', 'Quote forms for 6 trades + generator', 1, '5 Dec'), T_('Claude', 'Test painting RFQ pack', 1, '5 Dec'), T_('Claude', 'n8n send / chase / reply workflows designed', 1, '8 Dec'), T_('Claude', 'RFQ email templates with consent line and Spam Act footer'), T_('Tam', 'Sign up to n8n and connect Gmail, Sheets and Drive'), T_('Claude', 'Build workflows: intake, send + chase, read replies'), T_('Claude', 'Levelling report template'), T_('Tam', 'Dry run on the sample job (test addresses only)')] },
    { id: 'M6', t: 'Validation: 20 chats, 5 paid trials', ph: '3', due: 'Feb 2027', st: 'Started', items: [T_('Tam', 'First builder feedback call (1 of 20)', 1, '10 Dec'), T_('Claude', 'Estimator interview script'), T_('Claude', 'Personalised outreach for Tam to approve'), T_('Tam', '5–10 conversations before the shutdown'), T_('Tam', 'Remaining conversations from mid Jan (20 total)'), T_('Tam', 'Offer 5 paid trials'), T_('Tam', 'Go / no-go: 3 of 5 pay and want more')] },
    { id: 'M7', t: 'Website and payments', ph: '2–4', due: 'Launch Mar 2027', st: 'In progress', items: [T_('Claude', 'Design directions and demo site', 1, '5 Dec'), T_('Claude', '55-trade catalogue, trade search, client folders (V7.1)', 1, '14 Dec'), T_('Tam', 'Platform: GitHub repo + Cloudflare Pages (free)', 1, '15 Dec'), T_('Claude', 'Legal drafts: terms, privacy, disclaimer', 1, '13 Dec'), T_('Claude', 'V8: website + client dashboard + team portal in one site', 1, '16 Dec'), T_('Tam', 'Review and merge PR 5'), T_('Tam', 'Create a free Cloudflare account and connect GitHub'), T_('Claude', 'Cloudflare Pages private preview from site/'), T_('Tam', 'Lawyer review of the legal pages'), T_('Tam', 'Open Stripe once the company ABN exists'), T_('Tam', 'Connect the domain and go public after the go decision')] },
    { id: 'M8', t: 'Dashboard → team portal', ph: '2–4', due: 'Mar 2027', st: 'In progress', items: [T_('Claude', 'Ops dashboard prototype', 1, '7 Dec'), T_('Claude', 'Portal with team + client sign-in, Projects, Claude chat', 1, '15 Dec'), T_('Claude', '14 business tabs: finance, schedule, actions, milestones…', 1, '16 Dec'), T_('Claude', 'Action stages, notes, click-to-call, AI call notes', 1, '17 Dec'), T_('Tam', 'Paste backend into Apps Script and run setup'), T_('Claude', 'Connect the business tabs to the live Sheet (p.ops, PR 7)', 1, '19 Dec')] },
    { id: 'M9', t: 'Call notes (Pocket + portal)', ph: '1–3', due: 'Before M6 calls', st: 'In progress', items: [T_('Tam', 'Connect Pocket to Claude', 1, '11 Dec'), T_('Tam', 'Say "recorded and transcribed" at the start of every call', 1, '11 Dec'), T_('Claude', 'Portal call notes: summary + suggested actions', 1, '17 Dec'), T_('Claude', 'Calls log tab in the Sheet'), T_('Claude', 'Pocket webhook → portal, nightly sweep for misses'), T_('Tam', 'Pick a phone app (HubSpot Starter recommended)')] },
    { id: 'M10', t: 'Data for AI estimates', ph: 'Ongoing', due: 'From first job', st: 'In progress', items: [T_('Claude', 'Benchmark consent on every quote form', 1, '5 Dec'), T_('Claude', 'Benchmark tab live', 1, '12 Dec'), T_('Claude', 'Consent line in every RFQ email'), T_('Claude', 'Log every consented quote from the first real job'), T_('Claude', 'First indicative model at 50+ quotes in one trade')] }],
    log: [['5 Dec', 'Applied for the WEQUOTE business name, bought wequote.com.au, built the Sheet A–C'], ['7 Dec', 'Google Workspace live; Sheet became the system of record; ops dashboard and briefing page'], ['9 Dec', 'Business name WEQUOTE active'], ['10 Dec', 'First builder feedback call'], ['11 Dec', 'Email fully authenticated (SPF, DKIM, DMARC); Pocket connected'], ['14 Dec', 'Website V7.1 with 55 trades'], ['15 Dec', 'Everything moved into the private GitHub repo; portal phase 0'], ['16 Dec', 'Website V8: site + client dashboard + team portal in one'], ['17 Dec', 'Portal: action stages, click-to-call, AI call notes']] }; }
  function J() { if (!DB.journey || DB.journey.v !== JV) { DB.journey = jSeed(); save(); } return DB.journey; }
  const JST = { 'Not started': '#BDBDB8', Started: '#C9913A', 'In progress': '#5B84B1', Done: '#3F8F66' };
  let jOpen = '';
  function journeyHtml() {
    const j = J(), all = j.ms.flatMap(m => m.items), done = all.filter(i => i.d).length, pct = Math.round(done / all.length * 100);
    const cur = PHASES.find(p => TODAY >= p.from && TODAY <= p.to) || PHASES[0];
    const nextUp = j.ms.flatMap(m => m.items.filter(i => !i.d).map(i => Object.assign({ m: m.id }, i))).filter(i => i.w === 'Tam').slice(0, 5);
    return card('Our journey', `<div class="jhead"><div class="ring" style="--p:${pct}"><span>${pct}%</span></div><div><b>${done} of ${all.length} roadmap steps done</b><p class="tiny">Phase ${cur.n} of 5 now: <b>${esc(cur.t)}</b> (${esc(cur.when)}). Gate to move on: ${esc(cur.gate)}${cur.gateMet ? ' ✓ met' : ''}.</p></div></div>
      <div class="jphases">${PHASES.map(p => `<div class="jph ${p.n < cur.n ? 'past' : p.n === cur.n ? 'now' : ''}"><span class="jn">${p.n}</span><b>${esc(p.t)}</b><small>${esc(p.when)}</small><small class="jg">Gate: ${esc(p.gate)}${p.gateMet ? ' ✓' : ''}</small></div>`).join('')}</div>`, `<span class="tiny">As of ${fds(JV)}</span>`) +
      `<div class="jgrid">${j.ms.map(m => { const d = m.items.filter(i => i.d).length, p = Math.round(d / m.items.length * 100); return `<div class="jm ${jOpen === m.id ? 'open' : ''}"><button class="jm-h" data-jm="${m.id}"><span class="jid">${m.id}</span><span class="jt"><b>${esc(m.t)}</b><small>Phase ${esc(m.ph)} · ${esc(m.due)}</small></span><span class="flag" style="background:${JST[m.st]}22;color:${m.st === 'Not started' ? 'var(--ink3)' : JST[m.st]}">${m.st}</span></button>
        <div class="jbar"><i style="width:${p}%;background:${JST[m.st]}"></i></div><small class="jc">${d}/${m.items.length} steps</small>
        ${jOpen === m.id ? `<ul class="jitems">${m.items.map((i, k) => `<li class="${i.d ? 'done' : ''}"><input type="checkbox" data-ji="${m.id}|${k}" ${i.d ? 'checked' : ''} aria-label="Done"><span class="jw ${i.w === 'Tam' ? 'tam' : ''}">${i.w}</span><span class="jtx">${esc(i.t)}</span>${i.d ? `<small class="ok">${esc(i.at)}</small>` : `<button class="btn ghost sm" data-jact="${m.id}|${k}" title="Send to Action items">→ Action</button>`}</li>`).join('')}</ul>` : ''}</div>`; }).join('')}</div>` +
      `<div class="ogrid2">` + card('Up next for Tam', `<ul class="olist">${nextUp.map(i => `<li><span><b>${esc(i.t)}</b><small>${i.m}</small></span></li>`).join('')}</ul>`) +
      card('Done so far', `<ol class="jlog">${j.log.slice().reverse().map(([d, t]) => `<li><span>${esc(d)}</span>${esc(t)}</li>`).join('')}</ol>`) + `</div>`;
  }
  function bindJourney(el, re) {
    el.querySelectorAll('[data-jm]').forEach(b => b.onclick = () => { jOpen = jOpen === b.dataset.jm ? '' : b.dataset.jm; re(); });
    el.querySelectorAll('[data-ji]').forEach(c => c.onchange = () => { const [m, k] = c.dataset.ji.split('|'), M = J().ms.find(x => x.id === m), it = M.items[+k]; it.d = c.checked; it.at = c.checked ? fds(TODAY) : ''; const d = M.items.filter(i => i.d).length; M.st = d === M.items.length ? 'Done' : d ? (M.st === 'Not started' ? 'Started' : M.st === 'Done' ? 'In progress' : M.st) : 'Not started'; save(); re(c.checked ? 'Ticked' : 'Unticked'); });
    el.querySelectorAll('[data-jact]').forEach(b => b.onclick = () => { const [m, k] = b.dataset.jact.split('|'), it = J().ms.find(x => x.id === m).items[+k]; DB.actions.push({ id: uid('A'), text: it.t + ' (' + m + ')', job: '', owner: it.w === 'Tam' ? 'Tam' : 'Claude', due: addD(7), pri: 'P2', status: 'Not started', src: 'Milestone', log: [] }); save(); re('Added to Action items'); });
  }

  function milestones() {
    const M = MS(), y = M.years.find(x => x.y === M.open) || M.years[0];
    const sent = M.weeks.filter(w => w.sent).length;
    return {
      html: head('Milestones', 'Where WeQuote is on the roadmap today, then the 5-year plan broken into yearly goals, quarters and a target for every week. Send any step or week to Action items.', '') +
        journeyHtml() + `<h2 class="osec">5-year plan <span class="osample">Draft targets: edit to suit</span></h2>` +
        `<div class="years">${M.years.map(x => `<button class="year ${x.y === M.open ? 'on' : ''}" data-yr="${x.y}"><b>${x.y}</b><span>${esc(x.theme)}</span></button>`).join('')}</div>` +
        card(y.y + ' · ' + esc(y.theme), `<p class="ygoal">${esc(y.goal)}</p><div class="qgrid">${y.qs.map(q => `<div class="qcol"><div class="qh">${q.q}</div><ul>${q.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div>`) +
        card('Week by week (next 13 weeks)', `<ol class="weeks">${M.weeks.map(w => `<li class="${w.sent ? 'sent' : ''} ${days(w.start) <= 0 && days(w.start) > -7 ? 'now' : ''}"><span class="wk">Week of ${fds(w.start)}</span>
          ${msEdit === w.id ? `<input class="inp sm" id="wkIn" value="${esc(w.text)}"><button class="btn sm" data-wsave="${w.id}">Save</button>` : `<span class="wt">${esc(w.text)}</span><button class="link small" data-wedit="${w.id}">Edit</button>`}
          ${w.sent ? '<span class="ok small">✓ In Action items</span>' : `<button class="btn ghost sm" data-wsend="${w.id}">→ Action item</button>`}</li>`).join('')}</ol>`, `<span class="tiny">${sent}/${M.weeks.length} sent</span>`),
      bind(el, re) {
        bindJourney(el, re);
        el.querySelectorAll('[data-yr]').forEach(b => b.onclick = () => { M.open = +b.dataset.yr; save(); re(); });
        el.querySelectorAll('[data-wedit]').forEach(b => b.onclick = () => { msEdit = b.dataset.wedit; re(); const i = el.querySelector('#wkIn'); if (i) i.focus(); });
        el.querySelectorAll('[data-wsave]').forEach(b => b.onclick = () => { const w = M.weeks.find(x => x.id === b.dataset.wsave); w.text = el.querySelector('#wkIn').value.trim() || w.text; msEdit = ''; save(); re('Saved'); });
        el.querySelectorAll('[data-wsend]').forEach(b => b.onclick = () => { const w = M.weeks.find(x => x.id === b.dataset.wsend); w.sent = true; DB.actions.push({ id: uid('A'), text: w.text, job: '', owner: 'Tam', due: addD(4, w.start), pri: 'P2', status: 'Not started', src: 'Milestone' }); save(); re('Added to Action items, due ' + fds(addD(4, w.start))); });
      }
    };
  }


  /* ---------------------------------------------------------------- FINANCE */
  // Setup costs before the first job (sample), by month: [yyyy-mm, category, amount]
  const FIN_HIST = [[-3, 'Registrations & licences', 47], [-3, 'Website & domain', 40], [-2, 'Software & subscriptions', 22], [-2, 'Professional fees (accountant, legal)', 0], [-1, 'Software & subscriptions', 22], [-1, 'Advertising & marketing', 0]];
  const ym = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  const fyStart = () => { const d = new Date(); const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1; return y; };
  let fView = 'month', fPick = '', fFrom = '', fTo = '';
  const lastDay = k => isoOf(new Date(+k.slice(0, 4), +k.slice(5), 0));
  const nextM = k => { const d = new Date(+k.slice(0, 4), +k.slice(5), 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  const fdy = iso => fds(iso) + ' ' + iso.slice(2, 4);
  // totals for any date range: actuals by exact date, forecast months pro-rated by days
  function rangeSum(from, to) {
    const f = F(), inR = d => d >= from && d <= to, r = { rev: 0, card: 0, costs: {}, pk: 0, mins: 0, actual: true };
    const add = (c, a) => { r.costs[c] = (r.costs[c] || 0) + a; };
    DB.invoices.filter(i => i.status === 'Paid' && i.paid && inR(i.paid)).forEach(i => { r.rev += i.amt; if (/online/i.test(i.method)) r.card += +(i.amt * 0.017 + 0.3).toFixed(2); });
    DB.expenses.filter(e => inR(e.date) && e.cat !== 'Bank & payment fees').forEach(e => add(e.cat, +e.amt || 0));
    FIN_HIST.forEach(([n, c, a]) => { if (inR(ym(n) + '-01')) add(c, a); });
    if (inR(TODAY)) DB.jobs.forEach(j => { r.pk += j.paidOnline || DB.invoices.some(i => i.job === j.id && i.status === 'Paid') ? j.trades.length : 0; r.mins += j.mins || 0; add('AI & calling services', (j.calls || 0) * 0.9); });
    f.plan.forEach((pk, i) => { const k = ym(i + 1), ms = k + '-01', me = lastDay(k), a = ms > from ? ms : from, b = me < to ? me : to; if (a > b) return;
      const fr = (days(b) - days(a) + 1) / (days(me) - days(ms) + 1); r.actual = false;
      r.pk += pk * fr; r.rev += pk * f.fee * fr; r.card += pk * f.fee * 0.017 * fr; add('Running costs (fixed)', f.fixed * fr); add('Per-package costs', pk * f.varCost * fr); r.mins += pk * f.hrsPkg * 60 * fr; });
    r.cost = r.card + sum(Object.values(r.costs)); r.net = r.rev - r.cost; return r;
  }
  const PRESETS = () => { const fy = fyStart(), q0 = (() => { const d = new Date(); const m = d.getMonth() - (d.getMonth() % 3); return isoOf(new Date(d.getFullYear(), m, 1)); })();
    return [['This month', ym(0) + '-01', lastDay(ym(0))], ['Last 30 days', addD(-29), TODAY], ['This quarter', q0, lastDay(q0.slice(0, 7).replace(/-(\d\d)$/, (x, m) => '-' + pad(+m + 2)))],
      ['FY to date', fy + '-07-01', TODAY], ['Last FY', (fy - 1) + '-07-01', fy + '-06-30'], ['Next 6 months', addD(1), lastDay(ym(6))]]; };
  function F() { if (!DB.fin) { DB.fin = { opening: 1500, fee: 260, varCost: 14, fixed: 561, hrsPkg: 1.5, plan: [5, 8, 12, 15, 18, 20] }; save(); } return DB.fin; }
  function ledger() {
    const f = F(), cur = ym(0), rows = {};
    const m = k => rows[k] || (rows[k] = { k, rev: 0, card: 0, costs: {}, pk: 0, actual: k <= cur, mins: 0 });
    DB.invoices.filter(i => i.status === 'Paid' && i.paid).forEach(i => { const r = m(i.paid.slice(0, 7)); r.rev += i.amt; if (/online/i.test(i.method)) r.card += +(i.amt * 0.017 + 0.3).toFixed(2); });
    DB.expenses.forEach(e => { const r = m(e.date.slice(0, 7)); if (e.cat === 'Bank & payment fees') return; r.costs[e.cat] = (r.costs[e.cat] || 0) + (+e.amt || 0); });
    FIN_HIST.forEach(([n, c, a]) => { const r = m(ym(n)); r.costs[c] = (r.costs[c] || 0) + a; });
    DB.jobs.forEach(j => { const r = m(cur); r.pk += j.paidOnline || DB.invoices.some(i => i.job === j.id && i.status === 'Paid') ? j.trades.length : 0; r.mins += j.mins || 0; r.costs['AI & calling services'] = (r.costs['AI & calling services'] || 0) + (j.calls || 0) * 0.9; });
    // forecast: next months from the plan (packages a month)
    f.plan.forEach((pk, i) => { const r = m(ym(i + 1)); r.actual = false; r.pk = pk; r.rev = pk * f.fee; r.card = +(r.rev * 0.017).toFixed(2); r.costs = { 'Running costs (fixed)': f.fixed, 'Per-package costs': pk * f.varCost }; r.mins = pk * f.hrsPkg * 60; });
    return Object.values(rows).map(r => (r.cost = r.card + sum(Object.values(r.costs)), r.net = r.rev - r.cost, r)).sort((a, b) => a.k.localeCompare(b.k));
  }
  const mLabel = k => MON[+k.slice(5) - 1] + ' ' + k.slice(2, 4);
  const qKey = k => { const y = +k.slice(0, 4), mo = +k.slice(5); const fy = mo >= 7 ? y : y - 1; return 'FY' + String(fy + 1).slice(2) + ' Q' + (Math.floor(((mo + 5) % 12) / 3) + 1); };
  const yKey = k => { const y = +k.slice(0, 4), mo = +k.slice(5); const fy = mo >= 7 ? y : y - 1; return 'FY' + fy + '-' + String(fy + 1).slice(2); };
  function finance() {
    const f = F(), L = ledger(), cur = ym(0);
    const keyOf = fView === 'month' ? (r => r.k) : fView === 'quarter' ? (r => qKey(r.k)) : (r => yKey(r.k));
    const groups = []; L.forEach(r => { const k = keyOf(r); let g = groups.find(x => x.k === k); if (!g) groups.push(g = { k, rs: [] }); g.rs.push(r); });
    groups.forEach(g => { g.rev = sum(g.rs, r => r.rev); g.cost = sum(g.rs, r => r.cost); g.net = g.rev - g.cost; g.actual = g.rs.every(r => r.actual); g.part = !g.actual && g.rs.some(r => r.actual); g.pk = sum(g.rs, r => r.pk); g.mins = sum(g.rs, r => r.mins); g.label = fView === 'month' ? mLabel(g.k) : g.k; g.card = sum(g.rs, r => r.card);
      g.costs = {}; g.rs.forEach(r => Object.entries(r.costs).forEach(([c, a]) => { g.costs[c] = (g.costs[c] || 0) + a; })); });
    if (fView === 'custom') {
      if (!fFrom) { fFrom = fyStart() + '-07-01'; fTo = TODAY; }
      if (fFrom > fTo) { const t = fFrom; fFrom = fTo; fTo = t; }
      groups.length = 0;
      for (let k = fFrom.slice(0, 7), n = 0; k <= fTo.slice(0, 7) && n < 60; k = nextM(k), n++) {
        const ms = k + '-01', me = lastDay(k), a = ms > fFrom ? ms : fFrom, b = me < fTo ? me : fTo;
        groups.push(Object.assign(rangeSum(a, b), { k, label: mLabel(k) + (a !== ms || b !== me ? '*' : '') }));
      }
    }
    const curKey = keyOf({ k: cur });
    if (!groups.some(g => g.k === fPick)) fPick = curKey;
    const G = fView === 'custom' ? Object.assign(rangeSum(fFrom, fTo), { k: 'custom', label: fdy(fFrom) + ' – ' + fdy(fTo) }) : (groups.find(g => g.k === fPick) || groups[groups.length - 1]);
    const act = L.filter(r => r.actual);
    const cash = f.opening + sum(act, r => r.net);
    const avgCost = sum(act.slice(-3), r => r.cost) / Math.max(1, Math.min(3, act.length));
    const runway = avgCost > 0 ? cash / Math.max(1, avgCost - sum(act.slice(-3), r => r.rev) / Math.max(1, Math.min(3, act.length))) : 99;
    const marginPkg = f.fee * 0.983 - f.varCost, breakEven = Math.ceil(f.fixed / Math.max(1, marginPkg));
    const last12 = sum(L.filter(r => r.actual && r.k > ym(-12)), r => r.rev);
    const unpaid30 = DB.invoices.filter(i => i.status !== 'Paid' && days(i.due) < -30);
    const perHr = G.mins ? G.net / (G.mins / 60) : 0;
    const max = Math.max(1, ...groups.map(g => Math.max(g.rev, g.cost)));
    const checks = [
      [G.rev > 0 && G.net / G.rev >= 0.5, 'Profit margin', G.rev ? Math.round(G.net / G.rev * 100) + '% of revenue kept' : 'No revenue yet in this period', 'A service like this should keep 50%+ before your own pay.'],
      [runway > 6, 'Cash runway', runway >= 99 || runway < 0 ? 'Cash-positive: not burning cash' : runway.toFixed(1) + ' months at the current burn', 'Aim for 6+ months of costs in the bank.'],
      [f.plan[0] >= breakEven, 'Break-even', breakEven + ' packages a month cover running costs', 'Next month\'s plan is ' + f.plan[0] + ' packages.'],
      [!unpaid30.length, 'Money owed', unpaid30.length ? unpaid30.length + ' invoice(s) over 30 days overdue' : 'Nothing over 30 days overdue', 'See Disputes & collections.'],
      [last12 < 75000, 'GST threshold', money(Math.round(last12)) + ' of $75,000 (last 12 months)', 'Register for GST within 21 days of expecting to pass $75,000.']
    ];
    const health = Math.round(checks.filter(c => c[0]).length / checks.length * 100);
    const costRows = Object.entries(G.costs).filter(([, a]) => a > 0).sort((a, b) => b[1] - a[1]);
    return {
      html: head('Finance', 'How much comes in, what we spend and what we actually keep, by month, quarter and financial year. Past months are actual; future months are a forecast from the plan.', sample) +
        `<div class="row wrapflex" style="gap:12px;margin-bottom:14px"><div class="seg">${[['month', 'Month'], ['quarter', 'Quarter'], ['year', 'Financial year'], ['custom', 'Custom range']].map(([k, l]) => `<button class="${fView === k ? 'on' : ''}" data-fv="${k}">${l}</button>`).join('')}</div>
          ${fView === 'custom' ? `<label class="frange">From <input class="inp sm" type="date" id="ffrom" value="${fFrom}"></label><label class="frange">To <input class="inp sm" type="date" id="fto" value="${fTo}"></label>` : `<select class="sel" id="fpick" style="height:36px">${groups.map(g => `<option value="${g.k}" ${g.k === G.k ? 'selected' : ''}>${g.label}${g.actual ? '' : g.part ? ' (part forecast)' : ' (forecast)'}</option>`).join('')}</select>`}
          <span class="tiny">Cash basis: money counted when it is received or paid. No GST (not registered).</span></div>` +
        (fView === 'custom' ? `<div class="chips" style="margin:-4px 0 14px">${PRESETS().map(([l, a, b]) => `<button class="chip ${fFrom === a && fTo === b ? 'on' : ''}" data-pre="${a}|${b}">${l}</button>`).join('')}</div>` : '') +
        kpis([kpi(money(Math.round(G.rev)), 'Money in', '', Math.round(G.pk) + ' trade packages' + (G.actual ? '' : ' · incl. forecast')), kpi(money(Math.round(G.cost)), 'Money out', '', 'costs and fees'), kpi(money(Math.round(G.net)), 'Profit', G.net < 0 ? 'hot' : 'ok', G.rev ? Math.round(G.net / G.rev * 100) + '% margin' : ''),
          kpi(G.mins ? money(Math.round(perHr)) + '/hr' : '–', 'What you earn per hour', perHr && perHr < 50 ? 'warn' : '', 'profit ÷ your hours'), kpi(money(Math.round(cash)), 'Cash now (est.)', cash < 0 ? 'hot' : '', 'opening ' + money(f.opening) + ' + profit to date'), kpi(health + '%', 'Business health', health >= 80 ? 'ok' : health >= 60 ? 'warn' : 'hot', checks.filter(c => c[0]).length + ' of ' + checks.length + ' checks pass')]) +
        card(fView === 'custom' ? 'Money in vs out, by month (* = part month in your range)' : fView === 'month' ? 'Money in vs out, by month' : fView === 'quarter' ? 'Money in vs out, by quarter' : 'Money in vs out, by financial year', `<div class="fchart">${groups.map(g => `<button class="fcol ${g.k === G.k ? 'on' : ''} ${g.actual ? '' : 'fc'}" data-fp="${g.k}" title="${esc(g.label)}: in ${money(Math.round(g.rev))}, out ${money(Math.round(g.cost))}, profit ${money(Math.round(g.net))}">
            <span class="fbars"><i class="in" style="height:${g.rev / max * 100}%"></i><i class="out" style="height:${g.cost / max * 100}%"></i></span><b class="${g.net < 0 ? 'neg' : ''}">${money(Math.round(g.net))}</b><small>${esc(g.label)}</small></button>`).join('')}</div>
          <div class="flegend"><span><i class="in"></i>Money in</span><span><i class="out"></i>Money out</span><span><i class="fcx"></i>Forecast (lighter)</span><span>Number = profit</span></div>`) +
        `<div class="ogrid2">` +
        card('Profit and loss · ' + esc(G.label), `<table class="tbl otbl pl"><tbody>
            <tr class="plh"><td>Income</td><td class="r"></td></tr><tr><td>Trade package fees</td><td class="r">${money(G.rev, 2)}</td></tr>
            <tr class="plt"><td>Total income</td><td class="r">${money(G.rev, 2)}</td></tr>
            <tr class="plh"><td>Expenses</td><td></td></tr>${G.card ? `<tr><td>Card fees (online payments)</td><td class="r">${money(G.card, 2)}</td></tr>` : ''}${costRows.map(([c, a]) => `<tr><td>${esc(c)}</td><td class="r">${money(a, 2)}</td></tr>`).join('')}
            <tr class="plt"><td>Total expenses</td><td class="r">${money(G.cost, 2)}</td></tr>
            <tr class="pln ${G.net < 0 ? 'neg' : ''}"><td>Net profit</td><td class="r">${money(G.net, 2)}</td></tr>
            <tr><td class="tiny">Set aside for income tax (rule of thumb 30%, check with your accountant)</td><td class="r tiny">${money(Math.max(0, G.net * 0.3), 2)}</td></tr>
            <tr><td><b>What you keep after tax set-aside</b></td><td class="r"><b>${money(G.net - Math.max(0, G.net * 0.3), 2)}</b></td></tr></tbody></table>`) +
        card('Health check', `<ul class="fchecks">${checks.map(c => `<li class="${c[0] ? 'ok' : 'bad'}"><span>${c[0] ? '✓' : '!'}</span><div><b>${esc(c[1])}</b><div>${esc(c[2])}</div><small>${esc(c[3])}</small></div></li>`).join('')}</ul>`) + `</div>` +
        card('Forecast settings', `<div class="fset"><label>Opening cash $<input class="inp sm" data-fs="opening" value="${f.opening}" inputmode="decimal"></label><label>Avg fee per package $<input class="inp sm" data-fs="fee" value="${f.fee}" inputmode="decimal"></label>
            <label>Cost per package $<input class="inp sm" data-fs="varCost" value="${f.varCost}" inputmode="decimal"></label><label>Fixed running costs $/month<input class="inp sm" data-fs="fixed" value="${f.fixed}" inputmode="decimal"></label><label>Your hours per package<input class="inp sm" data-fs="hrsPkg" value="${f.hrsPkg}" inputmode="decimal"></label></div>
          <div class="tiny" style="margin:10px 0 6px">Packages a month planned for the next 6 months:</div><div class="fplan">${f.plan.map((n, i) => `<label>${mLabel(ym(i + 1))}<input class="inp sm" data-fpl="${i}" value="${n}" inputmode="numeric"></label>`).join('')}</div>
          <p class="tiny">Break-even: ${breakEven} packages a month. Each package keeps about ${money(marginPkg, 2)} after card fees and per-package costs.</p>`) +
        `<p class="tiny">Live: actuals come from F_Invoices (paid), Stripe payouts and F_Expenses in the Operations Sheet; the forecast plan links to Milestones. Bank feed is optional later.</p>`,
      bind(el, re) {
        el.querySelectorAll('[data-fv]').forEach(b => b.onclick = () => { fView = b.dataset.fv; fPick = ''; re(); });
        const fp = el.querySelector('#fpick'); if (fp) fp.onchange = e => { fPick = e.target.value; re(); };
        const ff = el.querySelector('#ffrom'), ft = el.querySelector('#fto');
        if (ff) { ff.onchange = () => { if (ff.value) { fFrom = ff.value; re(); } }; ft.onchange = () => { if (ft.value) { fTo = ft.value; re(); } }; }
        el.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { [fFrom, fTo] = b.dataset.pre.split('|'); re(); });
        el.querySelectorAll('[data-fp]').forEach(b => b.onclick = () => { if (fView === 'custom') { fFrom = b.dataset.fp + '-01'; fTo = lastDay(b.dataset.fp); } else fPick = b.dataset.fp; re(); });
        el.querySelectorAll('[data-fs]').forEach(i => i.onchange = () => { F()[i.dataset.fs] = parseFloat(i.value) || 0; save(); re('Saved'); });
        el.querySelectorAll('[data-fpl]').forEach(i => i.onchange = () => { F().plan[+i.dataset.fpl] = Math.max(0, parseInt(i.value, 10) || 0); save(); re('Plan saved'); });
      }
    };
  }

  /* ---------------------------------------------------------------- CONTACTS (contacts.js) */
  function addAction(a) {
    const it = { id: uid('A'), text: a.text, job: a.job || '', owner: a.owner || 'Tam', due: a.due || addD(1), pri: a.pri || 'P2', status: 'Not started', src: a.src || 'Contacts', log: [{ by: 'Claude', at: nowStamp(), sys: true, text: 'Added from Contacts' }] };
    DB.actions.push(it); const w = W(); (w[it.due] = w[it.due] || []).push(it.id); save(); return it;
  }
  const CH = { DB: () => DB, save, addD, TODAY, fds, fd, rel, esc, head, kpi, kpis, card, pill, sample, money, nowStamp, callCfg, callHref, CALL_APPS, addAction };
  const contacts = ctx => window.WQContacts ? window.WQContacts.view(ctx, CH) : { html: '<p class="empty">Contacts is loading.</p>' };

  /* ---------------------------------------------------------------- DOCUMENTS (docs.js): links to the WeQuote shared drive */
  const documents = ctx => window.WQDocs ? window.WQDocs.view(ctx, CH) : { html: '<p class="empty">Documents is loading.</p>' };

  const R = { documents, contacts, finance, summary, sales, quotes, invoicing, expenses, support, disputes, schedule, actions, insights, marketing, milestones };
  function counts() {
    return {
      actions: DB.actions.filter(a => a.status !== 'Done' && a.due && days(a.due) <= 0).length,
      support: DB.tickets.filter(t => t.status === 'Open').length + (window.WQBridge ? window.WQBridge.read().filter(e => e.from === 'client' && !DB.tickets.some(t => t.br === e.id)).length : 0),
      invoicing: DB.toInvoice.length,
      disputes: DB.cases.filter(c => !c.closed && c.nextDue && days(c.nextDue) <= 0).length
    };
  }
  window.WQOps = {
    TABS, counts, has: k => !!R[k],
    render(k, el, ctx, toast) {
      ctx = Object.assign({}, ctx, { refresh: () => { if (el.isConnected) draw(); } });
      const draw = msg => {
        const v = R[k](ctx); el.onpointerdown = null; el.innerHTML = liveBar(ctx) + v.html;
        if (v.bind) v.bind(el, m => { draw(); if (m) toast(m); });
        el.querySelectorAll('[data-live-refresh]').forEach(b => b.onclick = () => { goLive(ctx, true); draw(); });
        if (msg) toast(msg);
      };
      draw(); goLive(ctx);
    },
    reset() { if (LIVE.on) return; DB = seed(); save(); },
    live: () => ({ on: LIVE.on, at: LIVE.at, err: LIVE.err, loading: LIVE.loading })
  };
})();
