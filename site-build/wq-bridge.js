/* WeQuote V8 demo bridge: links the client dashboard on the website with the team side of the WeQuote Portal.
 *
 * DEMO ONLY. Both pages run on the same site (wequote.com.au and wequote.com.au/portal/), so in the demo they
 * share a small event log in the browser (localStorage, or the parent page when shown side by side).
 * LIVE: both pages call the same Apps Script backend instead (Code.gs + Portal.gs on the Operations Sheet):
 *   client events  -> P_Chat (Thread Client) + P_Actions + P_Updates
 *   team replies   -> P_Chat (Thread Client), read by the website dashboard.
 * Nothing here leaves the browser.
 */
(function () {
  var KEY = 'wq.bridge.v1';
  // website demo project -> portal demo project (both fictional)
  var MAP = { 'WQ-2026-0042': 'WQ-DEMO-0001', 'WQ-2026-0047': 'WQ-DEMO-0001', 'WQ-2026-0031': 'WQ-DEMO-0002' };
  var REV = { 'WQ-DEMO-0001': 'WQ-2026-0042', 'WQ-DEMO-0002': 'WQ-2026-0031' };

  function rootWin() {
    var w = window;
    try { while (w.parent && w.parent !== w && w.parent.document) w = w.parent; } catch (e) {}
    return w;
  }
  var ROOT = rootWin();
  var mem = ROOT.__wqBridgeMem || (ROOT.__wqBridgeMem = { events: [] });
  var hasLS = (function () { try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); return true; } catch (e) { return false; } })();

  function read() {
    var ev = mem.events.slice();
    if (hasLS) {
      try {
        var s = JSON.parse(localStorage.getItem(KEY) || '{"events":[]}');
        var seen = {}; ev.forEach(function (e) { seen[e.id] = 1; });
        (s.events || []).forEach(function (e) { if (!seen[e.id]) ev.push(e); });
      } catch (e) {}
    }
    ev.sort(function (a, b) { return a.n - b.n; });
    return ev;
  }
  function write(ev) {
    mem.events = ev.slice(-300);
    if (hasLS) { try { localStorage.setItem(KEY, JSON.stringify({ events: mem.events })); } catch (e) {} }
  }
  function push(e) {
    var ev = read();
    var n = ev.length ? ev[ev.length - 1].n + 1 : 1;
    var full = Object.assign({ id: 'BR-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6), n: n, at: new Date().toISOString() }, e);
    if (full.web && !full.portal) full.portal = MAP[full.web] || '';
    if (full.portal && !full.web) full.web = REV[full.portal] || '';
    ev.push(full); write(ev);
    return full;
  }
  // calls fn(newEvents) whenever events appear that this page has not seen yet
  function watch(fn, seenIds) {
    var seen = seenIds || {};
    function tick() {
      var fresh = read().filter(function (e) { return !seen[e.id]; });
      if (!fresh.length) return;
      fresh.forEach(function (e) { seen[e.id] = 1; });
      try { fn(fresh); } catch (err) { if (window.console) console.warn('wq-bridge', err); }
    }
    try { window.addEventListener('storage', function (e) { if (e.key === KEY) tick(); }); } catch (e) {}
    setInterval(tick, 1200);
    return { seen: seen, tick: tick };
  }
  function reset() { mem.events = []; if (hasLS) { try { localStorage.removeItem(KEY); } catch (e) {} } }

  window.WQBridge = { push: push, read: read, watch: watch, reset: reset, MAP: MAP, REV: REV, enabled: true };
})();
