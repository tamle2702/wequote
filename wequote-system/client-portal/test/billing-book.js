// Test book for Billing.gs: F_Invoices with its formulas worked out the way the real Sheet does, and a fake Gmail.
'use strict';
const { makeSheet, sampleBook, addPortalTabs, makeContext, d } = require('./mocks');
const HI = ['Invoice no.', 'Invoice date', 'Builder ID', 'Builder name', 'Packages on invoice', 'Amount ex-GST', 'GST', 'Total', 'Terms (days)', 'Due date', 'Amount paid', 'Paid date', 'Status', 'Days overdue', 'Payment link', 'Notes'];
const DAY = 864e5;

function book() {
  const sheets = sampleBook();
  const ab = sheets.A_Builders.grid; ab[4][3] = 'accounts@demobuilder.example'; ab[4][2] = 'Sam Estimator'; ab[5][3] = 'office@otherbuilder.example';
  const cp = sheets.C_Packages.grid, col = h => cp[3].indexOf(h);
  cp.slice(4).forEach(r => { r[col('Fee ex-GST')] = 295; });
  sheets.F_Invoices = makeSheet('F_Invoices', HI, []);
  sheets.Contacts = makeSheet('Contacts', ['Contact ID', 'Type', 'Org ID', 'Company', 'Person', 'Email (as published)'], []);
  sheets.F_Expenses = makeSheet('F_Expenses', ['Date', 'Amount ex-GST', 'Total'], []);
  sheets.M_Leads = makeSheet('M_Leads', ['Lead ID'], []);
  sheets.E_Levelling = makeSheet('E_Levelling', ['Package ID', 'Subcontractor', 'Quoted ex-GST'], []);
  const ctx = makeContext(sheets);
  addPortalTabs(sheets, ctx);
  ctx.__api.portalSetup();
  // stands in for the Sheet's own formulas
  ctx.__recalc = () => {
    const g = sheets.F_Invoices.grid, ix = h => g[3].indexOf(h), today = new Date(new Date().toDateString());
    for (let i = 4; i < g.length; i++) {
      const r = g[i]; if (!r || !r[0]) continue;
      const fee = cp.slice(4).filter(p => p[col('Invoice no.')] === r[0]).reduce((s, p) => s + Number(p[col('Fee ex-GST')] || 0), 0);
      const disc = (sheets.F_Invoices.formulas || {})[(i + 1) + ',' + (ix('Amount ex-GST') + 1)] ? Number(r[ix('Discount ex-GST')] || 0) : 0;
      const amt = r[ix('Amount ex-GST')] = Math.max(0, fee - disc); r[ix('GST')] = 0; r[ix('Total')] = amt;
      const date = r[ix('Invoice date')], due = r[ix('Due date')] = date ? new Date(date.getFullYear(), date.getMonth(), date.getDate() + 14) : '';
      r[ix('Status')] = amt > 0 && Number(r[ix('Amount paid')] || 0) >= amt ? 'Paid' : due && today > due ? 'OVERDUE' : 'Open';
    }
  };
  ctx.__threads = [];
  let nMsg = 0;
  const thread = (id, subject, list) => {
    const t = { getId: () => id, getFirstMessageSubject: () => subject, getMessages: () => msgs, getLastMessageDate: () => msgs[msgs.length - 1].getDate(), replies: [] };
    const msg = m => ({ getFrom: () => m.from, getTo: () => m.to || 'hello@wequote.com.au', getCc: () => m.cc || '', getReplyTo: () => m.replyTo || '', getId: () => m.id || (m.id = 'M' + (++nMsg)), getThread: () => t, getDate: () => m.at || new Date(Date.now() - 3600e3), getPlainBody: () => m.text, getAttachments: () => (m.files || []).map(n => ({ getName: () => n })),
      reply(text, opts) { t.replies.push({ to: m.from, text, opts }); msgs.push(msg({ from: 'WeQuote <hello@wequote.com.au>', to: m.from, text, at: new Date() })); } });
    const msgs = list.map(msg);
    t.add = m => msgs.push(msg(m));
    ctx.__threads.push(t);
    return t;
  };
  ctx.__newThread = (to, subject, text, opts) => { ctx.__mail.push({ to, subject, body: text, opts }); return thread('N' + ctx.__threads.length, subject, [{ from: 'WeQuote <hello@wequote.com.au>', to, text, at: new Date() }]).getMessages()[0]; };
  ctx.__gmail = q => ctx.__threads.filter(t => t.getMessages().some(m => {
    const to = q.match(/to:([^\s}]+)/g) || [], from = q.match(/from:([^\s}]+)/g) || [];
    return to.some(x => (m.getTo() + ',' + m.getCc()).includes(x.slice(3))) || from.some(x => m.getFrom().includes(x.slice(5)));
  }));
  return { sheets, ctx, thread, pkg: (id, h, v) => { cp.slice(4).find(r => r[0] === id)[col(h)] = v; }, pkgGet: (id, h) => cp.slice(4).find(r => r[0] === id)[col(h)] };
}
module.exports = { book, d, DAY };
