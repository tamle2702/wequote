/* WeQuote Portal, Contacts: the documents we hold for a company. Public liability and WorkCover certificates with their expiry,
   asking for a new one, checking one that came back by email, and updating the client.
   LIVE: p.companyDoc (backend/Docs.gs). DEMO: made-up records in this browser. Nothing is sent unless someone presses Send. */
(function () {
  'use strict';
  let H = null;
  const INS = ['Public liability', 'WorkCover'], TYPES = INS.concat(['Licence or registration', 'SWMS', 'Other']), DAY = 86400000;
  const esc = s => H.esc(s == null ? '' : s), live = () => H.live && H.live.on();
  const info = () => (H.live && H.live.docs && H.live.docs()) || { live: false, clientLive: false, canTell: true };
  const long = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  const left = iso => Math.round((new Date(iso + 'T12:00:00') - new Date(H.TODAY + 'T12:00:00')) / DAY);
  const docs = c => c.docs || [];

  function abnOk(v) {
    const d = String(v || '').replace(/\D/g, ''), w = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
    return d.length === 11 && w.reduce((s, x, i) => s + x * (+d[i] - (i ? 0 : 1)), 0) % 89 === 0;
  }
  const abnShow = v => String(v).replace(/\D/g, '').replace(/^(\d{2})(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3 $4');

  /* where one kind of insurance stands: k = ok | soon | bad | check | none | off */
  function stand(c, type) {
    const mine = docs(c).filter(d => d.type === type), cur = mine.find(d => d.status === 'Current'), wait = mine.find(d => d.status === 'To check');
    if (wait) return { k: 'check', t: 'New certificate to check', d: wait };
    if (mine.some(d => d.status === 'Not needed')) return { k: 'off', t: 'Not needed, no employees' };
    const exp = cur ? cur.expiry : type === INS[0] ? c.pl || '' : '';
    if (!exp) return type === INS[1] && c.wc ? { k: 'ok', t: 'Marked as held, no certificate on file' } : { k: 'none', t: 'No certificate yet', ask: asked(c, type, '') };
    const n = left(exp), a = asked(c, type, exp), cover = cur ? cur.cover : c.plCover, extra = (cover && type === INS[0] ? ', $' + cover + ' million' : '') + (cur ? '' : ', no certificate on file');
    if (n < 0) return { k: 'bad', t: 'Expired ' + long(exp), d: cur, ask: a, exp };
    if (n <= 30) return { k: 'soon', t: n === 0 ? 'Expires today' : `Expires in ${n} ${n === 1 ? 'day' : 'days'}`, d: cur, ask: a, exp };
    return { k: 'ok', t: 'Current to ' + long(exp) + extra, d: cur, exp };
  }
  function asked(c, type, exp) {
    const a = (c.asks || []).filter(x => x.type === type && x.expiry === exp).sort((x, y) => x.at < y.at ? 1 : -1)[0];
    return a ? (a.n >= 5 ? 'Asked, no reply. Give them a call' : 'Asked ' + H.fds(a.at)) : '';
  }
  /* the short flag in the list: only when something needs doing */
  function flag(c) {
    if (c.kind !== 'Company' || c.type !== 'Subcontractor') return '';
    const s = INS.map(t => stand(c, t));
    if (s.some(x => x.k === 'check')) return 'Certificate to check';
    if (s.some(x => x.k === 'bad')) return 'Insurance expired';
    const soon = s.filter(x => x.k === 'soon').map(x => left(x.exp)).sort((a, b) => a - b);
    return soon.length ? (soon[0] ? `Insurance expires in ${soon[0]} ${soon[0] === 1 ? 'day' : 'days'}` : 'Insurance expires today') : '';
  }

  function card(c) {
    const sub = c.type === 'Subcontractor', rest = docs(c).filter(d => d.status !== 'Not needed' && !(sub && INS.includes(d.type)));
    const btn = (l, a, v, x) => `<button type="button" class="btn ghost sm" data-cd="${a}" data-v="${esc(v || '')}" aria-label="${esc(l + (x ? ', ' + x : ''))}">${l}</button>`;
    const ins = sub ? INS.map(t => {
      const s = stand(c, t), act = s.k === 'check' ? btn('Check', 'check', s.d.id, t) : (s.d && s.d.name ? btn('Download', 'get', s.d.id, t) : '') + (s.k === 'off' ? '' : btn(s.d ? 'Replace' : 'Add', 'add', t, t));
      return `<li><div class="cdn"><b>${t}</b><p class="${s.k === 'bad' || s.k === 'check' || s.k === 'soon' ? 'late' : ''}">${esc(s.t)}</p>${s.ask ? `<small>${esc(s.ask)}</small>` : ''}${t === INS[1] && s.k === 'none' ? '<button type="button" class="sublink plain" data-cd="off">No employees, not needed</button>' : ''}</div><div class="cdb">${act}</div></li>`;
    }).join('') : '';
    const oth = rest.map(d => `<li><div class="cdn"><b>${esc(d.type === 'Other' ? d.name : d.type)}</b><p class="${d.expiry && left(d.expiry) < 0 ? 'late' : ''}">${d.status === 'To check' ? 'Came by email, to check' : d.expiry ? (left(d.expiry) < 0 ? 'Expired ' : 'Current to ') + long(d.expiry) : 'Added ' + H.fds(d.at)}</p></div><div class="cdb">${d.status === 'To check' ? btn('Check', 'check', d.id, d.type) : btn('Download', 'get', d.id, d.name)}${btn('Remove', 'rm', d.id, d.name)}</div></li>`).join('');
    const need = sub && INS.some(t => ['bad', 'soon', 'none'].includes(stand(c, t).k));
    const cl = (c.clients || []).filter(() => sub && docs(c).some(d => INS.includes(d.type) && d.status === 'Current' && left(d.expiry) >= 0));
    return H.card(sub ? 'Insurance and documents' : 'Documents', `${ins || oth ? `<ul class="cdl">${ins}${oth}</ul>` : '<p class="tiny">Nothing here yet. Add a contract, a licence or anything else you want kept with this company.</p>'}
      ${need ? `<div class="cdask">${c.canAsk ? btn('Ask for certificates', 'ask') : `<span class="tiny">${c.email ? 'We haven\'t dealt with them yet, so call before emailing.' : 'Add an email address to ask them for certificates.'}</span>`}</div>` : ''}
      ${sub ? `<p class="tiny">${info().live ? 'We email them 30 days before a certificate runs out, a week before, and after it expires. New ones that come back wait here for you to check.' : 'Automatic reminders are built and switched off until you say go.'}</p>` : ''}
      ${cl.length ? `<h4 class="cdh">Clients using them</h4><ul class="cdl">${cl.map(x => `<li><div class="cdn"><b>${esc(x.project)}</b><p>${esc(x.client || '')}${x.told ? (x.client ? ', ' : '') + 'updated ' + H.fds(x.told) : ''}</p></div><div class="cdb">${x.told || !info().canTell ? '' : btn('Update client', 'tell', x.job, x.project)}</div></li>`).join('')}</ul>` : ''}`,
      btn('Add document', 'add', sub ? '' : 'Other'));
  }

  /* ---------------------------------------------------------------- side forms */
  function dlg(title, sub, body) {
    const d = document.createElement('dialog'); d.className = 'sdlg'; d.id = 'cddlg'; d.setAttribute('aria-labelledby', 'cddh');
    d.innerHTML = `<div class="sdtop"><div><h2 id="cddh">${esc(title)}</h2><p>${esc(sub)}</p></div><button type="button" class="sdx" aria-label="Close">✕</button></div><form class="cdf">${body}<p class="sdwarn" role="alert" hidden></p></form>`;
    document.body.appendChild(d);
    d.addEventListener('close', () => d.remove()); d.addEventListener('mousedown', e => { if (e.target === d) d.close(); }); d.querySelector('.sdx').onclick = () => d.close();
    const F = d.querySelector('form'), W = d.querySelector('.sdwarn');
    d.showModal();
    return { d, F, warn: m => { W.textContent = m || ''; W.hidden = !m; } };
  }
  const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok({ name: f.name, type: f.type || 'application/octet-stream', data: String(r.result).split(',')[1] || '' }); r.onerror = () => no(new Error('That file could not be read.')); r.readAsDataURL(f); });

  function form(c, type, doc, done) {
    const chk = doc && doc.status === 'To check';
    const x = dlg(doc ? 'Check this certificate' : 'Add a document', c.name, `
      ${doc ? `<p class="cdfrom">${esc(doc.name)}${doc.from ? '<br>From ' + esc(doc.from) : ''}${doc.read ? '<br>Claude read: ' + esc(doc.read) : ''}</p><button type="button" class="btn ghost sm" data-dl>Download and read it</button>` : '<label>File<input class="inp" type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,.heic,.docx" required></label>'}
      <label>What is it?<select class="inp" name="type">${TYPES.map(t => `<option ${t === (doc ? doc.type : type) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label><span data-xl>Expiry date</span><input class="inp" type="date" name="expiry" value="${esc(doc ? doc.expiry : '')}"></label>
      <label data-cv>Cover, in millions<input class="inp" name="cover" inputmode="decimal" value="${esc(doc ? doc.cover : '')}" placeholder="20"></label>
      <button class="btn">${doc ? 'This is right, use it' : 'Save document'}</button>${chk ? '<button type="button" class="btn ghost" data-no>Not the right document</button>' : ''}`), F = x.F;
    const kind = () => { const i = INS.includes(F.type.value); F.expiry.required = i; x.d.querySelector('[data-xl]').textContent = i ? 'Expiry date on the certificate' : 'Expiry date, if it has one'; x.d.querySelector('[data-cv]').hidden = F.type.value !== INS[0]; };
    F.type.onchange = kind; kind();
    if (doc) x.d.querySelector('[data-dl]').onclick = e => get(c, doc.id, e.target, x.warn);
    if (chk) x.d.querySelector('[data-no]').onclick = async () => { try { await op(c, 'remove', { docId: doc.id }); x.d.close(); done('Taken off the list'); } catch (e) { x.warn(e.message); } };
    F.onsubmit = async e => {
      e.preventDefault(); x.warn(''); const b = F.querySelector('button.btn:not(.ghost)'), item = { type: F.type.value, expiry: F.expiry.value, cover: F.type.value === INS[0] ? F.cover.value.replace(/[^\d.]/g, '') : '' };
      b.disabled = true;
      try {
        const f = F.file && F.file.files[0];
        if (f && f.size > 10 * 1048576) throw new Error('Each file must be under 10 MB.');
        await op(c, doc ? 'confirm' : 'add', doc ? { docId: doc.id, item } : { item, file: await readFile(f) });
        x.d.close(); done(doc ? 'Certificate checked' : 'Document saved');
      } catch (er) { b.disabled = false; x.warn(er.message); }
    };
  }

  function mail(c, title, dr, send, done) {
    const x = dlg(title, dr.to ? 'To ' + dr.to : 'No email address on file', `<p class="cdfrom"><b>${esc(dr.subject)}</b>${(dr.files || []).length ? '<br>Attached: ' + dr.files.map(esc).join(', ') : ''}</p>
      <label>Message<textarea class="inp" name="text" rows="12" maxlength="6000" required>${esc(dr.text)}</textarea></label><p class="tiny">${dr.live ? 'Your signature is added.' : 'Test mode: it comes to you, not to them.'}</p><button class="btn">${dr.live ? 'Send' : 'Send me a test'}</button>`);
    x.F.onsubmit = async e => { e.preventDefault(); x.warn(''); const b = x.F.querySelector('.btn'); b.disabled = true; try { const r = await send(x.F.text.value); x.d.close(); done(r.test ? 'Test sent to you' : 'Sent', !r.test); } catch (er) { b.disabled = false; x.warn(er.message); } };
  }

  const op = (c, o, x) => live() ? H.live.call('p.companyDoc', Object.assign({ op: o, id: c.id }, x)) : Promise.resolve().then(() => demo(c, o, x || {}));
  async function get(c, id, b, warn) {
    b.disabled = true;
    try {
      const r = await op(c, 'file', { docId: id }), bin = atob(r.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([u], { type: r.type })); a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    } catch (e) { warn(e.message); }
    b.disabled = false;
  }

  function bind(el, c, re) {
    const done = (msg, changed) => { if (live() && changed !== false) H.live.refresh(); re(msg); };
    el.querySelectorAll('[data-cd]').forEach(b => b.onclick = async () => {
      const a = b.dataset.cd, v = b.dataset.v, fail = e => { b.disabled = false; re(e.message); };
      if (a === 'add') return form(c, v || TYPES[0], null, done);
      if (a === 'check') return form(c, '', docs(c).find(d => d.id === v), done);
      if (a === 'get') return get(c, v, b, re);
      b.disabled = true;
      try {
        if (a === 'off') { await op(c, 'notNeeded'); return done('Saved'); }
        if (a === 'rm') { await op(c, 'remove', { docId: v }); return done('Document removed'); }
        if (a === 'ask') { const dr = await op(c, 'askDraft'); b.disabled = false; return mail(c, 'Ask for certificates', dr, text => op(c, 'ask', { text }), done); }
        if (a === 'tell') { const dr = await op(c, 'clientDraft', { jobNo: v }); b.disabled = false; return mail(c, 'Update the client', dr, text => op(c, 'tellClient', { jobNo: v, text }), done); }
      } catch (e) { fail(e); }
    });
  }

  /* ---------------------------------------------------------------- made-up records */
  const mem = {};
  function put(c, item, file) {
    c.docs = docs(c).filter(d => !(d.type === item.type && item.type !== 'Other' && (d.status === 'Current' || d.status === 'Not needed')));
    const d = { id: 'DOC-' + Math.random().toString(36).slice(2, 8), type: item.type, name: file.name, expiry: item.expiry || '', cover: +item.cover || '', status: 'Current', from: '', by: 'Tam', at: H.TODAY };
    if (file.data) mem[d.id] = file;
    c.docs.push(d); (c.clients || []).forEach(x => { if (INS.includes(d.type)) x.told = ''; }); H.save(); return d;
  }
  function demo(c, o, x) {
    const d = docs(c).find(i => i.id === x.docId), first = ((H.DB().contacts || []).find(p => p.co === c.id) || { name: '' }).name.split(' ')[0], hi = 'Hi' + (first ? ' ' + first : '') + ',\n\n';
    if (o === 'add') put(c, x.item, x.file);
    else if (o === 'confirm') { c.docs = docs(c).filter(i => i === d || i.type !== x.item.type || i.status !== 'Current'); Object.assign(d, x.item, { status: 'Current' }); (c.clients || []).forEach(i => { i.told = ''; }); H.save(); }
    else if (o === 'remove') { c.docs = docs(c).filter(i => i !== d); H.save(); }
    else if (o === 'notNeeded') { c.docs = docs(c).concat({ id: 'DOC-off', type: 'WorkCover', status: 'Not needed' }); H.save(); }
    else if (o === 'file') return mem[d.id] || { name: d.name, type: 'application/pdf', data: btoa(samplePdf([c.name, d.type, d.expiry ? 'Current to ' + long(d.expiry) : '', 'Made-up certificate for the sample portal'])) };
    else if (o === 'askDraft') {
      const s = INS.map(t => [t, stand(c, t)]).filter(i => ['bad', 'soon', 'none'].includes(i[1].k)), n = s.length > 1;
      return { to: c.email, live: true, subject: `Your insurance certificate${n ? 's' : ''} [${c.id}-DOCS]`, text: hi + s.map(([t, i]) => { const w = t === INS[1] ? 'WorkCover certificate of currency' : 'public liability certificate of currency'; return i.exp ? `The ${w} we have for you ${i.k === 'bad' ? 'expired' : 'runs out'} on ${long(i.exp)}.` : `We don’t have your ${w} on file yet.`; }).join('\n') + `\n\nCould you reply to this email with the current certificate${n ? 's' : ''} attached? A PDF is best. We need ${n ? 'them' : 'it'} on file before we can put your price in front of a builder.` };
    } else if (o === 'ask') { INS.forEach(t => { const s = stand(c, t); if (['bad', 'soon', 'none'].includes(s.k)) (c.asks = c.asks || []).push({ type: t, expiry: s.exp || '', n: 1, at: H.TODAY }); }); H.save(); }
    else if (o === 'clientDraft') {
      const j = c.clients.find(i => i.job === x.jobNo), cur = docs(c).filter(i => INS.includes(i.type) && i.status === 'Current' && left(i.expiry) >= 0);
      return { to: j.email, live: true, files: cur.map(i => i.name), subject: `Current insurance for ${c.name}, ${j.project}`, text: `Hi ${j.who},\n\n${c.name} has sent us their current insurance for ${j.project}:\n\n${cur.map(i => `${i.type}${i.cover ? `, $${i.cover} million` : ''}, current to ${long(i.expiry)}`).join('\n')}\n\nThe certificate${cur.length > 1 ? 's are' : ' is'} attached for your records.` };
    } else if (o === 'tellClient') { c.clients.find(i => i.job === x.jobNo).told = H.TODAY; H.save(); }
    return { ok: true };
  }
  function samplePdf(lines) {
    const t = 'BT /F1 18 Tf 60 760 Td 26 TL ' + lines.filter(Boolean).map(l => `(${l.replace(/[^\x20-\x7e]/g, ' ').replace(/[\\()]/g, '\\$&')}) Tj T*`).join(' ') + ' ET', o = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 5 0 R>>>>/Contents 4 0 R>>', `<</Length ${t.length}>>stream\n${t}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
    let s = '%PDF-1.4\n'; const at = o.map((x, i) => { const p = s.length; s += `${i + 1} 0 obj${x}\nendobj\n`; return p; }), x = s.length;
    return s + `xref\n0 6\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  }
  /* sample certificates on the sample contacts */
  function seed(list) {
    const a = H.addD, S = (id, x) => { const c = list.find(i => i.id === id); if (c) Object.assign(c, x); }, D = (id, type, exp, cover, x) => Object.assign({ id, type, name: type + ' certificate.pdf', expiry: exp, cover: cover || '', status: 'Current', from: '', by: 'Tam', at: a(-200) }, x || {});
    list.forEach(c => { if (c.kind === 'Company' && c.type === 'Subcontractor') { c.docs = [D(c.id + 'p', INS[0], a(210), 20), D(c.id + 'w', INS[1], a(160))]; c.canAsk = true; c.abn = '00 000 000 000'; } });
    S('CON-9005', { docs: [D('d5p', INS[0], a(180), 20), D('d5w', INS[1], a(150)), D('d5l', 'SWMS', '', '', { name: 'SWMS painting.pdf' })], clients: [{ job: 'WQ-9001', project: 'Medical centre refurbishment', client: 'Demo Builder Pty Ltd', who: 'Sam', email: 'sam@demobuilder.example', told: '' }] });
    S('CON-9006', { docs: [D('d6p', INS[0], a(12), 20), D('d6w', INS[1], a(190))], asks: [{ type: INS[0], expiry: a(12), n: 1, at: a(-18) }] });
    S('CON-9009', { docs: [D('d9p', INS[0], a(-9), 10), D('d9w', INS[1], a(95))], asks: [{ type: INS[0], expiry: a(-9), n: 3, at: a(-8) }] });
    S('CON-9010', { docs: [D('d10p', INS[0], a(-3), 20), D('d10n', INS[0], a(362), 20, { name: 'November Tiles PL 2027.pdf', status: 'To check', from: 'quotes@novembertiles.example', read: 'Insured: November Tiles', at: a(-1) }), D('d10w', INS[1], a(140))] });
    S('CON-9011', { docs: [D('d11p', INS[0], a(250), 20)] });
  }
  window.WQCoDocs = { use(h) { H = h; return this; }, card, bind, flag, seed, put, abnOk, abnShow, long, TYPES };
})();
