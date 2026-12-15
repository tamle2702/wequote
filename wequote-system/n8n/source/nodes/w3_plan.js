const cfg = $('Config').first().json;
const today = todayISO();
if (!isWorkingDay(today, cfg.HOLIDAYS)) return [];
if (cfg.SHUTDOWN_FROM && cfg.SHUTDOWN_TO && today >= cfg.SHUTDOWN_FROM && today <= cfg.SHUTDOWN_TO) return [];
const t = parseTables($('Read sheet').first().json);
requireCols(t, 'D_RFQ_Log', ['RFQ ID','Package ID','Sub ID','Approved to send (Y)','Date sent','Quote due','Status','Chase action today','Reminder 1 sent','Reminder 2 sent','Email 3 sent','Final email sent','Gmail thread ID','Gmail message ID','Automation log']);
requireCols(t, 'B_Subcontractors', ['Sub ID','Company name','Contact name','Email','Phone','Consent status']);
const EMAIL = { 'SEND REMINDER 1': 'Reminder 1 sent', 'SEND REMINDER 2': 'Reminder 2 sent', 'SEND EMAIL 3': 'Email 3 sent', 'SEND FINAL EMAIL': 'Final email sent' };
const out = [], calls = [], noresp = [], flags = [], queued = [], dueSoon = [];
const tomorrow = addWorkingDays(today, 1, cfg.HOLIDAYS);
for (const r of t.D_RFQ_Log.rows) {
  const rfqId = str(r['RFQ ID']);
  if (!rfqId) continue;
  const status = str(r['Status']);
  const action = str(r['Chase action today']).toUpperCase();
  const ctx = rfqContext(t, r);
  const company = ctx.sub ? str(ctx.sub['Company name']) : str(r['Sub ID']);
  const due = serialToISO(r['Quote due']);
  if (str(r['Approved to send (Y)']).toUpperCase() === 'Y' && !str(r['Date sent']))
    flags.push(`${rfqId}: approved but not sent yet${/^W2 blocked/.test(str(r['Automation log'])) ? ' - ' + str(r['Automation log']) : ''}`);
  if (status === 'Will quote' && due && due <= tomorrow && due >= today)
    dueSoon.push(`${rfqId} (${company}${ctx.sub && str(ctx.sub['Phone']) ? ', ' + str(ctx.sub['Phone']) : ''}): said they'll quote, due ${shortDate(due)}`);
  if (status !== 'Invited' || !action) continue;
  const R = h => cell(t, 'D_RFQ_Log', h, r._row, '').range;
  if (action === 'MARK NO RESPONSE') { noresp.push({ rfqId, company, range: R('Status'), logRange: R('Automation log') }); continue; }
  if (action === 'CALL 1' || action === 'CALL 2') {
    calls.push(`${action}: ${company} - ${ctx.sub ? str(ctx.sub['Contact name']) || 'no contact name' : ''} - ${ctx.sub ? str(ctx.sub['Phone']) || 'no phone on file' : ''} - ${str(r['Package ID'])}, due ${shortDate(due)}. Then enter the date in "${action === 'CALL 1' ? 'Call 1 done' : 'Call 2 done'}".`);
    continue;
  }
  if (!EMAIL[action]) continue;
  const threadId = str(r['Gmail thread ID']);
  if (!threadId || !ctx.sub) { flags.push(`${rfqId}: ${action} due but ${!threadId ? 'no Gmail thread ID (was it sent by hand?)' : 'sub not found'} - send it by hand`); continue; }
  const test = isTestJob(cfg, ctx.jobNo);
  const realTo = str(ctx.sub['Email']);
  const to = test ? cfg.TEST_RECIPIENT : realTo;
  const hi = firstName(ctx.sub['Contact name']) ? `Hi ${firstName(ctx.sub['Contact name'])},` : 'Hi there,';
  const trade = ctx.pkg ? str(ctx.pkg['Trade']).toLowerCase() : 'trade';
  const proj = ctx.job ? str(ctx.job['Project name']).replace(/^SAMPLE - /, '') : str(r['Package ID']);
  const link = ctx.job ? str(ctx.job['Docs folder link']) : '';
  const closeDate = addWorkingDays(today, 2, cfg.HOLIDAYS);
  const TEXT = {
    'SEND REMINDER 1': `Just checking you got the quote request below for the ${trade} package at ${proj}. Quotes are due ${niceDate(due)}.\n\nIf it's not one for you, a quick "no thanks" is fine and I'll take you off this job.`,
    'SEND REMINDER 2': `Following up on the ${trade} quote for ${proj}, due ${niceDate(due)}. Are you able to price it? Just reply "yes" or "no" so I can plan around it.\n\nDocs and quote form: ${link}`,
    'SEND EMAIL 3': `Quotes for the ${trade} package at ${proj} close ${niceDate(due)}. I'd still like to include you. If you need more time or have a question on the scope, reply and let me know.`,
    'SEND FINAL EMAIL': `Last email from me on this one. If I don't hear back by ${niceDate(closeDate)} I'll close off your invite for the ${trade} package at ${proj}. No problem at all if the timing doesn't suit, and I'll keep you in mind for the next job.`,
  };
  let subject = 'Re: ' + subjectFor(ctx, r, due);
  if (test) subject = 'Re: [TEST - not a real RFQ] ' + subjectFor(ctx, r, due);
  const pre = test ? `TEST EMAIL (${action}). In live mode this would go to ${realTo || '(no email)'}.\n\n` : '';
  const body = pre + hi + '\n\n' + TEXT[action] + '\n\n' + signature(cfg) + footer(cfg, str(ctx.sub['Consent status'])) + `\nRef: ${rfqId}`;
  queued.push(`${action}: ${rfqId} (${company})`);
  out.push({ json: {
    kind: 'email', rfqId, action, threadId, to, test,
    raw: buildRaw({ fromName: `${cfg.SENDER_NAME} | WeQuote`, fromEmail: cfg.SENDER_EMAIL, to, subject, body, inReplyTo: str(r['Gmail message ID']), unsubscribeTo: cfg.SENDER_EMAIL }),
    sentRange: R(EMAIL[action]), logRange: R('Automation log'),
  } });
}
const updates = [];
for (const n of noresp) {
  updates.push({ range: n.range, values: [['No response']] });
  updates.push({ range: n.logRange, values: [[`W3 ${nowStamp()}: marked No response after final email`]] });
}
const sec = (title, arr) => arr.length ? `${title}\n${arr.map(x => '- ' + x).join('\n')}\n\n` : '';
const text = sec(`CALLS TODAY (${calls.length})`, calls) + sec(`CHECK-INS: due tomorrow or today (${dueSoon.length})`, dueSoon)
  + sec(`REMINDER EMAILS GOING OUT NOW (${queued.length}) - skipped automatically if the sub has already replied in the thread`, queued)
  + sec(`MARKED NO RESPONSE (${noresp.length})`, noresp.map(n => `${n.rfqId} (${n.company})`)) + sec(`NEEDS YOU (${flags.length})`, flags);
if (text) {
  const raw = buildRaw({ fromName: 'WeQuote bot', fromEmail: cfg.SENDER_EMAIL, to: cfg.NOTIFY_EMAIL,
    subject: `[WeQuote bot] Chasing ${shortDate(today)}: ${calls.length} call(s), ${queued.length} email(s)${flags.length ? ', ' + flags.length + ' to check' : ''}`,
    body: `Morning Tam,\n\n${text}Sheet: https://docs.google.com/spreadsheets/d/${cfg.SPREADSHEET_ID}`, });
  out.push({ json: { kind: 'digest', raw, hasUpdates: updates.length > 0, body: { valueInputOption: 'USER_ENTERED', data: updates } } });
}
return out;
