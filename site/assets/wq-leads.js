/* Website forms -> the WeQuote Apps Script backend (wequote-system/client-portal/backend/Leads.gs), which saves to M_Leads and emails Tam.
   Only the live addresses send. Previews and local copies go through the same screens but send nothing. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbz4XfNtR5t_cPTN68a_UzCXUHezx6qHZb_BI_6YvB0h31xa9nNzCupJ3d7ih_CEyRkZvA/exec';
  var LIVE = ['wequote.tam-074.workers.dev', 'wequote.com.au', 'www.wequote.com.au'];
  var MAX_FILES = 5, MAX_MB = 10, TYPES = /\.(pdf|dwg|dxf|docx?|xlsx?|csv|jpe?g|png|heic)$/i;
  var last = null;

  function live() { return LIVE.indexOf(location.hostname) >= 0; }

  // Where the visitor came from: the ad or post's utm tags, else the site that linked here. Kept for this visit only.
  function origin() {
    var o = null;
    try { o = JSON.parse(sessionStorage.getItem('wq_from') || 'null'); } catch (e) {}
    if (o) return o;
    var q = new URLSearchParams(location.search), ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (LIVE.indexOf(ref) >= 0) ref = '';
    o = { source: (q.get('utm_source') || ref || 'Direct').slice(0, 60), campaign: (q.get('utm_campaign') || '').slice(0, 60) };
    try { sessionStorage.setItem('wq_from', JSON.stringify(o)); } catch (e) {}
    return o;
  }

  function post(body, ms) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, ms);
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', signal: ctl.signal })
      .then(function (r) { return r.json(); })
      .then(function (out) {
        if (!out.ok) { var e = new Error(out.error || 'Something went wrong.'); e.fromServer = true; throw e; }
        return out;
      })
      .finally(function () { clearTimeout(t); });
  }

  function read(file) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { no(r.error); };
      r.readAsDataURL(file);
    });
  }

  // Splits picked files into ones we can take and a plain message about the rest.
  function pick(list, already) {
    var ok = [], bad = [], room = MAX_FILES - (already || 0);
    Array.from(list || []).forEach(function (f) {
      if (!TYPES.test(f.name)) bad.push(f.name + ' isn\u2019t a file type we can take here.');
      else if (f.size > MAX_MB * 1048576) bad.push(f.name + ' is over ' + MAX_MB + ' MB.');
      else if (!f.size) bad.push(f.name + ' is empty.');
      else if (ok.length >= room) bad.push(f.name + ' is past the ' + MAX_FILES + '-file limit.');
      else ok.push({ name: f.name, size: f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB', file: f });
    });
    return { files: ok, err: bad.length ? bad.join(' ') + ' Send a link instead, or email it to quotes@wequote.com.au.' : '' };
  }

  // Resolves to { id, preview, failed: [file names] }. Rejects only if the request itself didn't get through.
  function send(lead, files, onProgress) {
    files = files || [];
    var o = origin(), body = Object.assign({ action: 'lead', source: o.source, campaign: o.campaign, fileCount: files.length }, lead);
    if (!live()) return new Promise(function (ok) { setTimeout(function () { ok({ id: '', preview: true, failed: [] }); }, 400); });
    // The same answers sent again after a dropped connection keep the same key, so the backend won't save them twice.
    var same = JSON.stringify(body);
    if (!last || last.same !== same) last = { same: same, key: crypto.randomUUID() };
    body.key = last.key;
    return post(body, 60000).then(function (out) {
      last = null;
      var failed = [];
      return files.reduce(function (p, f, i) {
        return p.then(function () {
          if (onProgress) onProgress(i + 1, files.length);
          return read(f.file).then(function (data) { return post({ action: 'leadFile', uploadToken: out.uploadToken, name: f.name, data: data }, 180000); })
            .catch(function () { failed.push(f.name); });
        });
      }, Promise.resolve()).then(function () { return { id: out.id, preview: false, failed: failed }; });
    }, function (e) {
      throw new Error(e.fromServer ? e.message : 'That didn\u2019t go through. Check your connection and try again, or email quotes@wequote.com.au.');
    });
  }

  origin();
  window.WQLeads = { live: live, pick: pick, send: send };
})();
