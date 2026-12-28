/* WeQuote Portal, team side: Customer support tab. Emails sent to hello@, accounts@ and quotes@ are listed by Billing.gs
   (syncInbox, every 10 minutes) and answered from here. Demo: fictional messages, nothing is emailed. */
(function () {
  'use strict';
  let H = null, filter = 'open', openId = '', msgs = null, msgsFor = '', err = '', sending = false;
  const DEMO = {
    'SUP-9001': ['hello@wequote.com.au', 'Hi Tam,\n\nWe only got two ceiling quotes for the retail tenancy, and the price was for three. Can we get part of the fee back?\n\nThanks,\nJordan'],
    'SUP-9004': ['quotes@wequote.com.au', 'Please take us off your list. We don’t want any more quote requests.'],
    'SUP-9006': ['accounts@wequote.com.au', 'Hi,\n\nCan you resend INV-9005 with our PO number on it? Our accounts team won’t pay without one. The PO is 4471.\n\nAlex']
  };
  const seed = () => {
    const db = H.DB();
    if (H.live.on() || db.mail1) return;
    db.mail1 = 1;
    if (!db.tickets.some(t => t.id === 'SUP-9006')) db.tickets.unshift({ id: 'SUP-9006', client: 'CUS-9002', who: 'Alex Contracts', ch: 'Email', subj: 'INV-9005: can you add our PO number?', opened: H.addD(0) + 'T08:40', status: 'Open', owner: 'Tam', pri: 'Normal', inv: 'INV-9005' });
    db.tickets.forEach(t => { const m = DEMO[t.id]; if (m) { t.mail = true; t.box = m[0]; t.preview = m[1].replace(/\s+/g, ' '); t.msgs = [{ us: false, who: t.who, at: t.opened, text: m[1] }]; } });
    H.save();
  };
  const when = iso => { const d = new Date(iso), h = Math.max(0, Math.round((Date.now() - d) / 36e5)); return isNaN(d) ? '' : h < 1 ? 'Just now' : h < 24 ? h + (h === 1 ? ' hour ago' : ' hours ago') : h < 48 ? 'Yesterday' : d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }); };
  const OWN = ['Tam', 'Claude', 'Helper'], ST = ['Open', 'Waiting on us', 'Waiting on client', 'Resolved'];
  const sel = (attr, id, list, v) => `<select class="sel" ${attr}="${H.esc(id)}">${list.map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>`;

  function list() {
    const db = H.DB(), esc = H.esc, live = H.live.on(), bill = live && H.live.bill();
    const mine = t => t.status === 'Open' || t.status === 'Waiting on us';
    const F = { open: ['Needs a reply', mine], wait: ['Waiting on them', t => t.status === 'Waiting on client'], done: ['Resolved', t => t.status === 'Resolved'], all: ['All', () => true] };
    const rows = db.tickets.filter(F[filter][1]);
    const line = t => `<li class="${mine(t) ? 'new' : ''}"><button data-open="${esc(t.id)}"><span class="mw">${esc(t.who)}<small>${esc(H.client(t.client).name === '—' ? t.email || '' : H.client(t.client).name)}</small></span>
      <span class="ms"><b>${esc(t.subj)}</b><small>${esc(t.preview || t.note || '')}</small></span><span class="mt">${when(t.last || t.opened)}<small>${esc(t.box ? t.box.split('@')[0] + '@' : t.ch)}</small></span></button></li>`;
    return H.head('Customer support', 'Every email and message from customers, in one place. Aim to reply within 2 business hours, Monday to Friday, 8 am to 6 pm.', H.sample) +
      (live && !bill ? '<div class="onote">Customer emails need a one-time setup in Apps Script before they show here.</div>' : '') +
      `<div class="chips">${Object.keys(F).map(k => `<button class="chip ${filter === k ? 'on' : ''}" data-tf="${k}">${F[k][0]} <span class="c">${db.tickets.filter(F[k][1]).length}</span></button>`).join('')}</div>
      <ul class="mlist">${rows.map(line).join('') || '<li class="empty">Nothing here. You’re up to date.</li>'}</ul>
      <section class="mhow"><h3>How customers reach you</h3><dl><div><dt>hello@wequote.com.au</dt><dd>Questions, changes and complaints</dd></div><div><dt>accounts@wequote.com.au</dt><dd>Invoices and payments. If they mention an invoice number, it’s flagged on that invoice too.</dd></div><div><dt>quotes@wequote.com.au</dt><dd>New tenders and drawings</dd></div></dl>
      <p class="tiny">${live ? 'Gmail is checked every 10 minutes' + (bill && bill.inboxAt ? ', last at ' + new Date(bill.inboxAt).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }) : '') + '. The emails stay in Gmail.' : 'Demo messages. In the live portal Gmail is checked every 10 minutes.'}</p></section>`;
  }
  function thread(t) {
    const esc = H.esc, m = H.live.on() && t.mail ? (msgsFor === t.id ? msgs : null) : t.msgs || [{ us: false, who: t.who, at: t.opened, text: t.preview || t.subj }];
    return `<button class="olink bback" data-back>← All messages</button><div class="mth"><header><h1>${esc(t.subj)}</h1><p>${esc(t.who)}${t.email ? ', ' + esc(t.email) : ''}${t.box ? ' wrote to ' + esc(t.box) : ', ' + esc(t.ch)}</p>
      <div class="mctl"><label>Status ${sel('data-st', t.id, ST, t.status)}</label><label>Owner ${sel('data-own', t.id, OWN, t.owner)}</label>${t.inv ? `<a class="olink" href="#/invoicing">Open invoicing (${esc(t.inv)})</a>` : ''}${/^https:\/\/mail\.google\.com\//.test(t.link || '') ? `<a class="olink" href="${esc(t.link)}" target="_blank" rel="noopener">Open in Gmail</a>` : ''}</div></header>
      ${err ? `<div class="onote">${esc(err)}</div>` : ''}<div class="mmsgs">${m ? m.map(x => `<div class="${x.us ? 'us' : ''}"><small>${x.us ? 'WeQuote' : esc(x.who)}, ${when(x.at)}</small><p>${esc(x.text)}</p>${x.files && x.files.length ? `<small>Attached: ${esc(x.files.join(', '))}</small>` : ''}</div>`).join('') : err ? '' : '<p class="muted">Opening the email…</p>'}</div>
      ${t.mail ? `<form class="mrep" id="repF"><textarea class="inp" name="text" rows="5" maxlength="5000" placeholder="Write your reply" aria-label="Reply" required></textarea><div><button class="btn"${sending ? ' disabled' : ''}>Send reply</button><span class="tiny">${H.live.on() ? 'Goes by email from ' + esc(t.box || 'your address') + '.' : 'Demo: nothing is emailed.'}</span></div></form>` : '<p class="tiny">This one didn’t come by email. Website messages are answered from the project’s “With client” chat.</p>'}</div>`;
  }
  function view(ctx, helpers) {
    H = helpers; seed();
    const t = openId && H.DB().tickets.find(x => x.id === openId);
    return { html: t ? thread(t) : list(), bind };
  }
  function bind(el, re) {
    const $ = (s, fn) => el.querySelectorAll(s).forEach(fn), live = H.live.on(), get = id => H.DB().tickets.find(t => t.id === id);
    const t = openId && get(openId);
    if (t && live && t.mail && msgsFor !== t.id) {
      msgsFor = t.id; msgs = null; err = '';
      H.live.call('p.ticket', { op: 'open', id: t.id }).then(r => { if (msgsFor === t.id) msgs = r.msgs; }).catch(e => { if (msgsFor === t.id) err = e.message; }).then(() => { if (el.isConnected && openId === t.id) re(); });
    }
    $('[data-tf]', b => b.onclick = () => { filter = b.dataset.tf; re(); });
    $('[data-open]', b => b.onclick = () => { openId = b.dataset.open; err = ''; re(); window.scrollTo(0, 0); });
    $('[data-back]', b => b.onclick = () => { openId = ''; msgsFor = ''; re(); });
    const set = (id, k, v, msg) => { const x = get(id), was = x[k]; x[k] = v; H.save(); if (live && x.mail) H.live.call('p.ticket', { op: 'set', id, [k]: v }).catch(e => { x[k] = was; re('Not saved: ' + e.message); }); re(msg); };
    $('[data-st]', s => s.onchange = () => set(s.dataset.st, 'status', s.value, 'Status: ' + s.value));
    $('[data-own]', s => s.onchange = () => set(s.dataset.own, 'owner', s.value, 'Owner: ' + s.value));
    const f = el.querySelector('#repF');
    if (f) f.onsubmit = e => {
      e.preventDefault(); const text = f.text.value.trim(); if (!text || sending) return;
      const m = { us: true, who: 'WeQuote', at: new Date().toISOString(), text }, ok = () => { t.status = 'Waiting on client'; t.last = m.at; };
      if (!live) { t.msgs.push(m); ok(); H.save(); return re('Reply added (demo: not emailed)'); }
      sending = true; f.querySelector('.btn').disabled = true; err = '';
      H.live.call('p.ticket', { op: 'reply', id: t.id, text }).then(() => { sending = false; (msgs = msgs || []).push(m); ok(); re('Reply sent'); })
        .catch(x => { sending = false; f.querySelector('.btn').disabled = false; f.querySelector('.tiny').textContent = 'Not sent: ' + x.message; }); // keep what was typed
    };
  }
  window.WQInbox = { view, seed(h) { H = h; seed(); } };
})();
