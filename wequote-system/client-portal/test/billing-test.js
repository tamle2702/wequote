// Tests for backend/Billing.gs: invoices, discounts and the customer inbox. Usage: node test/billing-test.js
'use strict';
const { call, signIn, assert } = require('./mocks');
const { book, DAY } = require('./billing-book');
const results = [];
const test = (name, fn) => { try { fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name + ' :: ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')]); } };

const B = book(), { sheets, ctx } = B, A = ctx.__api, ID = 'test.apps.googleusercontent.com';
A.PORTAL.GOOGLE_CLIENT_ID = ID;
ctx.__fetch = () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ iss: 'https://accounts.google.com', aud: ID, email: 'tam@wequote.com.au', email_verified: 'true', hd: 'wequote.com.au', exp: String(Math.floor(Date.now() / 1000) + 3600), name: 'Tam Le' }) });
const team = call(ctx, { action: 'p.teamLogin', credential: 'x'.repeat(400) }).token;
const go = (action, body) => call(ctx, Object.assign({ action, token: team }, body));
const ok = r => { assert.ok(r.ok, JSON.stringify(r)); return r; };
const inv = id => A.readTab_('F_Invoices').find(i => i['Invoice no.'] === id);
const mails = () => ctx.__mail.filter(m => /invoice/i.test(m.subject));
const TILE = 'WQ-DEMO-0002-TILE';

test('before billingSetup the portal still loads and says billing is not ready', () => {
  const r = ok(go('p.ops', {}));
  assert.strictEqual(r.billing, null);
  assert.ok(/billingSetup/.test(go('p.invoice', { op: 'create', packages: [TILE] }).error));
});
test('billingSetup adds the tabs and columns, and can run twice', () => {
  A.billingSetup(); const n = sheets.F_Invoices.grid[3].length; A.billingSetup();
  assert.strictEqual(sheets.F_Invoices.grid[3].length, n);
  assert.strictEqual(ok(go('p.ops', {})).billing.live, false);
});
test('clients and strangers are refused', () => {
  const client = signIn(ctx, 'estimator@demobuilder.example');
  ['p.invoice', 'p.discount', 'p.ticket'].forEach(a => {
    assert.strictEqual(call(ctx, { action: a, token: client, op: 'create' }).code, 'FORBIDDEN');
    assert.ok(!call(ctx, { action: a, token: 'z'.repeat(64), op: 'create' }).ok);
  });
});
test('discount rules are checked', () => {
  const add = item => go('p.discount', { op: 'add', item });
  assert.ok(!add({ name: '', type: 'Percent', value: 10 }).ok);
  assert.ok(!add({ name: 'Too big', type: 'Percent', value: 101 }).ok);
  assert.ok(!add({ name: 'Backwards', type: 'Percent', value: 10, starts: '2027-02-01', ends: '2027-01-01' }).ok);
  assert.ok(!add({ name: 'Nobody', type: 'Percent', value: 10, client: 'CUS-0000' }).ok);
  assert.strictEqual(ok(add({ name: '=First job', type: 'Percent', value: 20, max: 1 })).id, 'DSC-0001');
  assert.ok(A.readTab_('F_Discounts')[0]['Name'].startsWith("'="), 'name is not a formula');
  ok(add({ name: 'Other client only', type: 'Dollars', value: 50, client: 'CUS-9002' }));
  ok(add({ name: 'Three trades', type: 'Percent', value: 10, minTrades: 3 }));
  ok(add({ name: 'Ended', type: 'Percent', value: 10, ends: '2020-01-01' }));
});
test('only delivered, un-invoiced packages can be invoiced', () => {
  assert.ok(/delivered/i.test(go('p.invoice', { op: 'create', packages: ['WQ-DEMO-0001-PAINT'] }).error));
  assert.ok(!go('p.invoice', { op: 'create', packages: ['NOPE'] }).ok);
  assert.ok(!go('p.invoice', { op: 'create', packages: [] }).ok);
  assert.strictEqual(ok(go('p.invoice', { op: 'create', packages: [TILE] })).id, 'INV-0001');
  assert.strictEqual(B.pkgGet(TILE, 'Invoice no.'), 'INV-0001');
  assert.ok(/already/.test(go('p.invoice', { op: 'create', packages: [TILE] }).error));
  const i = ok(go('p.ops', {})).data.invoices[0];
  assert.deepStrictEqual([i.status, i.amt, i.issued, i.lines.length, i.to], ['Draft', 295, '', 1, 'accounts@demobuilder.example']);
});
test('a discount comes off a draft, once, and only where it is allowed', () => {
  const set = discount => go('p.invoice', { op: 'discount', id: 'INV-0001', discount });
  assert.ok(/another client/.test(set('DSC-0002').error));
  assert.ok(/3 trades/.test(set('DSC-0003').error));
  assert.ok(/ended/.test(set('DSC-0004').error));
  ok(set('DSC-0001'));
  assert.strictEqual(inv('INV-0001')['Amount ex-GST'], 236);
  assert.ok(Object.values(sheets.F_Invoices.formulas)[0].includes('SUMIFS(C_Packages!'));
  ok(set('DSC-0001')); // choosing it again is not a second use
  const d1 = ok(go('p.ops', {})).data.discounts.find(d => d.id === 'DSC-0001');
  assert.deepStrictEqual([d1.used, d1.given], [1, 59]);
  ok(set('')); assert.strictEqual(inv('INV-0001')['Amount ex-GST'], 295);
  const own = amount => go('p.invoice', { op: 'discount', id: 'INV-0001', discount: 'OWN', amount });
  [0, -5, 'abc', undefined, 295.01].forEach(v => assert.ok(!own(v).ok, String(v)));
  assert.strictEqual(inv('INV-0001')['Amount ex-GST'], 295);
  ok(own(42.5)); assert.strictEqual(inv('INV-0001')['Amount ex-GST'], 252.5);
  assert.strictEqual(ok(go('p.ops', {})).data.invoices[0].discAmt, 42.5);
  ok(set('DSC-0001'));
});
test('no bank details, no invoice; test mode only emails Tam and keeps the draft', () => {
  assert.ok(/bank details/.test(go('p.invoice', { op: 'send', id: 'INV-0001' }).error));
  ctx.__props.set('INVOICE_BANK', 'Test account name|BSB 000-000|Account 000000');
  assert.ok(!go('p.invoice', { op: 'send', id: 'INV-0001', to: 'a@b.example, c@d.example' }).ok, 'one address only');
  assert.strictEqual(ok(go('p.invoice', { op: 'send', id: 'INV-0001' })).test, true);
  const m = mails().pop();
  assert.strictEqual(m.to, 'tam@wequote.com.au'); assert.ok(m.subject.startsWith('[TEST]'));
  assert.strictEqual(inv('INV-0001')['Portal status'], 'Draft'); assert.strictEqual(inv('INV-0001')['Invoice date'], '');
});
test('live: the PDF goes to the customer once', () => {
  ctx.__props.set('BILLING_LIVE', 'Y');
  assert.ok(!ok(go('p.invoice', { op: 'send', id: 'INV-0001' })).test);
  const m = mails().pop(), pdf = m.opts.attachments[0];
  assert.strictEqual(m.to, 'accounts@demobuilder.example'); assert.strictEqual(m.opts.from, 'accounts@wequote.com.au');
  assert.ok(m.body.includes('$236.00') && m.body.startsWith('Hi Sam,'));
  assert.ok(pdf.name === 'INV-0001.pdf' && pdf.type === 'application/pdf');
  ['$295.00', '-$59.00', '$236.00', 'BSB 000-000', 'No GST has been charged', '11 751 126 196'].forEach(t => assert.ok(pdf.bytes.includes(t), t));
  assert.ok(!/Tax invoice/.test(pdf.bytes));
  const n = mails().length;
  assert.ok(/already been sent/.test(go('p.invoice', { op: 'send', id: 'INV-0001' }).error)); assert.strictEqual(mails().length, n);
  assert.ok(!go('p.invoice', { op: 'discount', id: 'INV-0001', discount: '' }).ok);
  assert.ok(!go('p.invoice', { op: 'void', id: 'INV-0001' }).ok);
});
test('reminders only when due, in order, then paid stops them', () => {
  const remind = () => go('p.invoice', { op: 'remind', id: 'INV-0001' });
  assert.ok(/isn.t due/.test(remind().error));
  const ix = sheets.F_Invoices.grid[3].indexOf('Invoice date'), t = new Date();
  sheets.F_Invoices.grid[4][ix] = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 16); ctx.__recalc(); // 2 days overdue
  ok(remind()); assert.ok(mails().pop().subject.startsWith('Coming due'));
  ok(remind()); assert.ok(mails().pop().subject.startsWith('Friendly reminder'));
  assert.ok(/isn.t due/.test(remind().error));
  ok(go('p.invoice', { op: 'paid', id: 'INV-0001' }));
  assert.strictEqual(ok(go('p.ops', {})).data.invoices[0].status, 'Paid');
  assert.ok(!remind().ok);
});
test('cancelling a draft frees the work and the number is not reused', () => {
  B.pkg('WQ-DEMO-0001-FLOOR', 'Status', 'Delivered');
  const id = ok(go('p.invoice', { op: 'create', packages: ['WQ-DEMO-0001-FLOOR'] })).id;
  assert.strictEqual(id, 'INV-0002');
  assert.ok(/used up/.test(go('p.invoice', { op: 'discount', id, discount: 'DSC-0001' }).error), 'limit of one use');
  ok(go('p.invoice', { op: 'void', id }));
  const D = ok(go('p.ops', {})).data;
  assert.ok(!D.invoices.some(i => i.id === id) && D.toInvoice.some(t => t.pkg === 'WQ-DEMO-0001-FLOOR'));
  assert.strictEqual(ok(go('p.invoice', { op: 'create', packages: ['WQ-DEMO-0001-FLOOR'] })).id, 'INV-0003');
});
test('customer emails become tickets; subbies, robots and private mail do not', () => {
  B.thread('T1', 'Question about INV-0001', [{ from: '"Sam E" <accounts@demobuilder.example>', to: 'accounts@wequote.com.au', text: '=HYPERLINK("x") please resend\n\nOn Mon, WeQuote wrote:\n> old text' }]);
  B.thread('T2', 'New tender', [{ from: 'new@somebody.example', to: 'Hello <hello@wequote.com.au>', text: 'Can you price this?' }]);
  B.thread('T3', 'Quote WQ-DEMO-0001-PAINT', [{ from: 'x@unknown.example', to: 'quotes@wequote.com.au', text: 'price attached' }]);
  B.thread('T4', 'Re: work', [{ from: 'sub1@painters.example', to: 'quotes@wequote.com.au', text: 'hi' }]);
  B.thread('T5', 'Your receipt', [{ from: 'no-reply@shop.example', to: 'hello@wequote.com.au', text: 'x' }]);
  B.thread('T6', 'Dinner', [{ from: 'friend@home.example', to: 'tam@wequote.com.au', text: 'private' }]);
  B.thread('T7', 'Quick one', [{ from: 'accounts@demobuilder.example', to: 'tam@wequote.com.au', text: 'direct to Tam' }]);
  A.syncInbox(); A.syncInbox();
  const t = ok(go('p.ops', {})).data.tickets;
  assert.deepStrictEqual(t.map(x => x.subj).sort(), ['New tender', 'Question about INV-0001', 'Quick one']);
  const q = t.find(x => x.inv);
  assert.strictEqual(q.inv, 'INV-0001'); assert.strictEqual(q.client, 'CUS-9001'); assert.ok(q.preview.startsWith("'=") && !q.preview.includes('old text'));
});
test('open, reply from the address they wrote to, and a new email reopens it', () => {
  const id = ok(go('p.ops', {})).data.tickets.find(x => x.inv).id, th = ctx.__threads[0];
  assert.strictEqual(ok(go('p.ticket', { op: 'open', id })).msgs.length, 1);
  assert.ok(!go('p.ticket', { op: 'reply', id, text: '  ' }).ok);
  ok(go('p.ticket', { op: 'reply', id, text: 'On its way.' }));
  assert.strictEqual(th.replies.length, 1); assert.strictEqual(th.replies[0].opts.from, 'accounts@wequote.com.au');
  const get = () => ok(go('p.ops', {})).data.tickets.find(x => x.id === id);
  assert.strictEqual(get().status, 'Waiting on client');
  ok(go('p.ticket', { op: 'set', id, status: 'Resolved', owner: 'Nobody' }));
  assert.deepStrictEqual([get().status, get().owner], ['Resolved', 'Tam']);
  A.syncInbox(); assert.strictEqual(get().status, 'Resolved');
  th.add({ from: 'accounts@demobuilder.example', to: 'accounts@wequote.com.au', text: 'One more thing', at: new Date(Date.now() + DAY / 24) });
  A.syncInbox(); assert.strictEqual(get().status, 'Open');
  assert.ok(!go('p.ticket', { op: 'open', id: '' }).ok);
});

results.forEach(r => console.log(r[0], r[1]));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
