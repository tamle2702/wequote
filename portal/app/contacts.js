/* WeQuote Portal, team side: Contacts tab (clients, subcontractors, suppliers; people and companies).
   Search, filter, sort, click-to-call, a detail page per contact, comments and call notes. A call transcript is read
   for actions and for "About them" notes (interests, how they like to work), which are saved only on approval.
   DEMO: fictional sample contacts (9xxx IDs, ACMA fictional phone numbers, .example emails), kept in this browser.
   LIVE: reads/writes the Operations Sheet "Contacts" tab behind sign-in and syncs with HubSpot (see portal/README.md).
   Real contact lists never go into this public demo. */
(function () {
  'use strict';
  let H = null;                       // helpers from ops.js, set on each render
  const DB = () => H.DB();
  let cSel = '', cQ = '', cType = 'All', cKind = 'Companies', cTrade = '', cSort = 'name', cDir = 1, cCall = null, cMore = 40, cDue = false;
  const DX = () => window.WQCoDocs.use(H);
  const cOpen = {};                   // companies showing all of their people

  /* ---------------------------------------------------------------- sample data (fictional) */
  const P = (id, name, co, title, type, mob, off, email, x) => Object.assign({ id, kind: 'Person', name, co, title, type, mob, off, email, trades: [], quals: '', area: '', src: '', hs: '', last: '', about: [], log: [] }, x || {});
  const C = (id, name, type, off, email, x) => Object.assign({ id, kind: 'Company', name, co: '', title: '', type, mob: '', off, email, trades: [], quals: '', area: '', src: '', hs: '', last: '', about: [], log: [] }, x || {});
  function seed() {
    const a = H.addD, at = (n, t) => a(n) + ' ' + t;
    return [
      C('CON-9001', 'Demo Builder Pty Ltd', 'Client', '03 5550 1100', 'office@demobuilder.example', { area: 'Richmond', cus: 'CUS-9001', src: 'Client: signed our terms (sample)', last: a(-1) }),
      C('CON-9002', 'Other Builder Pty Ltd', 'Client', '03 5550 2200', 'accounts@otherbuilder.example', { area: 'Fitzroy', cus: 'CUS-9002', src: 'Client: signed our terms (sample)', last: a(-2) }),
      C('CON-9003', 'Sample Fitouts Pty Ltd', 'Client', '03 5550 3300', 'hello@samplefitouts.example', { area: 'Southbank', cus: 'CUS-9003', src: 'Client: signed our terms (sample)', last: a(-1) }),
      C('CON-9004', 'Example Constructions Pty Ltd', 'Client', '03 5550 4400', 'estimating@examplecon.example', { area: 'Dandenong', cus: 'CUS-9004', src: 'Client: signed our terms (sample)', last: a(-5) }),
      C('CON-9005', 'Alpha Painting (sample)', 'Subcontractor', '03 5550 1201', 'quotes@alphapainting.example', { trades: ['Painting'], quals: 'Commercial painting · lead-safe work', area: 'Inner east, CBD', q: 'Alpha Painting', src: 'Public business listing; opted in to RFQs (sample)', last: a(-1) }),
      C('CON-9006', 'Golf Ceilings (sample)', 'Subcontractor', '03 5550 1610', 'estimating@golfceilings.example', { trades: ['Suspended ceilings', 'Plasterboard'], quals: 'Grid and plasterboard ceilings · EWP tickets', area: 'All Melbourne', q: 'Golf Ceilings', src: 'Referral; opted in to RFQs (sample)', last: a(-3) }),
      C('CON-9007', 'Uniform Electrical (sample)', 'Subcontractor', '03 5550 1720', 'tenders@uniformelec.example', { trades: ['Electrical'], quals: 'Registered electrical contractor (sample) · data cabling', area: 'South east', q: 'Uniform Electrical', src: 'Public business listing; opted in to RFQs (sample)', last: a(-12) }),
      C('CON-9008', 'Xray Fire Protection (sample)', 'Subcontractor', '03 5550 1830', 'quotes@xrayfire.example', { trades: ['Fire services'], quals: 'Fire sprinklers and detection · fire protection licence (sample)', area: 'All Melbourne', q: 'Xray Fire Protection', src: 'Industry directory; opted in to RFQs (sample)', last: a(-12) }),
      C('CON-9009', 'Romeo Cabinets (sample)', 'Subcontractor', '03 5550 1940', 'office@romeocabinets.example', { trades: ['Joinery'], quals: 'Commercial joinery · stone benchtops', area: 'North and east', q: 'Romeo Cabinets', src: 'Public business listing; opted in to RFQs (sample)', last: a(-6) }),
      C('CON-9010', 'November Tiles (sample)', 'Subcontractor', '03 5550 2050', 'quotes@novembertiles.example', { trades: ['Tiling'], quals: 'Commercial tiling · waterproofing', area: 'East', q: 'November Tiles', src: 'Referral; opted in to RFQs (sample)', last: a(-6) }),
      C('CON-9011', 'Hotel Floors (sample)', 'Subcontractor', '03 5550 2160', 'info@hotelfloors.example', { trades: ['Floor coverings'], quals: 'Vinyl, carpet tiles, epoxy', area: 'All Melbourne', q: 'Hotel Floors', src: 'Public business listing; opted in to RFQs (sample)', last: a(-2) }),
      C('CON-9012', 'Kilo Paint Supplies (sample)', 'Supplier', '03 5550 7600', 'trade@kilopaint.example', { area: 'Collingwood', quals: 'Paint and coatings (trade account)', src: 'Our supplier (sample)', last: a(-20) }),
      C('CON-9013', 'Lima Hire (sample)', 'Supplier', '03 5550 7710', 'branch@limahire.example', { area: 'Port Melbourne', quals: 'Scissor lifts, EWPs, scaffold', src: 'Our supplier (sample)', last: a(-30) }),
      P('CON-9101', 'Sam Estimator', 'CON-9001', 'Senior Estimator', 'Client', '0491 570 157', '03 5550 1100', 'sam@demobuilder.example', { src: 'Client contact (sample)', last: a(-1),
        about: [{ k: 'How they like to work', v: 'Wants comparison reports as a PDF by email before 10am on lodgement days', src: 'Call ' + H.fds(a(-9)), by: 'Claude' }, { k: 'Interests', v: 'Follows the footy (Collingwood)', src: 'Call ' + H.fds(a(-9)), by: 'Claude' }],
        log: [{ by: 'Claude', at: at(-9, '10:12'), type: 'ai', text: '🤖 Read the call: Sam wants the comparison by 10am on lodgement days; asked about adding flooring later.' }, { by: 'Tam', at: at(-1, '16:40'), type: 'note', text: 'Medical centre comparison sent. Sam happy with the format.' }] }),
      P('CON-9102', 'Alex Contracts', 'CON-9002', 'Contracts Administrator', 'Client', '0491 571 266', '03 5550 2290', 'alex@otherbuilder.example', { src: 'Client contact (sample)', last: a(-2),
        about: [{ k: 'How they like to work', v: 'Approves invoices in the Tuesday pay run', src: 'Call ' + H.fds(a(-2)), by: 'Claude' }],
        log: [{ by: 'Tam', at: at(-2, '11:40'), type: 'call', text: '📞 Called office: answered. INV-9005 approved, paid in Tuesday pay run.' }] }),
      P('CON-9103', 'Jordan Lee', 'CON-9003', 'Estimating Manager', 'Client', '0491 570 158', '03 5550 3300', 'jordan@samplefitouts.example', { src: 'Client contact (sample)', last: a(-1),
        about: [{ k: 'Work style', v: 'Prefers more prices over a refund', src: 'Call ' + H.fds(a(-1)), by: 'Claude' }],
        log: [{ by: 'Tam', at: at(-1, '15:30'), type: 'call', text: '📞 Called mobile: answered. Chose the free ceilings re-run.' }] }),
      P('CON-9104', 'Casey Ng', 'CON-9004', 'Project Estimator', 'Client', '0491 571 300', '03 5550 4400', 'casey@examplecon.example', { src: 'Client contact (sample)', last: a(-5) }),
      P('CON-9105', 'Chris Alvarez', 'CON-9005', 'Estimator', 'Subcontractor', '0491 571 310', '03 5550 1201', 'chris@alphapainting.example', { trades: ['Painting'], quals: 'Commercial painting · lead-safe work', src: 'Public business listing; opted in to RFQs (sample)', last: a(-1) }),
      P('CON-9106', 'Robin Hart', '', 'Owner, Bravo Painters (sample)', 'Subcontractor', '0491 570 156', '', 'robin@bravopainters.example', { trades: ['Painting'], quals: 'Residential and light commercial painting', area: 'West', src: 'Public business listing; opted in to RFQs (sample)', last: a(-4),
        log: [{ by: 'Tam', at: at(-4, '09:20'), type: 'call', text: '📞 Called mobile: answered. Fully booked until February; keep on the list for 2027.' }] }),
      P('CON-9107', 'Morgan Taylor', 'CON-9006', 'Director', 'Subcontractor', '0491 571 322', '03 5550 1610', 'morgan@golfceilings.example', { trades: ['Suspended ceilings', 'Plasterboard'], quals: 'Grid and plasterboard ceilings · EWP tickets', src: 'Referral; opted in to RFQs (sample)', last: a(-3) }),
      P('CON-9108', 'Pat Kim', 'CON-9007', 'Estimator', 'Subcontractor', '0491 571 345', '03 5550 1720', 'pat@uniformelec.example', { trades: ['Electrical'], quals: 'Registered electrical contractor (sample)', src: 'Public business listing; opted in to RFQs (sample)', last: a(-12) }),
      P('CON-9109', 'Drew Patel', 'CON-9008', 'Operations Manager', 'Subcontractor', '0491 571 360', '03 5550 1830', 'drew@xrayfire.example', { trades: ['Fire services'], quals: 'Sprinklers and detection', src: 'Industry directory; opted in to RFQs (sample)', last: a(-12) }),
      P('CON-9110', 'Jamie Rossi', 'CON-9009', 'Owner', 'Subcontractor', '0491 571 377', '03 5550 1940', 'jamie@romeocabinets.example', { trades: ['Joinery'], quals: 'Commercial joinery · stone benchtops', src: 'Public business listing; opted in to RFQs (sample)', last: a(-6) }),
      P('CON-9111', 'Taylor Brooks', 'CON-9010', 'Estimator', 'Subcontractor', '0491 571 388', '03 5550 2050', 'taylor@novembertiles.example', { trades: ['Tiling'], quals: 'Commercial tiling · waterproofing', src: 'Referral; opted in to RFQs (sample)', last: a(-6) }),
      P('CON-9112', 'Quinn Walsh', 'CON-9011', 'Sales Estimator', 'Subcontractor', '0491 571 401', '03 5550 2160', 'quinn@hotelfloors.example', { trades: ['Floor coverings'], quals: 'Vinyl, carpet tiles, epoxy', src: 'Public business listing; opted in to RFQs (sample)', last: a(-2) }),
      P('CON-9113', 'Riley Chen', 'CON-9012', 'Trade Account Manager', 'Supplier', '0491 571 415', '03 5550 7600', 'riley@kilopaint.example', { src: 'Our supplier (sample)', last: a(-20) }),
      P('CON-9114', 'Avery Jones', 'CON-9013', 'Branch Manager', 'Supplier', '0491 571 433', '03 5550 7710', 'avery@limahire.example', { src: 'Our supplier (sample)', last: a(-30) })
    ];
  }
  function list() { const d = DB(); if (!d.contacts) d.contacts = seed(); if (!LIVE() && !d.docsV) { d.docsV = 1; DX().seed(d.contacts); H.save(); } return d.contacts; }
  const byId = id => list().find(c => c.id === id);
  const coName = c => c.kind === 'Company' ? '' : (byId(c.co) || {}).name || '';
  const people = co => list().filter(c => c.co === co.id);

  /* sample call transcripts: the demo reader returns these results; live = Claude reads the transcript via Portal.gs */
  const SAMPLES = {
    'CON-9101': { tx: "Tam: Hi Sam, Tam from WeQuote. Quick heads-up, I record and transcribe calls for my notes, is that OK?\nSam: Yeah, all good.\nTam: How was the weekend?\nSam: Busy. Kids had swimming Saturday morning, then we watched the Pies lose again.\nTam: Ha, sorry to hear. On the café fit-out, do you want joinery split from tiling?\nSam: Yes, split them. And text me when it's ready, I'm on site most of next week.\nTam: Will do. You heading away over Christmas?\nSam: Lorne, from the 23rd to the 3rd. Anything urgent before then, please.\nTam: Noted. I'll have the café comparison to you before you head off.",
      sum: ['Sam wants joinery and tiling split in the café fit-out comparison.', 'Sam is on site next week: text when it is ready.', 'Away 23 Dec to 3 Jan; promised the comparison before then.'],
      facts: [['Family & life', 'Kids do swimming on Saturday mornings: avoid Saturday calls'], ['Communication', 'Text when something is ready; on site most days'], ['Availability', 'Away in Lorne 23 Dec to 3 Jan'], ['Interests', 'Collingwood supporter']],
      acts: [['Send café fit-out comparison to Sam (joinery and tiling split)', 3, 'P1'], ['Text Sam when the café comparison is ready', 3, 'P2']], skip: [] },
    'CON-9107': { tx: "Tam: Morgan, Tam from WeQuote. I record and transcribe calls so I don't miss anything, all right with you?\nMorgan: Sure.\nTam: Thanks for winning those two jobs this month. Have you got room for the dental surgery in Hawthorn in January?\nMorgan: Second week of January, yes. We've got a crew of six now.\nTam: Great. Best way to send drawings?\nMorgan: Email the PDFs, then text me so I look. I'm off fishing most Sundays, so not then.\nMorgan: I'm also just back from back surgery, so I'm office-based for a few weeks.\nTam: Take care. I'll send the dental pack Monday.",
      sum: ['Golf Ceilings can take the Hawthorn dental surgery from the second week of January.', 'Crew of six. Send PDFs by email, then a text.', 'Morgan is office-based for a few weeks.'],
      facts: [['Business details', 'Crew of six; free from the second week of January'], ['Communication', 'Email PDFs, then send a text so they look'], ['Interests', 'Goes fishing most Sundays: no Sunday calls']],
      acts: [['Send dental surgery RFQ pack to Golf Ceilings', 3, 'P2']], skip: ['A health detail was mentioned. Not saved: health is sensitive information under the Privacy Act.'] },
    'CON-9113': { tx: "Tam: Hi Riley, Tam from WeQuote, I record and transcribe calls for my notes if that's OK.\nRiley: No problem.\nTam: Can we get the trade price list for 2027 and the account statement?\nRiley: Sure, prices go up 4% on 1 February. I'll email both today.\nTam: Thanks. Best time to reach you?\nRiley: Mornings, I'm on the road visiting stores after lunch.",
      sum: ['Kilo Paint Supplies prices go up 4% on 1 February.', 'Riley will email the 2027 price list and statement today.'],
      facts: [['Availability', 'Best reached in the morning; on the road after lunch'], ['Business details', 'Trade prices up 4% from 1 February']],
      acts: [['Check Kilo Paint 2027 price list and statement arrived', 1, 'P3']], skip: [] }
  };
  const SENSITIVE = /\b(health|surgery|sick|illness|hospital|cancer|pregnan\w*|religio\w*|church|mosque|temple|synagogue|vote[sd]?|labor party|liberal party|greens|(?:trade )?unions?|cfmeu|etu|amwu|politic\w*|gay|lesbian|transgender|racial|race|ethnic\w*|sexual\w*|criminal|convict\w*|disabilit\w*|mental health|diagnos\w*|medication)\b/i;
  function readCall(c, tx) {
    const s = SAMPLES[c.id];
    if (s && tx.trim() === s.tx.trim()) return { sum: s.sum, facts: s.facts.map(f => ({ k: f[0], v: f[1], st: 'new' })), acts: s.acts.map(x => ({ text: x[0], due: H.addD(x[1]), pri: x[2], st: 'new' })), skip: s.skip };
    // demo fallback: a simple keyword reader so pasted notes do something; live = Claude reads it properly
    const lines = tx.split(/\n|(?<=[.!?])\s+/).map(l => l.replace(/^[A-Z][a-z]+:\s*/, '').trim()).filter(Boolean);
    const facts = [], skip = [], sum = [], acts = [];
    const rules = [[/\b(footy|afl|golf|fishing|cricket|tennis|surf\w*|cycling|gym|running|music|cooking|travel\w*)\b/i, 'Interests'], [/\b(kids?|children|daughter|son|wife|husband|partner|dog)\b/i, 'Family & life'],
      [/\b(text me|email me|call me|prefer\w*|best way|best time|mornings?|afternoons?)\b/i, 'Communication'], [/\b(away|holiday|leave|back on|until|christmas|january|february)\b/i, 'Availability'], [/\b(crew|staff|licen[cs]e|ticket|areas?|insurance)\b/i, 'Business details']];
    lines.forEach(l => {
      if (SENSITIVE.test(l)) { if (!skip.length) skip.push('Something sensitive was mentioned (for example health, religion or politics). Not saved.'); return; }
      const r = rules.find(x => x[0].test(l)); if (r && facts.length < 6) facts.push({ k: r[1], v: l.length > 140 ? l.slice(0, 137) + '…' : l, st: 'new' });
    });
    if (/\bquote\b/i.test(tx)) { sum.push('A quote was discussed.'); acts.push({ text: 'Follow up quote with ' + c.name, due: H.addD(2), pri: 'P2', st: 'new' }); }
    if (/\b(send|email|drawings?)\b/i.test(tx)) { sum.push('They asked for something to be sent.'); acts.push({ text: 'Send ' + c.name + ' what was asked for on the call', due: H.addD(1), pri: 'P2', st: 'new' }); }
    if (!sum.length) sum.push('Call notes read. Check the suggested notes below.');
    return { sum, facts, acts, skip };
  }

  /* ---------------------------------------------------------------- list */
  const TYPES = ['All', 'Client', 'Subcontractor', 'Supplier'];
  const TYPE_L = { All: 'All', Client: 'Clients', Subcontractor: 'Subcontractors', Supplier: 'Suppliers' };
  const SORTS = [['name', 'Name'], ['last', 'Last contact']];
  const LIVE = () => H.live && H.live.on();
  const typeCls = t => t === 'Client' ? 'blue' : t === 'Subcontractor' ? 'green' : 'amber';
  const initials = n => n.replace(/\(.*?\)/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  function callA(c, which, cls) {
    const ph = c[which]; if (!ph) return '<span class="tiny">–</span>';
    return `<a class="ctcall ${cls || ''}" href="${H.esc(H.callHref({ ph, hs: c.hs }))}" data-ccall="${c.id}|${which}" title="Call ${H.esc(ph)}"><span>${H.esc(ph)}</span></a>`;
  }
  const has = (c, q) => [c.abn, c.name, c.title, c.email, c.mob, c.off, c.quals, c.area, c.trades.join(' ')].join(' ').toLowerCase().includes(q) || (/^[\d +]{3,}$/.test(q) && [c.mob, c.off].some(p => (p || '').replace(/\D/g, '').includes(q.replace(/\D/g, ''))));
  const bySort = (a, b) => cSort === 'last' && (a.last || '') !== (b.last || '') ? ((a.last || '') < (b.last || '') ? 1 : -1) : a.name.localeCompare(b.name);
  const okType = c => (cType === 'All' || c.type === cType);
  const okTrade = (c, co) => !cTrade || c.trades.includes(cTrade) || !!(co && co.trades.includes(cTrade));
  /* companies, each with its people. A search that hits the company shows everyone there; one that hits a person shows just them. */
  function grouped() {
    const q = cQ.trim().toLowerCase(), by = {}, out = [];
    list().forEach(c => { if (c.kind === 'Person') (by[c.co && byId2[c.co] ? c.co : ''] = by[c.co && byId2[c.co] ? c.co : ''] || []).push(c); });
    list().forEach(c => {
      if (c.kind !== 'Company' || !okType(c) || (cDue && !DX().flag(c))) return;
      const all = (by[c.id] || []).sort((a, b) => a.name.localeCompare(b.name));
      if (cTrade && !okTrade(c) && !all.some(p => okTrade(p))) return;
      if (!q || has(c, q)) out.push({ c, ppl: all, all: all.length });
      else { const hit = all.filter(p => has(p, q)); if (hit.length) out.push({ c, ppl: hit, all: all.length, hit: true }); }
    });
    out.sort((a, b) => (q ? 0 : (b.all > 0) - (a.all > 0)) || bySort(a.c, b.c)); // companies where we know someone come first
    const loose = (by[''] || []).filter(p => okType(p) && okTrade(p) && (!q || has(p, q))).sort(bySort);
    if (loose.length && !cDue) out.push({ c: null, ppl: loose, all: loose.length });
    return out;
  }
  let byId2 = {};
  function listView() {
    const all = list(), ppl = all.filter(c => c.kind === 'Person'), cos = all.filter(c => c.kind === 'Company');
    byId2 = {}; cos.forEach(c => { byId2[c.id] = c; });
    const trades = [...new Set(all.flatMap(c => c.trades))].sort(), groups = cKind === 'Companies', due = cos.filter(c => DX().flag(c)).length;
    if (!due) cDue = false;
    const flat = groups ? [] : ppl.filter(c => okType(c) && okTrade(c, byId2[c.co]) && (!cQ.trim() || has(c, cQ.trim().toLowerCase()) || coName(c).toLowerCase().includes(cQ.trim().toLowerCase()))).sort(bySort);
    const gs = groups ? grouped() : [], total = groups ? gs.length : flat.length, nP = groups ? gs.reduce((n, g) => n + g.ppl.length, 0) : 0;
    const more = total > cMore ? `<button type="button" class="btn ghost cgmore" data-cmore>Show ${Math.min(40, total - cMore)} more</button>` : '';
    return H.head('Contacts', 'Every company, with the people who work there underneath.', `<button type="button" class="btn" data-cadd="Person">Add person</button> <button type="button" class="btn ghost" data-cadd="Company">Add company</button>`) + AX().html(null) +
      `<section class="cgbar"><input class="inp" id="ctq" type="search" placeholder="Search a company, person, phone, email or trade" aria-label="Search contacts" value="${H.esc(cQ)}" autocomplete="off">
        <div class="ctrow"><div class="seg">${[['Companies', 'By company'], ['People', 'People only']].map(([k, l]) => `<button type="button" class="${cKind === k ? 'on' : ''}" data-ckind="${k}" aria-pressed="${cKind === k}">${l}</button>`).join('')}</div>
          <div class="chips">${TYPES.map(t => `<button type="button" class="chip ${cType === t ? 'on' : ''}" data-ctype="${t}">${TYPE_L[t]}<span class="c">${(groups ? cos : ppl).filter(c => t === 'All' || c.type === t).length}</span></button>`).join('')}${groups && due ? `<button type="button" class="chip ${cDue ? 'on' : ''}" data-cdue aria-pressed="${cDue}">Insurance due<span class="c">${due}</span></button>` : ''}</div>
          <select class="inp ctsel" id="cttrade" aria-label="Trade"><option value="">All trades</option>${trades.map(t => `<option ${cTrade === t ? 'selected' : ''}>${H.esc(t)}</option>`).join('')}</select>
          <select class="inp ctsel" id="ctsortsel" aria-label="Sort by">${SORTS.map(([k, l]) => `<option value="${k}" ${cSort === k ? 'selected' : ''}>Sort by ${l.toLowerCase()}</option>`).join('')}</select></div>
        <p class="cgcount" aria-live="polite">${groups ? `${gs.filter(g => g.c).length} ${gs.filter(g => g.c).length === 1 ? 'company' : 'companies'}, ${nP} ${nP === 1 ? 'person' : 'people'}` : `${total} ${total === 1 ? 'person' : 'people'}`}</p></section>` +
      (groups ? `<div class="cgs">${gs.slice(0, cMore).map(groupRow).join('')}</div>` : `<ul class="cgp flat">${flat.slice(0, cMore).map(p => personRow(p, true)).join('')}</ul>`) +
      (total ? more : '<p class="empty">No contacts match. Clear the search or the filters.</p>') +
      `<p class="tiny cgfoot">Every contact keeps where we got it and whether they agreed to hear from us. <button type="button" class="sublink plain" data-cexp>Export people for HubSpot (CSV)</button></p>`;
  }
  const mark = t => { const q = cQ.trim(), i = q ? String(t).toLowerCase().indexOf(q.toLowerCase()) : -1; return i < 0 ? H.esc(t) : H.esc(t.slice(0, i)) + '<mark>' + H.esc(t.slice(i, i + q.length)) + '</mark>' + H.esc(t.slice(i + q.length)); };
  const reach = c => { const ph = c.mob ? 'mob' : 'off'; return `<span class="cgph">${c[ph] ? `<a href="${H.esc(H.callHref({ ph: c[ph], hs: c.hs }))}" data-ccall="${c.id}|${ph}" aria-label="Call ${H.esc(c.name)} on ${H.esc(c[ph])}">${mark(c[ph])}</a>` : ''}</span><span class="cgem">${c.email ? `<a href="mailto:${H.esc(c.email)}" data-cmail="${c.id}">${mark(c.email)}</a>` : ''}</span>`; };
  function groupRow(g) {
    const c = g.c, open = !c || g.hit || cOpen[c.id] || g.ppl.length <= 5, show = open ? g.ppl : g.ppl.slice(0, 4);
    const meta = c && [c.type, c.trades.join(', '), c.area].filter(Boolean).join(', '), fl = c && DX().flag(c);
    return `<section class="cg"${c ? ` aria-label="${H.esc(c.name)}"` : ''}>
      <div class="cgh">${c ? `<button type="button" class="cgn" data-copen="${c.id}">${mark(c.name)}</button><span class="cgm">${mark(meta)}${fl ? `<b class="cgfl">${H.esc(fl)}</b>` : ''}</span>${reach(c)}<button type="button" class="cgadd" data-cadd="Person" data-cco="${c.id}" aria-label="Add a person at ${H.esc(c.name)}">Add person</button>`
        : '<b class="cgn">No company yet</b><span class="cgm">People who have left, or work for themselves</span>'}</div>
      ${show.length ? `<ul class="cgp">${show.map(p => personRow(p)).join('')}</ul>` : ''}
      ${!open ? `<button type="button" class="cgall" data-cgall="${c.id}">Show all ${g.ppl.length} people</button>` : g.hit && g.all > g.ppl.length ? `<p class="cgall">${g.ppl.length} of ${g.all} people here match</p>` : ''}</section>`;
  }
  const personRow = (p, co) => `<li><button type="button" class="cgpn" data-copen="${p.id}">${mark(p.name)}</button><span class="cgm">${mark([p.title, co ? coName(p) : ''].filter(Boolean).join(', '))}</span>${reach(p)}<button type="button" class="cgadd" data-cedit="${p.id}" aria-label="Edit ${H.esc(p.name)}">Edit</button></li>`;

  /* ---------------------------------------------------------------- add, edit, move: one side form */
  function editor(re, el, kind, c, coId) {
    const old = document.getElementById('ctdlg'); if (old) old.remove();
    const live = LIVE(), isCo = kind === 'Company', co = c ? byId(c.co) : byId(coId), cos = list().filter(x => x.kind === 'Company');
    const f = (l, n, v, x) => `<label>${l}<input class="inp" name="${n}" value="${H.esc(v || '')}" ${x || ''}></label>`;
    const types = (live && isCo ? ['Client', 'Subcontractor'] : ['Client', 'Subcontractor', 'Supplier']);
    const codes = [...new Set(cos.filter(x => x.type === 'Subcontractor').map(x => x.trades[0]).filter(Boolean))].sort();
    const d = document.createElement('dialog'); d.id = 'ctdlg'; d.className = 'sdlg'; d.setAttribute('aria-labelledby', 'cdh');
    d.innerHTML = `<div class="sdtop"><div><h2 id="cdh">${c ? H.esc(c.name) : isCo ? 'Add a company' : 'Add a person'}</h2>${c ? '<p>Edit details</p>' : co ? `<p>at ${H.esc(co.name)}</p>` : ''}</div><button type="button" class="sdx" aria-label="Close">✕</button></div>
      <form class="cdf">${isCo ? (c ? '' : f('Company name', 'name', '', 'required maxlength="120"')) : f('Name', 'name', c && c.name, 'required maxlength="120"') + f('Job title', 'title', c && c.title) +
          `<label>Company<input class="inp" name="co" list="cdcos" autocomplete="off" value="${H.esc(co ? co.name : '')}" placeholder="Start typing a company"><datalist id="cdcos">${cos.map(x => `<option value="${H.esc(x.name)}"></option>`).join('')}</datalist></label>
          <p class="cdmove" hidden></p>`}
        ${c ? '' : `<label${co ? ' hidden' : ''}>Type<select class="inp" name="type">${types.map(t => `<option ${co && co.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}
        ${live || isCo ? f('Phone', 'phone', c && (c.mob || c.off), 'type="tel"') : f('Mobile', 'mob', c && c.mob, 'type="tel"') + f('Office phone', 'off', c && c.off, 'type="tel"')}
        ${f('Email', 'email', c && c.email, 'type="email"')}
        ${isCo ? f('ABN', 'abn', c && c.abn, 'inputmode="numeric" autocomplete="off" placeholder="11 digits"') : ''}
        ${isCo ? f('Works in', 'area', c && c.area) + (c ? '' : `<label data-tr hidden>Trade<select class="inp" name="trade"><option value="">Not sure yet</option>${codes.map(t => `<option>${H.esc(t)}</option>`).join('')}</select></label>`) : ''}
        ${c ? '' : f('Where did we get this contact, and are they happy to hear from us?', 'src', '', 'required placeholder="Met on site, said to email quotes"')}
        <p class="sdwarn" role="alert" hidden></p><button class="btn">${c ? 'Save changes' : isCo ? 'Add company' : 'Add person'}</button></form>`;
    document.body.appendChild(d);
    const F = d.querySelector('form'), warn = m => { const w = d.querySelector('.sdwarn'); w.textContent = m; w.hidden = !m; }, val = n => F[n] ? F[n].value.trim() : '';
    d.addEventListener('close', () => d.remove());
    d.addEventListener('mousedown', e => { if (e.target === d) d.close(); });
    d.querySelector('.sdx').onclick = () => d.close();
    const pick = () => { const n = val('co').toLowerCase(); return n ? cos.find(x => x.name.toLowerCase() === n) || null : undefined; }; // null = typed but not in the list
    let swapped = false;
    F.oninput = () => warn('');
    if (F.co && c) F.co.oninput = () => {
      const to = pick(), m = d.querySelector('.cdmove'), moved = to !== null && (to ? to.id : '') !== (co ? co.id : '');
      m.hidden = !moved;
      if (moved) m.textContent = to ? `Moving from ${co ? co.name : 'no company'} to ${to.name}. Add their new work details below. The old ones stay in their history.` : `This takes them out of ${co ? co.name : 'their company'}. They stay in your contacts under No company yet.`;
      if (moved && !swapped) { swapped = true; F.email.value = ''; if (F.off) F.off.value = ''; else if (!c.mob) F.phone.value = ''; }          // the old work email and desk phone no longer reach them
      if (!moved && swapped) { swapped = false; F.email.value = c.email || ''; if (F.off) F.off.value = c.off || ''; else F.phone.value = c.mob || c.off || ''; }
    };
    if (F.type && isCo) { const t = () => { const l = d.querySelector('[data-tr]'); if (l) l.hidden = F.type.value !== 'Subcontractor'; }; F.type.onchange = t; t(); }
    F.onsubmit = async e => {
      e.preventDefault(); warn('');
      const to = F.co ? pick() : undefined;
      if (to === null) { warn('That company isn\'t in the list yet. Pick one from the list, or add the company first.'); F.co.focus(); return; }
      if (isCo && !c && cos.some(x => x.name.toLowerCase() === val('name').toLowerCase())) { warn('That company is already in the list.'); return; }
      const abn = val('abn'), abnNew = isCo && abn !== ((c && c.abn) || '');
      if (abnNew && abn && !DX().abnOk(abn)) { warn('That ABN isn\'t right. Check the 11 digits.'); F.abn.focus(); return; }
      const ph = val('phone'), isMob = /^(\+?61|0)4/.test(ph.replace(/[^\d+]/g, '')), split = F.phone ? { mob: isMob ? ph : '', off: isMob ? '' : ph } : { mob: val('mob'), off: val('off') };
      const type = to ? to.type : c ? c.type : F.type.value, btn = F.querySelector('button.btn'); btn.disabled = true;
      const next = Object.assign({ email: val('email'), last: c ? c.last : '' }, split, isCo ? { area: val('area'), abn: abn ? (abnNew ? DX().abnShow(abn) : abn) : '' } : { name: val('name'), title: val('title'), co: to ? to.id : '', type });
      let r = {};
      try {
        if (live) r = await H.live.call('p.contact', { op: (c ? 'save' : 'add') + (isCo ? 'Company' : 'Person'), id: c ? c.id : '', item: { name: val('name'), title: next.title, co: next.co, type, phone: ph, email: next.email, area: next.area, abn: abnNew ? abn : undefined, trade: type === 'Subcontractor' ? val('trade') : '', src: val('src') } });
      } catch (x) { btn.disabled = false; warn(x.message || 'Not saved. Please try again.'); return; }
      let msg, t = c;
      const say = x => t.log.push({ by: H.me ? H.me() : 'Tam', at: H.nowStamp(), type: 'note', text: x });
      if (c) {
        c.log = c.log || [];
        const moved = !isCo && next.co !== (co ? c.co : '');
        if (moved) {
          const was = [c.title, c.email, c.off].filter(Boolean).join(', ');
          if (live) c.note = [r.note, c.note].filter(Boolean).join('\n'); // kept in the Sheet, not in this browser
          else say((to ? `Moved from ${co ? co.name : 'no company'} to ${to.name}.` : `Left ${co ? co.name : 'their company'}.`) + (was ? ' Was: ' + was + '.' : ''));
        } else say('Details updated.');
        Object.assign(c, next);
        msg = moved ? (to ? `${c.name} is now at ${to.name}` : `${c.name} has no company now`) : 'Saved';
        if (r.login) msg += '. They still have a client sign-in for the old company: turn it off in the P_Users tab.';
      } else {
        t = (isCo ? C : P)(r.id || 'CON-' + (list().reduce((m, x) => Math.max(m, +((x.id.match(/^CON-(\d+)$/) || [])[1] || 0)), 9200) + 1), val('name'), isCo ? type : next.co, isCo ? next.off || next.mob : next.title, isCo ? next.email : type);
        Object.assign(t, next, { name: val('name'), type, src: val('src'), trades: isCo && type === 'Subcontractor' && val('trade') ? [val('trade')] : [] });
        if (isCo) { t.off = ph; t.mob = ''; }
        say('Contact added.'); list().push(t); cOpen[t.co || t.id] = true;
        msg = `${t.name} added`;
      }
      H.save(); d.close(); re(msg);
    };
    d.showModal();
  }

  /* ---------------------------------------------------------------- detail */
  function field(l, v) { return `<tr><th>${l}</th><td>${v || '<span class="tiny">–</span>'}</td></tr>`; }
  function detail(c) {
    const co = byId(c.co), isCo = c.kind === 'Company';
    const d = DB(), links = [];
    if (c.type === 'Subcontractor') { const nm = (isCo ? c : co || {}).q; if (nm) d.quotes.forEach(q => q.quotes.forEach(x => { if (x.sub === nm) links.push(`<li><a href="#/quotes">${H.esc(q.trade)} · ${H.esc((d.jobs.find(j => j.id === q.job) || {}).name || q.job)}</a><span>${H.money(x.amt)}${q.rec === nm ? ' · recommended' : ''}</span></li>`); })); }
    if (c.type === 'Client') { const cus = (isCo ? c : co || {}).cus; if (cus) d.jobs.filter(j => j.client === cus).forEach(j => links.push(`<li><a href="#/p/${encodeURIComponent(j.id)}">${H.esc(j.name)}, ${H.esc(j.suburb)}</a><span>${H.esc(j.stage)}</span></li>`)); }
    const facts = c.about || [];
    const groups = [...new Set(facts.map(f => f.k))];
    return `<a class="olink ctback" href="#/contacts" data-cback>← All contacts</a>
      <div class="cthead"><span class="ctav big ${isCo ? 'co' : ''}">${H.esc(initials(c.name))}</span><div class="cth-t"><h1>${H.esc(c.name)}</h1>
        <p>${H.esc(c.title || (isCo ? 'Company' : ''))}${co ? ` · <a href="#/contacts" data-copen="${co.id}">${H.esc(co.name)}</a>` : ''}</p>
        <div class="row" style="gap:6px;flex-wrap:wrap">${H.pill(c.type, typeCls(c.type))}${c.trades.map(t => `<span class="cttr">${H.esc(t)}</span>`).join('')}<span class="flag">${H.esc(c.id)}</span></div></div>
        <div class="cth-a">${c.mob ? callA(c, 'mob', 'btn') : ''}${c.off ? callA(c, 'off', 'btn ghost') : ''}${c.email ? `<a class="btn ghost sm" href="mailto:${H.esc(c.email)}" data-cmail="${c.id}">Email</a>` : ''}<button type="button" class="btn ghost sm" data-cedit="${c.id}">Edit</button></div></div>
      ${cCall && cCall.id === c.id ? callPanel(c) : ''}${AX().html(c)}
      <div class="ogrid2 ctgrid2"><div>
        ${H.card('Details', `<table class="tbl ctkv"><tbody>
          ${field('Client / subbie / supplier', H.esc(c.type))}${field('Title / position', H.esc(c.title))}${field('Company', co ? H.esc(co.name) : isCo ? H.esc(c.name) : '')}${isCo ? field('ABN', c.abn ? H.esc(c.abn) + (DX().abnOk(c.abn) ? ` <a href="https://abr.business.gov.au/ABN/View?abn=${c.abn.replace(/\D/g, '')}" target="_blank" rel="noopener">Check on ABN Lookup</a>` : '') : `<button type="button" class="sublink plain" data-cedit="${c.id}">Add ABN</button>`) : ''}
          ${field('Mobile', c.mob ? callA(c, 'mob') : '')}${field('Office phone', c.off ? callA(c, 'off') : '')}${field('Email', c.email ? `<a href="mailto:${H.esc(c.email)}">${H.esc(c.email)}</a>` : '')}
          ${field('Qualified on', c.trades.map(H.esc).join(', '))}${field('Licences, tickets, specialties', H.esc(c.quals))}${field('Areas', H.esc(c.area))}
          ${field('Source and consent', H.esc(c.src))}${c.hs ? field('HubSpot record', H.esc(c.hs)) : ''}${c.note ? field('Notes', H.esc(c.note)) : ''}${field('Last contact', c.last ? H.fd(c.last) + ' · ' + H.rel(c.last) : '')}
          </tbody></table>`) +
        (isCo ? H.card('People at ' + H.esc(c.name), `<ul class="ctppl">${people(c).map(p => `<li data-copen="${p.id}" tabindex="0"><span class="ctav">${H.esc(initials(p.name))}</span><div><b>${H.esc(p.name)}</b><small>${H.esc(p.title)}</small></div>${callA(p, p.mob ? 'mob' : 'off')}</li>`).join('') || '<li class="empty">No people added yet.</li>'}</ul>`, `<button type="button" class="btn ghost sm" data-cadd="Person" data-cco="${c.id}">Add person</button>`) : '') +
        (links.length ? H.card(c.type === 'Client' ? 'Jobs' : 'Quotes on our jobs', `<ul class="ctlinks">${links.join('')}</ul>`) : '')}
      </div><div>
        ${isCo ? DX().card(c) : ''}${H.card('About them', `${facts.length ? groups.map(g => `<div class="ctfg"><div class="tiny b">${H.esc(g)}</div><ul class="ctfacts">${facts.map((f, i) => f.k === g ? `<li><span>${H.esc(f.v)}</span><small>${H.esc(f.src)}${f.by === 'Claude' ? ' · from call notes' : ''}</small><button type="button" class="ctx" data-cfdel="${i}" title="Remove this note">×</button></li>` : '').join('')}</ul></div>`).join('') : '<p class="tiny">Nothing yet. Log a call with a transcript and Claude suggests notes here: interests, how they like to work, when to reach them.</p>'}
          <form class="ctfadd" data-cfadd><select class="inp sm" name="k">${['Interests', 'Family & life', 'Communication', 'Availability', 'Work style', 'Business details'].map(k => `<option>${k}</option>`).join('')}</select><input class="inp sm" name="v" placeholder="Add a note about them" required><button class="btn ghost sm">Add</button></form>
          <p class="tiny">Only what helps the working relationship. Health, religion, politics, union membership, ethnicity, sexuality and criminal record are never saved (sensitive information under the Privacy Act), and anyone can ask to see or remove their notes.</p>`) +
        H.card('Calls, comments and notes', `<form class="ctcom" data-ccom><textarea class="inp" name="t" rows="2" placeholder="Add a comment (visible to the WeQuote team only)" required></textarea><div class="row" style="gap:6px"><button class="btn sm">Post comment</button><button type="button" class="btn ghost sm" data-cnewcall>Add call notes</button></div></form>
          <ul class="ctlog">${(c.log || []).slice().reverse().map(l => `<li class="${l.type}"><div><b>${H.esc(l.by)}</b><small>${H.esc(l.at)}</small></div><p>${H.esc(l.text)}</p></li>`).join('') || '<li class="empty">No activity yet.</li>'}</ul>`)}
      </div></div>`;
  }
  function callPanel(c) {
    const st = cCall, s = SAMPLES[c.id];
    return `<section class="ocard ctcallp"><div class="ocard-h"><h3>📝 Call notes · ${H.esc(c.name)}${st.ph ? ' · ' + H.esc(st.ph) : ''}</h3><button type="button" class="btn ghost sm" data-ccx>Close</button></div>
      ${st.res ? '' : `<div class="row ctout" style="gap:8px;flex-wrap:wrap">${['Answered', 'Voicemail', 'No answer'].map(o => `<label><input type="radio" name="cout" value="${o}" ${st.out === o ? 'checked' : ''}> ${o}</label>`).join('')}</div>
        ${st.out === 'Answered' ? `<label class="acn-ok"><input type="checkbox" data-cok ${st.ok ? 'checked' : ''}> I told them at the start that the call is recorded and transcribed, and they were OK with it</label>
        <textarea class="inp" data-ctx rows="7" placeholder="Live: the transcript arrives here by itself after the call (Pocket recorder or HubSpot). For now, paste a transcript or your rough notes.">${H.esc(st.tx || '')}</textarea>
        <div class="row" style="gap:6px;flex-wrap:wrap">${s ? '<button type="button" class="btn ghost sm" data-csample>Load sample transcript</button>' : ''}<button type="button" class="btn sm" data-cread ${st.ok ? '' : 'disabled'}>🤖 Read the call</button>${st.ok ? '' : '<span class="tiny">Tick the consent box first.</span>'}</div>` :
        `<div class="row" style="gap:6px"><input class="inp sm" data-cnote placeholder="Optional note, e.g. left a message about the café RFQ"><button type="button" class="btn sm" data-clog>Log call</button></div>`}`}
      ${st.res ? `<div class="acn-sum"><div class="tiny b">Summary</div><ul>${st.res.sum.map(x => `<li>${H.esc(x)}</li>`).join('')}</ul></div>
        ${st.res.facts.length ? `<div class="tiny b">Notes for "About them" <span class="no">(saved only when you approve)</span></div><ul class="acn-props">${st.res.facts.map((f, i) => `<li class="${f.st}"><span class="pi">🙂</span><span class="pt"><b>${H.esc(f.k)}:</b> ${H.esc(f.v)}</span>${f.st === 'new' ? `<button type="button" class="btn sm" data-cfap="${i}">Save</button><button type="button" class="btn ghost sm" data-cfdis="${i}">Dismiss</button>` : `<span class="small ${f.st === 'done' ? 'ok' : 'no'}">${f.st === 'done' ? '✓ Saved' : 'Dismissed'}</span>`}</li>`).join('')}</ul>` : ''}
        ${st.res.acts.length ? `<div class="tiny b">Follow-ups</div><ul class="acn-props">${st.res.acts.map((a, i) => `<li class="${a.st}"><span class="pi">➕</span><span class="pt">${H.esc(a.text)} · due ${H.fd(a.due)} · ${a.pri}</span>${a.st === 'new' ? `<button type="button" class="btn sm" data-caap="${i}">Add to Action items</button><button type="button" class="btn ghost sm" data-cadis="${i}">Dismiss</button>` : `<span class="small ${a.st === 'done' ? 'ok' : 'no'}">${a.st === 'done' ? '✓ Added' : 'Dismissed'}</span>`}</li>`).join('')}</ul>` : ''}
        ${st.res.skip.map(x => `<p class="ctskip">🔒 ${H.esc(x)}</p>`).join('')}
        <details class="acn-tx"><summary>Transcript</summary><pre>${H.esc(st.tx)}</pre></details>` : ''}
      <p class="tiny">Demo: sample transcripts and a simple keyword reader. Live: Claude reads the whole call and suggests the same things. Nothing is saved or sent until you approve it.</p></section>`;
  }

  /* ---------------------------------------------------------------- events */
  const touch = c => { c.last = H.TODAY; };
  function csv() {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rows = [['First Name', 'Last Name', 'Email', 'Phone Number', 'Mobile Phone Number', 'Job Title', 'Company Name', 'Contact type', 'Qualified on', 'Source and consent', 'WeQuote ID']];
    list().filter(c => c.kind === 'Person').forEach(c => { const n = c.name.split(' '); rows.push([n[0], n.slice(1).join(' '), c.email, c.off, c.mob, c.title, coName(c), c.type, c.trades.join('; '), c.src, c.id]); });
    return rows.map(r => r.map(q).join(',')).join('\r\n');
  }
  function bind(el, re) {
    const q = s => el.querySelector(s), qa = s => el.querySelectorAll(s);
    const open = id => { cSel = id; cCall = null; re(); window.scrollTo(0, 0); };
    qa('[data-copen]').forEach(r => { r.onclick = e => { const t = e.target.closest('a,button,input,select,textarea,label'); if (t && t !== r) return; e.preventDefault(); e.stopPropagation(); open(r.dataset.copen); }; r.onkeydown = e => { if (e.key === 'Enter') open(r.dataset.copen); }; });
    qa('[data-ccall]').forEach(a => a.onclick = e => { e.stopPropagation(); const [id, w] = a.dataset.ccall.split('|'), c = byId(id); cSel = id; cCall = { id, ph: c[w], out: '', ok: false }; touch(c); H.save(); setTimeout(() => re(), 50); });
    qa('[data-cmail]').forEach(a => a.onclick = e => e.stopPropagation());
    if (q('[data-cback]')) q('[data-cback]').onclick = e => { e.preventDefault(); cSel = ''; cCall = null; re(); };
    const s = q('#ctq'); if (s) s.oninput = () => { cQ = s.value; cMore = 40; const p = s.selectionStart; re(); const n = el.querySelector('#ctq'); if (n) { n.focus(); n.setSelectionRange(p, p); } };
    qa('[data-ctype]').forEach(b => b.onclick = () => { cType = b.dataset.ctype; cMore = 40; re(); });
    qa('[data-ckind]').forEach(b => b.onclick = () => { cKind = b.dataset.ckind; cMore = 40; re(); });
    if (q('#ctsortsel')) q('#ctsortsel').onchange = e => { cSort = e.target.value; cDir = 1; re(); };
    if (q('#cttrade')) q('#cttrade').onchange = e => { cTrade = e.target.value; cMore = 40; re(); };
    AX().bind(el, cSel && byId(cSel), re);
    if (q('[data-cdue]')) q('[data-cdue]').onclick = () => { cDue = !cDue; cMore = 40; re(); };
    if (q('[data-cmore]')) q('[data-cmore]').onclick = () => { cMore += 40; re(); };
    qa('[data-cgall]').forEach(b => b.onclick = () => { cOpen[b.dataset.cgall] = true; re(); });
    qa('[data-cadd]').forEach(b => b.onclick = e => { e.stopPropagation(); editor(re, el, b.dataset.cadd, null, b.dataset.cco || ''); });
    qa('[data-cedit]').forEach(b => b.onclick = e => { e.stopPropagation(); const x = byId(b.dataset.cedit); if (x) editor(re, el, x.kind, x); });
    if (q('[data-cexp]')) q('[data-cexp]').onclick = () => { try { const b = new Blob([csv()], { type: 'text/csv' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'wequote-contacts-hubspot.csv'; document.body.appendChild(a); a.click(); a.remove(); re('CSV ready: import it in HubSpot → Contacts → Import'); } catch (err) { re('Export is not available here'); } };
    const c = cSel && byId(cSel); if (!c) return;
    if (c.kind === 'Company') DX().bind(el, c, re);
    qa('[data-cfdel]').forEach(b => b.onclick = () => { const f = c.about.splice(+b.dataset.cfdel, 1)[0]; c.log.push({ by: 'Tam', at: H.nowStamp(), type: 'note', text: 'Removed note: ' + f.v }); H.save(); re('Note removed'); });
    if (q('[data-cfadd]')) q('[data-cfadd]').onsubmit = e => { e.preventDefault(); const f = e.target, v = f.v.value.trim(); if (SENSITIVE.test(v)) { re('Not saved: that looks like sensitive information'); return; } c.about.push({ k: f.k.value, v, src: 'Added ' + H.fds(H.TODAY), by: 'Tam' }); H.save(); re('Note added'); };
    if (q('[data-ccom]')) q('[data-ccom]').onsubmit = e => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; c.log.push({ by: 'Tam', at: H.nowStamp(), type: 'note', text: t }); H.save(); re('Comment posted'); };
    if (q('[data-cnewcall]')) q('[data-cnewcall]').onclick = () => { cCall = { id: c.id, ph: c.mob || c.off, out: 'Answered', ok: false }; re(); };
    if (!cCall) return;
    if (q('[data-ccx]')) q('[data-ccx]').onclick = () => { cCall = null; re(); };
    qa('[name=cout]').forEach(r => r.onchange = () => { cCall.out = r.value; re(); });
    if (q('[data-cok]')) q('[data-cok]').onchange = e => { cCall.ok = e.target.checked; re(); };
    if (q('[data-ctx]')) q('[data-ctx]').oninput = e => { cCall.tx = e.target.value; };
    if (q('[data-csample]')) q('[data-csample]').onclick = () => { cCall.tx = SAMPLES[c.id].tx; cCall.ok = true; re(); };
    if (q('[data-clog]')) q('[data-clog]').onclick = () => { const n = (q('[data-cnote]').value || '').trim(); if (!cCall.out) { re('Pick how the call went'); return; } c.log.push({ by: 'Tam', at: H.nowStamp(), type: 'call', text: '📞 Called ' + (cCall.ph || '') + ': ' + cCall.out.toLowerCase() + (n ? '. ' + n : '') }); touch(c); cCall = null; H.save(); re('Call logged'); };
    if (q('[data-cread]')) q('[data-cread]').onclick = () => { if (!(cCall.tx || '').trim()) { re('Paste a transcript or notes first'); return; } cCall.res = readCall(c, cCall.tx);
      c.log.push({ by: 'Tam', at: H.nowStamp(), type: 'call', text: '📞 Called ' + (cCall.ph || '') + ': answered (recorded with consent).' }, { by: 'Claude', at: H.nowStamp(), type: 'ai', text: '🤖 Read the call: ' + cCall.res.sum.join(' ') });
      touch(c); H.save(); re(cCall.res.facts.length + ' notes and ' + cCall.res.acts.length + ' follow-ups suggested'); };
    const R = cCall.res; if (!R) return;
    const src = 'Call ' + H.fds(H.TODAY);
    qa('[data-cfap]').forEach(b => b.onclick = () => { const f = R.facts[+b.dataset.cfap]; c.about.push({ k: f.k, v: f.v, src, by: 'Claude' }); f.st = 'done'; H.save(); re('Saved to About them'); });
    qa('[data-cfdis]').forEach(b => b.onclick = () => { R.facts[+b.dataset.cfdis].st = 'dis'; re(); });
    qa('[data-caap]').forEach(b => b.onclick = () => { const a = R.acts[+b.dataset.caap]; H.addAction({ text: a.text, due: a.due, pri: a.pri, src: 'Contacts' }); a.st = 'done'; c.log.push({ by: 'Claude', at: H.nowStamp(), type: 'ai', text: '🤖 Added action: ' + a.text + ' (due ' + H.fd(a.due) + ')' }); H.save(); re('Added to Action items'); });
    qa('[data-cadis]').forEach(b => b.onclick = () => { R.acts[+b.dataset.cadis].st = 'dis'; re(); });
  }

  const AX = () => window.WQAssist.use(H, {
    list, open: (id, re) => { if (byId(id)) { cSel = id; cCall = null; re(); window.scrollTo(0, 0); } },
    make: (kind, name, type, co) => { const id = 'CON-' + (list().reduce((m, x) => Math.max(m, +((x.id.match(/^CON-(\d+)$/) || [])[1] || 0)), 9200) + 1), t = (kind === 'Company' ? C : P)(id, name, kind === 'Company' ? type : co, '', '', type); Object.assign(t, { name, type, title: '', email: '', off: '', mob: '', src: 'Told to Claude in the sample portal', last: '', canAsk: true }); list().push(t); cOpen[co || id] = true; return t; }
  });
  window.WQContacts = {
    view(ctx, helpers) { H = helpers; list(); const c = cSel && byId(cSel); return { html: c ? detail(c) : listView(), bind }; },
    open(id) { cSel = id; }
  };
})();
