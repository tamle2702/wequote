/* WeQuote Portal, trade page: the quotes that are in, how they compare, and the recommendation.
   Prepared -> Tam approves -> sent to the client. Nothing is sent unless someone presses Send.
   LIVE: p.quote and p.recommend (backend/Quotes.gs). DEMO: the same steps on sample data in this browser. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $$ = n => '$' + Number(n || 0).toLocaleString('en-AU', { maximumFractionDigits: 2 });
  const day = iso => iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '';
  const lines = s => String(s || '').split(/\n|;\s*|(?<=\.)\s+(?=[A-Z])/).map(x => x.trim().replace(/^[-•]\s*/, '').replace(/\.$/, '')).filter(Boolean);
  const draft = {}, open = {};   // typed but not saved, per package

  /* what still has to be sorted out before a quote can be compared fairly */
  function checks(q) {
    const out = [];
    if (!q.amt) return ['No price recorded yet'];
    if (!q.full) out.push('Not checked against the scope yet');
    if (q.full === 'N' && !q.gap) out.push('Leaves something out that isn\'t priced in yet');
    if (/missing|expired/i.test(q.insurance || '')) out.push('Insurance ' + q.insurance.toLowerCase());
    return out;
  }
  const ranked = t => (t.quotes || []).filter(q => q.amt > 0).sort((a, b) => a.adj - b.adj);
  const waiting = t => (t.rfqs || []).filter(r => r.sent && !/declin|unsubscribed|quote received/i.test(r.status) && !(t.quotes || []).some(q => q.rfqId === r.id));
  /* cheapest like for like among the quotes with nothing left to check; if every quote has something open, the cheapest of them */
  function suggest(t, sub) {
    const r = ranked(t); if (!r.length) return null;
    const clean = r.filter(q => !checks(q).length), pick = r.find(q => q.sub === sub) || clean[0] || r[0], next = r.filter(q => q !== pick)[0];
    const why = [];
    if (r.length === 1) why.push('The only price in so far.');
    else if (pick === r[0]) why.push(`Lowest price once everything is counted: ${$$(pick.adj)}, ${$$(next.adj - pick.adj)} below ${next.sub}.`);
    else if (checks(r[0]).length) why.push(`${r[0].sub} is ${$$(pick.adj - r[0].adj)} cheaper so far, but isn't fully checked.`);
    else why.push(`${$$(pick.adj - r[0].adj)} more than ${r[0].sub}, the lowest price once everything is counted.`);
    if (pick.full === 'Y') why.push('Covers the full scope.'); else if (pick.gap) why.push(`We added ${$$(pick.gap)} for what they left out.`);
    const terms = pick.gap || pick.full === 'N' ? lines(pick.excl).map(x => 'Confirm who covers: ' + x.replace(/^\w/, c => c.toLowerCase())).join('\n') : pick.excl ? 'Not included: ' + lines(pick.excl).join('; ').replace(/^\w/, c => c.toLowerCase()) : '';
    return { sub: pick.sub, why: why.join(' '), terms, q: pick };
  }
  function openPoints(t) {
    const w = waiting(t), out = [], un = ranked(t).filter(q => checks(q).length), n = (t.quotes || []).length;
    if (w.length) out.push(`Still waiting on ${w.length === 1 ? w[0].sub : w.length + ' subbies'}`);
    if (n && n < 3) out.push(`Only ${n} ${n === 1 ? 'quote' : 'quotes'} in; we aim for 3`);
    un.forEach(q => out.push(q.sub + ': ' + checks(q).join(', ').replace(/^\w/, c => c.toLowerCase())));
    return out;
  }
  const changed = t => { const r = t.rec, q = r && (t.quotes || []).find(x => x.sub === r.sub); return !!r && r.status === 'Approved' && (!q || q.amt !== r.amt || q.adj !== r.adj || t.quotes.length !== r.count); };

  /* one line for the project page */
  function summary(t) {
    const r = ranked(t), rec = t.rec;
    if (rec && rec.status === 'Sent') return { text: `Sent ${day(rec.sentAt)}: ${rec.sub}, ${$$(rec.amt)}` };
    if (rec && rec.status === 'Approved') return { text: `${rec.sub}, ${$$(rec.amt)}`, flag: changed(t) ? 'Quotes changed, approve again' : 'Approved, ready to send' };
    if (rec && rec.status === 'Waiting for approval') return { text: `${rec.sub}, ${$$(rec.amt)}`, flag: 'Recommendation to approve' };
    if (rec && rec.status === 'Changes wanted') return { text: `${rec.sub}, ${$$(rec.amt)}`, flag: 'Changes wanted' };
    if (!r.length) return null;
    const s = suggest(t);
    return { text: `Best so far: ${s.sub}, ${$$(s.q.amt)}` + (r.length > 1 ? `. Prices from ${$$(Math.min(...r.map(q => q.amt)))} to ${$$(Math.max(...r.map(q => q.amt)))}` : '') };
  }

  function steps(t) {
    const n = (t.quotes || []).length, w = waiting(t).length, un = (t.quotes || []).filter(q => checks(q).length).length, st = (t.rec || {}).status, ok = st === 'Approved' && !changed(t), sent = st === 'Sent';
    const s = [
      ['Quotes in', n ? `${n} of ${t.invited || n}` : 'None yet', n >= 3 || (n && !w) || ok || sent],
      ['Checked', n ? (un ? `${un} to check` : 'All checked') : '', (n && !un) || ok || sent],
      ['Your approval', ok || sent ? `Approved${t.rec.okAt ? ' ' + day(t.rec.okAt) : ''}` : st === 'Waiting for approval' ? 'Ready for you' : st === 'Changes wanted' ? 'Changes wanted' : '', ok || sent],
      ['Sent to client', sent ? day(t.rec.sentAt) : '', sent]];
    const now = s.findIndex(x => !x[2]);
    return `<ol class="qsteps">${s.map(([l, d, done], i) => `<li class="${done ? 'done' : i === now ? 'now' : ''}"${i === now ? ' aria-current="step"' : ''}><b>${l}</b><span>${esc(d)}</span></li>`).join('')}</ol>`;
  }

  function message(t, P) {
    const r = t.rec, first = P.person && P.person.name && !/no contact/i.test(P.person.name) ? P.person.name.split(' ')[0] : 'there', others = ranked(t).filter(q => q.sub !== r.sub);
    const gapNote = q => q.gap ? ` (${$$(q.amt)} quoted, plus ${$$(q.gap)} for items they left out)` : '';
    const me = (t.quotes || []).find(q => q.sub === r.sub) || r;
    return [`Hi ${first},`, `The ${t.trade.toLowerCase()} prices for ${P.project} are in. We asked ${t.invited || t.quotes.length} subcontractors and ${t.quotes.length} priced it.`,
      `We recommend ${r.sub} at ${$$(r.amt)} ex GST.${me.gap ? ` Allowing for items they left out, that comes to ${$$(r.adj)}.` : ''}\n${r.why}`,
      me.incl ? `What's included:\n${lines(me.incl).map(x => '- ' + x).join('\n')}` : '', r.terms ? `To agree before you award:\n${r.terms.split('\n').filter(Boolean).map(x => '- ' + x).join('\n')}` : '',
      others.length ? `The other prices, like for like and ex GST:\n${others.map(q => `- ${q.sub}: ${$$(q.adj)}${gapNote(q)}${q.excl && !q.gap ? '. Not included: ' + lines(q.excl).join('; ') : ''}`).join('\n')}` : '',
      'The choice is yours. If you\'d like to talk it through, reply here and we\'ll call you.'].filter(Boolean).join('\n\n');
  }

  /* the file they sent: read it here, download it, or go to the email */
  function files(q, view) {
    const f = q.files || [], ext = n => n.split('.').pop().toUpperCase();
    const links = [q.link && `<a href="${esc(q.link)}" target="_blank" rel="noopener">Open the saved copy</a>`, q.email && `<a href="${esc(q.email)}" target="_blank" rel="noopener">Open the email</a>`].filter(Boolean).join('');
    if (!f.length) return `<div class="qfile none"><span>No file attached to this quote</span>${links}</div>`;
    return f.map((n, i) => `<div class="qfile"><i aria-hidden="true">${esc(ext(n))}</i><b>${esc(n)}</b><span class="qfa">${view && q.rfqId && /\.pdf$/i.test(n) ? `<button type="button" class="sublink plain" data-qview="${esc(q.rfqId)}" data-name="${esc(n)}">Read and check</button>` : ''}
      <button type="button" class="sublink plain" data-qget="${esc(n)}" data-sub="${esc(q.sub)}">Download</button>${i ? '' : links}</span></div>`).join('');
  }
  const cache = {};   // one fetch per file per visit, kept in memory only
  function getFile(ctx, P, t, sub, name) {
    const k = [t.id, sub, name].join('|');
    return cache[k] = cache[k] || ctx.api('p.quoteFile', { jobNo: P.jobNo, packageId: t.id, sub, name }).then(r => {
      const bin = atob(r.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return { bytes: u, url: URL.createObjectURL(new Blob([u], { type: r.type === 'application/pdf' ? r.type : 'application/octet-stream' })), sample: r.sample };
    }).catch(e => { delete cache[k]; throw e; });
  }
  async function save(bytes, url, name) {
    if (window.claude && window.claude.use) { // the private preview saves files its own way
      const d = await window.claude.use('downloads'); if (!d) throw new Error('Downloads don\'t work in this preview. They do on the website.');
      await d.save({ filename: name, data: new Blob([bytes], { type: 'application/pdf' }) }); return true;
    }
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); return true;
  }
  /* the comparison report: opens to read, with a download button; on a phone it downloads */
  async function report(b, ctx, P, t) {
    b.disabled = true; const was = b.textContent; b.textContent = 'Making the report';
    try {
      const r = await window.WQReport.build(t, P, { ranked, suggest, waiting, changed, lines }, (sub, n) => getFile(ctx, P, t, sub, n)), url = URL.createObjectURL(new Blob([r.bytes], { type: 'application/pdf' }));
      if (window.claude || innerWidth < 1000) { await save(r.bytes, url, r.name); ctx.toast('Report downloaded'); }
      else {
        const d = document.createElement('dialog'); d.id = 'qrep'; d.className = 'sdlg rep'; d.setAttribute('aria-label', 'Comparison report');
        d.innerHTML = `<div class="qrh"><b>${esc(t.trade)} quotes compared</b><span class="sp"></span><button type="button" class="btn" data-dl>Download</button><button type="button" class="sdx" aria-label="Close">✕</button></div><iframe title="Comparison report" src="${url}"></iframe>`;
        document.body.appendChild(d); d.querySelector('[data-dl]').onclick = () => save(r.bytes, url, r.name); d.querySelector('.sdx').onclick = () => d.close(); d.addEventListener('close', () => { d.remove(); URL.revokeObjectURL(url); }); d.showModal();
      }
    } catch (e) { ctx.toast(e.message); }
    b.disabled = false; b.textContent = was;
  }
  async function download(b, ctx, P, t) {
    b.disabled = true; const was = b.textContent; b.textContent = 'Getting it';
    try { const f = await getFile(ctx, P, t, b.dataset.sub, b.dataset.qget), name = b.dataset.qget; if (await save(f.bytes, f.url, name)) ctx.toast('Downloaded ' + name); }
    catch (e) { ctx.toast(e.message); }
    b.disabled = false; b.textContent = was;
  }

  function quoteRow(q, t, i) {
    const c = checks(q), li = (s, none) => lines(s).length ? `<ul>${lines(s).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="qnone">${none}</p>`;
    const rec = (t.rec && t.rec.sub) || (suggest(t) || {}).sub;
    return `<article class="q1"><header><div><h4>${esc(q.sub)}</h4>${q.sub === rec ? `<span class="qtag">${t.rec ? 'Recommended' : 'Best so far'}</span>` : ''}${q.rfqId && (t.rec || {}).status !== 'Sent' ? `<button type="button" class="sublink plain" data-qedit="${esc(q.rfqId)}">${c.length ? 'Check this quote' : 'Edit'}</button>` : ''}</div>
        <div class="qamt"><b>${q.amt ? $$(q.amt) : 'No price yet'}</b>${q.gap ? `<span>${$$(q.adj)} with the missing items</span>` : ''}</div></header>
      <div class="qcols"><div><h5>Included</h5>${li(q.incl, q.full === 'Y' ? 'The full scope we asked for' : 'Not listed yet')}</div><div><h5>Left out</h5>${li(q.excl, q.full === 'Y' ? 'Nothing' : 'Not listed yet')}${q.gap ? `<p class="qgap">We allowed ${$$(q.gap)} for this</p>` : ''}</div></div>
      ${files(q, true)}
      <footer>${[q.programme, q.valid && 'Price holds ' + q.valid + ' days', q.got && 'Came in ' + day(q.got)].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}${c.length ? `<span class="qwarn">${esc(c.join('. '))}</span>` : ''}</footer></article>`;
  }

  function decision(t, P) {
    const r = t.rec, s = suggest(t), can = P.canApprove, id = t.id, pts = openPoints(t), D = draft[id] || {};
    if (!s && !r) return '';
    const facts = (x, head) => `<p class="qhead">${head}</p><h3>${esc(x.sub)}, ${$$(x.amt)} <small>ex GST</small></h3><p class="qwhy">${esc(x.why)}</p>${x.terms ? `<div class="qterms"><b>To agree first</b><ul>${x.terms.split('\n').filter(Boolean).map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}`;
    const still = pts.length && (!r || r.status !== 'Sent') ? `<div class="qopen"><b>Still open</b><ul>${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>` : '';
    if (r && r.status === 'Sent') return `<div class="qdec">${facts(r, `Sent to ${esc(r.to || 'the client')} on ${day(r.sentAt)}`)}<details><summary>Read the message</summary><pre>${esc(r.message)}</pre></details></div>`;
    if (r && r.status === 'Approved' && !changed(t)) return `<div class="qdec">${facts(r, `Approved by ${esc(r.okBy)}${r.okAt ? ', ' + day(r.okAt) : ''}`)}
      <label class="qmsg">Message to ${esc((P.person || {}).name || 'the client')}<textarea class="inp" data-qmsg rows="14" maxlength="8000">${esc(D.msg != null ? D.msg : r.message || message(t, P))}</textarea></label>
      ${P.recTo ? `<p class="qnote">Goes to ${esc(P.recTo)}</p>` : '<p class="qnote qwarn">No email address for this client yet. Add one in Contacts.</p>'}
      ${P.recsLive ? `<p class="qnote">Sending also marks ${esc(t.trade.toLowerCase())} as delivered, so it's ready to invoice.</p>` : '<p class="qnote">Sending is in test mode: the email comes to you, not the client, and nothing is marked as delivered.</p>'}
      ${can ? `<div class="qbtns"><button type="button" class="btn" data-qdo="send">${P.recsLive ? 'Send to client' : 'Send me a test'}</button><button type="button" class="btn ghost" data-qdo="undo">Undo approval</button></div>` : '<p class="qnote">Tam sends this one.</p>'}</div>`;
    const x = D.sub ? D : r ? r : s, form = open[id] || D.sub;
    if (form) return `<form class="qdec" data-qform><p class="qhead">${r ? 'Change the recommendation' : 'Write the recommendation'}</p>
      <label>Who we recommend<select class="inp" name="sub">${ranked(t).map(q => `<option value="${esc(q.sub)}" ${q.sub === x.sub ? 'selected' : ''}>${esc(q.sub)}, ${$$(q.adj)}${q.gap ? ' with missing items' : ''}</option>`).join('')}</select></label>
      <label>Why<textarea class="inp" name="why" rows="3" maxlength="1500" required>${esc(x.why)}</textarea></label>
      <label>To agree before they award (one per line)<textarea class="inp" name="terms" rows="3" maxlength="1500">${esc(x.terms)}</textarea></label>
      <div class="qbtns">${can ? '<button class="btn" value="approve">Approve</button><button class="btn ghost" value="save">Save, decide later</button>' : '<button class="btn" value="save">Send to Tam to approve</button>'}<button type="button" class="btn ghost" data-qclose>Cancel</button></div></form>`;
    const y = r || Object.assign({ amt: s.q.amt }, s), ready = r && r.status === 'Waiting for approval';
    return `<div class="qdec">${changed(t) ? '<p class="qwarn">The quotes have changed since you approved this. Please check it again.</p>' : ''}${r && r.note ? `<p class="qwarn">Tam asked: ${esc(r.note)}</p>` : ''}
      ${facts(y, ready ? `Recommendation from ${esc(r.by || 'WeQuote')}, waiting for ${can ? 'you' : 'Tam'}` : r ? 'Recommendation' : 'Best so far')}${still}
      <div class="qbtns">${can ? '<button type="button" class="btn" data-qdo="approve">Approve</button>' : ''}<button type="button" class="btn ghost" data-qopen>${can ? 'Change it' : r ? 'Edit it' : 'Prepare the recommendation'}</button>${can && ready ? '<button type="button" class="btn ghost" data-qdo="back">Send back</button>' : ''}</div></div>`;
  }

  function section(t, P) {
    if (!t.quotes) return '';                                   // older backend: the page works as before
    const r = ranked(t), none = t.quotes.filter(q => !q.amt), w = waiting(t);
    return `<section class="card qsec"><h3>Quotes and recommendation</h3>${steps(t)}${decision(t, P)}
      ${r.length > 1 ? `<div class="qrepb"><div><b>Comparison report</b><span>Prices, terms and what to check, with ${r.length === 2 ? 'both' : 'all ' + r.length} quotes attached in one PDF.</span></div><button type="button" class="btn ghost" data-qrep>Make the report</button></div>` : r.length ? '<p class="qnote">You can make a comparison report once a second quote is in.</p>' : ''}
      ${t.quotes.length ? `<div class="qlist">${r.concat(none).map((q, i) => quoteRow(q, t, i)).join('')}</div>` : `<p class="muted">${t.invited ? 'No quotes in yet.' : 'This trade hasn\'t gone out to subbies yet.'}</p>`}
      ${w.length && (t.rec || {}).status !== 'Sent' ? `<p class="qwait"><b>No price yet:</b> ${w.map(x => `<button type="button" class="sublink plain" data-qedit="${esc(x.id)}" title="Enter their price">${esc(x.sub)}</button>`).join(', ')}. Press a name to enter a price that came by phone or text.</p>` : ''}</section>`;
  }

  function editor(t, rfqId, run, P, ctx, name) {
    const r = (t.rfqs || []).find(x => x.id === rfqId) || {}, q = t.quotes.find(x => x.rfqId === rfqId) || { sub: r.sub, amt: '', gap: '', full: '', files: r.files, email: r.email };
    name = name || (q.files || []).find(n => /\.pdf$/i.test(n));
    const f = (l, n, v, x) => `<label>${l}<input class="inp" name="${n}" value="${esc(v || '')}" ${x || ''}></label>`, ta = (l, n, v, p) => `<label>${l}<textarea class="inp" name="${n}" rows="3" maxlength="1500" placeholder="${p}">${esc(v)}</textarea></label>`;
    const d = document.createElement('dialog'); d.id = 'qdlg'; d.className = 'sdlg' + (name ? ' wide' : ''); d.setAttribute('aria-labelledby', 'qdh');
    d.innerHTML = `${name ? '<div class="qdoc" aria-label="Quote file"><p>Opening the quote</p></div>' : ''}<div class="qside"><div class="sdtop"><div><h2 id="qdh">${esc(q.sub)}</h2><p>${esc(t.trade)} quote</p></div><button type="button" class="sdx" aria-label="Close">✕</button></div>${files(q)}
      <form class="cdf">${f('Price, ex GST', 'amt', q.amt, 'inputmode="decimal" required placeholder="18450"')}
        ${ta('What\'s included (one per line)', 'incl', lines(q.incl).join('\n'), 'Walls and ceilings')}${ta('What they left out (one per line)', 'excl', lines(q.excl).join('\n'), 'Skirting boards')}
        <label>Does it cover everything we asked for?<select class="inp" name="full"><option value="">Not checked yet</option><option value="Y" ${q.full === 'Y' ? 'selected' : ''}>Yes, the full scope</option><option value="N" ${q.full === 'N' ? 'selected' : ''}>No, something is missing</option></select></label>
        <div data-gap>${f('Cost to add what\'s missing, ex GST', 'gap', q.gap, 'inputmode="decimal" placeholder="1850"')}</div>
        ${f('When they can do it', 'programme', q.programme, 'maxlength="300" placeholder="Start 2 weeks after award, 8 days on site"')}${f('Price holds for (days)', 'valid', q.valid, 'inputmode="numeric"')}
        <p class="sdwarn" role="alert" hidden></p><button class="btn">${q.full ? 'Save quote' : 'Confirm quote'}</button></form></div>`;
    document.body.appendChild(d);
    const F = d.querySelector('form'), g = () => { d.querySelector('[data-gap]').hidden = F.full.value !== 'N'; }; g(); F.full.onchange = g;
    d.addEventListener('close', () => d.remove()); d.addEventListener('mousedown', e => { if (e.target === d) d.close(); }); d.querySelector('.sdx').onclick = () => d.close();
    F.onsubmit = async e => {
      e.preventDefault(); const b = F.querySelector('button'), w = d.querySelector('.sdwarn'), num = v => Number(String(v).replace(/[$,\s]/g, '')); w.hidden = true;
      if (!(num(F.amt.value) > 0) || !(num(F.gap.value || 0) >= 0)) { w.textContent = 'Enter prices as numbers, such as 18450.'; w.hidden = false; return; }
      b.disabled = true;
      try { await run('p.quote', { rfqId, item: { amt: num(F.amt.value), incl: F.incl.value.trim(), excl: F.excl.value.trim(), full: F.full.value, gap: F.full.value === 'N' ? num(F.gap.value || 0) : 0, programme: F.programme.value.trim(), valid: F.valid.value.trim() } }); d.close(); }
      catch (x) { b.disabled = false; w.textContent = x.message; w.hidden = false; }
    };
    d.querySelectorAll('[data-qget]').forEach(b => b.onclick = () => download(b, ctx, P, t));
    d.showModal();
    const doc = d.querySelector('.qdoc');
    if (doc && getComputedStyle(doc).display !== 'none') getFile(ctx, P, t, q.sub, name).then(f => {
      if (f.sample) { doc.innerHTML = f.sample; return; }
      const i = document.createElement('iframe'); i.title = name; i.src = f.url; doc.replaceChildren(i);
    }, e => { doc.innerHTML = `<p>${esc(e.message)}</p>`; });
  }

  /* ctx: { api, toast, reload, rerender } */
  function bind(el, t, P, ctx) {
    const box = el.querySelector('.qsec'); if (!box) return;
    const id = t.id, run = async (action, body, msg) => { const r = await ctx.api(action, Object.assign({ jobNo: P.jobNo, packageId: id }, body)); ctx.toast(msg ? (typeof msg === 'function' ? msg(r) : msg) : 'Saved'); await ctx.reload(); return r; };
    box.querySelectorAll('[data-qedit]').forEach(b => b.onclick = () => editor(t, b.dataset.qedit, run, P, ctx));
    box.querySelectorAll('[data-qview]').forEach(b => b.onclick = () => editor(t, b.dataset.qview, run, P, ctx, b.dataset.name));
    box.querySelectorAll('[data-qget]').forEach(b => b.onclick = () => download(b, ctx, P, t));
    const rp = box.querySelector('[data-qrep]'); if (rp) rp.onclick = () => report(rp, ctx, P, t);
    if (document.documentElement.classList.contains('isdemo')) box.querySelectorAll('.qfile a').forEach(a => a.onclick = e => { e.preventDefault(); ctx.toast('Sample data. In the live portal this opens the email in Gmail.'); });
    const o = box.querySelector('[data-qopen]'); if (o) o.onclick = () => { open[id] = true; ctx.rerender(); };
    const m = box.querySelector('[data-qmsg]'); if (m) m.oninput = () => { (draft[id] = draft[id] || {}).msg = m.value; };
    const F = box.querySelector('[data-qform]');
    if (F) {
      const c = F.querySelector('[data-qclose]'); c.onclick = () => { open[id] = false; delete draft[id]; ctx.rerender(); };
      // a different subbie needs its own reason and terms: refill what hasn't been typed over
      let was = (t.rec && t.rec.sub === F.sub.value ? t.rec : suggest(t, F.sub.value));
      F.sub.addEventListener('change', () => { const n = suggest(t, F.sub.value); if (F.why.value.trim() === was.why) F.why.value = n.why; if (F.terms.value.trim() === was.terms) F.terms.value = n.terms; was = n; });
      F.onchange = F.oninput = () => { draft[id] = { sub: F.sub.value, why: F.why.value, terms: F.terms.value }; };
      F.onsubmit = async e => {
        e.preventDefault(); const op = (e.submitter || {}).value || 'save', bs = F.querySelectorAll('button'); bs.forEach(b => { b.disabled = true; });
        const body = { op, sub: F.sub.value, why: F.why.value.trim(), terms: F.terms.value.trim() }, keep = draft[id];
        open[id] = false; delete draft[id];
        try { await run('p.recommend', body, op === 'approve' ? 'Approved. Check the message, then send it.' : 'Saved'); } catch (x) { open[id] = true; draft[id] = keep; bs.forEach(b => { b.disabled = false; }); ctx.toast(x.message); }
      };
    }
    box.querySelectorAll('[data-qdo]').forEach(b => b.onclick = async () => {
      const op = b.dataset.qdo, body = { op }; let msg = 'Saved';
      if (op === 'approve') { const x = t.rec || suggest(t); Object.assign(body, { sub: x.sub, why: x.why, terms: x.terms }); msg = 'Approved. Check the message, then send it.'; }
      if (op === 'back' && !b.dataset.sure) { // ask what to change, in place
        b.dataset.sure = 1; b.closest('.qbtns').insertAdjacentHTML('beforebegin', '<label class="qmsg">What should change?<textarea class="inp" data-qback rows="2" maxlength="500"></textarea></label>'); box.querySelector('[data-qback]').focus(); return;
      }
      if (op === 'back') { body.note = box.querySelector('[data-qback]').value.trim(); if (!body.note) { ctx.toast('Add a line on what to change'); return; } msg = 'Sent back'; }
      if (op === 'send') { body.message = m.value.trim(); msg = r => r.test ? 'Test sent to you' : 'Sent to ' + (r.to || 'the client'); }
      b.disabled = true;
      try { await run('p.recommend', body, msg); if (op === 'send' || op === 'undo') delete draft[id]; } catch (x) { b.disabled = false; ctx.toast(x.message); }
    });
  }

  /* smallest valid one-page PDF, for the demo's download button */
  function pdf(rows) {
    const s = 'BT /F1 13 Tf 60 780 Td 20 TL ' + rows.map(r => `(${String(r).replace(/[^\x20-\x7e]/g, '').replace(/[\\()]/g, '\\$&')}) Tj T*`).join(' ') + ' ET';
    const o = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', `<</Length ${s.length}>>stream\n${s}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
    let d = '%PDF-1.4\n'; const at = o.map((x, i) => { const p = d.length; d += `${i + 1} 0 obj\n${x}\nendobj\n`; return p; }), x = d.length;
    return d + `xref\n0 6\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  }

  /* the backend's rules on sample data */
  function demo(action, b, p, me) {
    const t = p.trades.find(x => x.id === b.packageId), today = new Date().toISOString().slice(0, 10), r = t.rec;
    if (action === 'p.quoteFile') { // a made-up quote drawn from the sample figures
      const q = t.quotes.find(x => x.sub === b.sub), ls = s => lines(s);
      const rows = [['Quote for', p.project + ', ' + p.suburb], ['Trade', t.trade], ['Price, ex GST', $$(q.amt)], ['On site', q.programme], ['Price holds for', q.valid + ' days']];
      const text = [q.sub, 'SAMPLE QUOTE (made up for this demo)', ''].concat(rows.map(r => r.join(': ')), ['', 'Included'], ls(q.incl).map(x => '- ' + x), ['', 'Not included'], ls(q.excl).map(x => '- ' + x));
      return { name: b.name, type: 'application/pdf', data: btoa(pdf(text)), sample: `<article class="qpaper"><p class="qstamp">Sample quote, made up for this demo</p><h2>${esc(q.sub)}</h2><dl>${rows.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl><h3>Included</h3><ul>${ls(q.incl).map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3>Not included</h3><ul>${ls(q.excl).map(x => `<li>${esc(x)}</li>`).join('') || '<li>Nothing listed</li>'}</ul></article>` };
    }
    if (action === 'p.quote') {
      const f = (t.rfqs || []).find(x => x.id === b.rfqId), i = b.item; let q = t.quotes.find(x => x.rfqId === b.rfqId);
      if (!q) { q = { rfqId: b.rfqId, sub: f.sub, got: today }; t.quotes.push(q); t.received++; f.status = 'Quote received'; f.responded = today; }
      Object.assign(q, i, { gap: +i.gap || 0, adj: Math.round((i.amt + (+i.gap || 0)) * 100) / 100 }); if (f) f.quote = i.amt; return {};
    }
    if (b.op === 'save' || b.op === 'approve') {
      const q = t.quotes.find(x => x.sub === b.sub), ok = b.op === 'approve';
      t.rec = Object.assign({}, r, { status: ok ? 'Approved' : 'Waiting for approval', sub: q.sub, amt: q.amt, adj: q.adj, count: t.quotes.length, why: b.why, terms: b.terms, note: '', by: ok && r ? r.by : me.name, at: today, okBy: ok ? me.name : '', okAt: ok ? today : '', message: '' });
    } else if (b.op === 'back') Object.assign(r, { status: 'Changes wanted', note: b.note });
    else if (b.op === 'undo') Object.assign(r, { status: 'Waiting for approval', okBy: '', okAt: '' });
    else if (b.op === 'send') { Object.assign(r, { status: 'Sent', message: b.message, to: p.person.name, sentAt: today }); t.phase = 4; t.delivered = today; t.status = 'Delivered'; return { to: p.person.name + ' (sample, nothing was emailed)' }; }
    return {};
  }
  window.WQQuotes = { section, bind, summary, demo };
})();
