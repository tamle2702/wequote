/* WeQuote Portal, team side: Invoicing tab (To invoice > Draft > Sent > Overdue > Paid) and its Discounts tab.
   Demo: fictional data in this browser, nothing is emailed. Live: every button calls Billing.gs (p.invoice, p.discount),
   which works out amounts from the Operations Sheet. No email is ever sent without a press here. */
(function () {
  'use strict';
  let H = null, tab = 'invoices', step = '', openId = '', adding = false, busy = false, own = '';

  /* days after the due date. Same list as BILLING.STEPS in Billing.gs */
  const STEPS = [{ d: -3, n: 'Coming due' }, { d: 1, n: 'Friendly reminder' }, { d: 7, n: 'Second reminder' }, { d: 14, n: 'Final notice' }];

  const seedDiscounts = () => [
    { id: 'DSC-9001', name: 'First job with us', type: 'Percent', value: 20, client: '', minTrades: 1, starts: '', ends: H.addD(60), max: 10, active: true, used: 3, given: 147 },
    { id: 'DSC-9002', name: 'Referred by a client', type: 'Dollars', value: 50, client: '', minTrades: 1, starts: '', ends: '', max: 0, active: true, used: 1, given: 50 },
    { id: 'DSC-9003', name: 'Sample Fitouts, five jobs', type: 'Percent', value: 10, client: 'CUS-9003', minTrades: 2, starts: '', ends: '', max: 5, active: true, used: 0, given: 0 },
    { id: 'DSC-9004', name: 'Spring launch', type: 'Percent', value: 15, client: '', minTrades: 1, starts: H.addD(-90), ends: H.addD(-28), max: 0, active: true, used: 2, given: 88.5 }
  ];
  const DB = () => { const d = H.DB(); if (!d.discounts) { d.discounts = H.live.on() ? [] : seedDiscounts(); H.save(); } return d; };

  const OWN = 'OWN'; // a dollar amount typed on one invoice, same id as OWN_AMOUNT in Billing.gs
  const trades = i => (i.lines && i.lines.length) || i.trades || 1;
  const fee = i => H.sum(linesOf(i), l => l.amt);
  const linesOf = i => i.lines && i.lines.length ? i.lines : [{ what: i.note || H.jobName(i.job) || 'Quote sourcing', amt: i.amt + (i.discAmt || 0) }];
  const total = i => i.total || i.amt;
  const stateOf = i => i.status === 'Paid' ? 'paid' : i.status === 'Draft' ? 'draft' : i.due && H.days(i.due) < 0 ? 'overdue' : 'sent';
  const worth = d => d.type === 'Dollars' ? H.money(d.value, d.value % 1 ? 2 : 0) + ' off' : d.value + '% off';
  const cut = (d, f) => Math.round(Math.min(f, d.type === 'Dollars' ? d.value : f * d.value / 100) * 100) / 100;
  const block = (d, clientId, n) => !d.active ? 'Off' : d.starts && d.starts > H.TODAY ? 'Starts ' + H.fds(d.starts) : d.ends && d.ends < H.TODAY ? 'Ended ' + H.fds(d.ends) : d.max && d.used >= d.max ? 'Used up'
    : clientId && d.client && d.client !== clientId ? 'Other client' : clientId && n < d.minTrades ? 'Needs ' + d.minTrades + ' trades' : '';
  /* the next reminder in order, and whether its day has come */
  const nextRem = i => { const s = STEPS[i.rem || 0]; if (!s || !i.due || stateOf(i) === 'paid' || stateOf(i) === 'draft') return null; const at = H.addD(s.d, i.due); return { n: s.n, at, due: H.days(at) <= 0 }; };

  /* ---------------------------------------------------------------- invoices */
  const FLOW = [['todo', 'To invoice'], ['draft', 'Drafts to check'], ['sent', 'Sent'], ['overdue', 'Overdue'], ['paid', 'Paid this month']];
  function invoices(ctx, ro) {
    const db = DB(), mth = H.TODAY.slice(0, 7), esc = H.esc;
    const G = { todo: db.toInvoice, draft: [], sent: [], overdue: [], paid: [] };
    db.invoices.forEach(i => { const s = stateOf(i); if (s !== 'paid' || (i.paid || '').slice(0, 7) === mth) G[s].push(i); });
    if (!step) step = ['overdue', 'draft', 'todo', 'sent', 'paid'].find(k => G[k].length) || 'todo';
    const name = id => esc(H.client(id).name);
    const open = i => `<button class="olink" data-open="${esc(i.id)}">${esc(i.id)}</button><small class="d">${esc(i.lines && i.lines.length ? i.lines.map(l => l.what).join(', ') : i.note || H.jobName(i.job))}</small>`;
    const mails = i => (db.tickets || []).filter(t => t.inv === i.id && t.status !== 'Resolved').length;
    const flagMail = i => mails(i) ? ` <a class="flag blue" href="#/support">Customer emailed</a>` : '';
    const dis = ro ? ' disabled' : '';
    const T = {
      todo: () => H.table([['Finished work'], ['Client'], ['Amount', 'r'], ['']], G.todo.map(t => `<tr><td><b>${esc(t.what)}</b><small class="d">${esc(H.jobName(t.job) || t.job)}</small></td><td>${name(t.client)}</td><td class="r">${H.money(t.amt, 2)}</td><td class="r"><button class="btn sm" data-inv="${esc(t.id)}"${dis}>Create draft</button></td></tr>`)),
      draft: () => H.table([['Invoice'], ['Client'], ['Discount', 'r'], ['Total', 'r'], ['']], G.draft.map(i => `<tr><td>${open(i)}</td><td>${name(i.client)}</td><td class="r">${i.discAmt ? '−' + H.money(i.discAmt, 2) : ''}</td><td class="r">${H.money(total(i), 2)}</td><td class="r"><button class="btn sm" data-open="${esc(i.id)}">Check and send</button></td></tr>`)),
      sent: () => H.table([['Invoice'], ['Client'], ['Total', 'r'], ['Due'], ['Next reminder'], ['']], G.sent.map(owed)),
      overdue: () => H.table([['Invoice'], ['Client'], ['Total', 'r'], ['Due'], ['Next reminder'], ['']], G.overdue.map(owed)),
      paid: () => H.table([['Invoice'], ['Client'], ['Total', 'r'], ['Paid'], ['How']], G.paid.map(i => `<tr><td>${open(i)}</td><td>${name(i.client)}</td><td class="r">${H.money(total(i), 2)}</td><td>${H.fds(i.paid)}</td><td>${esc(i.method)}</td></tr>`))
    };
    function owed(i) {
      const r = nextRem(i), late = i.due ? -H.days(i.due) : 0;
      return `<tr><td>${open(i)}${flagMail(i)}</td><td>${name(i.client)}</td><td class="r">${H.money(total(i), 2)}</td><td>${late > 0 ? H.pill(late + (late === 1 ? ' day late' : ' days late'), 'red') : H.fds(i.due)}</td>
        <td>${r ? (r.due ? esc(r.n) + ', ready' : esc(r.n) + ', ' + H.fds(r.at)) : '<a class="olink" href="#/disputes">Move to collections</a>'}</td>
        <td class="r"><span class="bacts">${r && r.due ? `<button class="btn sm" data-rem="${esc(i.id)}"${dis}>Send reminder</button>` : ''}<button class="btn ghost sm" data-paid="${esc(i.id)}"${dis}>Mark paid</button></span></td></tr>`;
    }
    const NOTE = { todo: 'Work lands here by itself when a trade package is marked delivered.', draft: 'Check the lines, add a discount if there is one, then send.', sent: 'Reminders become ready three days before the due date, then 1, 7 and 14 days after it. You press send on each one.', overdue: 'After the final notice, take it to Disputes & collections.', paid: '' };
    return `<div class="bflow" role="tablist">${FLOW.map(([k, l]) => `<button role="tab" aria-selected="${step === k}" class="${step === k ? 'on' : ''}${k === 'overdue' && G[k].length ? ' hot' : ''}" data-step="${k}"><b>${G[k].length}</b><span>${l}</span><small>${H.money(H.sum(G[k], x => k === 'todo' ? x.amt : total(x)))}</small></button>`).join('')}</div>
      <section class="blist">${T[step]()}${NOTE[step] ? `<p class="tiny">${NOTE[step]}</p>` : ''}</section>`;
  }

  /* one invoice: what the customer gets on the left, what you do on the right */
  function detail(i, ro) {
    const db = DB(), esc = H.esc, st = stateOf(i), c = H.client(i.client), n = trades(i), r = nextRem(i), f = fee(i), d = db.discounts.find(x => x.id === i.disc);
    const contact = (db.contacts || []).find(x => x.cus === i.client && x.kind === 'Company') || {}, to = i.to || contact.email || (H.live.on() || !H.client(i.client).contact ? '' : 'accounts@' + c.name.toLowerCase().replace(/ pty ltd/, '').replace(/\W/g, '') + '.example');
    const opts = db.discounts.filter(x => x.id === i.disc || !block(x, i.client, n)), typed = i.disc === OWN || own === i.id, dis = ro ? ' disabled' : '';
    const issued = i.issued || H.TODAY, due = i.due || H.addD(14, issued), tax = (i.gst || 0) > 0;
    const ev = [i.made && ['Draft made', i.made], st !== 'draft' && i.issued && ['Sent', i.issued], ...STEPS.slice(0, i.rem || 0).map(s => [s.n + ' sent', '']), i.paid && ['Paid', i.paid]].filter(Boolean);
    return `<button class="olink bback" data-back>← All invoices</button>
      <div class="bdet"><article class="paper" aria-label="Invoice preview">
        <header>${H.mark}<div><b>${tax ? 'Tax invoice' : 'Invoice'}</b>${esc(i.id)}</div></header>
        <div class="pmeta"><div><small>To</small><b>${esc(c.name)}</b>${c.contact ? '<br>' + esc(c.contact) : ''}</div><div><small>Date</small>${H.fd(issued)}<small>Due</small><b>${H.fd(due)}</b></div></div>
        <table><tbody>${linesOf(i).map(l => `<tr><td>Quote sourcing: ${esc(l.what)}${i.lines && i.lines.length ? `<small>${esc(H.jobName(i.job) || i.job || '')}</small>` : ''}</td><td>${H.money(l.amt, 2)}</td></tr>`).join('')}
          ${i.discAmt ? `<tr class="pd"><td>${esc(d ? d.name : 'Discount')}</td><td>−${H.money(i.discAmt, 2)}</td></tr>` : ''}${tax ? `<tr><td>GST</td><td>${H.money(i.gst, 2)}</td></tr>` : ''}</tbody>
          <tfoot><tr><td>Total due</td><td>${H.money(total(i), 2)}</td></tr></tfoot></table>
        <footer>Pay by bank transfer, reference ${esc(i.id)}. Bank details print on the PDF.${tax ? '' : ' No GST has been charged.'}<br>ABN 11 751 126 196</footer></article>
      <aside class="bside">${st === 'draft' ? `
        <label>Discount<select class="inp" data-disc${dis}><option value="">No discount</option>${opts.map(x => `<option value="${esc(x.id)}" ${x.id === i.disc ? 'selected' : ''}>${esc(x.name)}, ${worth(x)}</option>`).join('')}<option value="OWN" ${typed ? 'selected' : ''}>Type my own amount</option></select></label>
        ${typed ? `<form class="bown" id="ownF"><label>Take off ($)<input class="inp" name="amt" inputmode="decimal" placeholder="e.g. 40" value="${i.disc === OWN ? i.discAmt : ''}"${dis}></label><button class="btn ghost"${dis}>Apply</button><p class="tiny" aria-live="polite"></p></form>` : ''}
        ${i.discAmt ? `<p class="tiny">${H.money(i.discAmt, 2)} off ${H.money(f, 2)}.</p>` : ''}
        <label>Send to<input class="inp" type="email" data-to value="${esc(to)}" placeholder="accounts@builder.example"${dis}></label>
        <button class="btn" data-send${dis}>Send invoice</button><button class="btn ghost" data-void${dis}>Cancel draft</button>
        <p class="tiny">${H.live.on() ? (H.live.bill() && H.live.bill().live ? 'Emails the PDF from accounts@wequote.com.au.' : 'Test mode: it comes to you, not the customer, and stays a draft.') : 'Demo: nothing is emailed.'}</p>`
        : `<h3>${st === 'paid' ? 'Paid' : st === 'overdue' ? -H.days(i.due) + ' days overdue' : 'Waiting for payment'}</h3>
        ${st === 'paid' ? '' : `${r ? (r.due ? `<button class="btn" data-rem="${esc(i.id)}"${dis}>Send ${esc(r.n.toLowerCase())}</button>` : `<p class="tiny">Next reminder (${esc(r.n.toLowerCase())}) is ready on ${H.fds(r.at)}.</p>`) : '<a class="btn" href="#/disputes">Move to collections</a>'}<button class="btn ghost" data-paid="${esc(i.id)}"${dis}>Mark paid</button>`}`}
        <ol class="bev">${ev.map(e => `<li>${esc(e[0])}${e[1] ? `<span>${H.fds(e[1])}</span>` : ''}</li>`).join('')}</ol></aside></div>`;
  }

  /* ---------------------------------------------------------------- discounts */
  const COST_MINS = 90; // Tam's target time per package
  function discounts(ro) {
    const db = DB(), esc = H.esc;
    const row = d => { const b = block(d, '', 0); return `<tr class="${b ? 'off' : ''}"><td><b>${esc(d.name)}</b><small class="d">${d.client ? 'Only ' + esc(H.client(d.client).name) : 'Any client'}${d.minTrades > 1 ? ', ' + d.minTrades + ' or more trades' : ''}</small></td><td>${worth(d)}</td>
      <td>${d.ends ? (d.ends < H.TODAY ? 'Ended ' : 'Until ') + H.fds(d.ends) : 'No end date'}</td><td class="du">${d.used}${d.max ? ' of ' + d.max : ''}</td><td class="r dg">${H.money(d.given, 2)}</td>
      <td class="r"><button class="bsw" role="switch" aria-checked="${!!d.active}" aria-label="${esc(d.name)}" data-tog="${esc(d.id)}"${ro ? ' disabled' : ''}><i></i></button></td></tr>`; };
    const form = `<form class="bform" id="dscF"><label class="w2">Name<input class="inp" name="name" maxlength="80" placeholder="e.g. First job with us" required></label>
      <label>Kind<select class="inp" name="type"><option value="Percent">Percent off</option><option value="Dollars">Dollars off</option></select></label><label>Amount<input class="inp" name="value" inputmode="decimal" value="10" required></label>
      <label class="w2">Who can have it<select class="inp" name="client"><option value="">Any client</option>${db.clients.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
      <label>Fewest trades<input class="inp" name="minTrades" inputmode="numeric" value="1"></label><label>Times it can be used<input class="inp" name="max" inputmode="numeric" placeholder="No limit"></label>
      <label>Starts<input class="inp" type="date" name="starts"></label><label>Ends<input class="inp" type="date" name="ends"></label>
      <p class="bcalc w2" id="dscC" aria-live="polite"></p><div class="w4"><button class="btn">Save discount</button> <button type="button" class="btn ghost" data-cancel>Cancel</button></div></form>`;
    return `<div class="bbar"><p>One discount per invoice, taken off the total. You choose it while the invoice is still a draft, or type your own amount there.</p>${adding ? '' : `<button class="btn" data-new${ro ? ' disabled' : ''}>New discount</button>`}</div>${adding ? form : ''}
      <section class="blist">${H.table([['Discount'], ['Worth'], ['Runs'], ['Used'], ['Given so far', 'r'], ['On', 'r']], db.discounts.map(row))}</section>`;
  }
  const readForm = f => { const v = Object.fromEntries(new FormData(f)); return { name: v.name.trim(), type: v.type, value: Number(String(v.value).replace(/[$%,\s]/g, '')) || 0, client: v.client, minTrades: Math.max(1, parseInt(v.minTrades, 10) || 1), max: Math.max(0, parseInt(v.max, 10) || 0), starts: v.starts, ends: v.ends }; };
  function calc(v) {
    const base = 295, off = cut(v, base), rate = Number(H.DB().rate) || 75, cost = Math.round(rate * COST_MINS / 60), left = base - off - cost;
    return `On one $295 trade the client pays <b>${H.money(base - off, 2)}</b>. After ${COST_MINS} minutes of your time at $${rate} an hour, ${left >= 0 ? `about <b>${H.money(left)}</b> is left` : `you’d be <b class="neg">${H.money(-left)} behind</b>`}, before card fees and software.`;
  }

  /* ---------------------------------------------------------------- view */
  function view(ctx, helpers) {
    H = helpers; DB();
    const live = H.live.on(), ro = live && !H.live.bill(), inv = openId && H.DB().invoices.find(i => i.id === openId);
    const bill = live && H.live.bill();
    const note = ro ? '<div class="onote">Discounts and sending need a one-time setup in Apps Script. Until then this tab only shows what is in the Sheet.</div>'
      : bill && !bill.bank ? '<div class="onote">Add your bank details in Apps Script (Script property INVOICE_BANK) before sending an invoice.</div>' : '';
    const html = inv ? H.head('Invoicing', '', H.sample) + note + detail(inv, ro)
      : H.head('Invoicing', 'From finished job to money in the bank.', H.sample) + note +
        `<div class="tabs" role="tablist"><button role="tab" class="tab ${tab === 'invoices' ? 'on' : ''}" data-tab="invoices">Invoices</button><button role="tab" class="tab ${tab === 'discounts' ? 'on' : ''}" data-tab="discounts">Discounts</button></div>` +
        (tab === 'discounts' ? discounts(ro) : invoices(ctx, ro));
    return { html, bind };
  }

  function bind(el, re) {
    const $ = (s, fn) => el.querySelectorAll(s).forEach(fn), db = H.DB(), find = id => db.invoices.find(i => i.id === id);
    /* live: ask the backend, then read the Sheet again. demo: change the sample data. */
    const act = (btn, action, body, demo, done) => {
      if (busy) return;
      if (!H.live.on()) { const msg = demo(); H.save(); return re(msg || done); }
      busy = true; btn.disabled = true;
      H.live.call(action, body).then(r => { busy = false; if (r.id && action === 'p.invoice') { openId = r.id; step = 'draft'; } if (action === 'p.discount') adding = false; H.live.refresh(); re(r.test ? 'Test copy sent to you' : done); }).catch(e => { busy = false; re(e.message || String(e)); });
    };
    $('[data-tab]', b => b.onclick = () => { tab = b.dataset.tab; adding = false; re(); });
    $('[data-step]', b => b.onclick = () => { step = b.dataset.step; re(); });
    $('[data-open]', b => b.onclick = () => { openId = b.dataset.open; re(); window.scrollTo(0, 0); });
    $('[data-back]', b => b.onclick = () => { const i = find(openId); openId = ''; if (i) step = stateOf(i); re(); });
    $('[data-inv]', b => b.onclick = () => {
      const t = db.toInvoice.find(x => x.id === b.dataset.inv);
      act(b, 'p.invoice', { op: 'create', packages: [t.pkg] }, () => {
        const n = Math.max(9000, ...db.invoices.map(i => Number(i.id.replace(/\D/g, '')) || 0)) + 1, id = 'INV-' + n, m = t.what.match(/(\d+) trades/);
        db.invoices.push({ id, job: t.job, client: t.client, amt: t.amt, issued: '', due: '', status: 'Draft', method: 'Bank transfer', note: t.what, trades: m ? +m[1] : 1, made: H.TODAY, src: t });
        db.toInvoice = db.toInvoice.filter(x => x !== t); openId = id; step = 'draft';
      }, 'Draft ready to check');
    });
    const setDisc = (btn, id, amount) => {
      const i = find(openId);
      act(btn, 'p.invoice', { op: 'discount', id: openId, discount: id, amount }, () => {
        const f = fee(i), old = db.discounts.find(x => x.id === i.disc), d = id === OWN ? { id, type: 'Dollars', value: amount } : db.discounts.find(x => x.id === id);
        if (old) { old.used--; old.given = Math.max(0, old.given - i.discAmt); }
        i.disc = d ? d.id : ''; i.discAmt = d ? cut(d, f) : 0; i.amt = Math.round((f - i.discAmt) * 100) / 100;
        if (d && id !== OWN) { d.used++; d.given += i.discAmt; }
      }, id ? 'Discount added' : 'Discount removed');
    };
    $('[data-disc]', s => s.onchange = () => {
      own = s.value === OWN ? openId : '';
      if (!own) return setDisc(s, s.value);
      re(); const box = document.querySelector('#ownF input'); if (box) box.focus();
    });
    const of = el.querySelector('#ownF');
    if (of) of.onsubmit = e => {
      e.preventDefault();
      const v = Math.round(Number(of.amt.value.replace(/[$,\s]/g, '')) * 100) / 100, f = fee(find(openId)), say = of.querySelector('p');
      if (!(v > 0)) { say.textContent = 'Enter an amount above $0.'; return of.amt.focus(); }
      if (v > f) { say.textContent = `That’s more than the ${H.money(f, 2)} on this invoice.`; return of.amt.focus(); }
      own = ''; setDisc(of.querySelector('button'), OWN, v);
    };
    $('[data-send]', b => b.onclick = () => {
      const i = find(openId), to = el.querySelector('[data-to]');
      if (!to.value.trim() || !to.checkValidity()) { to.focus(); return re('Add the customer’s email address first'); }
      act(b, 'p.invoice', { op: 'send', id: openId, to: to.value.trim() }, () => { i.status = 'Sent'; i.issued = H.TODAY; i.due = H.addD(14); i.to = to.value.trim(); i.rem = 0; }, 'Invoice sent' + (H.live.on() ? '' : ' (demo: not emailed)'));
    });
    $('[data-void]', b => b.onclick = () => {
      const i = find(openId);
      act(b, 'p.invoice', { op: 'void', id: openId }, () => {
        const d = db.discounts.find(x => x.id === i.disc); if (d) { d.used--; d.given = Math.max(0, d.given - i.discAmt); }
        db.invoices = db.invoices.filter(x => x !== i); if (i.src) db.toInvoice.push(i.src); openId = ''; step = 'todo';
      }, 'Draft cancelled');
    });
    $('[data-rem]', b => b.onclick = () => { const i = find(b.dataset.rem), r = nextRem(i); act(b, 'p.invoice', { op: 'remind', id: i.id }, () => { i.rem = (i.rem || 0) + 1; }, r.n + ' sent' + (H.live.on() ? '' : ' (demo: not emailed)')); });
    $('[data-paid]', b => b.onclick = () => { const i = find(b.dataset.paid); act(b, 'p.invoice', { op: 'paid', id: i.id }, () => { i.status = 'Paid'; i.paid = H.TODAY; }, i.id + ' marked paid'); });
    $('[data-new]', b => b.onclick = () => { adding = true; re(); });
    $('[data-cancel]', b => b.onclick = () => { adding = false; re(); });
    $('[data-tog]', b => b.onclick = () => { const d = db.discounts.find(x => x.id === b.dataset.tog); act(b, 'p.discount', { op: 'toggle', item: { id: d.id, active: !d.active } }, () => { d.active = !d.active; }, d.name + (d.active ? ' is off' : ' is on')); });
    const f = el.querySelector('#dscF');
    if (f) {
      const out = f.querySelector('#dscC'), show = () => { const v = readForm(f); out.innerHTML = v.value > 0 ? calc(v) : ''; };
      f.oninput = show; show();
      f.onsubmit = e => {
        e.preventDefault(); const v = readForm(f);
        const bad = !v.name ? 'Give the discount a name' : !(v.value > 0) || (v.type === 'Percent' && v.value > 100) ? (v.type === 'Percent' ? 'Use a percentage from 1 to 100' : 'Enter an amount above $0') : v.starts && v.ends && v.ends < v.starts ? 'The end date is before the start date' : '';
        if (bad) { out.innerHTML = '<b class="neg">' + bad + '.</b>'; return; }
        act(f.querySelector('.btn'), 'p.discount', { op: 'add', item: v }, () => { db.discounts.unshift(Object.assign(v, { id: H.uid('DSC'), active: true, used: 0, given: 0 })); adding = false; }, 'Discount saved');
      };
    }
  }
  window.WQBilling = { view, reset() { own = openId = ''; step = ''; adding = false; } };
})();
