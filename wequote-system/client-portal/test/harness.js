// Client portal tests. Usage: node harness.js [--demo out.js]
'use strict';
const { makeSheet, d, H, sampleBook, addPortalTabs, makeContext, call, signIn, fs, path, assert } = require('./mocks');

/* ---------- tests ---------- */
const results = [];
function test(name, fn) {
  try { fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name + ' :: ' + e.message]); }
}

const sheets = sampleBook();
const ctx = makeContext(sheets);
addPortalTabs(sheets, ctx);
let token;

test('setup creates P_ tabs with headers on row 4', () => {
  ['P_Users', 'P_Updates', 'P_Feedback'].forEach(n => assert.ok(sheets[n] && sheets[n].grid[3].length > 3, n));
  assert.strictEqual(sheets.P_Updates.grid[3][0], 'Update ID');
});
test('unknown email gets the same generic answer and no email', () => {
  const before = ctx.__mail.length;
  const r = call(ctx, { action: 'requestCode', email: 'stranger@nowhere.example' });
  assert.ok(r.ok && /If that email/.test(r.message));
  assert.strictEqual(ctx.__mail.length, before);
});
test('inactive user gets no code', () => {
  const before = ctx.__mail.length;
  call(ctx, { action: 'requestCode', email: 'gone@demobuilder.example' });
  assert.strictEqual(ctx.__mail.length, before);
});
test('email match is case-insensitive and sign-in works', () => {
  token = signIn(ctx, 'estimator@demobuilder.example');
});
test('wrong code rejected, locked after 5 tries', () => {
  call(ctx, { action: 'requestCode', email: 'other@otherbuilder.example' });
  for (let i = 0; i < 5; i++) assert.ok(!call(ctx, { action: 'verifyCode', email: 'other@otherbuilder.example', code: '000000' }).ok);
  const real = ctx.__mail.filter(x => x.to === 'other@otherbuilder.example').pop().subject.match(/(\d{6})/)[1];
  const r = call(ctx, { action: 'verifyCode', email: 'other@otherbuilder.example', code: real });
  assert.ok(!r.ok, 'correct code refused after lockout');
});
test('rate limit: 4th code request in 15 min refused', () => {
  const e = 'ratelimit@x.example';
  for (let i = 0; i < 3; i++) assert.ok(call(ctx, { action: 'requestCode', email: e }).ok);
  assert.ok(!call(ctx, { action: 'requestCode', email: e }).ok);
});
test('no token / bad token -> AUTH error', () => {
  assert.strictEqual(call(ctx, { action: 'data' }).code, 'AUTH');
  assert.strictEqual(call(ctx, { action: 'data', token: 'x'.repeat(64) }).code, 'AUTH');
});

let data;
test('data returns only own jobs (no other builder, no sample, no cross-linked package)', () => {
  data = call(ctx, { action: 'data', token });
  assert.ok(data.ok);
  const s = JSON.stringify(data);
  assert.deepStrictEqual(data.jobs.map(j => j.jobNo).sort(), ['WQ-DEMO-0001', 'WQ-DEMO-0002']);
  ['SECRET', 'WQ-DEMO-0003', 'SAMPLE'].forEach(w => assert.ok(!s.includes(w), 'leaked ' + w));
  assert.strictEqual(data.me.company, 'Demo Builder Pty Ltd');
});
test('no subbie names, prices, phone numbers or internal notes leak', () => {
  const s = JSON.stringify(data);
  ['Alpha', 'Bravo', 'Fox Flooring', 'Juliet', '18450', '19350', '0400', 'INTERNAL', 'Tam minutes'].forEach(w => assert.ok(!s.includes(w), 'leaked ' + w));
});
test('cancelled package hidden', () => {
  assert.ok(!JSON.stringify(data).includes('CLEAN'));
});
test('phases derived correctly', () => {
  const pk = {};
  data.jobs.forEach(j => j.packages.forEach(p => { pk[p.tradeCode] = p; }));
  assert.strictEqual(pk.PAINT.phase, 2);
  assert.strictEqual(pk.PLAST.phase, 0);
  assert.strictEqual(pk.FLOOR.phase, 3);
  assert.strictEqual(pk.TILE.phase, 4);
  assert.deepStrictEqual(pk.PAINT.counts, { invited: 5, received: 2, declined: 1, chases: 7 });
  assert.strictEqual(pk.PAINT.statusLabel, 'Waiting on you');
  assert.strictEqual(pk.PLAST.gates[0].state, 'wait');
  assert.strictEqual(pk.FLOOR.gates[1].state, 'pass');
  assert.strictEqual(pk.TILE.gates[2].state, 'pass');
  assert.strictEqual(data.jobs[0].waitingOnYou, 3);
});
test('timeline is aggregated and newest first', () => {
  const t = data.jobs[0].packages.find(p => p.tradeCode === 'PAINT').timeline;
  assert.ok(t.some(e => e.text === 'Quote requests sent (5)'));
  for (let i = 1; i < t.length; i++) assert.ok(t[i - 1].at >= t[i].at);
});
test('feedback: own package accepted, formula neutralised, Tam notified', () => {
  const r = call(ctx, { action: 'feedback', token, packageId: 'WQ-DEMO-0002-TILE', rating: 5, comment: '=HYPERLINK("x")' });
  assert.ok(r.ok);
  const row = sheets.P_Feedback.grid[4];
  assert.strictEqual(row[0], 'FB-0001');
  assert.ok(String(row[7]).startsWith("'="));
  assert.ok(ctx.__mail.some(m => /Client feedback/.test(m.subject)));
});
test('feedback on another client\'s package refused', () => {
  assert.ok(!call(ctx, { action: 'feedback', token, packageId: 'WQ-DEMO-0003-PAINT', rating: 1 }).ok);
});
test('reply to own question logs reply and marks original', () => {
  const r = call(ctx, { action: 'reply', token, updateId: 'UPD-0003', text: 'No after-hours needed. Normal hours 7am-3pm.' });
  assert.ok(r.ok);
  const g = sheets.P_Updates.grid;
  assert.strictEqual(g[11][0], 'UPD-0008');
  assert.strictEqual(g[11][4], 'Client reply');
  assert.strictEqual(g[6][7], 'Client replied');
});
test('approve scope resolves gate', () => {
  assert.ok(call(ctx, { action: 'reply', token, updateId: 'UPD-0004', approve: true }).ok);
  const d2 = call(ctx, { action: 'data', token });
  const plast = d2.jobs[0].packages.find(p => p.tradeCode === 'PLAST');
  assert.strictEqual(plast.gates[0].state, 'open');
  assert.strictEqual(plast.openActions.length, 0);
});
test('reply to another client\'s update refused', () => {
  assert.ok(!call(ctx, { action: 'reply', token, updateId: 'UPD-0006', text: 'hi' }).ok);
});
test('access pulled when Active set to N', () => {
  sheets.P_Users.grid[4][3] = 'N';
  assert.strictEqual(call(ctx, { action: 'data', token }).code, 'AUTH');
  sheets.P_Users.grid[4][3] = 'Y';
});
test('logout kills the session', () => {
  const t2 = signIn(ctx, 'estimator@demobuilder.example');
  assert.ok(call(ctx, { action: 'logout', token: t2 }).ok);
  assert.strictEqual(call(ctx, { action: 'data', token: t2 }).code, 'AUTH');
});
test('expired sessions cleaned up', () => {
  ctx.__props.set('sess:old', JSON.stringify({ e: 'a', exp: 1 }));
  ctx.__api.cleanupSessions();
  assert.ok(!ctx.__props.has('sess:old'));
});

const OK = obj => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(obj) }] }) });
const tiny = Buffer.from('hello pdf').toString('base64');
token = signIn(ctx, 'estimator@demobuilder.example'); // earlier test revoked the old session on purpose
test('scope (SOW) fields returned, dates formatted, no internal columns', () => {
  const d1 = call(ctx, { action: 'data', token });
  const paint = d1.jobs[0].packages.find(p => p.tradeCode === 'PAINT');
  assert.strictEqual(paint.scope.fields.length, 5);
  assert.ok(paint.scope.fields[0].value.includes('FS-01'));
  assert.strictEqual(paint.scope.fields[4].value, '2026-12-16');
});
test('subbie question shown with channel, raw wording and RFQ id never leak', () => {
  const d1 = call(ctx, { action: 'data', token });
  const s = JSON.stringify(d1);
  const q = d1.jobs[0].packages.find(p => p.tradeCode === 'PAINT').openActions.find(a => a.id === 'UPD-0007');
  assert.strictEqual(q.via, 'by email');
  ['SECRETRAW', 'RFQ-3', 'Charlie'].forEach(w => assert.ok(!s.includes(w), 'leaked ' + w));
});
test('scope change: own package logged as request, C_Packages untouched, Tam told', () => {
  const before = JSON.stringify(sheets.C_Packages.grid);
  const r = call(ctx, { action: 'scopeChange', token, packageId: 'WQ-DEMO-0001-PAINT', field: 'Clarifications / exclusions', text: 'Includes walls, ceilings, doors, frames AND existing breakout ceilings.', note: 'Missed the breakout' });
  assert.ok(r.ok, r.error);
  assert.strictEqual(JSON.stringify(sheets.C_Packages.grid), before);
  const row = sheets.P_Updates.grid.find(x => x[4] === 'Scope change request');
  assert.ok(row && row[12] === 'Clarifications / exclusions' && /breakout/.test(row[13]));
  assert.ok(ctx.__mail.some(m => /Scope change request/.test(m.subject) && /ALREADY gone out/.test(m.body)));
  const d1 = call(ctx, { action: 'data', token });
  assert.ok(d1.jobs[0].packages.find(p => p.tradeCode === 'PAINT').scope.fields[2].pending);
});
test('scope change: other field / other client refused', () => {
  assert.ok(!call(ctx, { action: 'scopeChange', token, packageId: 'WQ-DEMO-0001-PAINT', field: 'Fee ex-GST', text: '0' }).ok);
  assert.ok(!call(ctx, { action: 'scopeChange', token, packageId: 'WQ-DEMO-0003-PAINT', field: 'Doc revisions issued', text: 'x' }).ok);
});
test('checkReply: no key -> clear; with key -> unclear + tip', () => {
  assert.strictEqual(call(ctx, { action: 'checkReply', token, updateId: 'UPD-0007', text: 'maybe' }).verdict, 'clear');
  ctx.__props.set('ANTHROPIC_API_KEY', 'sk-test');
  ctx.__claudeReply = () => OK({ verdict: 'unclear', tip: 'Say yes or no for the existing ceilings.' });
  const r = call(ctx, { action: 'checkReply', token, updateId: 'UPD-0007', text: 'maybe' });
  assert.strictEqual(r.verdict, 'unclear'); assert.ok(/existing ceilings/.test(r.tip));
  const req = ctx.__claude[ctx.__claude.length - 1];
  assert.strictEqual(req.model, 'claude-opus-5-5'); assert.strictEqual(req.output_config.format.type, 'json_schema');
});
test('bad file type and oversize file refused, nothing logged', () => {
  const n = sheets.P_Updates.getLastRow();
  assert.ok(!call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'x', files: [{ name: 'a.exe', type: 'application/x-msdownload', data: tiny }] }).ok);
  const big = Buffer.alloc(9 * 1024 * 1024).toString('base64');
  assert.ok(!call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'x', files: [{ name: 'b.pdf', type: 'application/pdf', data: big }] }).ok);
  assert.strictEqual(sheets.P_Updates.getLastRow(), n);
});
test('answer with text + file + voice: saved to Drive, logged, formal draft on P_Outbox, voice not forwarded', () => {
  ctx.__claudeReply = (req) => OK({ email_body: 'Hi,\n\nYou asked whether existing ceilings in the breakout area are included.\n\n- Yes, repaint the existing breakout ceilings.\n\nPlease allow for this in your quote. This clarification forms part of the RFQ and is being shared with all invited subcontractors.\n\nKind regards,\nTam Le\nWeQuote\nquotes@wequote.com.au', needs_follow_up: false, follow_up: '', check_note: 'Clear yes.' });
  const r = call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'yep do them',
    files: [{ name: 'markup.pdf', type: 'application/pdf', data: tiny }], voice: { type: 'audio/webm;codecs=opus', data: tiny, transcript: 'yeah existing ceilings in breakout get painted too' } });
  assert.ok(r.ok, r.error);
  const ob = sheets.P_Outbox.grid[4];
  assert.strictEqual(ob[0], 'OUT-0001'); assert.strictEqual(ob[11], 'Draft - review');
  assert.ok(/markup\.pdf/.test(ob[9]) && !/voice/.test(ob[9]), 'attachments: ' + ob[9]);
  assert.ok(/Please allow for this/.test(ob[8]));
  const prompt = ctx.__claude[ctx.__claude.length - 1].messages[0].content;
  assert.ok(/SECRETRAW/.test(prompt) && /existing ceilings in breakout/.test(prompt), 'Claude sees subbie wording + voice transcript');
  assert.ok(ctx.__mail.some(m => /Client reply/.test(m.subject) && /OUT-0001/.test(m.body)));
  const reply = sheets.P_Updates.grid.find(x => x[10] === 'UPD-0007');
  assert.ok(/Voice note/.test(reply[5]) && /voice-note/.test(reply[11]));
  const d1 = call(ctx, { action: 'data', token });
  const paint = d1.jobs[0].packages.find(p => p.tradeCode === 'PAINT');
  assert.ok(!paint.openActions.some(a => a.id === 'UPD-0007'));
  assert.ok(paint.timeline.some(e => (e.files || []).some(f => /markup/.test(f))));
  assert.ok(!JSON.stringify(d1).includes('drive.google.com'), 'Drive links not sent to client');
});
test('vague answer flagged for follow-up instead of ready', () => {
  sheets.P_Updates.grid[10][7] = 'Open'; // reopen UPD-0007
  ctx.__claudeReply = () => OK({ email_body: 'Hi, ...', needs_follow_up: true, follow_up: 'Ask whether existing ceilings are included: yes or no?', check_note: 'Answer is vague.' });
  assert.ok(call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'not sure' }).ok);
  const ob = sheets.P_Outbox.grid[5];
  assert.strictEqual(ob[11], 'Needs client follow-up'); assert.ok(/yes or no/.test(ob[14]));
});
test('Claude failure falls back to template draft', () => {
  sheets.P_Updates.grid[10][7] = 'Open';
  ctx.__claudeReply = () => ({ getResponseCode: () => 529, getContentText: () => 'overloaded' });
  assert.ok(call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'Yes, include them.' }).ok);
  const ob = sheets.P_Outbox.grid[6];
  assert.ok(/Builder's response:\nYes, include them\./.test(ob[8]) && /template/.test(ob[10]));
});
test('outbox recipients: invited only, no declined, no do-not-contact, asker-only works', () => {
  const all = ctx.__api.outboxRecipients_({ 'Package ID': 'WQ-DEMO-0001-PAINT', 'Send to': 'All invited (not declined)' }).map(r => r.email).sort();
  assert.strictEqual(JSON.stringify(all), JSON.stringify(['sub1@painters.example', 'sub2@painters.example', 'sub3@painters.example']));
  const one = ctx.__api.outboxRecipients_({ 'Package ID': 'WQ-DEMO-0001-PAINT', 'Send to': 'Asker only', 'Question update ID': 'UPD-0007' }).map(r => r.email);
  assert.strictEqual(JSON.stringify(one), JSON.stringify(['sub3@painters.example']));
});

results.forEach(r => console.log(r[0], r[1]));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);

const demoIdx = process.argv.indexOf('--demo');
if (demoIdx > -1) {
  // fresh book, before the test writes, for the app's demo mode
  const s2 = sampleBook(); const c2 = makeContext(s2); addPortalTabs(s2, c2);
  const tk = signIn(c2, 'estimator@demobuilder.example');
  const demo = call(c2, { action: 'data', token: tk });
  fs.writeFileSync(process.argv[demoIdx + 1], 'window.WQ_DEMO = ' + JSON.stringify(demo, null, 1) + ';\n');
  console.log('demo data written');
}
process.exit(failed ? 1 : 0);
