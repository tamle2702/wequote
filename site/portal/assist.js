/* WeQuote Portal, Contacts: tell Claude who to add or what changed. Type it, say it, or attach a certificate or business card.
   Claude saves it straight away, lists what it changed, and each message can be undone.
   LIVE: p.contactChat (backend/Assist.gs). DEMO: a simple word matcher over the sample contacts in this browser. */
(function () {
  'use strict';
  let H = null, X = null;       // X: helpers from contacts.js
  const S = { msgs: [], text: '', files: [], busy: false, rec: null, note: '' };
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const esc = s => H.esc(s == null ? '' : s), live = () => H.live && H.live.on();
  const off = () => live() && !((H.live.docs && H.live.docs()) || {}).ai;

  function html(c) {
    return `<section class="as" aria-label="Tell Claude">${inner(c)}</section>`;
  }
  function inner(c) {
    const eg = c ? `Their mobile is now 0491 570 159` : 'Add Kim Vo, estimator at Alpha Painting, 0491 570 159';
    return `${S.msgs.length ? `<div class="asm" aria-live="polite">${S.msgs.map((m, i) => c && i < S.msgs.length - 2 ? '' : m.me ? `<div class="m me"><div class="tx">${esc(m.text)}</div>${m.files.length ? `<div class="files">${m.files.map(f => `<span>${esc(f)}</span>`).join('')}</div>` : ''}</div>`
        : `<div class="m them"><div class="tx">${esc(m.text)}</div>${m.done.length ? `<ul class="asd ${m.undone ? 'un' : ''}">${m.done.map(d => `<li><button type="button" data-asgo="${esc(d.id)}">${esc(d.label)}</button>${d.detail ? `<span>${esc(d.detail)}</span>` : ''}</li>`).join('')}</ul>${m.undone ? '<p class="asu">Undone</p>' : `<button type="button" class="sublink plain" data-asundo="${i}">Undo</button>`}` : ''}</div>`).join('')}${S.busy ? '<div class="m them"><div class="tx muted">Working on it</div></div>' : ''}</div>` : ''}
      <form class="asf"><label class="asl" for="ast">Tell Claude who to add or what changed</label>
        <textarea id="ast" rows="2" maxlength="6000" placeholder="${esc(eg)}">${esc(S.text)}</textarea>
        ${S.files.length ? `<ul class="asfl">${S.files.map((f, i) => `<li>${esc(f.name)}<button type="button" data-asrm="${i}" aria-label="Remove ${esc(f.name)}">✕</button></li>`).join('')}</ul>` : ''}
        <div class="asb"><label class="btn ghost sm asat">Attach<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" multiple></label>${Rec ? `<button type="button" class="btn ghost sm ${S.rec ? 'on' : ''}" data-asmic aria-pressed="${!!S.rec}">${S.rec ? 'Stop' : 'Speak'}</button>` : ''}<span class="asn" role="status">${esc(S.note || (S.rec ? 'Listening' : off() ? 'Claude isn\'t switched on yet.' : ''))}</span><button class="btn sm" ${S.busy || off() ? 'disabled' : ''}>Send</button></div></form>`;
  }

  function bind(el, c, re) {
    const box = el.querySelector('.as'); if (!box) return;
    const draw = focus => { if (!box.isConnected) return; box.innerHTML = inner(c); wire(); const m = box.querySelector('.asm'); if (m) m.scrollTop = m.scrollHeight; if (focus) { const t = box.querySelector('#ast'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); } };
    const say = t => { S.note = t; const n = box.querySelector('.asn'); if (n) n.textContent = t; };
    const add = async fs => {
      for (const f of [...fs]) {
        if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(f.type)) { say(/^audio/.test(f.type) ? 'Claude can\'t listen to a recording. Press Speak and say it instead.' : 'Attach a PDF or a photo.'); continue; }
        if (f.size > 8 * 1048576) { say('Each file must be under 8 MB.'); continue; }
        if (S.files.length >= 3) { say('Three files at a time.'); break; }
        const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.readAsDataURL(f); });
        S.files.push({ name: f.name, type: f.type, data }); S.note = '';
      }
      const n = S.note; draw(true); if (n) say(n);
    };
    function wire() {
      const F = box.querySelector('form'), T = box.querySelector('textarea');
      const grow = () => { T.style.height = 'auto'; T.style.height = Math.min(T.scrollHeight + 2, 220) + 'px'; };
      T.oninput = () => { S.text = T.value; if (S.note) say(''); grow(); }; if (S.text) grow();
      T.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); F.requestSubmit(); } };
      box.querySelector('input[type=file]').onchange = e => add(e.target.files);
      box.ondragover = e => e.preventDefault(); box.ondrop = e => { e.preventDefault(); add(e.dataTransfer.files); };
      box.querySelectorAll('[data-asrm]').forEach(b => b.onclick = () => { S.files.splice(+b.dataset.asrm, 1); draw(true); });
      box.querySelectorAll('[data-asgo]').forEach(b => b.onclick = () => X.open(b.dataset.asgo, re));
      box.querySelectorAll('[data-asundo]').forEach(b => b.onclick = async () => { const m = S.msgs[+b.dataset.asundo]; b.disabled = true; try { await undo(m); m.undone = true; if (live()) H.live.refresh(); re('Undone'); } catch (e) { b.disabled = false; say(e.message); } });
      const mic = box.querySelector('[data-asmic]'); if (mic) mic.onclick = () => S.rec ? S.rec.stop() : listen(draw, say);
      F.onsubmit = e => { e.preventDefault(); send(); };
    }
    async function send() {
      const text = S.text.trim(), files = S.files; if (S.busy || off() || (!text && !files.length)) return;
      if (S.rec) S.rec.stop();
      const history = S.msgs.slice(-8).map(m => ({ me: !!m.me, text: m.text + (m.done && m.done.length ? ' [' + m.done.map(d => d.label + ' (' + d.id + ')').join('; ') + (m.undone ? ', then undone' : '') + ']' : '') }));
      S.msgs.push({ me: true, text, files: files.map(f => f.name) }); S.text = ''; S.files = []; S.busy = true; S.note = ''; draw(true);
      let r;
      try { r = live() ? await H.live.call('p.contactChat', { text, files, history, company: c ? (c.kind === 'Company' ? c.id : c.co) : '' }) : await demo(text, files, c); }
      catch (x) { S.busy = false; S.msgs.pop(); S.text = text; S.files = files; draw(true); say(x.message); return; }
      S.busy = false; S.msgs.push({ text: r.text, done: r.done || [], id: r.id, snap: r.snap });
      if ((r.done || []).length) { if (live()) H.live.refresh(); re(); const n = document.querySelector('#ast'); if (n) n.focus({ preventScroll: true }); } else draw(true);
    }
    wire(); const m = box.querySelector('.asm'); if (m) m.scrollTop = m.scrollHeight;
  }

  function listen(draw, say) {
    const r = new Rec(), base = S.text ? S.text.replace(/\s*$/, ' ') : ''; let fin = '';
    r.lang = 'en-AU'; r.continuous = true; r.interimResults = true;
    r.onresult = e => { let mid = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t; else mid += t; } S.text = (base + fin + mid).replace(/\s+/g, ' '); const T = document.querySelector('#ast'); if (T) { T.value = S.text; T.dispatchEvent(new Event('input')); } };
    r.onerror = e => { S.note = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Allow it in the browser, or type instead.' : e.error === 'no-speech' ? 'I didn\'t hear anything.' : e.error === 'aborted' ? '' : 'The microphone stopped. Try again or type it.'; };
    r.onend = () => { S.rec = null; draw(true); };
    try { r.start(); S.rec = r; S.note = ''; draw(); } catch (e) { S.rec = null; say('The microphone isn\'t available here.'); }
  }

  const undo = m => live() ? H.live.call('p.contactChat', { op: 'undo', id: m.id }) : Promise.resolve().then(() => { H.DB().contacts = JSON.parse(m.snap); H.save(); });

  /* ---------------------------------------------------------------- sample reader: enough to try the idea, not Claude */
  const base = n => n.replace(/\(.*?\)|\bpty\b|\bltd\b/gi, '').trim();
  async function demo(text, files, c) {
    await new Promise(r => setTimeout(r, 700));
    const all = X.list(), snap = JSON.stringify(all), done = [], low = text.toLowerCase(), cos = all.filter(x => x.kind === 'Company');
    const here = c && (c.kind === 'Company' ? c : all.find(x => x.id === c.co));
    const co = cos.filter(x => low.includes(base(x.name).toLowerCase()) || low.includes(base(x.name).toLowerCase().split(' ').slice(0, 2).join(' '))).sort((a, b) => b.name.length - a.name.length)[0] || here || null;
    const email = (text.match(/[^\s,;<>]+@[^\s,;<>]+\.[a-z]+/i) || [])[0] || '', phone = (text.match(/(?:\+?61|0)[\d ]{8,12}\d/) || [])[0] || '', abn = (text.match(/\babn\D{0,5}((?:\d ?){11})/i) || [])[1] || '';
    const title = (text.match(/\b(senior estimator|estimating manager|estimator|project manager|contracts administrator|director|owner|office manager|foreman|supervisor)\b/i) || [])[0] || '', cap = title && title[0].toUpperCase() + title.slice(1).toLowerCase();
    const stamp = (x, t) => (x.log = x.log || []).push({ by: 'Claude', at: H.nowStamp(), type: 'ai', text: t });
    const ph = x => { if (/^(\+?61|0)4/.test(phone.replace(/[^\d+]/g, ''))) x.mob = phone; else x.off = phone; };
    const out = t => { H.save(); return { text: t, done, snap, id: '' }; }, list = o => o.filter(Boolean).join(', ');
    if (files.length) {
      if (!co) return out('Which company is this for?');
      const f = files[0], type = /work ?cover|worksafe/i.test(f.name + ' ' + text) ? 'WorkCover' : /licen[cs]e|registration/i.test(f.name) ? 'Licence or registration' : /swms/i.test(f.name) ? 'SWMS' : /^image/.test(f.type) && !/insur|liab|cert/i.test(f.name + text) ? 'Other' : 'Public liability', exp = type === 'Other' || type === 'SWMS' ? '' : H.addD(365);
      window.WQCoDocs.put(co, { type, expiry: exp, cover: type === 'Public liability' ? 20 : '' }, f);
      done.push({ id: co.id, label: (type === 'Other' ? 'File' : type) + ' filed for ' + co.name, detail: exp ? 'expires ' + window.WQCoDocs.long(exp) + (type === 'Public liability' ? ', $20 million' : '') : f.name });
      return out('Filed. This is the sample portal, so the expiry date is made up. The real one reads it off your file.');
    }
    const known = all.find(x => x.kind === 'Person' && low.includes(x.name.toLowerCase())) || (c && c.kind === 'Person' && !/\badd\b/i.test(text) ? c : null);
    const nm = (text.match(/\b(?:[Aa]dd|[Mm]et|[Nn]ew contact|[Ss]poke to|[Tt]his is)\s+([A-Z][\w'’-]+(?:\s+[A-Z][\w'’-]+)+)/) || text.match(/^([A-Z][\w'’-]+\s+[A-Z][\w'’-]+)\s+(?:is|works|from|at)\b/) || [])[1];
    const nco = (text.match(/\b(?:add|new)\s+(?:a\s+)?(?:new\s+)?(?:company|subbie|subcontractor|builder|client|painter|tiler)\s+(?:called\s+|named\s+)?([^,.]+)/i) || [])[1];
    if (nco && !cos.some(x => base(x.name).toLowerCase() === base(nco).toLowerCase())) {
      const x = X.make('Company', nco.trim(), /builder|client/i.test(text) ? 'Client' : 'Subcontractor'); x.email = email; ph(x); if (abn) x.abn = abn.trim(); stamp(x, 'Added from the chat.');
      done.push({ id: x.id, label: 'Added ' + x.name, detail: list([phone, email]) }); return out(`Added ${x.name} as a ${x.type.toLowerCase()}. I don't have the name of anyone there yet.`);
    }
    if (known) {
      const moved = co && co.id !== known.co && /\b(at|to|with|for|joined|moved)\b/i.test(text), was = known.co;
      if (moved) known.co = co.id; if (phone) ph(known); if (email) known.email = email; if (cap) known.title = cap;
      if (moved || phone || email || cap) { stamp(known, 'Details updated from the chat.'); done.push({ id: known.id, label: moved ? `Moved ${known.name} to ${co.name}` : 'Updated ' + known.name, detail: list([cap, phone, email]) }); return out(moved && was ? 'Moved. Check their old work email still suits.' : 'Updated.'); }
      stamp(known, text); done.push({ id: known.id, label: 'Note on ' + known.name, detail: text }); return out('Saved as a note.');
    }
    if (nm) {
      const x = X.make('Person', nm, co ? co.type : 'Subcontractor', co ? co.id : ''); x.title = cap; x.email = email; if (phone) ph(x); stamp(x, 'Added from the chat.');
      done.push({ id: x.id, label: 'Added ' + nm + (co ? ' at ' + co.name : ''), detail: list([cap, phone, email]) }); return out(co ? `Added ${nm}.` : `Added ${nm}. Which company are they with?`);
    }
    if (co && (phone || email || abn)) { if (phone) ph(co); if (email) co.email = email; if (abn) co.abn = abn.trim(); stamp(co, 'Details updated from the chat.'); done.push({ id: co.id, label: 'Updated ' + co.name, detail: list([phone, email, abn && 'ABN ' + abn.trim()]) }); return out('Updated.'); }
    if (co) { stamp(co, text); done.push({ id: co.id, label: 'Note on ' + co.name, detail: text }); return out('Saved as a note.'); }
    return out('Who is this about? Give me a name or a company.');
  }
  window.WQAssist = { use(h, x) { H = h; X = x; return this; }, html, bind };
})();
