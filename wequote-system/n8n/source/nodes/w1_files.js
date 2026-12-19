// W1: one item per attachment to save into the job folder
const plan = $('Plan job').item.json;
const folder = $('Create job folder').item.json;
return plan.files.map(f => ({ json: { ...f, messageId: plan.messageId, folderId: folder.id,
  meta: { name: f.name, parents: [folder.id] } } }));
