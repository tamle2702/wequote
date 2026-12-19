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
 *   Marketing                      <- M_Traffic (weekly spend and results by platform), M_Campaigns, M_Content, M_Activity
 *   Social inbox                   <- M_Social (comments, DMs, reviews; filled by the social tool or n8n)
 *
 * Nothing here writes to the Sheet. Edits to jobs, quotes, invoices, expenses and leads stay in the Sheet.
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
  const invRaw = readTab_('F_Invoices').filter(function (i) { return str_(i['Invoice no.']); });
  const expRaw = readTab_('F_Expenses').filter(function (e) { return num_(e['Amount ex-GST']) || num_(e['Total']); });
  const leadRaw = readTab_('M_Leads').filter(function (l) { return str_(l['Lead ID']); });
  const trafficRaw = readTab_('M_Traffic').filter(function (t) { return str_(t['Source']) && (fmtDate_(t['Week of']) || str_(t['Week of'])); });
  const campRaw = readTab_('M_Campaigns').filter(function (c) { return str_(c['Campaign ID']); });
  const contentRaw = readTab_('M_Content').filter(function (c) { return str_(c['Content ID']); });
  const actLogRaw = readTab_('M_Activity').filter(function (a) { return str_(a['Activity ID']) || fmtDate_(a['Date']); });
  const socialRaw = readTab_('M_Social').filter(function (m) { return str_(m['Message']); });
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
  const invoices = invRaw.map(function (i) {
    const pk = str_(i['Packages on invoice']).split(/[,;\s]+/).filter(String);
    const total = num_(i['Total']) || num_(i['Amount ex-GST']);
    const paid = /paid/i.test(str_(i['Status'])) && !/part|unpaid/i.test(str_(i['Status'])) || (total > 0 && num_(i['Amount paid']) >= total);
    return { id: str_(i['Invoice no.']), job: pk.length ? (jobOfPkg[pk[0]] || '') : '', client: str_(i['Builder ID']), amt: num_(i['Amount ex-GST']),
      issued: fmtDate_(i['Invoice date']), due: fmtDate_(i['Due date']), status: paid ? 'Paid' : (/draft/i.test(str_(i['Status'])) ? 'Draft' : 'Sent'),
      method: str_(i['Payment link']) ? 'Card (online)' : 'Bank transfer', paid: paid ? fmtDate_(i['Paid date']) : '', note: str_(i['Builder name']) };
  });
  const toInvoice = pkgs.filter(function (p) { return /deliver/i.test(str_(p['Status'])) && !str_(p['Invoice no.']); }).map(function (p) {
    return { id: 'TI-' + str_(p['Package ID']), job: str_(p['Job no.']), client: str_(p['Builder ID']),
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
  const contacts = [];
  builders.forEach(function (b) {
    contacts.push({ id: str_(b['Builder ID']), kind: 'Company', name: str_(b['Company name']), co: '', title: str_(b['Builder type']), type: 'Client',
      mob: '', off: str_(b['Phone']), email: str_(b['Email']), trades: [], quals: '', area: str_(b['Region']), src: [str_(b['Source']), str_(b['Consent status'])].filter(String).join('; '),
      hs: '', last: fmtDate_(b['Last contact date']), about: [], log: [], cus: str_(b['Builder ID']), sheet: 'A_Builders' });
  });
  subs.forEach(function (s, i) {
    if (yes_(s['Do not contact'])) return;
    contacts.push({ id: str_(s['Sub ID']) || ('SUB-R' + s._row), kind: 'Company', name: str_(s['Company name']), co: '', title: str_(s['Contact name']), type: 'Subcontractor',
      mob: '', off: str_(s['Phone']), email: str_(s['Email']), trades: [str_(s['Primary trade']), str_(s['Second trade'])].filter(String),
      quals: str_(s['Licence / registration no.']), area: str_(s['Regions served']), src: [str_(s['Source']), str_(s['Consent status'])].filter(String).join('; '),
      hs: '', last: '', about: [], log: [], q: str_(s['Company name']), sheet: 'B_Subcontractors' });
  });
  const orgIds = {};
  contacts.forEach(function (c) { orgIds[c.id] = true; });
  people.forEach(function (p) {
    if (/unsubscrib/i.test(str_(p['Consent status'])) || /unsubscrib/i.test(str_(p['Consent']))) return;
    const t = str_(p['Type']).toLowerCase();
    contacts.push({ id: str_(p['Contact ID']), kind: 'Person', name: str_(p['Person']) || str_(p['Company']), co: orgIds[str_(p['Org ID'])] ? str_(p['Org ID']) : '',
      title: str_(p['Position']) + (orgIds[str_(p['Org ID'])] || !str_(p['Company']) ? '' : (str_(p['Position']) ? ', ' : '') + str_(p['Company'])),
      type: /sub/.test(t) ? 'Subcontractor' : /supp/.test(t) ? 'Supplier' : 'Client', mob: '', off: str_(p['Phone (as published)']), email: str_(p['Email (as published)']),
      trades: [], quals: '', area: '', src: [str_(p['Source page']), str_(p['Consent']) || str_(p['Consent status'])].filter(String).join('; '), hs: '',
      last: fmtDate_(p['Last touch']) || fmtDate_(p['Last call']), about: [], log: [], sheet: 'Contacts' });
  });

  // Marketing (read-only; Tam fills M_Traffic each Monday from Ads Manager / Google Ads, or the social tool does)
  const traffic = trafficRaw.map(function (t) {
    return { wk: fmtDate_(t['Week of']) || str_(t['Week of']).slice(0, 10), src: str_(t['Source']), camp: str_(t['Campaign ID']), spend: num_(t['Spend $']),
      impr: num_(t['Impressions']), clicks: num_(t['Clicks']), likes: num_(t['Likes']), visits: num_(t['Visits']), optins: num_(t['Opt-ins']),
      quotes: num_(t['Quote requests']), paying: num_(t['Paying clients']), note: str_(t['Notes']) };
  });
  const campaigns = campRaw.map(function (c) {
    return { id: str_(c['Campaign ID']), name: str_(c['Name']), status: str_(c['Status']), start: fmtDate_(c['Start']) || str_(c['Start']), end: fmtDate_(c['End']) || str_(c['End']),
      ch: str_(c['Channel']), budget: num_(c['Budget $']), tVisits: num_(c['Target visits']), tOptins: num_(c['Target opt-ins']), tQuotes: num_(c['Target quote requests']), note: str_(c['Notes']) };
  });
  const content = contentRaw.map(function (c) {
    return { id: str_(c['Content ID']), date: fmtDate_(c['Posted date']) || fmtDate_(c['Planned date']), ch: str_(c['Channel']), camp: str_(c['Campaign ID']),
      topic: str_(c['Topic']), status: str_(c['Status']), link: /^https:\/\//.test(str_(c['Link'])) ? str_(c['Link']) : '',
      likes: num_(c['Reactions']), comments: num_(c['Comments']), impr: num_(c['Impressions']), visits: num_(c['Visits']), optins: num_(c['Opt-ins']) };
  });
  const activity = actLogRaw.map(function (a) { return { date: fmtDate_(a['Date']), ch: str_(a['Channel']), outcome: str_(a['Outcome']), mins: num_(a['Minutes']) }; });
  const social = socialRaw.map(function (m) {
    const rec = m['Received'];
    const at = isDate_(rec) ? Utilities.formatDate(toDate_(rec), 'Australia/Melbourne', 'yyyy-MM-dd HH:mm') : str_(rec).slice(0, 16);
    return { id: str_(m['Item ID']) || ('SOC-R' + m._row), at: at, plat: str_(m['Platform']), kind: str_(m['Type']) || 'Comment', who: str_(m['From']),
      post: str_(m['Post']), text: str_(m['Message']).slice(0, 2000), likes: num_(m['Likes']), stars: num_(m['Stars']),
      link: /^https:\/\//.test(str_(m['Link'])) ? str_(m['Link']) : '', cat: str_(m['Category']).toLowerCase(), status: str_(m['Status']), reply: str_(m['Reply']) };
  });

  return {
    ok: true, synced: Utilities.formatDate(new Date(), 'Australia/Melbourne', "yyyy-MM-dd'T'HH:mm"), missing: missing, prospects: prospects,
    data: { clients: clients, jobs: jobs, quotes: quotes, invoices: invoices, toInvoice: toInvoice, expenses: expenses, leads: leads, actions: actions, contacts: contacts,
      traffic: traffic, campaigns: campaigns, content: content, activity: activity, social: social }
  };
}
