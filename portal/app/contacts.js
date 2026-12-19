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
  let cSel = '', cQ = '', cType = 'All', cKind = 'People', cTrade = '', cSort = 'name', cDir = 1, cEdit = false, cAdd = false, cCall = null;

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
  function list() { const d = DB(); if (!d.contacts) { d.contacts = seed(); H.save(); } return d.contacts; }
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
  const SORTS = [['name', 'Name'], ['co', 'Company'], ['title', 'Title / position'], ['type', 'Client / subbie / supplier'], ['trade', 'Qualified on'], ['mob', 'Mobile'], ['off', 'Office phone'], ['email', 'Email'], ['last', 'Last contact']];
  const keyOf = (c, k) => k === 'co' ? coName(c) || c.name : k === 'trade' ? (c.trades[0] || 'zzz') : k === 'last' ? c.last || '' : (c[k] || '');
  const typeCls = t => t === 'Client' ? 'blue' : t === 'Subcontractor' ? 'green' : 'amber';
  const initials = n => n.replace(/\(.*?\)/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  function callA(c, which, cls) {
    const ph = c[which]; if (!ph) return '<span class="tiny">–</span>';
    return `<a class="ctcall ${cls || ''}" href="${H.esc(H.callHref({ ph, hs: c.hs }))}" data-ccall="${c.id}|${which}" title="Call ${H.esc(ph)}">📞 <span>${H.esc(ph)}</span></a>`;
  }
  function filtered() {
    const q = cQ.trim().toLowerCase();
    return list().filter(c => (cKind === 'All' || (cKind === 'People' ? c.kind === 'Person' : c.kind === 'Company')) && (cType === 'All' || c.type === cType) && (!cTrade || c.trades.includes(cTrade)) &&
      (!q || [c.name, coName(c), c.title, c.email, c.mob, c.off, c.quals, c.area, c.trades.join(' ')].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => { const x = String(keyOf(a, cSort)).toLowerCase(), y = String(keyOf(b, cSort)).toLowerCase(); return (cSort === 'last' ? (x < y ? 1 : x > y ? -1 : 0) : (x < y ? -1 : x > y ? 1 : 0)) * cDir || a.name.localeCompare(b.name); });
  }
  function listView() {
    const all = list(), ppl = all.filter(c => c.kind === 'Person');
    const trades = [...new Set(all.flatMap(c => c.trades))].sort();
    const rows = filtered();
    const th = (k, l, cls) => `<th class="${cls || ''}"><button type="button" class="ctsort ${cSort === k ? 'on' : ''}" data-csort="${k}">${l}${cSort === k ? (cDir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
    const cfg = H.callCfg();
    return H.head('Contacts', 'Clients, subcontractors and suppliers in one place. Search, sort, tap to call, and open anyone for the full picture.', H.sample + ` <span class="flag ${cfg.portalId ? 'green' : ''}">HubSpot: ${cfg.portalId ? 'connected' : 'not connected (demo)'}</span>`) +
      H.kpis([H.kpi(ppl.length, 'People', '', all.length - ppl.length + ' companies'), H.kpi(all.filter(c => c.type === 'Client').length, 'Clients', '', 'people and companies'), H.kpi(all.filter(c => c.type === 'Subcontractor').length, 'Subcontractors', '', trades.length + ' trades covered'), H.kpi(all.filter(c => c.type === 'Supplier').length, 'Suppliers', '', ''), H.kpi(ppl.filter(c => c.about.length).length, 'With "About them" notes', '', 'from calls, approved by you')]) +
      `<section class="ocard ctbar">
        <div class="ctrow"><input class="inp" id="ctq" type="search" placeholder="Search name, company, phone, email, trade…" value="${H.esc(cQ)}" autocomplete="off">
          <button type="button" class="btn sm" data-cadd>+ Add contact</button><button type="button" class="btn ghost sm" data-cexp>Export for HubSpot (CSV)</button></div>
        <div class="ctrow"><div class="chips">${TYPES.map(t => `<button type="button" class="chip ${cType === t ? 'on' : ''}" data-ctype="${t}">${TYPE_L[t]}<span class="c">${t === 'All' ? all.length : all.filter(c => c.type === t).length}</span></button>`).join('')}</div>
          <div class="seg">${['People', 'Companies', 'All'].map(k => `<button type="button" class="${cKind === k ? 'on' : ''}" data-ckind="${k}">${k}</button>`).join('')}</div>
          <select class="inp sm ctsel" id="cttrade"><option value="">All trades</option>${trades.map(t => `<option ${cTrade === t ? 'selected' : ''}>${H.esc(t)}</option>`).join('')}</select>
          <select class="inp sm ctsel" id="ctsortsel">${SORTS.map(([k, l]) => `<option value="${k}" ${cSort === k ? 'selected' : ''}>Sort: ${l}</option>`).join('')}</select>
          <button type="button" class="btn ghost sm" data-cdir title="Reverse order">${cDir > 0 ? 'A→Z' : 'Z→A'}</button></div>
        ${cAdd ? addForm() : ''}
      </section>` +
      `<div class="tscroll"><table class="tbl otbl cttbl"><thead><tr>${th('name', 'Name')}${th('type', 'Type')}${th('title', 'Title', 'cth')}${th('mob', 'Mobile')}${th('off', 'Office', 'cth')}${th('email', 'Email', 'cth')}${th('trade', 'Qualified on')}${th('last', 'Last contact', 'cth')}</tr></thead><tbody>
      ${rows.map(c => `<tr class="ctr" data-copen="${c.id}" tabindex="0"><td><div class="ctname"><span class="ctav ${c.kind === 'Company' ? 'co' : ''}">${H.esc(initials(c.name))}</span><div><b>${H.esc(c.name)}</b><small>${H.esc(c.kind === 'Company' ? people(c).length + ' people · ' + (c.area || '') : coName(c) || c.area)}</small></div></div></td>
        <td>${H.pill(c.type, typeCls(c.type))}</td><td class="cth">${H.esc(c.title || (c.kind === 'Company' ? 'Company' : ''))}</td><td>${callA(c, 'mob')}</td><td class="cth">${callA(c, 'off')}</td>
        <td class="cth">${c.email ? `<a href="mailto:${H.esc(c.email)}" data-cmail="${c.id}">${H.esc(c.email)}</a>` : ''}</td><td>${c.trades.map(t => `<span class="cttr">${H.esc(t)}</span>`).join('') || `<span class="tiny">${H.esc(c.type === 'Supplier' ? c.quals : '')}</span>`}</td><td class="cth tiny">${c.last ? H.rel(c.last) : ''}</td></tr>`).join('') || `<tr><td colspan="8" class="empty">No contacts match. Clear the search or filters.</td></tr>`}
      </tbody></table></div>
      <p class="tiny">Showing ${rows.length} of ${all.length}. Calls open ${H.esc(H.CALL_APPS[cfg.app] || 'your phone app')}${cfg.app === 'hubspot' && !cfg.portalId ? ' once connected; until then your phone app' : ''}. Live: this list is the Operations Sheet "Contacts" tab, synced both ways with HubSpot contacts and companies. Every contact keeps its source and consent basis (Spam Act and Privacy Act).</p>`;
  }
  function addForm() {
    const cos = list().filter(c => c.kind === 'Company');
    return `<form class="ctadd" data-caddf><div class="ctgrid">
      <label>Name<input class="inp" name="name" required></label>
      <label>Person or company<select class="inp" name="kind"><option>Person</option><option>Company</option></select></label>
      <label>Type<select class="inp" name="type"><option>Client</option><option>Subcontractor</option><option>Supplier</option></select></label>
      <label>Company<select class="inp" name="co"><option value="">(none)</option>${cos.map(c => `<option value="${c.id}">${H.esc(c.name)}</option>`).join('')}</select></label>
      <label>Title / position<input class="inp" name="title"></label>
      <label>Mobile<input class="inp" name="mob" inputmode="tel"></label>
      <label>Office phone<input class="inp" name="off" inputmode="tel"></label>
      <label>Email<input class="inp" name="email" type="email"></label>
      <label>Qualified on (trades, comma separated)<input class="inp" name="trades" placeholder="e.g. Painting, Plasterboard"></label>
      <label>Source and consent<input class="inp" name="src" placeholder="e.g. Met at site; agreed to receive RFQs" required></label>
    </div><div class="row" style="gap:6px"><button class="btn sm">Save contact</button><button type="button" class="btn ghost sm" data-caddx>Cancel</button></div></form>`;
  }

  /* ---------------------------------------------------------------- detail */
  function field(l, v, name, c) {
    if (cEdit && name) return `<tr><th>${l}</th><td><input class="inp sm" name="${name}" value="${H.esc(name === 'trades' ? c.trades.join(', ') : c[name] || '')}"></td></tr>`;
    return `<tr><th>${l}</th><td>${v || '<span class="tiny">–</span>'}</td></tr>`;
  }
  function detail(c) {
    const co = byId(c.co), cfg = H.callCfg(), isCo = c.kind === 'Company';
    const d = DB(), links = [];
    if (c.type === 'Subcontractor') { const nm = (isCo ? c : co || {}).q; if (nm) d.quotes.forEach(q => q.quotes.forEach(x => { if (x.sub === nm) links.push(`<li><a href="#/quotes">${H.esc(q.trade)} · ${H.esc((d.jobs.find(j => j.id === q.job) || {}).name || q.job)}</a><span>${H.money(x.amt)}${q.rec === nm ? ' · recommended' : ''}</span></li>`); })); }
    if (c.type === 'Client') { const cus = (isCo ? c : co || {}).cus; if (cus) d.jobs.filter(j => j.client === cus).forEach(j => links.push(`<li><a href="#/p/${encodeURIComponent(j.id)}">${H.esc(j.name)}, ${H.esc(j.suburb)}</a><span>${H.esc(j.stage)}</span></li>`)); }
    const facts = c.about || [];
    const groups = [...new Set(facts.map(f => f.k))];
    return `<a class="olink ctback" href="#/contacts" data-cback>← All contacts</a>
      <div class="cthead"><span class="ctav big ${isCo ? 'co' : ''}">${H.esc(initials(c.name))}</span><div class="cth-t"><h1>${H.esc(c.name)}</h1>
        <p>${H.esc(c.title || (isCo ? 'Company' : ''))}${co ? ` · <a href="#/contacts" data-copen="${co.id}">${H.esc(co.name)}</a>` : ''}</p>
        <div class="row" style="gap:6px;flex-wrap:wrap">${H.pill(c.type, typeCls(c.type))}${c.trades.map(t => `<span class="cttr">${H.esc(t)}</span>`).join('')}<span class="flag">${H.esc(c.id)}</span></div></div>
        <div class="cth-a">${c.mob ? callA(c, 'mob', 'btn') : ''}${c.off ? callA(c, 'off', 'btn ghost') : ''}${c.email ? `<a class="btn ghost sm" href="mailto:${H.esc(c.email)}" data-cmail="${c.id}">✉️ Email</a>` : ''}<button type="button" class="btn ghost sm" data-cedit>${cEdit ? 'Cancel edit' : '✎ Edit'}</button></div></div>
      ${cCall && cCall.id === c.id ? callPanel(c) : ''}
      <div class="ogrid2 ctgrid2"><div>
        ${H.card('Details', `<form data-cform><table class="tbl ctkv"><tbody>
          ${field('Client / subbie / supplier', H.esc(c.type))}${field('Title / position', H.esc(c.title), isCo ? '' : 'title', c)}${field('Company', co ? H.esc(co.name) : isCo ? H.esc(c.name) : '')}
          ${field('Mobile', c.mob ? callA(c, 'mob') : '', 'mob', c)}${field('Office phone', c.off ? callA(c, 'off') : '', 'off', c)}${field('Email', c.email ? `<a href="mailto:${H.esc(c.email)}">${H.esc(c.email)}</a>` : '', 'email', c)}
          ${field('Qualified on', c.trades.map(H.esc).join(', '), 'trades', c)}${field('Licences, tickets, specialties', H.esc(c.quals), 'quals', c)}${field('Areas', H.esc(c.area), 'area', c)}
          ${field('Source and consent', H.esc(c.src), 'src', c)}${field('HubSpot record', c.hs ? H.esc(c.hs) : `<span class="tiny">Created on first sync${cfg.portalId ? '' : ' (HubSpot not connected yet)'}</span>`)}${field('Last contact', c.last ? H.fd(c.last) + ' · ' + H.rel(c.last) : '')}
          </tbody></table>${cEdit ? '<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm">Save changes</button></div>' : ''}</form>`) +
        (isCo ? H.card('People at ' + H.esc(c.name), `<ul class="ctppl">${people(c).map(p => `<li data-copen="${p.id}" tabindex="0"><span class="ctav">${H.esc(initials(p.name))}</span><div><b>${H.esc(p.name)}</b><small>${H.esc(p.title)}</small></div>${callA(p, 'mob')}</li>`).join('') || '<li class="empty">No people added yet.</li>'}</ul>`) : '') +
        (links.length ? H.card(c.type === 'Client' ? 'Jobs' : 'Quotes on our jobs', `<ul class="ctlinks">${links.join('')}</ul>`) : '')}
      </div><div>
        ${H.card('About them', `${facts.length ? groups.map(g => `<div class="ctfg"><div class="tiny b">${H.esc(g)}</div><ul class="ctfacts">${facts.map((f, i) => f.k === g ? `<li><span>${H.esc(f.v)}</span><small>${H.esc(f.src)}${f.by === 'Claude' ? ' · from call notes' : ''}</small><button type="button" class="ctx" data-cfdel="${i}" title="Remove this note">×</button></li>` : '').join('')}</ul></div>`).join('') : '<p class="tiny">Nothing yet. Log a call with a transcript and Claude suggests notes here: interests, how they like to work, when to reach them.</p>'}
          <form class="ctfadd" data-cfadd><select class="inp sm" name="k">${['Interests', 'Family & life', 'Communication', 'Availability', 'Work style', 'Business details'].map(k => `<option>${k}</option>`).join('')}</select><input class="inp sm" name="v" placeholder="Add a note about them" required><button class="btn ghost sm">Add</button></form>
          <p class="tiny">Only what helps the working relationship. Health, religion, politics, union membership, ethnicity, sexuality and criminal record are never saved (sensitive information under the Privacy Act), and anyone can ask to see or remove their notes.</p>`) +
        H.card('Calls, comments and notes', `<form class="ctcom" data-ccom><textarea class="inp" name="t" rows="2" placeholder="Add a comment (visible to the WeQuote team only)" required></textarea><div class="row" style="gap:6px"><button class="btn sm">Post comment</button><button type="button" class="btn ghost sm" data-cnewcall>📝 Add call notes</button></div></form>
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
    const open = id => { cSel = id; cEdit = false; cCall = null; re(); window.scrollTo(0, 0); };
    qa('[data-copen]').forEach(r => { r.onclick = e => { const t = e.target.closest('a,button,input,select,textarea,label'); if (t && t !== r) return; e.preventDefault(); e.stopPropagation(); open(r.dataset.copen); }; r.onkeydown = e => { if (e.key === 'Enter') open(r.dataset.copen); }; });
    qa('[data-ccall]').forEach(a => a.onclick = e => { e.stopPropagation(); const [id, w] = a.dataset.ccall.split('|'), c = byId(id); cSel = id; cCall = { id, ph: c[w], out: '', ok: false }; touch(c); H.save(); setTimeout(() => re(), 50); });
    qa('[data-cmail]').forEach(a => a.onclick = e => e.stopPropagation());
    if (q('[data-cback]')) q('[data-cback]').onclick = e => { e.preventDefault(); cSel = ''; cCall = null; cEdit = false; re(); };
    const s = q('#ctq'); if (s) s.oninput = () => { cQ = s.value; const p = s.selectionStart; re(); const n = el.querySelector('#ctq'); if (n) { n.focus(); n.setSelectionRange(p, p); } };
    qa('[data-ctype]').forEach(b => b.onclick = () => { cType = b.dataset.ctype; re(); });
    qa('[data-ckind]').forEach(b => b.onclick = () => { cKind = b.dataset.ckind; re(); });
    qa('[data-csort]').forEach(b => b.onclick = () => { if (cSort === b.dataset.csort) cDir = -cDir; else { cSort = b.dataset.csort; cDir = 1; } re(); });
    if (q('#ctsortsel')) q('#ctsortsel').onchange = e => { cSort = e.target.value; cDir = 1; re(); };
    if (q('#cttrade')) q('#cttrade').onchange = e => { cTrade = e.target.value; re(); };
    if (q('[data-cdir]')) q('[data-cdir]').onclick = () => { cDir = -cDir; re(); };
    if (q('[data-cadd]')) q('[data-cadd]').onclick = () => { cAdd = !cAdd; re(); };
    if (q('[data-caddx]')) q('[data-caddx]').onclick = () => { cAdd = false; re(); };
    if (q('[data-caddf]')) q('[data-caddf]').onsubmit = e => { e.preventDefault(); const f = e.target, n = list().length + 9201;
      const c = (f.kind.value === 'Company' ? C : P)('CON-' + n, f.name.value.trim(), f.co.value, f.title.value.trim(), f.type.value, f.mob.value.trim(), f.off.value.trim(), f.email.value.trim());
      if (f.kind.value === 'Company') Object.assign(c, { type: f.type.value, off: f.off.value.trim(), email: f.email.value.trim(), mob: f.mob.value.trim(), co: '' });
      Object.assign(c, { trades: f.trades.value.split(',').map(x => x.trim()).filter(Boolean), src: f.src.value.trim(), log: [{ by: 'Tam', at: H.nowStamp(), type: 'note', text: 'Contact added.' }] });
      list().push(c); cAdd = false; H.save(); open(c.id); };
    if (q('[data-cexp]')) q('[data-cexp]').onclick = () => { try { const b = new Blob([csv()], { type: 'text/csv' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'wequote-contacts-hubspot.csv'; document.body.appendChild(a); a.click(); a.remove(); re('CSV ready: import it in HubSpot → Contacts → Import'); } catch (err) { re('Export is not available here'); } };
    const c = cSel && byId(cSel); if (!c) return;
    if (q('[data-cedit]')) q('[data-cedit]').onclick = () => { cEdit = !cEdit; re(); };
    if (q('[data-cform]')) q('[data-cform]').onsubmit = e => { e.preventDefault(); if (!cEdit) return; const f = e.target; ['title', 'mob', 'off', 'email', 'quals', 'area', 'src'].forEach(k => { if (f[k]) c[k] = f[k].value.trim(); }); if (f.trades) c.trades = f.trades.value.split(',').map(x => x.trim()).filter(Boolean); (c.log = c.log || []).push({ by: 'Tam', at: H.nowStamp(), type: 'note', text: 'Details updated.' }); cEdit = false; H.save(); re('Saved'); };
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

  window.WQContacts = {
    view(ctx, helpers) { H = helpers; list(); const c = cSel && byId(cSel); return { html: c ? detail(c) : listView(), bind }; },
    open(id) { cSel = id; }
  };
})();
