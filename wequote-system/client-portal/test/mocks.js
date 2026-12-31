// Mock Google services + sample Sheet for running backend/Code.gs + Portal.gs in Node.
// Runs backend/Code.gs in Node with mock Google services and a sample Sheet.
// Usage: node harness.js            -> runs the tests
//        node harness.js --demo out -> also writes demo data JSON (for the app's demo mode)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const assert = require('assert');

const code = fs.readFileSync(path.join(__dirname, '../backend/Code.gs'), 'utf8') + '\n' +
  fs.readFileSync(path.join(__dirname, '../backend/Portal.gs'), 'utf8') + '\n' +
  ['Docs.gs', 'Assist.gs', 'Subchat.gs', 'Quotes.gs', 'Ops.gs', 'Billing.gs', 'Requests.gs', 'Leads.gs'].map(f => fs.readFileSync(path.join(__dirname, '../backend', f), 'utf8')).join('\n');

/* ---------- mock Sheet ---------- */
function makeSheet(name, headers, rows) {
  // grid: row 1 title, 2 note, 3 blank, 4 headers, 5+ data (1-based)
  const grid = [[name], ['note'], [], headers.slice()];
  rows.forEach(r => grid.push(headers.map(h => (r[h] === undefined ? '' : r[h]))));
  const sh = {
    name,
    grid,
    getName: () => name,
    getLastRow: () => {
      for (let i = grid.length - 1; i >= 0; i--) if ((grid[i] || []).some(v => v !== '' && v != null)) return i + 1;
      return 0;
    },
    getLastColumn: () => Math.max(...grid.map(r => (r || []).length)),
    getRange: (r, c, nr = 1, nc = 1) => ({
      getValues: () => {
        const out = [];
        for (let i = 0; i < nr; i++) {
          const row = [];
          for (let j = 0; j < nc; j++) row.push(((grid[r - 1 + i] || [])[c - 1 + j]) ?? '');
          out.push(row);
        }
        return out;
      },
      getValue: () => ((grid[r - 1] || [])[c - 1]) ?? '',
      setValues: (vals) => {
        vals.forEach((row, i) => {
          grid[r - 1 + i] = grid[r - 1 + i] || [];
          row.forEach((v, j) => { grid[r - 1 + i][c - 1 + j] = v; });
        });
        return sh.getRange(r, c, nr, nc);
      },
      setValue: (v) => { grid[r - 1] = grid[r - 1] || []; grid[r - 1][c - 1] = v; return sh.getRange(r, c); },
      setFormula: (f) => { (sh.formulas = sh.formulas || {})[r + ',' + c] = f; return sh.getRange(r, c); },
      setFontWeight() { return this; }, setFontSize() { return this; }, setFontColor() { return this; },
      setBackground() { return this; }, setWrap() { return this; }, setDataValidation() { return this; }
    }),
    getMaxColumns: () => Math.max(...grid.map(r => (r || []).length)), insertColumnsAfter() {},
    setFrozenRows() {}, getMaxRows: () => 1000, insertRowsAfter() {}
  };
  return sh;
}

function d(s) { const [dd, mm, yy] = s.split('/').map(Number); return new Date(yy, mm - 1, dd); }

const H = {
  A_Builders: ['Builder ID', 'Company name', 'Main contact', 'Email'],
  C_Jobs: ['Job no.', 'Builder ID', 'Builder name', 'Project name', 'Suburb', 'Builder estimator', 'Tender close date', 'Docs received date', 'Quotes due to builder', 'Docs folder link', 'Stage', 'Packages', 'Value ex-GST', 'Days until quotes due', 'Notes'],
  C_Packages: ['Package ID', 'Job no.', 'Builder ID', 'Trade code', 'Trade', 'Price type', 'RFQs sent date', 'Invites sent', 'Quotes received', 'Min quotes met', 'Delivered date', 'Turnaround days', 'Tam minutes', 'Status', 'Price override', 'Fee ex-GST', 'GST', 'Total inc GST', 'Invoice no.', 'Paid', 'Notes', 'RFQ due date', 'Scope sheets / spec refs', 'Supply / install responsibility', 'Clarifications / exclusions', 'Doc revisions issued', 'Deadline tier'],
  B_Subcontractors: ['Sub ID', 'Company name', 'Email', 'Do not contact', 'Primary trade', 'Regions served', 'Contact name', 'Phone', 'Website', 'Address', 'Licence / registration no.', 'Contact basis', 'Notes', 'ABN', 'Consent status', 'Consent date / evidence', 'Public liability expiry', 'PL cover ($m)', 'WorkCover / WorkSafe Vic', 'Insurance status'],
  D_RFQ_Log: ['RFQ ID', 'Package ID', 'Sub ID', 'Subcontractor', 'Trade', 'Ready to invite?', 'Approved to send (Y)', 'Date sent', 'Quote due', 'Status', 'Response date', 'Quote ex-GST', 'Reminder 1 due', 'Reminder 1 sent', 'Reminder 2 due', 'Reminder 2 sent', 'Chase action today', 'Days to respond', 'Quote file / email link', 'Notes', 'Call 1 done', 'Call 2 done', 'Email 3 sent', 'Final email sent']
};

function sampleBook() {
  const sheets = {};
  const add = (n, h, rows) => { sheets[n] = makeSheet(n, h, rows); };
  add('A_Builders', H.A_Builders, [
    { 'Builder ID': 'CUS-9001', 'Company name': 'Demo Builder Pty Ltd' },
    { 'Builder ID': 'CUS-9002', 'Company name': 'Other Builder Pty Ltd' }
  ]);
  add('C_Jobs', H.C_Jobs, [
    { 'Job no.': 'WQ-DEMO-0001', 'Builder ID': 'CUS-9001', 'Project name': 'Office fit-out, Level 3', 'Suburb': 'Richmond', 'Quotes due to builder': d('18/12/2026'), 'Tender close date': d('21/12/2026'), 'Notes': 'INTERNAL NOTE - must not leak' },
    { 'Job no.': 'WQ-DEMO-0002', 'Builder ID': 'CUS-9001', 'Project name': 'Medical centre refurbishment', 'Suburb': 'Box Hill', 'Quotes due to builder': d('08/12/2026') },
    { 'Job no.': 'WQ-DEMO-0003', 'Builder ID': 'CUS-9002', 'Project name': 'SECRET other client job', 'Suburb': 'Geelong' },
    { 'Job no.': 'WQ-SAMPLE-0001', 'Builder ID': '', 'Project name': 'SAMPLE no builder' }
  ]);
  add('C_Packages', H.C_Packages, [
    { 'Package ID': 'WQ-DEMO-0001-PAINT', 'Job no.': 'WQ-DEMO-0001', 'Builder ID': 'CUS-9001', 'Trade code': 'PAINT', 'Trade': 'Painting', 'Status': 'Chasing', 'Quotes received': 2, 'RFQ due date': d('16/12/2026'), 'Tam minutes': 55, 'Notes': 'INTERNAL',
      'Scope sheets / spec refs': 'A100 GA plan, A300 RCP, A510-A512 elevations, finishes schedule FS-01 rev B', 'Supply / install responsibility': 'Paint: builder supply and install. Dulux nominated.',
      'Clarifications / exclusions': 'Includes walls, ceilings, doors and frames. Excludes wall coverings (tenant), feature joinery.', 'Doc revisions issued': 'Arch rev B 24/11/26' },
    { 'Package ID': 'WQ-DEMO-0001-PLAST', 'Job no.': 'WQ-DEMO-0001', 'Builder ID': 'CUS-9001', 'Trade code': 'PLAST', 'Trade': 'Plasterboard walls & ceilings', 'Status': 'Not started', 'RFQ due date': d('17/12/2026'),
      'Scope sheets / spec refs': 'A100, A200-A202 wall types, A300 RCP', 'Supply / install responsibility': 'Partitions, ceilings and bulkheads: builder supply and install. Demising walls: landlord.',
      'Clarifications / exclusions': 'Include FRL and acoustic sealant, access panels. Exclude demising walls.', 'Doc revisions issued': 'Arch rev B 24/11/26' },
    { 'Package ID': 'WQ-DEMO-0001-FLOOR', 'Job no.': 'WQ-DEMO-0001', 'Builder ID': 'CUS-9001', 'Trade code': 'FLOOR', 'Trade': 'Floor coverings', 'Status': 'Levelling', 'Quotes received': 4, 'Min quotes met': 'Y', 'RFQ due date': d('14/12/2026') },
    { 'Package ID': 'WQ-DEMO-0001-CLEAN', 'Job no.': 'WQ-DEMO-0001', 'Builder ID': 'CUS-9001', 'Trade code': 'CLEAN', 'Trade': 'Builders clean', 'Status': 'Cancelled' },
    { 'Package ID': 'WQ-DEMO-0002-TILE', 'Job no.': 'WQ-DEMO-0002', 'Builder ID': 'CUS-9001', 'Trade code': 'TILE', 'Trade': 'Wall & floor tiling', 'Status': 'Delivered', 'Quotes received': 3, 'Min quotes met': 'Y', 'Delivered date': d('07/12/2026') },
    // attacker-ish row: package claims CUS-9001 but its job belongs to CUS-9002 -> must NOT show
    { 'Package ID': 'WQ-DEMO-0003-PAINT', 'Job no.': 'WQ-DEMO-0003', 'Builder ID': 'CUS-9001', 'Trade code': 'PAINT', 'Trade': 'Painting', 'Status': 'Chasing' }
  ]);
  const subs = ['Alpha Painting', 'Bravo Coatings', 'Charlie Paint Co', 'Delta Decorators', 'Echo Painters'];
  const rfq = [];
  add('B_Subcontractors', H.B_Subcontractors, subs.map((s, i) => ({ 'Sub ID': 'SUB-' + (i + 1), 'Company name': s, 'Email': 'sub' + (i + 1) + '@painters.example', 'Do not contact': i === 3 ? 'Y' : '',
    'Primary trade': 'PAINT', 'Regions served': ['Inner east, CBD', 'All Melbourne', 'North and west', 'South east', 'Bayside'][i], 'Contact name': ['Chris Alvarez', 'Robin Hart', 'Charlie Moss', 'Dana Flint', ''][i],
    'Phone': ['03 5550 1201', '0491 570 156', '0491 570 157', '0491 570 158', '03 5550 1388'][i], 'Website': s.toLowerCase().replace(/ /g, '') + '.example', 'Address': ['12 Sample St, Burnley VIC 3121', '', '4 Example Ct, Preston VIC 3072', '', '9 Demo Rd, Moorabbin VIC 3189'][i],
    'Contact basis': 'Sample record' })));
  subs.forEach((s, i) => rfq.push({
    'RFQ ID': 'RFQ-' + (i + 1), 'Package ID': 'WQ-DEMO-0001-PAINT', 'Sub ID': 'SUB-' + (i + 1), 'Subcontractor': s, 'Date sent': d('01/12/2026'),
    'Status': i < 2 ? 'Quote received' : (i === 4 ? 'Declined' : 'Invited'), 'Response date': i < 2 ? d('0' + (4 + i) + '/12/2026') : (i === 4 ? d('03/12/2026') : ''),
    'Quote ex-GST': i < 2 ? 18450 + i * 900 : '', 'Reminder 1 sent': i >= 2 ? d('03/12/2026') : '', 'Reminder 2 sent': i >= 2 && i < 4 ? d('05/12/2026') : '',
    'Call 1 done': i >= 2 && i < 4 ? d('08/12/2026') : '', 'Notes': 'sub contact 0400 000 00' + i
  }));
  ['Fox Flooring', 'Golf Floors', 'Hotel Vinyl', 'India Carpets'].forEach((s, i) => rfq.push({
    'RFQ ID': 'RFQ-F' + i, 'Package ID': 'WQ-DEMO-0001-FLOOR', 'Subcontractor': s, 'Date sent': d('28/11/2026'), 'Status': 'Quote received', 'Response date': d('0' + (2 + i) + '/12/2026'), 'Quote ex-GST': 30000 + i
  }));
  ['Juliet Tiling', 'Kilo Tiles', 'Lima Tile Co'].forEach((s, i) => rfq.push({
    'RFQ ID': 'RFQ-T' + i, 'Package ID': 'WQ-DEMO-0002-TILE', 'Subcontractor': s, 'Date sent': d('20/11/2026'), 'Status': 'Quote received', 'Response date': d('2' + (5 + i) + '/11/2026'), 'Reminder 1 sent': i === 2 ? d('24/11/2026') : ''
  }));
  rfq.push({ 'RFQ ID': 'RFQ-X', 'Package ID': 'WQ-DEMO-0003-PAINT', 'Subcontractor': 'SECRET SUB', 'Date sent': d('01/12/2026'), 'Status': 'Invited' });
  add('D_RFQ_Log', H.D_RFQ_Log, rfq);
  return sheets;
}

function addPortalTabs(sheets, ctx) {
  // build via setup() so we test the real headers
  ctx.setup();
  sheets.P_Users.getRange(5, 1, 3, 4).setValues([
    ['Estimator@DemoBuilder.example', 'CUS-9001', 'Sam Estimator', 'Y'],
    ['other@otherbuilder.example', 'CUS-9002', 'Olive Other', 'Y'],
    ['gone@demobuilder.example', 'CUS-9001', 'Former Staff', 'N']
  ]);
  const U = (id, date, job, pkg, type, msg, needs, status, by, src, rfqIds, raw) => [id, date, job, pkg, type, msg, needs, status, by, '', '', '', '', '', src || '', rfqIds || '', raw || ''];
  sheets.P_Updates.getRange(5, 1, 7, 17).setValues([
    U('UPD-0001', d('28/11/2026'), 'WQ-DEMO-0001', 'WQ-DEMO-0001-PAINT', 'Docs received', 'Drawings rev B received. Painting scope: walls, ceilings, doors and frames.', 'N', 'Resolved', 'WeQuote'),
    U('UPD-0002', d('04/12/2026'), 'WQ-DEMO-0001', 'WQ-DEMO-0001-PAINT', 'Subbie question', 'A painter asked whether the feature wall in Boardroom 2 is a two-pack finish. We checked the finishes schedule (PT-04: low sheen acrylic) and answered.', 'N', 'Resolved', 'WeQuote'),
    U('UPD-0003', d('09/12/2026'), 'WQ-DEMO-0001', 'WQ-DEMO-0001-PAINT', 'Question for you', 'Two painters want to know if after-hours work is needed for the occupied areas on Level 3. Can you confirm?', 'Y', 'Open', 'WeQuote'),
    U('UPD-0004', d('10/12/2026'), 'WQ-DEMO-0001', 'WQ-DEMO-0001-PLAST', 'Scope for approval', 'Plasterboard scope draft: partitions P1-P4, ceilings C1-C2, bulkheads. Excludes demising walls (landlord). OK to send to subcontractors?', 'Y', 'Open', 'WeQuote'),
    U('UPD-0005', d('11/12/2026'), 'WQ-DEMO-0001', 'WQ-DEMO-0001-FLOOR', 'Note', 'All 4 flooring quotes are in. We are lining up exclusions and allowances now.', 'N', 'Resolved', 'WeQuote'),
    U('UPD-0006', d('05/12/2026'), 'WQ-DEMO-0003', 'WQ-DEMO-0003-PAINT', 'Question for you', 'SECRET question for the other client', 'Y', 'Open', 'WeQuote'),
    U('UPD-0007', d('11/12/2026'), 'WQ-DEMO-0001', 'WQ-DEMO-0001-PAINT', 'Subbie question', 'A painter asked: are the existing ceilings in the breakout area being repainted, or only new plasterboard?', 'Y', 'Open', 'WeQuote', 'Email', 'RFQ-3', 'Charlie here mate, do we do old ceilings in breakout or just new board?? cheers SECRETRAW')
  ]);
}

/* ---------- mock services ---------- */
function makeContext(sheets) {
  const mail = [];
  const cache = new Map();
  const props = new Map();
  const ctx = {
    console,
    SpreadsheetApp: {
      flush() {},
      getActiveSpreadsheet: () => ({
        getSheetByName: n => sheets[n] || null,
        insertSheet: n => (sheets[n] = makeSheet(n, [], []))
      }),
      newDataValidation: () => { const b = { requireValueInList: () => b, setAllowInvalid: () => b, build: () => ({}) }; return b; },
      flush: () => { if (ctx.__recalc) ctx.__recalc(); },
      getUi: () => { throw new Error('no UI in tests'); }
    },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => { const t = { timeBased: () => t, everyDays: () => t, everyMinutes: () => t, atHour: () => t, create: () => t }; return t; } },
    CacheService: { getScriptCache: () => ({ get: k => (cache.has(k) ? cache.get(k) : null), put: (k, v) => cache.set(k, v), remove: k => cache.delete(k) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (props.has(k) ? props.get(k) : null), setProperty: (k, v) => props.set(k, v), deleteProperty: k => props.delete(k), getProperties: () => Object.fromEntries(props) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock() { return true; }, releaseLock() {} }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)),
      getUuid: () => crypto.randomUUID(),
      base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: s => Array.from(Buffer.from(s, 'base64')),
      newBlob: (bytes, type, name) => ({ bytes, type, name, getAs(t) { this.type = t; return this; }, setName(n) { this.name = n; return this; } }),
      formatDate: (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    },
    GmailApp: { sendEmail: (to, subject, body, opts) => mail.push({ to, subject, body, opts }), createDraft: (to, subject, body, opts) => ({ send: () => ctx.__newThread(to, subject, body, opts) }), getAliases: () => ['quotes@wequote.com.au', 'hello@wequote.com.au', 'accounts@wequote.com.au'], getThreadById: id => (ctx.__threads || []).find(t => t.getId() === id) || null, search: (q) => (ctx.__gmail ? ctx.__gmail(q) : []) },
    UrlFetchApp: { fetch: (url, o) => { if (ctx.__fetch) return ctx.__fetch(url, o); ctx.__claude.push(JSON.parse(o.payload)); return ctx.__claudeReply(JSON.parse(o.payload)); } },
    DriveApp: (() => {
      const files = []; const mkFolder = (name) => ({ name, getId: () => 'FOLDERID' + name, getUrl: () => 'https://drive.google.com/drive/folders/FOLDERID' + name, kids: {}, getFoldersByName(n) { const k = this.kids[n]; let done = !k; return { hasNext: () => !done, next: () => { done = true; return k; } }; }, createFolder(n) { return (this.kids[n] = mkFolder(n)); }, getName() { return name; }, getLastUpdated: () => new Date('2026-12-07T05:25:00Z'), getFolders() { const l = Object.values(this.kids); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; }, createFile(blob) { files.push(blob); const n = files.length; return { getId: () => 'FILE' + n, getUrl: () => 'https://drive.google.com/file/d/' + 'X'.repeat(28) + files.length + '/view' }; } });
      const root = mkFolder('root');
      return { files, root, createFolder: n => root.createFolder(n), getFolderById: () => root, getFileById: id => ({ getBlob: () => { const b = files[Number(String(id).replace('FILE', '')) - 1]; return b && /^FILE/.test(id) ? { name: b.name, getBytes: () => b.bytes, getContentType: () => b.type } : { blob: 1 }; } }) };
    })(),
    MailApp: { sendEmail: (to, subject, body, opts) => { if (ctx.__mailDown) throw new Error('mail down'); mail.push({ to, subject, body, opts }); } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) }
  };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;this.__api={doPost,doGet,setup,cleanupSessions,CONFIG,outboxRecipients_,readTab_,portalSetup,syncMail,PORTAL,billingSetup,requestsSetup,syncInbox,nextWorkday_,isoDay_,abn_,askDue_,askStage_,collectDocs_,workCoverOff_,fileList_,mobile_,pullTexts_};', ctx);
  ctx.__mail = mail; ctx.__props = props; ctx.__cache = cache;
  ctx.__claude = [];
  ctx.__claudeReply = () => ({ getResponseCode: () => 500, getContentText: () => 'no key' });
  return ctx;
}

function call(ctx, body) {
  return JSON.parse(ctx.__api.doPost({ postData: { contents: JSON.stringify(body) } }).s);
}

function signIn(ctx, email) {
  const r1 = call(ctx, { action: 'requestCode', email });
  assert.ok(r1.ok, 'requestCode ok');
  const m = ctx.__mail.filter(x => x.to === email.toLowerCase()).pop();
  assert.ok(m, 'code email sent to ' + email);
  const codeVal = m.subject.match(/(\d{6})/)[1];
  const r2 = call(ctx, { action: 'verifyCode', email, code: codeVal });
  assert.ok(r2.ok && r2.token, 'verify ok');
  return r2.token;
}


module.exports = { makeSheet, d, H, sampleBook, addPortalTabs, makeContext, call, signIn, fs, path, assert };
