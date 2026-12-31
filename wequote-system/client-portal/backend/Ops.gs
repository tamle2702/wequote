/**
 * WeQuote Portal, team business tabs (M8 "connect the dashboard to live Google Sheets").
 * Lives in the same Apps Script project as Code.gs and Portal.gs and uses their helpers
 * (readTab_, fmtDate_, str_, who_, teamOnly_).
 *
 * p.ops (team only, read-only): reads the Operations Sheet and returns the team tabs' data in the same
 * shape as the portal's demo data (portal/app/ops.js seed()), so every tab can draw the real business.
 *
 *   Summary / Projects / Schedule  <- C_Jobs + C_Packages + D_RFQ_Log
 *   Quotes                         <- C_Packages + D_RFQ_Log + E_Levelling
 *   Invoicing / Finance            <- F_Invoices (+ delivered packages with no invoice no. = "to invoice")
 *   Expenses / Finance             <- F_Expenses
 *   Sales                          <- A_Builders (Stage) + M_Leads (website forms)
 *   Action items                   <- P_Actions (status changes are written back with p.action op 'update')
 *   Contacts                       <- A_Builders, B_Subcontractors, Contacts
 *
 *   Discounts                      <- Billing.gs (F_Discounts)
 *   Requests                       <- Requests.gs (G_Inbox)
 *
 * Nothing here writes to the Sheet. Edits to jobs, quotes, expenses and leads stay in the Sheet; invoices and discounts
 * are changed through Billing.gs, customer requests through Requests.gs.
 * Clients never reach this: teamOnly_ refuses them.
 */

const OPS_JOB_STAGE = { 'enquiry': 'Received', 'docs received': 'Received', 'scoping': 'Received', 'rfqs sent': 'Out to subbies',
  'chasing': 'Chasing', 'levelling': 'Comparing', 'delivered': 'Delivered' };
const OPS_PKG_LEVEL = { 'not started': 'Waiting', 'rfqs sent': 'Waiting', 'chasing': 'Waiting', 'levelling': 'In progress', 'delivered': 'Delivered' };
const OPS_BUILDER_STAGE = { 'prospect': 'New', 'contacted': 'Contacted', 'conversation booked': 'Conversation', 'conversation done': 'Conversation',
  'trial offered': 'Trial', 'trial paid': 'Trial', 'active client': 'Paying', 'paused': 'Lost', 'not a fit': 'Lost' };
const OPS_LEAD_STAGE = { 'new': 'New', 'contacted': 'Contacted', 'call booked': 'Conversation', 'conversation': 'Conversation', 'quoted': 'Conversation',
  'trial': 'Trial', 'won': 'Paying', 'paying': 'Paying', 'lost': 'Lost', 'not a fit': 'Lost' };
// P_Actions status -> portal stage (Not started / Started / In progress / Done). The reverse lives in ops.js.
const OPS_ACTION_STAGE = { 'to do': 'Not started', 'waiting': 'Started', 'in progress': 'In progress', 'done': 'Done' };

function num_(v) { const n = Number(String(v == null ? '' : v).replace(/[$,\s]/g, '')); return isFinite(n) ? n : 0; }
function daysFromToday_(iso) {
  if (!iso) return null;
  const today = isoDay_(new Date());
  return Math.round((new Date(iso + 'T00:00:00Z') - new Date(today + 'T00:00:00Z')) / 864e5);
}
function mapOf_(m, v, dflt) { const k = str_(v).toLowerCase(); return m.hasOwnProperty(k) ? m[k] : dflt; }

function opsData_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  const ss = ss_();
  const need = ['A_Builders', 'B_Subcontractors', 'Contacts', 'C_Jobs', 'C_Packages', 'D_RFQ_Log', 'E_Levelling', 'F_Invoices', 'F_Expenses', 'M_Leads', PTABS.ACTIONS];
  const missing = need.filter(function (n) { return !ss.getSheetByName(n); });

  const builders = readTab_('A_Builders').filter(function (b) { return str_(b['Builder ID']); });
  const subs = readTab_('B_Subcontractors').filter(function (s) { return str_(s['Sub ID']) || str_(s['Company name']); });
  const people = readTab_('Contacts').filter(function (c) { return str_(c['Contact ID']); });
  const jobsRaw = readTab_('C_Jobs').filter(function (j) { return str_(j['Job no.']) && !/cancel/i.test(str_(j['Stage'])); });
  const pkgs = readTab_('C_Packages').filter(function (p) { return str_(p['Package ID']) && !/cancel/i.test(str_(p['Status'])); });
  const rfqs = readTab_('D_RFQ_Log').filter(function (r) { return str_(r['Package ID']); });
  const lines = readTab_('E_Levelling').filter(function (l) { return str_(l['Package ID']) && (str_(l['Subcontractor']) || num_(l['Quoted ex-GST'])); });
  const invRaw = readTab_('F_Invoices').filter(function (i) { return str_(i['Invoice no.']) && str_(i['Portal status']) !== 'Void'; });
  const expRaw = readTab_('F_Expenses').filter(function (e) { return num_(e['Amount ex-GST']) || num_(e['Total']); });
  const leadRaw = readTab_('M_Leads').filter(function (l) { return str_(l['Lead ID']); });
  const actRaw = readTab_(PTABS.ACTIONS).filter(function (a) { return str_(a['Action ID']) && str_(a['Status']) !== 'Cancelled'; });

  const by = function (list, key) { const o = {}; list.forEach(function (r) { const k = str_(r[key]); (o[k] = o[k] || []).push(r); }); return o; };
  const pkgByJob = by(pkgs, 'Job no.'), rfqByPkg = by(rfqs, 'Package ID'), lineByPkg = by(lines, 'Package ID');

  const clients = builders.map(function (b) { return { id: str_(b['Builder ID']), name: str_(b['Company name']), contact: str_(b['Main contact']) }; });

  const jobs = jobsRaw.map(function (j) {
    const id = str_(j['Job no.']), ps = pkgByJob[id] || [];
    const quotesDue = fmtDate_(j['Quotes due to builder']), dd = daysFromToday_(quotesDue);
    const fee = ps.reduce(function (s, p) { return s + num_(p['Fee ex-GST']); }, 0) || num_(j['Value ex-GST']);
    let calls = 0;
    ps.forEach(function (p) { (rfqByPkg[str_(p['Package ID'])] || []).forEach(function (r) { if (str_(r['Call 1 done'])) calls++; if (str_(r['Call 2 done'])) calls++; }); });
    const delivered = ps.map(function (p) { return fmtDate_(p['Delivered date']); }).filter(String).sort().pop() || '';
    const stage = mapOf_(OPS_JOB_STAGE, j['Stage'], 'Received');
    return {
      id: id, name: str_(j['Project name']) || id, suburb: str_(j['Suburb']), client: str_(j['Builder ID']),
      trades: ps.map(function (p) { return str_(p['Trade code']); }).filter(String), tradeNames: ps.map(function (p) { return str_(p['Trade']); }),
      fee: fee, stage: stage, sheetStage: str_(j['Stage']), quotesDue: quotesDue, close: fmtDate_(j['Tender close date']),
      delivered: stage === 'Delivered' ? delivered : '',
      urgency: stage === 'Delivered' || dd === null ? 'Low' : dd <= 2 ? 'High' : dd <= 7 ? 'Medium' : 'Low',
      mins: ps.reduce(function (s, p) { return s + num_(p['Tam minutes']); }, 0), calls: calls, paidOnline: false
    };
  });
  const jobIds = {};
  jobs.forEach(function (j) { jobIds[j.id] = true; });

  const quotes = pkgs.filter(function (p) { return jobIds[str_(p['Job no.'])]; }).map(function (p) {
    const id = str_(p['Package ID']), rs = rfqByPkg[id] || [], ls = lineByPkg[id] || [];
    const lineFor = function (sub) { return ls.filter(function (l) { return str_(l['Subcontractor']).toLowerCase() === str_(sub).toLowerCase(); })[0]; };
    const gapsOf = function (l) { return l ? (/^n/i.test(str_(l['Scope complete?'])) ? 1 : 0) + (num_(l['Gap adjustment ex-GST']) > 0 ? 1 : 0) + (str_(l['Exclusions / qualifications']) ? 1 : 0) : 0; };
    let list = rs.filter(function (r) { return num_(r['Quote ex-GST']) > 0; }).map(function (r) {
      const sent = fmtDate_(r['Date sent']), got = fmtDate_(r['Response date']);
      const d = num_(r['Days to respond']) || (sent && got ? Math.max(0, Math.round((new Date(got) - new Date(sent)) / 864e5)) : 0);
      return { sub: str_(r['Subcontractor']), amt: num_(r['Quote ex-GST']), d: d, gaps: gapsOf(lineFor(r['Subcontractor'])) };
    });
    if (!list.length) list = ls.filter(function (l) { return num_(l['Quoted ex-GST']) > 0; }).map(function (l) { return { sub: str_(l['Subcontractor']), amt: num_(l['Quoted ex-GST']), d: 0, gaps: gapsOf(l) }; });
    const rec = ls.filter(function (l) { return yes_(l['Recommend (Y)']); })[0];
    const invited = num_(p['Invites sent']) || rs.filter(function (r) { return str_(r['Date sent']); }).length;
    return { id: id, job: str_(p['Job no.']), code: str_(p['Trade code']), trade: str_(p['Trade']) || str_(p['Trade code']), invited: invited, quotes: list,
      levelled: mapOf_(OPS_PKG_LEVEL, p['Status'], 'Waiting'), rec: rec ? str_(rec['Subcontractor']) : '' };
  });

  const jobOfPkg = {};
  pkgs.forEach(function (p) { jobOfPkg[str_(p['Package ID'])] = str_(p['Job no.']); });
  const emailOfBuilder = {};
  builders.forEach(function (b) { emailOfBuilder[str_(b['Builder ID'])] = emailsIn_(b['Email'])[0] || ''; });
  const invoices = invRaw.map(function (i) {
    const pk = str_(i['Packages on invoice']).split(/[,;\s]+/).filter(String);
    const total = num_(i['Total']) || num_(i['Amount ex-GST']);
    const paid = /paid/i.test(str_(i['Status'])) && !/part|unpaid/i.test(str_(i['Status'])) || (total > 0 && num_(i['Amount paid']) >= total);
    return { id: str_(i['Invoice no.']), job: pk.length ? (jobOfPkg[pk[0]] || '') : '', client: str_(i['Builder ID']), amt: num_(i['Amount ex-GST']),
      issued: fmtDate_(i['Invoice date']), due: fmtDate_(i['Due date']), status: paid ? 'Paid' : (/draft/i.test(str_(i['Status']) + str_(i['Portal status'])) ? 'Draft' : 'Sent'),
      method: str_(i['Payment link']) ? 'Card (online)' : 'Bank transfer', paid: paid ? fmtDate_(i['Paid date']) : '', note: str_(i['Builder name']),
      total: total, gst: num_(i['GST']), disc: str_(i['Discount ID']), discAmt: num_(i['Discount ex-GST']), rem: num_(i['Reminders sent']), to: str_(i['Sent to']) || emailOfBuilder[str_(i['Builder ID'])] || '',
      lines: pkgs.filter(function (p) { return str_(p['Invoice no.']) === str_(i['Invoice no.']); }).map(function (p) { return { what: str_(p['Trade']) || str_(p['Trade code']), amt: num_(p['Fee ex-GST']) }; }) };
  });
  const toInvoice = pkgs.filter(function (p) { return /deliver/i.test(str_(p['Status'])) && !str_(p['Invoice no.']); }).map(function (p) {
    return { id: 'TI-' + str_(p['Package ID']), pkg: str_(p['Package ID']), job: str_(p['Job no.']), client: str_(p['Builder ID']),
      what: (str_(p['Trade']) || str_(p['Trade code'])) + ' · delivered ' + (fmtDate_(p['Delivered date']) || ''), amt: num_(p['Fee ex-GST']) };
  });

  const expenses = expRaw.map(function (e) {
    return { id: 'EXP-R' + e._row, date: fmtDate_(e['Date']), supplier: str_(e['Supplier']) || str_(e['Description']),
      file: str_(e['Receipt link']) ? 'Receipt' : '', link: /^https:\/\//.test(str_(e['Receipt link'])) ? str_(e['Receipt link']) : '',
      amt: num_(e['Amount ex-GST']) || num_(e['Total']), cat: str_(e['Category']) || 'Other' };
  });

  // Sales: website form leads + builders that have moved past "Prospect". Plain prospects are counted, not listed.
  const valueOf = function (b) { return num_(b['Package value ex-GST (all)']); };
  const leads = leadRaw.map(function (l) {
    return { id: str_(l['Lead ID']), co: str_(l['Company']) || str_(l['Name']), who: [str_(l['Name']), str_(l['Role'])].filter(String).join(', '),
      stage: mapOf_(OPS_LEAD_STAGE, l['Status'], 'New'), value: 0, next: str_(l['Next action']), due: fmtDate_(l['Next action date']),
      src: str_(l['Source']) || str_(l['Form']) };
  }).concat(builders.filter(function (b) { return mapOf_(OPS_BUILDER_STAGE, b['Stage'], 'New') !== 'New'; }).map(function (b) {
    return { id: str_(b['Builder ID']), co: str_(b['Company name']), who: [str_(b['Main contact']), str_(b['Role'])].filter(String).join(', '),
      stage: mapOf_(OPS_BUILDER_STAGE, b['Stage'], 'New'), value: valueOf(b), next: str_(b['Next action']), due: fmtDate_(b['Next action date']),
      src: str_(b['Source']) };
  }));
  const prospects = builders.filter(function (b) { return mapOf_(OPS_BUILDER_STAGE, b['Stage'], 'New') === 'New'; }).length;

  const actions = actRaw.filter(function (a) { return jobIds[str_(a['Job no.'])] || !str_(a['Job no.']); }).map(function (a) {
    const due = fmtDate_(a['Due']), dd = daysFromToday_(due), owner = str_(a['Owner']) || 'WeQuote';
    const stage = mapOf_(OPS_ACTION_STAGE, a['Status'], 'Not started');
    return { id: str_(a['Action ID']), text: str_(a['Action']), job: str_(a['Job no.']), pkg: str_(a['Package ID']),
      owner: owner === 'WeQuote' ? 'Tam' : owner, due: due, pri: dd !== null && dd <= 0 ? 'P1' : dd !== null && dd <= 3 ? 'P2' : 'P3',
      status: stage, doneAt: stage === 'Done' ? fmtDate_(a['Updated']) : '', src: 'Sheet', sheet: true,
      missing: str_(a['Missing / blocked by']), note: str_(a['Notes']), approval: yes_(a['Needs approval (Y/N)']) ? (str_(a['Approval']) || 'Pending') : '' };
  });

  // Contacts: companies from A_Builders (Client) and B_Subcontractors, people from the Contacts tab.
  const contacts = [], held = companyDocs_(), recs = readTab_(RECS.TAB), dealt = {};
  rfqs.forEach(function (r) { if (isDate_(r['Date sent'])) dealt[str_(r['Sub ID'])] = true; });
  const portalNotes = function (v) { return str_(v).split('\n').filter(function (l) { return /^(\d{1,2}\/\d\d\/\d{4}|\d{4}-\d\d-\d\d), /.test(l); }).slice(0, 10).join('\n'); }; // not the long research notes
  builders.forEach(function (b) {
    contacts.push({ id: str_(b['Builder ID']), kind: 'Company', name: str_(b['Company name']), co: '', title: str_(b['Builder type']), type: 'Client',
      mob: '', off: str_(b['Phone']), email: str_(b['Email']), trades: [], quals: '', area: str_(b['Region']), src: [str_(b['Source']), str_(b['Consent status'])].filter(String).join('; '),
      hs: '', last: fmtDate_(b['Last contact date']), about: [], log: [], cus: str_(b['Builder ID']), abn: str_(b['ABN']), note: portalNotes(b['Notes']), docs: (held[str_(b['Builder ID'])] || {}).docs || [], sheet: 'A_Builders' });
  });
  subs.forEach(function (s, i) {
    if (yes_(s['Do not contact'])) return;
    const d = held[str_(s['Sub ID'])];
    contacts.push({ id: str_(s['Sub ID']) || ('SUB-R' + s._row), kind: 'Company', name: str_(s['Company name']), co: '', title: str_(s['Contact name']), type: 'Subcontractor',
      mob: '', off: str_(s['Phone']), email: str_(s['Email']), trades: [str_(s['Primary trade']), str_(s['Second trade'])].filter(String),
      quals: str_(s['Licence / registration no.']), area: str_(s['Regions served']), src: [str_(s['Source']), str_(s['Consent status'])].filter(String).join('; '),
      hs: '', last: '', about: [], log: [], q: str_(s['Company name']), abn: str_(s['ABN']), note: portalNotes(s['Notes']), docs: (d && d.docs) || [], asks: (d && d.asks) || [],
      pl: fmtDate_(s['Public liability expiry']), plCover: num_(s['PL cover ($m)']) || '', wc: yes_(s['WorkCover / WorkSafe Vic']), canAsk: canAsk_(s, d, []) || (dealt[str_(s['Sub ID'])] && !!str_(s['Email'])),
      clients: docClients_(str_(s['Company name']), recs, jobsRaw, d), sheet: 'B_Subcontractors' });
  });
  const orgIds = {};
  contacts.forEach(function (c) { orgIds[c.id] = c; });
  people.forEach(function (p) {
    if (/unsubscrib/i.test(str_(p['Consent status'])) || /unsubscrib/i.test(str_(p['Consent']))) return;
    const org = orgIds[str_(p['Org ID'])], ph = str_(p['Phone (as published)']), mobile = isMobile_(ph);
    if (org && !str_(p['Person'])) { // a row with no name is the company itself: fold it in instead of listing it as a person
      org.off = org.off || ph; org.email = org.email || str_(p['Email (as published)']);
      return;
    }
    const t = str_(p['Type']).toLowerCase();
    contacts.push({ id: str_(p['Contact ID']), kind: 'Person', name: str_(p['Person']) || str_(p['Company']), co: orgIds[str_(p['Org ID'])] ? str_(p['Org ID']) : '',
      title: str_(p['Position']) + (orgIds[str_(p['Org ID'])] || !str_(p['Company']) ? '' : (str_(p['Position']) ? ', ' : '') + str_(p['Company'])),
      type: /sub/.test(t) ? 'Subcontractor' : /supp/.test(t) ? 'Supplier' : 'Client', mob: mobile ? ph : '', off: mobile ? '' : ph, email: str_(p['Email (as published)']), note: str_(p['Notes']),
      trades: [], quals: '', area: '', src: [str_(p['Source page']), str_(p['Consent']) || str_(p['Consent status'])].filter(String).join('; '), hs: '',
      last: fmtDate_(p['Last touch']) || fmtDate_(p['Last call']), about: [], log: [], sheet: 'Contacts' });
  });

  const billing = billingData_(), req = requestsData_(me), reqOf = {};
  if (req) req.tickets.forEach(function (t) { if (t.act) reqOf[t.act] = t.id; });
  actions.forEach(function (a) { if (reqOf[a.id]) { a.req = reqOf[a.id]; a.src = 'Requests'; } }); // the task opens its request
  return {
    ok: true, billing: billing ? { live: billing.live, bank: billing.bank } : null, docs: { live: docsLive_(), clientLive: recsLive_(), ai: !!apiKey_(), canTell: canApprove_(me) }, requests: req ? { live: req.live, ai: req.ai, at: req.at, sign: req.sign } : null, synced: Utilities.formatDate(new Date(), 'Australia/Melbourne', "yyyy-MM-dd'T'HH:mm"), missing: missing, prospects: prospects,
    data: { clients: clients, jobs: jobs, quotes: quotes, invoices: invoices, toInvoice: toInvoice, expenses: expenses, leads: leads, actions: actions, contacts: contacts,
      discounts: billing ? billing.discounts : [], tickets: req ? req.tickets : [] }
  };
}

/* ------------------------------------------------------------------ Contacts: add, edit, move to another company */

function isMobile_(ph) { return /^(\+?61|0)4/.test(String(ph).replace(/[^\d+]/g, '')); }
function phoneCell_(v) { const p = str_(v).slice(0, 40); return /^0\d+$/.test(p) ? "'" + p : clean_(p); } // keep the leading 0

/** A company from A_Builders (CUS-) or B_Subcontractors (SUB-), or null. */
function contactOrg_(id) {
  if (!str_(id)) return null;
  const b = readTab_('A_Builders').find(function (x) { return str_(x['Builder ID']) === str_(id); });
  if (b) return { id: str_(id), name: str_(b['Company name']), type: 'Builder', tab: 'A_Builders', row: b._row };
  const s = readTab_('B_Subcontractors').find(function (x) { return str_(x['Sub ID']) === str_(id); });
  return s ? { id: str_(id), name: str_(s['Company name']), type: 'Subcontractor', tab: 'B_Subcontractors', row: s._row } : null;
}

/** First row after the last one with an ID. Formulas already sitting in that row are left alone. */
function addRow_(tab, idCol, values) {
  const at = readTab_(tab).filter(function (r) { return str_(r[idCol]); }).reduce(function (m, r) { return Math.max(m, r._row); }, CONFIG.HEADER_ROW) + 1;
  const sh = ss_().getSheetByName(tab);
  if (at > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 1);
  setCells_(tab, at, values);
}

function contactOp_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  return contactSave_(me, body);
}
/** Used by the forms on Contacts and by the Contacts chat (Assist.gs). */
function contactSave_(me, body) {
  const it = body.item || {}, by = me.name || me.email, abn = abn_(it.abn);
  const email = str_(it.email), name = str_(it.name).slice(0, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw clientError_('That email address does not look right.');
  const today = Utilities.formatDate(new Date(), 'Australia/Melbourne', 'd/MM/yyyy');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (body.op === 'addCompany') {
      if (!name) throw clientError_('Give the company a name.');
      const sub = it.type === 'Subcontractor', tab = sub ? 'B_Subcontractors' : 'A_Builders', idCol = sub ? 'Sub ID' : 'Builder ID';
      if (!sub && it.type !== 'Client') throw clientError_('Only clients and subcontractors can be added here.');
      const rows = readTab_(tab);
      if (rows.some(function (r) { return str_(r['Company name']).toLowerCase() === name.toLowerCase(); })) throw clientError_('That company is already in the list.');
      // CUS numbers below 0240 are kept for leads that were researched but not added
      const max = rows.reduce(function (m, r) { const n = str_(r[idCol]).match(/(\d+)$/); return n ? Math.max(m, Number(n[1])) : m; }, sub ? 0 : 239);
      const id = (sub ? 'SUB-' : 'CUS-') + String(max + 1).padStart(4, '0');
      const v = { 'Company name': clean_(name), 'Phone': phoneCell_(it.phone), 'Email': clean_(email), 'Source': clean_(str_(it.src).slice(0, 300)) };
      v[idCol] = id; v[sub ? 'Regions served' : 'Region'] = clean_(str_(it.area).slice(0, 200));
      if (abn) {
        if (rows.some(function (r) { return str_(r['ABN']).replace(/\D/g, '') === abn.replace(/\D/g, ''); })) throw clientError_('A company with that ABN is already in the list.');
        v['ABN'] = abn;
      }
      if (sub && str_(it.trade)) {
        if (!rows.some(function (r) { return str_(r['Primary trade']) === str_(it.trade); })) throw clientError_('Pick a trade that is already in the list.');
        v['Primary trade'] = str_(it.trade);
      }
      addRow_(tab, idCol, v);
      return { ok: true, id: id };
    }
    if (body.op === 'saveCompany') {
      const o = contactOrg_(body.id);
      if (!o) throw clientError_('Company not found.');
      const v = { 'Phone': phoneCell_(it.phone), 'Email': clean_(email) };
      if (it.abn !== undefined) v['ABN'] = abn;
      v[o.type === 'Builder' ? 'Region' : 'Regions served'] = clean_(str_(it.area).slice(0, 200));
      setCells_(o.tab, o.row, v);
      return { ok: true };
    }
    if (body.op !== 'savePerson' && body.op !== 'addPerson') throw clientError_('Unknown action');
    if (!name) throw clientError_('Add their name.');
    const org = contactOrg_(it.co);
    if (str_(it.co) && !org) throw clientError_('Pick a company from the list.');
    const v = { 'Person': clean_(name), 'Position': clean_(str_(it.title).slice(0, 120)), 'Email (as published)': clean_(email), 'Phone (as published)': phoneCell_(it.phone) };
    if (body.op === 'addPerson') {
      const id = nextId_('Contacts', 'Contact ID', 'CON-');
      Object.assign(v, { 'Contact ID': id, 'Type': org ? org.type : it.type === 'Supplier' ? 'Supplier' : it.type === 'Subcontractor' ? 'Subcontractor' : 'Builder', 'Org ID': org ? org.id : '', 'Company': org ? org.name : '',
        'Source page': clean_(str_(it.src).slice(0, 300)), 'Date checked': new Date(), 'Notes': 'Added in the portal by ' + by + ', ' + today });
      addRow_('Contacts', 'Contact ID', v);
      return { ok: true, id: id };
    }
    const row = readTab_('Contacts').find(function (p) { return str_(p['Contact ID']) === str_(body.id); });
    if (!row) throw clientError_('Contact not found.');
    const was = str_(row['Org ID']), now = org ? org.id : '';
    let note = '', login = false;
    if (was !== now) {
      const old = [str_(row['Position']), str_(row['Email (as published)']), str_(row['Phone (as published)'])].filter(String).join(', ');
      note = today + ', ' + by + ': ' + (org ? 'moved from ' + (str_(row['Company']) || 'no company') + ' to ' + org.name : 'left ' + (str_(row['Company']) || 'their company')) + '.' + (old ? ' Was: ' + old + '.' : '');
      Object.assign(v, { 'Org ID': now, 'Company': org ? org.name : '', 'Notes': clean_([note, str_(row['Notes'])].filter(String).join('\n')) });
      if (org) v['Type'] = org.type;
      // someone who leaves a builder must not keep seeing its jobs: tell the team if they still have a client sign-in
      const e = normEmail_(row['Email (as published)']);
      login = !!e && readTab_(TABS.USERS).some(function (u) { return normEmail_(u['Email']) === e && str_(u['Builder ID']) === was && yes_(u['Active (Y/N)'] || u['Active']); });
    }
    setCells_('Contacts', row._row, v);
    return { ok: true, note: note, login: login };
  } finally {
    lock.releaseLock();
  }
}
