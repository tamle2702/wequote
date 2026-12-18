/* WeQuote Portal, team side: Documents tab. One place to open WeQuote's Google Workspace files.
   Folders live in the "WeQuote" shared drive on Google Drive. This tab only holds LINKS: who can open a folder is decided by
   Google Drive sharing (shared drive members), never by the portal. Links open in the team member's WeQuote Google account.
   No folder IDs, file names or file contents are kept in this public code. Folder links come from, in order:
     1. LIVE: the backend (Portal.gs "p.docs") lists the shared drive's top folders after Google sign-in. The drive ID is a
        Script property (DOCS_DRIVE_ID), not in this repo.
     2. Links a team member pasted under "Set folder links" (saved in this browser only).
     3. WQ_PORTAL_CONFIG.DOCS in config.js (empty in the repo on purpose).
     4. Otherwise the button opens Google Drive's "Shared drives" page, where the person picks WeQuote. */
(function () {
  'use strict';
  const KEY = 'wqp.docs.v1';
  let H = null, editing = false, live = null, liveErr = '', loading = false, liveFor = '';

  /* The six folders of the WeQuote shared drive (same letters as the Operations Sheet modules A–F). */
  const FOLDERS = [
    { k: 'A', name: 'A - Builders', what: 'Builder clients: company details, signed terms, onboarding.' },
    { k: 'B', name: 'B - Subcontractors', what: 'Subbie details, licences and insurance, price lists, onboarding.' },
    { k: 'C', name: 'C - Jobs and Tenders', what: 'One folder per job: drawings, specs, addenda and the builder\'s tender documents.' },
    { k: 'D', name: 'D - RFQs and Chasing', what: 'RFQ packs sent to subbies and the follow-up record.' },
    { k: 'E', name: 'E - Quote Levelling', what: 'Quotes received and the levelled comparison reports.' },
    { k: 'F', name: 'F - Money and Reporting', what: 'Invoices, expenses and bills, reports.' }
  ];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CFG = () => (window.WQ_PORTAL_CONFIG || {});
  const DOMAIN = () => CFG().TEAM_DOMAIN || 'wequote.com.au';
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private mode */ } };

  /* Only Google Drive folder or shared drive links are accepted, so a pasted link can never send the team somewhere else. */
  function cleanDriveUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    let x;
    try { x = new URL(u); } catch (e) { return null; }
    if (x.protocol !== 'https:' || x.hostname !== 'drive.google.com') return null;
    const m = x.pathname.match(/^\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]{10,})\/?$/);
    return m ? 'https://drive.google.com/drive/folders/' + m[1] : null;
  }

  /* Open as the signed-in WeQuote account (Google's authuser), so it doesn't open in a personal Gmail by mistake. */
  function asMe(url, email) {
    if (!email || email.split('@')[1] !== DOMAIN()) return url;
    return url + (url.indexOf('?') < 0 ? '?' : '&') + 'authuser=' + encodeURIComponent(email);
  }

  const SHARED_HOME = 'https://drive.google.com/drive/shared-drives';
  function linkFor(f) {
    if (live && live.folders) {
      const hit = live.folders.find(x => x.name.toLowerCase() === f.name.toLowerCase()) || live.folders.find(x => x.name.charAt(0).toUpperCase() === f.k);
      if (hit && cleanDriveUrl(hit.url)) return { url: cleanDriveUrl(hit.url), src: 'live' };
    }
    const s = cleanDriveUrl(saved()[f.k]);
    if (s) return { url: s, src: 'browser' };
    const c = cleanDriveUrl(((CFG().DOCS || {}).FOLDERS || {})[f.k]);
    if (c) return { url: c, src: 'config' };
    return { url: SHARED_HOME, src: 'home' };
  }
  function driveHome() {
    if (live && cleanDriveUrl(live.driveUrl)) return cleanDriveUrl(live.driveUrl);
    return cleanDriveUrl(saved().drive) || cleanDriveUrl((CFG().DOCS || {}).SHARED_DRIVE_URL) || SHARED_HOME;
  }

  const I = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICO = {
    folder: I('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    drive: I('<path d="M8 3h8l6 10-4 7H6l-4-7z"/><path d="M8 3l8 17M16 3L6 20M2 13h20"/>'),
    mail: I('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
    cal: I('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
    sheet: I('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>'),
    ext: I('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>')
  };
  const open = (url, label, cls) => `<a class="btn ${cls || 'sm'}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}${ICO.ext}</a>`;

  function view(ctx, helpers) {
    H = helpers;
    const me = (ctx && ctx.me) || {}, email = me.email || '';
    const isTeamAcct = email.split('@')[1] === DOMAIN();
    const demo = !ctx || ctx.demo !== false;

    if (liveFor !== email) { live = null; liveErr = ''; liveFor = email; }   // signed in as someone else: ask again
    if (!demo && ctx.api && !live && !loading && !liveErr) {
      loading = true;
      ctx.api('p.docs').then(r => { live = r; loading = false; if (ctx.refresh) ctx.refresh(); })
        .catch(e => { liveErr = e.message || 'Could not load the folder list.'; loading = false; if (ctx.refresh) ctx.refresh(); });
    }

    const anyHome = FOLDERS.some(f => linkFor(f).src === 'home');
    const apps = [
      ['WeQuote shared drive', driveHome(), ICO.drive],
      ['My Drive', 'https://drive.google.com/drive/my-drive', ICO.folder],
      ['Gmail', 'https://mail.google.com/mail/', ICO.mail],
      ['Calendar', 'https://calendar.google.com/calendar/', ICO.cal],
      ['Sheets', 'https://docs.google.com/spreadsheets/', ICO.sheet]
    ];
    const chooser = 'https://accounts.google.com/AccountChooser?continue=' + encodeURIComponent(SHARED_HOME);

    const acct = `<div class="dacct">
        <span>${isTeamAcct ? `Links open as <b>${esc(email)}</b>` : `Links open in the Google account you're signed in to. Use your <b>@${esc(DOMAIN())}</b> account.`}</span>
        <a class="olink" href="${esc(chooser)}" target="_blank" rel="noopener noreferrer">Use a different Google account</a>
      </div>`;

    const appsCard = H.card('Google Workspace', `<div class="dapps">${apps.map(a => `<a class="dapp" href="${esc(asMe(a[1], email))}" target="_blank" rel="noopener noreferrer">${a[2]}<span>${esc(a[0])}</span></a>`).join('')}</div>`);

    const cards = FOLDERS.map(f => {
      const l = linkFor(f);
      const note = l.src === 'home' ? 'Opens your shared drives. Pick WeQuote, then this folder.' : l.src === 'browser' ? 'Link saved in this browser.' : '';
      return `<section class="ocard dfold">
          <div class="dfold-h"><span class="dico">${ICO.folder}</span><div><h3>${esc(f.name)}</h3><p>${esc(f.what)}</p></div></div>
          <div class="dfold-f">${open(asMe(l.url, email), 'Open in Drive')}${note ? `<span class="tiny">${esc(note)}</span>` : ''}</div>
        </section>`;
    }).join('') + (live && live.folders ? live.folders.filter(x => !FOLDERS.some(f => linkFor(f).url === cleanDriveUrl(x.url)) && cleanDriveUrl(x.url)).map(x => `<section class="ocard dfold">
          <div class="dfold-h"><span class="dico">${ICO.folder}</span><div><h3>${esc(x.name)}</h3><p>Another folder in the WeQuote shared drive.</p></div></div>
          <div class="dfold-f">${open(asMe(cleanDriveUrl(x.url), email), 'Open in Drive')}</div>
        </section>`).join('') : '');

    const editor = editing ? H.card('Set folder links', `
        <p class="small muted" style="margin-top:0">Paste each folder's link from Google Drive (right-click the folder, then Share, then Copy link). Links are saved in this browser only and don't give anyone access.</p>
        <form id="dForm" class="dform">
          <label class="f" for="d_drive">WeQuote shared drive</label><input class="inp sm" id="d_drive" data-dk="drive" value="${esc(saved().drive || '')}" placeholder="https://drive.google.com/drive/folders/…">
          ${FOLDERS.map(f => `<label class="f" for="d_${f.k}">${esc(f.name)}</label><input class="inp sm" id="d_${f.k}" data-dk="${f.k}" value="${esc(saved()[f.k] || '')}" placeholder="https://drive.google.com/drive/folders/…">`).join('')}
          <p class="err" id="dErr" hidden></p>
          <div class="dform-b"><button class="btn sm" type="submit">Save links</button><button class="btn ghost sm" type="button" id="dCancel">Cancel</button><button class="btn ghost sm" type="button" id="dClear">Clear saved links</button></div>
        </form>`) : '';

    const status = !demo && loading ? '<div class="onote">Loading the folder list from Google Drive…</div>'
      : !demo && liveErr ? `<div class="onote">Couldn't load the folder list (${esc(liveErr)}). The buttons below use saved links or your shared drives page.</div>`
      : demo ? '<div class="onote">Demo: no Google Drive connection. Buttons open real Google Drive pages, so you only see what your own Google account can open.</div>' : '';

    const html = H.head('Documents', 'WeQuote\'s files in Google Drive. Each folder opens in Drive, so you see only what your Google account has access to.',
      `<button class="btn ghost sm" id="dEdit">${editing ? 'Close' : 'Set folder links'}</button>`) +
      status + acct + editor + appsCard +
      `<div class="dgrid">${cards}</div>` +
      H.card('Access', `<ul class="otips">
          <li>The portal never grants access. Google Drive does: people need to be members of the WeQuote shared drive, or have the folder shared with them.</li>
          <li>Ask Tam to add you to the shared drive if a folder says "You need access".</li>
          <li>Sign in to Google with your @${esc(DOMAIN())} account. A personal Gmail won't see these folders.</li>
          ${anyHome ? '<li>Some buttons open the shared drives page because no direct link is set yet. Use "Set folder links" to add them in this browser.</li>' : ''}
        </ul>`);

    return {
      html,
      bind(el, re) {
        const b = el.querySelector('#dEdit'); if (b) b.onclick = () => { editing = !editing; re(); };
        const f = el.querySelector('#dForm'); if (!f) return;
        el.querySelector('#dCancel').onclick = () => { editing = false; re(); };
        el.querySelector('#dClear').onclick = () => { keep({}); editing = false; re('Saved links cleared'); };
        f.onsubmit = ev => {
          ev.preventDefault();
          const out = {}, bad = [];
          f.querySelectorAll('[data-dk]').forEach(i => { const v = i.value.trim(); if (!v) return; const c = cleanDriveUrl(v); if (c) out[i.dataset.dk] = c; else bad.push(i.previousElementSibling.textContent); });
          if (bad.length) { const e = el.querySelector('#dErr'); e.textContent = 'These aren\'t Google Drive folder links: ' + bad.join(', ') + '.'; e.hidden = false; return; }
          keep(out); editing = false; re('Folder links saved in this browser');
        };
      }
    };
  }

  window.WQDocs = { view, FOLDERS, cleanDriveUrl };
})();
