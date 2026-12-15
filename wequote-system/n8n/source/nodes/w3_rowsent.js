const p = $('Reply check').item.json;
return { json: { body: { valueInputOption: 'USER_ENTERED', data: [
  { range: p.sentRange, values: [[todayISO()]] },
  { range: p.logRange, values: [[`W3 ${nowStamp()}: ${p.action} sent${p.test ? ' (TEST)' : ''}`]] },
] } } };
