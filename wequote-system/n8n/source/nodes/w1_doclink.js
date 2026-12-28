// W1: put the Drive link on the C_Docs row
const f = $('To file').item.json;
const url = $json.webViewLink || `https://drive.google.com/file/d/${$json.id}/view`;
return { json: { body: { valueInputOption: 'USER_ENTERED', data: [
  { range: f.docLinkRange, values: [[url]] }, { range: f.docNoteRange, values: [[`W1: saved ${f.name}`]] }] } } };
