const cfg = $('Config').first().json;
const t = parseTables($('Read sheet').first().json);
requireCols(t, 'D_RFQ_Log', ['RFQ ID','Package ID','Sub ID','Approved to send (Y)','Date sent','Quote due','Status','Quote file / email link','Gmail thread ID','Gmail message ID','Automation log']);
requireCols(t, 'B_Subcontractors', ['Sub ID','Company name','Contact name','Email','Consent status','Do not contact','Ready to invite']);
requireCols(t, 'C_Packages', ['Package ID','Job no.','Trade','Status','RFQ due date']);
requireCols(t, 'C_Jobs', ['Job no.','Project name','Suburb','Docs folder link']);
const today = todayISO();
const out = [];
let sends = 0;
for (const r of t.D_RFQ_Log.rows) {
  const rfqId = str(r['RFQ ID']);
  if (!rfqId || str(r['Approved to send (Y)']).toUpperCase() !== 'Y') continue;
  if (str(r['Date sent']) || str(r['Gmail thread ID'])) continue;
  const ctx = rfqContext(t, r);
  const test = isTestJob(cfg, ctx.jobNo);
  const problems = [];
  if (!ctx.sub) problems.push('Sub ID not on B_Subcontractors');
  if (!ctx.pkg) problems.push('Package ID not on C_Packages');
  if (!ctx.job) problems.push('job not on C_Jobs');
  if (ctx.sub) {
    if (str(ctx.sub['Do not contact']).toUpperCase() === 'Y') problems.push('sub is Do not contact');
    if (/unsubscribed/i.test(str(ctx.sub['Consent status']))) problems.push('sub unsubscribed');
    if (!test && str(ctx.sub['Ready to invite']) !== 'YES') problems.push('sub not Ready to invite (consent or insurance)');
    if (!test && !validEmail(ctx.sub['Email'])) problems.push('sub has no valid email');
  }
  if (ctx.pkg && /cancel/i.test(str(ctx.pkg['Status']))) problems.push('package cancelled');
  const rowDue = serialToISO(r['Quote due']);
  const due = rowDue || (ctx.pkg ? serialToISO(ctx.pkg['RFQ due date']) : '');
  const minDue = addWorkingDays(today, cfg.MIN_WORKING_DAYS_TO_DUE, cfg.HOLIDAYS);
  if (!due) problems.push('no Quote due date (row or package RFQ due date)');
  else if (due < minDue) problems.push(`quote due ${due} is under ${cfg.MIN_WORKING_DAYS_TO_DUE} working days away`);
  else if (cfg.SHUTDOWN_FROM && cfg.SHUTDOWN_TO && due >= cfg.SHUTDOWN_FROM && due <= cfg.SHUTDOWN_TO) problems.push(`quote due ${due} falls in the Christmas shutdown (${cfg.SHUTDOWN_FROM} to ${cfg.SHUTDOWN_TO})`);
  const link = ctx.job ? str(ctx.job['Docs folder link']) : '';
  if (!/^https:\/\//i.test(link)) problems.push('job Docs folder link is not a https:// Drive link');
  const R = h => cell(t, 'D_RFQ_Log', h, r._row, '').range;
  if (problems.length) {
    const note = 'W2 blocked: ' + problems.join('; ');
    if (str(r['Automation log']) !== note) out.push({ json: { action: 'block', rfqId, logRange: R('Automation log'), note } });
    continue;
  }
  if (sends >= cfg.MAX_SENDS_PER_RUN) continue; // picked up next run
  sends++;
  const realTo = str(ctx.sub['Email']);
  const to = test ? cfg.TEST_RECIPIENT : realTo;
  const trade = str(ctx.pkg['Trade']).toLowerCase() || 'trade';
  const proj = str(ctx.job['Project name']).replace(/^SAMPLE - /, '');
  const suburb = str(ctx.job['Suburb']);
  let subject = subjectFor(ctx, r, due);
  if (test) subject = '[TEST - not a real RFQ] ' + subject;
  const hi = firstName(ctx.sub['Contact name']) ? `Hi ${firstName(ctx.sub['Contact name'])},` : 'Hi there,';
  const lines = [];
  if (test) lines.push(`TEST EMAIL. In live mode this would go to ${realTo || '(no email on file)'} at ${str(ctx.sub['Company name'])}.\n`);
  lines.push(hi, '',
    `We're pricing the ${trade} package for ${proj}${suburb ? ' in ' + suburb : ''} and would like ${str(ctx.sub['Company name']) || 'you'} to quote.`, '',
    `Quotes due: ${niceDate(due)}`,
    `Drawings, specs and quote form: ${link}`, '',
    'The quote form lists the scope and quantities. Filling it in, or sending your own quote that covers the same items, lets us compare quotes like for like.', '',
    tradeBrief(str(ctx.pkg['Trade code']) || str(r['Trade'])), '',
    BENCHMARK_LINE, '',
    'Could you reply to let me know if you\'ll be pricing it? A quick "no thanks" is fine too.', '',
    signature(cfg));
  const body = lines.join('\n') + footer(cfg, str(ctx.sub['Consent status'])) + `\nRef: ${rfqId}`;
  out.push({ json: {
    action: 'send', rfqId, test, to, subject, due, rowDueBlank: !rowDue,
    raw: buildRaw({ fromName: `${cfg.SENDER_NAME} | WeQuote`, fromEmail: cfg.SENDER_EMAIL, to, subject, body, unsubscribeTo: cfg.SENDER_EMAIL }),
    searchQ: `in:sent "${rfqId}" newer_than:60d`,
    ranges: { dateSent: R('Date sent'), status: R('Status'), due: R('Quote due'), link: R('Quote file / email link'), thread: R('Gmail thread ID'), msgid: R('Gmail message ID'), log: R('Automation log') },
  } });
}
return out;
