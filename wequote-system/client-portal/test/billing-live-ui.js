// Billing end to end: portal/app in Chromium against Code + Portal + Ops + Billing.gs in Node (test book, fake Gmail).
// Usage: node test/billing-live-ui.js [screenshot dir]
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
const { call } = require('./mocks');
const { book } = require('./billing-book');
const { ctx, thread } = book(), A = ctx.__api, ID = '1234-test.apps.googleusercontent.com';
A.PORTAL.GOOGLE_CLIENT_ID = ID;
ctx.__fetch = () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ iss: 'https://accounts.google.com', aud: ID, email: 'tam@wequote.com.au', email_verified: 'true', hd: 'wequote.com.au', exp: String(Math.floor(Date.now() / 1000) + 3600), name: 'Tam Le' }) });
const team = call(ctx, { action: 'p.teamLogin', credential: 'x'.repeat(400) }).token;
A.billingSetup();
ctx.__props.set('INVOICE_BANK', 'Test account name|BSB 000-000|Account 000000');
const mail = thread('T1', 'Where is my invoice?', [{ from: '"Sam <b>E</b>" <accounts@demobuilder.example>', to: 'hello@wequote.com.au', text: 'Hi, <img src=x onerror="window.__xss=1"> can you send it again?' }]);
A.syncInbox();

const root = path.join(__dirname, '../../../portal/app'), API = 'http://127.0.0.1:8797/exec';
const srv = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  let b = fs.readFileSync(f);
  if (f.endsWith('config.js')) b = String(b).replace(/API_URL: '[^']*'/, "API_URL: '" + API + "'").replace('LIVE_HOSTS: [', "LIVE_HOSTS: ['127.0.0.1', ");
  s.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(b);
}).listen(8796);

(async () => {
  const out = process.argv[2], results = [], errors = [], ok = (n, v) => results.push([v ? 'PASS' : 'FAIL', n]);
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  page.setDefaultTimeout(8000); page.on('pageerror', e => errors.push(e.message));
  await page.route(API, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(call(ctx, JSON.parse(r.request().postData() || '{}'))) }));
  const base = 'http://127.0.0.1:8796/index.html', text = () => page.innerText('#opsEl'), inv = () => A.readTab_('F_Invoices')[0], wait = s => page.waitForFunction(t => document.querySelector('#opsEl').innerText.includes(t), s);
  try {
    await page.goto(base);
    await page.evaluate(t => { localStorage.setItem('wqp.token', t); localStorage.setItem('wqp.role', 'team'); }, team);
    await page.goto(base + '#/invoicing'); await page.reload(); await page.waitForSelector('.olive.on');
    await page.click('[data-tab=discounts]'); await page.click('[data-new]'); await page.fill('[name=name]', 'First job'); await page.fill('[name=value]', '20'); await page.click('.bform .btn'); await wait('20% off');
    ok('discount saved to the Sheet', A.readTab_('F_Discounts')[0]['Name'] === 'First job');
    await page.click('[data-tab=invoices]'); await page.click('[data-step=todo]'); await page.click('[data-inv]'); await page.waitForSelector('.paper');
    ok('draft saved to the Sheet', inv()['Portal status'] === 'Draft');
    await page.selectOption('[data-disc]', 'OWN'); await page.fill('#ownF input', '999'); await page.click('#ownF button'); await wait('more than the');
    await page.fill('#ownF input', '$45'); await page.click('#ownF button'); await wait('$250.00');
    ok('typed amount saved to the Sheet', inv()['Amount ex-GST'] === 250 && inv()['Discount ID'] === 'OWN');
    if (out) await page.screenshot({ path: path.join(out, 'billing-own.png') });
    await page.selectOption('[data-disc]', 'DSC-0001'); await wait('$236.00');
    ok('discount worked out by the Sheet', inv()['Amount ex-GST'] === 236);
    await page.click('[data-send]'); await page.waitForFunction(() => document.body.innerText.includes('Test copy sent'));
    ok('test mode emails Tam only', ctx.__mail.filter(m => /INV-0001/.test(m.subject)).every(m => m.to === 'tam@wequote.com.au') && inv()['Portal status'] === 'Draft');
    ctx.__props.set('BILLING_LIVE', 'Y');
    await page.reload(); await page.waitForSelector('.olive.on'); await page.click('[data-step=draft]'); await page.click('button.btn[data-open]'); await page.click('[data-send]'); await wait('Waiting for payment');
    ok('sent to the customer', ctx.__mail.some(m => m.to === 'accounts@demobuilder.example' && /INV-0001/.test(m.subject)));
    if (out) await page.screenshot({ path: path.join(out, 'billing-sent.png') });
    await page.click('[data-paid]'); await page.waitForSelector('.bside h3:text-is("Paid")');
    ok('marked paid in the Sheet', inv()['Status'] === 'Paid');
    await page.goto(base + '#/support'); await wait('Where is my invoice?');
    await page.click('[data-open]'); await wait('can you send it again?');
    ok('customer HTML shown as plain text', !(await page.evaluate(() => window.__xss)) && (await text()).includes('<img src=x'));
    await page.fill('.mrep textarea', 'Sent again just now.'); await page.click('.mrep .btn'); await wait('Sent again just now.');
    ok('reply goes out once, from the address they used', mail.replies.length === 1 && mail.replies[0].opts.from === 'hello@wequote.com.au');
    if (out) await page.screenshot({ path: path.join(out, 'billing-mail.png') });
    ok('customer data not kept in the browser', !/Sent again|send it again|accounts@demobuilder/.test(await page.evaluate(() => JSON.stringify(localStorage))));
  } catch (e) { ok(e.message.split('\n')[0] + ' :: ' + (await text().catch(() => '')).slice(0, 400), false); }
  ok('no page errors ' + errors.join(' | '), !errors.length);
  await browser.close(); srv.close();
  results.forEach(r => console.log(r[0], r[1]));
  const f = results.filter(r => r[0] === 'FAIL').length; console.log(`\n${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
