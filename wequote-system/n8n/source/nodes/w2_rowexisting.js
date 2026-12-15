const cfg = $('Config').first().json;
const p = $('Plan sends').item.json;
const found = $json.messages[0];
const data = [
  { range: p.ranges.dateSent, values: [[todayISO()]] },
  { range: p.ranges.status, values: [['Invited']] },
  { range: p.ranges.link, values: [[cfg.GMAIL_WEB + found.threadId]] },
  { range: p.ranges.thread, values: [[found.threadId]] },
  { range: p.ranges.log, values: [[`W2 ${nowStamp()}: email for this RFQ was already in Sent, recorded it instead of sending again. Check Date sent.`]] },
];
if (p.rowDueBlank) data.push({ range: p.ranges.due, values: [[p.due]] });
return { json: { rfqId: p.rfqId, body: { valueInputOption: 'USER_ENTERED', data } } };
