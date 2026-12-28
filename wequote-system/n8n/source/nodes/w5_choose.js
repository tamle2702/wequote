// W5: after all uploads, pick the file to read: a WeQuote quote form (.xlsx) first, then a PDF
const files = $('To file').all().map((it, i) => {
  const up = $('Upload file').all()[i] ? $('Upload file').all()[i].json : {};
  return { ...it.json, fileId: up.id || '', link: up.webViewLink || (up.id ? `https://drive.google.com/file/d/${up.id}/view` : ''), idx: i };
});
const isXlsx = x => /\.xlsx$/i.test(x.name) || /spreadsheetml/.test(x.type);
const isPdf = x => /\.pdf$/i.test(x.name) || x.type === 'application/pdf';
const form = files.find(x => isXlsx(x) && /quote/i.test(x.name)) || files.find(isXlsx);
const pdf = files.find(isPdf);
const pick = form || pdf || null;
let pdfData = '';
if (!form && pdf) {
  pdfData = String($('Get attachment').all()[pdf.idx].json.data || '').replace(/-/g, '+').replace(/_/g, '/');
  if (pdf.size > 20 * 1024 * 1024) pdfData = '';
}
return [{ json: { kind: form ? 'form' : (pdf && pdfData) ? 'pdf' : 'other', pick, files: files.map(x => ({ name: x.name, link: x.link })), pdfData } }];
