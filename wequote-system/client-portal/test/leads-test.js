// Tests for backend/Leads.gs (website quote + contact forms). Usage: node leads-test.js
'use strict';
const { makeSheet, sampleBook, makeContext, call, assert } = require('./mocks');
const results = [];
function test(name, fn) {
  try { fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name + ' :: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')]); }
}
const HEAD = ['Lead ID', 'Date', 'Form', 'Name', 'Company', 'Role', 'Email', 'Phone', 'Source', 'Campaign ID', 'Consent', 'Consent date', 'Page', 'Tender close date', 'Trades', 'Status', 'Next action', 'Next action date'];
function fresh() { const sheets = sampleBook(); sheets.M_Leads = makeSheet('M_Leads', HEAD, []); const ctx = makeContext(sheets); return { sheets, ctx, rows: () => ctx.__api.readTab_('M_Leads') }; }
const Q = (x) => Object.assign({ action: 'lead', form: 'quote', key: 'k1', name: 'Test Person', company: 'Test Builder', email: 'Test@Demobuilder.example', phone: '+61 400 000 000', trades: 'Painting, Joinery', due: '2027-01-20', price: '$590', details: 'Job type: Office fitout', consent: false, source: 'linkedin', campaign: 'CMP-0006', fileCount: 0 }, x);

test('quote request: row, extra columns and an email Tam can reply to', () => {
  const { ctx, rows } = fresh(), r = call(ctx, Q());
  assert.ok(r.ok && r.id === 'LEAD-0001', JSON.stringify(r));
  const l = rows()[0];
  assert.strictEqual(l['Form'], 'Quote request'); assert.strictEqual(l['Status'], 'New'); assert.strictEqual(l['Consent'], 'N'); assert.strictEqual(l['Consent date'], '');
  assert.strictEqual(l['Phone'], "'+61 400 000 000"); assert.strictEqual(l['Campaign ID'], 'CMP-0006');
  assert.strictEqual(l['Quotes needed by'].getDate(), 20); assert.strictEqual(l['Price shown ex-GST'], '$590'); assert.strictEqual(l['Tender close date'], '');
  const m = ctx.__mail[0];
  assert.strictEqual(m.to, 'tam@wequote.com.au'); assert.strictEqual(m.opts.replyTo, 'test@demobuilder.example');
  assert.ok(m.subject.includes('Test Builder (quotes by 20/01/2027)') && m.body.includes('LEAD-0001'));
});
test('second lead gets the next ID and no duplicate columns', () => {
  const { ctx, rows, sheets } = fresh(); call(ctx, Q()); const r = call(ctx, Q({ key: 'k2', form: 'contact', phone: '', consent: true }));
  assert.strictEqual(r.id, 'LEAD-0002'); assert.strictEqual(rows()[1]['Consent'], 'Y'); assert.ok(rows()[1]['Consent date']);
  assert.strictEqual(sheets.M_Leads.grid[3].filter(h => h === 'Details').length, 1);
});
test('same key sent twice saves and emails once', () => {
  const { ctx, rows } = fresh(), a = call(ctx, Q()), b = call(ctx, Q());
  assert.strictEqual(a.id, b.id); assert.strictEqual(rows().length, 1); assert.strictEqual(ctx.__mail.length, 1);
});
test('bad input, bots and unknown forms are refused and nothing is written', () => {
  const { ctx, rows } = fresh();
  for (const x of [{ name: '' }, { email: 'nope' }, { email: 'a@b.example,c@d.example' }, { phone: '12' }, { form: 'other' }, { form: 'constructor' }, { hp: 'x' }]) assert.strictEqual(call(ctx, Q(x)).ok, false, JSON.stringify(x));
  assert.strictEqual(rows().length, 0); assert.strictEqual(ctx.__mail.length, 0);
});
test('formulas typed by a visitor stay text; line breaks cannot reach the subject', () => {
  const { ctx, rows } = fresh(); call(ctx, Q({ name: '=IMPORTXML("http://x")', company: 'A\r\nBcc: x@y.example', details: '=1+1' }));
  assert.ok(rows()[0]['Name'].startsWith("'=")); assert.strictEqual(rows()[0]['Details'], "'=1+1"); assert.ok(!/[\r\n]/.test(ctx.__mail[0].subject));
});
test('rate limits: 5 an hour per email, 40 an hour overall', () => {
  const { ctx } = fresh();
  for (let i = 0; i < 5; i++) assert.ok(call(ctx, Q({ key: 'a' + i })).ok);
  assert.strictEqual(call(ctx, Q({ key: 'a9' })).code, 'BUSY');
  for (let i = 0; i < 60; i++) call(ctx, Q({ key: 'b' + i, email: 'p' + i + '@demobuilder.example' }));
  assert.ok(ctx.__mail.length <= 40);
});
test('Sheet down: the email still carries the lead and says so', () => {
  const { ctx, sheets } = fresh(); delete sheets.M_Leads; const r = call(ctx, Q());
  assert.ok(r.ok && r.id === ''); assert.ok(ctx.__mail[0].body.includes('NOT SAVED TO THE SHEET'));
});
test('email down: the row is still saved. Both down: the visitor is told', () => {
  const a = fresh(); a.ctx.__mailDown = true; assert.ok(call(a.ctx, Q()).ok); assert.strictEqual(a.rows().length, 1);
  const b = fresh(); b.ctx.__mailDown = true; delete b.sheets.M_Leads; const r = call(b.ctx, Q()); assert.strictEqual(r.ok, false); assert.ok(r.error.includes('quotes@wequote.com.au'));
});
test('files: need the token, only as many as announced, only allowed types', () => {
  const { ctx, rows } = fresh(), r = call(ctx, Q({ fileCount: 1 })), data = Buffer.from('%PDF').toString('base64');
  assert.ok(rows()[0]['Files'].startsWith('https://drive.google.com/'));
  assert.strictEqual(call(ctx, { action: 'leadFile', uploadToken: 'nope', name: 'a.pdf', data }).ok, false);
  assert.strictEqual(call(ctx, { action: 'leadFile', uploadToken: r.uploadToken, name: 'a.exe', data }).ok, false);
  assert.ok(call(ctx, { action: 'leadFile', uploadToken: r.uploadToken, name: 'A100 plan.pdf', data }).ok);
  assert.strictEqual(call(ctx, { action: 'leadFile', uploadToken: r.uploadToken, name: 'b.pdf', data }).ok, false);
  assert.strictEqual(ctx.DriveApp.files.length, 1); assert.strictEqual(ctx.DriveApp.files[0].type, 'application/pdf');
});
results.forEach(r => console.log(r.join('  ')));
process.exit(results.some(r => r[0] === 'FAIL') ? 1 : 0);
