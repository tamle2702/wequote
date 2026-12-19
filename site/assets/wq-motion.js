/* WeQuote home page motion (V8.2): opening title card that hits into the hero film, hero film with chapter rail
   and film mode, scroll reveals, sticky "How it works" stage, living loops, parallax, the section dock and the
   glass header's tone (dark over the film and dark sections, light over paper).
   Plain JS beside the Preact runtime: it only adds <video> elements to empty .ehVid placeholders,
   toggles classes and sets CSS variables. It never changes the page's state. Media: assets/media/. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var SAVE = !!(navigator.connection && navigator.connection.saveData);
  var BASE = 'assets/media/';
  var HAS_IO = 'IntersectionObserver' in window;
  root.classList.add('wqm');
  if (RM) root.classList.add('wqm-rm');

  var hero = null, dock = null, after = null, pars = [], darks = [], frameQueued = false, didHit = false;
  var revealIO, loopIO, stepIO, dockIO;

  function qa(el, s) { return Array.prototype.slice.call(el.querySelectorAll(s)); }
  function tryPlay(v) { if (!v) return; try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  function makeVideo(name, poster, preload) {
    var v = doc.createElement('video');
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
    v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.loop = true; v.setAttribute('loop', '');
    v.setAttribute('preload', preload || 'metadata');
    v.setAttribute('disablepictureinpicture', ''); v.setAttribute('disableremoteplayback', '');
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    v.poster = BASE + (poster || name) + '.jpg';
    v.src = BASE + name + '.mp4';
    v.addEventListener('playing', function () { v.classList.add('isOn'); });
    return v;
  }

  /* ---------- hero film ---------- */
  function heroName() {
    var w = window.innerWidth, h = window.innerHeight;
    if (h > w * 1.1) return 'hero-portrait';
    return (w <= 1100 || SAVE) ? 'hero-720' : 'hero-1080';
  }
  function bindHero(el) {
    el.__wq = 1;
    if (hero && hero.raf) cancelAnimationFrame(hero.raf);
    var slot = el.querySelector('.ehVid[data-vid="hero"]');
    if (!slot) return;
    var name = heroName();
    var v = makeVideo(name, name === 'hero-portrait' ? 'hero-portrait' : 'hero-poster', 'auto');
    slot.appendChild(v);
    var segs = qa(el, '.ehSeg');
    hero = {
      el: el, v: v, name: name, segs: segs, caps: qa(el, '.ehCapI'),
      fills: segs.map(function (s) { return s.querySelector('.ehSegB i'); }),
      starts: segs.map(function (s) { return parseFloat(s.getAttribute('data-t')) || 0; }),
      cur: 0, last: 0, started: false, userPaused: false, autoPaused: false, film: false, fs: false, raf: 0
    };
    var h = hero;
    v.addEventListener('play', function () { el.classList.remove('isPaused'); runTicker(h); });
    v.addEventListener('pause', function () { el.classList.add('isPaused'); });
    v.addEventListener('seeked', function () { tick(h); });
    v.addEventListener('timeupdate', function () { if (!h.raf) tick(h); });
    v.addEventListener('loadedmetadata', function () { setTimeout(function () { makeSeekable(h); }, 4000); });
    if (RM || !doc.querySelector('.intro')) startHero();
    else setTimeout(function () { if (hero === h) startHero(); }, 7000);
  }
  function makeSeekable(h) {
    // a host without byte-range requests leaves the film unseekable, so the chapters can't jump: load it whole, once
    var v = h.v, s = v.seekable;
    if (hero !== h || h.blob || !window.fetch || !window.URL || !v.duration) return;
    if (s && s.length && s.end(s.length - 1) >= v.duration - 1) return;
    h.blob = 1;
    fetch(v.currentSrc || v.src).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
      if (!b || hero !== h) return;
      var t = v.currentTime, playing = !v.paused, orig = v.currentSrc || v.src;
      var back = function () { v.removeEventListener('error', back); if (v.src !== orig) { v.src = orig; if (playing) tryPlay(v); } };
      v.addEventListener('error', back);  // a page policy that refuses blob: media keeps the original file
      v.addEventListener('loadedmetadata', function once() { v.removeEventListener('loadedmetadata', once); v.removeEventListener('error', back); try { v.currentTime = t; } catch (e) {} if (playing) tryPlay(v); });
      v.src = URL.createObjectURL(b);
    }).catch(function () {});
  }
  function startHero() {
    var h = hero;
    if (!h || h.started) return;
    h.started = true;
    root.classList.remove('wq-intro');
    if (!didHit && !RM) { didHit = true; h.el.classList.add('hit'); }  // the opening's hit, once per visit
    h.el.classList.add('go');
    if (RM) { h.el.classList.add('isPaused'); return; }
    try { h.v.currentTime = 0; } catch (e) {}
    tryPlay(h.v);
  }
  function runTicker(h) {
    if (h.raf) cancelAnimationFrame(h.raf);
    var f = function () {
      if (hero !== h || h.v.paused) { h.raf = 0; return; }
      tick(h);
      h.raf = requestAnimationFrame(f);
    };
    h.raf = requestAnimationFrame(f);
  }
  function tick(h) {
    var t = h.v.currentTime || 0, d = h.v.duration || 28.5, i = 0, k;
    for (k = 0; k < h.starts.length; k++) if (t >= h.starts[k] - 0.02) i = k;
    if (h.film && t + 1 < h.last && h.last > d - 2) { h.last = t; exitFilm(); return; }  // one full play-through in film mode
    h.last = t;
    if (i !== h.cur) setChapter(h, i);
    for (k = 0; k < h.fills.length; k++) {
      var a = h.starts[k], b = k + 1 < h.starts.length ? h.starts[k + 1] : d;
      var p = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a);
      if (h.fills[k]) h.fills[k].style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
  }
  function setChapter(h, i) {
    h.cur = i;
    h.caps.forEach(function (c, k) { c.classList.toggle('on', k === i); });
    h.segs.forEach(function (s, k) { s.classList.toggle('on', k === i); s.classList.toggle('done', k < i); });
  }
  function seek(i) {
    var h = hero;
    if (!h) return;
    try { h.v.currentTime = h.starts[i] + 0.04; } catch (e) {}
    h.userPaused = false; h.autoPaused = false;
    setChapter(h, i);
    tryPlay(h.v);
  }
  function enterFilm() {
    var h = hero;
    if (!h) return;
    h.film = true; h.userPaused = false; h.autoPaused = false; h.last = 0;
    try { window.scrollTo(0, 0); } catch (e) {}
    h.el.classList.add('isFilm'); root.classList.add('wq-film');
    try { h.v.currentTime = 0; } catch (e) {}
    setChapter(h, 0);
    tryPlay(h.v);
    if (h.el.requestFullscreen && doc.fullscreenEnabled) {
      h.fs = true;
      try { var p = h.el.requestFullscreen(); if (p && p.catch) p.catch(function () { h.fs = false; }); } catch (e) { h.fs = false; }
    }
    var x = h.el.querySelector('[data-film="close"]');
    if (x) setTimeout(function () { try { x.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function exitFilm() {
    var h = hero;
    if (!h || !h.film) return;
    h.film = false;
    h.el.classList.remove('isFilm'); root.classList.remove('wq-film');
    if (doc.fullscreenElement && doc.exitFullscreen) { try { var p = doc.exitFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    h.fs = false; h.userPaused = false;
    if (!RM) tryPlay(h.v);
    var b = h.el.querySelector('[data-film="open"]');
    if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
  }
  function togglePause() {
    var h = hero;
    if (!h) return;
    if (h.v.paused) { h.userPaused = false; tryPlay(h.v); } else { h.userPaused = true; h.v.pause(); }
  }

  /* ---------- living loops (band, close, step stage) ---------- */
  function ensureLoop(el) {
    var v = el.querySelector('video');
    if (!v && !RM) { v = makeVideo(el.getAttribute('data-vid')); el.appendChild(v); }
    return v;
  }
  function wantsPlay(el) { return el.__vis && (!el.classList.contains('ehLayer') || el.classList.contains('on')); }
  function syncLoop(el) {
    var v = el.__vis ? ensureLoop(el) : el.querySelector('video');
    if (!v) return;
    if (wantsPlay(el)) tryPlay(v); else if (!v.paused) v.pause();
  }

  /* ---------- How it works: the step crossing the reading line drives the stage ---------- */
  function setStep(step) {
    var sec = step.closest('.ehScrolly');
    if (!sec) return;
    var steps = qa(sec, '.ehStep'), i = steps.indexOf(step);
    if (i < 0) return;
    steps.forEach(function (s, k) { s.classList.toggle('on', k === i); });
    qa(sec, '.ehLayer').forEach(function (l, k) { l.classList.toggle('on', k === i); syncLoop(l); });
    qa(sec, '.ehSN').forEach(function (n, k) { n.classList.toggle('on', k === i); });
  }

  /* ---------- per-frame: hero curtain, pause when covered, parallax, dock ---------- */
  function queueFrame() { if (!frameQueued) { frameQueued = true; requestAnimationFrame(frame); } }
  function frame() {
    frameQueued = false;
    var vh = window.innerHeight || 800, y = window.pageYOffset || doc.documentElement.scrollTop || 0;
    var h = hero, onHero = !!(h && h.el.isConnected);
    root.classList.toggle('wq-top', onHero && y < vh * 0.75 && !h.film);
    // header tone: dark glass while the film or a dark section is under it, light glass over paper
    var dark = false, probe = 40;
    if (onHero) {
      if (!after || !after.isConnected || after.getBoundingClientRect().top > probe) dark = true;
      else for (var d = 0; d < darks.length; d++) {
        var dr = darks[d].getBoundingClientRect();
        if (dr.top <= probe && dr.bottom >= probe) { dark = true; break; }
      }
    }
    root.classList.toggle('wq-hdr-dark', dark);
    if (onHero) {
      if (!RM) h.el.style.setProperty('--hp', Math.max(0, Math.min(1, y / vh)).toFixed(3));
      var covered = y > vh * 1.02;
      if (covered && !h.film && !h.v.paused) { h.autoPaused = true; h.v.pause(); }
      else if (!covered && h.autoPaused && h.started && !h.userPaused && !RM) { h.autoPaused = false; tryPlay(h.v); }
    }
    if (!RM) for (var i = 0; i < pars.length; i++) {
      var el = pars[i];
      if (!el.isConnected) continue;
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      el.style.setProperty('--py', ((r.top + r.height / 2 - vh / 2) / vh).toFixed(3));
    }
    if (dock && dock.isConnected) {
      var lab = dock.querySelector('.ehDockL'), label = lab ? lab.getAttribute('data-label') : '';
      dock.classList.toggle('show', !!label && y > vh * 0.9 && !(h && h.film));
    }
  }

  /* ---------- bind whatever the runtime has rendered ---------- */
  function scan() {
    var app = doc.getElementById('app') || doc.body;
    var el = app.querySelector('.ehHero');
    if (el && !el.__wq) bindHero(el);
    var intro = doc.querySelector('.intro');
    if (intro && !intro.__wq) {
      intro.__wq = 1;  // the title card's "wqHit" animation is the cue: the film starts as the veil drops
      intro.addEventListener('animationstart', function (e) { if (e.target === intro && e.animationName === 'wqHit') startHero(); });
    }
    root.classList.toggle('wq-intro', !RM && !!intro && !!hero && !hero.started);
    if (hero && !hero.started && hero.el.isConnected && !intro) startHero();
    after = app.querySelector('.ehAfter');
    darks = qa(app, '[data-hdr="dark"]');
    var d = app.querySelector('.ehDockBar');
    if (d) dock = d;
    pars = qa(app, '[data-par]');
    qa(app, '.rv, .rvm').forEach(function (n) {
      if (n.__wq) return;
      n.__wq = 1;
      if (HAS_IO && !RM) revealIO.observe(n); else n.classList.add('in');
    });
    qa(app, '.ehVid[data-vid]').forEach(function (n) {
      if (n.__wq || n.getAttribute('data-vid') === 'hero') return;
      n.__wq = 1;
      if (HAS_IO) loopIO.observe(n);
    });
    qa(app, '.ehStep').forEach(function (n) { if (!n.__wq) { n.__wq = 1; if (HAS_IO) stepIO.observe(n); } });
    qa(app, '[data-dock]').forEach(function (n) { if (!n.__wq) { n.__wq = 1; if (HAS_IO) dockIO.observe(n); } });
    queueFrame();
  }

  if (HAS_IO) {
    revealIO = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    loopIO = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { e.target.__vis = e.isIntersecting; syncLoop(e.target); });
    }, { rootMargin: '160px 0px 160px 0px' });
    stepIO = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) { if (e.isIntersecting) setStep(e.target); });
    }, { rootMargin: '-57% 0px -41% 0px' });
    dockIO = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) {
        if (!e.isIntersecting || !dock) return;
        var lab = dock.querySelector('.ehDockL');
        if (lab) lab.setAttribute('data-label', e.target.getAttribute('data-dock') || '');
      });
      queueFrame();
    }, { rootMargin: '-48% 0px -51% 0px' });
  }

  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var f = t.closest('[data-film]');
    if (f && hero && hero.el.contains(f)) {
      var a = f.getAttribute('data-film');
      if (a === 'open') enterFilm(); else if (a === 'close') exitFilm(); else if (a === 'pause') togglePause();
      return;
    }
    var s = t.closest('.ehSeg');
    if (s && hero && hero.el.contains(s)) seek(parseInt(s.getAttribute('data-seg'), 10) || 0);
  });
  doc.addEventListener('keydown', function (e) {
    if (!hero || !hero.film) return;
    if (e.key === 'Escape') exitFilm();
    else if (e.key === ' ' || e.key === 'k') { e.preventDefault(); togglePause(); }
    else if (e.key === 'ArrowRight') seek(Math.min(hero.cur + 1, hero.starts.length - 1));
    else if (e.key === 'ArrowLeft') seek(Math.max(hero.cur - 1, 0));
  });
  doc.addEventListener('fullscreenchange', function () { if (!doc.fullscreenElement && hero && hero.film && hero.fs) exitFilm(); });
  window.addEventListener('scroll', queueFrame, { passive: true });
  var rz = 0;
  window.addEventListener('resize', function () {
    queueFrame();
    clearTimeout(rz);
    rz = setTimeout(function () {  // phone turned: switch between the landscape and the 9:16 cut
      var h = hero;
      if (!h || !h.el.isConnected) return;
      var n = heroName();
      if (n === h.name || (n !== 'hero-portrait' && h.name !== 'hero-portrait')) return;
      var t = h.v.currentTime, playing = !h.v.paused;
      h.name = n; h.blob = 0; h.v.poster = BASE + (n === 'hero-portrait' ? 'hero-portrait' : 'hero-poster') + '.jpg'; h.v.src = BASE + n + '.mp4';
      h.v.addEventListener('loadedmetadata', function once() { h.v.removeEventListener('loadedmetadata', once); try { h.v.currentTime = t; } catch (e) {} if (playing) tryPlay(h.v); });
    }, 350);
  });

  var mq = 0;
  new MutationObserver(function () { if (!mq) mq = requestAnimationFrame(function () { mq = 0; scan(); }); })
    .observe(doc.getElementById('app') || doc.body, { childList: true, subtree: true });
  scan();
})();
