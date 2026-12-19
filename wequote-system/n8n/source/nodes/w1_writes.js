// W1: add the folder links, write the sheet, then build Tam's summary email and the draft reply to the builder
const cfg = $('Config').first().json;
const plan = $('Plan job').item.json;
const folder = $('Create job folder').item.json;
const rfq = $('Create RFQ docs folder').item.json;
const folderUrl = `https://drive.google.com/drive/folders/${folder.id}`;
const rfqUrl = `https://drive.google.com/drive/folders/${rfq.id}`;
const data = plan.data.concat([{ range: plan.docsFolderRange, values: [[rfqUrl]] }]);
const link = cfg.GMAIL_WEB + plan.threadId;
const lines = [
  `New job set up from email: ${plan.jobNo} - ${plan.project}${plan.suburb ? ', ' + plan.suburb : ''}`, '',
  plan.summary, '',
  `Builder: ${plan.builderName}`,
  `Quotes due to builder: ${plan.dueBuilder ? niceDate(plan.dueBuilder) + ` (${plan.wdToDue} working day${plan.wdToDue === 1 ? '' : 's'}, ${plan.tier || 'too tight'})` : 'not found'}`,
  `Subbie quotes due (RFQ due date): ${plan.rfqDue ? niceDate(plan.rfqDue) : 'blank - set by hand'}`,
  `Packages added (Status Not started): ${plan.pkgIds.length ? '\n- ' + plan.pkgIds.join('\n- ') : 'none'}`,
  `Attachments being saved to the job folder: ${plan.files.length ? plan.files.map(f => f.name).join(', ') : 'none'}`, '',
  `Job folder (internal): ${folderUrl}`,
  `RFQ docs folder (anyone with the link can view; this link goes in the RFQ emails): ${rfqUrl}`, '',
];
if (plan.flags.length) lines.push('NEEDS YOU', ...plan.flags.map(f => '- ' + f), '');
if (plan.questions.length) lines.push('Questions for the builder', ...plan.questions.map(q => '- ' + q), '');
lines.push('Next steps',
  '1. Check the C_Jobs and C_Packages rows (scope sheets, supply/install, exclusions, price type).',
  '2. Copy the drawings subbies need into the RFQ docs folder. Only what is in there is shared.',
  `3. ${plan.estEmail ? 'A reply to the builder is waiting in Gmail Drafts. Check the dates and send it.' : 'No builder email found, so no draft reply was made.'}`,
  '4. Pick subbies and add D_RFQ_Log rows; W2 sends once you type Y.', '',
  `Email: ${link}`, `Sheet: https://docs.google.com/spreadsheets/d/${cfg.SPREADSHEET_ID}`);
if (plan.waiting > 0) lines.push('', `${plan.waiting} more intake email(s) waiting; they'll be picked up on the next runs.`);
const notifyRaw = buildRaw({ fromName: 'WeQuote bot', fromEmail: cfg.SENDER_EMAIL, to: cfg.NOTIFY_EMAIL,
  subject: `[WeQuote bot] New job ${plan.jobNo}: ${plan.project}${plan.flags.length ? ' - ' + plan.flags.length + ' to check' : ''}`.slice(0, 180), body: lines.join('\n') });
let draftRaw = '';
if (plan.estEmail) {
  const tradeWords = plan.pkgIds.map(s => s.replace(/^.*\((.*)\)$/, '$1').toLowerCase());
  const tw = tradeWords.length > 1 ? tradeWords.slice(0, -1).join(', ') + ' and ' + tradeWords.slice(-1) : (tradeWords[0] || '[TAM: trades]');
  const body = [plan.hi, '',
    `Thanks for sending through the ${plan.project} ${plan.files.length ? 'docs' : 'details'}. We've set it up as job ${plan.jobNo} and will get ${tw} quotes moving.`, '',
    plan.dueBuilder ? `We'll have the levelled quotes back to you before ${niceDate(plan.dueBuilder)}.` : 'When do you need the quotes back by? [TAM: check before sending]',
    ...(plan.questions.length ? ['', 'A couple of quick questions so the subbies can price it properly:', ...plan.questions.map(q => '- ' + q)] : []),
    '', signature(cfg)].join('\n');
  draftRaw = buildRaw({ fromName: `${cfg.SENDER_NAME} | WeQuote`, fromEmail: cfg.SENDER_EMAIL, to: plan.estEmail,
    subject: /^re:/i.test(plan.subject) ? plan.subject : 'Re: ' + plan.subject.replace(/^fwd?:\s*/i, ''), inReplyTo: plan.rfcMessageId, body });
}
return { json: { body: { valueInputOption: 'USER_ENTERED', data }, notifyRaw, draftRaw, threadId: plan.threadId } };
