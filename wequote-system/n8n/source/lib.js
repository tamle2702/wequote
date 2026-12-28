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
  // Spam Act 2003: consent basis, who is sending (name + ABN + contact) and a working unsubscribe.
  const why = CONSENT_TEXT[consent] || 'you agreed to receive quote requests from WeQuote';
  const who = `WeQuote${cfg.BUSINESS_ABN ? ' (ABN ' + cfg.BUSINESS_ABN + ')' : ''}, ${cfg.BUSINESS_LOCATION || 'Melbourne VIC'}, ${cfg.SENDER_EMAIL}`;
  return `\n\n--\nYou're getting this because ${why}. Reply "unsubscribe" and we won't email you again.\nSent by ${who}.`;
}
// Benchmark consent line (M10). The quote form has the Yes/No box; this tells them it's there and optional.
const BENCHMARK_LINE = "The form also asks whether we can use your rates, with your name removed, in WeQuote's pricing benchmarks. That's optional and doesn't affect your quote.";
// Trade-specific asks for the first RFQ email, keyed by Trade code (C_Packages). Anything not listed gets DEFAULT.
const TRADE_BRIEF = {
  PAINT: ['number of coats and the paint system you\'ve allowed (and if it matches the nominated brand)',
          'surface prep, patching and any sealing of new plasterboard',
          'access equipment and any after-hours work'],
  PLAST: ['each wall type (stud size, board type and height) and ceiling type as separately priced lines',
          'fire and acoustic sealing, access panels and backing for fixtures',
          'access equipment, and whether set and finish level is Level 4 or 5'],
  FLOOR: ['the products you\'ve allowed against the finishes schedule (or an equal, named)',
          'floor prep and moisture testing, or say if that\'s excluded',
          'skirtings, trims and transition strips'],
  TILE: ['tile supply (included, or labour only if tenant/builder supplies)',
         'screed to falls and waterproofing, and whether you provide the waterproofing certificate',
         'trims, movement joints and silicone'],
  CLEAN: ['the areas and levels you\'ve allowed (floor area is on the form)',
          'glazing inside and out, and any high-level cleaning',
          'how many visits you\'ve allowed (rough clean, final detail clean)'],
  CONREC: ['grinding and levelling rates per m2, plus crack repairs per lm',
           'whether you need a site inspection before you can lock in the price',
           'dust extraction and any after-hours work'],
  DEFAULT: ['your price against each line on the form, or your own breakdown covering the same items',
            'anything you\'ve excluded or assumed',
            'your current lead time and how long the price is valid'],
};
function tradeBrief(code) {
  const items = TRADE_BRIEF[str(code).toUpperCase()] || TRADE_BRIEF.DEFAULT;
  return 'So we can compare quotes fairly, please make sure yours shows:\n' + items.map(i => '- ' + i).join('\n');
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
