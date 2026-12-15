// Keep only inbox messages that are replies in a known RFQ thread
const cfg = $('Config').first().json;
const labels = ($('Get labels').first().json.labels) || [];
const label = labels.find(l => l.name.toLowerCase() === cfg.PROCESSED_LABEL.toLowerCase());
if (!label) throw new Error(`Create a Gmail label called "${cfg.PROCESSED_LABEL}" in tam@wequote.com.au (Gmail > Settings > Labels > Create new label), then run again.`);
const t = parseTables($('Read sheet').first().json);
requireCols(t, 'D_RFQ_Log', ['RFQ ID','Package ID','Sub ID','Status','Response date','Quote due','Quote file / email link','Gmail thread ID','Automation log']);
const byThread = {};
for (const r of t.D_RFQ_Log.rows) if (str(r['Gmail thread ID'])) byThread[str(r['Gmail thread ID'])] = r;
const msgs = $('List new mail').first().json.messages || [];
const out = [];
for (const m of msgs) {
  const r = byThread[m.threadId];
  if (!r) continue;
  const ctx = rfqContext(t, r);
  const R = h => cell(t, 'D_RFQ_Log', h, r._row, '').range;
  const subRow = ctx.sub ? ctx.sub._row : null;
  out.push({ json: {
    messageId: m.id, threadId: m.threadId, labelId: label.id,
    rfqId: str(r['RFQ ID']), packageId: str(r['Package ID']), subId: str(r['Sub ID']),
    status: str(r['Status']), responseDate: str(r['Response date']), due: serialToISO(r['Quote due']),
    company: ctx.sub ? str(ctx.sub['Company name']) : '', contactName: ctx.sub ? str(ctx.sub['Contact name']) : '', subEmail: ctx.sub ? str(ctx.sub['Email']) : '',
    trade: ctx.pkg ? str(ctx.pkg['Trade']) : '', project: ctx.job ? str(ctx.job['Project name']).replace(/^SAMPLE - /, '') : '',
    ranges: { status: R('Status'), response: R('Response date'), link: R('Quote file / email link'), log: R('Automation log'),
      consent: subRow ? cell(t, 'B_Subcontractors', 'Consent status', subRow, '').range : '',
      dnc: subRow ? cell(t, 'B_Subcontractors', 'Do not contact', subRow, '').range : '' },
  } });
}
return out;
