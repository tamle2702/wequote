// Fixed rules decide what changes. Claude only labels the email.
const cfg = $('Config').first().json;
const p = $('Parse email').item.json;
const res = $json;
let c = { category: 'other', confidence: 0, summary: 'Claude could not classify this email.', question_text: '', draft_reply: '' };
if (res.stop_reason !== 'refusal') {
  const tb = (res.content || []).find(b => b.type === 'text');
  try { if (tb) c = JSON.parse(tb.text); } catch (e) { c.summary = 'Classification was not valid JSON.'; }
}
const today = todayISO();
const unsubWords = /\b(unsubscribe|remove me|take me off|stop (emailing|sending)|do not (email|contact))\b/i.test(p.replyText);
if (unsubWords) c.category = 'unsubscribe';
const sure = c.confidence >= 0.7 || unsubWords;
const hasFile = p.attachments.length > 0;
const knownSender = p.subEmail && (p.fromAddr === p.subEmail.toLowerCase() || p.fromAddr.split('@')[1] === p.subEmail.toLowerCase().split('@')[1]);
const open = ['Invited', 'Will quote', ''].includes(p.status);
const data = [];
let newStatus = '', notify = '', draft = '';
const link = cfg.GMAIL_WEB + p.threadId;
if (c.category === 'unsubscribe') {
  newStatus = 'Unsubscribed';
  if (p.ranges.consent) data.push({ range: p.ranges.consent, values: [['Unsubscribed']] });
  if (p.ranges.dnc) data.push({ range: p.ranges.dnc, values: [['Y']] });
  notify = 'Unsubscribe request. I set Status = Unsubscribed and Do not contact = Y on the subcontractor. No more emails will go to them.';
} else if (!sure) {
  notify = `Not sure how to read this one (confidence ${c.confidence}). Nothing changed in the sheet.`;
} else if (c.category === 'quote_attached' || c.category === 'quote_in_body') {
  if (p.status !== 'Quote received') newStatus = 'Quote received';
  if (c.category === 'quote_attached' && !hasFile) notify = 'Says a quote is attached but I found no attachment. Check the email.';
  else if (c.category === 'quote_in_body') notify = 'Price is in the email body, not a quote form. Check it covers the scope before levelling.';
} else if (c.category === 'declined') {
  if (open) newStatus = 'Declined';
} else if (c.category === 'will_quote') {
  if (p.status === 'Invited') newStatus = 'Will quote';
} else if (c.category === 'question') {
  notify = `Question: ${c.question_text}\n\nA draft reply is waiting in Gmail Drafts in the same thread. Check and edit it, then send. Chasing emails pause while the thread has their reply.`;
  if (c.draft_reply) draft = buildRaw({ fromName: `${cfg.SENDER_NAME} | WeQuote`, fromEmail: cfg.SENDER_EMAIL, to: p.fromAddr,
    subject: /^re:/i.test(p.subject) ? p.subject : 'Re: ' + p.subject, inReplyTo: p.rfcMessageId,
    body: (firstName(p.contactName) ? `Hi ${firstName(p.contactName)},\n\n` : 'Hi,\n\n') + c.draft_reply + '\n\n' + signature(cfg) });
} else if (c.category === 'other') {
  notify = 'Reply that does not fit a category. Nothing changed in the sheet.';
}
if (!knownSender && c.category !== 'out_of_office') notify = (notify ? notify + '\n\n' : '') + `Note: sent from ${p.fromAddr}, not the address on file (${p.subEmail || 'none'}).`;
if (newStatus) data.push({ range: p.ranges.status, values: [[newStatus]] });
if (newStatus && newStatus !== 'Unsubscribed' && !p.responseDate) data.push({ range: p.ranges.response, values: [[today]] });
if (newStatus === 'Quote received') data.push({ range: p.ranges.link, values: [[link]] });
data.push({ range: p.ranges.log, values: [[`W4 ${nowStamp()}: ${c.category} (${c.confidence})${newStatus ? ' -> ' + newStatus : ''}. ${c.summary}`.slice(0, 480)]] });
const notifyRaw = notify ? buildRaw({ fromName: 'WeQuote bot', fromEmail: cfg.SENDER_EMAIL, to: cfg.NOTIFY_EMAIL,
  subject: `[WeQuote bot] ${c.category.replace(/_/g, ' ')}: ${p.company || p.fromAddr} - ${p.packageId}`,
  body: `${notify}\n\nRFQ: ${p.rfqId}\nFrom: ${p.fromHdr}\nSummary: ${c.summary}\nAttachments: ${p.attachments.map(a => a.name).join(', ') || 'none'}\nEmail: ${link}` }) : '';
return { json: { messageId: p.messageId, threadId: p.threadId, labelId: p.labelId, category: c.category, confidence: c.confidence, newStatus,
  body: { valueInputOption: 'USER_ENTERED', data }, notifyRaw, draftRaw: draft } };
