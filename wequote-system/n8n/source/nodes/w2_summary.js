const cfg = $('Config').first().json;
const rows = $('Row update (sent)').all().map(i => i.json);
const lines = rows.map(r => `- ${r.rfqId} -> ${r.to}${r.test ? ' (TEST)' : ''}`);
const body = `W2 sent ${rows.length} RFQ email(s) at ${nowStamp()}:\n\n${lines.join('\n')}\n\nD_RFQ_Log is updated (Date sent, Status = Invited). Chasing starts automatically on working day 2.`;
const raw = buildRaw({ fromName: 'WeQuote bot', fromEmail: cfg.SENDER_EMAIL, to: cfg.NOTIFY_EMAIL, subject: `[WeQuote bot] ${rows.length} RFQ(s) sent`, body });
return [{ json: { raw } }];
