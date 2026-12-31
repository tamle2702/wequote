// M8 end-to-end check: the team portal's business tabs read the (mock) Operations Sheet through p.ops.
// Runs Code.gs + Portal.gs + Ops.gs in Node as the backend and drives portal/app in Chromium (Playwright).
// Usage: node test/ops-live-ui.js [screenshot dir]
'use strict';
const path = require('path');
const http = require('http');
const fs = require('fs');
const { chromium } = require('playwright');
const { makeSheet, d, sampleBook, addPortalTabs, makeContext, call, assert } = require('./mocks');

const CLIENT_ID = '1234-test.apps.googleusercontent.com';
const sheets = sampleBook();
sheets.Contacts = makeSheet('Contacts', ['Contact ID', 'Type', 'Org ID', 'Company', 'Person', 'Position', 'Email (as published)', 'Phone (as published)', 'Notes'], [
  { 'Contact ID': 'CON-9001', 'Type': 'Builder', 'Org ID': 'CUS-9001', 'Company': 'Demo Builder Pty Ltd', 'Person': 'Sam Estimator', 'Position': 'Senior estimator', 'Email (as published)': 'estimator@demobuilder.example', 'Phone (as published)': '03 5550 1100' }
]);
sheets.F_Invoices = makeSheet('F_Invoices', ['Invoice no.', 'Invoice date', 'Builder ID', 'Builder name', 'Packages on invoice', 'Amount ex-GST', 'GST', 'Total', 'Terms (days)', 'Due date', 'Amount paid', 'Paid date', 'Status', 'Days overdue', 'Payment link', 'Notes'], [
  { 'Invoice no.': 'INV-0001', 'Invoice date': d('07/12/2026'), 'Builder ID': 'CUS-9001', 'Packages on invoice': 'WQ-DEMO-0002-TILE', 'Amount ex-GST': 295, 'Total': 295, 'Due date': d('21/12/2026'), 'Amount paid': 295, 'Paid date': d('09/12/2026'), 'Status': 'Paid' }
]);
sheets.F_Expenses = makeSheet('F_Expenses', ['Date', 'Category', 'Supplier', 'Description', 'Amount ex-GST', 'GST paid', 'Total', 'Recurring', 'Receipt link', 'Notes', 'Month'], [
  { 'Date': d('05/12/2026'), 'Category': 'Website & domain', 'Supplier': 'Domain registrar (test)', 'Amount ex-GST': 29.95 }
]);
sheets.M_Leads = makeSheet('M_Leads', ['Lead ID', 'Date', 'Form', 'Name', 'Company', 'Role', 'Status', 'Next action', 'Next action date', 'Source'], [
  { 'Lead ID': 'LEAD-0001', 'Form': 'Quote request', 'Name': 'Robin', 'Company': 'Lead Co (test)', 'Status': 'New', 'Next action': 'Reply today', 'Source': 'Website' }
]);
sheets.E_Levelling = makeSheet('E_Levelling', ['Line ID', 'Package ID', 'Sub ID', 'Subcontractor', 'Quoted ex-GST', 'Exclusions / qualifications', 'Gap adjustment ex-GST', 'Scope complete?', 'Recommend (Y)'], []);
const ctx = makeContext(sheets);
addPortalTabs(sheets, ctx);
ctx.__api.portalSetup();
ctx.__api.PORTAL.GOOGLE_CLIENT_ID = CLIENT_ID;
ctx.__fetch = url => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ iss: 'https://accounts.google.com', aud: CLIENT_ID, email: 'tam@wequote.com.au', email_verified: 'true', hd: 'wequote.com.au', exp: String(Math.floor(Date.now() / 1000) + 3600), name: 'Tam Le' }) });
const team = call(ctx, { action: 'p.teamLogin', credential: 'x'.repeat(400) }).token;
const add = call(ctx, { action: 'p.action', token: team, jobNo: 'WQ-DEMO-0001', op: 'add', item: { text: 'Chase two painters (test)', due: '2026-12-01' } });
assert.ok(add.ok, JSON.stringify(add));

const root = path.join(__dirname, '../../../portal/app');
const API = 'http://127.0.0.1:8799/exec';
const srv = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(f);
  if (f.endsWith('config.js')) body = Buffer.from(String(body).replace(/API_URL: '[^']*'/, "API_URL: '" + API + "'").replace("LIVE_HOSTS: [", "LIVE_HOSTS: ['localhost', '127.0.0.1', "));
  res.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' });
  res.end(body);
}).listen(8798);

(async () => {
  const out = process.argv[2];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(API, async r => {
    const b = JSON.parse(r.request().postData() || '{}'); 
    await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(call(ctx, b)) });
  });
  await page.goto('http://127.0.0.1:8798/index.html');
  await page.evaluate(t => { localStorage.setItem('wqp.token', t); localStorage.setItem('wqp.role', 'team'); }, team);
  const results = [];
  const check = async (tab, expect) => {
    await page.goto('http://127.0.0.1:8798/index.html#/' + tab);
    await page.reload();
    await page.waitForSelector('.olive.on', { timeout: 8000 });
    const text = await page.innerText('#opsEl');
    const miss = expect.filter(x => !text.includes(x));
    results.push([miss.length ? 'FAIL' : 'PASS', tab + (miss.length ? ' missing: ' + miss.join(' | ') : '')]);
    if (out) await page.screenshot({ path: path.join(out, 'm8-' + tab + '.png'), fullPage: false });
  };
  await check('summary', ['Live', 'Office fit-out']);
  const side = await page.innerText('.onav[href="#/support"]').catch(() => '');
  results.push([/\d/.test(side) ? 'FAIL' : 'PASS', 'sidebar counts redrawn from live data (no sample support badge)']);
  await check('quotes', ['Painting', '$18,450', 'Floor coverings']);
  await check('invoicing', ['Paid this month', 'one-time setup']); // no billingSetup() in this book: read only
  await page.click('[data-step=paid]');
  results.push([(await page.innerText('#opsEl')).includes('INV-0001') ? 'PASS' : 'FAIL', 'paid invoice listed under Paid this month']);
  await check('expenses', ['Domain registrar (test)']);
  await check('sales', ['Lead Co (test)']);
  await check('actions', ['Chase two painters (test)']);
  // stage change on a live action is written back to P_Actions
  await page.click('[data-stage$="|In progress"]');
  await page.waitForTimeout(800);
  const st = ctx.__api.readTab_('P_Actions').find(a => a['Action'] === 'Chase two painters (test)')['Status'];
  results.push([st === 'In progress' ? 'PASS' : 'FAIL', 'action stage saved back to the Sheet (' + st + ')']);
  await check('contacts', ['Demo Builder Pty Ltd']);
  // contacts: edit a person in the side form, move them, and it lands in the Sheet
  await page.click('[data-cedit="CON-9001"]');
  await page.fill('.cdf [name=co]', 'Other Builder Pty Ltd');
  await page.fill('.cdf [name=email]', 'sam@otherbuilder.example');
  await page.click('.cdf button.btn');
  await page.waitForSelector('#ctdlg', { state: 'detached', timeout: 5000 });
  const moved = ctx.__api.readTab_('Contacts').find(r => r['Contact ID'] === 'CON-9001');
  results.push([moved['Org ID'] === 'CUS-9002' && moved['Email (as published)'] === 'sam@otherbuilder.example' ? 'PASS' : 'FAIL', 'moving a person saves to the Sheet']);
  results.push([/moved from Demo Builder Pty Ltd to Other Builder Pty Ltd/.test(moved['Notes'] || '') || !('Notes' in moved) ? 'PASS' : 'FAIL', 'move noted in the Sheet']);
  // company page: ABN, a certificate, the request for a new one (test copy to Tam)
  const subOf = id => ctx.__api.readTab_('B_Subcontractors').find(r => r['Sub ID'] === id);
  await page.goto('http://127.0.0.1:8798/index.html#/contacts'); await page.reload(); await page.waitForSelector('.cgn:has-text("Alpha Painting")');
  await page.click('.cgn:has-text("Alpha Painting")'); await page.click('.cth-a [data-cedit]'); await page.fill('.cdf [name=abn]', '51824753556'); await page.click('.cdf button.btn'); await page.waitForSelector('#ctdlg', { state: 'detached' });
  results.push([subOf('SUB-1')['ABN'] === '51 824 753 556' ? 'PASS' : 'FAIL', 'ABN saved to the Sheet']);
  await page.click('[data-cd=add][data-v="Public liability"]'); await page.setInputFiles('#cddlg [name=file]', { name: 'pl.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF live') });
  const soon = new Date(Date.now() + 9 * 86400000); await page.fill('#cddlg [name=expiry]', ctx.__api.isoDay_(soon)); await page.fill('#cddlg [name=cover]', '20'); await page.click('#cddlg .cdf>.btn'); await page.waitForSelector('#cddlg', { state: 'detached' });
  await page.waitForSelector('.cdl .late:has-text("Expires in 9 days")'); results.push([ctx.__api.isoDay_(subOf('SUB-1')['Public liability expiry']) === ctx.__api.isoDay_(soon) ? 'PASS' : 'FAIL', 'certificate filed and expiry saved to the Sheet']);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-cd=get]')]); results.push([fs.readFileSync(await dl.path(), 'utf8') === '%PDF live' ? 'PASS' : 'FAIL', 'certificate downloads again']);
  await page.click('[data-cd=ask]'); await page.waitForSelector('#cddlg textarea'); const m0 = ctx.__mail.length; await page.click('#cddlg .cdf>.btn'); await page.waitForSelector('#cddlg', { state: 'detached' });
  results.push([ctx.__mail.length === m0 + 1 && ctx.__mail[m0].to === 'tam@wequote.com.au' && /^\[TEST\]/.test(ctx.__mail[m0].subject) ? 'PASS' : 'FAIL', 'request for a certificate goes to Tam only, in test mode']);
  // contacts chat: off without a key, then adds a person and undoes it
  results.push([await page.isDisabled('.asb .btn:last-child') && /switched on/.test(await page.innerText('.asn')) ? 'PASS' : 'FAIL', 'chat says when Claude is not switched on']);
  ctx.__props.set('ANTHROPIC_API_KEY', 'k'); const f0 = ctx.__fetch, steps = [{ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'T1', name: 'save_person', input: { name: 'Kim Vo', company_id: 'SUB-1', title: 'Estimator', phone: '0491570159' } }] }, { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Kim is in.' }] }];
  ctx.__fetch = u => /anthropic/.test(u) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify(steps.shift()) } : f0(u);
  await page.reload(); await page.waitForSelector('.cgn:has-text("Alpha Painting")'); await page.fill('#ast', 'Kim Vo is the estimator at Alpha, 0491570159'); await page.click('.asb .btn:last-child');
  await page.waitForSelector('.asd:has-text("Added Kim Vo at Alpha Painting")'); await page.waitForSelector('.cgpn:has-text("Kim Vo")'); const kim = () => ctx.__api.readTab_('Contacts').some(r => r['Person'] === 'Kim Vo');
  const was = kim(); await page.click('[data-asundo]'); await page.waitForSelector('.asu'); await page.waitForSelector('.cgpn:has-text("Kim Vo")', { state: 'detached' }); results.push([was && !kim() ? 'PASS' : 'FAIL', 'chat adds a person to the Sheet and Undo takes them out']);
  ctx.__fetch = f0; ctx.__props.delete('ANTHROPIC_API_KEY');
  sheets.A_Builders.getRange(5, sheets.A_Builders.grid[3].indexOf('Email') + 1).setValue('office@demobuilder.example');
  // trade page: enter a quote, approve the recommendation, send it in test mode
  await page.goto('http://127.0.0.1:8798/index.html#/p/WQ-DEMO-0001/t/WQ-DEMO-0001-PAINT');
  await page.reload(); await page.waitForSelector('.qsec [data-qedit]');
  await page.click('[data-qedit="RFQ-2"]'); await page.fill('#qdlg [name=amt]', '19350'); await page.fill('#qdlg [name=incl]', 'Walls'); await page.selectOption('#qdlg [name=full]', 'Y'); await page.click('#qdlg form .btn');
  await page.waitForSelector('#qdlg', { state: 'detached' });
  const ql = ctx.__api.readTab_('E_Levelling').find(r => r['Package ID'] === 'WQ-DEMO-0001-PAINT') || {};
  results.push([ql['Quoted ex-GST'] === 19350 && ql['Inclusions'] === 'Walls' ? 'PASS' : 'FAIL', 'quote details saved to the Sheet']);
  await page.waitForSelector('.qdec h3:has-text("Bravo Coatings")'); await page.click('[data-qdo=approve]'); await page.waitForSelector('[data-qmsg]');
  const mails = ctx.__mail.length; await page.click('[data-qdo=send]'); await page.waitForTimeout(900);
  const last = ctx.__mail[ctx.__mail.length - 1];
  results.push([ctx.__mail.length === mails + 1 && last.to === 'tam@wequote.com.au' && /^\[TEST\]/.test(last.subject) && /Bravo Coatings/.test(last.body) ? 'PASS' : 'FAIL', 'approved recommendation goes to Tam only, in test mode']);
  // demo rows must be gone in live mode
  await page.goto('http://127.0.0.1:8798/index.html#/invoicing');
  await page.reload();
  await page.waitForSelector('.olive.on');
  results.push([(await page.innerText('#opsEl')).includes('INV-9005') ? 'FAIL' : 'PASS', 'no sample invoices in live mode']);
  const stored = await page.evaluate(() => localStorage.getItem('wqp.ops.live.v1') || '');
  results.push([/Office fit-out|INV-0001|estimator@/.test(stored) ? 'FAIL' : 'PASS', 'Sheet data not kept in localStorage']);
  results.push([errors.length ? 'FAIL' : 'PASS', 'no page errors ' + errors.join(' | ')]);
  await browser.close(); srv.close();
  results.forEach(r => console.log(r[0], r[1]));
  const failed = results.filter(r => r[0] === 'FAIL').length;
  console.log(`\n${results.length - failed}/${results.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); srv.close(); process.exit(1); });
