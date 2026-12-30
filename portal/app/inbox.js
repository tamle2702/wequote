/* WeQuote Portal, team side: Requests. Every email, call and website form is one request with a task, a due day and a reply
   ready to check. Backend: Requests.gs (syncInbox every 10 minutes, p.ticket). Address: #/support/<request ID>.
   Demo: fictional requests, nothing is emailed. */
(function () {
  'use strict';
  let H = null, filter = 'open', chan = '', logging = false, busy = '', err = '', note = '';
  let page = null; // what is on screen now: { el, re }. The app can redraw the page while an answer is on its way.
  let cur = null; // the open request: { id, msgs, to, cc, thread, key, files, text, subject, done, dirty }
  const TYPES = ['New job', 'Change to a job', 'Question', 'Invoice', 'Complaint', 'Stop contact', 'Other'];
  const OWN = ['Tam', 'Claude', 'Helper'], ST = ['Open', 'Waiting on us', 'Waiting on client', 'Resolved'];
  const FILES = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.jpg,.jpeg,.png,.heic,.dwg,.dxf', MAX_MB = 15;
  const mine = t => t.status === 'Open' || t.status === 'Waiting on us';
  const seen = t => (/^(phone|call)/i.test(t.ch) ? 'Phone' : /^web/i.test(t.ch) ? 'Website' : 'Email');
  const live = () => H.live.on(), conf = () => (live() ? H.live.req() : { live: false, ai: true, sign: { name: 'Tam Le', role: '', phone: '', site: 'wequote.com.au', abn: '11 751 126 196' } });
  const get = id => H.DB().tickets.find(t => t.id === id);

  /* ------------------------------------------------------------ sample requests */
  const DEMO = [
    { id: 'SUP-9101', client: 'CUS-9004', who: 'Casey Ng', email: 'casey@exampleconstructions.example', phone: '0491 570 110', ch: 'Email', box: 'quotes@wequote.com.au', type: 'New job', subj: 'Tender: childcare centre fit-out, Preston', at: [0, '08:52'], due: 1, files: ['Architectural set rev C.pdf', 'Finishes schedule.xlsx'],
      text: 'Hi Tam,\n\nWe’re pricing a childcare centre fit-out in Preston and we’re flat out this week. Can you get us prices for painting, vinyl and suspended ceilings? Tender closes in two weeks so we’d want them a few days before that.\n\nDrawings are attached.\n\nCheers,\nCasey',
      draft: 'Hi Casey,\n\nThanks for sending this through. Yes, we can get prices for painting, vinyl and suspended ceilings.\n\nI’ve got the rev C drawings and the finishes schedule. Two quick things before I send anything out:\n- What day do you need the prices by?\n- Is after-hours work needed, or is the site empty?\n\nI’ll confirm the fee and timing with you today.' },
    { id: 'SUP-9102', client: 'CUS-9001', who: 'Sam Estimator', email: 'sam@demobuilder.example', phone: '0491 570 156', ch: 'Phone', type: 'Change to a job', job: 'WQ-DEMO-0001', subj: 'Wants the stairwell added to painting', at: [0, '09:20'], due: 0, high: true,
      text: 'Sam rang from site. The stairwell on Level 3 is now in the painting scope. Wants to know if it moves the date. Will email the marked-up drawing this afternoon.',
      draft: 'Hi Sam,\n\nThanks for your call. I’ve noted that the Level 3 stairwell is now part of the painting scope.\n\nOnce I have your marked-up drawing I’ll send it to the painters who are pricing, and let you know if it changes the date.' }
  ];
  const EXTRA = {
    'SUP-9001': { email: 'jordan@samplefitouts.example', phone: '0491 570 157', type: 'Complaint', job: 'WQ-DEMO-0004', due: 0, act: 'A-07', text: 'Hi Tam,\n\nWe only got two ceiling quotes for the retail tenancy, and the price was for three. Can we get part of the fee back?\n\nThanks,\nJordan', draft: 'Hi Jordan,\n\nThanks for telling me, and I’m sorry you only got two.\n\nI’m checking who we asked and who didn’t come back. I’ll call you today so we can agree on how to fix it.' },
    'SUP-9002': { type: 'Question', job: 'WQ-DEMO-0001', due: 0, email: 'sam@demobuilder.example', text: 'Can painting include the stairwell?', draft: 'Hi Sam,\n\nYes, it can. Send me the drawing and I’ll pass it to the painters.' },
    'SUP-9003': { type: 'Change to a job', job: 'WQ-DEMO-0006', email: 'alex@otherbuilder.example', phone: '0491 570 158', text: 'Alex rang. The café fit-out has to open earlier, so they want the express turnaround. I said I’d email the new date to confirm.', us: 'Hi Alex,\n\nThanks for your call. I can move the café fit-out to express. Can you confirm the date you need the prices by?' },
    'SUP-9004': { type: 'Stop contact', email: 'office@tangoceilings.example', text: 'Please take us off your list. We don’t want any more quote requests.', us: 'Hi,\n\nThanks for letting me know. I’ve taken you off our list, so you won’t get any more price requests from us.' },
    'SUP-9005': { type: 'Question', job: 'WQ-DEMO-0005', email: 'casey@exampleconstructions.example', text: 'How do I add a trade to an existing job?', us: 'Hi Casey,\n\nJust reply to any of our emails with the trade and I’ll add it.' }
  };
  function seed() {
    const db = H.DB();
    if (live() || db.req1) return;
    db.req1 = 1; db.mail1 = 1;
    if (!db.tickets.some(t => t.id === 'SUP-9006')) db.tickets.unshift({ id: 'SUP-9006', client: 'CUS-9002', who: 'Alex Contracts', ch: 'Email', box: 'accounts@wequote.com.au', subj: 'INV-9005: can you add our PO number?', opened: H.addD(-1) + 'T15:40', status: 'Open', owner: 'Tam', pri: 'Normal', inv: 'INV-9005' });
    EXTRA['SUP-9006'] = { type: 'Invoice', email: 'alex@otherbuilder.example', due: 0, text: 'Hi,\n\nCan you resend INV-9005 with our PO number on it? Our accounts team won’t pay without one. The PO is 4471.\n\nAlex', draft: 'Hi Alex,\n\nNo problem. I’ll add PO 4471 to INV-9005 and send it back to you today.' };
    db.tickets.forEach(t => {
      const x = EXTRA[t.id]; if (!x) return;
      Object.assign(t, { mail: true, ch: seen(t), type: x.type, email: x.email, phone: x.phone || '', job: x.job || '', act: x.act || '', due: x.due == null ? '' : H.addD(x.due), box: t.box || 'hello@wequote.com.au', preview: x.text.replace(/\s+/g, ' '), draft: x.draft || '', draftBy: x.draft ? 'Claude' : '' });
      t.msgs = [{ us: false, who: t.who, at: t.opened, text: x.text, ch: seen(t) }].concat(x.us ? [{ us: true, who: 'WeQuote', at: t.opened, text: x.us }] : []);
    });
    DEMO.slice().reverse().forEach(d => { const at = H.addD(d.at[0]) + 'T' + d.at[1]; db.tickets.unshift({ id: d.id, client: d.client, who: d.who, email: d.email, phone: d.phone, ch: d.ch, box: d.box || 'hello@wequote.com.au', type: d.type, job: d.job || '', subj: d.subj, preview: d.text.replace(/\s+/g, ' '), opened: at, last: at, status: 'Open', owner: 'Tam', pri: d.high ? 'High' : 'Normal', due: H.addD(d.due), draft: d.draft, draftBy: 'Claude', mail: true, msgs: [{ us: false, who: d.who, at, text: d.text, files: d.files || [], ch: d.ch }] }); });
    db.tickets.filter(t => mine(t) && t.mail).forEach(t => { const a = db.actions.find(x => x.id === t.act); if (a) { a.req = t.id; a.src = 'Requests'; } else demoTask(t); });
    H.save();
  }
  const VERB = { 'New job': 'Set up new job for ', 'Change to a job': 'Sort out change for ', Invoice: 'Answer invoice question from ', Complaint: 'Fix complaint from ', 'Stop contact': 'Stop contacting ' };
  function demoTask(t) {
    const a = { id: H.uid('A'), text: (VERB[t.type] || 'Reply to ') + (t.who || t.phone) + ': ' + t.subj, job: t.job || '', owner: t.owner, due: t.due || H.TODAY, pri: t.pri === 'High' ? 'P1' : 'P2', status: 'Not started', src: 'Requests', req: t.id, log: [] };
    H.DB().actions.push(a); t.act = a.id;
  }
  const demoTick = (t, open) => { const a = H.DB().actions.find(x => x.id === t.act); if (a) { a.status = open ? 'Not started' : 'Done'; a.doneAt = open ? '' : H.TODAY; } };

  /* ------------------------------------------------------------ list */
  const when = iso => { const d = new Date(iso), h = Math.max(0, Math.round((Date.now() - d) / 36e5)); return isNaN(d) ? '' : h < 1 ? 'Just now' : h < 24 ? h + (h === 1 ? ' hour ago' : ' hours ago') : h < 48 ? 'Yesterday' : d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }); };
  const opts = (list, v) => list.map(o => { const [k, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${H.esc(k)}" ${k === (v || '') ? 'selected' : ''}>${H.esc(l)}</option>`; }).join('');
  const clients = none => [['', none]].concat(H.DB().clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => [c.id, c.name]));
  const jobs = () => [['', 'Not linked']].concat(H.DB().jobs.map(j => [j.id, j.name + (j.suburb ? ', ' + j.suburb : '')]));
  const coOf = t => { const n = t.client && H.client(t.client).name; return n && n !== '—' ? n : t.co || t.email || t.phone || ''; };
  const dueTxt = t => !mine(t) || !t.due ? '' : H.days(t.due) < 0 ? '<span class="flag red">Overdue</span>' : H.days(t.due) === 0 ? '<span class="flag amber">Reply today</span>' : `<span class="flag">Reply by ${H.fds(t.due)}</span>`;

  function list() {
    const db = H.DB(), esc = H.esc, c = conf();
    if (live() && !c) return H.head('Requests', 'Every email, call and website form from customers, with the reply ready to check.', H.sample) + '<div class="onote">Requests need a one-time setup in Apps Script before they show here (requestsSetup). Nothing is read or sent until then.</div>';
    const F = { open: ['To answer', mine], wait: ['Waiting on them', t => t.status === 'Waiting on client'], done: ['Done', t => t.status === 'Resolved'], all: ['All', () => true] };
    const inCh = t => !chan || seen(t) === chan, key = t => (mine(t) ? '0' + (t.due || '9') + (t.pri === 'High' ? '0' : '1') : '1');
    const rows = db.tickets.filter(t => F[filter][1](t) && inCh(t)).sort((a, b) => key(a) === key(b) ? String(b.last || b.opened).localeCompare(String(a.last || a.opened)) : key(a).localeCompare(key(b)));
    const line = t => `<li class="${mine(t) ? 'new' : ''}"><button data-open="${esc(t.id)}"><span class="mw">${esc(t.who || t.phone)}<small>${esc(coOf(t))}</small></span>
      <span class="ms"><b>${esc(t.subj)}</b><small>${esc(t.preview || t.note || '')}</small><span class="rtags"><span class="flag">${esc(seen(t) === 'Phone' ? 'Call' : seen(t))}</span>${t.type ? `<span class="flag ${t.type === 'Complaint' || t.type === 'Stop contact' ? 'red' : t.type === 'New job' ? 'green' : ''}">${esc(t.type)}</span>` : ''}${dueTxt(t)}</span></span>
      <span class="mt">${when(t.last || t.opened)}</span></button></li>`;
    return H.head('Requests', 'Every email, call and website form from customers. Each one is a task with a reply ready for you to check and send.', `<button class="btn" data-log>Log a call</button>`) +
      (live() && !c.live ? '<div class="onote">Test mode: replies come to you marked [TEST], not to the customer.</div>' : '') + (logging ? callForm() : '') +
      `<div class="rbar"><div class="chips">${Object.keys(F).map(k => `<button class="chip ${filter === k ? 'on' : ''}" data-tf="${k}">${F[k][0]} <span class="c">${db.tickets.filter(t => F[k][1](t) && inCh(t)).length}</span></button>`).join('')}</div>
      <select class="sel" data-ch aria-label="How it came in">${opts([['', 'Emails, calls and website'], ['Email', 'Emails only'], ['Phone', 'Calls only'], ['Website', 'Website only']], chan)}</select></div>
      <ul class="mlist">${rows.map(line).join('') || '<li class="empty">Nothing here. You’re up to date.</li>'}</ul>
      <section class="mhow"><h3>How requests get here</h3><dl><div><dt>Email</dt><dd>Anything sent to hello@, quotes@ or accounts@wequote.com.au, and emails to tam@ from customers you have a job with.</dd></div><div><dt>Phone</dt><dd>Press Log a call, or send yourself a quick note at calls@wequote.com.au from your phone. The subject is who called.</dd></div><div><dt>Website</dt><dd>Price requests and messages from the forms on wequote.com.au.</dd></div></dl>
      <p class="tiny">${live() ? 'Gmail is checked every 10 minutes' + (c.at ? ', last at ' + new Date(c.at).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }) : '') + '. The emails stay in Gmail.' : 'Demo requests. In the live portal Gmail is checked every 10 minutes.'}</p></section>`;
  }
  const callForm = () => `<form class="bform" id="callF"><label class="w2">Who called<input class="inp" name="who" maxlength="80" autocomplete="off"></label><label class="w2">Their number<input class="inp" name="phone" type="tel" maxlength="30" autocomplete="off"></label>
    <label class="w4">What they want<textarea class="inp" name="text" rows="4" maxlength="5000" required placeholder="A line or two is enough. You can dictate it, or paste a transcript."></textarea></label>
    <label class="w2">Builder<select class="inp" name="client">${opts(clients('Match by phone or email'), '')}</select></label><label class="w2">Their email, for the reply<input class="inp" name="email" type="email" maxlength="160" autocomplete="off"></label>
    <label class="w2">What is it<select class="inp" name="type">${opts([['', 'Work it out from the notes']].concat(TYPES.map(t => [t, t])), '')}</select></label><label class="w2">Reply by<input class="inp" name="due" type="date"></label>
    <div class="w4 rrow"><button class="btn"${busy ? ' disabled' : ''}>${busy === 'log' ? 'Saving…' : 'Save as a request'}</button><button type="button" class="btn ghost" data-logx>Cancel</button><span class="tiny" data-logerr role="alert"></span></div></form>`;

  /* ------------------------------------------------------------ one request */
  // Same block the backend adds (replyBodies_ in Requests.gs)
  const signHtml = (s, box) => `<p>Thanks,</p><div class="rsig"><span>We<b>Quote</b></span><div><b>${H.esc(s.name)}</b>${s.role ? ', ' + H.esc(s.role) : ''}<br>${[s.phone, box, s.site].filter(Boolean).map(H.esc).join(' &nbsp;|&nbsp; ')}</div></div><small>WeQuote. You build. ABN ${H.esc(s.abn)}</small>`;
  const newKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  const gapIn = s => (s.match(/\[(your|confirm|check|add|insert)[^\]\n]*\]/i) || [''])[0];

  function detail(t) {
    const esc = H.esc, c = conf(), m = cur.msgs, call = seen(t) !== 'Email' && !cur.thread, box = !t.box || /^calls@/.test(t.box) ? 'hello@wequote.com.au' : t.box;
    const task = `<aside class="bside"><h3>The task</h3>
      <label>What is it<select class="inp" data-set="type">${opts(TYPES, t.type)}</select></label><label>Status<select class="inp" data-set="status">${opts([['Open', 'To answer'], ['Waiting on us', 'Working on it'], ['Waiting on client', 'Waiting on them'], ['Resolved', 'Done']], t.status)}</select></label>
      <label>Who’s on it<select class="inp" data-set="owner">${opts(OWN, t.owner)}</select></label><label>Reply by<input class="inp" type="date" data-set="due" value="${esc(t.due || '')}"></label>
      <label>Builder<select class="inp" data-set="client">${opts(clients('Not linked'), t.client)}</select></label><label>Project<select class="inp" data-set="job">${opts(jobs(), t.job)}</select></label>
      ${t.job ? '' : cur.jobForm ? `<form class="rjob" id="jobF"><label>Project name<input class="inp" name="name" maxlength="120" required value="${esc(t.type === 'New job' ? t.subj.replace(/^(re|fwd?|tender|quote request):\s*/i, '') : '')}"></label><label>Suburb<input class="inp" name="suburb" maxlength="60"></label><label>Prices due to the builder<input class="inp" name="due" type="date"></label><button class="btn"${busy ? ' disabled' : ''}>Create the job</button><button type="button" class="btn ghost" data-jobx>Cancel</button></form>` : '<button class="btn ghost" data-jobnew>Start a new job from this</button>'}
      <ul class="bev">${t.phone ? `<li><span>Phone</span><a href="tel:${esc(t.phone.replace(/[^\d+]/g, ''))}">${esc(t.phone)}</a></li>` : ''}<li><span>Came in by</span>${esc(seen(t) === 'Phone' ? 'Call' : seen(t))}</li><li><span>Received</span>${when(t.opened)}</li>${t.inv ? `<li><span>Invoice</span><a href="#/invoicing">${esc(t.inv)}</a></li>` : ''}</ul>
      ${/^https:\/\/mail\.google\.com\//.test(t.link || '') ? `<a class="olink" href="${esc(t.link)}" target="_blank" rel="noopener">Open in Gmail</a>` : ''}
      ${t.type === 'Stop contact' ? '<p class="tiny">Also mark them “Do not contact” in the Sheet. The Spam Act gives you 5 business days.</p>' : ''}</aside>`;
    const compose = !t.mail ? '<p class="tiny">This one came from the client dashboard. Answer it in the project’s “With client” chat.</p>' : `<form class="mrep" id="repF"><h3>Your reply</h3>
      <label class="rline"><span>To</span><input class="inp" name="to" type="email" value="${esc(cur.to)}" ${call ? 'required placeholder="Their email address"' : 'readonly'}></label>
      <label class="rline"><span>Copy to</span><input class="inp" name="cc" value="${esc(cur.cc)}" placeholder="Optional"></label>
      ${call ? `<label class="rline"><span>Subject</span><input class="inp" name="subject" maxlength="200" value="${esc(cur.subject)}" required></label>` : ''}
      <textarea class="inp" name="text" rows="10" maxlength="8000" aria-label="Reply" required>${esc(cur.text)}</textarea>
      <div class="rprev" aria-label="Signature">${signHtml(c.sign, box)}</div>
      ${cur.files.length ? `<ul class="rfiles">${cur.files.map((f, i) => `<li>${esc(f.name)} <button type="button" class="olink" data-rmf="${i}">Remove</button></li>`).join('')}</ul>` : ''}
      <div class="rrow"><button class="btn" data-send${busy || !m ? ' disabled' : ''}>${busy === 'send' ? 'Sending…' : live() && !c.live ? 'Send a test to me' : 'Send reply'}</button>
        <label class="btn ghost">Attach files<input type="file" multiple accept="${FILES}" data-files hidden></label>${c.ai ? `<button type="button" class="btn ghost" data-ai${busy ? ' disabled' : ''}>${busy === 'ai' ? 'Writing…' : 'Rewrite with Claude'}</button>` : ''}
        <label class="rchk"><input type="checkbox" name="done" ${cur.done ? 'checked' : ''}> Mark as done after sending</label></div>
      ${c.ai ? `<input class="inp rguide" name="guide" maxlength="500" placeholder="Tell Claude what to change, e.g. “shorter, and ask for the finishes schedule”" value="${esc(cur.guide || '')}">` : ''}
      <p class="tiny" role="status">${esc(note || (t.draftBy === 'Claude' ? 'Drafted by Claude. Check it before you send.' : t.draftBy === 'Template' ? 'Started from a template. Check it before you send.' : ''))} ${live() ? (c.live ? 'Goes by email from ' + esc(box) + '.' : 'Test mode: this goes to you, not the customer.') : 'Demo: nothing is emailed.'}</p>${err ? `<p class="rerr" role="alert">${esc(err)}</p>` : ''}</form>`;
    return `<button class="olink bback" data-back>← All requests</button><div class="bdet rdet"><div class="mth"><header><h1>${esc(t.subj)}</h1><p>${esc([t.who, coOf(t)].filter((x, i, a) => x && a.indexOf(x) === i).join(', '))}</p></header>
      <div class="mmsgs">${m ? m.map(x => `<div class="${x.us ? 'us' : ''}"><small>${x.us ? 'WeQuote' : esc(x.who)}, ${x.ch === 'Phone' ? 'by phone, ' : x.ch === 'Website' ? 'website form, ' : ''}${when(x.at)}</small><p>${esc(x.text)}</p>${x.files && x.files.length ? `<small>Attached: ${esc(x.files.join(', '))}</small>` : ''}</div>`).join('') : err ? '' : '<p class="muted">Opening…</p>'}</div>${compose}</div>${task}</div>`;
  }

  function openId() { const m = decodeURIComponent(location.hash).match(/^#\/support\/(.+)$/); return m ? m[1] : ''; }
  function view(ctx, helpers) {
    H = helpers; seed();
    const id = openId(), t = id && (!live() || conf()) && get(id);
    if (!t) { cur = null; return { html: list(), bind }; }
    if (!cur || cur.id !== id) {
      const demo = !live(); err = ''; note = ''; busy = '';
      cur = { id, msgs: demo || !t.mail ? t.msgs || [{ us: false, who: t.who, at: t.opened, text: t.preview || t.subj }] : null, to: t.email || '', cc: '', thread: demo ? seen(t) === 'Email' || (t.msgs || []).some(x => x.us) : seen(t) === 'Email', key: newKey(), files: [], text: t.draft || '', subject: t.subj, done: false };
    }
    return { html: detail(t), bind };
  }

  /* ------------------------------------------------------------ what happens when you press things */
  const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok({ name: f.name, size: f.size, data: String(r.result).split(',')[1] || '' }); r.onerror = () => no(new Error('Couldn’t read ' + f.name)); r.readAsDataURL(f); });

  function bind(el, re) {
    page = { el, re };
    const $ = (s, fn) => el.querySelectorAll(s).forEach(fn), db = H.DB();
    $('[data-tf]', b => b.onclick = () => { filter = b.dataset.tf; re(); });
    $('[data-ch]', s => s.onchange = () => { chan = s.value; re(); });
    $('[data-open]', b => b.onclick = () => { location.hash = '#/support/' + encodeURIComponent(b.dataset.open); window.scrollTo(0, 0); });
    $('[data-back]', b => b.onclick = () => { location.hash = '#/support'; });
    $('[data-log]', b => b.onclick = () => { logging = !logging; re(); const w = el.querySelector('#callF [name=who]'); if (w) w.focus(); });
    $('[data-logx]', b => b.onclick = () => { logging = false; re(); });
    const cf = el.querySelector('#callF');
    if (cf) cf.onsubmit = e => {
      e.preventDefault(); if (busy) return;
      const it = Object.fromEntries(new FormData(cf)), say = s => { cf.querySelector('[data-logerr]').textContent = s; };
      if (!it.who.trim() && !it.phone.trim()) return say('Add who called, or their number.');
      const added = t => { logging = false; busy = ''; db.tickets.unshift(t); H.save(); location.hash = '#/support/' + t.id; };
      if (!live()) {
        const now = new Date().toISOString(), type = it.type || 'Question';
        const t = { id: 'SUP-' + (9200 + db.tickets.length), client: it.client, who: it.who, email: it.email, phone: it.phone, ch: 'Phone', box: 'hello@wequote.com.au', type, job: '', subj: it.text.split('\n')[0].slice(0, 90), preview: it.text, opened: now, last: now, status: 'Open', owner: 'Tam', pri: 'Normal', due: it.due || H.addD(1), draft: 'Hi ' + (it.who.split(' ')[0] || 'there') + ',\n\nThanks for your call.\n\n[Your answer]', draftBy: 'Template', mail: true, msgs: [{ us: false, who: it.who || it.phone, at: now, text: it.text, ch: 'Phone' }] };
        demoTask(t); return added(t);
      }
      busy = 'log'; cf.querySelector('.btn').disabled = true;
      H.live.call('p.ticket', { op: 'log', item: it }).then(r => { added(r.item); H.live.refresh(); }).catch(x => { busy = ''; cf.querySelector('.btn').disabled = false; say('Not saved: ' + x.message); });
    };
    const t = cur && get(cur.id);
    if (!t) return;
    const me = cur, redraw = m => { if (cur === me && page.el.isConnected) page.re(m); };
    const f = el.querySelector('#repF');
    const keep = () => { const x = page.el.querySelector('#repF'); if (!x || cur !== me) return; ['to', 'cc', 'subject', 'text', 'guide'].forEach(k => { if (x[k]) me[k] = x[k].value; }); me.done = x.done.checked; };
    if (live() && t.mail && !cur.msgs && !cur.loading) {
      cur.loading = true;
      H.live.call('p.ticket', { op: 'open', id: t.id }).then(r => { keep(); me.msgs = r.msgs; me.to = r.to || me.to; me.cc = (r.cc || []).join(', '); me.thread = r.thread; }).catch(e => { err = e.message; }).then(() => redraw());
    }
    const saveDraft = () => { if (!me.dirty) return; me.dirty = false; t.draft = me.text; t.draftBy = 'Team'; if (live()) me.saving = H.live.call('p.ticket', { op: 'draft', id: t.id, text: me.text }).catch(() => { me.dirty = true; }); else H.save(); };
    if (f) {
      const grow = () => { f.text.style.height = 'auto'; f.text.style.height = f.text.scrollHeight + 4 + 'px'; };
      grow();
      f.text.oninput = () => { me.text = f.text.value; me.dirty = true; grow(); };
      f.text.onblur = saveDraft;
      f.querySelector('[data-files]').onchange = e => {
        keep(); const add = Array.from(e.target.files);
        if (me.files.concat(add).length > 5) { err = 'Attach up to 5 files.'; return re(); }
        if (me.files.concat(add).reduce((s, x) => s + x.size, 0) > MAX_MB * 1048576) { err = 'Files can be up to ' + MAX_MB + ' MB together. Share bigger ones as a Drive link.'; return re(); }
        Promise.all(add.map(readFile)).then(l => { me.files = me.files.concat(l); err = ''; }).catch(x => { err = x.message; }).then(() => redraw());
      };
      $('[data-rmf]', b => b.onclick = () => { keep(); me.files.splice(+b.dataset.rmf, 1); re(); });
      $('[data-ai]', b => b.onclick = () => {
        keep(); err = ''; note = '';
        if (!live()) { me.text = me.text.replace(/\[Your answer\]/, 'I’m checking that now and I’ll come back to you today.'); note = 'Demo: in the live portal Claude rewrites this from the whole conversation.'; return re(); }
        busy = 'ai'; const ask = me.guide || ''; re();
        H.live.call('p.ticket', { op: 'draft', id: t.id, suggest: true, guidance: ask }).then(r => { me.text = r.text; me.dirty = false; t.draft = r.text; t.draftBy = 'Claude'; }).catch(x => { err = x.message; }).then(() => { busy = ''; redraw(); });
      });
      f.onsubmit = e => {
        e.preventDefault(); keep(); if (busy) return; err = ''; note = '';
        const text = me.text.trim(), gap = gapIn(text);
        if (gap) { err = 'Fill in ' + gap + ' before sending.'; return re(); }
        const sent = () => { (me.msgs = me.msgs || []).push({ us: true, who: 'WeQuote', at: new Date().toISOString(), text, files: me.files.map(x => x.name) }); Object.assign(t, { status: me.done ? 'Resolved' : 'Waiting on client', last: new Date().toISOString(), draft: '', draftBy: '', email: me.to }); Object.assign(me, { text: '', files: [], thread: true, key: newKey(), dirty: false }); };
        if (!live()) { sent(); t.msgs = me.msgs; demoTick(t, false); H.save(); return re('Reply added and task ticked off (demo: not emailed)'); }
        busy = 'send'; re();
        Promise.resolve(me.saving).then(() => H.live.call('p.ticket', { op: 'reply', id: t.id, to: me.to, cc: me.cc, subject: me.subject, text, done: me.done, key: me.key, files: me.files.map(x => ({ name: x.name, data: x.data })) })) // a draft still saving must not land after the reply
          .then(r => { busy = ''; me.dirty = false; if (r.test) { note = 'Test copy sent to you.'; return redraw('Test copy sent to you'); } sent(); demoTick(t, false); redraw('Reply sent and task ticked off'); })
          .catch(x => { busy = ''; err = 'Not sent: ' + x.message; redraw(); }); // what was typed is kept
      };
    }
    $('[data-set]', s => s.onchange = () => {
      keep(); const k = s.dataset.set, was = t[k]; t[k] = s.value; H.save();
      if (!live()) { if (k === 'status') demoTick(t, mine(t)); H.save(); return re('Saved'); }
      if (!t.mail) return re('Saved');
      H.live.call('p.ticket', { op: 'set', id: t.id, [k]: s.value }).then(() => { if (k === 'status') demoTick(t, mine(t)); redraw('Saved'); }).catch(x => { t[k] = was; redraw('Not saved: ' + x.message); });
    });
    $('[data-jobnew]', b => b.onclick = () => { keep(); me.jobForm = true; re(); });
    $('[data-jobx]', b => b.onclick = () => { keep(); me.jobForm = false; re(); });
    const jf = el.querySelector('#jobF');
    if (jf) jf.onsubmit = e => {
      e.preventDefault(); if (busy) return; keep(); err = '';
      const it = Object.fromEntries(new FormData(jf)), made = j => { db.jobs.push({ id: j.id, name: j.name, suburb: j.suburb, client: t.client, trades: [], tradeNames: [], fee: 0, stage: 'Received', quotesDue: j.quotesDue || '', close: '', urgency: 'Low', mins: 0, calls: 0 }); t.job = j.id; t.type = 'New job'; me.jobForm = false; H.save(); };
      if (!live()) { made({ id: 'WQ-DEMO-' + String(100 + db.jobs.length).padStart(4, '0'), name: it.name, suburb: it.suburb, quotesDue: it.due }); return re('Job created (demo)'); }
      busy = 'job'; jf.querySelector('.btn').disabled = true;
      H.live.call('p.ticket', { op: 'job', id: t.id, item: it }).then(r => { made(r.job); busy = ''; redraw('Job ' + r.job.id + ' created'); }).catch(x => { busy = ''; err = 'Job not created: ' + x.message; redraw(); });
    };
  }
  window.WQInbox = { view, seed(h) { H = h; seed(); }, open: () => H ? H.DB().tickets.filter(mine).length : 0 };
})();
