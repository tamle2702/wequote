// Runs backend/Code.gs in Node with mock Google services and a sample Sheet.
// Usage: node harness.js            -> runs the tests
//        node harness.js --demo out -> also writes demo data JSON (for the app's demo mode)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const assert = require('assert');

const code = fs.readFileSync(path.join(__dirname, '../backend/Code.gs'), 'utf8');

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
      setFontWeight() { return this; }, setFontSize() { return this; }, setFontColor() { return this; },
      setBackground() { return this; }, setWrap() { return this; }, setDataValidation() { return this; }
    }),
    setFrozenRows() {}
  };
  return sh;
}

function d(s) { const [dd, mm, yy] = s.split('/').map(Number); return new Date(yy, mm - 1, dd); }

const H = {
  A_Builders: ['Builder ID', 'Company name', 'Main contact', 'Email'],
  C_Jobs: ['Job no.', 'Builder ID', 'Builder name', 'Project name', 'Suburb', 'Builder estimator', 'Tender close date', 'Docs received date', 'Quotes due to builder', 'Docs folder link', 'Stage', 'Packages', 'Value ex-GST', 'Days until quotes due', 'Notes'],
  C_Packages: ['Package ID', 'Job no.', 'Builder ID', 'Trade code', 'Trade', 'Price type', 'RFQs sent date', 'Invites sent', 'Quotes received', 'Min quotes met', 'Delivered date', 'Turnaround days', 'Tam minutes', 'Status', 'Price override', 'Fee ex-GST', 'GST', 'Total inc GST', 'Invoice no.', 'Paid', 'Notes', 'RFQ due date', 'Scope sheets / spec refs', 'Supply / install responsibility', 'Clarifications / exclusions', 'Doc revisions issued', 'Deadline tier'],
  B_Subcontractors: ['Sub ID', 'Company name', 'Email', 'Do not contact'],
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
  add('B_Subcontractors', H.B_Subcontractors, subs.map((s, i) => ({ 'Sub ID': 'SUB-' + (i + 1), 'Company name': s, 'Email': 'sub' + (i + 1) + '@painters.example', 'Do not contact': i === 3 ? 'Y' : '' })));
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
      getActiveSpreadsheet: () => ({
        getSheetByName: n => sheets[n] || null,
        insertSheet: n => (sheets[n] = makeSheet(n, [], []))
      }),
      newDataValidation: () => { const b = { requireValueInList: () => b, setAllowInvalid: () => b, build: () => ({}) }; return b; },
      getUi: () => { throw new Error('no UI in tests'); }
    },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => { const t = { timeBased: () => t, everyDays: () => t, atHour: () => t, create: () => t }; return t; } },
    CacheService: { getScriptCache: () => ({ get: k => (cache.has(k) ? cache.get(k) : null), put: (k, v) => cache.set(k, v), remove: k => cache.delete(k) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (props.has(k) ? props.get(k) : null), setProperty: (k, v) => props.set(k, v), deleteProperty: k => props.delete(k), getProperties: () => Object.fromEntries(props) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)),
      getUuid: () => crypto.randomUUID(),
      base64Decode: s => Array.from(Buffer.from(s, 'base64')),
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
      formatDate: (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    },
    GmailApp: { sendEmail: (to, subject, body, opts) => mail.push({ to, subject, body, opts }), getThreadById: () => null },
    UrlFetchApp: { fetch: (url, o) => { ctx.__claude.push(JSON.parse(o.payload)); return ctx.__claudeReply(JSON.parse(o.payload)); } },
    DriveApp: (() => {
      const files = []; const mkFolder = (name) => ({ name, getId: () => 'FOLDERID' + name, kids: {}, getFoldersByName(n) { const k = this.kids[n]; let done = !k; return { hasNext: () => !done, next: () => { done = true; return k; } }; }, createFolder(n) { return (this.kids[n] = mkFolder(n)); }, createFile(blob) { files.push(blob); return { getUrl: () => 'https://drive.google.com/file/d/' + 'X'.repeat(28) + files.length + '/view' }; } });
      const root = mkFolder('root');
      return { files, createFolder: n => root.createFolder(n), getFolderById: () => root, getFileById: () => ({ getBlob: () => ({ blob: 1 }) }) };
    })(),
    MailApp: { sendEmail: (to, subject, body) => mail.push({ to, subject, body }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) }
  };
  vm.createContext(ctx);
  vm.runInContext(code + '\n;this.__api={doPost,doGet,setup,cleanupSessions,CONFIG,outboxRecipients_,readTab_};', ctx);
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

/* ---------- tests ---------- */
const results = [];
function test(name, fn) {
  try { fn(); results.push(['PASS', name]); } catch (e) { results.push(['FAIL', name + ' :: ' + e.message]); }
}

const sheets = sampleBook();
const ctx = makeContext(sheets);
addPortalTabs(sheets, ctx);
let token;

test('setup creates P_ tabs with headers on row 4', () => {
  ['P_Users', 'P_Updates', 'P_Feedback'].forEach(n => assert.ok(sheets[n] && sheets[n].grid[3].length > 3, n));
  assert.strictEqual(sheets.P_Updates.grid[3][0], 'Update ID');
});
test('unknown email gets the same generic answer and no email', () => {
  const before = ctx.__mail.length;
  const r = call(ctx, { action: 'requestCode', email: 'stranger@nowhere.example' });
  assert.ok(r.ok && /If that email/.test(r.message));
  assert.strictEqual(ctx.__mail.length, before);
});
test('inactive user gets no code', () => {
  const before = ctx.__mail.length;
  call(ctx, { action: 'requestCode', email: 'gone@demobuilder.example' });
  assert.strictEqual(ctx.__mail.length, before);
});
test('email match is case-insensitive and sign-in works', () => {
  token = signIn(ctx, 'estimator@demobuilder.example');
});
test('wrong code rejected, locked after 5 tries', () => {
  call(ctx, { action: 'requestCode', email: 'other@otherbuilder.example' });
  for (let i = 0; i < 5; i++) assert.ok(!call(ctx, { action: 'verifyCode', email: 'other@otherbuilder.example', code: '000000' }).ok);
  const real = ctx.__mail.filter(x => x.to === 'other@otherbuilder.example').pop().subject.match(/(\d{6})/)[1];
  const r = call(ctx, { action: 'verifyCode', email: 'other@otherbuilder.example', code: real });
  assert.ok(!r.ok, 'correct code refused after lockout');
});
test('rate limit: 4th code request in 15 min refused', () => {
  const e = 'ratelimit@x.example';
  for (let i = 0; i < 3; i++) assert.ok(call(ctx, { action: 'requestCode', email: e }).ok);
  assert.ok(!call(ctx, { action: 'requestCode', email: e }).ok);
});
test('no token / bad token -> AUTH error', () => {
  assert.strictEqual(call(ctx, { action: 'data' }).code, 'AUTH');
  assert.strictEqual(call(ctx, { action: 'data', token: 'x'.repeat(64) }).code, 'AUTH');
});

let data;
test('data returns only own jobs (no other builder, no sample, no cross-linked package)', () => {
  data = call(ctx, { action: 'data', token });
  assert.ok(data.ok);
  const s = JSON.stringify(data);
  assert.deepStrictEqual(data.jobs.map(j => j.jobNo).sort(), ['WQ-DEMO-0001', 'WQ-DEMO-0002']);
  ['SECRET', 'WQ-DEMO-0003', 'SAMPLE'].forEach(w => assert.ok(!s.includes(w), 'leaked ' + w));
  assert.strictEqual(data.me.company, 'Demo Builder Pty Ltd');
});
test('no subbie names, prices, phone numbers or internal notes leak', () => {
  const s = JSON.stringify(data);
  ['Alpha', 'Bravo', 'Fox Flooring', 'Juliet', '18450', '19350', '0400', 'INTERNAL', 'Tam minutes'].forEach(w => assert.ok(!s.includes(w), 'leaked ' + w));
});
test('cancelled package hidden', () => {
  assert.ok(!JSON.stringify(data).includes('CLEAN'));
});
test('phases derived correctly', () => {
  const pk = {};
  data.jobs.forEach(j => j.packages.forEach(p => { pk[p.tradeCode] = p; }));
  assert.strictEqual(pk.PAINT.phase, 2);
  assert.strictEqual(pk.PLAST.phase, 0);
  assert.strictEqual(pk.FLOOR.phase, 3);
  assert.strictEqual(pk.TILE.phase, 4);
  assert.deepStrictEqual(pk.PAINT.counts, { invited: 5, received: 2, declined: 1, chases: 7 });
  assert.strictEqual(pk.PAINT.statusLabel, 'Waiting on you');
  assert.strictEqual(pk.PLAST.gates[0].state, 'wait');
  assert.strictEqual(pk.FLOOR.gates[1].state, 'pass');
  assert.strictEqual(pk.TILE.gates[2].state, 'pass');
  assert.strictEqual(data.jobs[0].waitingOnYou, 3);
});
test('timeline is aggregated and newest first', () => {
  const t = data.jobs[0].packages.find(p => p.tradeCode === 'PAINT').timeline;
  assert.ok(t.some(e => e.text === 'Quote requests sent (5)'));
  for (let i = 1; i < t.length; i++) assert.ok(t[i - 1].at >= t[i].at);
});
test('feedback: own package accepted, formula neutralised, Tam notified', () => {
  const r = call(ctx, { action: 'feedback', token, packageId: 'WQ-DEMO-0002-TILE', rating: 5, comment: '=HYPERLINK("x")' });
  assert.ok(r.ok);
  const row = sheets.P_Feedback.grid[4];
  assert.strictEqual(row[0], 'FB-0001');
  assert.ok(String(row[7]).startsWith("'="));
  assert.ok(ctx.__mail.some(m => /Client feedback/.test(m.subject)));
});
test('feedback on another client\'s package refused', () => {
  assert.ok(!call(ctx, { action: 'feedback', token, packageId: 'WQ-DEMO-0003-PAINT', rating: 1 }).ok);
});
test('reply to own question logs reply and marks original', () => {
  const r = call(ctx, { action: 'reply', token, updateId: 'UPD-0003', text: 'No after-hours needed. Normal hours 7am-3pm.' });
  assert.ok(r.ok);
  const g = sheets.P_Updates.grid;
  assert.strictEqual(g[11][0], 'UPD-0008');
  assert.strictEqual(g[11][4], 'Client reply');
  assert.strictEqual(g[6][7], 'Client replied');
});
test('approve scope resolves gate', () => {
  assert.ok(call(ctx, { action: 'reply', token, updateId: 'UPD-0004', approve: true }).ok);
  const d2 = call(ctx, { action: 'data', token });
  const plast = d2.jobs[0].packages.find(p => p.tradeCode === 'PLAST');
  assert.strictEqual(plast.gates[0].state, 'open');
  assert.strictEqual(plast.openActions.length, 0);
});
test('reply to another client\'s update refused', () => {
  assert.ok(!call(ctx, { action: 'reply', token, updateId: 'UPD-0006', text: 'hi' }).ok);
});
test('access pulled when Active set to N', () => {
  sheets.P_Users.grid[4][3] = 'N';
  assert.strictEqual(call(ctx, { action: 'data', token }).code, 'AUTH');
  sheets.P_Users.grid[4][3] = 'Y';
});
test('logout kills the session', () => {
  const t2 = signIn(ctx, 'estimator@demobuilder.example');
  assert.ok(call(ctx, { action: 'logout', token: t2 }).ok);
  assert.strictEqual(call(ctx, { action: 'data', token: t2 }).code, 'AUTH');
});
test('expired sessions cleaned up', () => {
  ctx.__props.set('sess:old', JSON.stringify({ e: 'a', exp: 1 }));
  ctx.__api.cleanupSessions();
  assert.ok(!ctx.__props.has('sess:old'));
});

const OK = obj => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(obj) }] }) });
const tiny = Buffer.from('hello pdf').toString('base64');
token = signIn(ctx, 'estimator@demobuilder.example'); // earlier test revoked the old session on purpose
test('scope (SOW) fields returned, dates formatted, no internal columns', () => {
  const d1 = call(ctx, { action: 'data', token });
  const paint = d1.jobs[0].packages.find(p => p.tradeCode === 'PAINT');
  assert.strictEqual(paint.scope.fields.length, 5);
  assert.ok(paint.scope.fields[0].value.includes('FS-01'));
  assert.strictEqual(paint.scope.fields[4].value, '2026-12-16');
});
test('subbie question shown with channel, raw wording and RFQ id never leak', () => {
  const d1 = call(ctx, { action: 'data', token });
  const s = JSON.stringify(d1);
  const q = d1.jobs[0].packages.find(p => p.tradeCode === 'PAINT').openActions.find(a => a.id === 'UPD-0007');
  assert.strictEqual(q.via, 'by email');
  ['SECRETRAW', 'RFQ-3', 'Charlie'].forEach(w => assert.ok(!s.includes(w), 'leaked ' + w));
});
test('scope change: own package logged as request, C_Packages untouched, Tam told', () => {
  const before = JSON.stringify(sheets.C_Packages.grid);
  const r = call(ctx, { action: 'scopeChange', token, packageId: 'WQ-DEMO-0001-PAINT', field: 'Clarifications / exclusions', text: 'Includes walls, ceilings, doors, frames AND existing breakout ceilings.', note: 'Missed the breakout' });
  assert.ok(r.ok, r.error);
  assert.strictEqual(JSON.stringify(sheets.C_Packages.grid), before);
  const row = sheets.P_Updates.grid.find(x => x[4] === 'Scope change request');
  assert.ok(row && row[12] === 'Clarifications / exclusions' && /breakout/.test(row[13]));
  assert.ok(ctx.__mail.some(m => /Scope change request/.test(m.subject) && /ALREADY gone out/.test(m.body)));
  const d1 = call(ctx, { action: 'data', token });
  assert.ok(d1.jobs[0].packages.find(p => p.tradeCode === 'PAINT').scope.fields[2].pending);
});
test('scope change: other field / other client refused', () => {
  assert.ok(!call(ctx, { action: 'scopeChange', token, packageId: 'WQ-DEMO-0001-PAINT', field: 'Fee ex-GST', text: '0' }).ok);
  assert.ok(!call(ctx, { action: 'scopeChange', token, packageId: 'WQ-DEMO-0003-PAINT', field: 'Doc revisions issued', text: 'x' }).ok);
});
test('checkReply: no key -> clear; with key -> unclear + tip', () => {
  assert.strictEqual(call(ctx, { action: 'checkReply', token, updateId: 'UPD-0007', text: 'maybe' }).verdict, 'clear');
  ctx.__props.set('ANTHROPIC_API_KEY', 'sk-test');
  ctx.__claudeReply = () => OK({ verdict: 'unclear', tip: 'Say yes or no for the existing ceilings.' });
  const r = call(ctx, { action: 'checkReply', token, updateId: 'UPD-0007', text: 'maybe' });
  assert.strictEqual(r.verdict, 'unclear'); assert.ok(/existing ceilings/.test(r.tip));
  const req = ctx.__claude[ctx.__claude.length - 1];
  assert.strictEqual(req.model, 'claude-opus-5-5'); assert.strictEqual(req.output_config.format.type, 'json_schema');
});
test('bad file type and oversize file refused, nothing logged', () => {
  const n = sheets.P_Updates.getLastRow();
  assert.ok(!call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'x', files: [{ name: 'a.exe', type: 'application/x-msdownload', data: tiny }] }).ok);
  const big = Buffer.alloc(9 * 1024 * 1024).toString('base64');
  assert.ok(!call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'x', files: [{ name: 'b.pdf', type: 'application/pdf', data: big }] }).ok);
  assert.strictEqual(sheets.P_Updates.getLastRow(), n);
});
test('answer with text + file + voice: saved to Drive, logged, formal draft on P_Outbox, voice not forwarded', () => {
  ctx.__claudeReply = (req) => OK({ email_body: 'Hi,\n\nYou asked whether existing ceilings in the breakout area are included.\n\n- Yes, repaint the existing breakout ceilings.\n\nPlease allow for this in your quote. This clarification forms part of the RFQ and is being shared with all invited subcontractors.\n\nKind regards,\nTam Le\nWeQuote\nquotes@wequote.com.au', needs_follow_up: false, follow_up: '', check_note: 'Clear yes.' });
  const r = call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'yep do them',
    files: [{ name: 'markup.pdf', type: 'application/pdf', data: tiny }], voice: { type: 'audio/webm;codecs=opus', data: tiny, transcript: 'yeah existing ceilings in breakout get painted too' } });
  assert.ok(r.ok, r.error);
  const ob = sheets.P_Outbox.grid[4];
  assert.strictEqual(ob[0], 'OUT-0001'); assert.strictEqual(ob[11], 'Draft - review');
  assert.ok(/markup\.pdf/.test(ob[9]) && !/voice/.test(ob[9]), 'attachments: ' + ob[9]);
  assert.ok(/Please allow for this/.test(ob[8]));
  const prompt = ctx.__claude[ctx.__claude.length - 1].messages[0].content;
  assert.ok(/SECRETRAW/.test(prompt) && /existing ceilings in breakout/.test(prompt), 'Claude sees subbie wording + voice transcript');
  assert.ok(ctx.__mail.some(m => /Client reply/.test(m.subject) && /OUT-0001/.test(m.body)));
  const reply = sheets.P_Updates.grid.find(x => x[10] === 'UPD-0007');
  assert.ok(/Voice note/.test(reply[5]) && /voice-note/.test(reply[11]));
  const d1 = call(ctx, { action: 'data', token });
  const paint = d1.jobs[0].packages.find(p => p.tradeCode === 'PAINT');
  assert.ok(!paint.openActions.some(a => a.id === 'UPD-0007'));
  assert.ok(paint.timeline.some(e => (e.files || []).some(f => /markup/.test(f))));
  assert.ok(!JSON.stringify(d1).includes('drive.google.com'), 'Drive links not sent to client');
});
test('vague answer flagged for follow-up instead of ready', () => {
  sheets.P_Updates.grid[10][7] = 'Open'; // reopen UPD-0007
  ctx.__claudeReply = () => OK({ email_body: 'Hi, ...', needs_follow_up: true, follow_up: 'Ask whether existing ceilings are included: yes or no?', check_note: 'Answer is vague.' });
  assert.ok(call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'not sure' }).ok);
  const ob = sheets.P_Outbox.grid[5];
  assert.strictEqual(ob[11], 'Needs client follow-up'); assert.ok(/yes or no/.test(ob[14]));
});
test('Claude failure falls back to template draft', () => {
  sheets.P_Updates.grid[10][7] = 'Open';
  ctx.__claudeReply = () => ({ getResponseCode: () => 529, getContentText: () => 'overloaded' });
  assert.ok(call(ctx, { action: 'reply', token, updateId: 'UPD-0007', text: 'Yes, include them.' }).ok);
  const ob = sheets.P_Outbox.grid[6];
  assert.ok(/Builder's response:\nYes, include them\./.test(ob[8]) && /template/.test(ob[10]));
});
test('outbox recipients: invited only, no declined, no do-not-contact, asker-only works', () => {
  const all = ctx.__api.outboxRecipients_({ 'Package ID': 'WQ-DEMO-0001-PAINT', 'Send to': 'All invited (not declined)' }).map(r => r.email).sort();
  assert.strictEqual(JSON.stringify(all), JSON.stringify(['sub1@painters.example', 'sub2@painters.example', 'sub3@painters.example']));
  const one = ctx.__api.outboxRecipients_({ 'Package ID': 'WQ-DEMO-0001-PAINT', 'Send to': 'Asker only', 'Question update ID': 'UPD-0007' }).map(r => r.email);
  assert.strictEqual(JSON.stringify(one), JSON.stringify(['sub3@painters.example']));
});

results.forEach(r => console.log(r[0], r[1]));
const failed = results.filter(r => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} passed`);

const demoIdx = process.argv.indexOf('--demo');
if (demoIdx > -1) {
  // fresh book, before the test writes, for the app's demo mode
  const s2 = sampleBook(); const c2 = makeContext(s2); addPortalTabs(s2, c2);
  const tk = signIn(c2, 'estimator@demobuilder.example');
  const demo = call(c2, { action: 'data', token: tk });
  fs.writeFileSync(process.argv[demoIdx + 1], 'window.WQ_DEMO = ' + JSON.stringify(demo, null, 1) + ';\n');
  console.log('demo data written');
}
process.exit(failed ? 1 : 0);
