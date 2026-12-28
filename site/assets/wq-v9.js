/* WeQuote V9 home page motion. Plain JS beside the Preact runtime: it adds the film, toggles classes and writes
   transforms on elements the page logic never changes. Scenes: opening + film, call log, three quotes -> one sheet,
   programme, header tone. With reduced motion the finished states are shown and nothing moves. */
(function () {
  'use strict';
  var D = document, R = D.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var app = D.getElementById('app') || D.body, home = null, el = {}, G = null, queued = false, lastY = 0;
  var SAVE = !!(navigator.connection && navigator.connection.saveData);
  R.classList.add('m9');
  function all(s, r) { return Array.prototype.slice.call((r || home).querySelectorAll(s)); }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ss(p, a, b) { var t = cl((p - a) / (b - a)); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-AU'); }

  function film() {
    var slot = el.film; if (!slot || RM || SAVE || slot.firstChild) return;
    var w = innerWidth, h = innerHeight, n = h > w * 1.1 ? 'hero-portrait' : w * Math.min(devicePixelRatio || 1, 2) < 1300 ? 'hero-720' : 'hero-1080';
    var v = D.createElement('video');
    v.muted = v.defaultMuted = v.loop = v.playsInline = true;
    ['muted', 'loop', 'playsinline', 'disablepictureinpicture'].forEach(function (a) { v.setAttribute(a, ''); });
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.preload = 'auto';
    v.poster = 'assets/media/' + n + '.jpg'; v.src = 'assets/media/' + n + '.mp4';
    slot.appendChild(v); el.video = v; play(true);
  }
  function play(on) { var v = el.video; if (!v) return; if (on && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else if (!on && !v.paused) v.pause(); }

  /* ---------- three quotes -> one sheet ---------- */
  function measure() {
    var st = el.stage; if (!st) return;
    var W = st.clientWidth, H = st.clientHeight, narrow = innerWidth <= 1000, small = W < 560, Lw = small ? 0 : W * 0.235;
    var hd = small ? 40 : 58, tot = small ? 62 : 92, row = (H - hd - tot) / 5, cw = (W - Lw) / 3;
    G = { W: W, H: H, cw: cw, hd: hd, row: row, tot: tot, Lw: Lw, small: small, dy: small ? 9 : 0, w0: small ? 188 : cw };
    st.classList.toggle('cmp', small);
    var s = small ? 1.06 : narrow ? 1.5 : Math.min(1.62, 380 / cw * 1.05);
    G.s = s;
    G.from = small ? [[0, H * 0.03, -5], [W - G.w0 * s, H * 0.0, 4], [W * 0.24, H * 0.42, -2]]
                   : [[W * 0.0, H * 0.16, -6], [W * 0.31, -H * 0.02, 2.5], [W * 0.63, H * 0.2, 7]];
    G.h0 = 246;
    var mid = function (i) { return hd + row * (i + 0.5); };
    el.labs.forEach(function (l) {
      var r = l.getAttribute('data-r');
      l.style.top = (r === null ? (l.classList.contains('lvLabH') ? hd / 2 : small ? H - tot + 7 : H - tot / 2) : small ? hd + row * r + 6 : mid(+r)) + 'px';
    });
    el.lines.forEach(function (l, i) { l.style.top = (i < 5 ? hd + row * i : H - tot) + 'px'; });
  }
  function scene(p, enter) {
    if (!G) return;
    var a = ss(p, 0.12, 0.42), t = ss(p, 0.62, 0.78), txt = p < 0.12 ? 0 : p < 0.46 ? 1 : p < 0.82 ? 2 : 3;
    var sheet = ss(p, 0.32, 0.42), nat = 1 - ss(p, 0.18, 0.3), fin = ss(p, 0.29, 0.36);
    el.texts.forEach(function (x, i) { x.classList.toggle('on', i === txt); });
    el.labBox.style.opacity = sheet;
    el.lines.forEach(function (l, i) { l.style.transform = 'scaleX(' + ss(p, 0.32 + i * 0.012, 0.44 + i * 0.012) + ')'; });
    el.docs.forEach(function (d, i) {
      var f = G.from[i], e = 1 - Math.pow(1 - cl(enter * 1.5 - i * 0.18), 3);
      var x = mix(f[0], G.Lw + G.cw * i, a), y = mix(f[1], 0, a) + (1 - e) * innerHeight * 0.7, s = mix(G.s, 1, a);
      d.el.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(' + (f[2] * (1 - a) + (1 - e) * (i - 1) * 14).toFixed(3) + 'deg) scale(' + s.toFixed(4) + ')';
      d.el.style.height = mix(G.h0, G.H, a) + 'px'; d.el.style.width = mix(G.w0, G.cw, a) + 'px';
      d.base.style.opacity = G.small && !(i === 2 && p > 0.82) ? 1 - ss(p, 0.42, 0.45) : 1; // phones: the row labels sit under the columns
      d.skin.style.opacity = d.head.style.opacity = d.foot.style.opacity = nat;
      d.name.style.opacity = fin; d.name.style.top = (G.hd / 2) + 'px'; d.name.style.transform = 'translateY(-50%)';
      d.foot.style.top = '214px';
      var k = 0;
      d.rows.forEach(function (r) {
        var y0 = 68 + 26 * (r.tot ? 4.75 : k++), y1 = r.tot ? G.H - G.tot / 2 : G.hd + G.row * (r.i + 0.5);
        r.el.style.transform = 'translateY(' + mix(y0, y1 + G.dy, a).toFixed(2) + 'px)';
        r.desc.style.opacity = nat; r.n.style.opacity = 1 - ss(p, 0.24, 0.29); r.f.style.opacity = fin;
        r.f.style.transform = 'translateY(-50%) scale(' + mix(0.6, 1, a).toFixed(3) + ')';
      });
      d.gaps.forEach(function (g) { g.el.style.transform = 'translateY(' + (G.hd + G.row * (g.i + 0.5) + G.dy) + 'px)'; g.el.style.opacity = ss(p, 0.4, 0.46); });
      d.el.classList.toggle('gap', p > 0.52 + i * 0.03);
      var v = money(mix(d.from, d.to, t)); if (d.tf.textContent !== v) d.tf.textContent = v;
      d.el.style.zIndex = p > 0.82 && i === 2 ? 3 : 1;
    });
    if (el.tagA) el.tagA.classList.toggle('on', p > 0.38 && p < 0.72);
    if (el.tagC) el.tagC.classList.toggle('on', p > 0.82);
    el.docs[2].el.classList.toggle('win', p > 0.82);
  }

  /* ---------- per frame ---------- */
  function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  function frame() {
    queued = false;
    var y = pageYOffset || 0, vh = innerHeight, on = !!(home && home.isConnected);
    var dark = on && el.hero.getBoundingClientRect().bottom > 60;
    if (on && el.close) { var c = el.close.getBoundingClientRect(); if (c.top < 36 && c.bottom > 36) dark = true; }
    R.classList.toggle('h9-dark', dark);
    if (Math.abs(y - lastY) > 6) { R.classList.toggle('h9-up', on && y > lastY && y > vh * 0.6); lastY = y; }
    var over = function (x) { if (!on || !x) return false; var b = x.getBoundingClientRect(); return b.top < vh - 90 && b.bottom > vh - 90; };
    R.classList.toggle('h9-nochat', over(el.hero) || over(el.sec) || over(el.price) || over(el.close));
    if (!on) return;
    if (!RM) el.hero.style.setProperty('--hp', cl(y / vh).toFixed(3));
    play(y < vh);
    // call log
    if (el.logs.length) {
      var lr = el.log.getBoundingClientRect();
      if (lr.top < vh && lr.bottom > 0) {
        var n = 0, line = vh * 0.68;
        el.logs.forEach(function (r) { var o = RM || r.getBoundingClientRect().top < line; if (o) n++; r.classList.toggle('on', o); });
        var done = n > 20 && !RM, s = done ? '1' : String(RM ? 20 : Math.min(n, 20));
        if (el.num.textContent !== s) el.num.textContent = s;
        el.num.parentNode.classList.toggle('one', done); el.log.classList.toggle('done', done);
      }
    }
    // quotes
    if (el.sec) {
      if (RM) scene(1, 1);
      else { var q = el.sec.getBoundingClientRect(); if (q.top < vh && q.bottom > 0) scene(cl(-q.top / (q.height - vh)) * 1.06, cl((vh - q.top) / vh)); }
    }
    if (!RM) el.pars.forEach(function (x) { var b = x.parentNode.getBoundingClientRect(); if (b.top < vh && b.bottom > 0) x.style.setProperty('--py', ((b.top + b.height / 2 - vh / 2) / vh).toFixed(3)); });
  }

  var io = 'IntersectionObserver' in window && !RM ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 }) : null;

  function start() { if (el.hero) el.hero.classList.add('go'); }
  function bind() {
    var h = app.querySelector('.n9');
    if (!h) { if (home) { home = null; el = {}; G = null; queue(); } return; }
    if (h !== home) {
      home = h;
      el = { hero: h.querySelector('.h9'), film: h.querySelector('[data-film9]'), log: h.querySelector('.lg9'), num: h.querySelector('[data-lg-n]'), logs: all('.lgR'),
        sec: h.querySelector('.lv9'), stage: h.querySelector('.lvStage'), texts: all('.lvT'), labBox: h.querySelector('.lvLabs'), labs: all('.lvLab'), lines: all('.lvLines i'),
        tagA: h.querySelector('.lvTagA'), tagC: h.querySelector('.lvTagC'), close: h.querySelector('.cl9'), price: h.querySelector('.bl9G'), pars: all('[data-par9]') };
      el.docs = all('.lvD').map(function (d) {
        var q = function (s) { return d.querySelector(s); }, tf = q('.lvTot .lvF');
        return { el: d, base: q('.lvBase'), skin: q('.lvSkin'), head: q('.lvHead'), foot: q('.lvFoot'), name: q('.lvName'), tf: tf, from: +tf.getAttribute('data-from'), to: +tf.getAttribute('data-to'),
          rows: all('.lvR,.lvTot', d).map(function (r) { return { el: r, tot: r.classList.contains('lvTot'), i: +r.getAttribute('data-r'), desc: r.querySelector('.lvDesc'), n: r.querySelector('.lvN'), f: r.querySelector('.lvF') }; }),
          gaps: all('.lvG', d).map(function (g) { return { el: g, i: +g.getAttribute('data-r') }; }) };
      });
      all('.r9,.pm').forEach(function (n) { if (io) io.observe(n); else n.classList.add('in'); });
      measure(); film();
      if (!RM) scene(0, 0);
      if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { measure(); queue(); });
    }
    var intro = D.querySelector('.in9');
    if (!intro || RM) requestAnimationFrame(function () { requestAnimationFrame(start); });
    else if (!intro.__b) { intro.__b = 1; intro.addEventListener('animationstart', function (e) { if (e.animationName === 'in9Up') setTimeout(start, 380); }); }
    queue();
  }
  var mq = 0;
  new MutationObserver(function () { if (!mq) mq = requestAnimationFrame(function () { mq = 0; bind(); }); }).observe(app, { childList: true, subtree: true });
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () { measure(); queue(); });
  bind();
})();
