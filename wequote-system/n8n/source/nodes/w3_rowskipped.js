return { json: { body: { valueInputOption: 'USER_ENTERED', data: [
  { range: $json.logRange, values: [[`W3 ${nowStamp()}: ${$json.action} NOT sent - the sub has replied in the thread. Read it and update Status.`]] },
] } } };
