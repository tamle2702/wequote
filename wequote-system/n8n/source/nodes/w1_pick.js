// W1: pick ONE new intake email per run (job numbers are given out one at a time, so two emails never get the same number)
const cfg = $('Config').first().json;
const labels = ($('Get labels').first().json.labels || []);
const lab = n => (labels.find(l => l.name === n) || {}).id;
const intakeId = lab(cfg.INTAKE_LABEL), doneId = lab(cfg.INTAKE_DONE_LABEL);
if (!intakeId || !doneId) throw new Error(`Gmail labels "${cfg.INTAKE_LABEL}" and "${cfg.INTAKE_DONE_LABEL}" must both exist in tam@ Gmail (see setup guide).`);
const msgs = $json.messages || [];
if (!msgs.length) return [];
// oldest first: the list comes newest first
const m = msgs[msgs.length - 1];
return [{ json: { messageId: m.id, threadId: m.threadId, intakeLabelId: intakeId, doneLabelId: doneId, waiting: msgs.length - 1 } }];
