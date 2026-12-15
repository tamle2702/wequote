// ---- WeQuote shared helpers (copied into each Code node at build time) ----
const TZ = 'Australia/Melbourne';
const HDR_ROW = 4; // header row on every tab

function todayISO(now) {
  // yyyy-mm-dd in Melbourne time
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now || new Date());
  return p;
}
function nowStamp(now) {
  return new Intl.DateTimeFormat('en-AU', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(now || new Date());
}
function serialToISO(v) {
  // Sheets serial number (days since 1899-12-30) or ISO/dd/mm/yyyy string -> yyyy-mm-dd, '' if blank
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return '';
}
function niceDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00Z');
  return new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}
function shortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00Z');
  return new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(d);
}
function isWorkingDay(iso, holidays) {
  const dow = new Date(iso + 'T12:00:00Z').getUTCDay();
  return dow !== 0 && dow !== 6 && !(holidays || []).includes(iso);
}
function addWorkingDays(iso, n, holidays) {
  let d = new Date(iso + 'T12:00:00Z');
  let left = n;
  while (left > 0) {
    d = new Date(d.getTime() + 86400000);
    if (isWorkingDay(d.toISOString().slice(0, 10), holidays)) left--;
  }
  return d.toISOString().slice(0, 10);
}
function colLetter(i) { // 0-based -> A, B, ..., AA
  let s = ''; i += 1;
  while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); }
  return s;
}
// Parse a values:batchGet response into tables keyed by tab name
function parseTables(resp) {
  const out = {};
  for (const vr of resp.valueRanges || []) {
    const tab = vr.range.split('!')[0].replace(/^'|'$/g, '');
    const vals = vr.values || [];
    const headers = (vals[0] || []).map(h => String(h || '').trim());
    const col = {}; headers.forEach((h, i) => { if (h && !(h in col)) col[h] = i; });
    const rows = [];
    for (let i = 1; i < vals.length; i++) {
      const r = vals[i] || [];
      const o = { _row: HDR_ROW + i };
      headers.forEach((h, j) => { if (h) o[h] = r[j] === undefined ? '' : r[j]; });
      rows.push(o);
    }
    out[tab] = { headers, col, rows };
  }
  return out;
}
function requireCols(t, tab, names) {
  const miss = names.filter(n => !(n in t[tab].col));
  if (miss.length) throw new Error(`Sheet tab ${tab} is missing header(s) in row ${HDR_ROW}: ${miss.join(', ')}. Add them exactly as spelt (see setup guide).`);
}
function cell(t, tab, header, row, value) {
  return { range: `'${tab}'!${colLetter(t[tab].col[header])}${row}`, values: [[value]] };
}
function str(v) { return v === null || v === undefined ? '' : String(v).trim(); }
function firstName(full) {
  const f = str(full).split(/\s+/)[0];
  return f && /^[A-Za-z][A-Za-z'\-]+$/.test(f) ? f : '';
}
function validEmail(e) { return /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(str(e)); }

// ---- Email building ----
function b64(s) { return Buffer.from(s, 'utf8').toString('base64'); }
function b64url(s) { return b64(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function encHeader(s) { return /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`; }
function buildRaw({ fromName, fromEmail, to, subject, body, inReplyTo, replyTo, unsubscribeTo }) {
  const h = [
    `From: ${encHeader(fromName)} <${fromEmail}>`,
    `To: ${to}`,
    `Subject: ${encHeader(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
  ];
  if (replyTo) h.push(`Reply-To: ${replyTo}`);
  if (inReplyTo) { h.push(`In-Reply-To: ${inReplyTo}`); h.push(`References: ${inReplyTo}`); }
  if (unsubscribeTo) h.push(`List-Unsubscribe: <mailto:${unsubscribeTo}?subject=unsubscribe>`);
  const bodyB64 = b64(body).replace(/(.{76})/g, '$1\r\n');
  return b64url(h.join('\r\n') + '\r\n\r\n' + bodyB64);
}
function signature(cfg) {
  return ['Thanks,', cfg.SENDER_NAME, 'WeQuote', cfg.SENDER_EMAIL + (cfg.SENDER_PHONE ? ' | ' + cfg.SENDER_PHONE : '')].join('\n');
}
const CONSENT_TEXT = {
  'Existing relationship': "we've worked with you before",
  'Opted in (written)': 'you asked to receive quote requests from WeQuote',
  'Verbal consent (call)': "you told us on the phone you're happy to receive quote requests",
};
function footer(cfg, consent) {
  const why = CONSENT_TEXT[consent] || 'you agreed to receive quote requests from WeQuote';
  return `\n\n--\nYou're getting this because ${why}. Reply "unsubscribe" and we won't email you again.`;
}
function isTestJob(cfg, jobNo) {
  return cfg.TEST_MODE === true || /^WQ-SAMPLE|^TEST/i.test(str(jobNo));
}
// Everything needed to write to one RFQ row, from the four tabs
function rfqContext(t, r) {
  const sub = t.B_Subcontractors.rows.find(s => str(s['Sub ID']) === str(r['Sub ID'])) || null;
  const pkg = t.C_Packages.rows.find(p => str(p['Package ID']) === str(r['Package ID'])) || null;
  const jobNo = pkg ? str(pkg['Job no.']) : str(r['Package ID']).replace(/-[A-Z]+$/, '');
  const job = t.C_Jobs.rows.find(j => str(j['Job no.']) === jobNo) || null;
  return { sub, pkg, job, jobNo };
}
function subjectFor(ctx, r, dueISO) {
  const trade = ctx.pkg ? str(ctx.pkg['Trade']) || str(ctx.pkg['Trade code']) : str(r['Trade']);
  const proj = ctx.job ? str(ctx.job['Project name']).replace(/^SAMPLE - /, '') : '';
  const sub = ctx.job ? str(ctx.job['Suburb']) : '';
  return `Quote request: ${trade} - ${proj}${sub ? ', ' + sub : ''} - due ${shortDate(dueISO)} [${str(r['Package ID'])}]`;
}
// ---- end shared helpers ----
