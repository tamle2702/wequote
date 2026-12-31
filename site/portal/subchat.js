/* WeQuote Portal, trade page: the subbies on a trade, grouped by where they're up to, and a chat with each one by email or text.
   LIVE: p.subchat (backend/Subchat.gs). DEMO: made-up conversations in this browser. Nothing is sent unless someone presses Send. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $$ = n => '$' + Number(n || 0).toLocaleString('en-AU', { maximumFractionDigits: 2 });
  const when = iso => { if (!iso) return ''; const d = new Date(iso), now = new Date(), t = d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }); return d.toDateString() === now.toDateString() ? t : d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + ', ' + t; };
  const draft = {}, tab = {}, key = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const quoted = (t, r) => (t.quotes || []).find(q => q.rfqId === r.id), out = r => /declin|unsubscribed/i.test(r.status);
  const turn = r => !!r.talk && !r.talk.us && !out(r);   // they spoke last

  function groups(t) {
    const g = { invited: [], quote: [], asked: [], out: [] };
    (t.rfqs || []).forEach(r => g[out(r) ? 'out' : quoted(t, r) ? 'quote' : r.talk && r.talk.replied ? 'asked' : 'invited'].push(r));
    return g;
  }
  const toAnswer = t => (t.rfqs || []).filter(r => turn(r) && !quoted(t, r)).length;

  function row(t, r, ctx) {
    const q = quoted(t, r), k = r.talk, dnc = r.contact && r.contact.dnc;
    const line = k ? `${k.us ? 'You' : 'They'} ${k.ch === 'Text' ? 'texted' : 'emailed'} ${when(k.at)}${k.text ? ': ' + k.text : ''}` : r.sent ? 'Invited ' + new Date(r.sent + 'T00:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + ', no reply yet' : 'Not sent yet';
    return `<li class="sr"><div class="srn">${ctx.name(t, r)}<p>${esc(line)}</p></div>${q && q.amt ? `<b class="sra">${$$(q.amt)}</b>` : ''}
      <div class="srb">${turn(r) && !q ? '<span class="qtag">Your turn</span>' : ''}${ctx.call(r)}${dnc ? '' : `<button type="button" class="btn ghost sm" data-chat="${esc(r.id)}" aria-label="Chat with ${esc(r.sub)}">Chat</button>`}</div></li>`;
  }
  const list = (h, a, t, ctx, note) => a.length ? `<h4 class="srh">${h} <span>${a.length}</span></h4>${note ? `<p class="muted srx">${note}</p>` : ''}<ul class="srl">${a.map(r => row(t, r, ctx)).join('')}</ul>` : '';

  /* ctx: { name(t,r), call(r), analyse } */
  function section(t, ctx) {
    if (!t.rfqs) return ctx.analyse;
    const g = groups(t), back = g.quote.length + g.asked.length + g.out.length, on = tab[t.id] || (g.quote.length ? 'analyse' : back ? 'replied' : 'invited');
    const other = (t.mailRows || []).filter(m => !t.rfqs.some(r => r.sub.toLowerCase() === m.sub.toLowerCase()));
    const body = on === 'analyse' ? ctx.analyse : on === 'invited'
      ? list('Just invited', g.invited, t, ctx) || `<p class="muted srx">${t.rfqs.length ? 'Everyone you invited has replied.' : 'No subbies invited yet.'}</p>`
      : (list('Asked something', g.asked, t, ctx) + list('Sent a quote', g.quote, t, ctx) + list('Not quoting', g.out, t, ctx) || '<p class="muted srx">No replies yet.</p>') +
        (other.length ? `<h4 class="srh">Other emails about this trade <span>${other.length}</span></h4><ul class="srl">${other.map(m => `<li class="sr"><div class="srn"><b>${esc(m.sub)}</b><p>${esc(m.subject)}</p></div><div class="srb">${m.link ? `<a href="${esc(m.link)}" target="_blank" rel="noopener">Open the email</a>` : ''}</div></li>`).join('')}</ul>` : '');
    return `<section class="card subs"><div class="tabs" role="tablist" aria-label="Subbies on this trade">${[['invited', 'Just invited', g.invited.length], ['replied', 'Replied', back], ['analyse', 'Analyse', 0]].map(([k, l, n]) => `<button type="button" role="tab" aria-selected="${on === k}" class="tab ${on === k ? 'on' : ''}" data-stab="${k}">${l}${n ? `<span class="c">${n}</span>` : ''}</button>`).join('')}</div>${body}</section>`;
  }

  /* ctx: { api, toast, reload, rerender, name } */
  function bind(el, t, P, ctx) {
    const box = el.querySelector('.subs'); if (!box) return;
    box.querySelectorAll('[data-stab]').forEach(b => b.onclick = () => { tab[t.id] = b.dataset.stab; ctx.rerender(); const n = document.querySelector(`[data-stab="${b.dataset.stab}"]`); if (n) n.focus({ preventScroll: true }); });
    box.querySelectorAll('[data-chat]').forEach(b => b.onclick = () => open(t, t.rfqs.find(r => r.id === b.dataset.chat), P, ctx));
  }

  function open(t, r, P, ctx) {
    const id = t.id + '|' + r.id, S = draft[id] = draft[id] || { text: '', ch: '', key: key() };
    const d = document.createElement('dialog'); d.id = 'scdlg'; d.className = 'sdlg talk'; d.setAttribute('aria-labelledby', 'sch');
    d.innerHTML = `<div class="sdtop"><div><h2 id="sch">${esc(r.sub)}</h2><p>${esc(t.trade)}, ${esc(P.project)}</p></div><button type="button" class="sdx" aria-label="Close">✕</button></div><div class="msgs" aria-live="polite"><p class="muted">Opening the chat</p></div><form class="composer" hidden></form>`;
    document.body.appendChild(d);
    const M = d.querySelector('.msgs'), F = d.querySelector('form'); let info = null, sig = '', timer = 0, touched = false;
    const body = x => Object.assign({ jobNo: P.jobNo, packageId: t.id, rfqId: r.id }, x);
    const draw = () => {
      const s = JSON.stringify(info.msgs); if (s === sig) return; sig = s;
      M.innerHTML = info.msgs.length ? info.msgs.map(m => `<div class="m ${m.us ? 'me' : 'them'}"><div class="by">${esc(m.us ? (m.who || 'WeQuote') : m.who || r.sub)}, ${m.ch === 'Text' ? 'text' : 'email'}, ${esc(when(m.at))}</div><div class="tx">${esc(m.text)}</div>${(m.files || []).length ? `<div class="files">${m.files.map(f => !m.us && /\.(pdf|xlsx?|docx?|csv)$/i.test(f) ? `<button type="button" data-get="${esc(f)}">${esc(f)}, download</button>` : `<span>${esc(f)}</span>`).join('')}</div>` : ''}</div>`).join('') : '<p class="muted">No messages yet.</p>';
      M.querySelectorAll('[data-get]').forEach(b => b.onclick = () => ctx.download(b, t, r.sub, b.dataset.get));
      M.scrollTop = M.scrollHeight;
    };
    const form = () => {
      if (info.dnc) { F.innerHTML = '<p class="sdwarn">This subbie asked not to be contacted.</p>'; F.hidden = false; return; }
      const last = info.msgs[info.msgs.length - 1], canText = P.smsReady && info.phone, canMail = info.email || info.msgs.some(m => m.ch === 'Email');
      S.ch = S.ch || (last && last.ch === 'Text' && canText ? 'Text' : canMail ? 'Email' : canText ? 'Text' : 'Email');
      const why = !P.smsReady ? 'Texting needs a number first' : !info.phone ? 'No mobile number on file' : '', live = P.talkLive;
      F.innerHTML = `<div class="seg" role="group" aria-label="Send by"><button type="button" data-ch="Email" class="${S.ch === 'Email' ? 'on' : ''}" aria-pressed="${S.ch === 'Email'}" ${canMail ? '' : 'disabled'}>Email</button><button type="button" data-ch="Text" class="${S.ch === 'Text' ? 'on' : ''}" aria-pressed="${S.ch === 'Text'}" ${canText ? '' : 'disabled'}>Text</button></div>${why ? `<span class="tiny">${why}</span>` : ''}
        <textarea class="inp" rows="${S.ch === 'Text' ? 3 : 5}" maxlength="${S.ch === 'Text' ? 419 : 8000}" aria-label="Message" placeholder="${S.ch === 'Text' ? 'Text' : 'Email'} ${esc(r.sub)}">${esc(S.text)}</textarea>
        <div class="row"><span class="tiny">${live ? (S.ch === 'Text' ? 'We add your name and WeQuote if you don\'t.' : 'Your signature is added.') : 'Test mode: it comes to you, not to them.'}</span><span class="sp"></span><button class="btn sm">${live ? 'Send ' + S.ch.toLowerCase() : 'Send me a test'}</button></div>`;
      F.hidden = false; const T = F.querySelector('textarea');
      T.oninput = () => { S.text = T.value; };
      F.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { S.ch = b.dataset.ch; form(); F.querySelector('textarea').focus(); });
    };
    const load = async first => {
      try { info = await ctx.api('p.subchat', body({ op: 'open' })); if (!d.isConnected) return; draw(); if (first) form(); }
      catch (e) { if (first) M.innerHTML = `<p class="sdwarn">${esc(e.message)}</p>`; }
      if (d.isConnected) timer = setTimeout(() => document.hidden ? load.later() : load(), 20000);   // new replies turn up while it's open
    };
    load.later = () => { timer = setTimeout(() => document.hidden ? load.later() : load(), 20000); };
    F.onsubmit = async e => {
      e.preventDefault(); const b = F.querySelector('.btn'), text = S.text.trim(); if (!text || b.disabled) return; b.disabled = true;
      try {
        const x = await ctx.api('p.subchat', body({ op: 'send', channel: S.ch, text, key: S.key })); touched = true; S.key = key();
        if (x.test) ctx.toast('Test sent to you'); else { S.text = ''; info.msgs.push({ at: new Date().toISOString(), ch: S.ch, us: true, who: P.meName || 'WeQuote', text, files: [] }); draw(); }
        form(); if (x.reply) setTimeout(() => { if (d.isConnected) { clearTimeout(timer); load(); } }, x.reply);
      } catch (x) { b.disabled = false; ctx.toast(x.message); }
    };
    d.addEventListener('close', () => { clearTimeout(timer); d.remove(); if (touched) ctx.reload(); });
    d.addEventListener('mousedown', e => { if (e.target === d) d.close(); }); d.querySelector('.sdx').onclick = () => d.close();
    d.showModal(); load(true);
  }

  /* made-up conversations */
  const seen = {};
  function demo(b, P, me) {
    const t = P.trades.find(x => x.id === b.packageId), r = t.rfqs.find(x => x.id === b.rfqId), k = t.id + r.id, c = r.contact || {}, q = quoted(t, r);
    const at = (iso, h) => new Date(iso + 'T' + h).toISOString(), first = (c.person || '').split(' ')[0];
    if (!seen[k]) {
      const m = seen[k] = [{ at: at(r.sent, '09:10:00'), ch: 'Email', us: true, who: 'Tam Le', text: `Hi${first ? ' ' + first : ''},\n\nCould you price the ${t.trade.toLowerCase()} for ${P.project}, ${P.suburb}? The drawings are attached.`, files: ['Drawings rev B.pdf'] }];
      if (q) m.push({ at: at(q.got || r.sent, '14:25:00'), ch: 'Email', us: false, who: r.sub, text: 'Hi Tam,\n\nOur quote is attached. Call me if anything is unclear.', files: q.files || [] });
      else if (/charlie/i.test(r.sub)) m.push({ at: at('2026-12-08', '10:05:00'), ch: 'Text', us: true, who: 'Tam Le', text: 'Hi, just checking you got the drawings for Level 3? Tam, WeQuote' }, { at: at('2026-12-11', '16:40:00'), ch: 'Text', us: false, who: r.sub, text: 'Yes got them. Do we do the old ceilings in the breakout or just the new board?' });
      else if (out(r)) m.push({ at: at('2026-12-03', '11:15:00'), ch: 'Email', us: false, who: r.sub, text: 'Thanks for asking. We are booked out until March, so we will pass on this one.' });
    }
    const m = seen[k];
    if (b.op === 'send') {
      m.push({ at: new Date().toISOString(), ch: b.channel, us: true, who: me.name, text: b.text, files: [] });
      setTimeout(() => { m.push({ at: new Date().toISOString(), ch: b.channel, us: false, who: r.sub, text: 'Sample reply: thanks, I\'ll get back to you this afternoon.', files: [] }); r.talk = note(m); }, 2200);
      r.talk = note(m); return { reply: 2400 };
    }
    return { sub: r.sub, email: c.email || 'sample', phone: c.phone || (c.missing ? '61491570156' : ''), dnc: !!c.dnc, msgs: m.slice() };
  }
  const note = m => { const l = m[m.length - 1]; return { at: l.at, us: l.us, ch: l.ch, text: l.text.replace(/\s+/g, ' ').slice(0, 140), replied: m.some(x => !x.us), asked: false }; };
  /* fills the row summaries before the first draw */
  function demoSeed(P, me) { P.smsReady = P.talkLive = true; P.trades.forEach(t => (t.rfqs || []).forEach(r => { if (r.sent) r.talk = note(demo({ op: 'open', packageId: t.id, rfqId: r.id }, P, me).msgs); })); }
  window.WQSubchat = { section, bind, toAnswer, demo, demoSeed };
})();
