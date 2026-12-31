/* WeQuote Portal: team + client project portal. Vanilla JS, no build step.
   Talks to the Apps Script backend (wequote-system/client-portal/backend: Code.gs + Portal.gs).
   With no API_URL in config.js, on an address not in LIVE_HOSTS, or with ?demo=team, it runs a demo on fictional sample data (demo-data.js). */
(function () {
  'use strict';
  const CFG = window.WQ_PORTAL_CONFIG || {};
  const PREVIEW = !!CFG.API_URL && !!CFG.LIVE_HOSTS && CFG.LIVE_HOSTS.indexOf(location.hostname) < 0;
  const DEMO = !CFG.API_URL || PREVIEW || /[?&]demo=(1|team)\b/.test(location.search);
  const KP = DEMO ? 'wqp.demo.' : 'wqp.'; // a demo session never touches the live one
  const K = { token: KP + 'token', role: KP + 'role', demoRole: 'wqp.demoRole' };
  const app = document.getElementById('app');
  document.documentElement.classList.toggle('isdemo', DEMO);
  const PH = ['Received', 'Out to subbies', 'Chasing', 'Comparing', 'Done'];

  const S = {
    me: null, projects: null, project: null, phases: null, aiReady: false,
    filter: '', bFilter: 'all', open: {}, tab: 'trades', actFilter: 'open',
    thread: 'Team', files: [], thinking: false, draftId: '', composer: ''
  };

  /* ---------------------------------------------------------------- helpers */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmt(iso) {
    if (!iso) return '';
    const dt = new Date(String(iso).length === 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(dt)) return esc(iso);
    return dt.getDate() + ' ' + MON[dt.getMonth()] + (dt.getFullYear() !== new Date().getFullYear() ? ' ' + dt.getFullYear() : '');
  }
  function fmtTime(iso) {
    const dt = new Date(iso);
    if (isNaN(dt)) return '';
    return fmt(iso) + ', ' + dt.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
  }
  function daysTo(iso) {
    if (!iso) return null;
    const t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.round((new Date(iso + 'T00:00:00') - t) / 86400000);
  }
  function dueFlag(iso) {
    const n = daysTo(iso);
    if (n == null) return '';
    if (n < 0) return '<span class="flag red">Overdue ' + fmt(iso) + '</span>';
    if (n <= 2) return '<span class="flag amber">Due ' + (n === 0 ? 'today' : fmt(iso)) + '</span>';
    return '<span class="flag">Due ' + fmt(iso) + '</span>';
  }
  function initials(s) { return String(s || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase(); }
  function toast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }
  const team = () => S.me && S.me.role === 'team';

  const ICON = {
    mark: '<svg viewBox="0 0 300 118" role="img" aria-label="WeQuote"><path d="M24 0H276A24 24 0 0 1 300 24V70A24 24 0 0 1 276 94H70L44 116L48 94H24A24 24 0 0 1 0 70V24A24 24 0 0 1 24 0Z" fill="#E8262C"/><text x="150" y="66" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="56" letter-spacing="-2" fill="#fff"><tspan font-weight="500">We</tspan>Quote</text></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
    team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16.5 14.6c2.4.2 4.2 1.9 5 4.9"/></svg>',
    build: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6M9 11h.01M15 11h.01"/></svg>',
    clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>'
  };

  /* ---------------------------------------------------------------- API */
  async function api(action, body) {
    body = Object.assign({ action }, body || {});
    if (action !== 'p.teamLogin' && action !== 'requestCode' && action !== 'verifyCode') body.token = store.get(K.token);
    if (DEMO) return demoApi(action, body);
    const res = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
    const out = await res.json();
    if (!out.ok && out.code === 'AUTH') { signMsg = 'Your sign-in has expired. Please sign in again.'; signOut(true); throw new Error(signMsg); }
    if (!out.ok) throw new Error(out.error || 'Something went wrong.');
    return out;
  }

  /* ---------------------------------------------------------------- demo backend (fictional data, in memory) */
  const D = window.WQ_PORTAL_DEMO ? JSON.parse(JSON.stringify(window.WQ_PORTAL_DEMO)) : null;
  let demoSeq = 900;
  /* V8: client events from the website dashboard (demo bridge, assets/wq-bridge.js). Live: the website writes to the same backend. */
  const BR = window.WQBridge || null, brDone = {};
  const KIND = {
    chat: () => null,
    urgent: (e, t) => ({ text: 'URGENT follow-up requested by client: call the outstanding ' + (t ? t.trade.toLowerCase() : '') + ' subbies and update the client', needsApproval: false, missing: e.text ? 'Client reason: ' + e.text : '', due: new Date().toISOString().slice(0, 10), msg: '⚑ Urgent follow-up requested' + (t ? ' on ' + t.trade : '') + ': ' + e.text }),
    scope_ok: (e, t) => ({ text: 'Scope approved by client: send RFQs for ' + (t ? t.trade.toLowerCase() : 'this trade'), needsApproval: false, missing: '', msg: '✓ Scope approved' + (t ? ' for ' + t.trade : '') + ' on the website' }),
    scope_change: (e, t) => ({ text: 'Update the ' + (t ? t.trade.toLowerCase() : '') + ' scope and send it back for approval', needsApproval: false, missing: 'Client asked: ' + e.text, msg: 'Scope change request' + (t ? ' (' + t.trade + ')' : '') + ': ' + e.text }),
    answer: (e, t) => ({ text: 'Check the client answer and send the clarification to all ' + (t ? t.trade.toLowerCase() : '') + ' subbies', needsApproval: true, missing: '', msg: 'Answered a subbie question' + (t ? ' (' + t.trade + ')' : '') + ':\n' + e.text }),
    docs: (e, t) => ({ text: 'Check new client documents for ' + (t ? t.trade.toLowerCase() : 'this project') + ' (addendum to subbies?)', needsApproval: false, missing: '', msg: e.text + (t ? ' (' + t.trade + ')' : '') })
  };
  function summaryOf(V, jobNo) {
    let hit = null;
    ((V.projects && V.projects.builders) || []).forEach(b => (b.people || []).forEach(pp => (pp.projects || []).forEach(x => { if (x.jobNo === jobNo) hit = x; })));
    return hit;
  }
  function bridgeIngest(V) {
    if (!BR || !V.project) return 0;
    let n = 0;
    BR.read().forEach(e => {
      if (brDone[e.id] || !e.portal || !V.project[e.portal]) return;
      brDone[e.id] = 1;
      const p = V.project[e.portal].project, sum = summaryOf(V, e.portal);
      if (e.from === 'team') { p.chat.push({ id: 'MSG-W' + (++demoSeq), at: e.at, jobNo: p.jobNo, packageId: '', thread: 'Client', from: 'WeQuote', name: e.name || 'WeQuote', text: e.text, status: '', files: e.files || [], proposals: [] }); return; }
      const t = p.trades.find(x => e.code && x.code === e.code) || p.trades.find(x => e.trade && x.trade.toLowerCase() === String(e.trade).toLowerCase()) || null;
      const k = (KIND[e.kind] || KIND.chat)(e, t);
      p.chat.push({ id: 'MSG-W' + (++demoSeq), at: e.at, jobNo: p.jobNo, packageId: t ? t.id : '', thread: 'Client', from: 'Client', name: (e.name || 'Client') + ' · via website', text: k ? k.msg : e.text, status: '', files: (e.files || []).map(f => ({ name: f.name, url: f.link || '' })), proposals: [], web: true });
      if (k) {
        const no = p.actions.reduce((m, a) => Math.max(m, a.no), 0) + 1;
        p.actions.push({ id: 'ACT-W' + (++demoSeq), jobNo: p.jobNo, packageId: t ? t.id : '', no, text: k.text, owner: 'WeQuote', needsApproval: k.needsApproval, approval: k.needsApproval ? 'Pending' : '', missing: k.missing, status: 'To do', progress: 0, due: k.due || '', showClient: false, fromWeb: true });
        p.openActions = (p.openActions || 0) + 1; if (k.needsApproval) p.approvals = (p.approvals || 0) + 1; if (k.missing) p.missing = (p.missing || 0) + 1;
        if (t) { t.openActions = (t.openActions || 0) + 1; if (k.needsApproval) t.approvals = (t.approvals || 0) + 1; }
        if (sum) { sum.openActions = (sum.openActions || 0) + 1; if (k.needsApproval) sum.approvals = (sum.approvals || 0) + 1; if (k.missing) sum.missing = (sum.missing || 0) + 1; }
      }
      if (sum) sum.webNew = (sum.webNew || 0) + 1;
      p.webNew = (p.webNew || 0) + 1;
      n++;
    });
    return n;
  }
  function demoApi(action, b) {
    const role = store.get(K.demoRole) || 'team';
    const V = D[role];
    if (role === 'team') bridgeIngest(V);
    return new Promise((resolve, reject) => setTimeout(() => {
      try { resolve(Object.assign({ ok: true }, demoRun(action, b, V, role))); } catch (e) { reject(e); }
    }, action === 'p.ask' ? 1400 : 180));
  }
  function demoRun(action, b, V, role) {
    const P = () => { const p = V.project[b.jobNo]; if (!p) throw new Error('Project not found.'); return p.project; };
    const now = () => new Date().toISOString();
    switch (action) {
      case 'requestCode': return { message: 'Demo: use code 123456.' };
      case 'verifyCode':
        if (String(b.code) !== '123456') throw new Error('Demo code is 123456.');
        store.set(K.demoRole, 'client'); return { token: 'demo-client-' + 'x'.repeat(40), role: 'client' };
      case 'p.teamLogin': store.set(K.demoRole, 'team'); return { token: 'demo-team-' + 'x'.repeat(40), role: 'team' };
      case 'p.me': return { me: V.me };
      case 'p.projects': return V.projects;
      case 'p.project': {
        const out = JSON.parse(JSON.stringify(V.project[b.jobNo] || (() => { throw new Error('Project not found.'); })()));
        V.project[b.jobNo].project.webNew = 0; const sm = summaryOf(V, b.jobNo); if (sm) sm.webNew = 0;
        return out;
      }
      case 'p.logout': return {};
      case 'p.quote': case 'p.quoteFile': case 'p.recommend': return window.WQQuotes.demo(action, b, P(), V.me);
      case 'p.subcall': {
        const r = P().trades.find(t => t.id === b.packageId).rfqs.find(x => x.id === b.rfqId), day = now().slice(0, 10);
        r.notes = ['Call ' + new Date().toLocaleDateString('en-AU') + ', ' + V.me.name + ': ' + b.outcome + (b.note ? '. ' + b.note : ''), r.notes].filter(Boolean).join('\n');
        if (b.outcome !== 'Wrong number' && (r.calls = r.calls || []).length < 2) r.calls.push(day);
        if (b.outcome === 'Not quoting' && r.status === 'Invited') { r.status = 'Declined'; r.responded = day; }
        return {};
      }
      case 'p.action': {
        const p = P();
        if (b.op === 'add') {
          if (role !== 'team') throw new Error('Not available.');
          const no = p.actions.reduce((m, a) => Math.max(m, a.no), 0) + 1;
          const a = Object.assign({ id: 'ACT-' + (++demoSeq), jobNo: b.jobNo, no, status: 'To do', progress: 0, approval: '', owner: 'WeQuote' }, b.item);
          if (a.needsApproval) a.approval = 'Pending';
          p.actions.push(a); return { added: { id: a.id, no } };
        }
        const a = p.actions.find(x => x.id === b.id);
        if (!a) throw new Error('Action not found.');
        if (b.op === 'approve' || b.op === 'decline') {
          if (role === 'client' && a.owner !== 'Client') throw new Error('Not available.');
          a.approval = b.op === 'approve' ? 'Approved' : 'Declined'; a.approvedBy = V.me.name; a.approvedAt = now().slice(0, 10); return {};
        }
        Object.assign(a, b.item); if (b.item.status === 'Done' && b.item.progress == null) a.progress = 100; return {};
      }
      case 'p.chat': {
        const p = P();
        const m = { id: 'MSG-' + (++demoSeq), at: now(), jobNo: b.jobNo, packageId: b.packageId || '', thread: role === 'client' ? 'Client' : b.thread,
          from: role === 'team' ? 'WeQuote' : 'Client', name: V.me.name, text: b.text, status: '', files: (b.files || []).map(f => ({ name: f.name, url: '' })), proposals: [] };
        p.chat.push(m);
        if (BR && role === 'team' && m.thread === 'Client') { const ev = BR.push({ from: 'team', kind: 'chat', portal: b.jobNo, name: V.me.name, text: b.text, files: m.files }); brDone[ev.id] = 1; if (brWatch) brWatch.seen[ev.id] = 1; }
        if (b.draftId) { const d = p.chat.find(x => x.id === b.draftId); if (d) d.status = 'Used'; }
        return { id: m.id };
      }
      case 'p.ask': {
        if (role !== 'team') throw new Error('Not available.');
        const p = P();
        const t = b.packageId ? p.trades.find(x => x.id === b.packageId) : null;
        if (b.mode !== 'draft') p.chat.push({ id: 'MSG-' + (++demoSeq), at: now(), jobNo: b.jobNo, packageId: b.packageId || '', thread: 'Team', from: 'WeQuote', name: V.me.name, text: b.text, status: '', files: [], proposals: [] });
        let text, proposals = [];
        if (b.mode === 'draft') {
          const first = (p.person && p.person.name || 'there').split(' ')[0];
          text = 'Hi ' + first + ', thanks for that. ' + (t ? t.trade + ' has ' + t.received + ' of ' + t.invited + ' quotes in and we are following up the rest today. ' : 'All trades are moving. ') +
            'We will send the comparison as soon as at least 3 quotes are in and levelled. Cheers, Tam';
        } else {
          const open = p.actions.filter(a => a.status !== 'Done');
          const lines = (t ? [t] : p.trades).map(x => x.trade + ': ' + PH[x.phase].toLowerCase() + ', ' + x.received + ' of ' + x.invited + ' quotes in' + (x.mail ? ', ' + x.mail.replied + ' subbie replies, ' + x.mail.forwarded + ' forwarded to client' : '') + (x.received < 3 && x.invited ? ' (below the 3-quote minimum)' : '') + '.');
          text = '(Demo answer, worked out from this project\'s data. The live version is Claude reading the Sheet.)\n\n' + lines.join('\n') +
            '\n\nOpen actions: ' + open.length + ', waiting on approval: ' + open.filter(a => a.needsApproval && a.approval === 'Pending').length +
            (open.filter(a => a.missing).length ? '. Missing: ' + open.filter(a => a.missing).map(a => '#' + a.no + ' ' + a.missing).join('; ') : '') + '.';
          if (t && t.received < 3) proposals.push({ kind: 'action_add', packageId: t.id, text: 'Chase outstanding ' + t.trade.toLowerCase() + ' quotes by phone today', owner: 'WeQuote', needsApproval: false, missing: (3 - t.received) + ' more quote(s) for the minimum', due: '', showClient: false, state: 'proposed' });
        }
        const m = { id: 'MSG-' + (++demoSeq), at: now(), jobNo: b.jobNo, packageId: b.packageId || '', thread: b.mode === 'draft' ? 'Client' : 'Team', from: 'Claude', name: 'Claude', text, status: b.mode === 'draft' ? 'Draft' : (proposals.length ? 'Proposed' : ''), files: [], proposals };
        p.chat.push(m);
        return { id: m.id, text, proposals, draft: b.mode === 'draft' };
      }
      case 'p.apply': {
        const p = Object.values(V.project).map(x => x.project).find(pr => pr.chat.some(m => m.id === b.messageId));
        const m = p.chat.find(x => x.id === b.messageId);
        const pr = m.proposals[b.index];
        if (pr.state !== 'proposed') throw new Error('Already ' + pr.state + '.');
        if (b.decision === 'dismiss') pr.state = 'dismissed';
        else {
          pr.state = 'applied';
          if (pr.kind === 'action_add') {
            const no = p.actions.reduce((mx, a) => Math.max(mx, a.no), 0) + 1;
            p.actions.push({ id: 'ACT-' + (++demoSeq), jobNo: p.jobNo, packageId: pr.packageId, no, text: pr.text, owner: pr.owner, needsApproval: pr.needsApproval, approval: pr.needsApproval ? 'Pending' : '', missing: pr.missing, status: 'To do', progress: 0, due: pr.due, showClient: pr.showClient });
          } else if (pr.kind === 'trade_status') {
            const t = p.trades.find(x => x.id === pr.packageId); if (t) { t.status = pr.status; t.phase = ({ 'Not started': 0, 'RFQs sent': 1, 'Chasing': 2, 'Levelling': 3, 'Delivered': 4 })[pr.status] || t.phase; }
          } else if (pr.kind === 'action_update') {
            const a = p.actions.find(x => x.id === pr.actionId); if (a) ['status', 'progress', 'missing', 'due'].forEach(k => { if (pr[k] != null) a[k] = pr[k]; });
          }
        }
        return { state: pr.state };
      }
      default: throw new Error('Unknown action');
    }
  }

  /* ---------------------------------------------------------------- auth */
  function signOut(silent) {
    if (store.get(K.token)) api('p.logout').catch(() => {});
    store.del(K.token); store.del(K.role); store.del(K.demoRole);
    S.me = null; S.projects = null; S.project = null;
    if (!silent) toast('Signed out');
    location.hash = '#/';
    render();
  }

  let signMsg = ''; // why the last session ended; stays up until the next sign-in
  function renderSignIn(msg) {
    msg = signMsg = msg || signMsg;
    app.innerHTML = `
    <div class="signin"><div class="box">
      <a class="btn ghost sm backweb" href="${esc(CFG.WEBSITE_URL || '../index.html')}" style="margin-bottom:14px">← Back to the website</a>
      <div class="head">${ICON.mark}<h1>Good to see you.</h1>
        <div class="muted">Every project, trade, quote and message in one place.</div>
        ${DEMO ? '<div style="margin-top:10px"><span class="demo">Demo with fictional sample data</span></div>' : ''}</div>
      <div class="doors">
        <section class="door team">
          <div class="ico">${ICON.team}</div>
          <h2>WeQuote team</h2>
          <p>For WeQuote staff. Sign in with your @${esc(CFG.TEAM_DOMAIN || 'wequote.com.au')} Google account.</p>
          <div class="gbtn" id="gbtn"></div>
          ${DEMO ? '<button class="btn dark wide" id="demoTeam">Continue as team (demo)</button>' : ''}
          ${PREVIEW && CFG.LIVE_URL ? `<div class="muted small" style="margin-top:10px">This is a preview. For real jobs, <a href="${esc(CFG.LIVE_URL)}" target="_blank" rel="noopener">open the live portal</a>.</div>` : ''}
          <div class="err" id="teamErr" hidden></div>
        </section>
        ${CFG.CLIENT_LOGIN_URL ? `<section class="door client">
          <div class="ico">${ICON.build}</div>
          <h2>Builders</h2>
          <p>Your dashboard lives on the WeQuote website: projects, scopes, questions, quotes and chat with us.</p>
          <a class="btn wide" style="text-decoration:none" href="${esc(CFG.CLIENT_LOGIN_URL)}">Sign in on the website</a>
          <div class="muted small" style="margin-top:10px">Everything you send there shows up here for the WeQuote team.</div>
        </section>` : `<section class="door client">
          <div class="ico">${ICON.build}</div>
          <h2>Builders</h2>
          <p>For our clients. We email you a 6-digit code, no password needed.</p>
          <form id="emailForm">
            <label class="f" for="em">Work email</label>
            <input class="inp" id="em" type="email" autocomplete="email" required placeholder="you@yourcompany.com.au" value="${DEMO ? 'estimator@demobuilder.example' : ''}">
            <button class="btn wide" style="margin-top:12px">Email me a code</button>
          </form>
          <form id="codeForm" hidden>
            <label class="f" for="cd">6-digit code</label>
            <input class="inp" id="cd" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••">
            <button class="btn wide" style="margin-top:12px">Sign in</button>
            <button type="button" class="link" id="back" style="margin-top:10px">Use a different email</button>
          </form>
          <div class="muted small" id="cmsg" style="margin-top:10px"></div>
          <div class="err" id="clientErr" hidden></div>
        </section>`}
      </div>
      <div class="fine">Not a client yet? <a href="${esc(CFG.WEBSITE_URL || '#')}">Get quotes from WeQuote</a> · Help: ${esc(CFG.SUPPORT_EMAIL || '')}</div>
    </div></div>`;
    const teamErr = t => { const e = app.querySelector('#teamErr'); e.textContent = t; e.hidden = !t; };
    if (msg) { const e = app.querySelector('#clientErr') || app.querySelector('#teamErr'); e.textContent = msg; e.hidden = false; }
    if (DEMO) app.querySelector('#demoTeam').onclick = () => finishLogin(api('p.teamLogin', { credential: 'demo' }), teamErr);
    else if (CFG.GOOGLE_CLIENT_ID) loadGoogle(teamErr);
    else teamErr('Team sign-in is not set up yet (Google client ID missing in config.js).');
    let email = '';
    if (!app.querySelector('#emailForm')) return;
    app.querySelector('#emailForm').onsubmit = async ev => {
      ev.preventDefault();
      email = app.querySelector('#em').value.trim();
      const btn = ev.target.querySelector('button'); btn.disabled = true;
      try {
        const r = await api('requestCode', { email });
        app.querySelector('#cmsg').textContent = r.message || 'Check your email for the code.';
        app.querySelector('#emailForm').hidden = true; app.querySelector('#codeForm').hidden = false; app.querySelector('#cd').focus();
      } catch (e) { const x = app.querySelector('#clientErr'); x.textContent = e.message; x.hidden = false; }
      btn.disabled = false;
    };
    app.querySelector('#codeForm').onsubmit = ev => {
      ev.preventDefault();
      finishLogin(api('verifyCode', { email, code: app.querySelector('#cd').value.trim() }), t => { const x = app.querySelector('#clientErr'); x.textContent = t; x.hidden = !t; }, 'client');
    };
    app.querySelector('#back').onclick = () => { app.querySelector('#emailForm').hidden = false; app.querySelector('#codeForm').hidden = true; app.querySelector('#cmsg').textContent = ''; };
  }

  function loadGoogle(teamErr) {
    const go = () => {
      try {
        window.google.accounts.id.initialize({
          client_id: CFG.GOOGLE_CLIENT_ID, ux_mode: 'popup', auto_select: false,
          callback: r => finishLogin(api('p.teamLogin', { credential: r.credential }), teamErr, 'team')
        });
        window.google.accounts.id.renderButton(app.querySelector('#gbtn'), { theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', width: 300 });
      } catch (e) { teamErr('Google sign-in could not load. Check your connection.'); }
    };
    if (window.google && window.google.accounts) return go();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = go;
    s.onerror = () => teamErr('Google sign-in could not load. Check your connection.');
    document.head.appendChild(s);
  }

  async function finishLogin(p, showErr, role) {
    try {
      const r = await p;
      store.set(K.token, r.token); store.set(K.role, r.role || role || 'client');
      await boot();
    } catch (e) { showErr(e.message); }
  }

  /* ---------------------------------------------------------------- shell */
  function shell(inner) {
    const me = S.me || {};
    if (team() && window.WQOps) {
      const cur = route().tab || 'summary', cnt = window.WQOps.counts(DEMO);
      let g = '';
      const nav = window.WQOps.TABS.map(t => { const h = t.g !== g ? `<div class="og">${t.g}</div>` : ''; g = t.g; const c = cnt[t.k]; return h + `<a class="onav ${cur === t.k ? 'on' : ''}" href="#/${t.k === 'summary' ? '' : t.k}">${t.i}<span>${t.l}</span>${c ? `<em>${c}</em>` : ''}</a>`; }).join('');
      const pin = menuPinned();
      return `<div class="ows${pin ? '' : ' slim'}" id="ows"><aside class="oside" id="oside">
        <div class="obrow"><a class="obrand" href="#/" aria-label="Summary">${ICON.mark}</a>
          <button class="opin" id="opin" aria-pressed="${pin}" title="${pin ? 'Unpin the menu' : 'Pin the menu open'}" aria-label="Keep the menu open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 4 4v2H6v-2l4-4-1-6zM12 15v6"/></svg></button></div>
        <nav class="onavs">${nav}</nav>
        <div class="oside-f"><a href="${esc(CFG.WEBSITE_URL || '../index.html')}">← Back to website</a>
          <div class="om"><b>${esc(me.name || me.email || '')}<small>${DEMO ? 'Sample data' : esc(me.email || '')}</small></b><button data-out="1">Sign out</button></div></div></aside>
        <div class="oscrim" id="oscrim"></div>
        <div class="omain"><header class="otop"><button class="omenu" id="omenu" aria-label="Open menu">☰</button>
          <a class="otop-l" href="#/" aria-label="Summary">${ICON.mark}</a><span class="sp"></span>${DEMO ? '<span class="demo">Sample data</span>' : ''}</header>
          <main class="owrap">${inner}</main></div></div>`;
    }
    return `<header class="top"><div class="wrap">
      <a class="btn sm backweb" href="${esc(CFG.WEBSITE_URL || '../index.html')}" title="Back to the WeQuote website">← Website</a>
      <a class="brand" href="#/">${ICON.mark}<span class="tag">${team() ? 'Team' : 'Client'}</span></a>
      ${DEMO ? '<span class="demo">Demo data</span>' : ''}
      <span class="sp"></span>
      <div class="who"><b>${esc(me.name || me.email || '')}</b>${esc(team() ? me.email : (me.company || me.email || ''))}</div>
      <button class="btn ghost sm" id="out">Sign out</button>
    </div></header><main class="wrap">${inner}</main>`;
  }
  /* The side menu: pinned stays open, unpinned shrinks to icons and opens over the page on hover or keyboard focus.
     Remembered in this browser. Until someone chooses, wide screens start pinned. Phones keep the pull-out menu. */
  function menuPinned() { const v = store.get('wqp.menu'); return v ? v === 'pinned' : window.innerWidth > 1000; }
  function bindShell() {
    const pinB = app.querySelector('#opin');
    if (pinB) pinB.onclick = () => {
      const on = !menuPinned(); store.set('wqp.menu', on ? 'pinned' : 'slim');
      app.querySelector('#ows').classList.toggle('slim', !on);
      pinB.setAttribute('aria-pressed', String(on)); pinB.title = on ? 'Unpin the menu' : 'Pin the menu open';
      if (!on) pinB.blur();
    };
    app.querySelectorAll('#out,[data-out]').forEach(b => { b.onclick = () => signOut(); });
    const m = app.querySelector('#omenu'), side = app.querySelector('#oside'), sc = app.querySelector('#oscrim');
    if (m) { m.onclick = () => { side.classList.add('open'); sc.classList.add('open'); }; sc.onclick = () => { side.classList.remove('open'); sc.classList.remove('open'); }; }
    app.querySelectorAll('.onav').forEach(a => a.addEventListener('click', () => { if (side) side.classList.remove('open'); if (sc) sc.classList.remove('open'); }));
  }

  /* ---------------------------------------------------------------- projects view */
  function tradeChips(trades) {
    return '<div class="tchips">' + trades.map(t => `<span class="tchip" title="${esc(PH[t.phase])}"><span class="dot ph${t.phase}"></span>${esc(t.trade)}${t.invited ? ' ' + t.received + '/' + t.invited : ''}</span>`).join('') + '</div>';
  }
  function projectCard(p) {
    const flags = [];
    if (p.approvals) flags.push(`<span class="flag red">${p.approvals} to approve</span>`);
    if (p.missing) flags.push(`<span class="flag amber">${p.missing} missing</span>`);
    if (p.openActions) flags.push(`<span class="flag">${p.openActions} open actions</span>`);
    if (p.quotesDue) flags.push(dueFlag(p.quotesDue));
    if (p.sample) flags.push('<span class="flag blue">Sample</span>');
    if (p.webNew) flags.push(`<span class="flag red">${p.webNew} new from website</span>`);
    return `<button class="pcard" data-job="${esc(p.jobNo)}">
      <div class="row"><div><div class="t">${esc(p.project || p.jobNo)}</div><div class="s">${esc(p.jobNo)}${p.suburb ? ' · ' + esc(p.suburb) : ''}</div></div><span class="sp"></span><b>${p.progress}%</b></div>
      <div class="bar ${p.progress === 100 ? 'green' : ''}"><i style="width:${p.progress}%"></i></div>
      ${tradeChips(p.trades)}
      <div class="flags">${flags.join('')}</div></button>`;
  }
  function matches(p) {
    const q = S.filter.toLowerCase();
    if (q && !(p.project + ' ' + p.jobNo + ' ' + p.suburb + ' ' + p.trades.map(t => t.trade).join(' ')).toLowerCase().includes(q)) return false;
    if (S.bFilter === 'approve') return p.approvals > 0;
    if (S.bFilter === 'missing') return p.missing > 0;
    if (S.bFilter === 'live') return p.progress < 100;
    return true;
  }
  function renderProjectsTeam() {
    const B = S.projects.builders;
    const rows = [];
    let n = 0, appr = 0, miss = 0, live = 0, due = 0;
    B.forEach(b => {
      const items = [];
      b.people.forEach(pp => pp.projects.filter(matches).forEach(p => items.push({ p, pp })));
      b.people.forEach(pp => pp.projects.forEach(p => { live += p.progress < 100 ? 1 : 0; appr += p.approvals; miss += p.missing; if (p.quotesDue && daysTo(p.quotesDue) <= 3 && p.progress < 100) due++; }));
      if (!items.length) return;
      rows.push(`<tr class="pgrp"><td colspan="7"><span class="av">${esc(initials(b.name))}</span><b>${esc(b.name)}</b><span class="tiny">${items.length} ${items.length === 1 ? 'project' : 'projects'}</span></td></tr>`);
      items.forEach(({ p, pp }) => {
        n++;
        const att = [];
        if (p.webNew) att.push(`<span class="flag red">${p.webNew} new from website</span>`);
        if (p.approvals) att.push(`<span class="flag red">${p.approvals} to approve</span>`);
        if (p.missing) att.push(`<span class="flag amber">${p.missing} missing</span>`);
        if (p.sample) att.push('<span class="flag blue">Sample</span>');
        const q = p.trades.reduce((a, t) => [a[0] + (t.received || 0), a[1] + (t.invited || 0)], [0, 0]);
        rows.push(`<tr class="prow" data-job="${esc(p.jobNo)}" tabindex="0">
          <td data-l="Project"><b>${esc(p.project || p.jobNo)}</b><small class="d">${esc(p.jobNo)}${p.suburb ? ' · ' + esc(p.suburb) : ''}</small></td>
          <td data-l="Contact">${esc(pp.name)}<small class="d">${esc(pp.role || '')}</small></td>
          <td data-l="Trades"><div class="ptr">${p.trades.map(t => `<span title="${esc(t.trade)}: ${esc(PH[t.phase])}"><i class="dot ph${t.phase}"></i>${esc(t.trade.split(' ')[0])}</span>`).join('')}</div></td>
          <td data-l="Quotes in">${q[1] ? q[0] + '/' + q[1] : '–'}</td>
          <td data-l="Quotes due">${p.quotesDue ? dueFlag(p.quotesDue) : '<span class="no">–</span>'}</td>
          <td data-l="Needs">${att.join(' ') || '<span class="no">Nothing</span>'}</td>
          <td data-l="Progress" class="pprog"><div class="bar ${p.progress === 100 ? 'green' : ''}"><i style="width:${p.progress}%"></i></div><small>${p.progress}%</small></td></tr>`);
      });
    });
    app.innerHTML = shell(`
      <div class="oh"><div><h1>Projects</h1><p>Every job by builder. Click a project for its trades, actions, quote emails and the chat with the client.</p></div></div>
      <div class="okpis"><div class="okpi"><div class="n">${live}</div><div class="l">Live projects</div></div><div class="okpi ${appr ? 'hot' : ''}"><div class="n">${appr}</div><div class="l">Waiting approval</div></div>
        <div class="okpi ${miss ? 'warn' : ''}"><div class="n">${miss}</div><div class="l">Missing items</div></div><div class="okpi"><div class="n">${due}</div><div class="l">Quotes due in 3 days</div></div></div>
      <div class="toolbar"><input class="inp search" id="q" placeholder="Search project, job no., suburb or trade" value="${esc(S.filter)}">
        <div class="chips">${[['all', 'All'], ['live', 'Live'], ['approve', 'Needs approval'], ['missing', 'Missing items']].map(([k, l]) => `<button class="chip ${S.bFilter === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div></div>
      <section class="ocard" style="padding:4px 6px"><div class="tscroll"><table class="tbl otbl ptable"><thead><tr><th>Project</th><th>Contact</th><th>Trades</th><th>Quotes in</th><th>Quotes due</th><th>Needs</th><th>Progress</th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="7" class="empty">No projects match.</td></tr>'}</tbody></table></div></section>
      <div class="tiny" style="margin-top:10px">Trade stages: ${PH.map((p, i) => `<span class="dot ph${i}"></span> ${p}`).join(' &nbsp; ')}</div>`);
    bindShell();
    const qi = app.querySelector('#q');
    qi.oninput = () => { S.filter = qi.value; const pos = qi.selectionStart; renderProjectsTeam(); const x = app.querySelector('#q'); x.focus(); x.setSelectionRange(pos, pos); };
    app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.bFilter = b.dataset.f; renderProjectsTeam(); });
    app.querySelectorAll('[data-job]').forEach(b => { const go = () => { location.hash = '#/p/' + encodeURIComponent(b.dataset.job); }; b.onclick = go; b.onkeydown = e => { if (e.key === 'Enter') go(); }; });
  }
  function renderProjects() {
    if (team() && window.WQOps) return renderProjectsTeam();
    const B = S.projects.builders;
    const all = [].concat(...B.map(b => [].concat(...b.people.map(p => p.projects))));
    const live = all.filter(p => p.progress < 100).length;
    const appr = all.reduce((s, p) => s + p.approvals, 0);
    const miss = all.reduce((s, p) => s + p.missing, 0);
    const builders = B.map(b => {
      const people = b.people.map(pp => ({ pp, list: pp.projects.filter(matches) })).filter(x => x.list.length);
      if (!people.length) return '';
      const open = S.open[b.id] !== false;
      return `<section class="builder ${open ? 'open' : ''}">
        <button class="bhead" data-b="${esc(b.id)}"><span class="av">${esc(initials(b.name))}</span>
          <div><h2>${esc(b.name)}</h2><div class="sub">${b.people.length} ${b.people.length === 1 ? 'person' : 'people'} · ${b.projects} ${b.projects === 1 ? 'project' : 'projects'}${b.approvals ? ' · <b style="color:var(--red)">' + b.approvals + ' to approve</b>' : ''}</div></div>
          <span class="sp"></span>${ICON.chev}</button>
        ${open ? '<div class="bbody">' + people.map(({ pp, list }) => `<div class="person">
            <div class="pn"><span class="pav">${esc(initials(pp.name))}</span><b>${esc(pp.name)}</b><span>${esc(pp.role || '')}</span><span class="sp"></span><span class="tiny">${list.length} ${list.length === 1 ? 'project' : 'projects'}</span></div>
            <div class="pgrid">${list.map(projectCard).join('')}</div></div>`).join('') + '</div>' : ''}
      </section>`;
    }).join('');
    app.innerHTML = shell(`
      <div class="ph" style="margin-top:20px"><div><h1>${team() ? 'Projects' : 'Your projects'}</h1>
        <div class="meta">${team() ? 'Grouped by builder, then by the person who sent us the job.' : esc(S.me.company || '') + ': every project and trade we are running for you.'}</div></div>
        <span class="sp"></span>
        <div class="kpis"><div class="kpi"><div class="n">${live}</div><div class="l">Live projects</div></div>
          <div class="kpi ${appr ? 'hot' : ''}"><div class="n">${appr}</div><div class="l">Waiting approval</div></div>
          <div class="kpi ${miss ? 'warn' : ''}"><div class="n">${miss}</div><div class="l">Missing items</div></div></div></div>
      <div class="toolbar"><input class="inp search" id="q" placeholder="Search project, job no., suburb or trade" value="${esc(S.filter)}">
        <div class="chips">${[['all', 'All'], ['live', 'Live'], ['approve', 'Needs approval'], ['missing', 'Missing items']].map(([k, l]) => `<button class="chip ${S.bFilter === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div></div>
      ${builders || '<div class="empty">No projects match.</div>'}
      <div class="tiny" style="margin-top:14px">Stage colours: ${PH.map((p, i) => `<span class="dot ph${i}"></span> ${p}`).join(' &nbsp; ')}</div>`);
    bindShell();
    const q = app.querySelector('#q');
    q.oninput = () => { S.filter = q.value; const pos = q.selectionStart; renderProjects(); const n = app.querySelector('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.bFilter = b.dataset.f; renderProjects(); });
    app.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { S.open[b.dataset.b] = S.open[b.dataset.b] === false; renderProjects(); });
    app.querySelectorAll('[data-job]').forEach(b => b.onclick = () => { location.hash = '#/p/' + encodeURIComponent(b.dataset.job); });
  }

  /* ---------------------------------------------------------------- project + trade pages */
  function stepper(phase, big) {
    if (big) return '<div class="bigsteps">' + PH.map((p, i) => `<div class="bs ${i < phase ? 'done' : i === phase ? 'now' : ''}">${i < phase ? '✓ ' : ''}${p}</div>`).join('') + '</div>';
    return '<div class="steps">' + PH.map((p, i) => `<span class="st ${i < phase ? 'done' : i === phase ? 'now' : ''}"></span>`).join('') + '</div>' +
      '<div class="steplabels">' + PH.map((p, i) => `<span class="${i === phase ? 'now' : ''}">${p}</span>`).join('') + '</div>';
  }
  function gateChips(t) {
    return '<div class="gates">' + (t.gates || []).map(g => `<span class="flag ${g.state === 'pass' ? 'green' : g.state === 'wait' ? 'red' : ''}">${g.state === 'pass' ? '✓ ' : ''}${esc(g.label)}${g.detail ? ': ' + esc(g.detail) : ''}</span>`).join('') + '</div>';
  }
  function tradeRow(t) {
    const flags = [];
    const qs = team() && t.quotes && window.WQQuotes ? window.WQQuotes.summary(t) : null;
    if (qs && qs.flag) flags.push(`<span class="flag red">${esc(qs.flag)}</span>`);
    if (t.approvals) flags.push(`<span class="flag red">${t.approvals} to approve</span>`);
    if (t.openActions) flags.push(`<span class="flag">${t.openActions} open</span>`);
    if (t.mail && t.mail.threads) flags.push(`<span class="flag blue" title="Gmail: replied / quote attached / forwarded">✉ ${t.mail.replied} replied · ${t.mail.quotes} quotes · ${t.mail.forwarded} fwd</span>`);
    return `<button class="trade" data-t="${esc(t.id)}">
      <div><div class="tn">${esc(t.trade)}</div><div class="tm">${t.invited ? t.received + ' of ' + t.invited + ' quotes in' : 'Not out yet'}${t.quotesDue ? ' · due ' + fmt(t.quotesDue) : ''}</div>${qs ? `<div class="tq">${esc(qs.text)}</div>` : ''}</div>
      <div>${stepper(t.phase)}</div>
      <div class="flags" style="justify-content:flex-end;display:flex;gap:5px;flex-wrap:wrap">${flags.join('')}</div></button>`;
  }

  function actionsTable(list, tradeId) {
    const P = S.project;
    let rows = list.filter(a => !tradeId || a.packageId === tradeId);
    const counts = { open: rows.filter(a => a.status !== 'Done').length, approve: rows.filter(a => a.needsApproval && a.approval === 'Pending' && a.status !== 'Done').length,
      missing: rows.filter(a => a.missing && a.status !== 'Done').length, done: rows.filter(a => a.status === 'Done').length, all: rows.length };
    if (S.actFilter === 'open') rows = rows.filter(a => a.status !== 'Done');
    if (S.actFilter === 'approve') rows = rows.filter(a => a.needsApproval && a.approval === 'Pending' && a.status !== 'Done');
    if (S.actFilter === 'missing') rows = rows.filter(a => a.missing && a.status !== 'Done');
    if (S.actFilter === 'done') rows = rows.filter(a => a.status === 'Done');
    const tname = id => { const t = P.trades.find(x => x.id === id); return t ? t.trade : (id ? id : 'Whole project'); };
    const approvalCell = a => {
      if (!a.needsApproval) return '<span class="no">Not needed</span>';
      if (a.approval === 'Approved') return `<span class="ok">✓ Approved</span><div class="tiny">${esc(a.approvedBy || '')}${a.approvedAt ? ' · ' + fmt(a.approvedAt) : ''}</div>`;
      if (a.approval === 'Declined') return `<span style="color:var(--red);font-weight:700">Declined</span><div class="tiny">${esc(a.approvedBy || '')}</div>`;
      const can = team() || a.owner === 'Client';
      return `<span class="flag red">Needs ${a.owner === 'Client' ? 'client' : 'your'} approval</span>` + (can ? `<div class="row" style="margin-top:5px;gap:5px"><button class="btn sm" data-ap="${esc(a.id)}">Approve</button><button class="btn ghost sm" data-dc="${esc(a.id)}">Decline</button></div>` : '');
    };
    const statusCell = a => team() ? `<select class="sel" data-st="${esc(a.id)}">${['To do', 'In progress', 'Waiting', 'Done'].map(s => `<option ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>` : esc(a.status);
    const progCell = a => team() ? `<input type="range" class="rng" min="0" max="100" step="10" value="${a.progress}" data-pg="${esc(a.id)}"><div class="tiny">${a.progress}%</div>` : `<div class="bar" style="margin:4px 0 2px"><i style="width:${a.progress}%"></i></div><div class="tiny">${a.progress}%</div>`;
    return `<div class="chips" style="margin-bottom:10px">${[['open', 'Open'], ['approve', 'Needs approval'], ['missing', 'Missing'], ['done', 'Done'], ['all', 'All']].map(([k, l]) => `<button class="chip ${S.actFilter === k ? 'on' : ''}" data-af="${k}">${l}<span class="c">${counts[k]}</span></button>`).join('')}</div>
    <div class="tscroll"><table class="tbl"><thead><tr><th>#</th><th>Action</th>${tradeId ? '' : '<th>Trade</th>'}<th>Owner</th><th>Approval</th><th>Missing / blocked by</th><th>Status</th><th>Progress</th><th>Due</th></tr></thead><tbody>
    ${rows.map(a => `<tr><td class="num">${a.no}</td><td class="act"><b>${esc(a.text)}</b>${a.fromWeb ? '<div class="tiny" style="color:var(--red);font-weight:700">From the client dashboard</div>' : ''}${team() && a.showClient ? '<div class="tiny">Visible to client</div>' : ''}</td>${tradeId ? '' : `<td>${esc(tname(a.packageId))}</td>`}
      <td>${esc(a.owner)}</td><td>${approvalCell(a)}</td><td>${a.missing ? '<span style="color:var(--amber);font-weight:600">' + esc(a.missing) + '</span>' : '<span class="no">Nothing</span>'}</td>
      <td>${statusCell(a)}</td><td class="pbar">${progCell(a)}</td><td>${a.due ? dueFlag(a.due) : ''}</td></tr>`).join('') || `<tr><td colspan="9" class="empty">No actions here.</td></tr>`}
    </tbody></table></div>
    ${team() ? `<details style="margin-top:12px"><summary class="link" style="cursor:pointer">+ Add an action</summary>
      <form class="addform" id="addAct">
        <div class="full"><input class="inp" name="text" required placeholder="What needs doing? e.g. Get builder sign-off on painting exclusions"></div>
        <select class="inp" name="packageId"><option value="">Whole project</option>${P.trades.map(t => `<option value="${esc(t.id)}" ${t.id === tradeId ? 'selected' : ''}>${esc(t.trade)}</option>`).join('')}</select>
        <select class="inp" name="owner"><option>WeQuote</option><option>Client</option><option>Subbie</option></select>
        <input class="inp" name="due" type="date">
        <input class="inp" name="missing" placeholder="What's missing (optional)">
        <label><input type="checkbox" name="needsApproval"> Needs approval</label>
        <label><input type="checkbox" name="showClient"> Show to client</label>
        <span></span><button class="btn">Add action</button>
      </form></details>` : ''}`;
  }
  function bindActions(rerender) {
    const P = S.project;
    app.querySelectorAll('[data-af]').forEach(b => b.onclick = () => { S.actFilter = b.dataset.af; rerender(); });
    const run = async (body, msg) => { try { await api('p.action', Object.assign({ jobNo: P.jobNo }, body)); toast(msg); await reloadProject(); } catch (e) { toast(e.message); } };
    app.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => run({ op: 'approve', id: b.dataset.ap }, 'Approved'));
    app.querySelectorAll('[data-dc]').forEach(b => b.onclick = () => { const note = prompt('Reason for declining (optional)') || ''; run({ op: 'decline', id: b.dataset.dc, note }, 'Declined'); });
    app.querySelectorAll('[data-st]').forEach(s => s.onchange = () => run({ op: 'update', id: s.dataset.st, item: { status: s.value } }, 'Status updated'));
    app.querySelectorAll('[data-pg]').forEach(s => { s.oninput = () => { s.nextElementSibling.textContent = s.value + '%'; }; s.onchange = () => run({ op: 'update', id: s.dataset.pg, item: { progress: Number(s.value), status: Number(s.value) === 100 ? 'Done' : undefined } }, 'Progress saved'); });
    const f = app.querySelector('#addAct');
    if (f) f.onsubmit = ev => {
      ev.preventDefault();
      const fd = new FormData(f);
      run({ op: 'add', item: { text: fd.get('text'), packageId: fd.get('packageId'), owner: fd.get('owner'), due: fd.get('due'), missing: fd.get('missing'), needsApproval: !!fd.get('needsApproval'), showClient: !!fd.get('showClient') } }, 'Action added');
    };
  }

  /* chat panel */
  function chatPanel(tradeId) {
    const P = S.project;
    const thread = team() ? S.thread : 'Client';
    const msgs = P.chat.filter(m => m.thread === thread && (!tradeId || m.packageId === tradeId || !m.packageId) && m.status !== 'Used');
    const tname = id => { const t = P.trades.find(x => x.id === id); return t ? t.trade : ''; };
    const propHtml = (m) => (m.proposals || []).map((p, i) => {
      const label = { action_add: 'New action', action_update: 'Update action', trade_status: 'Change trade stage', client_update: 'Client update' }[p.kind] || p.kind;
      const body = p.kind === 'action_add' ? esc(p.text) + (p.missing ? '<div class="tiny">Missing: ' + esc(p.missing) + '</div>' : '') + `<div class="tiny">${esc(tname(p.packageId) || 'Whole project')} · ${esc(p.owner)}${p.needsApproval ? ' · needs approval' : ''}${p.due ? ' · due ' + fmt(p.due) : ''}</div>`
        : p.kind === 'trade_status' ? esc(tname(p.packageId)) + ' → <b>' + esc(p.status) + '</b><div class="tiny">' + esc(p.reason || '') + '</div>'
        : p.kind === 'action_update' ? esc(p.label) + '<div class="tiny">' + ['status', 'progress', 'missing', 'due'].filter(k => p[k] != null).map(k => k + ': ' + esc(p[k])).join(' · ') + '</div>'
        : '“' + esc(p.message) + '”<div class="tiny">' + esc(tname(p.packageId)) + ' · ' + esc(p.type) + ' · shown to client once applied</div>';
      return `<div class="prop ${p.state}"><div class="k">${label}${p.state !== 'proposed' ? ' · ' + p.state : ''}</div>${body}
        ${p.state === 'proposed' ? `<div class="row"><button class="btn sm" data-apply="${esc(m.id)}:${i}">Apply</button><button class="btn ghost sm" data-dismiss="${esc(m.id)}:${i}">Dismiss</button></div>` : ''}</div>`;
    }).join('');
    const mine = m => (team() && m.from === 'WeQuote') || (!team() && m.from === 'Client');
    const list = msgs.map(m => {
      const cls = m.from === 'Claude' ? 'ai' + (m.status === 'Draft' ? ' draft' : '') : mine(m) ? 'me' : 'them';
      return `<div class="m ${cls}"><div class="by">${esc(m.from === 'Claude' ? (m.status === 'Draft' ? 'Claude · draft for you, not sent' : 'Claude · specialist') : m.name || m.from)} · ${fmtTime(m.at)}${!tradeId && m.packageId ? ' · ' + esc(tname(m.packageId)) : ''}</div><div class="tx">${esc(m.text)}</div>
        ${m.files && m.files.length ? '<div class="files">' + m.files.map(f => f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">📎 ${esc(f.name)}</a>` : `<span>📎 ${esc(f.name)}</span>`).join('') + '</div>' : ''}
        ${propHtml(m)}
        ${m.status === 'Draft' ? `<div class="row" style="margin-top:6px"><button class="btn sm" data-usedraft="${esc(m.id)}">Edit and send</button></div>` : ''}</div>`;
    }).join('');
    const placeholder = team() ? (thread === 'Team' ? 'Message the team, or ask Claude about this ' + (tradeId ? 'trade' : 'project') + '…' : 'Message ' + esc((P.person && P.person.name) || 'the client') + '…') : 'Message WeQuote…';
    return `<section class="card chat">
      <div class="ch"><h3 style="margin:0">${tradeId ? esc(tname(tradeId)) + ' chat' : 'Project chat'}</h3><span class="sp"></span>
        ${team() ? `<div class="seg"><button class="${thread === 'Team' ? 'on' : ''}" data-th="Team">Team + Claude</button><button class="${thread === 'Client' ? 'on' : ''}" data-th="Client">With client</button></div>` : ''}</div>
      ${team() ? `<div class="tiny" style="margin-bottom:6px">${thread === 'Team' ? 'Only WeQuote staff see this thread. Claude can check the project and suggest changes you apply.' : 'The builder sees this thread. Claude only drafts here; you send.'}</div>` : ''}
      <div class="msgs" id="msgs">${list || '<div class="empty">No messages yet.</div>'}${S.thinking ? '<div class="thinking"><i></i><i></i><i></i> Claude is checking the project…</div>' : ''}</div>
      <div class="composer">
        <textarea class="inp" id="ctext" placeholder="${placeholder}">${esc(S.composer)}</textarea>
        <div class="att" id="att">${S.files.map(f => `<span>📎 ${esc(f.name)}</span>`).join('')}</div>
        <div class="row">
          <label class="btn ghost sm" title="Attach files">${ICON.clip}<input type="file" id="cfile" multiple hidden accept=".pdf,.png,.jpg,.jpeg,.heic,.webp,.doc,.docx,.xls,.xlsx,.txt"></label>
          <span class="sp"></span>
          ${team() && thread === 'Team' ? `<button class="btn dark sm" id="askAi" ${S.thinking ? 'disabled' : ''}>${ICON.spark} Ask Claude</button>` : ''}
          ${team() && thread === 'Client' ? `<button class="btn ghost sm" id="draftAi" ${S.thinking ? 'disabled' : ''}>${ICON.spark} Draft reply</button>` : ''}
          <button class="btn sm" id="csend">${ICON.send} Send</button>
        </div>
      </div></section>`;
  }
  function bindChat(tradeId, rerender) {
    const P = S.project;
    const box = app.querySelector('#msgs'); if (box) box.scrollTop = box.scrollHeight;
    const ta = app.querySelector('#ctext'); if (!ta) return;
    ta.oninput = () => { S.composer = ta.value; };
    app.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { S.thread = b.dataset.th; S.draftId = ''; rerender(); });
    app.querySelector('#cfile').onchange = async ev => {
      const files = Array.from(ev.target.files).slice(0, 3);
      for (const f of files) {
        if (f.size > 8 * 1024 * 1024) { toast(f.name + ' is over 8 MB'); continue; }
        const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(f); });
        S.files.push({ name: f.name, type: f.type || 'application/octet-stream', data });
      }
      rerender();
    };
    app.querySelector('#csend').onclick = async () => {
      const text = ta.value.trim();
      if (!text && !S.files.length) return;
      try {
        await api('p.chat', { jobNo: P.jobNo, packageId: tradeId || '', thread: team() ? S.thread : 'Client', text, files: S.files, draftId: S.draftId });
        S.composer = ''; S.files = []; S.draftId = '';
        await reloadProject();
      } catch (e) { toast(e.message); }
    };
    const ask = async (mode) => {
      const text = ta.value.trim();
      if (mode !== 'draft' && !text) { toast('Type a question for Claude first'); return; }
      S.thinking = true; S.composer = mode === 'draft' ? text : ''; rerender();
      try {
        const r = await api('p.ask', { jobNo: P.jobNo, packageId: tradeId || '', text, mode });
        S.thinking = false;
        if (mode === 'draft') { S.composer = r.text; S.draftId = r.id; }
        await reloadProject();
      } catch (e) { S.thinking = false; toast(e.message); rerender(); }
    };
    const a1 = app.querySelector('#askAi'); if (a1) a1.onclick = () => ask('team');
    const a2 = app.querySelector('#draftAi'); if (a2) a2.onclick = () => ask('draft');
    app.querySelectorAll('[data-apply],[data-dismiss]').forEach(b => b.onclick = async () => {
      const [id, i] = (b.dataset.apply || b.dataset.dismiss).split(':');
      try { await api('p.apply', { messageId: id, index: Number(i), decision: b.dataset.apply ? 'apply' : 'dismiss' }); toast(b.dataset.apply ? 'Applied' : 'Dismissed'); await reloadProject(); } catch (e) { toast(e.message); }
    });
    app.querySelectorAll('[data-usedraft]').forEach(b => b.onclick = () => {
      const m = P.chat.find(x => x.id === b.dataset.usedraft);
      S.composer = m.text; S.draftId = m.id; rerender(); app.querySelector('#ctext').focus();
    });
  }

  function emailTable(t) {
    if (!t.mailRows) return '';
    return `<section class="card"><div class="row"><h3 style="margin:0">Quote emails (Gmail)</h3><span class="sp"></span><span class="tiny">${S.project.mailSynced ? 'Synced ' + fmtTime(S.project.mailSynced) : 'Not synced yet'}</span></div>
      <div class="tscroll" style="margin-top:8px"><table class="tbl"><thead><tr><th>Subcontractor</th><th>RFQ sent</th><th>Replied</th><th>Quote attached</th><th>Forwarded to client</th><th>Last</th><th></th></tr></thead><tbody>
      ${t.mailRows.map(r => `<tr><td>${subName(t, r.sub)}${r.question ? '<div class="flag amber" style="display:inline-block;margin-top:3px">Asked a question</div>' : ''}</td>
        <td>${fmt(r.rfqSent) || '<span class="no">–</span>'}</td><td>${r.replied ? '<span class="ok">✓ ' + fmt(r.replied) + '</span>' : '<span class="no">No reply</span>'}</td>
        <td>${r.quote ? '<span class="ok">✓ ' + fmt(r.quote) + '</span><div class="tiny">' + esc(r.files) + '</div>' : '<span class="no">–</span>'}</td>
        <td>${r.forwarded ? '<span class="ok">✓ ' + fmt(r.forwarded) + '</span>' : r.quote ? '<span class="flag red">Not yet</span>' : '<span class="no">–</span>'}</td>
        <td class="tiny">${fmt(r.last)}<br>${esc(r.lastFrom)}</td><td>${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener" class="small">Open in Gmail</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No emails with this trade\'s package ID in the subject yet.</td></tr>'}
      </tbody></table></div></section>`;
  }
  function rfqTable(t) {
    if (!t.rfqs) return '';
    return `<section class="card"><h3>Subcontractors invited</h3><div class="tscroll"><table class="tbl"><thead><tr><th>Subbie</th><th>Call</th><th>Status</th><th>Sent</th><th>Due</th><th>Responded</th><th>Quote ex-GST</th><th>Chase today</th></tr></thead><tbody>
      ${t.rfqs.map(r => `<tr><td>${subName(t, r.sub, r)}</td><td class="nowrap">${callCell(r)}</td><td>${esc(r.status)}</td><td>${fmt(r.sent)}</td><td>${fmt(r.due)}</td><td>${fmt(r.responded)}</td><td>${r.quote ? '$' + Number(r.quote).toLocaleString('en-AU') : ''}</td><td class="small">${esc(r.chase)}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">No RFQs logged.</td></tr>'}
      </tbody></table></div></section>`;
  }

  /* ------- subbie card: who they are, call or email them, log how it went (team only; live data comes from Portal.gs) */
  const telHref = ph => 'tel:' + String(ph).replace(/[^\d+]/g, '').replace(/^0/, '+61');
  const OUTCOMES = ['Quote coming', 'Answered', 'Left a message', 'No answer', 'Not quoting', 'Wrong number'];
  function subName(t, name, r) {
    r = r || (t.rfqs || []).find(x => x.sub === name);
    return r && r.contact ? `<button type="button" class="sublink" data-sub="${esc(r.id)}">${esc(name)}</button>` : `<b>${esc(name)}</b>`;
  }
  function callCell(r) {
    const c = r.contact; if (!c) return '';
    if (c.dnc) return '<span class="flag red">Do not contact</span>';
    const ph = c.phone || ((c.people || []).find(p => p.phone) || {}).phone;
    return ph ? `<a class="btn ghost sm" href="${esc(telHref(ph))}" data-sub="${esc(r.id)}" aria-label="Call ${esc(r.sub)} on ${esc(ph)}">Call</a>` : `<button type="button" class="sublink plain" data-sub="${esc(r.id)}">No number</button>`;
  }
  function openSub(t, r) {
    const c = r.contact, P = S.project, old = document.getElementById('subdlg'); if (old) old.remove();
    const copy = (v, what) => `<button type="button" class="sdcopy" data-copy="${esc(v)}" aria-label="Copy ${what}">Copy</button>`;
    const none = '<span class="muted">Not on file</span>';
    const line = (k, v) => `<div><dt>${k}</dt><dd>${v || none}</dd></div>`;
    const web = c.website && 'https://' + c.website.replace(/^https?:\/\//i, '');
    const phone = ph => `<a href="${esc(telHref(ph))}">${esc(ph)}</a>${copy(ph, 'phone number')}`, mail = m => `<a href="mailto:${esc(m)}">${esc(m)}</a>${copy(m, 'email address')}`;
    const people = (c.people || []).filter(p => !(p.name === c.person && (!p.phone || p.phone === c.phone) && !p.email && !p.role));
    const state = r.quote ? 'Quoted $' + Number(r.quote).toLocaleString('en-AU') + ' ex GST' : /declin/i.test(r.status) ? 'Said no to this one' : r.sent ? 'Asked on ' + fmt(r.sent) + ', no quote yet' : 'Not asked yet';
    const due = r.due || t.quotesDue;
    const d = document.createElement('dialog'); d.id = 'subdlg'; d.className = 'sdlg'; d.setAttribute('aria-labelledby', 'sdh');
    d.innerHTML = `<div class="sdtop"><div><h2 id="sdh">${esc(r.sub)}</h2><p>${esc([c.person, c.area].filter(Boolean).join(', '))}</p></div><button type="button" class="sdx" aria-label="Close">✕</button></div>
      ${c.missing ? '<p class="sdwarn">This subbie isn\'t in your subcontractor list, so there are no contact details for them.</p>' : ''}
      ${c.dnc ? '<p class="sdwarn">Do not contact. This subbie has asked not to hear from us, so their number and email are hidden.</p>' : ''}
      ${c.phone ? `<a class="btn sdcall" href="${esc(telHref(c.phone))}">Call ${esc(c.phone)}</a>` : ''}
      <div class="sdwhy"><b>What the call is about</b>${esc(t.trade)}, ${esc(P.project)}${P.suburb ? ', ' + esc(P.suburb) : ''}. ${esc(state)}${due ? '. Quotes due ' + fmt(due) : ''}.</div>
      ${c.missing ? '' : `<dl class="sddl">${c.dnc ? '' : line('Contact', esc(c.person)) + line('Phone', c.phone && phone(c.phone)) + line('Email', c.email && mail(c.email))}
        ${line('Address', c.address && `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}" target="_blank" rel="noopener">${esc(c.address)}</a>`)}
        ${line('Works in', esc(c.area))}${web ? line('Website', `<a href="${esc(web)}" target="_blank" rel="noopener">${esc(c.website)}</a>`) : ''}
        ${c.licence ? line('Licence', esc(c.licence)) : ''}${c.abn ? line('ABN', esc(c.abn)) : ''}${c.basis ? line('Permission', esc(c.basis)) : ''}${c.about ? line('Notes', esc(c.about)) : ''}</dl>`}
      ${people.length ? `<h3>Their team</h3><ul class="sdppl">${people.map(p => `<li><b>${esc(p.name)}</b><span>${esc(p.role)}</span>${p.phone ? `<p>${phone(p.phone)}</p>` : ''}${p.email ? `<p>${mail(p.email)}</p>` : ''}</li>`).join('')}</ul>` : ''}
      ${c.dnc ? '' : `<form class="sdlog"><h3>How did the call go?</h3><div class="chips">${OUTCOMES.map(o => `<label class="chip"><input type="radio" name="o" value="${o}" required>${o}</label>`).join('')}</div>
        <textarea class="inp" name="n" maxlength="500" rows="2" placeholder="Anything to remember (optional)" aria-label="Call note"></textarea>
        <p class="tiny sdhint" hidden>This marks them as declined and stops their reminders for this job.</p><button class="btn">Save call</button></form>`}
      ${r.notes ? `<h3>Earlier calls and notes</h3><p class="sdnotes">${esc(r.notes)}</p>` : ''}`;
    document.body.appendChild(d);
    const close = () => d.close();
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { if (e.target === d) close(); });
    d.querySelector('.sdx').onclick = close;
    d.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Press and hold to copy'; }
      setTimeout(() => { b.textContent = 'Copy'; }, 1600);
    });
    const f = d.querySelector('.sdlog');
    if (f) {
      f.onchange = () => { f.querySelector('.sdhint').hidden = !(f.o.value === 'Not quoting' && r.status === 'Invited'); };
      f.onsubmit = async e => {
        e.preventDefault(); const b = f.querySelector('button.btn'); b.disabled = true;
        try { await api('p.subcall', { jobNo: P.jobNo, packageId: t.id, rfqId: r.id, outcome: f.o.value, note: f.n.value.trim() }); close(); toast('Call saved'); await reloadProject(); }
        catch (x) { b.disabled = false; close(); toast(x.message); }
      };
    }
    d.showModal();
  }
  function bindSubs(t) {
    app.querySelectorAll('[data-sub]').forEach(b => b.addEventListener('click', () => { const r = t.rfqs.find(x => x.id === b.dataset.sub); if (r) openSub(t, r); })); // on a Call link the phone app opens too
  }

  function projectHead(P, trade) {
    const due = P.quotesDue ? dueFlag(P.quotesDue) : '';
    return `<div class="crumbs"><a href="${team() ? '#/projects' : '#/'}">${team() ? 'Projects' : 'Your projects'}</a> › ${team() ? esc(P.builder) + ' › ' + esc(P.person.name) + ' › ' : ''}${trade ? `<a href="#/p/${encodeURIComponent(P.jobNo)}">${esc(P.project)}</a> › ${esc(trade.trade)}` : esc(P.project)}</div>
      <div class="ph"><div><h1>${esc(trade ? trade.trade : P.project)}</h1>
        <div class="meta">${esc(P.jobNo)}${P.suburb ? ' · ' + esc(P.suburb) : ''}${team() ? ' · ' + esc(P.builder) + ' · ' + esc(P.person.name) : ''} ${due}</div></div>
        <span class="sp"></span>
        <div class="kpis">${trade ? `<div class="kpi"><div class="n">${trade.received}/${trade.invited}</div><div class="l">Quotes in</div></div>` : `<div class="kpi"><div class="n">${P.progress}%</div><div class="l">Overall</div></div>`}
          <div class="kpi ${P.approvals ? 'hot' : ''}"><div class="n">${trade ? trade.approvals : P.approvals}</div><div class="l">To approve</div></div>
          <div class="kpi ${P.missing ? 'warn' : ''}"><div class="n">${trade ? P.actions.filter(a => a.packageId === trade.id && a.missing && a.status !== 'Done').length : P.missing}</div><div class="l">Missing</div></div></div></div>`;
  }

  function renderProject() {
    const P = S.project;
    const tabs = [['trades', 'Trades & progress', 0], ['actions', 'Actions', P.approvals]];
    const body = S.tab === 'actions'
      ? `<section class="card"><h3>Actions</h3>${actionsTable(P.actions)}</section>`
      : `<section class="card"><h3>Trades</h3>${P.trades.map(tradeRow).join('') || '<div class="empty">No trades yet.</div>'}</section>
         ${team() && P.notes ? `<section class="card"><h3>Internal notes</h3><div class="small" style="white-space:pre-wrap">${esc(P.notes)}</div></section>` : ''}`;
    app.innerHTML = shell(projectHead(P) + `
      <div class="tabs">${tabs.map(([k, l, c]) => `<button class="tab ${S.tab === k ? 'on' : ''}" data-tab="${k}">${l}${c ? '<span class="c">' + c + '</span>' : ''}</button>`).join('')}</div>
      <div class="layout"><div>${body}</div>${chatPanel('')}</div>`);
    bindShell();
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; renderProject(); });
    app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { location.hash = '#/p/' + encodeURIComponent(P.jobNo) + '/t/' + encodeURIComponent(b.dataset.t); });
    bindActions(renderProject);
    bindChat('', renderProject);
  }

  function renderTrade(tid) {
    const P = S.project;
    const t = P.trades.find(x => x.id === tid);
    if (!t) { location.hash = '#/p/' + encodeURIComponent(P.jobNo); return; }
    const rerender = () => renderTrade(tid);
    app.innerHTML = shell(projectHead(P, t) + `
      <div class="layout"><div>
        <section class="card"><div class="row"><h3 style="margin:0">Where ${esc(t.trade.toLowerCase())} is at</h3><span class="sp"></span>${team() && t.status ? '<span class="flag">Sheet status: ' + esc(t.status) + '</span>' : ''}</div>
          ${stepper(t.phase, true)}${gateChips(t)}
          ${t.quotesDue ? '<div class="small muted" style="margin-top:8px">Subbie quotes due ' + fmt(t.quotesDue) + (t.delivered ? ' · delivered ' + fmt(t.delivered) : '') + '</div>' : ''}</section>
        ${team() && window.WQQuotes ? window.WQQuotes.section(t, P) : ''}
        <section class="card"><h3>Actions for ${esc(t.trade.toLowerCase())}</h3>${actionsTable(P.actions, t.id)}</section>
        ${emailTable(t)}
        ${rfqTable(t)}
        <section class="card"><h3>Activity</h3><ul class="tl">${(t.timeline || []).map(e => `<li><span class="d">${fmt(e.at)}</span><span>${esc(e.text)}</span></li>`).join('') || '<li><span></span><span class="muted">Nothing yet.</span></li>'}</ul></section>
      </div>${chatPanel(t.id)}</div>`);
    bindShell();
    bindActions(rerender);
    bindSubs(t);
    if (team() && window.WQQuotes) window.WQQuotes.bind(app, t, P, { api, toast, reload: reloadProject, rerender });
    bindChat(t.id, rerender);
  }

  /* ---------------------------------------------------------------- routing + loading */
  function route() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const m = h.match(/^p\/([^/]+)(?:\/t\/(.+))?$/);
    if (m) return { job: m[1], trade: m[2] || '', tab: 'projects' };
    if (h === 'projects') return { job: '', trade: '', tab: 'projects' };
    if (window.WQOps && window.WQOps.has(h.split('/')[0])) return { job: '', trade: '', tab: h.split('/')[0] }; // e.g. support/SUP-0001 opens one request
    return { job: '', trade: '', tab: team() ? 'summary' : '' };
  }
  async function reloadProject() {
    const r = route();
    if (!r.job) return render();
    const out = await api('p.project', { jobNo: r.job });
    S.project = out.project; S.aiReady = out.aiReady;
    render();
  }
  let lastJob = '';
  async function render() {
    if (!store.get(K.token)) return renderSignIn();
    if (!S.me) return;
    const r = route();
    if (team() && window.WQOps && r.tab && r.tab !== 'projects') {
      lastJob = 'ops';
      app.innerHTML = shell('<div id="opsEl"></div>'); bindShell();
      window.WQOps.render(r.tab, app.querySelector('#opsEl'), { me: S.me, api, demo: DEMO }, toast);
      window.scrollTo(0, 0);
      return;
    }
    if (!r.job) {
      if (!S.projects || lastJob) { lastJob = ''; app.innerHTML = shell('<div class="loading">Loading projects…</div>'); S.projects = await api('p.projects'); }
      return renderProjects();
    }
    if (!S.project || S.project.jobNo !== r.job) {
      app.innerHTML = shell('<div class="loading">Loading project…</div>');
      S.tab = 'trades'; S.thread = team() ? 'Team' : 'Client'; S.composer = ''; S.files = []; S.draftId = '';
      try { const out = await api('p.project', { jobNo: r.job }); S.project = out.project; S.aiReady = out.aiReady; if (team() && S.project.webNew) S.thread = 'Client'; }
      catch (e) { toast(e.message); location.hash = '#/'; return; }
    }
    lastJob = r.job;
    return r.trade ? renderTrade(r.trade) : renderProject();
  }
  async function boot() {
    if (!store.get(K.token)) return renderSignIn();
    try {
      const r = await api('p.me');
      S.me = r.me; signMsg = '';
      S.projects = null;
      await render();
    } catch (e) { store.del(K.token); renderSignIn(e.message); }
  }
  let brWatch = null;
  if (BR && DEMO) {
    const seen = {}; BR.read().forEach(e => { seen[e.id] = 1; });
    brWatch = BR.watch(fresh => {
      const mine = fresh.filter(e => e.from === 'client');
      if (!mine.length || !S.me || !team()) return;
      const e = mine[mine.length - 1];
      if (mine.some(x => x.kind === 'chat')) S.thread = 'Client';
      toast('From ' + (e.name || 'the client') + ' on the website: ' + ({ chat: 'new message', urgent: 'urgent follow-up', scope_ok: 'scope approved', scope_change: 'scope change', answer: 'answered a question', docs: 'new documents' }[e.kind] || 'update') + ' · ' + (e.web || ''));
      const busy = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || S.composer || S.thinking;
      if (busy) return;
      if (route().job) reloadProject().catch(() => {}); else { S.projects = null; render().catch(() => {}); }
    }, seen);
  }
  if (DEMO && /[?&]demo=team/.test(location.search) && !store.get(K.token)) { store.set(K.demoRole, 'team'); store.set(K.token, 'demo-team-' + 'x'.repeat(40)); store.set(K.role, 'team'); }
  window.addEventListener('hashchange', () => { S.composer = ''; S.files = []; render().catch(e => toast(e.message)); });
  boot();
})();
