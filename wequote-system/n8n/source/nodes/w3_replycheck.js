// Did anyone outside WeQuote write in this thread? If so, don't chase.
const cfg = $('Config').first().json;
const p = $('Plan chase').item.json;
const msgs = $json.messages || [];
const others = msgs.filter(m => {
  const from = (((m.payload && m.payload.headers) || []).find(h => h.name.toLowerCase() === 'from') || {}).value || '';
  return from && !from.toLowerCase().includes('@' + cfg.OWN_DOMAIN.toLowerCase());
});
return { json: { ...p, replied: others.length > 0 } };
