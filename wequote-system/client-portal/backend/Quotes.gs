/**
 * Quotes on a trade package: what each subbie priced, what they left out, and the recommendation.
 *
 * Reads   E_Levelling + D_RFQ_Log. Writes the input columns only: the ranking and flag formulas on E_Levelling are left alone.
 * Recommendation (tab P_Recommend, one row per package):
 *   Draft -> Waiting for approval -> Approved -> Sent        (Changes wanted sends it back)
 * Only an approver can approve or send: Script property APPROVERS (comma list), default Tam. Approving stores the price, so a
 * quote that changes afterwards has to be approved again before anything goes to the client.
 * Until Script property RECS_LIVE = Y, "Send" emails Tam a copy marked [TEST] and changes nothing else.
 */

const RECS = {
  TAB: 'P_Recommend', FROM: 'quotes@wequote.com.au',
  HEADERS: ['Package ID', 'Job no.', 'Status', 'Subcontractor', 'Quoted ex-GST', 'Like for like ex-GST', 'Quotes in', 'Why', 'Terms to agree', 'Prepared by', 'Prepared at',
    'Decision note', 'Approved by', 'Approved at', 'Message to client', 'Sent to', 'Sent at', 'Sent by']
};

function approvers_() {
  const list = emailsIn_(PropertiesService.getScriptProperties().getProperty('APPROVERS'));
  return list.length ? list : ['tam@wequote.com.au'];
}
function canApprove_(me) { return me.role === 'team' && approvers_().indexOf(normEmail_(me.email)) >= 0; }
function recsLive_() { return yes_(PropertiesService.getScriptProperties().getProperty('RECS_LIVE')); }

function sameSub_(line, r) {
  const a = str_(line['Sub ID']), b = str_(r['Sub ID']);
  return a && b ? a === b : str_(line['Subcontractor']).toLowerCase() === str_(r['Subcontractor']).toLowerCase();
}

/** Every quote in for one package. data = { rfqs, lines } so a whole project reads each tab once. */
function quotesOf_(pkg, data) {
  const rfqs = data.rfqs.filter(function (r) { return str_(r['Package ID']) === pkg; });
  const lines = data.lines.filter(function (l) { return str_(l['Package ID']) === pkg; });
  const view = function (l, r) {
    const amt = num_(l && l['Quoted ex-GST']) || num_(r && r['Quote ex-GST']), gap = num_(l && l['Gap adjustment ex-GST']), full = str_(l && l['Scope complete?']);
    return {
      rfqId: str_(r && r['RFQ ID']), sub: str_(r && r['Subcontractor']) || str_(l && l['Subcontractor']), amt: amt, gap: gap, adj: amt ? cents_(amt + gap) : 0,
      incl: str_(l && l['Inclusions']), excl: str_(l && l['Exclusions / qualifications']), full: /^y/i.test(full) ? 'Y' : /^n/i.test(full) ? 'N' : '',
      programme: str_(l && l['Programme / lead time']), valid: num_(l && l['Validity (days)']) || '', ref: str_(l && l['Quote ref / date']),
      insurance: str_(l && l['Insurance status']), link: /^https:\/\//.test(str_(r && r['Quote file / email link'])) ? str_(r['Quote file / email link']) : '', got: fmtDate_(r && r['Response date'])
    };
  };
  const used = {}, out = [];
  rfqs.forEach(function (r) {
    const l = lines.filter(function (x) { return !used[x._row] && sameSub_(x, r); })[0];
    if (l) used[l._row] = true;
    if (l || num_(r['Quote ex-GST']) || /quote received/i.test(str_(r['Status']))) out.push(view(l, r));
  });
  lines.forEach(function (l) { if (!used[l._row] && (str_(l['Subcontractor']) || num_(l['Quoted ex-GST']))) out.push(view(l, null)); });
  return out;
}

function recView_(row) {
  return row ? { status: str_(row['Status']), sub: str_(row['Subcontractor']), amt: num_(row['Quoted ex-GST']), adj: num_(row['Like for like ex-GST']), count: num_(row['Quotes in']),
    why: str_(row['Why']), terms: str_(row['Terms to agree']), by: str_(row['Prepared by']), at: fmtDate_(row['Prepared at']), note: str_(row['Decision note']),
    okBy: str_(row['Approved by']), okAt: fmtDate_(row['Approved at']), message: str_(row['Message to client']), to: str_(row['Sent to']), sentAt: fmtDate_(row['Sent at']) } : null;
}

/* ------------------------------------------------------------------ The quote file, straight from the subbie's email */

/** Opens in the mailbox that holds the email, whichever Google account is first in the browser. */
function gmailLink_(m) {
  const id = str_(m['Thread ID']);
  return id ? 'https://mail.google.com/mail/u/?authuser=' + encodeURIComponent(CONFIG.NOTIFY_EMAIL) + '#all/' + encodeURIComponent(id) : '';
}
function quoteMail_(mail, pkg, sub) {
  return mail.filter(function (m) { return str_(m['Package ID']) === pkg && str_(m['Subcontractor']).toLowerCase() === String(sub).toLowerCase(); });
}
/** Names arrive as "a.pdf, b, c.xlsx": split only after a file ending, so a comma in a name survives. */
function fileList_(v) { return str_(v).split(/(\.(?:pdf|xlsx?|docx?|csv)), /i).reduce(function (a, x, i) { if (i % 2) a[a.length - 1] += x; else if (x) a.push(x); return a; }, []); }

const QUOTE_MIME = { pdf: 'application/pdf', csv: 'text/csv' }; // anything else is only ever saved, never opened

/** One file a subbie sent for this package. Only their own messages are searched, and only quote file types. */
function quoteFile_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  const pkg = checkPackage_(str_(findJob_(me, body.jobNo)['Job no.']), body.packageId), name = String(body.name || '');
  if (!pkg || !PORTAL.QUOTE_FILE.test(name)) throw clientError_('That file is not available.');
  const rows = quoteMail_(readTab_(PTABS.MAIL), pkg, str_(body.sub));
  let hit = null;
  rows.forEach(function (r) {
    const t = GmailApp.getThreadById(str_(r['Thread ID']));
    (t ? t.getMessages() : []).forEach(function (m) {
      if (emailOf_(m.getFrom()).split('@')[1] === PORTAL.TEAM_DOMAIN) return;
      m.getAttachments({ includeInlineImages: false }).forEach(function (a) { if (a.getName() === name) hit = a; }); // the newest one wins
    });
  });
  if (!hit) throw clientError_('That file is no longer in the email.');
  if (hit.getSize() > 15 * 1048576) throw clientError_('That file is too big to open here. Open the email instead.');
  return { ok: true, name: name, type: QUOTE_MIME[name.split('.').pop().toLowerCase()] || 'application/octet-stream', data: Utilities.base64Encode(hit.getBytes()) };
}

/** Adds quotes and the recommendation to a project for the team. Clients never get here. */
function addQuotes_(project, me) {
  const data = { rfqs: readTab_('D_RFQ_Log'), lines: readTab_('E_Levelling') }, recs = readTab_(RECS.TAB), mail = readTab_(PTABS.MAIL);
  project.canApprove = canApprove_(me);
  project.recsLive = recsLive_();
  project.recTo = recTo_(findJob_(me, project.jobNo));
  project.trades.forEach(function (t) {
    t.quotes = quotesOf_(t.id, data);
    t.quotes.concat(t.rfqs || []).forEach(function (q) {
      const rows = quoteMail_(mail, t.id, q.sub), best = rows.filter(function (m) { return str_(m['Attachment names']); })[0] || rows[0];
      q.files = [];
      rows.forEach(function (m) { fileList_(m['Attachment names']).forEach(function (n) { if (q.files.indexOf(n) < 0) q.files.push(n); }); });
      q.email = best ? gmailLink_(best) : '';
    });
    t.rec = recView_(recs.filter(function (r) { return str_(r['Package ID']) === t.id; })[0]);
  });
}

/* ------------------------------------------------------------------ Check a quote: price, inclusions, exclusions */

function ensureCol_(tab, header) {
  const sh = ss_().getSheetByName(tab);
  if (sh && !headerIndex_(sh).idx[header]) sh.getRange(CONFIG.HEADER_ROW, sh.getLastColumn() + 1).setValue(header);
}

function quoteOp_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  const jobNo = str_(findJob_(me, body.jobNo)['Job no.']), pkg = checkPackage_(jobNo, body.packageId), it = body.item || {};
  if (!pkg) throw clientError_('Pick a trade first.');
  const amt = cents_(num_(it.amt)), gap = cents_(num_(it.gap));
  if (!(amt > 0)) throw clientError_('Enter the price without GST.');
  if (gap < 0) throw clientError_('The allowance can\u2019t be below $0.');
  return locked_(function () {
    const r = readTab_('D_RFQ_Log').find(function (x) { return str_(x['RFQ ID']) === str_(body.rfqId) && str_(x['Package ID']) === pkg; });
    if (!str_(body.rfqId) || !r) throw clientError_('That subcontractor is not on this package.');
    ensureCol_('E_Levelling', 'Inclusions');
    const lines = readTab_('E_Levelling'), l = lines.find(function (x) { return str_(x['Package ID']) === pkg && sameSub_(x, r); });
    const v = { 'Quoted ex-GST': amt, 'Gap adjustment ex-GST': gap || '', 'Inclusions': clean_(it.incl), 'Exclusions / qualifications': clean_(it.excl),
      'Scope complete?': it.full === 'Y' ? 'Y' : it.full === 'N' ? 'N' : '', 'Programme / lead time': clean_(str_(it.programme).slice(0, 300)), 'Validity (days)': Math.max(0, Math.floor(num_(it.valid))) || '' };
    if (l) setCells_('E_Levelling', l._row, v);
    else {
      v['Package ID'] = pkg;
      if (str_(r['Sub ID'])) v['Sub ID'] = str_(r['Sub ID']); else v['Subcontractor'] = str_(r['Subcontractor']); // the name is a lookup on the Sub ID
      addRow_('E_Levelling', 'Package ID', v);
    }
    const log = { 'Quote ex-GST': amt };
    if (!/quote received/i.test(str_(r['Status']))) log['Status'] = 'Quote received'; // stops the reminders
    if (!str_(r['Response date'])) log['Response date'] = new Date();
    setCells_('D_RFQ_Log', r._row, log);
    return { ok: true };
  });
}

/* ------------------------------------------------------------------ Recommendation */

function recTab_() {
  const ss = ss_();
  if (ss.getSheetByName(RECS.TAB)) return;
  const sh = ss.insertSheet(RECS.TAB);
  sh.getRange(1, 1).setValue('P. Recommendations').setFontWeight('bold').setFontSize(14);
  sh.getRange(2, 1).setValue('One row per trade package. Written by the portal: prepared, approved, then sent to the client.').setFontColor('#555555');
  sh.getRange(CONFIG.HEADER_ROW, 1, 1, RECS.HEADERS.length).setValues([RECS.HEADERS]).setFontWeight('bold').setBackground('#1A1A1A').setFontColor('#FFFFFF').setWrap(true);
  sh.setFrozenRows(CONFIG.HEADER_ROW);
}

/** Who the recommendation goes to: the person on the job if they still work there, else the builder's own email. */
function recTo_(job) {
  const org = str_(job['Builder ID']), cid = str_(job['Contact ID']), name = str_(job['Builder estimator']).toLowerCase();
  const c = readTab_('Contacts').find(function (x) { return str_(x['Org ID']) === org && (cid ? str_(x['Contact ID']) === cid : name && str_(x['Person']).toLowerCase() === name); });
  const b = readTab_('A_Builders').find(function (x) { return str_(x['Builder ID']) === org; });
  return emailsIn_(c && c['Email (as published)'])[0] || emailsIn_(b && b['Email'])[0] || '';
}

function recommendOp_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  const job = findJob_(me, body.jobNo), jobNo = str_(job['Job no.']), pkg = checkPackage_(jobNo, body.packageId);
  if (!pkg) throw clientError_('Pick a trade first.');
  const boss = ['approve', 'back', 'undo', 'send'].indexOf(body.op) >= 0;
  if (boss && !canApprove_(me)) throw clientError_('Only Tam can do that.', 'FORBIDDEN');
  return locked_(function () {
    recTab_();
    const row = readTab_(RECS.TAB).find(function (r) { return str_(r['Package ID']) === pkg; }), status = str_(row && row['Status']), by = me.name || me.email, now = new Date();
    const data = { rfqs: readTab_('D_RFQ_Log'), lines: readTab_('E_Levelling') }, quotes = quotesOf_(pkg, data);
    const put = function (v) { if (row) setCells_(RECS.TAB, row._row, v); else appendRow_(RECS.TAB, Object.assign({ 'Package ID': pkg, 'Job no.': jobNo }, v)); };
    if (status === 'Sent') throw clientError_('This recommendation has already been sent.');

    if (body.op === 'save' || body.op === 'approve') {
      const q = quotes.find(function (x) { return x.sub === str_(body.sub); });
      if (!q || !q.amt) throw clientError_('Pick one of the quotes that is in.');
      if (!str_(body.why)) throw clientError_('Add a line on why.');
      const v = { 'Subcontractor': q.sub, 'Quoted ex-GST': q.amt, 'Like for like ex-GST': q.adj, 'Quotes in': quotes.length, 'Why': clean_(body.why), 'Terms to agree': clean_(body.terms), 'Decision note': '' };
      if (body.op === 'save' || !row) { v['Prepared by'] = by; v['Prepared at'] = now; }
      v['Status'] = body.op === 'approve' ? 'Approved' : 'Waiting for approval';
      v['Approved by'] = body.op === 'approve' ? by : ''; v['Approved at'] = body.op === 'approve' ? now : '';
      put(v);
      if (body.op === 'approve') { // the PDF report reads the same mark and reason
        data.lines.filter(function (l) { return str_(l['Package ID']) === pkg; }).forEach(function (l) {
          const rf = data.rfqs.find(function (r) { return str_(r['Package ID']) === pkg && sameSub_(l, r); }), mine = (rf ? str_(rf['Subcontractor']) : str_(l['Subcontractor'])) === q.sub;
          setCells_('E_Levelling', l._row, mine ? { 'Recommend (Y)': 'Y', 'Notes': clean_(body.why) } : { 'Recommend (Y)': '' });
        });
      }
      return { ok: true };
    }
    if (!row) throw clientError_('There is no recommendation yet.');
    if (body.op === 'back') { put({ 'Status': 'Changes wanted', 'Decision note': clean_(body.note), 'Approved by': '', 'Approved at': '' }); return { ok: true }; }
    if (body.op === 'undo') { put({ 'Status': 'Waiting for approval', 'Approved by': '', 'Approved at': '' }); return { ok: true }; }
    if (body.op !== 'send') throw clientError_('Unknown action');

    if (status !== 'Approved') throw clientError_('Approve it first.');
    const q = quotes.find(function (x) { return x.sub === str_(row['Subcontractor']); });
    if (!q || q.amt !== num_(row['Quoted ex-GST']) || q.adj !== num_(row['Like for like ex-GST']) || quotes.length !== num_(row['Quotes in'])) throw clientError_('The quotes have changed since you approved this. Check it and approve it again.');
    const text = String(body.message || '').replace(/\r/g, '').trim().slice(0, 8000), to = recTo_(job), live = recsLive_();
    if (!text) throw clientError_('Write the message first.');
    if (!to) throw clientError_('There is no email address for this client. Add one in Contacts.');
    const trade = readTab_('C_Packages').find(function (p) { return str_(p['Package ID']) === pkg; });
    const subject = leadLine_((str_(trade['Trade']) || str_(trade['Trade code'])) + ' recommendation, ' + str_(job['Project name']), 200);
    const mail = replyBodies_(text, signature_(me), RECS.FROM, null), opts = { name: leadLine_(me.name, 60) + ' at WeQuote', htmlBody: mail.html };
    if (GmailApp.getAliases().map(normEmail_).indexOf(RECS.FROM) >= 0) opts.from = RECS.FROM;
    if (!live) {
      const note = 'Test only. This would have gone to ' + to + '.';
      opts.htmlBody = '<p style="font-family:Arial,sans-serif;font-size:13px;background:#FFF4D6;padding:10px">' + reqHtml_(note) + '</p>' + mail.html;
      GmailApp.sendEmail(CONFIG.NOTIFY_EMAIL, '[TEST] ' + subject, note + '\n\n' + mail.plain, opts);
      put({ 'Message to client': longText_(text) });
      return { ok: true, test: true };
    }
    GmailApp.sendEmail(to, subject, mail.plain, opts);
    put({ 'Status': 'Sent', 'Message to client': longText_(text), 'Sent to': to, 'Sent at': now, 'Sent by': by });
    appendRow_(TABS.UPDATES, { 'Update ID': nextId_(TABS.UPDATES, 'Update ID', 'UPD-'), 'Date': now, 'Job no.': jobNo, 'Package ID': pkg, 'Type': 'Delivered',
      'Message for client': 'Your recommendation is ready. We emailed it to you.', 'Needs client action (Y/N)': 'N', 'Status': 'Resolved', 'By': 'WeQuote' });
    const done = { 'Status': 'Delivered' };
    if (!isDate_(trade['Delivered date'])) done['Delivered date'] = now;
    setCells_('C_Packages', trade._row, done);
    return { ok: true, test: false, to: to };
  });
}
