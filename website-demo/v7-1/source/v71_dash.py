# Part 3: client dashboard project folders + grouping suggestions, add-a-trade dropdown, folder pick at checkout.
import sys
sys.path.insert(0, '/tmp/w71/src')
from v71_quiz import rep, between

FOLD_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/></svg>'

SUG = r'''<sc-if value="{{ acHasSug }}" hint-placeholder-val="{{ false }}"><div class="acSug">
<div class="acSugI">__SVG__</div>
<div style="flex: 1 1 320px; min-width: 0"><div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .06em">SUGGESTION · KEEP YOUR JOBS TOGETHER</div><div style="font-weight: 800; font-size: 17px; margin: 2px 0">{{ acSugTitle }}</div><div style="font-size: 14px; color: #5A4A49; line-height: 1.5">{{ acSugWhy }}</div></div>
<div style="display: flex; flex-wrap: wrap; gap: 8px"><button class="btn" onClick="{{ acSugYes }}" style="background: #1A1A1A; color: #FFFFFF; min-height: 44px; padding: 10px 18px; font-size: 15px">{{ acSugYesLabel }}</button><button class="btn" onClick="{{ acSugNo }}" style="background: #FFFFFF; color: #1A1A1A; border: 1.5px solid #E6D3D2; min-height: 44px; padding: 10px 18px; font-size: 15px">Not now</button></div>
</div></sc-if>
'''.replace('__SVG__', FOLD_SVG.replace('width="16" height="16"', 'width="24" height="24"'))

FOLDBAR = r'''<div class="acFold">
<sc-for list="{{ acFoldChips }}" as="f" hint-placeholder-count="3"><button class="acFoldC" onClick="{{ f.pick }}" aria-pressed="{{ f.on }}" style="background: {{ f.bg }}; color: {{ f.fg }}; border-color: {{ f.bd }}"><sc-if value="{{ f.isF }}" hint-placeholder-val="{{ false }}">__SVG__</sc-if>{{ f.name }}<span style="opacity: .65">{{ f.n }}</span></button></sc-for>
<button class="acFoldC" onClick="{{ acFoldNewOpen }}" style="background: #FFFFFF; color: #E8262C; border-color: #F1C9C8; border-style: dashed">+ New folder</button>
</div>
<sc-if value="{{ acFoldNaming }}" hint-placeholder-val="{{ false }}"><div class="acFoldForm"><label class="acLab" for="acFn" style="width: 100%">{{ acFoldFormLabel }}</label><input id="acFn" class="pgIn2" placeholder="e.g. Richmond office, Level 3" value="{{ acFoldName }}" onInput="{{ setAcFoldName }}" style="flex: 1 1 240px"><button class="btn" onClick="{{ acFoldCreate }}" style="background: #E8262C; color: #FFFFFF; min-height: 46px; padding: 10px 18px; font-size: 15px">Create folder</button><button class="acLink" onClick="{{ acFoldCancel }}">Cancel</button></div></sc-if>
<sc-if value="{{ acFoldIsOne }}" hint-placeholder-val="{{ false }}"><div class="acFoldInfo"><span>{{ acFoldInfo }}</span><button class="acLink" onClick="{{ acFoldRemove }}">Remove folder</button></div></sc-if>
<sc-if value="{{ acFoldEmpty }}" hint-placeholder-val="{{ false }}"><div style="padding: 18px 20px; color: #7A6463; font-size: 14.5px">Nothing in this folder yet. Use “Move to” on any project to put it here.</div></sc-if>
'''.replace('__SVG__', FOLD_SVG)

HEAD_OLD = '<sc-if value="{{ r.isHead }}" hint-placeholder-val="{{ true }}"><div class="acProjHead"><div><div class="acMono" style="font-size: 12px; color: #E8262C">{{ r.id }}</div><div style="font-weight: 800; font-size: 18px">{{ r.name }}</div></div><div style="font-size: 13px; color: #7A6463; font-weight: 600">{{ r.site }}</div></div></sc-if>'
HEAD_NEW = ('<sc-if value="{{ r.isHead }}" hint-placeholder-val="{{ true }}"><div class="acProjHead"><div style="min-width: 0"><div class="acMono" style="font-size: 12px; color: #E8262C">{{ r.id }}<sc-if value="{{ r.hasF }}" hint-placeholder-val="{{ false }}"><span class="acFTag">' + FOLD_SVG.replace('16', '12') + '{{ r.fName }}</span></sc-if></div><div style="font-weight: 800; font-size: 18px">{{ r.name }}</div><div style="font-size: 13px; color: #7A6463; font-weight: 600">{{ r.site }}</div></div>'
            '<label class="acMoveL"><span>Move to</span><select class="acMove" value="{{ r.fv }}" onChange="{{ r.move }}" aria-label="{{ r.moveLabel }}"><sc-for list="{{ r.opts }}" as="o" hint-placeholder-count="3"><option value="{{ o.v }}">{{ o.l }}</option></sc-for></select></label></div></sc-if>')

BUY_OLD = '<div class="acLab">Trade</div><div class="acChips" style="margin-bottom: 14px"><sc-for list="{{ acBuyTrades }}" as="t" hint-placeholder-count="4"><button class="acChip" onClick="{{ t.pick }}" style="background: {{ t.bg }}; color: {{ t.fg }}; border-color: {{ t.bd }}">{{ t.label }}</button></sc-for></div>'
BUY_NEW = ('<label class="acLab" for="acBt">Trade</label><select id="acBt" class="pgIn2 acSel" value="{{ acBuyTradeVal }}" onChange="{{ acBuyTradeSel }}" style="margin-bottom: 6px"><option value="">Choose from {{ acBuyCount }} trades…</option>'
           '<sc-for list="{{ acBuyGroups }}" as="g" hint-placeholder-count="3"><optgroup label="{{ g.name }}"><sc-for list="{{ g.items }}" as="t" hint-placeholder-count="4"><option value="{{ t.code }}">{{ t.label }}</option></sc-for></optgroup></sc-for></select>'
           '<div style="font-size: 12.5px; color: #7A6463; margin-bottom: 14px">Specialist trade not listed (asbestos, lifts, facades)? Send it as a message on the project and we’ll price it.</div>')

RESULT_FOLDER = r'''<sc-if value="{{ qfShow }}" hint-placeholder-val="{{ false }}"><div class="qfBox">
<div style="display: flex; gap: 10px; align-items: center; font-weight: 800; font-size: 16px">__SVG__ File this job in your dashboard</div>
<div style="font-size: 14px; color: #5A4A49; margin: 4px 0 10px; line-height: 1.5">{{ qfHint }}</div>
<select class="pgIn2 acSel" value="{{ qfVal }}" onChange="{{ qfSet }}" aria-label="Folder for this job"><sc-for list="{{ qfOpts }}" as="o" hint-placeholder-count="3"><option value="{{ o.v }}">{{ o.l }}</option></sc-for></select>
</div></sc-if>
'''.replace('__SVG__', FOLD_SVG.replace('16', '20'))

CSS = r'''<style>
.acSug{display:flex;flex-wrap:wrap;gap:14px;align-items:center;background:#FFFFFF;border:2px solid #1A1A1A;border-radius:22px;padding:16px 18px;margin-bottom:16px;box-shadow:6px 6px 0 #FFE9E8}.acSugI{width:48px;height:48px;border-radius:14px;background:#FFE9E8;color:#E8262C;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.acFold{display:flex;gap:8px;overflow-x:auto;padding:12px 20px 4px;scrollbar-width:thin}.acFoldC{cursor:pointer;flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;border:1.5px solid;border-radius:999px;padding:8px 14px;font:700 14px var(--fb),sans-serif;min-height:40px;white-space:nowrap}
.acFoldForm{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 20px 4px}.acFoldForm .pgIn2{margin:0}
.acFoldInfo{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;margin:8px 20px 0;padding:10px 14px;background:#FFF6F5;border-radius:12px;font-size:13.5px;color:#5A4A49;font-weight:600}
.acProjHead{display:flex !important;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.acFTag{display:inline-flex;align-items:center;gap:4px;margin-left:8px;background:#FFE9E8;color:#B3141A;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:800;vertical-align:1px}
.acMoveL{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:#8A7473}.acMove{cursor:pointer;border:1.5px solid #E6D3D2;border-radius:12px;background:#FFFFFF;font:700 13.5px var(--fb),sans-serif;color:#1A1A1A;padding:8px 10px;min-height:40px;max-width:220px}
.acSel{cursor:pointer;appearance:auto;font-weight:700}
.qfBox{background:#FFFFFF;border:1.5px solid #F1DAD9;border-radius:20px;padding:16px 18px;margin:0 0 18px}
@media (max-width:760px){.acMoveL{width:100%}.acMove{flex:1;max-width:none}.acFold{padding:12px 14px 4px}.acFoldForm{padding:10px 14px 4px}.acFoldInfo{margin:8px 14px 0}}
</style>
'''

SAMPLE_0047 = r'''      { id: 'WQ-2026-0047', name: 'Office fit-out, Level 3 · services', site: 'Richmond VIC', trades: [
        { code: 'ELEC', name: 'Electrical & lighting', phase: 3, invited: 5, quotes: 1, closes: 'Tue 22 Dec, 12 pm', scopeOk: true, ch: [5, 5, 3, 1],
          scope: sc('E-001 to E-104, lighting schedule LS-01', 'Supply and install, incl. emergency lighting', 'Data cabling (separate trade), base building switchboard', 'Rev B, 7 Dec'),
          msgs: [{ who: 'wq', text: 'RFQ emailed to 5 registered electrical contractors, each with a link to our online quote form.', meta: 'Wed 9 Dec · email + online form' }, { who: 'wq', text: '1 quote in. Reminders sent to the other 4.', meta: 'Fri 11 Dec · email' }] },
        { code: 'MECH', name: 'Mechanical & air conditioning', phase: 2, invited: 4, quotes: 0, closes: 'Tue 22 Dec, 12 pm', scopeOk: true, ch: [4, 4, 0, 0],
          scope: sc('M-001 to M-103, mechanical spec M-SP-01', 'Supply and install, incl. commissioning', 'Base building plant, BMS head end', 'Rev B, 7 Dec'),
          msgs: [{ who: 'wq', text: 'RFQ emailed to 4 mechanical contractors with the online quote form.', meta: 'Fri 11 Dec · email + online form' }] }] },
'''

FOLDER_METHODS = r'''
  acTok(p) { const STOP = ['level', 'vic', 'the', 'and', 'job', 'new', 'services', 'stage', 'works', 'sample', 'booked', 'just', 'your', 'tender', 'know', 'don']; return ((p.name || '') + ' ' + (p.site && p.site !== 'Just booked' ? p.site : '')).toLowerCase().replace(/fit-out|fit out/g, 'fitout').split(/[^a-z0-9]+/).filter((w) => w.length > 2 && STOP.indexOf(w) < 0 && !/^\d/.test(w)); }
  acSimilar(a, b) { const ta = this.acTok(a), tb = this.acTok(b); let n = 0; ta.forEach((w) => { if (tb.indexOf(w) >= 0) n++; }); if (a.site && a.site === b.site && a.site !== 'Just booked') n += 2; return n; }
  acFolderFor(name) { const s = this.state, ps = s.acProjects || [], fs = s.acFolders || []; const probe = { name: name, site: '' }; let best = null, sc = 0; ps.forEach((p) => { if (!p.folder) return; const n = this.acSimilar(probe, p); if (n > sc) { sc = n; best = p.folder; } }); return sc >= 1 && fs.some((f) => f.id === best) ? best : ''; }
  folderPickVals() {
    const s = this.state, fs = s.acFolders || [], logged = !!s.acUser, jobName = (s.ptype || 'Your tender'), sug = logged ? this.acFolderFor(jobName) : '';
    const val = s.payFolder != null ? s.payFolder : sug, sf = fs.find((f) => f.id === sug);
    return { qfShow: logged && !s.notSure, qfVal: val, qfSet: (e) => this.setState({ payFolder: e.target.value }),
      qfHint: sf ? 'Looks like it belongs with your “' + sf.name + '” jobs, so we’ve picked that folder. Change it if not.' : 'You’re signed in, so this job lands on your dashboard after payment. Put it in a folder to keep each project’s packages together.',
      qfOpts: [{ v: '', l: 'Don’t file it yet' }].concat(fs.map((f) => ({ v: f.id, l: (f.id === sug ? 'Suggested: ' : '') + f.name }))).concat([{ v: '__new', l: '+ New folder for this job' }]) };
  }
'''

def patch(src):
    # sample data: third project bought separately on the same site + a folder for Box Hill
    src = rep(src, "      { id: 'WQ-2026-0031', name: 'Medical centre', site: 'Box Hill VIC', trades: [", SAMPLE_0047 + "      { id: 'WQ-2026-0031', name: 'Medical centre', site: 'Box Hill VIC', folder: 'F1', trades: [")
    src = rep(src, "    const loginDemo = (via, email) => login(demoUser(via, email), { acProjects: this.acSample(), acCredits: 0,",
              "    const loginDemo = (via, email) => login(demoUser(via, email), { acProjects: this.acSample(), acFolders: [{ id: 'F1', name: 'Box Hill medical centre' }], acFolder: 'all', acSugHide: [], acCredits: 0,")
    src = rep(src, "acReceipts: [{ what: 'Office fit-out, Level 3 · 3 trades', no: 'RC-104233', date: 'Fri 4 Dec 2026', amt: '$750.00' },",
              "acReceipts: [{ what: 'Office fit-out, Level 3 · services · 2 trades', no: 'RC-104311', date: 'Tue 8 Dec 2026', amt: '$790.00' }, { what: 'Office fit-out, Level 3 · 3 trades', no: 'RC-104233', date: 'Fri 4 Dec 2026', amt: '$750.00' },")
    # rows: folder filter + head fields
    src = rep(src, "    projects.forEach((p, pi) => {\n      rows.push({ isHead: true, isTrade: false, id: p.id, name: p.name, site: p.site });\n      p.trades.forEach((t, ti) => {",
              "    const folders = s.acFolders || [], fsel = s.acFolder || 'all';\n"
              "    const moveTo = (pi, v) => { if (v === '__new') return this.setState({ acFoldNaming: true, acFoldFor: pi, acFoldName: projects[pi].name.replace(/ · .*$/, '') + (projects[pi].site && projects[pi].site !== 'Just booked' ? ', ' + projects[pi].site.replace(/ VIC$/, '') : '') });\n"
              "      const ps = projects.map((p, i) => (i === pi ? Object.assign({}, p, { folder: v || null }) : p)); const f = folders.find((x) => x.id === v); this.setState({ acProjects: ps }); this.acFlash(f ? 'Moved to ' + f.name : 'Taken out of the folder'); };\n"
              "    let shown = 0;\n"
              "    projects.forEach((p, pi) => {\n      const showP = fsel === 'all' || (fsel === 'none' ? !p.folder : p.folder === fsel); if (showP) shown++;\n      const pf = folders.find((f) => f.id === p.folder);\n"
              "      if (showP) rows.push({ isHead: true, isTrade: false, id: p.id, name: p.name, site: p.site, hasF: !!pf && fsel === 'all', fName: pf ? pf.name : '', fv: pf ? pf.id : '', moveLabel: 'Move ' + p.id + ' to a folder', move: (e) => moveTo(pi, e.target.value),\n"
              "        opts: [{ v: '', l: 'No folder' }].concat(folders.map((f) => ({ v: f.id, l: f.name }))).concat([{ v: '__new', l: '+ New folder…' }]) });\n      p.trades.forEach((t, ti) => {")
    src = rep(src, "        rows.push({ isHead: false, isTrade: true, code: t.code,", "        if (showP) rows.push({ isHead: false, isTrade: true, code: t.code,")
    # suggestion + folder chip values: inserted right after the rows loop (before trade detail)
    src = rep(src, "    // trade detail\n", r'''    // folders + grouping suggestion (V7.1)
    const hide = s.acSugHide || []; let sug = null;
    for (let i = 0; i < projects.length && !sug; i++) for (let j = i + 1; j < projects.length && !sug; j++) {
      const a = projects[i], b = projects[j]; if (a.folder && a.folder === b.folder) continue;
      const key = [a.id, b.id].sort().join('|'); if (hide.indexOf(key) >= 0 || this.acSimilar(a, b) < 2) continue;
      const fa = folders.find((f) => f.id === a.folder), fb = folders.find((f) => f.id === b.folder), sameSite = a.site === b.site && a.site !== 'Just booked';
      if (fa || fb) { const F = fa || fb, mv = fa ? j : i, other = projects[mv];
        sug = { key: key, title: 'Move ' + other.id + ' into “' + F.name + '”?', why: other.name + ' looks like part of the same project' + (sameSite ? ' (same site, ' + a.site + ')' : '') + '.', yesLabel: 'Move it', yes: () => { moveTo(mv, F.id); } };
      } else { const nm = a.name.replace(/ · .*$/, '') + (sameSite ? ', ' + a.site.replace(/ VIC$/, '') : '');
        sug = { key: key, title: 'Put ' + a.id + ' and ' + b.id + ' in one folder?', why: 'You booked them as separate packages, but they look like the same project' + (sameSite ? ' at ' + a.site : '') + '. A folder keeps every trade for that job in one place.', yesLabel: 'Create “' + nm + '” folder',
          yes: () => { const id = 'F' + Date.now(); const ps = projects.map((p, k) => (k === i || k === j ? Object.assign({}, p, { folder: id }) : p)); this.setState({ acProjects: ps, acFolders: folders.concat([{ id: id, name: nm }]) }); this.acFlash('Folder created: ' + nm); } };
      }
    }
    const fChip = (id, name, n, isF) => { const o = fsel === id; return { name: name, n: n, isF: isF, on: o, bg: o ? '#1A1A1A' : '#FFFFFF', fg: o ? '#FFFFFF' : '#1A1A1A', bd: o ? '#1A1A1A' : '#EBD3D2', pick: () => this.setState({ acFolder: id, acFoldNaming: false }) }; };
    const nNone = projects.filter((p) => !p.folder).length, curF = folders.find((f) => f.id === fsel);
    const foldVals = {
      acHasSug: !!sug, acSugTitle: sug ? sug.title : '', acSugWhy: sug ? sug.why : '', acSugYesLabel: sug ? sug.yesLabel : '', acSugYes: sug ? sug.yes : () => {}, acSugNo: () => this.setState({ acSugHide: hide.concat(sug ? [sug.key] : []) }),
      acFoldChips: [fChip('all', 'All projects', projects.length, false)].concat(folders.map((f) => fChip(f.id, f.name, projects.filter((p) => p.folder === f.id).length, true))).concat(nNone && folders.length ? [fChip('none', 'Not in a folder', nNone, false)] : []),
      acFoldNewOpen: () => this.setState({ acFoldNaming: true, acFoldFor: null, acFoldName: '' }), acFoldNaming: !!s.acFoldNaming, acFoldName: s.acFoldName || '', setAcFoldName: (e) => this.setState({ acFoldName: e.target.value }),
      acFoldFormLabel: s.acFoldFor != null && projects[s.acFoldFor] ? 'New folder for ' + projects[s.acFoldFor].id : 'Name your folder (one per project works best)',
      acFoldCancel: () => this.setState({ acFoldNaming: false, acFoldFor: null }),
      acFoldCreate: () => { const nm = (s.acFoldName || '').trim(); if (!nm) return this.acFlash('Give the folder a name'); const id = 'F' + Date.now(); const ps = s.acFoldFor != null ? projects.map((p, k) => (k === s.acFoldFor ? Object.assign({}, p, { folder: id }) : p)) : projects;
        this.setState({ acFolders: folders.concat([{ id: id, name: nm }]), acProjects: ps, acFoldNaming: false, acFoldFor: null, acFolder: s.acFoldFor != null ? fsel : id }); this.acFlash(s.acFoldFor != null ? 'Moved to ' + nm : 'Folder created: ' + nm); },
      acFoldIsOne: !!curF, acFoldInfo: curF ? curF.name + ' · ' + shown + (shown === 1 ? ' project' : ' projects') : '', acFoldEmpty: !!curF && shown === 0,
      acFoldRemove: () => { if (!curF) return; this.setState({ acFolders: folders.filter((f) => f.id !== curF.id), acProjects: projects.map((p) => (p.folder === curF.id ? Object.assign({}, p, { folder: null }) : p)), acFolder: 'all' }); this.acFlash('Folder removed. Its projects are still under All projects.'); }
    };

    // trade detail
''')
    src = rep(src, "    return {\n      isAcct: s.screen === 'acct',", "    return Object.assign(foldVals, {\n      isAcct: s.screen === 'acct',")
    # close acctVals return: find the end of acctVals object -> the method ends with "    };\n  }\n" right before next method; locate by unique following text
    i = src.index("      isAcct: s.screen === 'acct',"); j = src.index("\n    };\n  }\n", i)
    src = src[:j] + "\n    });\n  }\n" + src[j + len("\n    };\n  }\n"):]
    # markup: suggestion above stats, folder bar in projects card, head rows
    src = rep(src, '<sc-if value="{{ acNoTrade }}" hint-placeholder-val="{{ true }}">\n<div class="acStats">', '<sc-if value="{{ acNoTrade }}" hint-placeholder-val="{{ true }}">\n' + SUG + '<div class="acStats">')
    src = rep(src, '<div style="font-size: 12.5px; color: #8A7473; font-weight: 700">Received → Your approval → Out to subbies → Chasing → Comparing → Done</div></div>\n',
              '<div style="font-size: 12.5px; color: #8A7473; font-weight: 700">Received → Your approval → Out to subbies → Chasing → Comparing → Done</div></div>\n' + FOLDBAR)
    src = rep(src, HEAD_OLD, HEAD_NEW)
    # buy: trade dropdown
    src = rep(src, BUY_OLD, BUY_NEW)
    src = rep(src, "    const addable = TRADES.filter((t) => have.indexOf(t.code) < 0 && t.code !== 'CONREC');", "    const addable = TRADES.filter((t) => have.indexOf(t.code) < 0 && t.code !== 'CONREC' && !t.req);")
    src = rep(src, "    const n295 = BP ? BP.trades.filter((t) => { const x = TRADES.find((y) => y.code === t.code); return !x || x.base === 295; }).length : 0;\n    const addPrice = pick ? (pick.base === 295 && n295 + 1 >= 3 ? 250 : pick.base) : null;",
              "    const n295 = BP ? BP.trades.filter((t) => { const x = TRADES.find((y) => y.code === t.code); return !x || !x.req; }).length : 0;\n    const addPrice = pick ? TDISC(pick, n295 + 1 >= 3) : null;\n"
              "    const buyGroups = TCATS.map((c) => ({ name: c.name, items: addable.filter((t) => t.cat === c.id).map((t) => ({ code: t.code, label: t.name + ' · $' + TDISC(t, n295 + 1 >= 3) })) })).filter((g) => g.items.length);")
    # expose dropdown values next to existing acBuyTrades key
    k = src.index('acBuyTrades:')
    src = src[:k] + "acBuyGroups: buyGroups, acBuyCount: addable.length, acBuyTradeVal: pick ? pick.code : '', acBuyTradeSel: (e) => this.setState({ acBuyTrade: e.target.value || null, acErr: '' }), " + src[k:]
    # checkout: file into folder
    src = rep(src, "    else { projects = [this.acNewProject(this.payJob())].concat(projects); toast = 'New project added'; }",
              "    else { const np = this.acNewProject(this.payJob()); const fid = s.payFolder != null ? s.payFolder : this.acFolderFor(s.ptype || ''); let fs2 = s.acFolders || [];\n"
              "      if (fid === '__new') { const id = 'F' + Date.now(); fs2 = fs2.concat([{ id: id, name: np.name }]); np.folder = id; } else if (fid) np.folder = fid;\n"
              "      projects = [np].concat(projects); toast = np.folder ? 'New project added to ' + ((fs2.find((f) => f.id === np.folder) || {}).name || 'your folder') : 'New project added'; this.setState({ acFolders: fs2, payFolder: null }); }")
    src = rep(src, '<h1 class="h" style="font-size: 44px; line-height: 1.02; margin: 0 0 22px">{{ resultTitle }}</h1>\n',
              '<h1 class="h" style="font-size: 44px; line-height: 1.02; margin: 0 0 22px">{{ resultTitle }}</h1>\n' + RESULT_FOLDER)
    src = rep(src, "  acFlash(t) {", FOLDER_METHODS.lstrip('\n') + "  acFlash(t) {")
    src = rep(src, "    const home = Object.assign(this.homeVals(), this.tradeVals(), this.trPageVals());\n", "    const home = Object.assign(this.homeVals(), this.tradeVals(), this.trPageVals(), this.folderPickVals());\n")
    src = rep(src, '</helmet>', CSS + '</helmet>')
    src = rep(src, '$250 each for 3+ trades on one tender. Clean $195.', '$250 each for 3+ trades on one tender. Services $395. Clean from $195. 55 trades to pick from.')
    return src

if __name__ == '__main__':
    s = open(sys.argv[1], encoding='utf-8').read()
    open(sys.argv[2], 'w', encoding='utf-8').write(patch(s))
    print('dash ok')
