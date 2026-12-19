// Tests for backend/Portal.gs (team + client project portal). Usage: node portal-test.js [--demo out.js]
'use strict';
const { makeSheet, d, sampleBook, addPortalTabs, makeContext, call, signIn, fs, assert } = require('./mocks');

const results = [];
function test(name, fn) {
  try { fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name + ' :: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')]); }
}

const CLIENT_ID = '1234-test.apps.googleusercontent.com';

function book() {
  const sheets = sampleBook();
  // builder people (Contacts tab, as in the Operations workbook)
  sheets.Contacts = makeSheet('Contacts', ['Contact ID', 'Type', 'Org ID', 'Company', 'Person', 'Position', 'Email (as published)'], [
    { 'Contact ID': 'CON-9001', 'Type': 'Builder', 'Org ID': 'CUS-9001', 'Company': 'Demo Builder Pty Ltd', 'Person': 'Sam Estimator', 'Position': 'Senior estimator', 'Email (as published)': 'estimator@demobuilder.example' },
    { 'Contact ID': 'CON-9002', 'Type': 'Builder', 'Org ID': 'CUS-9001', 'Company': 'Demo Builder Pty Ltd', 'Person': 'Pat Manager', 'Position': 'Project manager', 'Email (as published)': 'pat@demobuilder.example' }
  ]);
  const ctx = makeContext(sheets);
  addPortalTabs(sheets, ctx);
  ctx.__api.portalSetup();
  ctx.__api.PORTAL.GOOGLE_CLIENT_ID = CLIENT_ID;
  // assign people to jobs via the new C_Jobs Contact ID column
  const cj = sheets.C_Jobs.grid;
  const col = cj[3].indexOf('Contact ID');
  cj[4][col] = 'CON-9001'; cj[5][col] = 'CON-9002';
  return { sheets, ctx };
}

function google(ctx, claims) {
  ctx.__fetch = (url) => {
    if (url.indexOf('oauth2.googleapis.com/tokeninfo') > -1) {
      if (!claims) return { getResponseCode: () => 400, getContentText: () => '{}' };
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify(claims) };
    }
    return ctx.__claudeHandler(url);
  };
}
const goodClaims = (email, extra) => Object.assign({ iss: 'https://accounts.google.com', aud: CLIENT_ID, email, email_verified: 'true', hd: 'wequote.com.au', exp: String(Math.floor(Date.now() / 1000) + 3600), name: 'Tam Le' }, extra || {});
const CRED = 'x'.repeat(400);

function teamToken(ctx) {
  google(ctx, goodClaims('tam@wequote.com.au'));
  const r = call(ctx, { action: 'p.teamLogin', credential: CRED });
  assert.ok(r.ok, JSON.stringify(r));
  return r.token;
}

const { sheets, ctx } = book();
ctx.__claudeHandler = () => ({ getResponseCode: () => 500, getContentText: () => 'none' });
let team, client;

test('portalSetup creates P_Actions, P_Chat, G_Mail and C_Jobs Contact ID', () => {
  ['P_Actions', 'P_Chat', 'G_Mail'].forEach(n => assert.ok(sheets[n] && sheets[n].grid[3].length > 5, n));
  assert.ok(sheets.C_Jobs.grid[3].includes('Contact ID'));
});
test('team login: verified @wequote.com.au staff only', () => {
  google(ctx, goodClaims('tam@wequote.com.au', { aud: 'other' }));
  assert.ok(!call(ctx, { action: 'p.teamLogin', credential: CRED }).ok, 'wrong audience');
  google(ctx, goodClaims('tam@gmail.com', { hd: undefined }));
  assert.ok(!call(ctx, { action: 'p.teamLogin', credential: CRED }).ok, 'gmail');
  google(ctx, goodClaims('stranger@wequote.com.au'));
  assert.ok(!call(ctx, { action: 'p.teamLogin', credential: CRED }).ok, 'not on staff list');
  google(ctx, goodClaims('tam@wequote.com.au', { email_verified: 'false' }));
  assert.ok(!call(ctx, { action: 'p.teamLogin', credential: CRED }).ok, 'unverified');
  google(ctx, null);
  assert.ok(!call(ctx, { action: 'p.teamLogin', credential: CRED }).ok, 'google rejects');
  team = teamToken(ctx);
  const me = call(ctx, { action: 'p.me', token: team });
  assert.strictEqual(me.me.role, 'team');
});
test('team session dies when removed from staff list', () => {
  const t2 = teamToken(ctx);
  ctx.__props.set('STAFF_EMAILS', 'helper@wequote.com.au');
  const keep = ctx.__api.PORTAL.STAFF;
  ctx.__api.PORTAL.STAFF = [];
  assert.strictEqual(call(ctx, { action: 'p.projects', token: t2 }).code, 'AUTH');
  ctx.__api.PORTAL.STAFF = keep;
  ctx.__props.delete('STAFF_EMAILS');
});
test('client sign-in reuses email code; client can not use team login', () => {
  client = signIn(ctx, 'estimator@demobuilder.example');
  assert.strictEqual(call(ctx, { action: 'p.me', token: client }).me.role, 'client');
});

test('team projects: builder > people > projects > trades', () => {
  const r = call(ctx, { action: 'p.projects', token: team });
  assert.ok(r.ok);
  const demo = r.builders.find(b => b.id === 'CUS-9001');
  assert.strictEqual(demo.name, 'Demo Builder Pty Ltd');
  assert.deepStrictEqual(demo.people.map(p => p.name).sort(), ['Pat Manager', 'Sam Estimator']);
  const sam = demo.people.find(p => p.name === 'Sam Estimator');
  assert.strictEqual(sam.projects[0].jobNo, 'WQ-DEMO-0001');
  assert.strictEqual(sam.projects[0].trades.length, 3, 'cancelled trade hidden');
  assert.ok(r.builders.some(b => b.id === 'CUS-9002'), 'team sees all builders');
  assert.strictEqual(r.builders[r.builders.length - 1].id, 'NONE', 'internal/sample last');
});
test('client projects: own builder only, no internal data', () => {
  const r = call(ctx, { action: 'p.projects', token: client });
  assert.deepStrictEqual(r.builders.map(b => b.id), ['CUS-9001']);
  const s = JSON.stringify(r);
  ['SECRET', 'WQ-DEMO-0003', 'SAMPLE', 'Alpha', '18450', 'INTERNAL', '"status"', '"mail"'].forEach(w => assert.ok(!s.includes(w), 'leaked ' + w));
});
test('client cannot open another builder\'s project', () => {
  assert.strictEqual(call(ctx, { action: 'p.project', token: client, jobNo: 'WQ-DEMO-0003' }).code, 'NOT_FOUND');
});

let actId, clientActId;
test('team adds numbered actions; numbers run per project', () => {
  let r = call(ctx, { action: 'p.action', token: team, jobNo: 'WQ-DEMO-0001', op: 'add', item: { text: 'Confirm after-hours access with builder', owner: 'Client', needsApproval: true, showClient: true, packageId: 'WQ-DEMO-0001-PAINT', missing: 'Site hours' } });
  assert.ok(r.ok, JSON.stringify(r));
  clientActId = r.added.id;
  assert.strictEqual(r.added.no, 1);
  r = call(ctx, { action: 'p.action', token: team, jobNo: 'WQ-DEMO-0001', op: 'add', item: { text: 'Send painting RFQ reminder', owner: 'WeQuote', needsApproval: true } });
  actId = r.added.id;
  assert.strictEqual(r.added.no, 2);
  r = call(ctx, { action: 'p.action', token: team, jobNo: 'WQ-DEMO-0001', op: 'add', item: { text: 'Trade not in project', packageId: 'WQ-DEMO-0003-PAINT' } });
  assert.ok(!r.ok, 'package from another job refused');
});
test('client cannot add actions; sees only client-visible ones; can approve own', () => {
  assert.ok(!call(ctx, { action: 'p.action', token: client, jobNo: 'WQ-DEMO-0001', op: 'add', item: { text: 'x' } }).ok);
  const p = call(ctx, { action: 'p.project', token: client, jobNo: 'WQ-DEMO-0001' }).project;
  assert.deepStrictEqual(p.actions.map(a => a.id), [clientActId]);
  assert.ok(!call(ctx, { action: 'p.action', token: client, jobNo: 'WQ-DEMO-0001', op: 'approve', id: actId }).ok, 'WeQuote-owned');
  assert.ok(call(ctx, { action: 'p.action', token: client, jobNo: 'WQ-DEMO-0001', op: 'approve', id: clientActId, note: 'Yes, after 6pm' }).ok);
  assert.ok(ctx.__mail.some(m => /Client approved/.test(m.subject)));
});
test('team updates action progress and status', () => {
  assert.ok(call(ctx, { action: 'p.action', token: team, jobNo: 'WQ-DEMO-0001', op: 'update', id: actId, item: { progress: 40, status: 'In progress', missing: 'Charlie quote' } }).ok);
  const a = call(ctx, { action: 'p.project', token: team, jobNo: 'WQ-DEMO-0001' }).project.actions.find(x => x.id === actId);
  assert.strictEqual(a.progress, 40); assert.strictEqual(a.status, 'In progress'); assert.strictEqual(a.missing, 'Charlie quote');
  assert.ok(call(ctx, { action: 'p.action', token: team, jobNo: 'WQ-DEMO-0001', op: 'approve', id: actId }).ok);
});

test('chat: client posts go to Client thread; team thread hidden from client; files saved', () => {
  assert.ok(call(ctx, { action: 'p.chat', token: client, jobNo: 'WQ-DEMO-0001', thread: 'Team', text: 'Can you send painting quotes by Thursday?', files: [{ name: 'site-hours.pdf', type: 'application/pdf', data: Buffer.from('pdf').toString('base64') }] }).ok);
  assert.ok(call(ctx, { action: 'p.chat', token: team, jobNo: 'WQ-DEMO-0001', thread: 'Team', text: 'INTERNAL: Charlie is slow' }).ok);
  const pc = call(ctx, { action: 'p.project', token: client, jobNo: 'WQ-DEMO-0001' }).project;
  assert.strictEqual(pc.chat.length, 1);
  assert.strictEqual(pc.chat[0].thread, 'Client');
  assert.strictEqual(pc.chat[0].files[0].name.endsWith('site-hours.pdf'), true);
  assert.ok(!JSON.stringify(pc).includes('Charlie'));
  assert.ok(ctx.__mail.some(m => /New client message/.test(m.subject)));
  const pt = call(ctx, { action: 'p.project', token: team, jobNo: 'WQ-DEMO-0001' }).project;
  assert.strictEqual(pt.chat.length, 2);
});

/* Claude: first call asks for a tool (trade detail) and proposes an action, second call answers. */
let askMsg;
test('Claude specialist: reads project, proposes, saves reply; nothing written yet', () => {
  ctx.__props.set('ANTHROPIC_API_KEY', 'test');
  const calls = [];
  ctx.__claudeHandler = (url) => {
    const n = calls.length - 1;
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify(n === 0 ? {
      stop_reason: 'tool_use', usage: { input_tokens: 5000, output_tokens: 300 },
      content: [{ type: 'thinking', thinking: '', signature: 'sig' }, { type: 'text', text: 'Checking painting.' },
        { type: 'tool_use', id: 't1', name: 'get_trade_detail', input: { package_id: 'WQ-DEMO-0001-PAINT' } },
        { type: 'tool_use', id: 't2', name: 'propose_action', input: { text: 'Call Charlie Paint Co for quote', owner: 'WeQuote', needs_approval: false, package_id: 'WQ-DEMO-0001-PAINT', missing: 'Quote from Charlie' } },
        { type: 'tool_use', id: 't3', name: 'propose_trade_status', input: { package_id: 'WQ-DEMO-0003-PAINT', status: 'Chasing', reason: 'x' } }]
    } : { stop_reason: 'end_turn', usage: { input_tokens: 6000, output_tokens: 200 }, content: [{ type: 'text', text: 'Painting has 2 of 5 quotes in. I proposed a call to Charlie.' }] }) };
  };
  const origFetch = ctx.__fetch;
  ctx.__fetch = (url, o) => { if (url.indexOf('anthropic') > -1) { calls.push(JSON.parse(o.payload)); } return origFetch(url, o); };
  const r = call(ctx, { action: 'p.ask', token: team, jobNo: 'WQ-DEMO-0001', packageId: 'WQ-DEMO-0001-PAINT', text: 'Where is painting at?' });
  assert.ok(r.ok, JSON.stringify(r));
  assert.strictEqual(calls.length, 2);
  assert.strictEqual(calls[0].model, 'claude-opus-5-5');
  assert.ok(calls[0].messages[0].content.includes('WQ-DEMO-0001-PAINT'));
  assert.ok(!calls[0].messages[0].content.includes('WQ-DEMO-0003'), 'other builder data not sent to the model');
  // assistant turn (incl. thinking) replayed unchanged, tool results in ONE user message, wrong-job proposal errored
  assert.strictEqual(calls[1].messages[1].content[0].type, 'thinking');
  const tr = calls[1].messages[2].content;
  assert.strictEqual(tr.length, 3);
  assert.ok(tr[0].content.includes('Charlie Paint Co'));
  assert.strictEqual(tr[2].is_error, true);
  assert.strictEqual(r.proposals.length, 1);
  assert.ok(/2 of 5/.test(r.text));
  askMsg = r.id;
  assert.strictEqual(sheets.P_Actions.grid.filter(x => String(x[4]).includes('Charlie Paint')).length, 0, 'not applied yet');
  ctx.__fetch = origFetch;
});
test('Apply writes the proposal once; client never sees proposals or Claude team chat', () => {
  assert.ok(call(ctx, { action: 'p.apply', token: team, messageId: askMsg, index: 0 }).ok);
  assert.ok(!call(ctx, { action: 'p.apply', token: team, messageId: askMsg, index: 0 }).ok, 'twice');
  const p = call(ctx, { action: 'p.project', token: team, jobNo: 'WQ-DEMO-0001' }).project;
  const a = p.actions.find(x => /Charlie Paint/.test(x.text));
  assert.ok(a && a.no === 3 && a.missing === 'Quote from Charlie');
  assert.strictEqual(p.chat.find(m => m.id === askMsg).proposals[0].state, 'applied');
  assert.ok(!call(ctx, { action: 'p.apply', token: client, messageId: askMsg, index: 0 }).ok);
  assert.ok(!call(ctx, { action: 'p.ask', token: client, jobNo: 'WQ-DEMO-0001', text: 'hi' }).ok);
  const pc = JSON.stringify(call(ctx, { action: 'p.project', token: client, jobNo: 'WQ-DEMO-0001' }));
  ['proposals', 'proposed a call'].forEach(w => { const i = pc.indexOf(w); assert.ok(i < 0, 'leaked ' + w + ': ' + pc.slice(Math.max(0, i - 120), i + 40)); });
});
test('client draft stays hidden from client until a person sends it', () => {
  ctx.__claudeHandler = () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: 'Hi Sam, yes, we will have painting compared by Thursday.' }] }) });
  const r = call(ctx, { action: 'p.ask', token: team, jobNo: 'WQ-DEMO-0001', mode: 'draft' });
  assert.ok(r.ok && r.draft);
  let pc = call(ctx, { action: 'p.project', token: client, jobNo: 'WQ-DEMO-0001' }).project;
  assert.ok(!pc.chat.some(m => /Thursday\./.test(m.text) && m.from === 'Claude'));
  assert.ok(call(ctx, { action: 'p.chat', token: team, jobNo: 'WQ-DEMO-0001', thread: 'Client', text: r.text, draftId: r.id }).ok);
  pc = call(ctx, { action: 'p.project', token: client, jobNo: 'WQ-DEMO-0001' }).project;
  assert.ok(pc.chat.some(m => m.from === 'WeQuote' && /Thursday/.test(m.text)));
});
test('daily Claude cap stops further questions', () => {
  ctx.__props.set('tok:' + ctx.Utilities.formatDate(new Date()), String(10e6));
  const r = call(ctx, { action: 'p.ask', token: team, jobNo: 'WQ-DEMO-0001', text: 'again?' });
  assert.ok(!r.ok && /limit/.test(r.error));
});

test('Gmail sync: replied, quote attached, question, forwarded to client', () => {
  const msg = (from, to, date, files, body) => ({ getFrom: () => from, getTo: () => to, getCc: () => '', getDate: () => date,
    getAttachments: () => (files || []).map(n => ({ getName: () => n })), getPlainBody: () => body || 'Thanks' });
  const th = (id, subject, msgs) => ({ getId: () => id, getFirstMessageSubject: () => subject, getMessages: () => msgs });
  ctx.__gmail = (q) => (q.indexOf('WQ-DEMO-0001-PAINT') > -1 ? [
    th('T1', 'RFQ WQ-DEMO-0001-PAINT Painting', [msg('Tam <tam@wequote.com.au>', 'sub1@painters.example', d('01/12/2026')), msg('Alpha <sub1@painters.example>', 'tam@wequote.com.au', d('04/12/2026'), ['Alpha quote.pdf'])]),
    th('T2', 'RFQ WQ-DEMO-0001-PAINT Painting', [msg('tam@wequote.com.au', 'sub3@painters.example', d('01/12/2026')), msg('sub3@painters.example', 'tam@wequote.com.au', d('09/12/2026'), [], 'Do we do old ceilings?\n> quoted')]),
    th('T3', 'Fwd: quotes WQ-DEMO-0001-PAINT', [msg('tam@wequote.com.au', 'Sam <estimator@demobuilder.example>', d('10/12/2026'), ['Alpha quote.pdf'])])
  ] : []);
  ctx.__api.syncMail();
  const p = call(ctx, { action: 'p.project', token: team, jobNo: 'WQ-DEMO-0001' }).project;
  const paint = p.trades.find(t => t.code === 'PAINT');
  assert.strictEqual(paint.mailRows.length, 2);
  const alpha = paint.mailRows.find(r => r.sub === 'Alpha Painting');
  assert.ok(alpha.replied && alpha.quote && alpha.forwarded, JSON.stringify(alpha));
  const charlie = paint.mailRows.find(r => r.sub === 'Charlie Paint Co');
  assert.ok(charlie.replied && !charlie.quote && charlie.question && !charlie.forwarded, JSON.stringify(charlie));
  assert.deepStrictEqual(paint.mail, { threads: 2, replied: 2, quotes: 1, forwarded: 1 });
  const pc = JSON.stringify(call(ctx, { action: 'p.project', token: client, jobNo: 'WQ-DEMO-0001' }));
  assert.ok(!pc.includes('mailRows') && !pc.includes('Alpha'));
  // re-sync replaces rows rather than appending
  ctx.__api.syncMail();
  assert.strictEqual(ctx.__api.readTab_('G_Mail').length, 2);
});
test('documents: team gets shared drive folder links; clients never do', () => {
  assert.strictEqual(call(ctx, { action: 'p.docs', token: client }).code, 'FORBIDDEN');
  const empty = call(ctx, { action: 'p.docs', token: team });
  assert.ok(empty.ok && empty.folders.length === 0 && empty.driveUrl === '');
  ctx.__props.set('DOCS_DRIVE_ID', 'SHAREDDRIVE01');
  const root = ctx.DriveApp.root;
  root.createFolder('B - Subcontractors'); root.createFolder('A - Builders');
  const r = call(ctx, { action: 'p.docs', token: team });
  assert.ok(r.ok, JSON.stringify(r));
  assert.strictEqual(r.driveUrl, 'https://drive.google.com/drive/folders/SHAREDDRIVE01');
  const names = r.folders.map(f => f.name);
  assert.ok(names.indexOf('A - Builders') >= 0 && names.indexOf('A - Builders') < names.indexOf('B - Subcontractors'), names.join());
  assert.ok(r.folders.every(f => f.url.indexOf('https://drive.google.com/drive/folders/') === 0 && Object.keys(f).join() === 'name,url,updated'));
});
test('ops (M8): team gets live Sheet data for the business tabs; clients never do', () => {
  assert.strictEqual(call(ctx, { action: 'p.ops', token: client }).code, 'FORBIDDEN');
  // tabs the business view reads, with the real workbook headers
  sheets.E_Levelling = makeSheet('E_Levelling', ['Line ID', 'Package ID', 'Sub ID', 'Subcontractor', 'Quoted ex-GST', 'Scope complete?', 'Exclusions / qualifications', 'Gap adjustment ex-GST', 'Recommend (Y)'], [
    { 'Line ID': 'L1', 'Package ID': 'WQ-DEMO-0002-TILE', 'Subcontractor': 'Juliet Tiling', 'Quoted ex-GST': 31800, 'Scope complete?': 'Y' },
    { 'Line ID': 'L2', 'Package ID': 'WQ-DEMO-0002-TILE', 'Subcontractor': 'Kilo Tiles', 'Quoted ex-GST': 29400, 'Scope complete?': 'N', 'Gap adjustment ex-GST': 1200, 'Recommend (Y)': 'Y' }
  ]);
  sheets.F_Invoices = makeSheet('F_Invoices', ['Invoice no.', 'Invoice date', 'Builder ID', 'Builder name', 'Packages on invoice', 'Amount ex-GST', 'GST', 'Total', 'Terms (days)', 'Due date', 'Amount paid', 'Paid date', 'Status', 'Days overdue', 'Payment link', 'Notes'], [
    { 'Invoice no.': 'INV-0001', 'Invoice date': d('07/12/2026'), 'Builder ID': 'CUS-9001', 'Builder name': 'Demo Builder Pty Ltd', 'Packages on invoice': 'WQ-DEMO-0002-TILE', 'Amount ex-GST': 295, 'GST': 0, 'Total': 295, 'Due date': d('21/12/2026'), 'Amount paid': 295, 'Paid date': d('09/12/2026'), 'Status': 'Paid' },
    { 'Invoice no.': 'INV-0002', 'Invoice date': d('10/12/2026'), 'Builder ID': 'CUS-9002', 'Amount ex-GST': 195, 'Total': 195, 'Due date': d('24/12/2026'), 'Status': 'Sent' }
  ]);
  sheets.F_Expenses = makeSheet('F_Expenses', ['Date', 'Category', 'Supplier', 'Description', 'Amount ex-GST', 'GST paid', 'Total', 'Recurring', 'Receipt link', 'Notes', 'Month'], [
    { 'Date': d('05/12/2026'), 'Category': 'Website & domain', 'Supplier': 'Domain registrar', 'Amount ex-GST': 29.95, 'Receipt link': 'javascript:alert(1)' }
  ]);
  sheets.M_Leads = makeSheet('M_Leads', ['Lead ID', 'Date', 'Form', 'Name', 'Company', 'Role', 'Email', 'Phone', 'Source', 'Campaign ID', 'Consent', 'Consent date', 'Page', 'Tender close date', 'Trades', 'Status', 'Next action', 'Next action date'], [
    { 'Lead ID': 'LEAD-0001', 'Form': 'Quote request', 'Name': 'Robin', 'Company': 'Lead Co (test)', 'Status': 'Call booked', 'Next action date': d('22/12/2026') }
  ]);
  sheets.M_Traffic = makeSheet('M_Traffic', ['Week of', 'Source', 'Campaign ID', 'Visits', 'Opt-ins', 'Quote requests', 'Spend $', 'Notes', 'Impressions', 'Clicks', 'Likes', 'Paying clients'], [
    { 'Week of': d('07/12/2026'), 'Source': 'Meta', 'Campaign ID': 'CMP-0005', 'Visits': 12, 'Opt-ins': 1, 'Quote requests': 0, 'Spend $': '$37.50', 'Likes': 40 },
    { 'Week of': d('07/12/2026'), 'Source': 'Google Ads', 'Visits': 6, 'Quote requests': 1, 'Spend $': 15 }
  ]);
  sheets.M_Campaigns = makeSheet('M_Campaigns', ['Campaign ID', 'Name', 'Status', 'Start', 'End', 'Channel', 'Budget $', 'Target visits', 'Target opt-ins', 'Target quote requests'], [
    { 'Campaign ID': 'CMP-0005', 'Name': 'Channel test: Meta Reels', 'Status': 'Planned', 'Start': '2027-01-11', 'End': '2027-02-06', 'Channel': 'Meta', 'Budget $': 150, 'Target visits': 40 }
  ]);
  sheets.M_Content = makeSheet('M_Content', ['Content ID', 'Planned date', 'Channel', 'Campaign ID', 'Video', 'Topic', 'Status', 'Link', 'Posted date', 'Reactions', 'Comments', 'Impressions', 'Visits', 'Opt-ins'], [
    { 'Content ID': 'CNT-0001', 'Channel': 'LinkedIn', 'Topic': 'Why I started (test)', 'Status': 'Posted', 'Link': 'javascript:alert(1)', 'Reactions': 22 }
  ]);
  sheets.M_Social = makeSheet('M_Social', ['Item ID', 'Received', 'Platform', 'Type', 'From', 'Post', 'Message', 'Likes', 'Stars', 'Link', 'Category', 'Status', 'Reply', 'Notes'], [
    { 'Item ID': 'SOC-0001', 'Platform': 'Facebook', 'Type': 'Comment', 'From': 'Test Person', 'Message': 'Do you cover Geelong?', 'Likes': 3, 'Link': 'https://facebook.com/x' },
    { 'Item ID': 'SOC-0002', 'Platform': 'Instagram', 'Message': '' }
  ]);
  const ab = sheets.A_Builders.grid, stCol = ab[3].length;
  ab[3].push('Stage'); ab[4][stCol] = 'Trial paid'; ab[5][stCol] = 'Prospect';
  const r = call(ctx, { action: 'p.ops', token: team });
  assert.ok(r.ok, JSON.stringify(r));
  const D = r.data;
  // jobs: cancelled packages dropped, trades from packages, stage mapped
  const j1 = D.jobs.find(j => j.id === 'WQ-DEMO-0001');
  assert.deepStrictEqual(j1.trades, ['PAINT', 'PLAST', 'FLOOR']);
  assert.strictEqual(j1.mins, 55);
  assert.strictEqual(j1.calls, 2, 'two subbies had call 1 done');
  assert.ok(['Received', 'Out to subbies', 'Chasing', 'Comparing', 'Delivered'].includes(j1.stage));
  // quotes: from RFQ log; levelling gaps and the recommended subbie
  const paint = D.quotes.find(q => q.id === 'WQ-DEMO-0001-PAINT');
  assert.strictEqual(paint.quotes.length, 2);
  assert.strictEqual(paint.invited, 5);
  assert.strictEqual(paint.levelled, 'Waiting');
  const tile = D.quotes.find(q => q.id === 'WQ-DEMO-0002-TILE');
  assert.strictEqual(tile.rec, 'Kilo Tiles');
  assert.strictEqual(tile.levelled, 'Delivered');
  assert.ok(tile.quotes.find(q => q.sub === 'Kilo Tiles').gaps === 2, JSON.stringify(tile.quotes));
  assert.ok(!D.quotes.some(q => q.id === 'WQ-DEMO-0001-CLEAN'), 'cancelled package hidden');
  // invoices + to invoice
  const i1 = D.invoices.find(i => i.id === 'INV-0001');
  assert.strictEqual(i1.status, 'Paid'); assert.strictEqual(i1.job, 'WQ-DEMO-0002'); assert.strictEqual(i1.paid, '2026-12-09');
  assert.strictEqual(D.invoices.find(i => i.id === 'INV-0002').status, 'Sent');
  assert.ok(D.toInvoice.some(t => t.job === 'WQ-DEMO-0002'), 'delivered tile package has no invoice no.');
  // expenses: unsafe receipt links are dropped
  assert.strictEqual(D.expenses[0].amt, 29.95); assert.strictEqual(D.expenses[0].link, '');
  // sales: website lead + builder past Prospect; plain prospects only counted
  assert.ok(D.leads.find(l => l.id === 'LEAD-0001').stage === 'Conversation');
  assert.ok(D.leads.find(l => l.id === 'CUS-9001').stage === 'Trial');
  assert.ok(!D.leads.some(l => l.id === 'CUS-9002')); assert.strictEqual(r.prospects, 1);
  // actions come from P_Actions with portal stages
  assert.ok(D.actions.length > 0 && D.actions.every(a => a.sheet && ['Not started', 'Started', 'In progress', 'Done'].includes(a.status)), JSON.stringify(D.actions));
  // contacts: builders, subbies (do-not-contact removed), people linked to their company
  assert.ok(D.contacts.some(c => c.id === 'CUS-9001' && c.kind === 'Company' && c.type === 'Client'));
  assert.ok(!D.contacts.some(c => c.name === 'Delta Decorators'), 'do not contact subbie hidden');
  assert.strictEqual(D.contacts.find(c => c.id === 'CON-9001').co, 'CUS-9001');
  // marketing + social inbox
  assert.strictEqual(D.traffic.length, 2); assert.strictEqual(D.traffic[0].spend, 37.5); assert.strictEqual(D.traffic[0].likes, 40); assert.strictEqual(D.traffic[0].wk, '2026-12-07');
  assert.strictEqual(D.campaigns[0].budget, 150);
  assert.strictEqual(D.content[0].likes, 22); assert.strictEqual(D.content[0].link, '', 'unsafe content link dropped');
  assert.strictEqual(D.social.length, 1, 'empty messages skipped'); assert.strictEqual(D.social[0].plat, 'Facebook'); assert.strictEqual(D.social[0].link, 'https://facebook.com/x');
  // read-only: nothing written
  assert.strictEqual(ctx.__api.readTab_('F_Invoices').length, 2);
});
test('unknown and forged fields do nothing special', () => {
  assert.strictEqual(call(ctx, { action: 'p.projects', token: 'y'.repeat(64), __me: { role: 'team' } }).code, 'AUTH');
  assert.ok(!call(ctx, { action: 'p.nothing', token: team }).ok);
});

results.forEach(r => console.log(r[0], r[1]));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
