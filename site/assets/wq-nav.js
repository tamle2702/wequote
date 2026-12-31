/* Side panel (website-demo/v9/source/side_panel.py): marks the section you're in, jumps to the one you pick, and runs the
   phone drawer's focus, Escape key and scroll lock. A button with data-sn="<css selector>" jumps to that element. */
(function () {
  'use strict';
  var D = document, R = D.documentElement, wide = matchMedia('(min-width: 1280px)'), RM = matchMedia('(prefers-reduced-motion: reduce)');
  var queued = false, wasOpen = false, opener = null;
  function $(s) { return D.querySelector(s); }
  function top(el) { return el.getBoundingClientRect().top; }

  /* ---------- where am I ---------- */
  function update() {
    queued = false;
    var sn = $('.sn'), hero = $('.h9'), vh = innerHeight, past = !!hero && hero.getBoundingClientRect().bottom < vh * 0.4;
    R.classList.toggle('sn-in', past);
    var now = null;
    if (sn && hero) {
      sn.querySelectorAll('.snSub [data-sn]').forEach(function (b) { var t = $(b.getAttribute('data-sn')); if (t && top(t) <= vh * 0.4) now = b; });
      sn.querySelectorAll('.snSub [data-sn]').forEach(function (b) {
        if (b === now) { if (!b.hasAttribute('aria-current')) { b.setAttribute('aria-current', 'location'); if (!sn.classList.contains('snOpen')) reveal(b); } }
        else b.removeAttribute('aria-current');
      });
      var label = $('.snPill span'), txt = now ? now.textContent : 'Jump to a section';
      if (label && label.textContent !== txt) label.textContent = txt;
    }
    var bar = $('.slBar'), box = bar && bar.getBoundingClientRect(), close = $('.cl9'); // the price bar and the last screen have their own button there
    R.classList.toggle('sn-pill', past && !(box && box.height && box.top < vh && box.bottom > 0) && !(close && top(close) < vh * 0.6));
  }
  function reveal(b) { // keep the marked line in view when the panel itself scrolls (short screens)
    var n = b.closest('.snNav'), r = b.getBoundingClientRect(), q = n.getBoundingClientRect();
    if (r.top < q.top) n.scrollTop -= q.top - r.top + 12; else if (r.bottom > q.bottom) n.scrollTop += r.bottom - q.bottom + 12;
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }

  /* ---------- jump ---------- */
  function jump(sel, tries) {
    var t = $(sel);
    if (!t) { if (tries > 0) requestAnimationFrame(function () { jump(sel, tries - 1); }); return; } // the home page may still be loading
    var h = $('header.wqSn'), gap = sel === '.trBar' ? 24 : 0; // home sections bring their own space above
    var y = Math.max(0, top(t) + pageYOffset - gap - (h ? h.offsetHeight : 0));
    var far = Math.abs(y - pageYOffset) > innerHeight * 2.5; // don't make people watch the whole page fly past
    window.scrollTo({ top: y, behavior: far || RM.matches ? 'instant' : 'smooth' });
  }
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sn [data-sn]');
    if (!b) return;
    if (wasOpen) $('.snX').click();
    requestAnimationFrame(function () { requestAnimationFrame(function () { jump(b.getAttribute('data-sn'), 60); }); });
  });

  /* ---------- phone drawer ---------- */
  function drawer() {
    var sn = $('.sn'), open = !!sn && sn.classList.contains('snOpen') && !wide.matches;
    R.classList.toggle('sn-lock', open);
    if (open && !wasOpen) { opener = D.activeElement; setTimeout(function () { var x = $('.snX'); if (x) x.focus({ preventScroll: true }); }, 30); var c = sn.querySelector('.snSub [aria-current]'); if (c) reveal(c); }
    if (!open && wasOpen && opener && opener.isConnected) opener.focus({ preventScroll: true });
    wasOpen = open;
  }
  D.addEventListener('keydown', function (e) {
    if (!wasOpen) return;
    if (e.key === 'Escape') { $('.snX').click(); return; }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call($('.sn').querySelectorAll('button'), function (b) { return b.offsetWidth; }), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && D.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && D.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  new MutationObserver(function () { drawer(); queue(); }).observe($('#app') || D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () { drawer(); queue(); });
  drawer(); update();
})();
