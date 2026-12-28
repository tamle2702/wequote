// W5: fixed rules turn what was read into Sheet rows. Prices are only taken from a WeQuote form or, flagged for checking, from a PDF.
const cfg = $('Config').first().json;
const f = $('Find quote').first().json;
const ran = n => { try { return $(n).first().json; } catch (e) { return null; } };
const files = ran('Quote files');
const choice = ran('Choose file');
const form = choice && choice.kind === 'form' ? ran('Read form') : null;
const ai = choice && choice.kind === 'pdf' ? ran('Read PDF with Claude') : null;
const today = todayISO();
const todayDMY = today.split('-').reverse().join('/');
const links = choice ? choice.files : [];
const mainLink = choice && choice.pick ? choice.pick.link : '';
const issues = [];
let e = { ref: '', price: '', valid: '', prog: '', excl: '', consent: 'N', notes: '' }, rates = [], how = '';
const num = v => (typeof v === 'number' && isFinite(v)) ? v : (typeof v === 'string' && /^\s*\$?[\d,]+(\.\d+)?\s*$/.test(v) ? Number(v.replace(/[$,\s]/g, '')) : null);
if (form && form.valueRanges) {
  const Q = (form.valueRanges[0] || {}).values || [], Dt = (form.valueRanges[1] || {}).values || [];
  const lab = {}; let subtotal = null;
  Q.forEach(r => { if (typeof r[1] === 'string' && !(r[1].trim() in lab)) lab[r[1].trim()] = r[2]; if (r[7] === 'Subtotal ex-GST') subtotal = num(r[8]); });
  const ref = str(lab['Quote reference']);
  const qd = lab['Date of quote'];
  const qdISO = serialToISO(qd) || today;
  if (ref && ref !== f.packageId) issues.push(`The form says quote reference ${ref}, not ${f.packageId}. Check it is the right form.`);
  if (subtotal === null || subtotal <= 0) issues.push('The form has no subtotal. Check the quote and enter the price by hand.');
  const consent = str(lab['OK for WeQuote to use your rates anonymously for pricing benchmarks?']) === 'Yes' ? 'Y' : 'N';
  const start = lab['Earliest start after award (days)'], dur = lab['Duration on site (working days)'];
  e = { ref: `Quote form ${qdISO.split('-').reverse().join('/')}`, price: subtotal && subtotal > 0 ? subtotal : '', valid: num(lab['Quote valid for (days)']) || '',
    prog: `Start ${str(start) || '?'} days after award; ${str(dur) || '?'} working days on site`, excl: str(lab['Exclusions and assumptions']).slice(0, 1000), consent,
    notes: `W5 ${todayDMY}: imported from the quote form. Check scope before setting Scope complete.` };
  const lines = Dt.slice(1).filter(l => typeof l[7] === 'number');
  lines.filter(l => num(l[12]) !== null && num(l[13]) === null).forEach(l => issues.push(`Line ${l[7]} (${str(l[9])}) has a quantity but no rate. Check for an exclusion.`));
  rates = lines.filter(l => num(l[14]) !== null).map(l => [f.packageId, f.subId, str(l[1]), str(l[2]), str(l[3]), str(l[4]), qdISO.split('-').reverse().join('/'),
    l[7], str(l[8]), str(l[9]), str(l[10]), str(l[11]), num(l[12]) === null ? '' : num(l[12]), num(l[13]) === null ? '' : num(l[13]), num(l[14]), consent === 'Y' ? 'Yes' : 'No', todayDMY]);
  how = `quote form, $${(subtotal || 0).toLocaleString('en-AU', { minimumFractionDigits: 2 })} ex-GST, ${rates.length} priced lines`;
} else if (choice && choice.kind === 'form') {
  issues.push('The spreadsheet could not be read as a WeQuote quote form. Enter the price by hand.');
  e.notes = `W5 ${todayDMY}: spreadsheet saved but not read. Enter the price by hand.`; how = 'spreadsheet saved, not read';
} else if (ai) {
  let c = null;
  if (ai.stop_reason !== 'refusal') { const tb = (ai.content || []).find(b => b.type === 'text'); try { if (tb) c = JSON.parse(tb.text); } catch (x) { } }
  if (!c || !c.is_quote) { issues.push('The PDF did not read as a quote. Check it and enter the price by hand.'); e.notes = `W5 ${todayDMY}: PDF saved, not read as a quote.`; how = 'PDF saved, not read'; }
  else {
    const exOk = c.total_ex_gst > 0 && c.gst_basis !== 'inc' && c.confidence >= 0.8;
    if (exOk) e.price = Math.round(c.total_ex_gst * 100) / 100;
    else issues.push(`AI could not read a clear ex-GST total (ex ${c.total_ex_gst || '-'}, inc ${c.total_inc_gst || '-'}, basis ${c.gst_basis}, confidence ${c.confidence}). Enter the price by hand.`);
    if (c.gst_basis === 'no_gst') issues.push('The quote says the business is not registered for GST. Compare on the same basis as the others.');
    e = { ...e, ref: [c.quote_ref, c.quote_date].filter(Boolean).join(' / ').slice(0, 100) || 'PDF quote', valid: c.validity_days || '', prog: str(c.programme).slice(0, 300), excl: str(c.exclusions).slice(0, 1000),
      notes: `W5 ${todayDMY}: price AI-read from PDF${exOk ? '' : ' (not filled)'} - CHECK against the PDF before levelling. ${str(c.summary)}`.slice(0, 480) };
    how = exOk ? `PDF, AI-read $${e.price.toLocaleString('en-AU', { minimumFractionDigits: 2 })} ex-GST (check it)` : 'PDF saved, price not clear';
  }
} else {
  const why = files && files.none ? files.reason : 'no PDF or quote form attached';
  issues.push(`Nothing to read (${why}). If the price is in the email, enter it by hand.`);
  e.notes = `W5 ${todayDMY}: ${why}. Enter the price by hand.`; how = why;
}
const r = f.eRow, C = f.eCols;
const data = [
  { range: `'E_Levelling'!${C.pkg}${r}`, values: [[f.packageId]] }, { range: `'E_Levelling'!${C.sub}${r}`, values: [[f.subId]] },
  { range: `'E_Levelling'!${C.ref}${r}`, values: [[e.ref]] }, { range: `'E_Levelling'!${C.price}${r}`, values: [[e.price]] },
  { range: `'E_Levelling'!${C.valid}${r}`, values: [[e.valid]] }, { range: `'E_Levelling'!${C.prog}${r}`, values: [[e.prog]] },
  { range: `'E_Levelling'!${C.excl}${r}`, values: [[e.excl]] }, { range: `'E_Levelling'!${C.consent}${r}`, values: [[e.consent]] },
  { range: `'E_Levelling'!${C.notes}${r}`, values: [[e.notes]] },
  { range: f.ranges.log, values: [[`W5 done ${nowStamp()}: ${how}${issues.length ? ' - ' + issues.length + ' to check' : ''}`.slice(0, 480)]] },
];
if (e.price !== '') data.push({ range: f.ranges.price, values: [[e.price]] });
if (mainLink) data.push({ range: f.ranges.link, values: [[mainLink]] });
if (rates.length) data.push({ range: `'E_Rates'!${f.rFirst}${f.rRow}:${f.rLast}${f.rRow + rates.length - 1}`, values: rates });
const link = cfg.GMAIL_WEB + f.threadId;
const body = [`Quote from ${f.company} for ${f.packageId} (${f.trade}, ${f.project}): ${how}.`, '',
  issues.length ? 'To check:\n' + issues.map(i => '- ' + i).join('\n') + '\n' : 'Nothing flagged. Still check the scope before levelling.\n',
  links.length ? 'Saved to the job folder:\n' + links.map(l => `- ${l.name}: ${l.link}`).join('\n') + '\n' : '',
  `Levelling row: E_Levelling row ${r}`, `Email thread: ${link}`, f.others ? `\n${f.others} more quote(s) waiting; the next run picks them up.` : ''].join('\n');
const notifyRaw = buildRaw({ fromName: 'WeQuote bot', fromEmail: cfg.SENDER_EMAIL, to: cfg.NOTIFY_EMAIL,
  subject: `[WeQuote bot] Quote in: ${f.company} - ${f.packageId}${issues.length ? ' (' + issues.length + ' to check)' : ''}`, body });
return [{ json: { body: { valueInputOption: 'USER_ENTERED', data }, notifyRaw, how, issues } }];
