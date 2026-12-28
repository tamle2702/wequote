// Builds the n8n workflow JSON files. Usage: node build.js <outDir> [--test <mockBaseUrl>]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const outDir = process.argv[2];
const TEST = process.argv[3] === '--test' ? process.argv[4] : null;
const lib = fs.readFileSync(path.join(__dirname, 'lib.js'), 'utf8');
const src = f => fs.readFileSync(path.join(__dirname, 'nodes', f), 'utf8');
const uid = s => crypto.createHash('md5').update(s).digest('hex').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');

function wf(name, nodes, edges, extraSettings = {}) {
  const connections = {};
  for (const [from, to, outIdx = 0] of edges) {
    connections[from] = connections[from] || { main: [] };
    while (connections[from].main.length <= outIdx) connections[from].main.push([]);
    connections[from].main[outIdx].push({ node: to, type: 'main', index: 0 });
  }
  return { name, nodes, connections, active: false, pinData: {},
    settings: { executionOrder: 'v1', timezone: 'Australia/Melbourne', saveManualExecutions: true, ...extraSettings },
    meta: { templateCredsSetupCompleted: false }, tags: [] };
}
let px = 0;
const pos = (x, y) => [x * 240, y * 200];
function config(x, y) {
  let code = src('config.js');
  if (TEST) code = code.replace("'https://sheets.googleapis.com/v4'", `'${TEST}/sheets'`).replace("'https://gmail.googleapis.com/gmail/v1'", `'${TEST}/gmail'`)
    .replace("'https://www.googleapis.com/drive/v3'", `'${TEST}/drive'`).replace("'https://www.googleapis.com/upload/drive/v3'", `'${TEST}/upload/drive'`)
    .replace(/JOBS_PARENT_FOLDER_ID: '[^']*'/, "JOBS_PARENT_FOLDER_ID: 'PARENT123'");
  return { id: uid('Config' + x), name: 'Config', type: 'n8n-nodes-base.code', typeVersion: 2, position: pos(x, y), parameters: { jsCode: code } };
}
function code(name, file, x, y, each = false) {
  const p = { jsCode: lib + '\n' + src(file) };
  if (each) p.mode = 'runOnceForEachItem';
  return { id: uid(name + file), name, type: 'n8n-nodes-base.code', typeVersion: 2, position: pos(x, y), parameters: p };
}
const CRED = {
  sheets: { authentication: 'predefinedCredentialType', nodeCredentialType: 'googleSheetsOAuth2Api', cred: { googleSheetsOAuth2Api: { id: 'REPLACE', name: 'Google Sheets (tam@wequote.com.au)' } } },
  gmail: { authentication: 'predefinedCredentialType', nodeCredentialType: 'gmailOAuth2', cred: { gmailOAuth2: { id: 'REPLACE', name: 'Gmail (tam@wequote.com.au)' } } },
  drive: { authentication: 'predefinedCredentialType', nodeCredentialType: 'googleDriveOAuth2Api', cred: { googleDriveOAuth2Api: { id: 'REPLACE', name: 'Google Drive (tam@wequote.com.au)' } } },
  anthropic: { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', cred: { httpHeaderAuth: { id: 'REPLACE', name: 'Anthropic API key' } } },
};
function http(name, { method = 'GET', url, query, body, headers, cred, retry, onError, binary, fullResponse }, x, y) {
  const c = CRED[cred];
  const p = { method, url, options: {} };
  if (TEST) { p.authentication = 'none'; } else {
    p.authentication = c.authentication;
    if (c.nodeCredentialType) p.nodeCredentialType = c.nodeCredentialType;
    if (c.genericAuthType) p.genericAuthType = c.genericAuthType;
  }
  if (query) { p.sendQuery = true; p.queryParameters = { parameters: Object.entries(query).map(([name, value]) => ({ name, value })) }; }
  if (headers) { p.sendHeaders = true; p.headerParameters = { parameters: Object.entries(headers).map(([name, value]) => ({ name, value })) }; }
  if (body) { p.sendBody = true; p.specifyBody = 'json'; p.jsonBody = body; }
  if (binary) { p.sendBody = true; p.contentType = 'binaryData'; p.inputDataFieldName = 'data'; }
  if (fullResponse) p.options.response = { response: { fullResponse: true } };
  const n = { id: uid(name + url), name, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, position: pos(x, y), parameters: p };
  if (!TEST) n.credentials = c.cred;
  if (retry) { n.retryOnFail = true; n.maxTries = 3; n.waitBetweenTries = 5000; }
  if (onError) n.onError = onError;
  return n;
}
function cron(name, expr, x, y) {
  return { id: uid(name + expr), name, type: 'n8n-nodes-base.scheduleTrigger', typeVersion: 1.2, position: pos(x, y),
    parameters: { rule: { interval: [{ field: 'cronExpression', expression: expr }] } } };
}
const manual = (x, y) => ({ id: uid('manual' + x + y), name: 'Run now (manual)', type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, position: pos(x, y), parameters: {} });
function iff(name, left, op, right, x, y) {
  const operator = op === 'num0' ? { type: 'number', operation: 'equals' } : op === 'true' ? { type: 'boolean', operation: 'true', singleValue: true } : op === 'false' ? { type: 'boolean', operation: 'false', singleValue: true } : op === 'notEmpty' ? { type: 'string', operation: 'notEmpty', singleValue: true } : { type: 'string', operation: 'equals' };
  const cond = { id: uid(name + left), leftValue: left, operator };
  if (op === 'num0') cond.rightValue = 0; else if (op === 'equals') cond.rightValue = right;
  return { id: uid(name), name, type: 'n8n-nodes-base.if', typeVersion: 2.2, position: pos(x, y),
    parameters: { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [cond], combinator: 'and' }, options: {} } };
}
const C = "$('Config').first().json";
const SHEET_URL = `={{ ${C}.SHEETS_BASE }}/spreadsheets/{{ ${C}.SPREADSHEET_ID }}/values:batchGet?ranges=D_RFQ_Log!A4:AZ1004&ranges=B_Subcontractors!A4:AZ1004&ranges=C_Packages!A4:AZ1004&ranges=C_Jobs!A4:AZ1004&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`;
const WRITE_URL = `={{ ${C}.SHEETS_BASE }}/spreadsheets/{{ ${C}.SPREADSHEET_ID }}/values:batchUpdate`;
const SEND_URL = `={{ ${C}.GMAIL_BASE }}/users/me/messages/send`;
const readSheet = (x, y) => http('Read sheet', { url: SHEET_URL, cred: 'sheets', retry: true }, x, y);
const write = (name, x, y) => http(name, { method: 'POST', url: WRITE_URL, body: '={{ JSON.stringify($json.body) }}', cred: 'sheets', retry: true }, x, y);
const send = (name, rawExpr, x, y, thread) => http(name, { method: 'POST', url: SEND_URL, cred: 'gmail',
  body: thread ? `={{ JSON.stringify({ raw: ${rawExpr}, threadId: ${thread} }) }}` : `={{ JSON.stringify({ raw: ${rawExpr} }) }}` }, x, y);

// ---------- W1 ----------
const W1_SHEET_URL = `={{ ${C}.SHEETS_BASE }}/spreadsheets/{{ ${C}.SPREADSHEET_ID }}/values:batchGet?ranges=C_Jobs!A4:AZ1004&ranges=C_Packages!A4:AZ1004&ranges=C_Docs!A4:AZ1004&ranges=A_Builders!A4:AZ1004&ranges=Lists!A4:B80&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`;
const gmailTrigger = (x, y) => ({ id: uid('w1gmailtrigger'), name: 'New email labelled wq-new-job', type: 'n8n-nodes-base.gmailTrigger', typeVersion: 1.2, position: pos(x, y),
  parameters: { pollTimes: { item: [{ mode: 'everyX', value: 5, unit: 'minutes' }] }, simple: true, filters: { q: 'label:wq-new-job -label:wq-intake-done' }, options: {} },
  credentials: { gmailOAuth2: { id: 'REPLACE', name: 'Gmail (tam@wequote.com.au)' } } });
const DRV = `{{ ${C}.DRIVE_BASE }}`;
const w1nodes = [
  manual(0, 1), config(1, 0), http('Read sheet', { url: W1_SHEET_URL, cred: 'sheets', retry: true }, 2, 0),
  http('Get labels', { url: `={{ ${C}.GMAIL_BASE }}/users/me/labels`, cred: 'gmail', retry: true }, 3, 0),
  http('List intake mail', { url: `={{ ${C}.GMAIL_BASE }}/users/me/messages`, query: { q: `=label:{{ ${C}.INTAKE_LABEL }} -label:{{ ${C}.INTAKE_DONE_LABEL }} newer_than:30d`, maxResults: '20' }, cred: 'gmail', retry: true }, 4, 0),
  code('Pick email', 'w1_pick.js', 5, 0),
  http('Get message', { url: `={{ ${C}.GMAIL_BASE }}/users/me/messages/{{ $json.messageId }}`, query: { format: 'full' }, cred: 'gmail', retry: true }, 6, 0),
  code('Parse email', 'w1_parse.js', 7, 0),
  http('Extract with Claude', { method: 'POST', url: TEST ? `${TEST}/anthropic/v1/messages` : 'https://api.anthropic.com/v1/messages', body: '={{ JSON.stringify($json.claudeBody) }}', cred: 'anthropic', retry: true,
    headers: { 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01' } }, 8, 0),
  code('Plan job', 'w1_plan.js', 9, 0),
  iff('Create job?', '={{ $json.action }}', 'equals', 'create', 10, 0),
  http('Create job folder', { method: 'POST', url: `=${DRV}/files`, query: { supportsAllDrives: 'true', fields: 'id,webViewLink' }, cred: 'drive', retry: true,
    body: `={{ JSON.stringify({ name: $json.folderName, mimeType: 'application/vnd.google-apps.folder', parents: [${C}.JOBS_PARENT_FOLDER_ID] }) }}` }, 11, -0.5),
  http('Create RFQ docs folder', { method: 'POST', url: `=${DRV}/files`, query: { supportsAllDrives: 'true', fields: 'id,webViewLink' }, cred: 'drive', retry: true,
    body: `={{ JSON.stringify({ name: 'RFQ docs (shared with subbies) - ' + $('Plan job').item.json.jobNo, mimeType: 'application/vnd.google-apps.folder', parents: [$json.id] }) }}` }, 12, -0.5),
  http('Share RFQ docs folder (view link)', { method: 'POST', url: `=${DRV}/files/{{ $json.id }}/permissions`, query: { supportsAllDrives: 'true' }, cred: 'drive', retry: true,
    body: `={{ JSON.stringify({ type: 'anyone', role: 'reader', allowFileDiscovery: false }) }}` }, 13, -0.5),
  code('Sheet rows + emails', 'w1_writes.js', 14, -1), write('Write job rows', 15, -1),
  http('Mark email done', { method: 'POST', url: `={{ ${C}.GMAIL_BASE }}/users/me/messages/{{ $('Plan job').item.json.messageId }}/modify`, body: "={{ JSON.stringify({ addLabelIds: [$('Plan job').item.json.doneLabelId] }) }}", cred: 'gmail', retry: true }, 16, -1),
  send('Email Tam new job', "$('Sheet rows + emails').item.json.notifyRaw", 17, -1),
  iff('Draft for builder?', "={{ $('Sheet rows + emails').item.json.draftRaw }}", 'notEmpty', null, 18, -1),
  http('Create builder draft', { method: 'POST', url: `={{ ${C}.GMAIL_BASE }}/users/me/drafts`, body: "={{ JSON.stringify({ message: { raw: $('Sheet rows + emails').item.json.draftRaw, threadId: $('Sheet rows + emails').item.json.threadId } }) }}", cred: 'gmail' }, 19, -1),
  code('Attachment list', 'w1_files.js', 14, 0.2),
  http('Get attachment', { url: `={{ ${C}.GMAIL_BASE }}/users/me/messages/{{ $json.messageId }}/attachments/{{ $json.attachmentId }}`, cred: 'gmail', retry: true }, 15, 0.2),
  http('Start upload', { method: 'POST', url: `={{ ${C}.DRIVE_UPLOAD_BASE }}/files`, query: { uploadType: 'resumable', supportsAllDrives: 'true' }, cred: 'drive', retry: true, fullResponse: true,
    body: "={{ JSON.stringify($('Attachment list').item.json.meta) }}" }, 16, 0.2),
  code('To file', 'w1_binary.js', 17, 0.2, true),
  http('Upload file', { method: 'PUT', url: '={{ $json.uploadUrl }}', cred: 'drive', binary: true, retry: true }, 18, 0.2),
  code('Doc link', 'w1_doclink.js', 19, 0.2, true), write('Write doc link', 20, 0.2),
  http('Mark email done (no job)', { method: 'POST', url: `={{ ${C}.GMAIL_BASE }}/users/me/messages/{{ $json.messageId }}/modify`, body: '={{ JSON.stringify({ addLabelIds: [$json.doneLabelId] }) }}', cred: 'gmail', retry: true }, 11, 1),
  send('Email Tam (no job)', "$('Plan job').item.json.notifyRaw", 12, 1),
];
const w1edges = [
  ['Run now (manual)', 'Config'], ['Config', 'Read sheet'], ['Read sheet', 'Get labels'], ['Get labels', 'List intake mail'], ['List intake mail', 'Pick email'],
  ['Pick email', 'Get message'], ['Get message', 'Parse email'], ['Parse email', 'Extract with Claude'], ['Extract with Claude', 'Plan job'], ['Plan job', 'Create job?'],
  ['Create job?', 'Create job folder', 0], ['Create job?', 'Mark email done (no job)', 1], ['Mark email done (no job)', 'Email Tam (no job)'],
  ['Create job folder', 'Create RFQ docs folder'], ['Create RFQ docs folder', 'Share RFQ docs folder (view link)'],
  ['Share RFQ docs folder (view link)', 'Sheet rows + emails'], ['Sheet rows + emails', 'Write job rows'], ['Write job rows', 'Mark email done'], ['Mark email done', 'Email Tam new job'],
  ['Email Tam new job', 'Draft for builder?'], ['Draft for builder?', 'Create builder draft', 0],
  ['Share RFQ docs folder (view link)', 'Attachment list'], ['Attachment list', 'Get attachment'], ['Get attachment', 'Start upload'], ['Start upload', 'To file'],
  ['To file', 'Upload file'], ['Upload file', 'Doc link'], ['Doc link', 'Write doc link'],
];
if (!TEST) { w1nodes.unshift(gmailTrigger(0, 0)); w1edges.unshift(['New email labelled wq-new-job', 'Config']); }
const w1 = wf('WeQuote W1 - New job intake (email)', w1nodes, w1edges);

// ---------- W2 ----------
const w2 = wf('WeQuote W2 - Send approved RFQs', [
  cron('Every hour 8:05-16:05 weekdays', '5 8-16 * * 1-5', 0, 0), manual(0, 1), config(1, 0), readSheet(2, 0),
  code('Plan sends', 'w2_plan.js', 3, 0),
  iff('Send or block?', '={{ $json.action }}', 'equals', 'send', 4, 0),
  http('Already sent?', { url: `={{ ${C}.GMAIL_BASE }}/users/me/messages`, query: { q: '={{ $json.searchQ }}', maxResults: '5' }, cred: 'gmail', retry: true }, 5, 0),
  iff('Not sent before?', '={{ ($json.messages || []).length }}', 'num0', 0, 6, 0),
  send('Send RFQ', "$('Plan sends').item.json.raw", 7, -0.5),
  http('Get Message-ID', { url: `={{ ${C}.GMAIL_BASE }}/users/me/messages/{{ $json.id }}`, query: { format: 'metadata', metadataHeaders: 'Message-ID' }, cred: 'gmail', retry: true }, 8, -0.5),
  code('Row update (sent)', 'w2_rowsent.js', 9, -0.5, true), write('Write sent row', 10, -0.5),
  code('Summary email', 'w2_summary.js', 11, -0.5), send('Email Tam summary', '$json.raw', 12, -0.5),
  code('Row update (found in Sent)', 'w2_rowexisting.js', 7, 0.8, true), write('Write found row', 8, 0.8),
  code('Row update (blocked)', 'w2_blocked.js', 5, 1.5), write('Write blocked notes', 6, 1.5),
], [
  ['Every hour 8:05-16:05 weekdays', 'Config'], ['Run now (manual)', 'Config'], ['Config', 'Read sheet'], ['Read sheet', 'Plan sends'],
  ['Plan sends', 'Send or block?'], ['Send or block?', 'Already sent?', 0], ['Send or block?', 'Row update (blocked)', 1],
  ['Already sent?', 'Not sent before?'], ['Not sent before?', 'Send RFQ', 0], ['Not sent before?', 'Row update (found in Sent)', 1],
  ['Send RFQ', 'Get Message-ID'], ['Get Message-ID', 'Row update (sent)'], ['Row update (sent)', 'Write sent row'],
  ['Write sent row', 'Summary email'], ['Summary email', 'Email Tam summary'],
  ['Row update (found in Sent)', 'Write found row'], ['Row update (blocked)', 'Write blocked notes'],
]);
// Summary must run once after all rows: make it run once for all items (default mode) - it reads Row update (sent).all()

// ---------- W3 ----------
const w3 = wf('WeQuote W3 - Daily chasing (8:00 working days)', [
  cron('8:00 weekdays', '0 8 * * 1-5', 0, 0), manual(0, 1), config(1, 0), readSheet(2, 0),
  code('Plan chase', 'w3_plan.js', 3, 0),
  iff('Reminder or digest?', '={{ $json.kind }}', 'equals', 'email', 4, 0),
  http('Get thread', { url: `={{ ${C}.GMAIL_BASE }}/users/me/threads/{{ $json.threadId }}`, query: { format: 'metadata', metadataHeaders: 'From' }, cred: 'gmail', retry: true }, 5, -0.5),
  code('Reply check', 'w3_replycheck.js', 6, -0.5, true),
  iff('No reply yet?', '={{ $json.replied }}', 'false', null, 7, -0.5),
  send('Send reminder', "$('Reply check').item.json.raw", 8, -1, "$('Reply check').item.json.threadId"),
  code('Row update (sent)', 'w3_rowsent.js', 9, -1, true), write('Write reminder sent', 10, -1),
  code('Row update (skipped)', 'w3_rowskipped.js', 8, 0, true), write('Write skipped note', 9, 0),
  send('Email Tam digest', '$json.raw', 5, 1),
  iff('Any No response marks?', "={{ $('Plan chase').item.json.hasUpdates }}", 'true', null, 6, 1),
  http('Write No response', { method: 'POST', url: WRITE_URL, body: "={{ JSON.stringify($('Plan chase').item.json.body) }}", cred: 'sheets', retry: true }, 7, 1),
], [
  ['8:00 weekdays', 'Config'], ['Run now (manual)', 'Config'], ['Config', 'Read sheet'], ['Read sheet', 'Plan chase'],
  ['Plan chase', 'Reminder or digest?'], ['Reminder or digest?', 'Get thread', 0], ['Reminder or digest?', 'Email Tam digest', 1],
  ['Get thread', 'Reply check'], ['Reply check', 'No reply yet?'], ['No reply yet?', 'Send reminder', 0], ['No reply yet?', 'Row update (skipped)', 1],
  ['Send reminder', 'Row update (sent)'], ['Row update (sent)', 'Write reminder sent'], ['Row update (skipped)', 'Write skipped note'],
  ['Email Tam digest', 'Any No response marks?'], ['Any No response marks?', 'Write No response', 0],
]);

// ---------- W4 ----------
const ANTHROPIC_URL = TEST ? `${TEST}/anthropic/v1/messages` : 'https://api.anthropic.com/v1/messages';
const w4 = wf('WeQuote W4 - Sort RFQ replies (every 15 min)', [
  cron('Every 15 min 7:00-18:45 weekdays', '*/15 7-18 * * 1-5', 0, 0), manual(0, 1), config(1, 0), readSheet(2, 0),
  http('Get labels', { url: `={{ ${C}.GMAIL_BASE }}/users/me/labels`, cred: 'gmail', retry: true }, 3, 0),
  http('List new mail', { url: `={{ ${C}.GMAIL_BASE }}/users/me/messages`, query: { q: `=in:inbox -from:me newer_than:3d -label:{{ ${C}.PROCESSED_LABEL }}`, maxResults: '50' }, cred: 'gmail', retry: true }, 4, 0),
  code('Match replies', 'w4_match.js', 5, 0),
  http('Get message', { url: `={{ ${C}.GMAIL_BASE }}/users/me/messages/{{ $json.messageId }}`, query: { format: 'full' }, cred: 'gmail', retry: true }, 6, 0),
  code('Parse email', 'w4_parse.js', 7, 0, true),
  http('Classify with Claude', { method: 'POST', url: ANTHROPIC_URL, body: '={{ JSON.stringify($json.claudeBody) }}', cred: 'anthropic', retry: true,
    headers: { 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01' } }, 8, 0),
  code('Decide', 'w4_decide.js', 9, 0, true),
  write('Update sheet', 10, 0),
  http('Mark processed', { method: 'POST', url: `={{ ${C}.GMAIL_BASE }}/users/me/messages/{{ $('Decide').item.json.messageId }}/modify`, body: "={{ JSON.stringify({ addLabelIds: [$('Decide').item.json.labelId] }) }}", cred: 'gmail', retry: true }, 11, 0),
  iff('Tell Tam?', "={{ $('Decide').item.json.notifyRaw }}", 'notEmpty', null, 12, -0.5),
  send('Email Tam', "$('Decide').item.json.notifyRaw", 13, -0.5),
  iff('Draft reply?', "={{ $('Decide').item.json.draftRaw }}", 'notEmpty', null, 12, 0.7),
  http('Create Gmail draft', { method: 'POST', url: `={{ ${C}.GMAIL_BASE }}/users/me/drafts`, body: "={{ JSON.stringify({ message: { raw: $('Decide').item.json.draftRaw, threadId: $('Decide').item.json.threadId } }) }}", cred: 'gmail' }, 13, 0.7),
], [
  ['Every 15 min 7:00-18:45 weekdays', 'Config'], ['Run now (manual)', 'Config'], ['Config', 'Read sheet'], ['Read sheet', 'Get labels'],
  ['Get labels', 'List new mail'], ['List new mail', 'Match replies'], ['Match replies', 'Get message'], ['Get message', 'Parse email'],
  ['Parse email', 'Classify with Claude'], ['Classify with Claude', 'Decide'], ['Decide', 'Update sheet'], ['Update sheet', 'Mark processed'],
  ['Mark processed', 'Tell Tam?'], ['Tell Tam?', 'Email Tam', 0], ['Mark processed', 'Draft reply?'], ['Draft reply?', 'Create Gmail draft', 0],
]);

// ---------- W5 ----------
const W5_SHEET_URL = `={{ ${C}.SHEETS_BASE }}/spreadsheets/{{ ${C}.SPREADSHEET_ID }}/values:batchGet?ranges=D_RFQ_Log!A4:AZ1004&ranges=B_Subcontractors!A4:AZ1004&ranges=C_Packages!A4:AZ1004&ranges=C_Jobs!A4:AZ1004&ranges=E_Levelling!A4:AZ1004&ranges=E_Rates!A4:AZ5004&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`;
const w5 = wf('WeQuote W5 - Save quotes and import prices (every 30 min)', [
  cron('Every 30 min 8:00-17:30 weekdays', '0,30 8-17 * * 1-5', 0, 0), manual(0, 1), config(1, 0),
  http('Read sheet', { url: W5_SHEET_URL, cred: 'sheets', retry: true }, 2, 0),
  code('Find quote', 'w5_find.js', 3, 0),
  http('Get thread', { url: `={{ ${C}.GMAIL_BASE }}/users/me/threads/{{ $json.threadId }}`, query: { format: 'full' }, cred: 'gmail', retry: true }, 4, 0),
  code('Quote files', 'w5_files.js', 5, 0),
  iff('Any files?', '={{ $json.none }}', 'false', null, 6, 0),
  http('Get attachment', { url: `={{ ${C}.GMAIL_BASE }}/users/me/messages/{{ $json.messageId }}/attachments/{{ $json.attachmentId }}`, cred: 'gmail', retry: true }, 7, -0.5),
  http('Start upload', { method: 'POST', url: `={{ ${C}.DRIVE_UPLOAD_BASE }}/files`, query: { uploadType: 'resumable', supportsAllDrives: 'true' }, cred: 'drive', retry: true, fullResponse: true,
    body: "={{ JSON.stringify($('Quote files').item.json.meta) }}" }, 8, -0.5),
  code('To file', 'w5_binary.js', 9, -0.5, true),
  http('Upload file', { method: 'PUT', url: '={{ $json.uploadUrl }}', cred: 'drive', binary: true, retry: true }, 10, -0.5),
  code('Choose file', 'w5_choose.js', 11, -0.5),
  iff('Quote form?', '={{ $json.kind }}', 'equals', 'form', 12, -0.5),
  http('Convert to Sheet', { method: 'POST', url: `=${DRV}/files/{{ $json.pick.fileId }}/copy`, query: { supportsAllDrives: 'true', fields: 'id' }, cred: 'drive', retry: true, onError: 'continueRegularOutput',
    body: "={{ JSON.stringify({ name: 'W5 temp - ' + $json.pick.meta.name, mimeType: 'application/vnd.google-apps.spreadsheet', parents: [$('Find quote').first().json.folderId] }) }}" }, 13, -1),
  http('Read form', { url: `={{ ${C}.SHEETS_BASE }}/spreadsheets/{{ $json.id }}/values:batchGet?ranges=Quote!A1:J120&ranges=Data!A1:P400&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`, cred: 'sheets', onError: 'continueRegularOutput' }, 14, -1),
  http('Delete temp copy', { method: 'DELETE', url: `=${DRV}/files/{{ $('Convert to Sheet').first().json.id }}`, query: { supportsAllDrives: 'true' }, cred: 'drive', onError: 'continueRegularOutput' }, 15, -1),
  iff('PDF?', '={{ $json.kind }}', 'equals', 'pdf', 13, 0),
  code('Build PDF request', 'w5_pdf.js', 14, -0.1),
  http('Read PDF with Claude', { method: 'POST', url: ANTHROPIC_URL, body: '={{ JSON.stringify($json.claudeBody) }}', cred: 'anthropic', retry: true, onError: 'continueRegularOutput',
    headers: { 'anthropic-version': '2023-06-01', 'anthropic-beta': 'server-side-fallback-2026-07-01' } }, 15, -0.1),
  code('Plan writes', 'w5_plan.js', 16, 0),
  write('Write sheet', 17, 0),
  send('Email Tam', "$('Plan writes').first().json.notifyRaw", 18, 0),
], [
  ['Every 30 min 8:00-17:30 weekdays', 'Config'], ['Run now (manual)', 'Config'], ['Config', 'Read sheet'], ['Read sheet', 'Find quote'],
  ['Find quote', 'Get thread'], ['Get thread', 'Quote files'], ['Quote files', 'Any files?'],
  ['Any files?', 'Get attachment', 0], ['Any files?', 'Plan writes', 1],
  ['Get attachment', 'Start upload'], ['Start upload', 'To file'], ['To file', 'Upload file'], ['Upload file', 'Choose file'],
  ['Choose file', 'Quote form?'], ['Quote form?', 'Convert to Sheet', 0], ['Quote form?', 'PDF?', 1],
  ['Convert to Sheet', 'Read form'], ['Read form', 'Delete temp copy'], ['Delete temp copy', 'Plan writes'],
  ['PDF?', 'Build PDF request', 0], ['PDF?', 'Plan writes', 1], ['Build PDF request', 'Read PDF with Claude'], ['Read PDF with Claude', 'Plan writes'],
  ['Plan writes', 'Write sheet'], ['Write sheet', 'Email Tam'],
]);

// ---------- Error alert ----------
const werr = wf('WeQuote - Error alert', [
  { id: uid('errtrig'), name: 'When a WeQuote workflow fails', type: 'n8n-nodes-base.errorTrigger', typeVersion: 1, position: pos(0, 0), parameters: {} },
  config(1, 0),
  code('Build alert', 'err_alert.js', 2, 0),
  send('Email Tam alert', '$json.raw', 3, 0),
], [['When a WeQuote workflow fails', 'Config'], ['Config', 'Build alert'], ['Build alert', 'Email Tam alert']]);

fs.mkdirSync(outDir, { recursive: true });
for (const [f, w] of [['W1_job_intake.json', w1], ['W2_send_RFQs.json', w2], ['W3_daily_chasing.json', w3], ['W4_sort_replies.json', w4], ['W5_save_quotes.json', w5], ['W0_error_alert.json', werr]])
  fs.writeFileSync(path.join(outDir, f), JSON.stringify(w, null, 2));
console.log('built', outDir, TEST ? '(TEST build)' : '');
