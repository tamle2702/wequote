/**
 * WeQuote Portal: invoicing workflow, discounts and the customer inbox (team only).
 * Same Apps Script project as Code.gs, Portal.gs and Ops.gs, and uses their helpers.
 *
 * Workflow: package Delivered -> "To invoice" -> draft (check, discount) -> sent as a PDF -> reminders -> paid.
 * Nothing leaves without a press in the portal: no invoice, reminder or reply is ever sent by a timer.
 *
 * Set up once: run billingSetup(), then add Script properties (Project Settings):
 *   INVOICE_BANK   bank details printed on invoices, one line each, separated by |   (invoices can't be sent without it)
 *   BILLING_LIVE   Y = invoices and reminders go to the customer. Anything else = they come to NOTIFY_EMAIL marked [TEST].
 *
 * F_Invoices keeps its own formulas (amount, GST, total, due date, paid / overdue). This file only fills input cells,
 * and on a discounted invoice replaces that row's amount formula with the same sum less the discount.
 */

const BILLING = {
  FROM: 'accounts@wequote.com.au',       // must be a verified Gmail "Send mail as" address, else tam@ is used
  BUSINESS: 'WeQuote',
  ABN: '11 751 126 196',
  INVOICE_COLS: ['Portal status', 'Discount ID', 'Discount ex-GST', 'Sent to', 'Sent at', 'Reminders sent', 'Last reminder'],
  // days after the due date. Same list as STEPS in portal/app/billing.js
  STEPS: [
    { d: -3, name: 'Coming due' }, { d: 1, name: 'Friendly reminder' }, { d: 7, name: 'Second reminder' }, { d: 14, name: 'Final notice' }
  ]
};

const INBOX = {
  ADDRESSES: ['hello@wequote.com.au', 'accounts@wequote.com.au', 'quotes@wequote.com.au'],
  LOOKBACK_DAYS: 30,
  MAX_THREADS: 100,
  SKIP: /(^|[._+-])(no-?reply|do-?not-?reply|mailer-daemon|postmaster|notifications?|newsletter)([._+-]|@)/i,
  STATUSES: ['Open', 'Waiting on us', 'Waiting on client', 'Resolved'],
  OWNERS: ['Tam', 'Claude', 'Helper']
};

const OWN_AMOUNT = 'OWN'; // Discount ID for a dollar amount typed on one invoice, not a saved discount
const BTABS = { DISCOUNTS: 'F_Discounts', INBOX: 'G_Inbox' };
const BTAB_SPECS = {
  F_Discounts: {
    title: 'F. Discounts',
    note: 'One row per discount, managed in the portal (Invoicing > Discounts). Set Active to N to stop one. Uses are counted from F_Invoices.',
    headers: ['Discount ID', 'Name', 'Type', 'Value', 'Builder ID', 'Min trades', 'Starts', 'Ends', 'Max uses', 'Active (Y/N)', 'Created', 'Created by']
  },
  G_Inbox: {
    title: 'G. Customer inbox (from Gmail)',
    note: 'One row per email conversation with a customer, refreshed every 10 minutes by syncInbox(). Status and Owner are set in the portal. The emails themselves stay in Gmail.',
    headers: ['Ticket ID', 'Thread ID', 'Name', 'Email', 'Builder ID', 'Sent to', 'Subject', 'Preview', 'Opened', 'Last message', 'Last from', 'Status', 'Owner', 'Priority', 'Invoice no.', 'Gmail link']
  }
};

/** Run once, and again after an update to this file. Safe to repeat: existing rows and formulas are kept. */
function billingSetup() {
  const ss = ss_();
  Object.keys(BTAB_SPECS).forEach(function (name) {
    const spec = BTAB_SPECS[name];
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1).setValue(spec.title).setFontWeight('bold').setFontSize(14);
    sh.getRange(2, 1).setValue(spec.note).setFontColor('#555555');
    sh.getRange(CONFIG.HEADER_ROW, 1, 1, spec.headers.length).setValues([spec.headers])
      .setFontWeight('bold').setBackground('#1A1A1A').setFontColor('#FFFFFF').setWrap(true);
    sh.setFrozenRows(CONFIG.HEADER_ROW);
  });
  const inv = ss.getSheetByName('F_Invoices');
  if (!inv) throw new Error('Missing tab F_Invoices');
  const have = headerIndex_(inv).idx;
  BILLING.INVOICE_COLS.filter(function (c) { return !have[c]; }).forEach(function (c) {
    inv.getRange(CONFIG.HEADER_ROW, inv.getLastColumn() + 1).setValue(c).setFontWeight('bold');
  });
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'syncInbox') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncInbox').timeBased().everyMinutes(10).create();
  syncInbox();
}

function billingReady_() {
  const inv = ss_().getSheetByName('F_Invoices');
  if (!inv || !ss_().getSheetByName(BTABS.DISCOUNTS) || !ss_().getSheetByName(BTABS.INBOX)) return false;
  const have = headerIndex_(inv).idx;
  return BILLING.INVOICE_COLS.every(function (c) { return have[c]; });
}
function billingLive_() { return PropertiesService.getScriptProperties().getProperty('BILLING_LIVE') === 'Y'; }
function bankLines_() {
  return String(PropertiesService.getScriptProperties().getProperty('INVOICE_BANK') || '').split('|').map(str_).filter(String);
}
function cents_(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function dollars_(n) { return '$' + cents_(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function html_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function longDate_(v) {
  const p = fmtDate_(v).split('-');
  return p.length < 3 ? '' : Number(p[2]) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(p[1]) - 1] + ' ' + p[0];
}

/** One change at a time, so a double press can't create or send the same invoice twice. */
function locked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw clientError_('The Sheet is busy. Please try again in a moment.', 'BUSY');
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ------------------------------------------------------------------ Discounts */

function discountRows_() {
  const used = {}, given = {};
  readTab_('F_Invoices').forEach(function (i) {
    const id = str_(i['Discount ID']);
    if (id && str_(i['Portal status']) !== 'Void') { used[id] = (used[id] || 0) + 1; given[id] = (given[id] || 0) + num_(i['Discount ex-GST']); }
  });
  return readTab_(BTABS.DISCOUNTS).filter(function (r) { return str_(r['Discount ID']); }).map(function (r) {
    const id = str_(r['Discount ID']);
    return { id: id, name: str_(r['Name']), type: str_(r['Type']) === 'Dollars' ? 'Dollars' : 'Percent', value: num_(r['Value']), client: str_(r['Builder ID']),
      minTrades: num_(r['Min trades']) || 1, starts: fmtDate_(r['Starts']), ends: fmtDate_(r['Ends']), max: num_(r['Max uses']),
      active: yes_(r['Active (Y/N)']), used: used[id] || 0, given: cents_(given[id] || 0), _row: r._row };
  });
}

/** Why a discount can't be used on this invoice, or '' if it can. */
function discountBlock_(d, builderId, trades) {
  const today = isoDay_(new Date());
  if (!d) return 'That discount no longer exists.';
  if (!d.active) return 'That discount is switched off.';
  if (d.starts && d.starts > today) return 'That discount hasn\u2019t started yet.';
  if (d.ends && d.ends < today) return 'That discount has ended.';
  if (d.client && d.client !== builderId) return 'That discount is for another client.';
  if (trades < d.minTrades) return 'That discount needs at least ' + d.minTrades + ' trades on the invoice.';
  if (d.max && d.used >= d.max) return 'That discount has been used up.';
  return '';
}
function discountAmount_(d, fee) { return cents_(Math.min(fee, d.type === 'Dollars' ? d.value : fee * d.value / 100)); }

function discountOp_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  if (!billingReady_()) throw clientError_('Run billingSetup() in Apps Script first.');
  const it = body.item || {};
  return locked_(function () {
    if (body.op === 'toggle') {
      const row = discountRows_().find(function (d) { return d.id === str_(it.id); });
      if (!row) throw clientError_('That discount no longer exists.');
      setCells_(BTABS.DISCOUNTS, row._row, { 'Active (Y/N)': it.active ? 'Y' : 'N' });
      return { ok: true };
    }
    if (body.op !== 'add') throw clientError_('Unknown action');
    const type = it.type === 'Dollars' ? 'Dollars' : 'Percent', value = cents_(it.value);
    const starts = str_(it.starts) ? parseAuDate_(it.starts) : '', ends = str_(it.ends) ? parseAuDate_(it.ends) : '';
    if (!str_(it.name)) throw clientError_('Give the discount a name.');
    if (!(value > 0) || (type === 'Percent' && value > 100)) throw clientError_(type === 'Percent' ? 'Use a percentage from 1 to 100.' : 'Enter an amount above $0.');
    if (starts && ends && ends < starts) throw clientError_('The end date is before the start date.');
    if (str_(it.client) && !readTab_('A_Builders').some(function (b) { return str_(b['Builder ID']) === str_(it.client); })) throw clientError_('Unknown client.');
    const id = nextId_(BTABS.DISCOUNTS, 'Discount ID', 'DSC-');
    appendRow_(BTABS.DISCOUNTS, { 'Discount ID': id, 'Name': clean_(str_(it.name).slice(0, 80)), 'Type': type, 'Value': value, 'Builder ID': str_(it.client),
      'Min trades': Math.max(1, Math.floor(num_(it.minTrades)) || 1), 'Starts': starts || '', 'Ends': ends || '', 'Max uses': Math.max(0, Math.floor(num_(it.max))) || '',
      'Active (Y/N)': 'Y', 'Created': new Date(), 'Created by': me.name || me.email });
    return { ok: true, id: id };
  });
}

/* ------------------------------------------------------------------ Invoices */

function invoiceRow_(id) {
  const row = readTab_('F_Invoices').find(function (i) { return str_(i['Invoice no.']) === str_(id); });
  if (!row || str_(row['Portal status']) === 'Void') throw clientError_('That invoice no longer exists.');
  return row;
}
function invoicePackages_(id) { return readTab_('C_Packages').filter(function (p) { return str_(p['Invoice no.']) === str_(id); }); }

/** First row with no invoice number. The formulas further along that row are left alone. */
function freeInvoiceRow_() {
  return readTab_('F_Invoices').filter(function (i) { return str_(i['Invoice no.']); }).reduce(function (m, i) { return Math.max(m, i._row); }, CONFIG.HEADER_ROW) + 1;
}
function colLetter_(n) { let s = ''; while (n > 0) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; }

function setDiscount_(rowNo, d, fee) {
  const inv = ss_().getSheetByName('F_Invoices'), ix = headerIndex_(inv).idx;
  const px = headerIndex_(ss_().getSheetByName('C_Packages')).idx;
  setCells_('F_Invoices', rowNo, { 'Discount ID': d ? d.id : '', 'Discount ex-GST': d ? discountAmount_(d, fee) : '' });
  const ref = function (h) { return colLetter_(ix[h]) + rowNo; };
  const pkg = function (h) { const c = colLetter_(px[h]); return 'C_Packages!$' + c + '$' + (CONFIG.HEADER_ROW + 1) + ':$' + c; };
  inv.getRange(rowNo, ix['Amount ex-GST']).setFormula('=IF(' + ref('Invoice no.') + '="","",MAX(0,SUMIFS(' + pkg('Fee ex-GST') + ',' + pkg('Invoice no.') + ',' + ref('Invoice no.') + ')-N(' + ref('Discount ex-GST') + ')))');
}

function billingEmail_(builderId) {
  const b = readTab_('A_Builders').find(function (r) { return str_(r['Builder ID']) === builderId; }) || {};
  return emailsIn_(b['Email'])[0] || '';
}
function oneEmail_(v) {
  const e = normEmail_(v);
  if (!/^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$/.test(e)) throw clientError_('Add one valid email address for the customer.');
  return e;
}

function invoiceOp_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  if (!billingReady_()) throw clientError_('Run billingSetup() in Apps Script first.');
  return locked_(function () {
    switch (body.op) {
      case 'create':   return invoiceCreate_(body);
      case 'discount': return invoiceDiscount_(body);
      case 'send':     return invoiceSend_(body);
      case 'remind':   return invoiceRemind_(body);
      case 'paid':     return invoicePaid_(body);
      case 'void':     return invoiceVoid_(body);
      default: throw clientError_('Unknown action');
    }
  });
}

/** All the delivered, un-invoiced packages asked for must belong to one builder. */
function invoiceCreate_(body) {
  const want = (Array.isArray(body.packages) ? body.packages : []).map(str_).filter(String);
  const pk = readTab_('C_Packages').filter(function (p) { return want.indexOf(str_(p['Package ID'])) >= 0; });
  if (!want.length || pk.length !== want.length) throw clientError_('Those packages weren\u2019t found.');
  if (pk.some(function (p) { return str_(p['Invoice no.']); })) throw clientError_('One of those packages already has an invoice.');
  if (pk.some(function (p) { return !/deliver/i.test(str_(p['Status'])); })) throw clientError_('Only delivered packages can be invoiced.');
  const builder = str_(pk[0]['Builder ID']);
  if (!builder || pk.some(function (p) { return str_(p['Builder ID']) !== builder; })) throw clientError_('An invoice can only cover one client.');
  const id = nextId_('F_Invoices', 'Invoice no.', 'INV-');
  setCells_('F_Invoices', freeInvoiceRow_(), { 'Invoice no.': id, 'Builder ID': builder, 'Packages on invoice': want.join(', '), 'Portal status': 'Draft' });
  pk.forEach(function (p) { setCells_('C_Packages', p._row, { 'Invoice no.': id }); });
  SpreadsheetApp.flush();
  return { ok: true, id: id };
}

function invoiceDiscount_(body) {
  const row = invoiceRow_(body.id);
  if (str_(row['Portal status']) !== 'Draft') throw clientError_('That invoice has already been sent.');
  const pk = invoicePackages_(body.id), fee = cents_(pk.reduce(function (s, p) { return s + num_(p['Fee ex-GST']); }, 0));
  let d = null;
  if (str_(body.discount) === OWN_AMOUNT) {
    const amt = cents_(num_(body.amount));
    if (!(amt > 0)) throw clientError_('Enter an amount above $0.');
    if (amt > fee) throw clientError_('That\u2019s more than the ' + dollars_(fee) + ' on this invoice.');
    d = { id: OWN_AMOUNT, type: 'Dollars', value: amt };
  } else if (str_(body.discount)) {
    d = discountRows_().find(function (x) { return x.id === str_(body.discount); });
    if (d && str_(row['Discount ID']) === d.id) d.used--; // its own use doesn't count against it
    const why = discountBlock_(d, str_(row['Builder ID']), pk.length);
    if (why) throw clientError_(why);
  }
  setDiscount_(row._row, d, fee);
  SpreadsheetApp.flush();
  return { ok: true };
}

/** What the customer sees. Built from the Sheet, never from the browser. */
function invoiceDoc_(id) {
  const row = invoiceRow_(id), pk = invoicePackages_(id), jobs = readTab_('C_Jobs');
  const lines = pk.map(function (p) {
    const j = jobs.find(function (x) { return str_(x['Job no.']) === str_(p['Job no.']); }) || {};
    return { what: 'Quote sourcing: ' + (str_(p['Trade']) || str_(p['Trade code'])), sub: [str_(j['Project name']), str_(p['Package ID'])].filter(String).join(', '), amt: num_(p['Fee ex-GST']) };
  });
  const disc = discountRows_().find(function (d) { return d.id && d.id === str_(row['Discount ID']); });
  const b = readTab_('A_Builders').find(function (r) { return str_(r['Builder ID']) === str_(row['Builder ID']); }) || {};
  const amt = num_(row['Amount ex-GST']), gst = num_(row['GST']);
  return { id: id, row: row, lines: lines, discount: num_(row['Discount ex-GST']), discountName: disc ? disc.name : 'Discount', builder: str_(b['Company name']) || str_(row['Builder name']),
    contact: str_(b['Main contact']), subtotal: amt, gst: gst, total: num_(row['Total']) || cents_(amt + gst), due: row['Due date'], date: row['Invoice date'] };
}

function invoicePdf_(v) {
  const td = 'padding:12px 0;border-bottom:1px solid #ddd;', r = 'text-align:right;';
  const line = function (l, a, bold) { return '<tr><td style="padding:6px 0;' + (bold ? 'font-weight:bold;font-size:18px' : '') + '">' + html_(l) + '</td><td style="padding:6px 0;' + r + (bold ? 'font-weight:bold;font-size:18px' : '') + '">' + a + '</td></tr>'; };
  const h = '<html><body style="font-family:Arial,sans-serif;font-size:13px;color:#121212;padding:30px">' +
    '<table width="100%"><tr><td style="font-size:26px;font-weight:bold;color:#E8262C">' + BILLING.BUSINESS + '</td><td style="' + r + 'font-size:22px">' + (v.gst > 0 ? 'Tax invoice' : 'Invoice') + '<br><span style="font-size:13px">' + html_(v.id) + '</span></td></tr></table>' +
    '<table width="100%" style="margin:30px 0"><tr><td valign="top"><b>' + html_(v.builder) + '</b><br>' + html_(v.contact) + '</td><td valign="top" style="' + r + '">Date: ' + longDate_(v.date) + '<br>Due: <b>' + longDate_(v.due) + '</b><br>ABN ' + BILLING.ABN + '</td></tr></table>' +
    '<table width="100%" cellspacing="0">' + v.lines.map(function (l) { return '<tr><td style="' + td + '">' + html_(l.what) + '<br><span style="color:#666">' + html_(l.sub) + '</span></td><td style="' + td + r + '">' + dollars_(l.amt) + '</td></tr>'; }).join('') + '</table>' +
    '<table width="45%" align="right" style="margin-top:14px">' + (v.discount ? line(v.discountName, '-' + dollars_(v.discount)) : '') + (v.gst > 0 ? line('Subtotal', dollars_(v.subtotal)) + line('GST', dollars_(v.gst)) : '') + line('Total due', dollars_(v.total), true) + '</table>' +
    '<div style="clear:both;padding-top:40px"><b>How to pay</b><br>' + bankLines_().map(html_).join('<br>') + '<br>Reference: ' + html_(v.id) + '</div>' +
    (v.gst > 0 ? '' : '<p style="color:#666">No GST has been charged.</p>') + '</body></html>';
  return Utilities.newBlob(h, 'text/html', v.id + '.html').getAs('application/pdf').setName(v.id + '.pdf');
}

function billingMail_(to, subject, text, pdf) {
  const live = billingLive_();
  const opts = { name: BILLING.BUSINESS, from: BILLING.FROM, replyTo: BILLING.FROM, attachments: pdf ? [pdf] : [] };
  const send = function () { GmailApp.sendEmail(live ? to : CONFIG.NOTIFY_EMAIL, (live ? '' : '[TEST] ') + subject, (live ? '' : 'Test only. This would have gone to ' + to + '.\n\n') + text, opts); };
  if (GmailApp.getAliases().map(normEmail_).indexOf(BILLING.FROM) < 0) delete opts.from;
  send();
  return live;
}
function firstName_(v) { return v.contact ? v.contact.split(/\s+/)[0] : 'there'; }

function invoiceSend_(body) {
  const row = invoiceRow_(body.id), to = oneEmail_(body.to || billingEmail_(str_(row['Builder ID'])));
  if (str_(row['Portal status']) !== 'Draft') throw clientError_('That invoice has already been sent.');
  if (!bankLines_().length) throw clientError_('Add your bank details first: Apps Script > Project Settings > Script properties > INVOICE_BANK.');
  // the due date is a formula on the invoice date, so set the date first and take it back if the email fails or is a test
  setCells_('F_Invoices', row._row, { 'Invoice date': parseAuDate_(isoDay_(new Date())) });
  SpreadsheetApp.flush();
  let live = false;
  try {
    const v = invoiceDoc_(body.id);
    if (!v.lines.length || !(v.total >= 0) || !fmtDate_(v.due)) throw clientError_('Check this invoice\u2019s row in F_Invoices: the total or due date is missing.');
    live = billingMail_(to, 'Invoice ' + v.id + ' from WeQuote', 'Hi ' + firstName_(v) + ',\n\nInvoice ' + v.id + ' for ' + dollars_(v.total) + ' is attached. It\u2019s due on ' + longDate_(v.due) +
      '.\n\n' + v.lines.map(function (l) { return l.what + ' (' + l.sub + ')'; }).join('\n') + '\n\nAny questions, just reply to this email.\n\nThanks,\nTam\nWeQuote', invoicePdf_(v));
  } finally {
    if (!live) setCells_('F_Invoices', row._row, { 'Invoice date': '' });
  }
  if (live) setCells_('F_Invoices', row._row, { 'Portal status': 'Sent', 'Sent to': to, 'Sent at': new Date(), 'Reminders sent': 0 });
  SpreadsheetApp.flush();
  return { ok: true, test: !live };
}

function invoiceRemind_(body) {
  const row = invoiceRow_(body.id), v = invoiceDoc_(body.id), n = num_(row['Reminders sent']), step = BILLING.STEPS[n];
  const late = -daysFromToday_(fmtDate_(v.due));
  if (str_(row['Portal status']) === 'Draft' || /^paid$/i.test(str_(row['Status']))) throw clientError_('That invoice doesn\u2019t need a reminder.');
  if (!step || !fmtDate_(v.due) || late < step.d) throw clientError_('The next reminder isn\u2019t due yet.');
  const to = oneEmail_(body.to || str_(row['Sent to']) || billingEmail_(str_(row['Builder ID']))), owing = dollars_(v.total - num_(row['Amount paid'])), due = longDate_(v.due);
  const text = [
    'Just a heads-up that invoice ' + v.id + ' for ' + owing + ' is due on ' + due + '.',
    'Invoice ' + v.id + ' for ' + owing + ' was due on ' + due + '. If it\u2019s already on its way, thank you, and please ignore this.',
    'Invoice ' + v.id + ' for ' + owing + ' is now ' + late + ' days overdue. Could you let me know when it will be paid, or if something is holding it up?',
    'Invoice ' + v.id + ' for ' + owing + ' is now ' + late + ' days overdue. Please pay it within 7 days, or call me so we can sort it out.'
  ][n];
  const live = billingMail_(to, step.name + ': invoice ' + v.id, 'Hi ' + firstName_(v) + ',\n\n' + text + '\n\nThe invoice is attached again.\n\nThanks,\nTam\nWeQuote', invoicePdf_(v));
  if (live) setCells_('F_Invoices', row._row, { 'Reminders sent': n + 1, 'Last reminder': new Date() });
  return { ok: true, test: !live };
}

function invoicePaid_(body) {
  const row = invoiceRow_(body.id);
  if (str_(row['Portal status']) === 'Draft') throw clientError_('Send the invoice before marking it paid.');
  setCells_('F_Invoices', row._row, { 'Amount paid': num_(row['Total']) || num_(row['Amount ex-GST']), 'Paid date': new Date() });
  SpreadsheetApp.flush();
  return { ok: true };
}

/** Drafts only. The packages go back to "To invoice" and the number is not reused. */
function invoiceVoid_(body) {
  const row = invoiceRow_(body.id);
  if (str_(row['Portal status']) !== 'Draft') throw clientError_('Only a draft can be cancelled.');
  invoicePackages_(body.id).forEach(function (p) { setCells_('C_Packages', p._row, { 'Invoice no.': '' }); });
  setCells_('F_Invoices', row._row, { 'Portal status': 'Void' });
  SpreadsheetApp.flush();
  return { ok: true };
}

/* ------------------------------------------------------------------ Customer inbox */

/** Every address we know for a client: { email: Builder ID }. */
function clientEmails_() {
  const out = {};
  const add = function (v, org) { if (org) emailsIn_(v).forEach(function (e) { if (e.split('@')[1] !== PORTAL.TEAM_DOMAIN) out[e] = org; }); };
  readTab_('A_Builders').forEach(function (b) { add(b['Email'], str_(b['Builder ID'])); });
  readTab_('Contacts').forEach(function (c) { if (!/sub|supp/i.test(str_(c['Type']))) add(c['Email (as published)'], str_(c['Org ID'])); });
  readTab_(TABS.USERS).forEach(function (u) { add(u['Email'], str_(u['Builder ID'])); });
  return out;
}

/**
 * Time trigger, every 10 minutes. Lists conversations sent to hello@, accounts@ or quotes@, plus emails to tam@ from
 * addresses already on a client's record. Tam's other mail is never read. RFQ threads with subbies stay in G_Mail.
 * Email text is stored as plain text only and nothing in it is acted on.
 */
function syncInbox() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const clients = clientEmails_(), have = {};
    readTab_(BTABS.INBOX).forEach(function (r) { have[str_(r['Thread ID'])] = r; });
    const pkgIds = readTab_('C_Packages').map(function (p) { return str_(p['Package ID']).toUpperCase(); }).filter(String);
    const subs = {};
    readTab_('B_Subcontractors').forEach(function (s) { emailsIn_(s['Email']).forEach(function (e) { subs[e] = true; }); });
    const seen = {};
    const search = function (q) { return GmailApp.search(q + ' newer_than:' + INBOX.LOOKBACK_DAYS + 'd -in:spam -in:trash', 0, INBOX.MAX_THREADS); };
    let threads = search('{' + INBOX.ADDRESSES.map(function (a) { return 'to:' + a; }).join(' ') + '}');
    // only clients we have actually dealt with, a few addresses per search
    const active = {};
    readTab_('C_Jobs').forEach(function (j) { active[str_(j['Builder ID'])] = true; });
    const known = Object.keys(clients).filter(function (e) { return active[clients[e]]; });
    for (let i = 0; i < known.length; i += 20) threads = threads.concat(search('{' + known.slice(i, i + 20).map(function (e) { return 'from:' + e; }).join(' ') + '}'));
    threads.forEach(function (t) {
      const id = t.getId();
      if (seen[id]) return;
      seen[id] = true;
      const msgs = t.getMessages(), subject = t.getFirstMessageSubject();
      const theirs = msgs.filter(function (m) { return emailOf_(m.getFrom()).split('@')[1] !== PORTAL.TEAM_DOMAIN; });
      if (!theirs.length) return;
      const first = theirs[0], from = emailOf_(first.getFrom()), org = clients[from] || '';
      if (INBOX.SKIP.test(from)) return;
      const up = subject.toUpperCase();
      if (!org && (subs[from] || pkgIds.some(function (p) { return up.indexOf(p) >= 0; }))) return;
      const last = msgs[msgs.length - 1], lastIn = theirs[theirs.length - 1], ours = last !== lastIn;
      const rcpt = emailsIn_(first.getTo() + ',' + (first.getCc ? first.getCc() : ''));
      const box = INBOX.ADDRESSES.find(function (a) { return rcpt.indexOf(a) >= 0; }) || CONFIG.NOTIFY_EMAIL;
      const old = have[id], when = last.getDate();
      const base = { 'Last message': when, 'Last from': ours ? 'WeQuote' : 'Customer', 'Preview': clean_(mailText_(lastIn).replace(/\s+/g, ' ').slice(0, 200)) };
      if (old) {
        if (isDate_(old['Last message']) && toDate_(old['Last message']).getTime() >= when.getTime()) return;
        base['Status'] = ours ? 'Waiting on client' : 'Open'; // a new reply reopens a resolved conversation
        setCells_(BTABS.INBOX, old._row, base);
        return;
      }
      const inv = (subject + ' ' + base['Preview']).match(/\bINV-\d{4,}\b/i);
      appendRow_(BTABS.INBOX, Object.assign(base, { 'Ticket ID': nextId_(BTABS.INBOX, 'Ticket ID', 'SUP-'), 'Thread ID': id, 'Name': clean_(String(first.getFrom()).replace(/<.*$/, '').replace(/"/g, '').trim().slice(0, 80) || from),
        'Email': clean_(from), 'Builder ID': org, 'Sent to': box, 'Subject': clean_(subject.slice(0, 200)) || '(no subject)', 'Opened': first.getDate(),
        'Status': ours ? 'Waiting on client' : 'Open', 'Owner': 'Tam', 'Priority': /refund|complain|dispute|urgent|overdue/i.test(subject) ? 'High' : 'Normal',
        'Invoice no.': inv ? inv[0].toUpperCase() : '', 'Gmail link': 'https://mail.google.com/mail/u/0/#all/' + id }));
    });
    PropertiesService.getScriptProperties().setProperty('INBOX_SYNCED', new Date().toISOString());
  } finally {
    lock.releaseLock();
  }
}

/** Message text without the quoted history underneath it. */
function mailText_(m) { return String(m.getPlainBody() || '').replace(/\r/g, '').split(/\n>|\nOn [^\n]+(\n[^\n]+)?wrote:|\n-{2,} ?Original Message/)[0].trim(); }

function inboxTickets_() {
  return readTab_(BTABS.INBOX).filter(function (r) { return str_(r['Ticket ID']); }).map(function (r) {
    const at = function (v) { return isDate_(v) ? toDate_(v).toISOString() : ''; };
    return { id: str_(r['Ticket ID']), client: str_(r['Builder ID']), who: str_(r['Name']), email: str_(r['Email']), ch: 'Email', box: str_(r['Sent to']), subj: str_(r['Subject']), preview: str_(r['Preview']),
      opened: at(r['Opened']), last: at(r['Last message']), lastFrom: str_(r['Last from']), status: INBOX.STATUSES.indexOf(str_(r['Status'])) >= 0 ? str_(r['Status']) : 'Open',
      owner: str_(r['Owner']) || 'Tam', pri: str_(r['Priority']) || 'Normal', inv: str_(r['Invoice no.']), link: str_(r['Gmail link']), mail: true };
  }).sort(function (a, b) { return a.last < b.last ? 1 : -1; });
}

function ticketOp_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  if (!billingReady_()) throw clientError_('Run billingSetup() in Apps Script first.');
  const row = readTab_(BTABS.INBOX).find(function (r) { return str_(r['Ticket ID']) && str_(r['Ticket ID']) === str_(body.id); });
  if (!row) throw clientError_('That conversation no longer exists.');
  if (body.op === 'set') {
    const v = {};
    if (INBOX.STATUSES.indexOf(body.status) >= 0) v['Status'] = body.status;
    if (INBOX.OWNERS.indexOf(body.owner) >= 0) v['Owner'] = body.owner;
    setCells_(BTABS.INBOX, row._row, v);
    return { ok: true };
  }
  const thread = GmailApp.getThreadById(str_(row['Thread ID']));
  if (!thread) throw clientError_('That email is no longer in Gmail.');
  const msgs = thread.getMessages();
  const mine = function (m) { return emailOf_(m.getFrom()).split('@')[1] === PORTAL.TEAM_DOMAIN; };
  if (body.op === 'open') {
    return { ok: true, msgs: msgs.slice(-20).map(function (m) {
      return { us: mine(m), who: String(m.getFrom()).replace(/<.*$/, '').replace(/"/g, '').trim() || emailOf_(m.getFrom()), at: m.getDate().toISOString(), text: mailText_(m).slice(0, 5000),
        files: m.getAttachments({ includeInlineImages: false }).map(function (a) { return a.getName(); }).slice(0, 20) };
    }) };
  }
  if (body.op === 'reply') {
    const text = String(body.text || '').trim().slice(0, 5000);
    if (!text) throw clientError_('Write a reply first.');
    return locked_(function () {
      const lastIn = msgs.filter(function (m) { return !mine(m); }).pop();
      if (!lastIn) throw clientError_('There is no customer email to reply to.');
      const opts = { name: CONFIG.SENDER_NAME }, box = str_(row['Sent to']);
      if (GmailApp.getAliases().map(normEmail_).indexOf(box) >= 0) opts.from = box; // answer from the address they wrote to
      lastIn.reply(text, opts);
      setCells_(BTABS.INBOX, row._row, { 'Status': 'Waiting on client', 'Last from': 'WeQuote', 'Last message': new Date() });
      return { ok: true };
    });
  }
  throw clientError_('Unknown action');
}

/** Extra data for p.ops. Empty until billingSetup() has run, and the portal then says what to do. */
function billingData_() {
  if (!billingReady_()) return null;
  return { live: billingLive_(), bank: bankLines_().length > 0, inboxAt: PropertiesService.getScriptProperties().getProperty('INBOX_SYNCED') || '',
    discounts: discountRows_().map(function (d) { delete d._row; return d; }), tickets: inboxTickets_() };
}
