// W5: Gmail gives the attachment as base64url text; turn it into a file for the Drive upload
const f = $('Quote files').item.json;
const b64std = String($('Get attachment').item.json.data || '').replace(/-/g, '+').replace(/_/g, '/');
const uploadUrl = (($json.headers || {}).location) || '';
if (!/^https?:\/\//.test(uploadUrl)) throw new Error(`Drive did not return an upload address for ${f.name}`);
return { json: { ...f, uploadUrl }, binary: { data: { data: b64std, mimeType: f.type, fileName: f.meta.name } } };
