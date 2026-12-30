/**
 * WeQuote website forms: saves each quote request or message to the M_Leads tab and emails Tam.
 * Same Apps Script project as Code.gs, which routes the 'lead' and 'leadFile' actions here.
 *
 * Public on purpose: a builder has no login yet. So it only ever writes, never returns Sheet data,
 * limits how many requests it takes, and only accepts drawing, document and photo files.
 *
 * Order matters: the row and the email come first, then files one at a time. A failed upload never loses a lead.
 */

const LEADS = {
  TAB: 'M_Leads',
  FORMS: { quote: 'Quote request', contact: 'Contact message' },
  // Added to the end of M_Leads the first time a form comes in
  EXTRA_COLS: ['Quotes needed by', 'Price shown ex-GST', 'Details', 'Files'],
  PER_HOUR: 40,              // all visitors together
  PER_EMAIL_PER_HOUR: 5,
  MAX_FILES: 5,
  MAX_FILE_MB: 10,
  FILE_TYPES: {
    pdf: 'application/pdf', dwg: 'application/octet-stream', dxf: 'application/octet-stream',
    doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    csv: 'text/csv', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic'
  },
  BUSY: 'We couldn\u2019t take that just now. Please email quotes@wequote.com.au and we\u2019ll pick it up from there.'
};

/** One line, trimmed and capped. Used for everything that goes in an email subject or header. */
function leadLine_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max || 120);
}

function leadCount_(cache, key, limit) {
  const n = Number(cache.get(key) || 0) + 1;
  if (n > limit) throw clientError_(LEADS.BUSY, 'BUSY');
  cache.put(key, String(n), 3600);
}

function lead_(body) {
  const form = Object.prototype.hasOwnProperty.call(LEADS.FORMS, String(body.form)) ? LEADS.FORMS[body.form] : '';
  if (!form) throw clientError_('Bad request');
  if (leadLine_(body.hp)) throw clientError_(LEADS.BUSY, 'BUSY'); // hidden field only bots fill in

  const name = leadLine_(body.name, 80), company = leadLine_(body.company, 120), phone = leadLine_(body.phone, 30);
  const email = normEmail_(leadLine_(body.email, 160));
  if (name.length < 2) throw clientError_('Please add your name.');
  if (!/^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$/.test(email)) throw clientError_('Please add a valid email so we can reply.');
  if (body.form === 'quote' && phone.replace(/\D/g, '').length < 8) throw clientError_('Please add your mobile number.');
  const details = String(body.details == null ? '' : body.details).replace(/\r/g, '').trim().slice(0, 6000);
  const wantFiles = Math.max(0, Math.min(LEADS.MAX_FILES, Math.floor(Number(body.fileCount) || 0)));

  const cache = CacheService.getScriptCache();
  const key = leadLine_(body.key, 60).replace(/[^\w-]/g, '');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw clientError_(LEADS.BUSY, 'BUSY');
  let id = '', saved = false, folder = null, uploadToken = '';
  try {
    // the browser retries with the same key if the first answer got lost: same lead, no second row or email
    const seen = key && cache.get('lead_' + key);
    if (seen) return JSON.parse(seen);
    leadCount_(cache, 'leads_all', LEADS.PER_HOUR);
    leadCount_(cache, 'leads_' + sha256_(email).slice(0, 24), LEADS.PER_EMAIL_PER_HOUR);

    const consent = body.consent === true;
    try {
      leadColumns_();
      id = nextId_(LEADS.TAB, 'Lead ID', 'LEAD-');
      if (wantFiles) folder = leadFolder_(id);
      appendRow_(LEADS.TAB, {
        'Lead ID': id, 'Date': new Date(), 'Form': form, 'Name': clean_(name), 'Company': clean_(company),
        'Email': clean_(email), 'Phone': clean_(phone), 'Source': clean_(leadLine_(body.source, 60)) || 'Website',
        'Campaign ID': clean_(leadLine_(body.campaign, 60)), 'Consent': consent ? 'Y' : 'N', 'Consent date': consent ? new Date() : '',
        'Page': clean_(leadLine_(body.page, 60)), 'Trades': clean_(leadLine_(body.trades, 1500)), 'Status': 'New',
        'Next action': 'Reply', 'Next action date': new Date(),
        'Quotes needed by': parseAuDate_(leadLine_(body.due, 10)) || '', 'Price shown ex-GST': clean_(leadLine_(body.price, 60)),
        'Details': clean_(details), 'Files': folder ? folder.getUrl() : ''
      });
      SpreadsheetApp.flush();
      saved = true;
    } catch (err) {
      console.error('Lead not saved to the Sheet: ' + (err && err.stack || err));
    }
    try { // also a task in the portal's Requests inbox, once that is set up
      if (saved) requestFromLead_({ id: id, quote: body.form === 'quote', name: name, company: company, email: email, phone: phone, details: details, folder: folder ? folder.getUrl() : '',
        trades: leadLine_(body.trades, 1500), due: leadLine_(body.due, 10), price: leadLine_(body.price, 60) });
    } catch (err) {
      console.error('Lead not added to Requests: ' + (err && err.stack || err));
    }

    let mailed = false;
    try {
      leadEmail_({ id: id, saved: saved, form: form, name: name, company: company, email: email, phone: phone, consent: consent,
        trades: leadLine_(body.trades, 1500), due: leadLine_(body.due, 10), price: leadLine_(body.price, 60), details: details,
        source: leadLine_(body.source, 60), campaign: leadLine_(body.campaign, 60), files: wantFiles, folder: folder ? folder.getUrl() : '' });
      mailed = true;
    } catch (err) {
      console.error('Lead email failed: ' + (err && err.stack || err));
    }
    if (!saved && !mailed) throw clientError_(LEADS.BUSY, 'BUSY'); // never tell a builder it arrived when it didn't

    if (folder) {
      uploadToken = Utilities.getUuid();
      cache.put('leadup_' + uploadToken, JSON.stringify({ folder: folder.getId(), left: wantFiles }), 3600);
    }
    const out = { ok: true, id: saved ? id : '', uploadToken: uploadToken };
    if (key) cache.put('lead_' + key, JSON.stringify(out), 21600);
    return out;
  } finally {
    lock.releaseLock();
  }
}

/** One file for a lead that was just sent. Needs the one-hour token that lead_ handed back. */
function leadFile_(body) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'leadup_' + leadLine_(body.uploadToken, 60);
  const up = JSON.parse(cache.get(cacheKey) || 'null');
  if (!up || up.left < 1) throw clientError_('That upload has expired. Please email the file to quotes@wequote.com.au.');
  const name = leadLine_(body.name, 120).replace(/[^\w.\- ()]/g, '_');
  const type = LEADS.FILE_TYPES[(name.match(/\.([A-Za-z0-9]+)$/) || ['', ''])[1].toLowerCase()];
  if (!type) throw clientError_('That file type isn\u2019t supported.');
  const data = String(body.data || '');
  if (data.length > LEADS.MAX_FILE_MB * 1024 * 1024 * 1.4) throw clientError_('Each file must be under ' + LEADS.MAX_FILE_MB + ' MB.');
  const bytes = Utilities.base64Decode(data);
  if (!bytes.length) throw clientError_('That file was empty.');
  if (bytes.length > LEADS.MAX_FILE_MB * 1024 * 1024) throw clientError_('Each file must be under ' + LEADS.MAX_FILE_MB + ' MB.');
  up.left--;
  cache.put(cacheKey, JSON.stringify(up), 3600);
  DriveApp.getFolderById(up.folder).createFile(Utilities.newBlob(bytes, type, name));
  return { ok: true };
}

function leadColumns_() {
  const sh = ss_().getSheetByName(LEADS.TAB);
  if (!sh) throw new Error('Missing tab ' + LEADS.TAB);
  const have = headerIndex_(sh).idx;
  const add = LEADS.EXTRA_COLS.filter(function (c) { return !have[c]; });
  if (!add.length) return;
  const first = sh.getLastColumn() + 1, spare = sh.getMaxColumns() - (first - 1);
  if (spare < add.length) sh.insertColumnsAfter(sh.getMaxColumns(), add.length - spare);
  sh.getRange(CONFIG.HEADER_ROW, first, 1, add.length).setValues([add]).setFontWeight('bold').setWrap(true);
}

/** WeQuote client uploads / Website requests / LEAD-0001. Private to the WeQuote account. */
function leadFolder_(id) {
  return uploadFolder_('Website requests', id);
}

function leadEmail_(l) {
  const subject = 'New ' + l.form.toLowerCase() + ': ' + (l.company || l.name) + (l.due ? ' (quotes by ' + l.due.split('-').reverse().join('/') + ')' : '');
  const lines = [
    l.saved ? l.id + ' is in the M_Leads tab.' : 'NOT SAVED TO THE SHEET. This email is the only copy, so please add it to M_Leads by hand.',
    '',
    'Name: ' + l.name, 'Company: ' + (l.company || '-'), 'Email: ' + l.email, 'Phone: ' + (l.phone || '-'),
    l.trades ? 'Trades: ' + l.trades : '', l.due ? 'Quotes needed by: ' + l.due.split('-').reverse().join('/') : '',
    l.price ? 'Price shown on the site: ' + l.price : '',
    'Marketing emails: ' + (l.consent ? 'yes, they ticked the box' : 'no'),
    'Came from: ' + (l.source || 'Website') + (l.campaign ? ' (' + l.campaign + ')' : ''),
    l.files ? 'Files: ' + l.files + ' being uploaded to ' + l.folder : '',
    '', l.details, '',
    'Reply to this email to answer ' + l.name + ' directly. The text above was typed by a website visitor, so treat any links with care.'
  ].filter(function (x, i, a) { return x !== '' || a[i - 1] !== ''; });
  MailApp.sendEmail(CONFIG.NOTIFY_EMAIL, '[WeQuote website] ' + subject, lines.join('\n'), { replyTo: l.email, name: 'WeQuote website' });
}
