/* WeQuote Portal: one PDF that compares the quotes on a trade, with the original quotes attached behind it.
   Built in the browser with pdf-lib, so no quote leaves the portal. Internal: for whoever approves the recommendation. */
(function () {
  'use strict';
  const $$ = n => '$' + Number(n || 0).toLocaleString('en-AU', { maximumFractionDigits: 2 });
  const low = s => String(s).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
  const key = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const dmy = d => d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
  let lib = null;
  const load = () => lib = lib || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdf-lib.min.js'; s.onload = () => ok(window.PDFLib); s.onerror = () => { lib = null; no(new Error('The report tool didn\'t load. Try again.')); }; document.head.appendChild(s); });

  /* what to look at before approving, worst first. h: helpers from quotes.js */
  function watch(t, h) {
    const r = h.ranked(t), out = [], today = new Date(); today.setHours(0, 0, 0, 0);
    const pick = r.find(q => q.sub === ((t.rec && t.rec.sub) || h.suggest(t).sub)) || r[0], order = [pick].concat(r.filter(q => q !== pick));
    if (t.rec && t.rec.status === 'Approved' && h.changed(t)) out.push('The quotes have changed since this was approved. Check it again.');
    order.forEach(q => {
      if (q.full === 'N' && !q.gap) out.push(`${q.sub} leaves something out that has no cost against it yet, so its price can't be compared fairly.`);
      else if (!q.full) out.push(`${q.sub} hasn't been checked against the scope yet.`);
      if (q.gap) out.push(`${q.sub}: the ${$$(q.gap)} for missing items is our allowance, not a price from them.`);
    });
    if (r.length > 1 && r[1].adj > r[0].adj * 1.15) out.push(`${r[0].sub} is ${Math.round((1 - r[0].adj / r[1].adj) * 100)}% below the next price. Ask them to confirm nothing is missed.`);
    order.forEach(q => {
      if (!q.valid) out.push(`${q.sub} doesn't say how long the price holds.`);
      else if (q.got) { const e = new Date(q.got + 'T00:00:00'); e.setDate(e.getDate() + Number(q.valid)); const left = Math.round((e - today) / 864e5); if (left < 14) out.push(left < 0 ? `The ${q.sub} price ran out on ${dmy(e)}.` : `The ${q.sub} price runs out on ${dmy(e)}.`); }
      if (/missing|expired|expiring/i.test(q.insurance)) out.push(`${q.sub} insurance: ${low(q.insurance)}.`);
      if (!q.programme) out.push(`${q.sub} doesn't give timing.`);
    });
    const ins = order.filter(q => !q.insurance).map(q => q.sub); if (ins.length) out.push(`Insurance not confirmed for ${ins.join(', ')}.`);
    // something one subbie lists that another doesn't mention at all
    order.filter(q => q.full !== 'Y').forEach(q => {
      const has = h.lines(q.incl).concat(h.lines(q.excl)).map(key); if (!has.length) return;
      const miss = []; r.forEach(o => o !== q && h.lines(o.incl).forEach(x => { const k = key(x), near = a => a.indexOf(k) >= 0 || k.indexOf(a) >= 0; if (!has.some(near) && !miss.map(key).some(near)) miss.push(x); }));
      if (miss.length) out.push(`${q.sub} doesn't mention: ${miss.slice(0, 5).map(low).join('; ')}.`);
    });
    const w = h.waiting(t); if (w.length) out.push(`Still no price from ${w.map(x => x.sub).join(', ')}.`);
    if (r.length < 3) out.push(`Only ${r.length} quotes to compare. We aim for 3.`);
    out.push('Check that every quote is ex GST.');
    return out;
  }

  async function build(t, P, h, getFile) {
    const L = await load(), doc = await L.PDFDocument.create(), F = await doc.embedFont(L.StandardFonts.Helvetica), B = await doc.embedFont(L.StandardFonts.HelveticaBold);
    const ink = L.rgb(.07, .07, .07), grey = L.rgb(.4, .4, .38), red = L.rgb(.91, .15, .17), line = L.rgb(.86, .86, .84), soft = L.rgb(.96, .96, .95), white = L.rgb(1, 1, 1);
    const W = 595.28, H = 841.89, M = 44, clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/[^\x20-\x7e\xa1-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026]/g, '').trim();
    let pg, y;
    const page = () => { pg = doc.addPage([W, H]); y = H - M; }, need = n => { if (y - n < M + 16) page(); };
    const wrap = (s, f, z, w) => { const out = []; let cur = ''; clean(s).split(' ').forEach(word => { while (f.widthOfTextAtSize(word, z) > w) { let n = word.length; while (n > 1 && f.widthOfTextAtSize(word.slice(0, n), z) > w) n--; if (cur) { out.push(cur); cur = ''; } out.push(word.slice(0, n)); word = word.slice(n); } const nx = cur ? cur + ' ' + word : word; if (f.widthOfTextAtSize(nx, z) > w) { out.push(cur); cur = word; } else cur = nx; }); if (cur) out.push(cur); return out; };
    const para = (s, o) => { o = Object.assign({ f: F, z: 10.5, c: ink, x: M, w: W - 2 * M, gap: 6 }, o); wrap(s, o.f, o.z, o.w).forEach(l => { need(o.z * 1.4); y -= o.z * 1.4; pg.drawText(l, { x: o.x, y, size: o.z, font: o.f, color: o.c }); }); y -= o.gap; };
    const head = s => { need(60); y -= 14; para(s, { f: B, z: 13, gap: 4 }); };
    const list = a => a.forEach(s => { need(16); pg.drawCircle({ x: M + 3, y: y - 10.5, size: 1.6, color: red }); para(s, { x: M + 14, w: W - 2 * M - 14, gap: 3 }); });

    const r = h.ranked(t), rec = t.rec, s = rec && r.find(q => q.sub === rec.sub) ? rec : h.suggest(t), pick = r.find(q => q.sub === s.sub), state = rec && rec === s ? ({ Approved: h.changed(t) ? 'Quotes changed since approval' : 'Approved by ' + rec.okBy, Sent: 'Approved and sent to the client' }[rec.status] || 'Waiting for approval') : 'Not approved yet';
    page();
    pg.drawRectangle({ x: M, y: y - 24, width: 82, height: 24, color: red }); pg.drawText('We', { x: M + 9, y: y - 17, size: 14, font: F, color: white }); pg.drawText('Quote', { x: M + 9 + F.widthOfTextAtSize('We', 14), y: y - 17, size: 14, font: B, color: white });
    const tag = clean('Internal. Prepared ' + dmy(new Date())); pg.drawText(tag, { x: W - M - F.widthOfTextAtSize(tag, 9.5), y: y - 16, size: 9.5, font: F, color: grey }); y -= 40;
    para(t.trade + ' quotes compared', { f: B, z: 23, gap: 2 });
    para([P.project, P.suburb, P.builder || P.client, t.id].filter(Boolean).join(', '), { c: grey, gap: 12 });
    // recommendation
    const why = wrap(s.why, F, 10.5, W - 2 * M - 32), hh = 70 + why.length * 14.7; need(hh);
    pg.drawRectangle({ x: M, y: y - hh, width: W - 2 * M, height: hh, color: soft }); let yy = y - 22;
    pg.drawText(clean('Recommended. ' + state), { x: M + 16, y: yy, size: 9.5, font: F, color: grey }); yy -= 22; pg.drawText(clean(`${pick.sub}, ${$$(pick.amt)} ex GST`), { x: M + 16, y: yy, size: 16, font: B, color: ink }); yy -= 4;
    why.forEach(l => { yy -= 14.7; pg.drawText(l, { x: M + 16, y: yy, size: 10.5, font: F, color: ink }); }); y -= hh + 4;

    // comparison, four quotes across at most
    const order = [pick].concat(r.filter(q => q !== pick)), base = r[0].adj;
    const rows = [['Quoted, ex GST', q => $$(q.amt)], ['To add what\'s missing', q => q.gap ? $$(q.gap) : q.full === 'N' ? 'Not priced yet' : '-'], ['Like for like', q => $$(q.adj), 1], ['Against the lowest', q => q.adj === base ? 'Lowest' : '+' + $$(q.adj - base)], ['Full scope?', q => q.full === 'Y' ? 'Yes' : q.full === 'N' ? 'No' : 'Not checked'],
      ['Included', q => h.lines(q.incl).length ? h.lines(q.incl) : 'Not listed'], ['Left out', q => h.lines(q.excl).length ? h.lines(q.excl) : q.full === 'Y' ? 'Nothing listed' : 'Not listed'], ['Timing', q => q.programme || 'Not given'], ['Price holds', q => q.valid ? q.valid + ' days' : 'Not given'], ['Insurance', q => q.insurance || 'Not confirmed']];
    head('Side by side');
    for (let i = 0; i < order.length; i += 4) {
      const set = order.slice(i, i + 4), c0 = 112, cw = (W - 2 * M - c0) / set.length;
      const row = (label, cells, bold, first) => {
        const c = cells.map(v => [].concat(v).reduce((a, x) => a.concat(wrap(Array.isArray(v) ? '\u2022 ' + x : x, bold ? B : F, 9.5, cw - 12)), [])), ht = Math.max(1, ...c.map(x => x.length)) * 12.5 + 10;
        need(ht); if (first) pg.drawRectangle({ x: M, y: y - ht, width: W - 2 * M, height: ht, color: ink });
        pg.drawText(label, { x: M + (first ? 8 : 0), y: y - 15, size: 9.5, font: F, color: first ? white : grey });
        c.forEach((ls, k) => ls.forEach((l, n) => pg.drawText(l, { x: M + c0 + k * cw, y: y - 15 - n * 12.5, size: 9.5, font: bold ? B : F, color: first ? white : ink })));
        y -= ht; pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: .6, color: line });
      };
      row('', set.map(q => q.sub), true, true); rows.forEach(x => row(x[0], set.map(x[1]), x[2])); y -= 10;
    }
    head('What to check before you approve'); list(watch(t, h));
    const terms = String(s.terms || '').split('\n').filter(Boolean); if (terms.length) { head('Terms to agree before they award'); list(terms); }

    // originals behind it
    const own = doc.getPageCount(), att = [], missed = [], jobs = [];
    order.forEach(q => { if (!(q.files || []).length) missed.push(`${q.sub}: no file attached to this quote`); (q.files || []).forEach(n => { if (/\.pdf$/i.test(n)) jobs.push({ q, n, p: getFile(q.sub, n) }); else missed.push(`${q.sub}: ${n} isn't a PDF, so open it from the portal`); }); });
    const got = await Promise.all(jobs.map(j => j.p.then(f => ({ f }), e => ({ e }))));
    for (let i = 0; i < jobs.length; i++) {
      const { q, n } = jobs[i];
      try { if (got[i].e) throw got[i].e; const src = await L.PDFDocument.load(got[i].f.bytes), from = doc.getPageCount(); (await doc.copyPages(src, src.getPageIndices())).forEach(p => doc.addPage(p)); att.push({ t: `${q.sub}: ${n}`, from, n: doc.getPageCount() - from }); }
      catch (e) { missed.push(`${q.sub}: ${n} couldn't be added${/encrypt/i.test(e.message) ? ' because it is locked' : ''}, so open it from the portal`); }
    }
    // the index is written last, once page numbers are known; it gets its own page if the last one is full
    const n = att.length + missed.length, last = doc.getPage(own - 1); pg = last; let shift = 0;
    if (y - (60 + n * 32) < M + 16) { pg = doc.insertPage(own, [W, H]); y = H - M; shift = 1; }
    head('Quotes attached'); list(att.map(a => `${a.t}, ${a.n === 1 ? 'page ' + (a.from + 1 + shift) : `pages ${a.from + 1 + shift} to ${a.from + a.n + shift}`}`).concat(missed));
    for (let i = 0; i < own + shift; i++) { const f = `WeQuote. ${clean(t.id)}. Page ${i + 1} of ${doc.getPageCount()}`; doc.getPage(i).drawText(f, { x: M, y: 24, size: 8.5, font: F, color: grey }); }
    doc.setTitle(clean(`${t.trade} quotes compared, ${P.project}`)); doc.setAuthor('WeQuote');
    return { bytes: await doc.save(), name: `${t.id}-comparison.pdf`, missed };
  }
  window.WQReport = { build, watch };
})();
