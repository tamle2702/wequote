// W1: fixed rules decide what to create. Claude only extracts; every value is checked here before it reaches the sheet.
const cfg = { ...$('Config').first().json };
const p = $('Parse email').item.json;
const res = $json;
const t = parseTables($('Read sheet').first().json);
requireCols(t, 'C_Jobs', ['Job no.','Builder ID','Project name','Suburb','Builder estimator','Tender close date','Docs received date','Quotes due to builder','Docs folder link','Stage','Notes','Site address','Client / tenant','Job type','Floor area (m²)']);
requireCols(t, 'C_Packages', ['Job no.','Trade code','Price type','Status','Notes','RFQ due date','Deadline tier']);
requireCols(t, 'C_Docs', ['Job no.','Discipline','Doc / drawing no.','Title','Revision','Received date','Superseded','Relevant trades','File / link','Notes']);
requireCols(t, 'A_Builders', ['Builder ID','Company name','Website','Email']);
requireCols(t, 'Lists', ['Trade code','Trade name']);
let x = null;
if (res.stop_reason !== 'refusal') {
  const tb = (res.content || []).find(b => b.type === 'text');
  try { if (tb) x = JSON.parse(tb.text); } catch (e) { x = null; }
}
const today = todayISO();
// count the Christmas shutdown (Config SHUTDOWN_FROM/TO) as non-working days too
const HOL = cfg.HOLIDAYS.slice();
if (cfg.SHUTDOWN_FROM && cfg.SHUTDOWN_TO) for (let d = cfg.SHUTDOWN_FROM; d <= cfg.SHUTDOWN_TO; d = new Date(new Date(d + 'T12:00:00Z').getTime() + 86400000).toISOString().slice(0, 10)) HOL.push(d);
cfg.HOLIDAYS = HOL;
const base = { messageId: p.messageId, threadId: p.threadId, doneLabelId: p.doneLabelId, intakeLabelId: p.intakeLabelId, fromHdr: p.fromHdr, subject: p.subject, waiting: p.waiting };
const link = cfg.GMAIL_WEB + p.threadId;
if (!x || !x.is_job_request || x.confidence < 0.6) {
  const why = !x ? 'Claude could not read this email.' : !x.is_job_request ? `Doesn't look like a job request. ${x.summary || ''}` : `Not sure it's a job request (confidence ${x.confidence}). ${x.summary || ''}`;
  return { json: { ...base, action: 'skip',
    notifyRaw: buildRaw({ fromName: 'WeQuote bot', fromEmail: cfg.SENDER_EMAIL, to: cfg.NOTIFY_EMAIL,
      subject: `[WeQuote bot] Intake: no job created - ${p.subject}`.slice(0, 180),
      body: `${why}\n\nNothing was added to the sheet. If it is a job, set it up by hand or remove the "${cfg.INTAKE_DONE_LABEL}" label and fix the email (for example forward it with a line saying which trades to price).\n\nFrom: ${p.fromHdr}\nEmail: ${link}` }) } };
}
// ---- clean every field ----
const clip = (v, n) => str(v).replace(/[\r\n\t]+/g, ' ').replace(/^[=+\-@]+/, '').slice(0, n); // no formula injection into Sheets
const isoOk = v => /^\d{4}-\d{2}-\d{2}$/.test(str(v)) && str(v) >= today && str(v) <= addWorkingDays(today, 130, cfg.HOLIDAYS) ? str(v) : '';
const codes = t.Lists.rows.map(r => str(r['Trade code']).toUpperCase()).filter(Boolean);
const tradeName = c => str((t.Lists.rows.find(r => str(r['Trade code']).toUpperCase() === c) || {})['Trade name']);
const trades = [...new Set((x.trades || []).map(c => str(c).toUpperCase()))].filter(c => codes.includes(c));
const unmatched = (x.trades || []).map(c => str(c).toUpperCase()).filter(c => !codes.includes(c)).concat((x.trades_unmatched || []).map(str)).filter(Boolean);
const project = clip(x.project_name, 120) || clip(p.subject.replace(/^(fwd?|re):\s*/i, ''), 120) || 'New job';
const suburb = clip(x.suburb, 60);
const dueBuilder = isoOk(x.quotes_due_to_builder);
const tenderClose = isoOk(x.tender_close);
const estEmail = validEmail(x.estimator_email) ? str(x.estimator_email).toLowerCase() : (p.fromAddr.endsWith('@' + cfg.OWN_DOMAIN) ? '' : p.fromAddr);
// ---- job number: WQ-<year>-<next 4 digits> ----
const yr = today.slice(0, 4);
let maxN = 0;
for (const j of t.C_Jobs.rows) { const m = str(j['Job no.']).match(new RegExp(`^WQ-${yr}-(\\d{4})$`)); if (m) maxN = Math.max(maxN, +m[1]); }
const jobNo = `WQ-${yr}-${String(maxN + 1).padStart(4, '0')}`;
// ---- builder match (email domain or website, then company name). Never adds a builder automatically. ----
const dom = s => str(s).toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[\/@]/).pop().split('/')[0];
const FREE = ['gmail.com', 'outlook.com', 'hotmail.com', 'bigpond.com', 'yahoo.com', 'icloud.com', 'live.com.au', 'outlook.com.au', 'optusnet.com.au'];
const estDom = estEmail ? estEmail.split('@')[1] : '';
const norm = s => str(s).toLowerCase().replace(/\b(pty|ltd|limited|group|australia|aust|vic|the)\b/g, '').replace(/[^a-z0-9]/g, '');
let builder = null, how = '';
if (estDom && !FREE.includes(estDom)) {
  builder = t.A_Builders.rows.find(b => str(b['Builder ID']) && (dom(b['Website']).replace(/^www\./, '') === estDom || (str(b['Email']).includes('@') && str(b['Email']).toLowerCase().split('@')[1] === estDom)));
  if (builder) how = 'email domain';
}
if (!builder && norm(x.builder_company).length >= 4) {
  builder = t.A_Builders.rows.find(b => str(b['Builder ID']) && norm(b['Company name']) === norm(x.builder_company));
  if (builder) how = 'company name';
}
// ---- deadline tier + subbie due date ----
const flags = [];
let wdToDue = null, tier = '', rfqDue = '';
if (dueBuilder) {
  wdToDue = 0; let d = today;
  while (d < dueBuilder) { d = addWorkingDays(d, 1, cfg.HOLIDAYS); wdToDue++; }
  tier = wdToDue >= 10 ? 'Standard' : wdToDue >= 6 ? 'Express' : wdToDue >= 3 ? 'Rush' : '';
  if (!tier) flags.push(`Quotes are due to the builder in ${wdToDue} working day(s). That's under our 3-day minimum: call them before taking it on.`);
  // subbies quote 2 working days before the builder's date, so there's time to level
  let back = dueBuilder; for (let i = 0; i < 2; i++) { do { back = new Date(new Date(back + 'T12:00:00Z').getTime() - 86400000).toISOString().slice(0, 10); } while (!isWorkingDay(back, cfg.HOLIDAYS)); }
  if (back >= addWorkingDays(today, cfg.MIN_WORKING_DAYS_TO_DUE, cfg.HOLIDAYS)) rfqDue = back;
  else flags.push('Not enough time for a normal subbie quote window. RFQ due date left blank: set it by hand.');
} else flags.push('No quotes-due date found. Ask the builder, then fill in "Quotes due to builder" and each package\'s "RFQ due date".');
if (!trades.length) flags.push('No trades I could match to the trade list. Add the packages on C_Packages by hand.');
if (unmatched.length) flags.push(`Asked for trades not on the trade list: ${unmatched.join(', ')}. Add them to Lists or handle by hand.`);
if (!builder) flags.push(`Builder not found on A_Builders (${clip(x.builder_company, 80) || 'no company name'}${estEmail ? ', ' + estEmail : ''}). Add them, then put the Builder ID on the job row.`);
if (!p.attachments.length && !(x.docs_links || []).length) flags.push('No drawings attached or linked. Ask the builder for the tender documents.');
if ((x.docs_links || []).length) flags.push('Documents are behind links (not attached). Download them into the job folder by hand.');
// ---- rows to write (first empty row on each tab; formula columns are left alone) ----
const firstEmpty = (tab, key) => { const r = t[tab].rows.find(r => !str(r[key])); return r ? r._row : HDR_ROW + t[tab].rows.length + 1; };
const data = [];
const put = (tab, row, obj) => { for (const [h, v] of Object.entries(obj)) if (v !== '' && v !== null && v !== undefined) data.push(cell(t, tab, h, row, v)); };
const jobRow = firstEmpty('C_Jobs', 'Job no.');
const linksNote = (x.docs_links || []).filter(l => /^https:\/\//i.test(str(l))).slice(0, 5).map(l => str(l).slice(0, 300));
put('C_Jobs', jobRow, {
  'Job no.': jobNo, 'Builder ID': builder ? str(builder['Builder ID']) : '', 'Project name': project, 'Suburb': suburb,
  'Builder estimator': clip([x.estimator_name, estEmail, x.estimator_phone].map(str).filter(Boolean).join(', '), 150),
  'Tender close date': tenderClose, 'Docs received date': p.attachments.length ? today : '', 'Quotes due to builder': dueBuilder,
  'Stage': p.attachments.length || linksNote.length ? 'Docs received' : 'Enquiry',
  'Notes': clip(`W1 intake ${nowStamp()} from email (${link}). ${x.summary}${linksNote.length ? ' Doc links: ' + linksNote.join(' ') : ''}`, 1500),
  'Site address': clip(x.site_address, 150), 'Client / tenant': clip(x.client_or_tenant, 100), 'Job type': str(x.job_type),
  'Floor area (m²)': x.floor_area_m2 > 0 && x.floor_area_m2 < 500000 ? Math.round(x.floor_area_m2) : '',
});
const docsFolderRange = cell(t, 'C_Jobs', 'Docs folder link', jobRow, '').range;
let pRow = firstEmpty('C_Packages', 'Job no.');
const pkgIds = [];
for (const c of trades) {
  put('C_Packages', pRow, { 'Job no.': jobNo, 'Trade code': c, 'Price type': cfg.INTAKE_PRICE_TYPE || 'Standard', 'Status': 'Not started', 'RFQ due date': rfqDue, 'Deadline tier': tier,
    'Notes': `W1 intake ${today}: check scope sheets, supply/install and exclusions before RFQs.` });
  pkgIds.push(`${jobNo}-${c} (${tradeName(c)})`); pRow++;
}
let dRow = firstEmpty('C_Docs', 'Job no.');
const files = [];
for (const a of p.attachments) {
  const d = (x.documents || []).find(d => str(d.file_name) === a.name) || {};
  put('C_Docs', dRow, { 'Job no.': jobNo, 'Discipline': str(d.discipline) || 'Other', 'Title': clip(d.title, 150) || clip(a.name, 150), 'Revision': clip(d.revision, 40),
    'Received date': today, 'Superseded': 'N', 'Relevant trades': trades.join(', ') || 'All', 'File / link': clip(a.name, 200), 'Notes': 'W1: saving to job folder' });
  files.push({ ...a, docLinkRange: cell(t, 'C_Docs', 'File / link', dRow, '').range, docNoteRange: cell(t, 'C_Docs', 'Notes', dRow, '').range });
  dRow++;
}
const folderName = clip(`${jobNo} ${project}${suburb ? ' - ' + suburb : ''}`, 150).replace(/[\/\\]/g, '-');
const hi = firstName(x.estimator_name) ? `Hi ${firstName(x.estimator_name)},` : 'Hi,';
return { json: { ...base, action: 'create', jobNo, project, suburb, folderName, files, docsFolderRange,
  builderName: builder ? `${str(builder['Company name'])} (${str(builder['Builder ID'])}, matched by ${how})` : `NOT MATCHED - ${clip(x.builder_company, 80) || 'unknown'}`,
  dueBuilder, rfqDue, tier, wdToDue, trades, pkgIds, flags, questions: (x.questions_for_builder || []).map(q => clip(q, 300)).slice(0, 8), summary: x.summary,
  estEmail, hi, rfcMessageId: p.rfcMessageId, data } };
