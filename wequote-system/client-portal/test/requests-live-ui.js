// Requests end to end: portal/app in Chromium against the real backend files in Node (test Sheet, fake Gmail).
// Usage: node test/requests-live-ui.js [screenshot dir]
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
const { call } = require('./mocks');
const { book, DAY } = require('./billing-book');
const { ctx, thread } = book(), A = ctx.__api, ID = '1234-test.apps.googleusercontent.com';
A.PORTAL.GOOGLE_CLIENT_ID = ID;
ctx.__fetch = () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ iss: 'https://accounts.google.com', aud: ID, email: 'tam@wequote.com.au', email_verified: 'true', hd: 'wequote.com.au', exp: String(Math.floor(Date.now() / 1000) + 3600), name: 'Tam Le' }) });
const team = call(ctx, { action: 'p.teamLogin', credential: 'x'.repeat(400) }).token;
const mail = thread('T1', 'Tender for a clinic in Kew', [{ from: '"Sam <b>E</b>" <accounts@demobuilder.example>', to: 'quotes@wequote.com.au', cc: 'boss@demobuilder.example', text: 'Hi, <img src=x onerror="window.__xss=1"> can you price painting for us?' }]);

const root = path.join(__dirname, '../../../portal/app'), API = 'http://127.0.0.1:8795/exec';
const srv = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  let b = fs.readFileSync(f);
  if (f.endsWith('config.js')) b = String(b).replace(/API_URL: '[^']*'/, "API_URL: '" + API + "'").replace('LIVE_HOSTS: [', "LIVE_HOSTS: ['127.0.0.1', ");
  s.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); s.end(b);
}).listen(8794);

(async () => {
  const out = process.argv[2], results = [], errors = [], ok = (n, v) => results.push([v ? 'PASS' : 'FAIL', n]);
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  page.setDefaultTimeout(8000); page.on('pageerror', e => errors.push(e.message));
  let hold = 0;
  await page.route(API, async r => { if (hold) await new Promise(f => setTimeout(f, hold)); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(call(ctx, JSON.parse(r.request().postData() || '{}'))) }); });
  const base = 'http://127.0.0.1:8794/index.html', text = () => page.innerText('#opsEl'), wait = s => page.waitForFunction(t => document.body.innerText.includes(t), s);
  const rows = () => A.readTab_('G_Inbox'), task = id => A.readTab_('P_Actions').find(a => a['Action ID'] === id);
  const open = async s => { await page.goto(base + '#/support'); await page.reload(); await page.waitForSelector('.olive.on'); await page.click(`.mlist button:has-text("${s}")`); await page.waitForSelector('[data-send]:not([disabled])'); };
  try {
    await page.goto(base);
    await page.evaluate(t => { localStorage.setItem('wqp.token', t); localStorage.setItem('wqp.role', 'team'); }, team);
    await page.goto(base + '#/support'); await page.reload(); await page.waitForSelector('.olive.on');
    hold = 1200; await page.reload(); await page.waitForSelector('.olive');
    ok('no sample customers while the live Sheet loads', !/Sam Estimator|Jordan Lee|Casey Ng/.test(await text()) && (await text()).includes('Loading') && !(await page.innerText('.onav.on')).match(/\d/));
    hold = 0; await page.waitForSelector('.olive.on');
    ok('before setup it says what to do', (await text()).includes('one-time setup'));
    A.requestsSetup();
    await open('Tender for a clinic');
    ok('email HTML is shown as plain text', !(await page.evaluate(() => window.__xss)) && (await text()).includes('<img src=x'));
    ok('reply, copy-to and signature are ready', (await page.inputValue('[name=text]')).startsWith('Hi Sam') && await page.inputValue('[name=cc]') === 'boss@demobuilder.example' && await page.inputValue('[name=to]') === 'accounts@demobuilder.example' && (await text()).includes('ABN 11 751 126 196'));
    await page.click('[data-send]'); await wait('Test copy sent to you');
    ok('test mode never reaches the customer', !mail.replies.length && ctx.__mail.some(m => m.to === 'tam@wequote.com.au' && /^\[TEST\] Re: Tender/.test(m.subject)));
    ctx.__props.set('REQUESTS_LIVE', 'Y');
    await open('Tender for a clinic');
    await page.selectOption('[data-set=type]', 'New job'); await wait('Saved');
    await page.click('[data-jobnew]'); await page.fill('#jobF [name=name]', 'Clinic, Kew'); await page.click('#jobF .btn'); await wait('created');
    ok('job added to the Sheet and linked', A.readTab_('C_Jobs').some(j => j['Project name'] === 'Clinic, Kew' && j['Job no.'] === rows()[0]['Job no.']));
    await page.fill('[name=text]', 'Hi Sam,\n\nYes. [confirm date]'); await page.click('[data-send]'); await wait('Fill in [confirm date]');
    await page.fill('[name=text]', 'Hi Sam,\n\nYes, happy to.'); await page.setInputFiles('[data-files]', { name: 'scope.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); await wait('scope.pdf');
    ok('attaching a file keeps what was typed', (await page.inputValue('[name=text]')).includes('happy to'));
    if (out) await page.screenshot({ path: path.join(out, 'requests-reply.png'), fullPage: true });
    await page.click('[data-send]'); await wait('Reply sent');
    ok('sent once, in the same conversation, signed, with the file', mail.replies.length === 1 && mail.replies[0].opts.from === 'quotes@wequote.com.au' && mail.replies[0].opts.htmlBody.includes('Tam Le') && mail.replies[0].opts.attachments.length === 1);
    ok('task ticked off in the Sheet', task(rows()[0]['Action ID'])['Status'] === 'Done' && rows()[0]['Draft reply'] === '');
    mail.add({ from: 'accounts@demobuilder.example', to: 'quotes@wequote.com.au', text: 'Great, due Friday', at: new Date(Date.now() + DAY / 24) }); A.syncInbox();
    await page.goto(base + '#/actions'); await page.reload(); await page.waitForSelector('.olive.on'); await wait('Tender for a clinic');
    await page.click('.arow'); await page.click('.adet-go a'); await wait('Great, due Friday');
    ok('their answer reopens the task, and the task opens the request', task(rows()[0]['Action ID'])['Status'] === 'To do' && /#\/support\/SUP-0001$/.test(page.url()));
    await page.click('[data-back]'); await page.click('[data-log]'); await page.fill('[name=who]', 'Lee'); await page.fill('[name=phone]', '0491 570 156'); await page.fill('[name=text]', 'Wants to know our fee for two trades?'); await page.click('#callF .btn'); await page.waitForSelector('#repF');
    ok('logged call becomes a request with a task', rows()[1]['Channel'] === 'Phone' && task(rows()[1]['Action ID'])['Status'] === 'To do');
    await page.waitForSelector('[data-send]:not([disabled])'); await page.fill('[name=to]', 'lee@harbour.example'); await page.fill('[name=text]', 'Hi Lee,\n\nThanks for your call.'); await page.check('[name=done]'); await page.click('[data-send]'); await wait('Reply sent');
    ok('call answered by email and closed', ctx.__mail.some(m => m.to === 'lee@harbour.example' && !/TEST/.test(m.subject)) && rows()[1]['Status'] === 'Resolved');
    ok('customer data is not kept in the browser', !/happy to|harbour|clinic in Kew|accounts@demobuilder/.test(await page.evaluate(() => JSON.stringify(localStorage))));
  } catch (e) { ok(e.message.split('\n')[0] + ' :: ' + (await text().catch(() => '')).slice(0, 600), false); }
  ok('no page errors ' + errors.join(' | '), !errors.length);
  await browser.close(); srv.close();
  results.forEach(r => console.log(r[0], r[1]));
  const f = results.filter(r => r[0] === 'FAIL').length; console.log(`\n${results.length - f}/${results.length} passed`); process.exit(f ? 1 : 0);
})();
