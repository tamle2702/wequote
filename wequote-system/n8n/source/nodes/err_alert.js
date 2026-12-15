const cfg = $('Config').first().json;
const e = $('When a WeQuote workflow fails').first().json;
const wfName = (e.workflow && e.workflow.name) || 'a workflow';
const ex = e.execution || {};
const body = `${wfName} failed at ${nowStamp()}.\n\nStep: ${ex.lastNodeExecuted || '?'}\nError: ${(ex.error && ex.error.message) || '?'}\nExecution: ${ex.url || ''}\n\nNothing is lost: rows that were not updated will be picked up on the next run. If it keeps failing, open the execution link above.`;
return [{ json: { raw: buildRaw({ fromName: 'WeQuote bot', fromEmail: cfg.SENDER_EMAIL, to: cfg.NOTIFY_EMAIL, subject: `[WeQuote bot] FAILED: ${wfName}`, body }) } }];
