// Builds portal/app/demo-data.js by running the real backend (Code.gs + Portal.gs) on the fictional sample book.
// Usage: node make-portal-demo.js ../../../portal/app/demo-data.js
'use strict';
const { makeSheet, d, sampleBook, addPortalTabs, makeContext, call, signIn, fs } = require('./mocks');

const CLIENT_ID = 'demo.apps.googleusercontent.com';
const sheets = sampleBook();
sheets.Contacts = makeSheet('Contacts', ['Contact ID', 'Type', 'Org ID', 'Company', 'Person', 'Position', 'Email (as published)', 'Phone (as published)'], [
  { 'Contact ID': 'CON-9001', 'Type': 'Builder', 'Org ID': 'CUS-9001', 'Person': 'Sam Estimator', 'Position': 'Senior estimator', 'Email (as published)': 'estimator@demobuilder.example' },
  { 'Contact ID': 'CON-9002', 'Type': 'Builder', 'Org ID': 'CUS-9001', 'Person': 'Pat Manager', 'Position': 'Project manager', 'Email (as published)': 'pat@demobuilder.example' },
  { 'Contact ID': 'CON-9003', 'Type': 'Builder', 'Org ID': 'CUS-9002', 'Person': 'Olive Other', 'Position': 'Estimating manager', 'Email (as published)': 'other@otherbuilder.example' },
  { 'Contact ID': 'CON-9004', 'Type': 'Subcontractor', 'Org ID': 'SUB-3', 'Person': 'Charlie Moss', 'Position': 'Owner', 'Email (as published)': 'charlie@painters.example', 'Phone (as published)': '0491 570 157' },
  { 'Contact ID': 'CON-9005', 'Type': 'Subcontractor', 'Org ID': 'SUB-3', 'Person': 'Nina Park', 'Position': 'Estimator', 'Email (as published)': 'nina@painters.example', 'Phone (as published)': '0491 571 266' }
]);
sheets.C_Jobs.grid[4][sheets.C_Jobs.grid[3].indexOf('Notes')] = 'Sam prefers a call before 9 am. Site access is through the Bridge Rd loading bay.';
sheets.D_RFQ_Log.grid.slice(4).forEach(r => { r[sheets.D_RFQ_Log.grid[3].indexOf('Notes')] = r[2] === 'SUB-3' ? 'Call 8/12/2026, Tam Le: Answered. Wants to price it, waiting on the ceiling question.' : ''; });
// make the "other builder" job look normal for the demo (the test book marks it SECRET on purpose)
sheets.C_Jobs.grid[6][3] = 'Childcare centre fit-out';
const L = (p, s, q, incl, excl, gap, full, prog) => ({ 'Package ID': 'WQ-DEMO-' + p, 'Subcontractor': s, 'Quoted ex-GST': q, 'Inclusions': incl, 'Exclusions / qualifications': excl, 'Gap adjustment ex-GST': gap, 'Scope complete?': full, 'Programme / lead time': prog, 'Validity (days)': 30 });
const LV = [
  L('0001-PAINT', 'Alpha Painting', 18450, 'Walls and ceilings, two coats\nDoors and frames', 'Skirting boards\nPatching existing walls', 1850, 'N', 'Start 2 weeks after award, 8 days on site'),
  L('0001-PAINT', 'Bravo Coatings', 19350, 'Walls and ceilings, two coats\nDoors and frames\nSkirting boards\nPatching existing walls', 'After-hours work', '', 'Y', 'Start 3 weeks after award, 10 days on site'),
  L('0001-FLOOR', 'Fox Flooring', 31200, 'Carpet tiles and vinyl\nFloor prep up to 3 mm', '', '', 'Y', 'Start 2 weeks after award, 6 days on site'),
  L('0001-FLOOR', 'Golf Floors', 28900, 'Carpet tiles and vinyl', 'Removing the old carpet\nFloor prep', 4100, 'N', 'Start 1 week after award, 7 days on site'),
  L('0001-FLOOR', 'Hotel Vinyl', 32750, 'Carpet tiles and vinyl\nFloor prep up to 5 mm\nRemoving the old carpet', '', '', 'Y', 'Start 4 weeks after award, 6 days on site'),
  L('0001-FLOOR', 'India Carpets', 33400, 'Carpet tiles and vinyl\nRemoving the old carpet', 'Floor prep over 3 mm', 900, 'N', 'Start 2 weeks after award, 5 days on site'),
  L('0002-TILE', 'Juliet Tiling', 31800, 'Wall and floor tiling, waterproofing', '', '', 'Y', '12 days on site'),
  L('0002-TILE', 'Kilo Tiles', 29400, 'Wall and floor tiling, waterproofing\nTile trims', 'Tile supply', '', 'Y', '10 days on site'),
  L('0002-TILE', 'Lima Tile Co', 33100, 'Wall and floor tiling', 'Waterproofing', 2600, 'N', '11 days on site')
];
sheets.E_Levelling = makeSheet('E_Levelling', ['Package ID', 'Sub ID', 'Subcontractor', 'Quoted ex-GST', 'Validity (days)', 'Programme / lead time', 'Scope complete?', 'Exclusions / qualifications', 'Gap adjustment ex-GST', 'Insurance status', 'Recommend (Y)', 'Notes', 'Inclusions'], LV);
{ const g = sheets.D_RFQ_Log.grid, h = g[3]; g.slice(4).forEach(r => { const l = LV.find(x => x['Package ID'] === r[h.indexOf('Package ID')] && x['Subcontractor'] === r[h.indexOf('Subcontractor')]); if (l) r[h.indexOf('Quote ex-GST')] = l['Quoted ex-GST']; }); }
const ctx = makeContext(sheets);
addPortalTabs(sheets, ctx);
ctx.__api.portalSetup();
ctx.__api.PORTAL.GOOGLE_CLIENT_ID = CLIENT_ID;
const cj = sheets.C_Jobs.grid;
const col = cj[3].indexOf('Contact ID');
cj[4][col] = 'CON-9001'; cj[5][col] = 'CON-9002'; cj[6][col] = 'CON-9003';

ctx.__fetch = (url) => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ iss: 'accounts.google.com', aud: CLIENT_ID, email: 'tam@wequote.com.au', email_verified: 'true', hd: 'wequote.com.au', exp: String(Math.floor(Date.now() / 1000) + 3600), name: 'Tam Le' }) });
const team = call(ctx, { action: 'p.teamLogin', credential: 'x'.repeat(400) }).token;
const client = signIn(ctx, 'estimator@demobuilder.example');
const J = 'WQ-DEMO-0001';
const add = (item, job) => call(ctx, { action: 'p.action', token: team, jobNo: job || J, op: 'add', item });
add({ text: 'Confirm painting scope and finishes schedule FS-01 rev B', owner: 'WeQuote', packageId: 'WQ-DEMO-0001-PAINT', status: 'Done', progress: 100, showClient: true });
add({ text: 'Approve RFQ list for painting (5 subbies)', owner: 'WeQuote', needsApproval: true, packageId: 'WQ-DEMO-0001-PAINT', status: 'Done', progress: 100 });
add({ text: 'Confirm after-hours access for Level 3 occupied areas', owner: 'Client', needsApproval: true, showClient: true, packageId: 'WQ-DEMO-0001-PAINT', missing: 'Site hours and access rules from builder', due: '2026-12-16' });
add({ text: 'Chase Charlie Paint Co and Delta (no reply yet)', owner: 'WeQuote', packageId: 'WQ-DEMO-0001-PAINT', status: 'In progress', progress: 50, missing: '2 quotes outstanding', due: '2026-12-15' });
add({ text: 'Approve plasterboard scope before RFQs go out', owner: 'Client', needsApproval: true, showClient: true, packageId: 'WQ-DEMO-0001-PLAST', missing: 'Builder sign-off on demising walls exclusion', due: '2026-12-16' });
add({ text: 'Send flooring comparison to Sam', owner: 'WeQuote', needsApproval: true, packageId: 'WQ-DEMO-0001-FLOOR', status: 'Waiting', progress: 80, missing: 'Tam review of levelling sheet', due: '2026-12-17' });
add({ text: 'Invoice tiling package', owner: 'WeQuote', packageId: 'WQ-DEMO-0002-TILE', status: 'To do' }, 'WQ-DEMO-0002');
const rec = (o, job) => { const r = call(ctx, Object.assign({ action: 'p.recommend', token: team, jobNo: job || J }, o)); if (!r.ok) throw new Error(JSON.stringify(r)); };
rec({ op: 'save', packageId: 'WQ-DEMO-0001-FLOOR', sub: 'Fox Flooring', why: 'Lowest price with the full scope covered. Golf Floors looks cheaper at $28,900, but it leaves out removing the old carpet and floor prep, which brings it to $33,000.', terms: 'Hold the price until 31 January\nConfirm removal of the old carpet is in the price' });
rec({ op: 'approve', packageId: 'WQ-DEMO-0002-TILE', sub: 'Kilo Tiles', why: 'Lowest price, covers the full scope and can finish in 10 days.', terms: 'Builder supplies the tiles' }, 'WQ-DEMO-0002');
ctx.__props.set('RECS_LIVE', 'Y');
rec({ op: 'send', packageId: 'WQ-DEMO-0002-TILE', message: 'Hi Pat,\n\nThe tiling prices are in. We recommend Kilo Tiles at $29,400 ex GST.' }, 'WQ-DEMO-0002');
const chat = (token, thread, text, pkg) => call(ctx, { action: 'p.chat', token, jobNo: J, thread, text, packageId: pkg || '' });
chat(client, 'Client', 'Hi Tam, can we have the painting comparison by Thursday? Tender closes Monday.', 'WQ-DEMO-0001-PAINT');
chat(team, 'Client', 'Hi Sam, yes, Thursday is fine. Two quotes are in and we are chasing the rest today.', 'WQ-DEMO-0001-PAINT');
chat(team, 'Team', 'Charlie asked about the breakout ceilings. Waiting on Sam for after-hours too.', 'WQ-DEMO-0001-PAINT');
ctx.__props.set('ANTHROPIC_API_KEY', 'demo');
let n = 0;
ctx.__fetch = () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify(n++ === 0 ? {
  stop_reason: 'tool_use', usage: {}, content: [
    { type: 'tool_use', id: 'a', name: 'propose_action', input: { text: 'Call Charlie Paint Co: answer breakout ceiling question and confirm quote by Wed', owner: 'WeQuote', needs_approval: false, package_id: 'WQ-DEMO-0001-PAINT', missing: 'Quote from Charlie', due: '2026-12-16' } },
    { type: 'tool_use', id: 'b', name: 'propose_client_update', input: { package_id: 'WQ-DEMO-0001-PAINT', type: 'Chasing', message: '2 of 5 painting quotes are in. We are following up the rest and expect the comparison on Thursday.', needs_client_action: false } }] }
  : { stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: 'Painting: 2 of 5 quotes in (Alpha, Bravo), Echo declined, Charlie and Delta still out after two reminders and a call. Charlie has an open question about the breakout ceilings, which is probably why he is holding his price. Thursday is tight but doable if Charlie and Delta come in by Wednesday. Risk: only 2 quotes if they don\'t. I proposed a call to Charlie and a client update for Sam.' }] }) });
call(ctx, { action: 'p.ask', token: team, jobNo: J, packageId: 'WQ-DEMO-0001-PAINT', text: 'Can we hit Thursday for painting?' });

const msg = (from, to, date, files, body) => ({ getFrom: () => from, getTo: () => to, getCc: () => '', getDate: () => date, getAttachments: () => (files || []).map(x => ({ getName: () => x })), getPlainBody: () => body || 'Thanks' });
const th = (id, subject, msgs) => ({ getId: () => id, getFirstMessageSubject: () => subject, getMessages: () => msgs });
ctx.__gmail = (q) => (q.indexOf('WQ-DEMO-0001-PAINT') > -1 ? [
  th('demo1', 'RFQ WQ-DEMO-0001-PAINT Painting, Level 3 Richmond', [msg('tam@wequote.com.au', 'sub1@painters.example', d('01/12/2026')), msg('sub1@painters.example', 'tam@wequote.com.au', d('04/12/2026'), ['Alpha Painting quote.pdf'])]),
  th('demo2', 'RFQ WQ-DEMO-0001-PAINT Painting, Level 3 Richmond', [msg('tam@wequote.com.au', 'sub2@painters.example', d('01/12/2026')), msg('sub2@painters.example', 'tam@wequote.com.au', d('05/12/2026'), ['Bravo_Q-2231.pdf'])]),
  th('demo3', 'RFQ WQ-DEMO-0001-PAINT Painting, Level 3 Richmond', [msg('tam@wequote.com.au', 'sub3@painters.example', d('01/12/2026')), msg('sub3@painters.example', 'tam@wequote.com.au', d('11/12/2026'), [], 'Do we do old ceilings in breakout or just new board?')]),
  th('demo4', 'RFQ WQ-DEMO-0001-PAINT Painting, Level 3 Richmond', [msg('tam@wequote.com.au', 'sub4@painters.example', d('01/12/2026'))]),
  th('demo5', 'Fwd: painting quotes so far WQ-DEMO-0001-PAINT', [msg('tam@wequote.com.au', 'estimator@demobuilder.example', d('06/12/2026'), ['Alpha Painting quote.pdf'])])
] : []);
ctx.__api.syncMail();

const out = { team: { me: call(ctx, { action: 'p.me', token: team }).me, projects: call(ctx, { action: 'p.projects', token: team }), project: {} },
  client: { me: call(ctx, { action: 'p.me', token: client }).me, projects: call(ctx, { action: 'p.projects', token: client }), project: {} } };
['WQ-DEMO-0001', 'WQ-DEMO-0002', 'WQ-DEMO-0003', 'WQ-SAMPLE-0001'].forEach(j => {
  const t = call(ctx, { action: 'p.project', token: team, jobNo: j });
  if (t.ok) t.project.trades.forEach(x => (x.quotes || []).forEach(q => { if (!q.files.length && q.amt) { q.files = [q.sub + ' quote.pdf']; q.email = 'https://mail.google.com/'; } }));
  if (t.ok) out.team.project[j] = t;
  const c = call(ctx, { action: 'p.project', token: client, jobNo: j }); if (c.ok) out.client.project[j] = c;
});
const s = JSON.stringify(out);
if (/@(?!demobuilder\.example|otherbuilder\.example|painters\.example|wequote\.com\.au)[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) throw new Error('unexpected email domain in demo data');
fs.writeFileSync(process.argv[2], '/* Generated by wequote-system/client-portal/test/make-portal-demo.js from FICTIONAL sample data. Do not hand-edit. */\nwindow.WQ_PORTAL_DEMO = ' + JSON.stringify(out) + ';\n');
console.log('wrote', process.argv[2], Math.round(s.length / 1024) + ' KB');
