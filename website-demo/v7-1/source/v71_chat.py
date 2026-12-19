# V7.1 part 4 (15 Dec 2026, Tam's comment on the scope card):
#  1. Client documents on a trade: add files or a link on the "Check the scope" card (and on "Scope sent to subbies" afterwards).
#  2. Project chat with WeQuote: one conversation per project, both sides can attach files or links. Demo auto-reply.
# Usage: python3 -I v71_chat.py IN.dc.html OUT.dc.html   (anchor-based, refuses to run twice)
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()
MARK = '/* V71CHAT */'
if MARK in h:
    sys.exit('already patched')


def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        sys.exit('anchor found %d times (want %d): %r' % (n, count, old[:90]))
    h = h.replace(old, new)


CSS = MARK + '''
.acDoc{display:inline-flex;align-items:center;gap:8px;max-width:100%;border:1.5px solid #E6D3D2;background:#fff;border-radius:12px;padding:7px 8px 7px 10px;font-size:13.5px;font-weight:700;margin:6px 6px 0 0}
.acDoc b{font:700 10.5px 'JetBrains Mono',monospace;background:#1A1A1A;color:#fff;border-radius:4px;padding:2px 5px;flex:0 0 auto}
.acDoc a,.acDoc span.n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;color:#1A1A1A}
.acDoc a{color:#B3141A;text-decoration:underline}
.acDoc i{font-style:normal;font-weight:600;font-size:12px;color:#8A7473;white-space:nowrap}
.acDoc button{border:0;background:#FBF1F0;border-radius:50%;width:24px;height:24px;cursor:pointer;font-weight:800;flex:0 0 auto}
.acChatC{border-color:#1A1A1A}
.acOnline{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#1C7C3C;white-space:nowrap}
.acOnline i{width:8px;height:8px;border-radius:50%;background:#1C7C3C;display:inline-block}
.acChatList{display:flex;flex-direction:column-reverse;max-height:440px;overflow-y:auto;padding:4px 2px 6px;margin:6px 0}
.acChatIn{display:flex;flex-direction:column;gap:10px}
.acChatList .acBub{max-width:90%;font-size:14.5px}
.acTyping{align-self:flex-start;background:#FFE9E8;border-radius:16px;padding:9px 14px;font-size:13px;font-weight:700;color:#B3141A}
.acChatBox{border:1.5px solid #1A1A1A;border-radius:18px;padding:10px 12px;background:#fff}
.acChatBox .acTool{min-height:38px;padding:7px 12px;font-size:13.5px}
.acChatBtn{display:inline-flex;align-items:center;gap:6px;border:1.5px solid #1A1A1A;background:#fff;color:#1A1A1A;border-radius:999px;padding:7px 12px;font:800 13px var(--fb),sans-serif;cursor:pointer;min-height:38px;white-space:nowrap}
.acChatBtn span{background:#E8262C;color:#fff;border-radius:999px;font-size:11px;padding:1px 7px}
'''
rep('.acDoc', '.acDoc', 0)  # sanity: class names unused so far
rep('.acProjHead.first{border-top:0}', '.acProjHead.first{border-top:0}\n' + CSS)

# ---------- documents block (scope card + scope-sent card) ----------
DOCS = '''<div style="margin-top: 16px; border-top: 1.5px dashed #F1DAD9; padding-top: 14px">
<div class="acLab" style="margin: 0 0 2px">{{ acDocsTitle }}</div>
<div style="font-size: 13px; color: #7A6463; line-height: 1.5">{{ acDocsHint }}</div>
<div><sc-for list="{{ acDocs }}" as="d" hint-placeholder-count="2"><span class="acDoc"><b>{{ d.tag }}</b><sc-if value="{{ d.isLink }}" hint-placeholder-val="{{ false }}"><a href="{{ d.href }}" target="_blank" rel="noopener noreferrer">{{ d.name }}</a></sc-if><sc-if value="{{ d.isFile }}" hint-placeholder-val="{{ true }}"><span class="n">{{ d.name }}</span></sc-if><i>{{ d.meta }}</i><sc-if value="{{ d.canRemove }}" hint-placeholder-val="{{ true }}"><button onClick="{{ d.remove }}" aria-label="{{ d.removeLabel }}">×</button></sc-if></span></sc-for></div>
<div class="acTools" style="margin-top: 10px"><label class="acTool" style="cursor: pointer"><input type="file" multiple onChange="{{ acDocAdd }}" style="display: none">📎 Add files</label><button class="acTool" onClick="{{ acDocLinkToggle }}">🔗 Add a link</button></div>
<sc-if value="{{ acDocLinkOpen }}" hint-placeholder-val="{{ false }}"><div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px"><input class="pgIn2" type="url" aria-label="Link to your documents" placeholder="Paste a Dropbox, Google Drive or OneDrive link" value="{{ acDocLink }}" onInput="{{ setAcDocLink }}" style="flex: 1 1 220px"><button class="btn" onClick="{{ acDocLinkAdd }}" style="background: #1A1A1A; color: #FFFFFF; min-height: 46px; padding: 10px 16px; font-size: 15px">Add link</button></div></sc-if>
</div>
'''
rep('''<sc-if value="{{ acScopeEditing }}" hint-placeholder-val="{{ false }}"><label class="acLab" style="margin-top: 14px">What should change?</label>''',
    DOCS + '''<sc-if value="{{ acScopeEditing }}" hint-placeholder-val="{{ false }}"><label class="acLab" style="margin-top: 14px">What should change?</label>''')
rep('''<div style="font-size: 12.5px; color: #8A7473; margin-top: 10px">Need a change now? Send it as a message and we'll issue an addendum to every subbie.</div>''',
    '''<div style="font-size: 12.5px; color: #8A7473; margin-top: 10px">Need a change now? Send it as a message and we'll issue an addendum to every subbie.</div>''' + DOCS)

# ---------- project chat card (top of right column on the trade page) ----------
CHAT = '''<div class="card acChatC" id="acChat" style="padding: 20px; margin-bottom: 16px">
<div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap"><h2 class="h" style="font-size: 22px; margin: 0">Project chat</h2><span class="acOnline"><i></i>{{ acChatStatus }}</span></div>
<div style="font-size: 13px; color: #7A6463; margin: 4px 0 4px; line-height: 1.5">{{ acChatSub }}</div>
<div class="acChatList"><div class="acChatIn" aria-live="polite">
<sc-if value="{{ acChatNone }}" hint-placeholder-val="{{ false }}"><div style="font-size: 14px; color: #7A6463; padding: 10px 0">No messages yet. Ask us anything about this project, or send us documents.</div></sc-if>
<sc-for list="{{ acChat }}" as="c" hint-placeholder-count="3"><div class="acMsg" style="justify-content: {{ c.align }}"><div class="acBub" style="background: {{ c.bg }}; color: {{ c.fg }}"><div class="acBubL" style="color: {{ c.lc }}">{{ c.label }}</div><sc-if value="{{ c.hasText }}" hint-placeholder-val="{{ true }}"><div style="white-space: pre-wrap">{{ c.text }}</div></sc-if><sc-if value="{{ c.hasAtt }}" hint-placeholder-val="{{ false }}"><div style="font-size: 13px; font-weight: 700; margin-top: 6px">{{ c.att }}</div></sc-if><div class="acBubM">{{ c.meta }}</div></div></div></sc-for>
<sc-if value="{{ acChatTyping }}" hint-placeholder-val="{{ false }}"><div class="acTyping">Tam is typing…</div></sc-if>
</div></div>
<div class="acChatBox">
<textarea class="pgIn2" rows="2" aria-label="Message WeQuote" placeholder="Message WeQuote…" value="{{ acChatTxt }}" onInput="{{ setAcChatTxt }}" style="border: 0; padding: 4px 2px"></textarea>
<sc-for list="{{ acChatAtts }}" as="a" hint-placeholder-count="0"><span class="acAtt">{{ a.label }}<button onClick="{{ a.remove }}" aria-label="Remove">×</button></span></sc-for>
<sc-if value="{{ acChatLinkOpen }}" hint-placeholder-val="{{ false }}"><div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px"><input class="pgIn2" type="url" aria-label="Link to attach" placeholder="Paste a link (Dropbox, Drive, OneDrive…)" value="{{ acChatLink }}" onInput="{{ setAcChatLink }}" style="flex: 1 1 180px"><button class="acTool" onClick="{{ acChatLinkAdd }}">Add</button></div></sc-if>
<div class="acTools" style="margin-top: 8px"><label class="acTool" style="cursor: pointer"><input type="file" multiple onChange="{{ acChatFiles }}" style="display: none">📎 File</label><button class="acTool" onClick="{{ acChatLinkToggle }}">🔗 Link</button><button class="btn" onClick="{{ acChatSend }}" style="background: #1A1A1A; color: #FFFFFF; margin-left: auto; min-height: 42px; padding: 9px 18px; font-size: 15px">Send</button></div>
</div>
<div class="acFine" style="margin-top: 8px">{{ acChatFine }}</div>
</div>
'''
rep('''<div>
<div class="card" style="padding: 20px">
<div class="acKV">''', '''<div>
''' + CHAT + '''<div class="card" style="padding: 20px">
<div class="acKV">''')

# ---------- "Chat" button on each project header in the dashboard list ----------
rep('''<label class="acMoveL"><span>Move to</span>''',
    '''<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap"><button class="acChatBtn" onClick="{{ r.chat }}" aria-label="{{ r.chatLabel }}">💬 Project chat<sc-if value="{{ r.chatNew }}" hint-placeholder-val="{{ false }}"><span>{{ r.chatN }}</span></sc-if></button><label class="acMoveL"><span>Move to</span>''')
rep('''</select></label></div></sc-if>''', '''</select></label></div></div></sc-if>''')

# ---------- sample data ----------
rep('''      { id: 'WQ-2026-0042', name: 'Office fit-out, Level 3', site: 'Richmond VIC', trades: [''',
    '''      { id: 'WQ-2026-0042', name: 'Office fit-out, Level 3', site: 'Richmond VIC', chat: [
          { who: 'you', text: 'Hi, the landlord’s fit-out guide is attached. Painters and plasterers should see the after-hours rules on page 6.', files: [{ name: 'Landlord fit-out guide.pdf' }], meta: 'Mon 7 Dec, 10:12 am' },
          { who: 'wq', text: 'Thanks, saved to the project. We’ll attach it to the painting and plasterboard RFQs and point subbies to page 6.', meta: 'Mon 7 Dec, 10:40 am' },
          { who: 'you', text: 'Site walk is Thursday 8 am if any subbie wants to come. Photos of the ceilings here:', files: [{ name: 'Site photos (Dropbox)', link: 'https://www.dropbox.com/' }], meta: 'Wed 9 Dec, 4:05 pm' },
          { who: 'wq', text: 'Got it. We’ve told all invited subbies about the 8 am site walk and shared the photo link with them.', meta: 'Wed 9 Dec, 4:31 pm' }], trades: [''')
rep('''      { id: 'WQ-2026-0031', name: 'Medical centre', site: 'Box Hill VIC', folder: 'F1', trades: [''',
    '''      { id: 'WQ-2026-0031', name: 'Medical centre', site: 'Box Hill VIC', folder: 'F1', chat: [
          { who: 'wq', text: 'Your tiling report is ready on the trade page, with all three original quotes attached. Happy to talk it through.', meta: 'Fri 4 Dec, 5:10 pm' }], trades: [''')
# PLAST (scope waiting) gets one document already
rep('''        { code: 'PLAST', name: 'Plasterboard & ceilings', phase: 1, invited: 0, quotes: 0, closes: 'Fri 18 Dec, 2 pm', scopeOk: false, ch: [0, 0, 0, 0],''',
    '''        { code: 'PLAST', name: 'Plasterboard & ceilings', phase: 1, invited: 0, quotes: 0, closes: 'Fri 18 Dec, 2 pm', scopeOk: false, ch: [0, 0, 0, 0], docs: [{ name: 'RCP mark-ups, Level 3.pdf', meta: 'Fri 11 Dec' }],''')

# ---------- dashboard rows: chat button ----------
rep('''      if (showP) rows.push({ isHead: true, isTrade: false, id: p.id, name: p.name, site: p.site,''',
    '''      if (showP) rows.push({ isHead: true, isTrade: false, chat: openChat(pi), chatLabel: 'Project chat with WeQuote about ' + p.id, chatN: (p.chat || []).filter((m) => m.who === 'wq' && m.unread).length, chatNew: (p.chat || []).some((m) => m.who === 'wq' && m.unread), id: p.id, name: p.name, site: p.site,''')
rep('''    let shown = 0;
    projects.forEach((p, pi) => {''',
    '''    const openChat = (pi) => () => { const ps = projects.map((p, i) => (i !== pi ? p : Object.assign({}, p, { chat: (p.chat || []).map((m) => (m.unread ? Object.assign({}, m, { unread: false }) : m)) }))); this.setState({ acProjects: ps, acTab: 'projects', acProj: pi, acTrade: 0, acErr: '', acChatTxt: '', acChatAtts: [], acChatLinkOpen: false, acDocLinkOpen: false }, () => { try { const el = document.getElementById('acChat'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + (window.scrollY || 0) - 120)); } catch (e) {} }); };
    let shown = 0;
    projects.forEach((p, pi) => {''')

# ---------- logic: docs + chat values ----------
LOGIC = '''
    // V7.1 part 4: client documents per trade + project chat with WeQuote
    const okLink = (u) => /^https?:\\/\\/[^\\s.]+\\.[^\\s]{2,}$/i.test((u || '').trim());
    const linkName = (u) => { try { const x = new URL(u.trim()); return x.hostname.replace(/^www\\./, '') + (x.pathname.length > 1 ? x.pathname.slice(0, 24) + (x.pathname.length > 24 ? '…' : '') : ''); } catch (e) { return u; } };
    const updP = (pi2, fn) => { const ps = (this.state.acProjects || projects).map((p, i) => (i !== pi2 ? p : fn(Object.assign({}, p, { chat: (p.chat || []).slice() })))); this.setState({ acProjects: ps }); return ps; };
    const addDocs = (items) => {
      if (!T || !items.length) return;
      const sent = T.scopeOk;
      upd(pi, ti, (t) => { t.docs = (t.docs || []).concat(items.map((x) => Object.assign({ meta: 'Just now' }, x)));
        if (sent) { t.msgs.push({ who: 'you', text: 'Added ' + (items.length === 1 ? 'a document' : items.length + ' documents') + ' for this trade.', att: items.map((x) => x.name).join(', '), meta: 'Just now' });
          t.msgs.push({ who: 'wq', text: 'Thanks. We’ll check ' + (items.length === 1 ? 'it' : 'them') + ' and, if it changes what subbies are pricing, send it to all ' + t.invited + ' as an addendum.', meta: 'Just now' }); }
        return t; });
      this.setState({ acDocLink: '', acDocLinkOpen: false, acErr: '' });
      this.acFlash(sent ? 'Sent to WeQuote. We’ll issue an addendum if needed.' : (items.length === 1 ? 'Added. ' : items.length + ' added. ') + 'We’ll check before RFQs go out.');
    };
    const docs = T ? (T.docs || []).map((d, di) => ({ name: d.name, tag: d.link ? 'LINK' : ((d.name.split('.').pop() || 'FILE').slice(0, 4).toUpperCase()), isLink: !!d.link, isFile: !d.link, href: d.link || '', meta: d.meta || '', canRemove: !T.scopeOk, removeLabel: 'Remove ' + d.name,
      remove: () => { upd(pi, ti, (t) => { t.docs = (t.docs || []).filter((x, k) => k !== di); return t; }); this.acFlash('Removed'); } })) : [];
    const chatList = P ? (P.chat || []) : [];
    const CS = { you: ['flex-end', '#1A1A1A', '#FFFFFF', '#FFB4B1', 'YOU'], wq: ['flex-start', '#FFE9E8', '#1A1A1A', '#B3141A', 'TAM · WEQUOTE'] };
    const chat = chatList.map((m) => { const st = CS[m.who] || CS.wq, fs = m.files || [];
      return { align: st[0], bg: st[1], fg: st[2], lc: st[3], label: m.label || st[4], text: m.text || '', hasText: !!m.text, hasAtt: fs.length > 0, att: fs.map((f) => (f.link ? '🔗 ' : '📎 ') + f.name).join('  ·  '), meta: m.meta || '' }; });
    const chatAtts = (s.acChatAtts || []).map((a, k) => ({ label: (a.link ? '🔗 ' : '📎 ') + a.name, remove: () => this.setState({ acChatAtts: (this.state.acChatAtts || []).filter((x, j) => j !== k) }) }));
    const notifyWord = { app: 'in the app', email: 'by email', both: 'in the app and by email' }[s.acNotify] || 'by email';
    const chatSend = () => {
      if (!P) return;
      const txt = (s.acChatTxt || '').trim(), atts = s.acChatAtts || [];
      if (!txt && !atts.length) return this.acFlash('Type a message or attach a file first');
      const projIx = pi, nFiles = atts.length;
      updP(projIx, (p) => { p.chat.push({ who: 'you', text: txt, files: atts, meta: 'Just now' }); return p; });
      this.setState({ acChatTxt: '', acChatAtts: [], acChatLink: '', acChatLinkOpen: false, acChatTyping: true });
      clearTimeout(this.acChatT); this.acChatT = setTimeout(() => {
        const ps = (this.state.acProjects || []).map((p, i) => (i !== projIx ? p : Object.assign({}, p, { chat: (p.chat || []).concat([{ who: 'wq', unread: this.state.acProj !== projIx, text: 'Thanks, got it.' + (nFiles ? ' I’ve saved ' + (nFiles === 1 ? 'it' : 'everything') + ' to the project folder and will check whether any subbies need it.' : '') + ' I’ll come back to you here shortly.', meta: 'Just now · demo auto-reply' }]) })));
        this.setState({ acProjects: ps, acChatTyping: false });
      }, 2600);
    };
'''
rep('''    const sendAnswer = () => {''', LOGIC + '''    const sendAnswer = () => {''')

VALS = '''      acDocs: docs, acDocsTitle: T && T.scopeOk ? 'Add documents for this trade' : 'Your documents' + (docs.length ? ' (' + docs.length + ')' : ''),
      acDocsHint: T && T.scopeOk ? 'New drawings, a revised spec, site photos? Add them here and we’ll send an addendum to every subbie if it changes the price.' : 'Drawings, specs, site photos, the landlord’s fit-out guide: add anything subbies should see. Files or a link to a shared folder. We check everything before it goes in the RFQ.',
      acDocAdd: (e) => { const f = Array.from((e.target && e.target.files) || []).slice(0, 10).map((x) => ({ name: x.name })); try { e.target.value = ''; } catch (er) {} addDocs(f); },
      acDocLinkOpen: !!s.acDocLinkOpen, acDocLinkToggle: () => this.setState({ acDocLinkOpen: !s.acDocLinkOpen, acDocLink: '' }),
      acDocLink: s.acDocLink || '', setAcDocLink: (e) => this.setState({ acDocLink: e.target.value }),
      acDocLinkAdd: () => { const u = (s.acDocLink || '').trim(); if (!okLink(u)) return this.acFlash('Paste a full link starting with https://'); addDocs([{ name: linkName(u), link: u }]); },
      acChat: chat, acChatNone: !chat.length, acChatTyping: !!s.acChatTyping,
      acChatStatus: 'Replies within 2 business hours',
      acChatSub: P ? 'Talk to the WeQuote team about ' + P.id + ' (every trade). Send files or links any time. Subbies never see this chat.' : '',
      acChatTxt: s.acChatTxt || '', setAcChatTxt: (e) => this.setState({ acChatTxt: e.target.value }),
      acChatAtts: chatAtts,
      acChatFiles: (e) => { const f = Array.from((e.target && e.target.files) || []).slice(0, 10).map((x) => ({ name: x.name })); try { e.target.value = ''; } catch (er) {} this.setState({ acChatAtts: (s.acChatAtts || []).concat(f).slice(0, 10) }); },
      acChatLinkOpen: !!s.acChatLinkOpen, acChatLinkToggle: () => this.setState({ acChatLinkOpen: !s.acChatLinkOpen, acChatLink: '' }),
      acChatLink: s.acChatLink || '', setAcChatLink: (e) => this.setState({ acChatLink: e.target.value }),
      acChatLinkAdd: () => { const u = (s.acChatLink || '').trim(); if (!okLink(u)) return this.acFlash('Paste a full link starting with https://'); this.setState({ acChatAtts: (s.acChatAtts || []).concat([{ name: linkName(u), link: u }]).slice(0, 10), acChatLink: '', acChatLinkOpen: false }); },
      acChatSend: chatSend,
      acChatFine: 'Tam or the WeQuote team replies here, Mon–Fri 8 am–6 pm. You get an alert ' + notifyWord + '. Files up to 25 MB each, or share a link for big drawing sets.',
'''
rep('''      acScopeNeeds: !!T && !T.scopeOk,''', VALS + '''      acScopeNeeds: !!T && !T.scopeOk,''')

# clear chat/doc input when switching trades, and timers on unmount
rep('''acScopeEdit: false, acScopeTxt: '', acMailOpen: null }, () => { try { window.scrollTo(0, 0); } catch (e) {} });''',
    '''acScopeEdit: false, acScopeTxt: '', acMailOpen: null, acDocLinkOpen: false, acDocLink: '', acChatLinkOpen: false }, () => { try { window.scrollTo(0, 0); } catch (e) {} });''')
rep('''clearTimeout(this.acT2); clearInterval(this.acRecI);''', '''clearTimeout(this.acT2); clearTimeout(this.acChatT); clearInterval(this.acRecI);''')

open(dst, 'w', encoding='utf-8').write(h)
print('ok', len(h))
