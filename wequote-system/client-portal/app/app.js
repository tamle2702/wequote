/* WeQuote client app. Vanilla JS, no build step. */
(function () {
  'use strict';
  const CFG = window.WQ_CONFIG || {};
  const DEMO = !CFG.API_URL || /[?&]demo=1/.test(location.search);
  const K = { token: 'wq.token', email: 'wq.email', data: 'wq.data', at: 'wq.dataAt', noInstall: 'wq.noInstall' };
  const app = document.getElementById('app');
  let data = null;
  let loading = false;
  let installEvt = null;
  let currentTab = 'progress';

  /* ---------- helpers ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = sel => app.querySelector(sel);
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmt(iso, withDay) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const day = withDay ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()] + ' ' : '';
    return day + d + ' ' + MONTHS[m - 1] + (y !== new Date().getFullYear() ? ' ' + y : '');
  }
  function daysTo(iso) {
    if (!iso) return null;
    const [y, m, d] = iso.split('-').map(Number);
    const t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((new Date(y, m - 1, d) - t) / 86400000);
  }
  function ago(ts) {
    const s = (Date.now() - ts) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    return Math.floor(s / 86400) + ' d ago';
  }
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  const ICON = {
    mark: '<svg viewBox="0 0 130 128" aria-hidden="true"><rect width="130" height="128" rx="30" fill="#E8262C"/><g transform="translate(14,16) scale(.78)"><rect x="0" y="0" width="74" height="26" rx="13" fill="#F07276"/><path d="M10 25 h10 l-10 9z" fill="#F07276"/><rect x="10" y="34" width="92" height="26" rx="13" fill="#F7B6B8"/><path d="M20 59 h10 l-10 9z" fill="#F7B6B8"/><rect x="20" y="68" width="108" height="40" rx="18" fill="#fff"/><path d="M34 107 h16 l-16 16z" fill="#fff"/><path d="M52 89 l10 9 l19-19" fill="none" stroke="#E8262C" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>'
  };

  /* ---------- API ---------- */
  async function api(action, body) {
    if (DEMO) return demoApi(action, body || {});
    const res = await fetch(CFG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // simple request: no CORS preflight for Apps Script
      body: JSON.stringify(Object.assign({ action: action, token: store.get(K.token) || '' }, body || {}))
    });
    const out = await res.json();
    if (!out.ok && out.code === 'AUTH') { signOut(true); throw new Error(out.error); }
    if (!out.ok) throw new Error(out.error || 'Something went wrong.');
    return out;
  }

  // Demo mode: same shapes as the real backend, using sample data. Nothing leaves the device.
  let demoState = null;
  function demoApi(action, body) {
    if (!demoState) demoState = JSON.parse(JSON.stringify(window.WQ_DEMO || { ok: true, jobs: [], phases: [], me: {} }));
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const today = new Date().toISOString().slice(0, 10);
    const allPk = () => demoState.jobs.flatMap(j => j.packages);
    return wait(350).then(() => {
      if (action === 'requestCode') return { ok: true, message: 'Demo mode: use code 123456.' };
      if (action === 'verifyCode') {
        if (String(body.code).replace(/\D/g, '') !== '123456') throw new Error('Demo mode: the code is 123456.');
        return { ok: true, token: 'demo-' + Date.now() };
      }
      if (action === 'data') { demoState.generated = new Date().toISOString(); return JSON.parse(JSON.stringify(demoState)); }
      if (action === 'feedback') {
        const p = allPk().find(x => x.id === body.packageId);
        p.feedback.push({ date: today, rating: body.rating || null, comment: body.comment || '' });
        return { ok: true, message: 'Thanks. Tam reads every piece of feedback. (Demo: not saved)' };
      }
      if (action === 'checkReply') {
        const t = String(body.text || '').trim().toLowerCase();
        const vague = !body.hasFiles && (t.split(/\s+/).filter(Boolean).length < 3 || /\b(maybe|not sure|dunno|idk|same as before|tbc)\b/.test(t));
        return { ok: true, verdict: vague ? 'unclear' : 'clear', tip: vague ? 'Could you say exactly what the subcontractors should allow for? For example: yes or no, and which areas. (Demo check)' : '' };
      }
      if (action === 'scopeChange') {
        const p = allPk().find(x => x.id === body.packageId);
        const f = p.scope.fields.find(x => x.key === body.field);
        f.pending = { date: today, text: body.text };
        p.timeline.unshift({ at: today, kind: 'client', type: 'Scope change request', text: 'Change requested to "' + f.label + '"' + (body.note ? ': ' + body.note : ''), by: demoState.me.name, files: [] });
        return { ok: true, message: 'Change sent to WeQuote. You will see it here once it is applied. (Demo)' };
      }
      if (action === 'reply') {
        for (const j of demoState.jobs) for (const p of j.packages) {
          const i = p.openActions.findIndex(a => a.id === body.updateId);
          if (i < 0) continue;
          const a = p.openActions.splice(i, 1)[0];
          const vt = body.voice && body.voice.transcript ? '(Voice note) ' + body.voice.transcript : '';
          const files = (body.files || []).map(f => f.name).concat(body.voice ? ['voice-note'] : []);
          p.timeline.unshift({ at: today, kind: 'client', type: body.approve ? 'Client approved' : 'Client reply', text: body.approve ? 'Approved' + (body.text ? ': ' + body.text : '') : [body.text, vt].filter(Boolean).join('\n') || '(attachment only)', by: demoState.me.name, files });
          if (a.type === 'Scope for approval') p.gates[0].state = 'pass';
          if (a.type === 'Quotes for review') p.gates[2].state = 'pass';
          if (!p.openActions.length) p.statusLabel = demoState.phases[p.phase].label;
          j.waitingOnYou = j.packages.reduce((n, q) => n + q.openActions.length, 0);
          return { ok: true, message: body.approve ? 'Approved. We will take it from here. (Demo)' : (a.type === 'Subbie question' ? 'Thanks. We will tidy this up and send it to the subcontractors. (Demo)' : 'Sent. We will get back to you. (Demo)') };
        }
        throw new Error('Not found');
      }
      return { ok: true };
    });
  }

  /* ---------- data ---------- */
  function loadCached() {
    const raw = store.get(K.data);
    if (raw) { try { data = JSON.parse(raw); } catch (e) { data = null; } }
  }
  async function refresh(silent) {
    if (loading) return;
    loading = true;
    const b = document.getElementById('refreshBtn');
    if (b) b.classList.add('spin');
    try {
      data = await api('data');
      store.set(K.data, JSON.stringify(data));
      store.set(K.at, String(Date.now()));
      if (!silent) toast('Up to date');
    } catch (e) {
      if (store.get(K.token)) toast(navigator.onLine ? e.message : 'Offline. Showing your last update.');
    } finally {
      loading = false;
      if (store.get(K.token)) route();
    }
  }
  function findPkg(id) {
    for (const j of (data && data.jobs) || []) for (const p of j.packages) if (p.id === id) return { job: j, pkg: p };
    return null;
  }

  /* ---------- sign in ---------- */
  function signOut(expired) {
    if (!expired && !DEMO) api('logout').catch(() => {});
    [K.token, K.data, K.at].forEach(store.del);
    data = null; demoState = null;
    location.hash = '';
    renderSignIn(expired ? 'Please sign in again.' : '');
  }

  function renderSignIn(note, step) {
    const email = store.get(K.email) || '';
    step = step || 'email';
    app.innerHTML = `
      <div class="signin">
        ${DEMO ? '<div><span class="demo-flag">DEMO with sample data</span></div>' : ''}
        <div class="logo">${ICON.mark}</div>
        <h1>Your quotes,<br><b>live.</b></h1>
        <p class="lead">See where every package is up to: out to subbies, chasing, compared, done.</p>
        ${step === 'email' ? `
          <form id="f1" novalidate>
            <label class="f" for="em">Work email</label>
            <input class="inp" id="em" type="email" inputmode="email" autocomplete="email" placeholder="you@builder.com.au" value="${esc(email)}" required>
            <button class="btn" id="go">Email me a code</button>
            <div class="msg ${note ? 'err' : ''}" id="m1">${esc(note || '')}</div>
          </form>` : `
          <form id="f2" novalidate>
            <label class="f" for="cd">6-digit code sent to ${esc(email)}</label>
            <input class="inp code" id="cd" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" placeholder="••••••" required>
            <button class="btn" id="go2">Sign in</button>
            <div class="msg" id="m2">${esc(note || '')}</div>
            <button type="button" class="link" id="again">Use a different email</button>
          </form>`}
        <p class="fine">Only people WeQuote has invited can sign in. Questions? <a href="mailto:${esc(CFG.SUPPORT_EMAIL || 'hello@wequote.com.au')}">${esc(CFG.SUPPORT_EMAIL || 'hello@wequote.com.au')}</a></p>
      </div>`;
    if (step === 'email') {
      $('#em').focus();
      $('#f1').onsubmit = async e => {
        e.preventDefault();
        const v = $('#em').value.trim();
        const m = $('#m1');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { m.className = 'msg err'; m.textContent = 'Please enter a valid email.'; return; }
        $('#go').disabled = true; $('#go').textContent = 'Sending…';
        try {
          const r = await api('requestCode', { email: v });
          store.set(K.email, v.toLowerCase());
          renderSignIn(r.message, 'code');
        } catch (err) {
          m.className = 'msg err'; m.textContent = err.message;
          $('#go').disabled = false; $('#go').textContent = 'Email me a code';
        }
      };
    } else {
      const cd = $('#cd');
      cd.focus();
      cd.oninput = () => { cd.value = cd.value.replace(/\D/g, '').slice(0, 6); if (cd.value.length === 6) $('#f2').requestSubmit(); };
      $('#again').onclick = () => renderSignIn('', 'email');
      $('#f2').onsubmit = async e => {
        e.preventDefault();
        const m = $('#m2');
        if (cd.value.length !== 6) { m.className = 'msg err'; m.textContent = 'Enter all 6 digits.'; return; }
        $('#go2').disabled = true; $('#go2').textContent = 'Checking…';
        try {
          const r = await api('verifyCode', { email: store.get(K.email), code: cd.value });
          store.set(K.token, r.token);
          app.innerHTML = skeleton();
          await refresh(true);
        } catch (err) {
          m.className = 'msg err'; m.textContent = err.message;
          $('#go2').disabled = false; $('#go2').textContent = 'Sign in';
          cd.select();
        }
      };
    }
  }

  /* ---------- shared pieces ---------- */
  function header(backTo) {
    return `<header class="top" id="top"><div class="wrap">
      ${backTo ? `<button class="back" data-go="${esc(backTo)}">${ICON.back}Back</button>` :
        `<a class="brand" href="#jobs">${ICON.mark}<span>We<b>Quote</b></span></a>`}
      <span class="sp"></span>
      <button class="iconbtn" id="refreshBtn" aria-label="Refresh">${ICON.refresh}</button>
    </div></header>`;
  }
  function skeleton() {
    return header() + `<div class="wrap"><div class="skel" style="height:30px;width:60%;margin:20px 0 10px"></div>
      <div class="stats"><div class="skel" style="height:70px"></div><div class="skel" style="height:70px"></div><div class="skel" style="height:70px"></div></div>
      <div class="skel" style="height:180px;margin-top:20px"></div><div class="skel" style="height:140px;margin-top:12px"></div></div>`;
  }
  function phaseBar(p, nPh) {
    const done = p.phase >= nPh - 1;
    let h = `<div class="bar ${done ? 'done' : ''}" aria-label="Phase ${p.phase + 1} of ${nPh}">`;
    for (let i = 0; i < nPh; i++) h += `<i class="${i < p.phase ? 'on' : i === p.phase ? (done ? 'on' : 'now') : ''}"></i>`;
    return h + '</div>';
  }
  function pill(p, nPh) {
    if (p.openActions.length) return `<span class="pill wait"><span class="dot"></span>Waiting on you</span>`;
    if (p.phase >= nPh - 1) return `<span class="pill done">Done</span>`;
    return `<span class="pill live">${esc(p.statusLabel)}</span>`;
  }
  function actionCard(a, ctx) {
    const isSubbie = /subbie question/i.test(a.type);
    return `<div class="action" data-act="${esc(a.id)}">
      <div class="k">${isSubbie ? 'Subcontractor question' : esc(a.type)}</div>
      ${ctx || a.via ? `<div class="w">${esc([ctx, a.via ? 'Came in ' + a.via : ''].filter(Boolean).join(' · '))}</div>` : ''}
      <p>${esc(a.message)}</p>
      <div class="btns">
        ${a.canApprove ? `<button class="btn small" data-approve="${esc(a.id)}">${ICON.tick.replace('<svg', '<svg width="16" height="16"')}Approve</button>` : ''}
        <button class="btn small ${a.canApprove ? 'ghost' : ''}" data-replyopen="${esc(a.id)}">${a.canApprove ? 'Ask a question' : isSubbie ? 'Answer' : 'Reply'}</button>
      </div>
      <div class="reply" id="r-${esc(a.id)}" data-subbie="${isSubbie ? 1 : ''}" hidden>
        <textarea class="inp" maxlength="2000" placeholder="${isSubbie ? 'Type your answer. We will turn it into a formal note for the subcontractors.' : 'Type your reply…'}"></textarea>
        <div class="tools">
          <button type="button" class="tool" data-rec="${esc(a.id)}">${ICON.mic}<span>Voice note</span></button>
          <label class="tool">${ICON.clip}<span>Attach</span><input type="file" multiple accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt" data-files="${esc(a.id)}" hidden></label>
        </div>
        <div class="recbox" hidden>
          <div class="recrow"><span class="recdot"></span><b class="rect">0:00</b><span class="recnote">Recording… speak naturally.</span>
            <button type="button" class="tool stop" data-stop="${esc(a.id)}">${ICON.stop}<span>Stop</span></button></div>
        </div>
        <div class="voicebox" hidden>
          <div class="recrow"><audio controls preload="metadata"></audio><button type="button" class="chipx" data-delvoice="${esc(a.id)}" aria-label="Remove voice note">${ICON.x}</button></div>
          <label class="f" style="margin-top:8px">What you said <span class="muted">(check and fix the words)</span></label>
          <textarea class="inp vt" maxlength="2000" placeholder="No transcript on this device. We will listen to the voice note."></textarea>
        </div>
        <div class="chips"></div>
        <div class="tip" hidden></div>
        <button class="btn small" style="margin-top:10px" data-send="${esc(a.id)}">Send ${isSubbie ? 'answer' : 'reply'}</button>
        ${isSubbie ? '<p class="fine" style="margin-top:8px">Tam checks every answer before it goes to subcontractors. They never see your name or company.</p>' : ''}
      </div>
    </div>`;
  }

  /* reply drafts: files + voice per open item, kept in memory */
  const drafts = {};
  const draftOf = id => (drafts[id] = drafts[id] || { files: [], voice: null });
  const MAX_FILES = 3, MAX_MB = 8;
  function fileToB64(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result).split(',')[1] || '');
      r.onerror = () => rej(new Error('Could not read ' + file.name));
      r.readAsDataURL(file);
    });
  }
  function renderChips(id) {
    const box = document.getElementById('r-' + id);
    if (!box) return;
    box.querySelector('.chips').innerHTML = draftOf(id).files.map((f, i) =>
      `<span class="chip">${ICON.doc}<span>${esc(f.name)}</span><button type="button" class="chipx" data-delfile="${esc(id)}:${i}" aria-label="Remove ${esc(f.name)}">${ICON.x}</button></span>`).join('');
    box.querySelectorAll('[data-delfile]').forEach(b => b.onclick = () => {
      const [aid, i] = b.dataset.delfile.split(':');
      draftOf(aid).files.splice(Number(i), 1); renderChips(aid);
    });
  }

  let rec = null; // { id, mr, chunks, sr, t0, timer, transcript }
  async function startRecording(id) {
    const box = document.getElementById('r-' + id);
    if (rec) return toast('Already recording.');
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Voice notes are not supported here. Try the installed app or type instead.');
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { return toast('Microphone blocked. Allow it in your browser settings, or type instead.'); }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/aac'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    rec = { id, mr, chunks: [], t0: Date.now(), transcript: '', stream };
    mr.ondataavailable = e => { if (e.data && e.data.size) rec.chunks.push(e.data); };
    mr.onstop = () => finishRecording(id);
    mr.start(1000);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      try {
        const sr = new SR(); sr.lang = 'en-AU'; sr.continuous = true; sr.interimResults = true;
        sr.onresult = ev => {
          let fin = '', live = '';
          for (let i = 0; i < ev.results.length; i++) (ev.results[i].isFinal ? (fin += ev.results[i][0].transcript + ' ') : (live += ev.results[i][0].transcript));
          rec && (rec.transcript = fin.trim());
          const n = box.querySelector('.recnote'); if (n) n.textContent = (fin + live).trim().slice(-90) || 'Listening…';
        };
        sr.onerror = () => {};
        sr.start(); rec.sr = sr;
      } catch (e) { /* recording still works without a transcript */ }
    }
    box.querySelector('.recbox').hidden = false;
    box.querySelector('[data-rec]').disabled = true;
    rec.timer = setInterval(() => {
      const s = Math.floor((Date.now() - rec.t0) / 1000);
      box.querySelector('.rect').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if (s >= 180) stopRecording(); // 3-minute cap keeps uploads small
    }, 500);
  }
  function stopRecording() {
    if (!rec) return;
    clearInterval(rec.timer);
    try { rec.sr && rec.sr.stop(); } catch (e) {}
    try { rec.mr.state !== 'inactive' && rec.mr.stop(); } catch (e) {}
    rec.stream.getTracks().forEach(t => t.stop());
  }
  function finishRecording(id) {
    const r = rec; rec = null;
    const box = document.getElementById('r-' + id);
    const blob = new Blob(r.chunks, { type: (r.mr.mimeType || 'audio/webm') });
    if (!box) return;
    box.querySelector('.recbox').hidden = true;
    box.querySelector('[data-rec]').disabled = false;
    if (blob.size < 800) return toast('That recording was empty. Try again.');
    if (blob.size > MAX_MB * 1048576) return toast('Voice note too long. Keep it under 3 minutes.');
    // speech results can land just after stop, so wait a moment before filling the transcript
    setTimeout(() => {
      draftOf(id).voice = { blob, type: blob.type };
      const vb = box.querySelector('.voicebox');
      vb.hidden = false;
      vb.querySelector('audio').src = URL.createObjectURL(blob);
      vb.querySelector('.vt').value = r.transcript || '';
    }, 400);
  }

  async function sendReply(id, btn, force) {
    const box = document.getElementById('r-' + id);
    const ta = box.querySelector('textarea');
    const d = draftOf(id);
    const text = ta.value.trim();
    const transcript = d.voice ? box.querySelector('.vt').value.trim() : '';
    if (!text && !d.files.length && !d.voice) { ta.focus(); return toast('Type something, record a voice note or attach a file.'); }
    const label = btn.textContent;
    btn.disabled = true;
    const tip = box.querySelector('.tip');
    try {
      if (box.dataset.subbie && !force) {
        btn.textContent = 'Checking…';
        const c = await api('checkReply', { updateId: id, text: [text, transcript].filter(Boolean).join('\n'), hasFiles: d.files.length > 0 });
        if (c.verdict === 'unclear') {
          tip.hidden = false;
          tip.innerHTML = `<b>Quick check</b><span>${esc(c.tip)}</span><div class="btns"><button type="button" class="btn small ghost" data-addmore>Add more</button><button type="button" class="btn small ghost" data-sendanyway>Send as is</button></div>`;
          tip.querySelector('[data-addmore]').onclick = () => { tip.hidden = true; ta.focus(); };
          tip.querySelector('[data-sendanyway]').onclick = () => { tip.hidden = true; sendReply(id, btn, true); };
          btn.disabled = false; btn.textContent = label;
          return;
        }
      }
      btn.textContent = d.files.length || d.voice ? 'Uploading…' : 'Sending…';
      const files = [];
      for (const f of d.files) files.push({ name: f.name, type: f.type, data: await fileToB64(f) });
      const voice = d.voice ? { type: d.voice.type, data: await fileToB64(d.voice.blob), transcript } : null;
      const r = await api('reply', { updateId: id, text, files, voice });
      delete drafts[id];
      toast(r.message);
      await refresh(true);
    } catch (e) {
      toast(e.message); btn.disabled = false; btn.textContent = label;
    }
  }

  function wireActions() {
    app.querySelectorAll('[data-replyopen]').forEach(b => b.onclick = () => {
      const box = document.getElementById('r-' + b.dataset.replyopen);
      box.hidden = !box.hidden;
      if (!box.hidden) { box.querySelector('textarea').focus(); renderChips(b.dataset.replyopen); }
    });
    app.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => startRecording(b.dataset.rec));
    app.querySelectorAll('[data-stop]').forEach(b => b.onclick = () => stopRecording());
    app.querySelectorAll('[data-delvoice]').forEach(b => b.onclick = () => {
      draftOf(b.dataset.delvoice).voice = null;
      document.getElementById('r-' + b.dataset.delvoice).querySelector('.voicebox').hidden = true;
    });
    app.querySelectorAll('[data-files]').forEach(inp => inp.onchange = () => {
      const id = inp.dataset.files, d = draftOf(id);
      for (const f of Array.from(inp.files || [])) {
        if (d.files.length >= MAX_FILES) { toast('Up to ' + MAX_FILES + ' files per answer.'); break; }
        if (f.size > MAX_MB * 1048576) { toast(f.name + ' is over ' + MAX_MB + ' MB.'); continue; }
        d.files.push(f);
      }
      inp.value = '';
      renderChips(id);
    });
    app.querySelectorAll('[data-send]').forEach(b => b.onclick = () => sendReply(b.dataset.send, b, false));
    app.querySelectorAll('[data-approve]').forEach(b => b.onclick = async () => {
      if (!b.dataset.armed) { // two taps, no browser dialog (blocked in some app shells)
        b.dataset.armed = '1'; b.textContent = 'Tap again to approve';
        setTimeout(() => { if (b.isConnected && !b.disabled) { delete b.dataset.armed; b.innerHTML = ICON.tick.replace('<svg', '<svg width="16" height="16"') + 'Approve'; } }, 4000);
        return;
      }
      b.disabled = true;
      try { const r = await api('reply', { updateId: b.dataset.approve, approve: true }); toast(r.message); await refresh(true); }
      catch (e) { toast(e.message); b.disabled = false; }
    });
  }
  function wireCommon() {
    const rb = document.getElementById('refreshBtn');
    if (rb) rb.onclick = () => refresh(false);
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
    const top = document.getElementById('top');
    if (top) window.onscroll = () => top.classList.toggle('scrolled', window.scrollY > 4);
  }

  /* ---------- home ---------- */
  function renderHome() {
    const nPh = data.phases.length;
    const all = data.jobs.flatMap(j => j.packages.map(p => ({ p, j })));
    const waiting = all.flatMap(({ p, j }) => p.openActions.map(a => ({ a, p, j })));
    const active = all.filter(({ p }) => p.phase < nPh - 1).length;
    const done = all.length - active;
    const first = (data.me.name || '').split(' ')[0];
    const at = Number(store.get(K.at)) || Date.now();
    const sorted = data.jobs.slice().sort((a, b) => {
      const aDone = a.packages.every(p => p.phase >= nPh - 1), bDone = b.packages.every(p => p.phase >= nPh - 1);
      if (aDone !== bDone) return aDone ? 1 : -1;
      return (b.waitingOnYou - a.waitingOnYou) || String(a.quotesDue).localeCompare(String(b.quotesDue));
    });

    app.innerHTML = header() + `<div class="wrap">
      ${DEMO ? '<div style="margin-top:12px"><span class="demo-flag">DEMO with sample data</span></div>' : ''}
      <div class="hello">G'day${first ? ' ' + esc(first) : ''}.</div>
      <p class="sub">${esc(data.me.company || '')}${data.me.company ? ' · ' : ''}Updated ${ago(at)}</p>
      <div class="stats">
        <div class="stat"><div class="n">${active}</div><div class="l">In progress</div></div>
        <div class="stat ${waiting.length ? 'hot' : ''}"><div class="n">${waiting.length}</div><div class="l">Waiting on you</div></div>
        <div class="stat"><div class="n">${done}</div><div class="l">Done</div></div>
      </div>
      ${waiting.length ? `<h2 class="sec">Waiting on you</h2>${waiting.map(w => actionCard(w.a, w.p.trade + ' · ' + w.j.project)).join('')}` : ''}
      <h2 class="sec">Your jobs</h2>
      ${sorted.length ? sorted.map(j => {
        const dd = daysTo(j.quotesDue);
        const allDone = j.packages.every(p => p.phase >= nPh - 1);
        return `<div class="card">
          <div class="job-h"><div><div class="t">${esc(j.project)}</div>
            <div class="m">${esc(j.suburb)}${j.quotesDue ? ' · Quotes due ' + fmt(j.quotesDue, true) : ''}</div></div>
            <span class="badge">${allDone ? '<span class="pill done">Complete</span>' : (dd != null && dd >= 0 && dd <= 3 ? `<span class="pill live">${dd === 0 ? 'Due today' : dd + ' day' + (dd > 1 ? 's' : '') + ' left'}</span>` : '')}</span>
          </div>
          ${j.packages.map(p => `<button class="pkg" data-go="#pkg-${esc(p.id)}">
            <span class="tc">${esc(p.tradeCode.slice(0, 5))}</span>
            <span class="mid"><div class="nm">${esc(p.trade)}</div>
              <div class="row2">${pill(p, nPh)}<span>${p.counts.received} of ${Math.max(p.counts.invited, 3)} quotes</span></div>
              ${phaseBar(p, nPh)}</span>
            <span class="chev">${ICON.chev}</span>
          </button>`).join('')}
        </div>`;
      }).join('') : `<div class="card empty">No quote packages yet. When we start one for you, it shows up here.</div>`}
      ${installBanner()}
      <div class="foot">Signed in as ${esc(data.me.email)} · <button id="so">Sign out</button></div>
    </div>`;
    wireCommon(); wireActions(); wireInstall();
    $('#so').onclick = () => signOut(false);
  }

  /* ---------- package ---------- */
  function renderPackage(id, tab) {
    const f = findPkg(id);
    if (!f) { location.hash = '#jobs'; return; }
    const { job, pkg } = f;
    const P = data.phases, nPh = P.length;
    tab = tab || 'progress';
    const c = pkg.counts;

    let body = '';
    if (tab === 'progress') {
      let steps = '';
      P.forEach((ph, i) => {
        const st = i < pkg.phase || (i === pkg.phase && i === nPh - 1) ? 'done' : i === pkg.phase ? 'now' : 'todo';
        steps += `<div class="step ${st}"><div class="ic">${st === 'done' ? ICON.tick : i + 1}</div>
          <div class="tx"><b>${esc(ph.label)}</b><span>${esc(st === 'now' ? ph.blurb : st === 'done' && i === nPh - 1 && pkg.deliveredDate ? 'Delivered ' + fmt(pkg.deliveredDate, true) : st === 'todo' ? '' : ph.blurb)}</span></div></div>`;
        pkg.gates.filter(g => g.after === i).forEach(g => {
          steps += `<div class="gate ${g.state}"><span class="dm"></span><span class="gl">Gate: ${esc(g.label)}${g.state === 'wait' ? ' · waiting on you' : g.state === 'pass' ? ' ✓' : ''} ${g.detail && g.state !== 'pass' ? `<span class="gd">(${esc(g.detail)})</span>` : ''}</span></div>`;
        });
      });
      body = `
        ${pkg.openActions.map(a => actionCard(a)).join('')}
        <div class="counts" style="${pkg.openActions.length ? 'margin-top:14px' : ''}">
          <div><b>${c.invited}</b><span>Invited</span></div>
          <div><b>${c.received}</b><span>Quotes in</span></div>
          <div><b>${c.chases}</b><span>Follow-ups</span></div>
          <div><b>${c.declined}</b><span>Declined</span></div>
        </div>
        <div class="steps">${steps}</div>
        <p class="fine" style="margin-top:12px">We keep subcontractor names and prices out of the app. You get the full comparison when the package is delivered.</p>`;
    } else if (tab === 'scope') {
      const sc = pkg.scope || { fields: [] };
      body = `<div class="card scope">
        <div class="scope-h"><b>Scope of works</b><span>What we asked subcontractors to price. Spot something wrong? Suggest a fix and we will update it${c.invited ? ' and tell the subcontractors' : ''}.</span>
          ${sc.link ? `<a class="btn small ghost" href="${esc(sc.link)}" target="_blank" rel="noopener">${ICON.doc}Full scope document</a>` : ''}</div>
        ${sc.fields.map(f => `<div class="sf" data-sf="${esc(f.key)}">
          <div class="sl">${esc(f.label)}</div>
          <div class="sv">${f.value ? esc(f.isDate ? fmt(f.value, true) : f.value) : '<span class="muted">Not set yet</span>'}</div>
          ${f.pending ? `<div class="pend"><b>Change requested ${fmt(f.pending.date)}</b> · waiting on WeQuote<div>${esc(f.pending.text)}</div></div>` : ''}
          ${!sc.locked && !f.pending && !f.isDate ? `<button class="link sfe" data-edit="${esc(f.key)}">${ICON.edit}Suggest a change</button>
          <div class="sfform" hidden>
            <textarea class="inp" maxlength="2000">${esc(f.value)}</textarea>
            <input class="inp note" maxlength="300" placeholder="Why? (optional, e.g. addendum 2 changed this)">
            <div class="btns" style="margin-top:8px"><button class="btn small" data-savescope="${esc(f.key)}">Send change</button><button class="btn small ghost" data-cancelscope>Cancel</button></div>
          </div>` : ''}
        </div>`).join('')}
        ${sc.locked ? '<p class="fine" style="margin:4px 16px 14px">This package is done, so the scope is locked.</p>' : ''}
      </div>`;
    } else if (tab === 'activity') {
      body = pkg.timeline.length ? `<div class="card" style="padding:16px 16px 4px"><div class="tl">${pkg.timeline.map(e => `
        <div class="ev k-${esc(e.kind)}"><div class="d">${fmt(e.at, true)}</div>
          <div class="x">${e.type ? `<span class="ty">${esc(e.type)}:</span> ` : ''}${esc(e.text)}</div>
          ${(e.files || []).length ? `<div class="evf">${e.files.map(f => `<span class="chip sm">${ICON.doc}<span>${esc(f)}</span></span>`).join('')}</div>` : ''}
          ${e.kind === 'client' ? `<div class="by">${esc(e.by)}</div>` : ''}</div>`).join('')}</div></div>`
        : `<div class="card empty">Nothing yet. Activity shows up here as we work on the package.</div>`;
    } else {
      body = `<div class="card" style="padding:16px">
        <b style="font-size:16px">How are we going on this package?</b>
        <p class="sub" style="margin:4px 0 10px">Your feedback goes straight to Tam.</p>
        <div class="stars" id="stars">${[1, 2, 3, 4, 5].map(n => `<button data-star="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">${ICON.star}</button>`).join('')}</div>
        <textarea class="inp" id="fbc" maxlength="2000" placeholder="What worked, what didn't, anything we should change?"></textarea>
        <button class="btn" id="fbs">Send feedback</button>
        ${pkg.feedback.length ? `<h2 class="sec" style="margin-top:22px">Your earlier feedback</h2>${pkg.feedback.slice().reverse().map(fb => `
          <div class="fb-old"><span class="s">${fb.rating ? '★'.repeat(fb.rating) + '<span style="color:#E6DCDB">' + '★'.repeat(5 - fb.rating) + '</span>' : ''}</span>
          <span style="color:var(--ink3);font-size:12px;margin-left:6px">${fmt(fb.date, true)}</span><div>${esc(fb.comment)}</div></div>`).join('')}` : ''}
      </div>`;
    }

    app.innerHTML = header('#jobs') + `<div class="wrap">
      <div class="ph"><div class="code">${esc(pkg.id)}</div><h1>${esc(pkg.trade)}</h1>
        <div class="m">${esc(job.project)} · ${esc(job.suburb)}</div>
        <div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${pill(pkg, nPh)}
          ${pkg.dueDate && pkg.phase < nPh - 1 ? `<span class="pill">Subbie quotes due ${fmt(pkg.dueDate)}</span>` : ''}</div>
        <div style="margin-top:12px">${phaseBar(pkg, nPh)}</div>
      </div>
      <div class="tabs" role="tablist">
        ${[['progress', 'Progress'], ['scope', 'Scope'], ['activity', 'Activity'], ['feedback', 'Feedback']].map(([k, l]) =>
          `<button role="tab" class="${tab === k ? 'on' : ''}" data-tab="${k}">${l}${k === 'progress' && pkg.openActions.length ? ' •' : ''}</button>`).join('')}
      </div>
      ${body}
    </div>`;
    wireCommon(); wireActions();
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { currentTab = b.dataset.tab; renderPackage(id, currentTab); });
    app.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
      const sf = b.closest('.sf'); b.hidden = true; sf.querySelector('.sfform').hidden = false; sf.querySelector('textarea').focus();
    });
    app.querySelectorAll('[data-cancelscope]').forEach(b => b.onclick = () => renderPackage(id, 'scope'));
    app.querySelectorAll('[data-savescope]').forEach(b => b.onclick = async () => {
      const sf = b.closest('.sf'), ta = sf.querySelector('textarea'), note = sf.querySelector('.note');
      const old = (pkg.scope.fields.find(f => f.key === b.dataset.savescope) || {}).value || '';
      if (!ta.value.trim() || ta.value.trim() === old.trim()) return toast('Change the wording first.');
      b.disabled = true; b.textContent = 'Sending…';
      try { const r = await api('scopeChange', { packageId: pkg.id, field: b.dataset.savescope, text: ta.value.trim(), note: note.value.trim() }); toast(r.message); await refresh(true); }
      catch (e) { toast(e.message); b.disabled = false; b.textContent = 'Send change'; }
    });
    if (tab === 'feedback') {
      let rating = 0;
      app.querySelectorAll('[data-star]').forEach(b => b.onclick = () => {
        rating = Number(b.dataset.star);
        app.querySelectorAll('[data-star]').forEach(x => x.classList.toggle('on', Number(x.dataset.star) <= rating));
      });
      $('#fbs').onclick = async () => {
        const comment = $('#fbc').value.trim();
        if (!rating && !comment) return toast('Pick a rating or write a comment.');
        $('#fbs').disabled = true; $('#fbs').textContent = 'Sending…';
        try { const r = await api('feedback', { packageId: pkg.id, rating, comment }); toast(r.message); await refresh(true); }
        catch (e) { toast(e.message); $('#fbs').disabled = false; $('#fbs').textContent = 'Send feedback'; }
      };
    }
  }

  /* ---------- install prompt ---------- */
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function installBanner() {
    if (isStandalone() || store.get(K.noInstall)) return '';
    if (installEvt) return `<div class="install"><p><b>Install the WeQuote app</b>One tap from your home screen.</p><button class="btn small" id="inst">Install</button><button class="x" id="instx" aria-label="Dismiss">×</button></div>`;
    if (isIOS()) return `<div class="install"><p><b>Add WeQuote to your Home Screen</b>In Safari tap Share, then "Add to Home Screen".</p><button class="x" id="instx" aria-label="Dismiss">×</button></div>`;
    return '';
  }
  function wireInstall() {
    const i = document.getElementById('inst'), x = document.getElementById('instx');
    if (i) i.onclick = async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; route(); };
    if (x) x.onclick = () => { store.set(K.noInstall, '1'); route(); };
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (data) route(); });

  /* ---------- router ---------- */
  function route() {
    if (!store.get(K.token)) return renderSignIn();
    if (!data) { app.innerHTML = skeleton(); return; }
    const m = location.hash.match(/^#pkg-([A-Za-z0-9-]+)$/);
    if (m) renderPackage(m[1], currentTab);
    else renderHome();
  }
  window.addEventListener('hashchange', () => { currentTab = 'progress'; route(); window.scrollTo(0, 0); });
  document.addEventListener('visibilitychange', () => {
    const at = Number(store.get(K.at)) || 0;
    if (document.visibilityState === 'visible' && store.get(K.token) && Date.now() - at > 60000) refresh(true);
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  loadCached();
  route();
  if (store.get(K.token)) refresh(true);
})();
