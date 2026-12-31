/**
 * Conversations with subbies: one thread per subbie per trade package, email and text together. Team only.
 *
 * Email lives in Gmail and is read when the chat opens (threads found through G_Mail, so the package ID stays in the subject).
 * Texts go through Mobile Message (Australian provider) and are kept in tab P_Texts. Replies are fetched when a chat is open and
 * at every Gmail sync. Nothing is ever sent on its own: a person presses Send.
 *
 * Script properties
 *   SUBCHAT_LIVE = Y              send for real. Until then every message only goes to Tam, marked [TEST].
 *   SMS_USER, SMS_PASS, SMS_FROM  Mobile Message API login and the number we text from. Without them there is no text option.
 */

const TALK = {
  TAB: 'P_Texts', API: 'https://api.mobilemessage.com.au/v1/', MAX_SMS: 459, FROM: 'quotes@wequote.com.au',
  HEADERS: ['Message ID', 'Time', 'Job no.', 'Package ID', 'RFQ ID', 'Subcontractor', 'Phone', 'Direction', 'Name', 'Text', 'Status']
};

function talkProp_(k) { return String(PropertiesService.getScriptProperties().getProperty(k) || '').trim(); }
function talkLive_() { return talkProp_('SUBCHAT_LIVE') === 'Y'; }
function smsReady_() { return !!(talkProp_('SMS_USER') && talkProp_('SMS_PASS') && talkProp_('SMS_FROM')); }
/** 0412 345 678, +61 412..., 61412... all become 61412345678. Anything that isn't an Australian mobile becomes ''. */
function mobile_(v) { const d = String(v == null ? '' : v).replace(/\D/g, '').replace(/^(?:0061|61|0)?4(\d{8})$/, '614$1'); return /^614\d{8}$/.test(d) ? d : ''; }

function textTab_() {
  const ss = ss_();
  if (ss.getSheetByName(TALK.TAB)) return;
  const sh = ss.insertSheet(TALK.TAB);
  sh.getRange(1, 1).setValue('P. Texts with subbies').setFontWeight('bold').setFontSize(14);
  sh.getRange(2, 1).setValue('Every text sent to or received from a subbie. Written by the portal. Do not edit.').setFontColor('#555555');
  sh.getRange(CONFIG.HEADER_ROW, 1, 1, TALK.HEADERS.length).setValues([TALK.HEADERS]).setFontWeight('bold').setBackground('#1A1A1A').setFontColor('#FFFFFF').setWrap(true);
  sh.setFrozenRows(CONFIG.HEADER_ROW);
}

/** The short version for the trade page: who spoke last, and whether it is our turn. */
function addTalk_(project) {
  const mail = readTab_(PTABS.MAIL), texts = readTab_(TALK.TAB);
  project.smsReady = smsReady_();
  project.talkLive = talkLive_();
  project.trades.forEach(function (t) {
    (t.rfqs || []).forEach(function (r) {
      const all = quoteMail_(mail, t.id, r.sub).filter(function (m) { return isDate_(m['Last message']); }).map(function (m) {
        return { at: toDate_(m['Last message']).toISOString(), us: str_(m['Last from']) === 'WeQuote', ch: 'Email', replied: isDate_(m['Subbie replied']), asked: yes_(m['Question asked']) };
      }).concat(texts.filter(function (x) { return str_(x['RFQ ID']) === r.id && str_(x['Package ID']) === t.id; }).map(function (x) {
        const us = str_(x['Direction']) === 'Out', s = plain_(x['Text']);
        return { at: toDate_(x['Time']).toISOString(), us: us, ch: 'Text', text: s.slice(0, 140), replied: !us, asked: !us && /\?/.test(s) };
      })).sort(function (a, b) { return a.at < b.at ? -1 : 1; });
      const last = all[all.length - 1];
      r.talk = last ? { at: last.at, us: last.us, ch: last.ch, text: last.text || '', replied: all.some(function (x) { return x.replied; }), asked: all.some(function (x) { return x.asked; }) } : null;
    });
  });
}

function subchatOp_(body) {
  const me = who_(body.token);
  teamOnly_(me);
  const job = findJob_(me, body.jobNo), jobNo = str_(job['Job no.']), pkg = checkPackage_(jobNo, body.packageId);
  const r = readTab_('D_RFQ_Log').find(function (x) { return str_(x['RFQ ID']) === str_(body.rfqId) && str_(x['Package ID']) === pkg; });
  if (!pkg || !str_(body.rfqId) || !r) throw clientError_('That subcontractor is not on this package.');
  const s = readTab_('B_Subcontractors').find(function (x) { return str_(r['Sub ID']) ? str_(x['Sub ID']) === str_(r['Sub ID']) : str_(x['Company name']).toLowerCase() === str_(r['Subcontractor']).toLowerCase(); }) || {};
  const who = { jobNo: jobNo, pkg: pkg, rfq: r, id: str_(r['RFQ ID']), sub: str_(r['Subcontractor']) || str_(s['Company name']), email: emailsIn_(s['Email'])[0] || '', phone: mobile_(s['Phone']), dnc: yes_(s['Do not contact']) || /unsubscrib/i.test(str_(r['Status'])) };
  if (body.op === 'send') return body.channel === 'Text' ? sendText_(who, body, me) : sendTalk_(who, job, body, me);
  if (body.op !== 'open') throw clientError_('Unknown action');
  try { pullTexts_(); } catch (e) { console.error('Texts not refreshed: ' + e.message); } // the emails still open
  return { ok: true, sub: who.sub, email: who.dnc ? '' : who.email, phone: who.dnc ? '' : who.phone, dnc: who.dnc, msgs: talkMsgs_(who) };
}

function talkThreads_(who) {
  return quoteMail_(readTab_(PTABS.MAIL), who.pkg, who.sub).map(function (m) { return GmailApp.getThreadById(str_(m['Thread ID'])); }).filter(Boolean);
}
function talkMsgs_(who) {
  const out = [];
  talkThreads_(who).forEach(function (t) {
    t.getMessages().forEach(function (m) {
      out.push({ at: m.getDate().toISOString(), ch: 'Email', us: isOurs_(m), who: String(m.getFrom()).replace(/<[^<>]*>\s*$/, '').replace(/"/g, '').trim() || emailOf_(m.getFrom()), text: mailText_(m).slice(0, 6000),
        files: m.getAttachments({ includeInlineImages: false }).map(function (a) { return a.getName(); }).slice(0, 20) });
    });
  });
  readTab_(TALK.TAB).forEach(function (x) {
    if (str_(x['RFQ ID']) !== who.id || str_(x['Package ID']) !== who.pkg) return;
    out.push({ at: toDate_(x['Time']).toISOString(), ch: 'Text', us: str_(x['Direction']) === 'Out', who: str_(x['Name']), text: plain_(x['Text']), files: [] });
  });
  return out.sort(function (a, b) { return a.at < b.at ? -1 : 1; }).slice(-60);
}

/** The words, checked once for both channels. A retry with the same key never sends twice. */
function talkText_(who, body, max) {
  const text = String(body.text || '').replace(/\r/g, '').trim();
  if (!text) throw clientError_('Write a message first.');
  if (text.length > max) throw clientError_('That message is too long. Keep it under ' + max + ' characters.');
  if (who.dnc) throw clientError_('This subcontractor asked not to be contacted.');
  return text;
}
function talkKey_(body) { const k = String(body.key || '').replace(/[^\w-]/g, '').slice(0, 60); if (k.length < 8) throw clientError_('Please try again.'); return 'talk_' + k; }

function sendTalk_(who, job, body, me) {
  const text = talkText_(who, body, 8000), key = talkKey_(body), cache = CacheService.getScriptCache();
  return locked_(function () {
    if (cache.get(key)) return { ok: true, test: false };
    const threads = talkThreads_(who).sort(function (a, b) { return lastAt_(a) - lastAt_(b); }), t = threads[threads.length - 1] || null;
    if (!t && !isDate_(who.rfq['Date sent'])) throw clientError_('Send the quote request first, then you can chat here.');
    const lastIn = t ? t.getMessages().filter(function (m) { return !isOurs_(m); }).pop() : null, to = lastIn ? emailOf_(lastIn.getReplyTo() || lastIn.getFrom()) : who.email;
    if (!to) throw clientError_('There is no email address for this subcontractor.');
    const p = readTab_('C_Packages').find(function (x) { return str_(x['Package ID']) === who.pkg; }) || {};
    const subject = leadLine_(t ? 'Re: ' + t.getFirstMessageSubject().replace(/^(re:\s*)+/i, '') : (str_(p['Trade']) || 'Quote') + ', ' + str_(job['Project name']) + ' [' + who.pkg + ']', 200);
    const quoted = lastIn ? { head: String(lastIn.getFrom()).replace(/<[^<>]*>\s*$/, '').replace(/"/g, '').trim() + ' wrote:', text: mailText_(lastIn).slice(0, 4000) } : null;
    const mail = replyBodies_(text, signature_(me), TALK.FROM, quoted), opts = { name: leadLine_(me.name, 60) + ' at WeQuote', htmlBody: mail.html };
    if (GmailApp.getAliases().map(normEmail_).indexOf(TALK.FROM) >= 0) opts.from = TALK.FROM;
    if (!talkLive_()) return talkTest_(subject, 'to ' + to, mail, opts);
    if (lastIn) lastIn.reply(mail.plain, opts);
    else { // a new conversation: listed now, so the chat shows it before the next Gmail sync
      const th = GmailApp.createDraft(to, subject, mail.plain, opts).send().getThread(), now = new Date();
      if (!t || th.getId() !== t.getId()) appendRow_(PTABS.MAIL, { 'Package ID': who.pkg, 'Job no.': who.jobNo, 'Thread ID': th.getId(), 'Subject': clean_(subject), 'Subcontractor': who.sub, 'Sub email': to, 'RFQ sent': now, 'Last message': now, 'Last from': 'WeQuote', 'Messages': 1 });
    }
    cache.put(key, '1', 21600);
    return { ok: true, test: false };
  });
}
function lastAt_(t) { const m = t.getMessages(); return m[m.length - 1].getDate().getTime(); }
function talkTest_(subject, where, mail, opts) {
  const note = 'Test only. This would have gone ' + where + '.';
  opts.htmlBody = '<p style="font-family:Arial,sans-serif;font-size:13px;background:#FFF4D6;padding:10px">' + reqHtml_(note) + '</p>' + mail.html;
  GmailApp.sendEmail(CONFIG.NOTIFY_EMAIL, '[TEST] ' + subject, note + '\n\n' + mail.plain, opts);
  return { ok: true, test: true };
}

/* ------------------------------------------------------------------ Texts */

function smsCall_(path, payload, key) {
  const o = { method: payload ? 'post' : 'get', muteHttpExceptions: true, headers: { Authorization: 'Basic ' + Utilities.base64Encode(talkProp_('SMS_USER') + ':' + talkProp_('SMS_PASS')) } };
  if (payload) { o.contentType = 'application/json'; o.payload = JSON.stringify(payload); o.headers['Idempotency-Key'] = key; }
  const r = UrlFetchApp.fetch(TALK.API + path, o), code = r.getResponseCode();
  let out = {};
  try { out = JSON.parse(r.getContentText()); } catch (e) { /* handled below */ }
  if (code !== 200) { console.error('Text service ' + code + ': ' + str_(out.error)); throw clientError_(code === 403 ? 'The text service has no credit left, or refused the message.' : 'The text service didn\u2019t answer. Try again in a minute.'); }
  return out;
}

function sendText_(who, body, me) {
  if (!smsReady_()) throw clientError_('Texting isn\u2019t set up yet. Send an email instead.');
  let text = talkText_(who, body, TALK.MAX_SMS - 40);
  const key = talkKey_(body), cache = CacheService.getScriptCache();
  if (!who.phone) throw clientError_('There is no mobile number for this subcontractor.');
  if (!isDate_(who.rfq['Date sent'])) throw clientError_('Send the quote request first, then you can chat here.');
  if (!/wequote/i.test(text)) text += '\n' + (leadLine_(me.name, 30).split(' ')[0] || 'The team') + ', WeQuote'; // they always know who it is
  return locked_(function () {
    if (cache.get(key)) return { ok: true, test: false };
    if (!talkLive_()) return talkTest_('Text to ' + who.sub, 'by text to ' + who.phone, { html: '<p>' + reqHtml_(text).replace(/\n/g, '<br>') + '</p>', plain: text }, { name: 'WeQuote' });
    textTab_();
    const res = (smsCall_('messages', { messages: [{ to: who.phone, message: text, sender: talkProp_('SMS_FROM'), custom_ref: who.pkg + '|' + who.id }], enable_unicode: true }, key).results || [])[0] || {};
    if (res.status !== 'success') throw clientError_(res.status === 'blocked' ? 'They have opted out of texts.' : 'That text wasn\u2019t sent. Check the mobile number.');
    cache.put(key, '1', 21600);
    appendRow_(TALK.TAB, { 'Message ID': str_(res.message_id), 'Time': new Date(), 'Job no.': who.jobNo, 'Package ID': who.pkg, 'RFQ ID': who.id, 'Subcontractor': who.sub, 'Phone': who.phone, 'Direction': 'Out', 'Name': leadLine_(me.name, 60), 'Text': longText_(text), 'Status': 'Sent' });
    return { ok: true, test: false };
  });
}

/** Fetches new replies and files each one under the last trade we texted that number about. */
function pullTexts_() {
  if (!smsReady_() || !talkLive_()) return 0;
  const cache = CacheService.getScriptCache();
  if (cache.get('talk_pull')) return 0;
  cache.put('talk_pull', '1', 10); // two people looking at once ask only once
  const from = Utilities.formatDate(new Date(Date.now() - 3 * 86400000), 'UTC', 'yyyy-MM-dd');
  const list = (smsCall_('inbound?limit=100&from=' + from).results || []).slice().reverse();
  if (!list.length) return 0;
  return locked_(function () {
    textTab_();
    const rows = readTab_(TALK.TAB), seen = {};
    rows.forEach(function (x) { seen[str_(x['Message ID'])] = true; });
    let n = 0;
    list.forEach(function (m) {
      const id = str_(m.message_id), phone = mobile_(m.from);
      if (!id || seen[id]) return;
      seen[id] = true;
      const out = rows.filter(function (x) { return str_(x['Direction']) === 'Out'; });
      const ref = str_(m.original_custom_ref), hit = out.filter(function (x) { return ref && str_(x['Package ID']) + '|' + str_(x['RFQ ID']) === ref; }).pop() || out.filter(function (x) { return phone && mobile_(x['Phone']) === phone; }).pop() || {};
      const stop = m.type === 'unsubscribe', at = new Date(String(m.received_at).replace(' ', 'T') + 'Z');
      appendRow_(TALK.TAB, { 'Message ID': id, 'Time': isNaN(at) ? new Date() : at, 'Job no.': str_(hit['Job no.']), 'Package ID': str_(hit['Package ID']), 'RFQ ID': str_(hit['RFQ ID']), 'Subcontractor': str_(hit['Subcontractor']) || 'Unknown number',
        'Phone': phone || clean_(leadLine_(m.from, 30)), 'Direction': 'In', 'Name': str_(hit['Subcontractor']) || clean_(leadLine_(m.from, 30)), 'Text': longText_(m.message), 'Status': stop ? 'Opted out' : 'Received' });
      if (stop && phone) readTab_('B_Subcontractors').forEach(function (s) { if (mobile_(s['Phone']) === phone) setCells_('B_Subcontractors', s._row, { 'Do not contact': 'Y' }); }); // honoured at once
      if (!str_(hit['RFQ ID'])) GmailApp.sendEmail(CONFIG.NOTIFY_EMAIL, 'Text from a number we don\u2019t know', leadLine_(m.from, 30) + ' wrote:\n\n' + String(m.message || '').slice(0, 1000));
      n++;
    });
    return n;
  });
}
