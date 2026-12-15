// Runs once per sent (or already-sent) RFQ: sheet cells to write
const cfg = $('Config').first().json;
const p = $('Plan sends').item.json;
const sent = $('Send RFQ').item.json;
const threadId = sent.threadId;
const hdrs = ($json.payload && $json.payload.headers) || [];
const msgId = (hdrs.find(h => h.name.toLowerCase() === 'message-id') || {}).value || '';
const how = 'sent';
const today = todayISO();
const data = [
  { range: p.ranges.dateSent, values: [[today]] },
  { range: p.ranges.status, values: [['Invited']] },
  { range: p.ranges.link, values: [[cfg.GMAIL_WEB + threadId]] },
  { range: p.ranges.thread, values: [[threadId]] },
  { range: p.ranges.msgid, values: [[msgId]] },
  { range: p.ranges.log, values: [[`W2 ${nowStamp()}: ${how}${p.test ? ' (TEST to ' + p.to + ')' : ' to ' + p.to}`]] },
];
if (p.rowDueBlank) data.push({ range: p.ranges.due, values: [[p.due]] });
return { json: { rfqId: p.rfqId, to: p.to, test: p.test, how, body: { valueInputOption: 'USER_ENTERED', data } } };
