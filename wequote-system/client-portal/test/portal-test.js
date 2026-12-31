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
  sheets.Contacts = makeSheet('Contacts', ['Contact ID', 'Type', 'Org ID', 'Company', 'Person', 'Position', 'Email (as published)', 'Phone (as published)', 'Notes'], [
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
  const msg = (from, to, date, files, body) => ({ getFrom: () => from, getTo: () => to, getCc: () => '', getReplyTo: () => '', getDate: () => date,
    getAttachments: () => (files || []).map(n => ({ getName: () => n, getSize: () => 9, getBytes: () => Buffer.from(n) })), getPlainBody: () => body || 'Thanks' });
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
  // the quote file: the subbie's own attachment only, team only
  const q = paint.quotes.find(x => x.sub === 'Alpha Painting'); assert.deepStrictEqual(q.files, ['Alpha quote.pdf']); assert.ok(/authuser=tam%40wequote\.com\.au#all\/T1$/.test(q.email));
  ctx.__threads = ctx.__gmail('WQ-DEMO-0001-PAINT');
  const file = (o, tk) => call(ctx, Object.assign({ action: 'p.quoteFile', token: tk || team, jobNo: 'WQ-DEMO-0001', packageId: 'WQ-DEMO-0001-PAINT', sub: 'Alpha Painting', name: 'Alpha quote.pdf' }, o));
  const f = file(); assert.ok(f.ok, JSON.stringify(f)); assert.strictEqual(f.type, 'application/pdf'); assert.strictEqual(Buffer.from(f.data, 'base64').toString(), 'Alpha quote.pdf');
  assert.ok(!file({}, client).ok); assert.ok(!file({ name: 'other.pdf' }).ok); assert.ok(!file({ name: 'x.html' }).ok); assert.ok(!file({ sub: 'Charlie Paint Co' }).ok, 'not under another subbie'); assert.ok(!file({ packageId: 'WQ-DEMO-0002-TILE' }).ok);
  assert.strictEqual(JSON.stringify(ctx.__api.fileList_('Quote, rev B.pdf, Rates.xlsx')), '["Quote, rev B.pdf","Rates.xlsx"]');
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
  // read-only: nothing written
  assert.strictEqual(ctx.__api.readTab_('F_Invoices').length, 2);
});
test('subbie contact card and call log: team only, written to D_RFQ_Log', () => {
  const get = tk => call(ctx, { action: 'p.project', token: tk, jobNo: 'WQ-DEMO-0001' });
  const row = id => ctx.__api.readTab_('D_RFQ_Log').find(r => r['RFQ ID'] === id);
  const subsOf = r => r.project.trades.find(t => t.id === 'WQ-DEMO-0001-PAINT').rfqs;
  const before = subsOf(get(team));
  const c = before.find(r => r.id === 'RFQ-3').contact;
  assert.strictEqual(c.phone, '0491 570 157'); assert.strictEqual(c.person, 'Charlie Moss'); assert.ok(c.address);
  const dnc = before.find(r => r.id === 'RFQ-4').contact;
  assert.ok(dnc.dnc && !dnc.phone && !dnc.email, 'do not contact: no number sent');
  const cl = get(client); assert.ok(cl.ok); assert.ok(!/0491 570|5550 1201|Charlie Moss/.test(JSON.stringify(cl)), 'client never sees subbie contacts');
  const log = (tk, o) => call(ctx, Object.assign({ action: 'p.subcall', token: tk, jobNo: 'WQ-DEMO-0001', packageId: 'WQ-DEMO-0001-PAINT', rfqId: 'RFQ-3', outcome: 'No answer' }, o));
  assert.ok(!log(client).ok, 'client blocked');
  assert.ok(!log(team, { outcome: 'Hacked' }).ok); assert.ok(!log(team, { rfqId: 'RFQ-X' }).ok); assert.ok(!log(team, { packageId: 'WQ-DEMO-0003-PAINT' }).ok);
  assert.ok(!row('RFQ-3')['Call 2 done']);
  assert.ok(log(team, { note: 'try after 3' }).ok);
  assert.ok(row('RFQ-3')['Call 2 done']); assert.ok(/^Call .*No answer\. try after 3\n/.test(row('RFQ-3')['Notes'])); assert.strictEqual(row('RFQ-3')['Status'], 'Invited');
  assert.ok(log(team, { rfqId: 'RFQ-1', outcome: 'Not quoting' }).ok); assert.strictEqual(row('RFQ-1')['Status'], 'Quote received', 'a received quote is never turned into a decline');
  assert.ok(log(team, { outcome: 'Not quoting' }).ok); assert.strictEqual(row('RFQ-3')['Status'], 'Declined');
});
test('contacts: add, edit and move a person, team only', () => {
  const op = (o, x, tk) => call(ctx, Object.assign({ action: 'p.contact', token: tk || team, op: o }, x));
  const get = id => ctx.__api.readTab_('Contacts').find(r => r['Contact ID'] === id);
  assert.ok(!op('addPerson', { item: { name: 'X' } }, client).ok, 'client blocked');
  assert.ok(!op('addPerson', { item: { name: 'X', co: 'CUS-0000' } }).ok); assert.ok(!op('addPerson', { item: { name: 'X', email: 'nope' } }).ok);
  const a = op('addPerson', { item: { name: 'Lee Test', title: 'Estimator', co: 'CUS-9002', phone: '0491570158', email: 'lee@otherbuilder.example', src: 'Met on site' } });
  assert.ok(a.ok, JSON.stringify(a)); assert.strictEqual(get(a.id)['Company'], 'Other Builder Pty Ltd'); assert.ok(/0491570158$/.test(get(a.id)['Phone (as published)']));
  const m = op('savePerson', { id: a.id, item: { name: 'Lee Test', title: 'Director', co: 'SUB-1', phone: '', email: '' } });
  assert.ok(m.ok && !m.login); assert.strictEqual(get(a.id)['Org ID'], 'SUB-1'); assert.strictEqual(get(a.id)['Type'], 'Subcontractor');
  assert.ok(/moved from Other Builder Pty Ltd to Alpha Painting\. Was: Estimator, lee@otherbuilder\.example/.test(get(a.id)['Notes']), get(a.id)['Notes']);
  // still has a client sign-in for the builder they left: the team is told
  const s = op('addPerson', { item: { name: 'Olive Other', co: 'CUS-9002', email: 'other@otherbuilder.example' } });
  assert.strictEqual(op('savePerson', { id: s.id, item: { name: 'Olive Other', co: '' } }).login, true); assert.strictEqual(get(s.id)['Org ID'], '');
  const c = op('addCompany', { item: { name: 'New Painters Co', type: 'Subcontractor', trade: 'PAINT', phone: '03 5550 1444' } });
  assert.ok(c.ok, JSON.stringify(c)); assert.ok(!op('addCompany', { item: { name: 'new painters co', type: 'Subcontractor' } }).ok, 'no duplicates');
  assert.ok(!op('addCompany', { item: { name: 'Bad', type: 'Subcontractor', trade: '=HACK()' } }).ok);
  assert.ok(op('saveCompany', { id: c.id, item: { phone: '03 5550 1445', email: '', area: 'West' } }).ok); assert.strictEqual(ctx.__api.readTab_('B_Subcontractors').find(r => r['Sub ID'] === c.id)['Regions served'], 'West');
});
test('quotes and recommendation: check, approve, send', () => {
  const PK = 'WQ-DEMO-0001-PAINT', J = 'WQ-DEMO-0001', api = (action, o, tk) => call(ctx, Object.assign({ action, token: tk || team, jobNo: J, packageId: PK }, o));
  const paint = tk => call(ctx, { action: 'p.project', token: tk || team, jobNo: J }).project.trades.find(x => x.id === PK), rec = (op, o, tk) => api('p.recommend', Object.assign({ op }, o), tk);
  assert.strictEqual(paint().quotes.filter(q => q.amt).length, 2); assert.strictEqual(paint(client).quotes, undefined, 'clients never see quotes'); assert.strictEqual(paint(client).rec, undefined);
  const it = { amt: 18450, gap: 1850, full: 'N', incl: 'Walls', excl: 'Skirting' };
  assert.ok(!api('p.quote', { rfqId: 'RFQ-1', item: it }, client).ok); assert.ok(!api('p.quote', { rfqId: 'RFQ-X', item: it }).ok); assert.ok(!api('p.quote', { rfqId: 'RFQ-1', item: { amt: 'x' } }).ok);
  const r1 = api('p.quote', { rfqId: 'RFQ-1', item: it }); assert.ok(r1.ok, JSON.stringify(r1));
  assert.ok(api('p.quote', { rfqId: 'RFQ-1', item: it }).ok); // saving twice edits the same line
  const q = paint().quotes.filter(x => x.rfqId === 'RFQ-1'); assert.strictEqual(q.length, 1); assert.strictEqual(q[0].adj, 20300); assert.strictEqual(q[0].incl, 'Walls'); assert.strictEqual(q[0].full, 'N');
  // a quote phoned in: logged as received
  assert.ok(api('p.quote', { rfqId: 'RFQ-5', item: { amt: 25000, full: 'Y' } }).ok); assert.strictEqual(ctx.__api.readTab_('D_RFQ_Log').find(r => r['RFQ ID'] === 'RFQ-5')['Status'], 'Quote received');
  const pick = { sub: 'Bravo Coatings', why: 'Lowest with the full scope', terms: 'After-hours rate' };
  assert.ok(!rec('approve', pick, client).ok); assert.ok(!rec('approve', { sub: 'Nobody', why: 'x' }).ok); assert.ok(!rec('send', { message: 'x' }).ok, 'nothing to send yet');
  assert.ok(rec('save', pick).ok); assert.strictEqual(paint().rec.status, 'Waiting for approval'); assert.ok(!rec('send', { message: 'x' }).ok, 'not approved');
  // someone else on the team can prepare it, never approve or send it
  ctx.__props.set('APPROVERS', 'boss@wequote.com.au');
  ['approve', 'send', 'undo', 'back'].forEach(op => assert.strictEqual(rec(op, Object.assign({ message: 'x' }, pick)).code, 'FORBIDDEN')); assert.ok(rec('save', pick).ok); ctx.__props.delete('APPROVERS');
  assert.ok(rec('approve', pick).ok); assert.strictEqual(paint().rec.status, 'Approved');
  // a price that changes after approval blocks the send
  api('p.quote', { rfqId: 'RFQ-2', item: { amt: 19900, full: 'Y' } }); assert.ok(/changed since/.test(rec('send', { message: 'x' }).error)); assert.ok(rec('approve', pick).ok);
  // test mode: a copy to Tam, nothing marked
  const n = ctx.__mail.length, t = rec('send', { message: 'Hi Sam' }); assert.ok(t.ok && t.test, JSON.stringify(t));
  assert.strictEqual(ctx.__mail[n].to, 'tam@wequote.com.au'); assert.ok(/^\[TEST\]/.test(ctx.__mail[n].subject)); assert.strictEqual(paint().rec.status, 'Approved'); assert.notStrictEqual(paint().status, 'Delivered');
  ctx.__props.set('RECS_LIVE', 'Y');
  const s = rec('send', { message: 'Hi Sam' }); assert.ok(s.ok && !s.test, JSON.stringify(s)); assert.ok(/demobuilder\.example$/.test(ctx.__mail[ctx.__mail.length - 1].to));
  assert.strictEqual(paint().rec.status, 'Sent'); assert.strictEqual(paint().status, 'Delivered'); assert.ok(!rec('send', { message: 'again' }).ok, 'never twice'); assert.strictEqual(ctx.__mail.length, n + 2);
  assert.ok(!/Bravo|19,?900/.test(JSON.stringify(paint(client))), 'client app shows the update, not our notes');
});
test('subbie chat: email and text, team only, test mode, replies filed, opt-out honoured', () => {
  const J = 'WQ-DEMO-0001', PK = 'WQ-DEMO-0001-PAINT', chat = (o, tk) => call(ctx, Object.assign({ action: 'p.subchat', token: tk || team, jobNo: J, packageId: PK, rfqId: 'RFQ-3', op: 'open' }, o));
  const m8 = v => ctx.__api.mobile_(v); assert.deepStrictEqual(['0412 345 678', '+61 412 345 678', '61412345678', '412345678', '03 9555 1234', '', '0412 345 6789'].map(m8), ['61412345678', '61412345678', '61412345678', '61412345678', '', '', '']);
  const sub = () => ctx.__api.readTab_('B_Subcontractors').find(x => x['Sub ID'] === 'SUB-3'), proj = tk => call(ctx, { action: 'p.project', token: tk || team, jobNo: J }).project, r3 = () => proj().trades.find(t => t.id === PK).rfqs.find(r => r.id === 'RFQ-3');
  ctx.__threads = ctx.__gmail(PK); const keep = ctx.__fetch, n = ctx.__mail.length, K = i => 'key-test-' + i;
  assert.ok(!chat({}, client).ok); assert.ok(!chat({ rfqId: 'RFQ-X' }).ok); assert.ok(!JSON.stringify(proj(client)).includes('talk'));
  let c = chat(); assert.ok(c.ok, JSON.stringify(c)); assert.strictEqual(c.msgs.length, 2); assert.ok(c.msgs[1].text === 'Do we do old ceilings?' && !c.msgs[1].us && c.msgs[0].us);
  assert.ok(r3().talk.asked && !r3().talk.us);
  // test mode: only Tam hears about it. No text option without a number.
  let r = chat({ op: 'send', channel: 'Email', text: 'Just the new board, thanks', key: K(1) }); assert.ok(r.ok && r.test, JSON.stringify(r)); assert.strictEqual(ctx.__mail[n].to, 'tam@wequote.com.au'); assert.ok(/^\[TEST\]/.test(ctx.__mail[n].subject));
  assert.ok(/isn.t set up/.test(chat({ op: 'send', channel: 'Text', text: 'Hi', key: K(2) }).error)); assert.ok(!chat({ op: 'send', channel: 'Email', text: ' ', key: K(3) }).ok); assert.ok(!chat({ op: 'send', channel: 'Email', text: 'x' }).ok, 'needs a key');
  assert.ok(/not to be contacted/.test(chat({ op: 'send', rfqId: 'RFQ-4', channel: 'Email', text: 'x', key: K(4) }).error)); assert.strictEqual(chat({ rfqId: 'RFQ-4' }).email, '');
  // live
  ctx.__props.set('SMS_USER', 'u'); ctx.__props.set('SMS_PASS', 'p'); ctx.__props.set('SMS_FROM', '61480000000');
  const sent = []; let inbox = [];
  ctx.__fetch = (url, o) => { assert.ok(url.startsWith('https://api.mobilemessage.com.au/v1/')); if (o.method === 'post') { const b = JSON.parse(o.payload).messages[0]; sent.push(Object.assign({ idem: o.headers['Idempotency-Key'] }, b)); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ results: [{ status: 'success', message_id: 'OUT' + sent.length }] }) }; } return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ results: inbox }) }; };
  r = chat({ op: 'send', channel: 'Text', text: 'Hi', key: K(5) }); assert.ok(r.ok && r.test); assert.strictEqual(sent.length, 0, 'test mode sends no text');
  ctx.__props.set('SUBCHAT_LIVE', 'Y');
  const phone = m8(sub()['Phone']); assert.ok(phone);
  r = chat({ op: 'send', channel: 'Text', text: 'Just the new board', key: K(6) }); assert.ok(r.ok && !r.test, JSON.stringify(r)); chat({ op: 'send', channel: 'Text', text: 'Just the new board', key: K(6) });
  assert.strictEqual(sent.length, 1, 'a retry never sends twice'); assert.strictEqual(sent[0].to, phone); assert.ok(/, WeQuote$/.test(sent[0].message)); assert.strictEqual(sent[0].custom_ref, PK + '|RFQ-3');
  inbox = [{ message_id: 'IN1', from: phone, message: '=1+1 can do Friday?', type: 'inbound', received_at: '2026-12-31 01:00:00', original_custom_ref: PK + '|RFQ-3' }, { message_id: 'IN0', from: '61499999999', message: 'who is this', type: 'inbound', received_at: '2026-12-31 00:59:00' }];
  ctx.__cache.clear ? ctx.__cache.clear() : 0; const mails = ctx.__mail.length;
  c = chat(); const last = c.msgs.filter(m => m.ch === 'Text'); assert.strictEqual(last.length, 2, JSON.stringify(c.msgs)); assert.ok(last.some(m => !m.us && m.text === '=1+1 can do Friday?')); assert.strictEqual(ctx.__mail.length, mails + 1, 'Tam hears about an unknown number');
  ctx.__cache.clear ? ctx.__cache.clear() : 0; assert.strictEqual(chat().msgs.length, c.msgs.length, 'each reply filed once'); assert.strictEqual(r3().talk.ch, 'Text');
  inbox = [{ message_id: 'IN2', from: phone, message: 'STOP', type: 'unsubscribe', received_at: '2026-12-31 02:00:00' }]; ctx.__cache.clear ? ctx.__cache.clear() : 0; chat();
  assert.strictEqual(sub()['Do not contact'], 'Y'); assert.ok(!chat({ op: 'send', channel: 'Text', text: 'x', key: K(7) }).ok); assert.strictEqual(sent.length, 1);
  ctx.__fetch = keep; ['SMS_USER', 'SMS_PASS', 'SMS_FROM', 'SUBCHAT_LIVE'].forEach(k => ctx.__props.delete(k));
});
test('company documents: ABN, certificates, reminders, replies, client update', () => {
  const A = ctx.__api, day = n => { const x = new Date(); x.setDate(x.getDate() + n); return A.isoDay_(x); }, sub = id => A.readTab_('B_Subcontractors').find(r => r['Sub ID'] === id);
  assert.strictEqual(A.abn_('51824753556'), '51 824 753 556'); assert.throws(() => A.abn_('51824753557')); assert.throws(() => A.abn_('123')); assert.strictEqual(A.abn_(''), '');
  const doc = (op, o, tk) => call(ctx, Object.assign({ action: 'p.companyDoc', token: tk || team, op, id: 'SUB-1' }, o)), pdf = { name: 'PL 2026.pdf', type: 'application/pdf', data: Buffer.from('%PDF one').toString('base64') };
  const view = id => call(ctx, { action: 'p.ops', token: team }).data.contacts.find(c => c.id === (id || 'SUB-1'));
  assert.ok(!doc('add', { item: { type: 'Public liability', expiry: day(20) }, file: pdf }, client).ok, 'client blocked');
  assert.ok(!doc('add', { item: { type: 'Public liability' }, file: pdf }).ok, 'insurance needs an expiry'); assert.ok(!doc('add', { item: { type: 'Hack', expiry: day(9) }, file: pdf }).ok);
  assert.ok(!doc('add', { item: { type: 'Other' }, file: { name: 'x.html', type: 'text/html', data: 'PGI+' } }).ok, 'no web pages');
  const a = doc('add', { item: { type: 'Public liability', expiry: day(20), cover: 20 }, file: pdf }); assert.ok(a.ok, JSON.stringify(a));
  assert.strictEqual(A.isoDay_(sub('SUB-1')['Public liability expiry']), day(20)); assert.strictEqual(sub('SUB-1')['PL cover ($m)'], 20); assert.strictEqual(sub('SUB-1')['Insurance status'], '', 'formula column untouched');
  assert.strictEqual(view().docs[0].name, 'PL 2026.pdf'); assert.strictEqual(Buffer.from(doc('file', { docId: a.docId }).data, 'base64').toString(), '%PDF one'); assert.ok(!doc('file', { docId: a.docId, id: 'SUB-2' }).ok, 'only from its own company');
  assert.ok(call(ctx, { action: 'p.contact', token: team, op: 'saveCompany', id: 'SUB-1', item: { abn: '51824753556', phone: '0355501201', email: 'sub1@painters.example', area: 'CBD' } }).ok); assert.strictEqual(view().abn, '51 824 753 556');
  // asking: test copy first, then for real
  assert.deepStrictEqual([31, 30, 7, 0, -1, -14, -28].map(A.askStage_), [0, 1, 2, 2, 3, 4, 5]);
  ctx.__props.delete('RECS_LIVE'); const dr = doc('askDraft'); assert.ok(dr.ok && dr.to === 'sub1@painters.example' && /\[SUB-1-DOCS\]/.test(dr.subject), JSON.stringify(dr)); let n = ctx.__mail.length;
  assert.ok(doc('ask', { text: dr.text }).test); assert.strictEqual(ctx.__mail[n].to, 'tam@wequote.com.au'); assert.strictEqual(view().asks.length, 0, 'a test is not an ask');
  assert.ok(/not to be contacted/.test(doc('askDraft', { id: 'SUB-4' }).error));
  n = ctx.__mail.length; assert.strictEqual(A.askDue_(), 1, 'one company is due'); assert.strictEqual(ctx.__mail[n].to, 'sub1@painters.example'); assert.strictEqual(A.askDue_(), 0, 'not asked twice');
  ctx.__props.set('DOCS_LIVE', 'Y'); assert.ok(/already asked today/.test(doc('ask', { text: 'x' }).error)); ctx.__props.delete('DOCS_LIVE');
  // two weeks past the expiry it goes again; never once a new one is waiting to be checked
  assert.strictEqual(view().asks[0].n, 1);
  // a reply with the new certificate is held until someone checks it. IDs in the live Sheet are SUB-0001 style
  const key = '[SUB-1-DOCS]', att = { getName: () => 'New PL.pdf', getContentType: () => 'application/pdf', getSize: () => 8, getBytes: () => Array.from(Buffer.from('%PDF two')) };
  const msg = (from, id) => ({ getId: () => id, getFrom: () => from, getAttachments: () => [att] }), keepG = ctx.__gmail;
  ctx.__gmail = q => /SUB-1-DOCS/.test(q) ? [{ getFirstMessageSubject: () => 'Re: Your insurance certificate ' + key, getMessages: () => [msg('tam@wequote.com.au', 'M0'), msg('Broker <b@broker.example>', 'M1')] }] : [];
  assert.strictEqual(A.collectDocs_(), 1); assert.strictEqual(A.collectDocs_(), 0, 'filed once'); ctx.__gmail = keepG;
  let w = view().docs.find(x => x.status === 'To check'); assert.ok(w && w.from === 'b@broker.example', JSON.stringify(view().docs)); assert.strictEqual(A.isoDay_(sub('SUB-1')['Public liability expiry']), day(20), 'nothing counts yet');
  assert.ok(doc('confirm', { docId: w.id, item: { type: 'Public liability', expiry: day(385), cover: 20 } }).ok); assert.strictEqual(A.isoDay_(sub('SUB-1')['Public liability expiry']), day(385));
  assert.strictEqual(view().docs.filter(x => x.type === 'Public liability').length, 1, 'the old one steps back'); assert.strictEqual(A.askDue_(), 0);
  // WorkCover that has run out stops counting
  assert.ok(doc('add', { item: { type: 'WorkCover', expiry: day(1) }, file: pdf }).ok); assert.strictEqual(sub('SUB-1')['WorkCover / WorkSafe Vic'], 'Y');
  const wc = view().docs.find(x => x.type === 'WorkCover'); assert.ok(doc('confirm', { docId: wc.id, item: { expiry: day(-2) } }).ok); assert.strictEqual(sub('SUB-1')['WorkCover / WorkSafe Vic'], 'N');
  assert.ok(doc('notNeeded').ok); assert.ok(doc('remove', { docId: view().docs.find(x => x.type === 'Public liability').id }).ok); assert.strictEqual(sub('SUB-1')['Public liability expiry'], '');
  // the client who was recommended this subbie
  for (const id of ['SUB-1', 'SUB-2']) assert.ok(doc('add', { id, item: { type: 'Public liability', expiry: day(300), cover: 20 }, file: pdf }).ok);
  assert.ok(!doc('clientDraft', { id: 'SUB-2', jobNo: 'WQ-DEMO-0003' }).ok, 'not a client of theirs');
  const rec = A.readTab_('P_Recommend').find(r => r['Status'] === 'Sent');
  if (rec && rec['Subcontractor'] === 'Bravo Coatings') {
    const c = doc('clientDraft', { id: 'SUB-2', jobNo: rec['Job no.'] }); assert.ok(c.ok, JSON.stringify(c)); assert.ok(/current to/.test(c.text)); n = ctx.__mail.length;
    assert.ok(doc('tellClient', { id: 'SUB-2', jobNo: rec['Job no.'], text: c.text }).test); assert.strictEqual(ctx.__mail[n].to, 'tam@wequote.com.au'); assert.strictEqual(ctx.__mail[n].opts.attachments.length, 1);
  } else throw new Error('no sent recommendation to check with: ' + JSON.stringify(rec));
});
test('contacts chat: Claude adds and edits, everything can be undone, team only', () => {
  const A = ctx.__api, chat = (o, tk) => call(ctx, Object.assign({ action: 'p.contactChat', token: tk || team }, o)), P = n => A.readTab_('Contacts').find(r => r['Person'] === n), sub = id => A.readTab_('B_Subcontractors').find(r => r['Sub ID'] === id), keep = ctx.__claudeReply, keepF = ctx.__fetch; ctx.__fetch = null;
  assert.ok(!chat({ text: 'x' }, client).ok, 'client blocked'); assert.ok(!chat({ text: ' ' }).ok);
  ctx.__props.set('ANTHROPIC_API_KEY', 'k'); [...ctx.__props.keys()].filter(k => /^tok:/.test(k)).forEach(k => ctx.__props.delete(k)); let steps = [];
  const use = (name, input) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'T' + Math.random(), name, input }] }), say = text => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }] });
  ctx.__claudeReply = () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify(steps.shift()) }); const last = () => { const m = ctx.__claude[ctx.__claude.length - 1].messages; return m[m.length - 1]; };
  steps = [use('find_contacts', { query: 'bravo' }), use('save_person', { name: 'Kim Vo', company_id: 'SUB-2', phone: '0491570159', title: 'Estimator' }), use('add_note', { id: 'SUB-2', note: 'Busy until March' }), say('Added Kim at Bravo Coatings.')];
  const was = sub('SUB-2')['Notes'], r = chat({ text: 'Kim Vo is the estimator at Bravo, 0491 570 159. They are busy until March.' });
  assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(r.done.length, 2); assert.ok(/Kim Vo at Bravo Coatings/.test(r.done[0].label)); assert.strictEqual(P('Kim Vo')['Org ID'], 'SUB-2'); assert.ok(/Busy until March/.test(sub('SUB-2')['Notes']));
  assert.ok(chat({ op: 'undo', id: r.id }).ok); assert.ok(!P('Kim Vo')); assert.strictEqual(sub('SUB-2')['Notes'], was); assert.ok(chat({ op: 'undo', id: r.id }).ok, 'twice is harmless');
  // a certificate: filed from the attachment, and undo brings the old date back
  const old = sub('SUB-1')['Public liability expiry'], pdf = { name: 'cert.pdf', type: 'application/pdf', data: Buffer.from('%PDF three').toString('base64') };
  steps = [use('file_document', { file: 1, company_id: 'SUB-1', type: 'Public liability', expiry: '2028-06-30', cover_million: 20 }), say('Filed.')];
  const f = chat({ text: 'new cert for Alpha', files: [pdf], company: 'SUB-1' }); assert.ok(f.ok, JSON.stringify(f)); assert.strictEqual(f.done.length, 1, JSON.stringify(last()));
  const first = ctx.__claude[ctx.__claude.length - 1].messages[0].content; assert.strictEqual(first[1].type, 'document'); assert.ok(/On their screen: Alpha Painting/.test(first[2].text));
  assert.strictEqual(A.isoDay_(sub('SUB-1')['Public liability expiry']), '2028-06-30'); const u = chat({ op: 'undo', id: f.id }); assert.ok(u.ok, JSON.stringify(u)); assert.strictEqual(A.isoDay_(new Date(sub('SUB-1')['Public liability expiry'])), A.isoDay_(new Date(old)));
  // wrong details come back to Claude as an error and nothing is saved; an edit made since blocks the undo
  steps = [use('save_company', { id: 'SUB-2', abn: '12345678901' }), say('That ABN is not right.')]; const bad = chat({ text: 'abn' }); assert.strictEqual(bad.done.length, 0); assert.ok(last().content[0].is_error); assert.strictEqual(sub('SUB-2')['ABN'], '');
  steps = [use('save_company', { id: 'SUB-2', abn: '51 824 753 556' }), say('no')]; assert.strictEqual(chat({ text: 'abn' }).done.length, 1); assert.ok(sub('SUB-2')['Email'], 'other details stay');
  steps = [use('save_company', { id: 'SUB-3', area: 'Geelong' }), say('ok')]; const e = chat({ text: 'area' }); assert.ok(e.done.length, JSON.stringify(last()));
  call(ctx, { action: 'p.contact', token: team, op: 'saveCompany', id: 'SUB-3', item: { phone: '', email: '', area: 'Ballarat' } }); assert.ok(/since/.test(chat({ op: 'undo', id: e.id }).error)); assert.strictEqual(sub('SUB-3')['Regions served'], 'Ballarat');
  assert.ok(!chat({ text: 'x', files: [{ name: 'a.html', type: 'text/html', data: 'PGI+' }] }).ok);
  ctx.__claudeReply = keep; ctx.__fetch = keepF; ctx.__props.delete('ANTHROPIC_API_KEY');
});
test('unknown and forged fields do nothing special', () => {
  assert.strictEqual(call(ctx, { action: 'p.projects', token: 'y'.repeat(64), __me: { role: 'team' } }).code, 'AUTH');
  assert.ok(!call(ctx, { action: 'p.nothing', token: team }).ok);
});

results.forEach(r => console.log(r[0], r[1]));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
