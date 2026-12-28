// W5: list the files the subcontractor sent in the RFQ thread (newest message first), one item per file
const cfg = $('Config').first().json;
const f = $('Find quote').first().json;
const own = '@' + cfg.OWN_DOMAIN.toLowerCase();
const files = [], seen = new Set();
const msgs = [...($json.messages || [])].reverse();
for (const m of msgs) {
  const from = (((m.payload && m.payload.headers) || []).find(h => h.name.toLowerCase() === 'from') || {}).value || '';
  if (!from || from.toLowerCase().includes(own)) continue;
  (function walk(p) {
    if (!p) return;
    if (p.filename && p.body && p.body.attachmentId) {
      const inlineImg = /^image\//.test(p.mimeType || '') && (p.body.size || 0) < 30000;
      const k = p.filename + '|' + (p.body.size || 0);
      if (!inlineImg && !seen.has(k)) { seen.add(k); files.push({ name: p.filename, type: p.mimeType || 'application/octet-stream', size: p.body.size || 0, attachmentId: p.body.attachmentId, messageId: m.id }); }
    }
    (p.parts || []).forEach(walk);
  })(m.payload);
}
if (!files.length || !f.folderId) return [{ json: { none: true, reason: !f.folderId ? 'no Drive folder link on the job' : 'no attachment in the thread' } }];
const safe = s => s.replace(/[\\/:*?"<>|]+/g, '-').slice(0, 150);
return files.slice(0, 8).map(x => ({ json: { ...x, none: false, meta: { name: safe(`${f.rfqId} - ${x.name}`), parents: [f.folderId] } } }));
