# V7.1 patch: client attachments on the scope check + "Messages with WeQuote" chat on every trade page.
# Tam's comment 15 Dec 2026. Usage: python3 -I v71_chat.py IN.dc.html OUT.dc.html  (anchor-based; fails if an anchor moved)
import sys
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
def rep(a, b, count=1):
    global s
    n = s.count(a)
    if n != count:
        sys.exit('anchor found %d times (want %d): %r' % (n, count, a[:90]))
    s = s.replace(a, b)

# --- markup: scope card attachments
SCOPE_LIST = '<sc-for list="{{ acScope }}" as="sc" hint-placeholder-count="4"><div class="acRc"><span style="color: #7A6463; font-weight: 700; flex: 0 0 38%">{{ sc.k }}</span><span style="text-align: right">{{ sc.v }}</span></div></sc-for>\n'
rep(SCOPE_LIST, SCOPE_LIST + '''<div class="acScAtt">
<div class="acLab" style="margin: 14px 0 6px">Add drawings, specs or a link <span style="font-weight: 600; color: #8A7473">(optional)</span></div>
<div style="font-size: 13px; color: #7A6463; margin-bottom: 8px">Anything you add goes out with the RFQ, so every subbie prices the same thing.</div>
<div class="acLinkRow"><input class="pgIn2" type="url" inputmode="url" placeholder="Paste a link (Dropbox, Google Drive, Aconex…)" value="{{ acScLink }}" onInput="{{ setAcScLink }}" aria-label="Link to drawings or documents"><button class="acTool" onClick="{{ acScAddLink }}">+ Add link</button><label class="acTool" style="cursor: pointer"><input type="file" multiple onChange="{{ acScAddFiles }}" style="display: none">📎 Attach files</label></div>
<div><sc-for list="{{ acScAtts }}" as="a" hint-placeholder-count="0"><span class="acAtt">{{ a.name }}<button onClick="{{ a.remove }}" aria-label="Remove">×</button></span></sc-for></div>
</div>
''')

# --- markup: thread heading
rep('<h2 class="h" style="font-size: 22px; margin: 0 0 4px">Questions and updates</h2>\n<div style="font-size: 13.5px; color: #7A6463; margin-bottom: 8px">Subbies never see your name or contact details. Everything goes through us.</div>',
    '<h2 class="h" style="font-size: 22px; margin: 0 0 4px">Messages with WeQuote</h2>\n<div class="acOnline"><span class="acOnDot"></span>WeQuote team · usually replies within 2 business hours (Mon–Fri, 8 am–6 pm)</div>\n<div style="font-size: 13.5px; color: #7A6463; margin-bottom: 8px">Chat with us about this package, send drawings or links, and see every question and update in one place. Subbies never see your name or contact details.</div>')

# --- markup: chat composer, shown when there is no subbie question to answer
FINE = 'Voice notes stay with us.</div>\n</div></sc-if>\n'
rep(FINE, FINE + '''<sc-if value="{{ acCanChat }}" hint-placeholder-val="{{ true }}"><div class="acBox">
<div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em; margin-bottom: 6px">MESSAGE WEQUOTE</div>
<textarea class="pgIn2" rows="3" placeholder="Ask a question, tell us about a change, or send updated drawings." value="{{ acChat }}" onInput="{{ setAcChat }}" style="border: 0; padding: 4px 2px" aria-label="Message to WeQuote"></textarea>
<sc-for list="{{ acAtts }}" as="a" hint-placeholder-count="0"><span class="acAtt">{{ a.name }}<button onClick="{{ a.remove }}" aria-label="Remove">×</button></span></sc-for>
<sc-if value="{{ acChatLinkOpen }}" hint-placeholder-val="{{ false }}"><div class="acLinkRow" style="margin-top: 8px"><input class="pgIn2" type="url" inputmode="url" placeholder="Paste a link to drawings or documents" value="{{ acChatLink }}" onInput="{{ setAcChatLink }}" aria-label="Link to add"><button class="acTool" onClick="{{ acChatAddLink }}">Add</button></div></sc-if>
<div class="acTools"><label class="acTool" style="cursor: pointer"><input type="file" multiple onChange="{{ acAddFiles }}" style="display: none">📎 Attach file</label><button class="acTool" onClick="{{ acChatLinkToggle }}">🔗 Add link</button><button class="btn" onClick="{{ acChatSend }}" style="background: #E8262C; color: #FFFFFF; margin-left: auto; min-height: 44px; padding: 10px 20px; font-size: 15px">Send</button></div>
<sc-if value="{{ acHasErr }}" hint-placeholder-val="{{ false }}"><div role="alert" class="acErr">{{ acErr }}</div></sc-if>
<div class="acFine" style="margin-top: 8px">A real person at WeQuote reads every message. Files up to 25 MB each (PDF, DWG, images, Excel). We only pass on to subbies what's needed to price, and never your contact details.</div>
</div></sc-if>
''')

# --- CSS
rep('.acAtt button{', '''.acLinkRow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.acLinkRow .pgIn2{flex:1 1 240px;min-width:0;margin:0}
.acOnline{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#1C7C3C;margin:2px 0 6px}.acOnDot{width:8px;height:8px;border-radius:50%;background:#1C7C3C;box-shadow:0 0 0 3px #DDF0E2;flex:0 0 auto}
.acTyping{display:inline-flex;gap:4px;padding:4px 0}.acTyping i{width:7px;height:7px;border-radius:50%;background:#B9A3A2;animation:acTy 1s infinite}.acTyping i:nth-child(2){animation-delay:.15s}.acTyping i:nth-child(3){animation-delay:.3s}@keyframes acTy{0%,60%,100%{opacity:.3;transform:translateY(0)}30%{opacity:1;transform:translateY(-3px)}}
.acAtt{max-width:100%;overflow-wrap:anywhere}.acAtt button{flex:0 0 auto}
.acAtt button{''')

# --- typing dots inside a pending bubble
rep('<div class="acBubL" style="color: {{ m.lc }}">{{ m.label }}</div><div>{{ m.text }}</div>',
    '<div class="acBubL" style="color: {{ m.lc }}">{{ m.label }}</div><sc-if value="{{ m.typing }}" hint-placeholder-val="{{ false }}"><div class="acTyping" aria-label="WeQuote is typing"><i></i><i></i><i></i></div></sc-if><sc-if value="{{ m.notTyping }}" hint-placeholder-val="{{ true }}"><div>{{ m.text }}</div></sc-if>')
rep('hasAtt: !!m.att,', 'hasAtt: !!m.att, typing: !!m.typing, notTyping: !m.typing,')

# --- JS: reset per-trade fields when a trade opens
rep("acScopeEdit: false, acScopeTxt: '', acMailOpen: null }", "acScopeEdit: false, acScopeTxt: '', acMailOpen: null, acScAtt: [], acScLink: '', acChat: '', acChatLink: '', acChatLinkOpen: false }")
rep('clearTimeout(this.acT); clearTimeout(this.acT2); clearInterval(this.acRecI);', 'clearTimeout(this.acT); clearTimeout(this.acT2); clearTimeout(this.acChatT); clearInterval(this.acRecI);')

# --- JS: attachments go out with scope approval / change
rep("t.msgs.push({ who: 'sys', text: 'You approved the scope.', meta: 'Just now' });",
    "if ((s.acScAtt || []).length) t.msgs.push({ who: 'you', text: 'Added to the RFQ pack', att: s.acScAtt.map((a) => a.name).join(', '), meta: 'Just now' }); t.msgs.push({ who: 'sys', text: 'You approved the scope.', meta: 'Just now' });")
rep("this.setState({ acScopeEdit: false }); this.acFlash('Scope approved. RFQs on their way.');",
    "this.setState({ acScopeEdit: false, acScAtt: [], acScLink: '' }); this.acFlash('Scope approved. RFQs on their way.');")
rep("t.msgs.push({ who: 'you', text: 'Scope change: ' + v, meta: 'Just now' });",
    "t.msgs.push({ who: 'you', text: 'Scope change: ' + v, att: (s.acScAtt || []).map((a) => a.name).join(', '), meta: 'Just now' });")
rep("this.setState({ acScopeEdit: false, acScopeTxt: '' }); this.acFlash('Change sent to WeQuote');",
    "this.setState({ acScopeEdit: false, acScopeTxt: '', acScAtt: [], acScLink: '' }); this.acFlash('Change sent to WeQuote');")

# --- JS: new values (scope attachments + chat)
ANCH = "acScopeNeeds: !!T && !T.scopeOk, "
rep(ANCH, '''acScLink: s.acScLink || '', setAcScLink: (e) => this.setState({ acScLink: e.target.value, acErr: '' }),
      acScAtts: (s.acScAtt || []).map((a, i) => ({ name: a.name, remove: () => this.setState({ acScAtt: (s.acScAtt || []).filter((x, j) => j !== i) }) })),
      acScAddLink: () => { const u = this.acLink(s.acScLink); if (!u) return err('That doesn’t look like a web link. Paste the full address, e.g. https://www.dropbox.com/…'); if ((s.acScAtt || []).length >= 8) return err('Up to 8 files or links here. Send more in Messages.'); this.setState({ acScAtt: (s.acScAtt || []).concat([{ name: '🔗 ' + u }]), acScLink: '', acErr: '' }); },
      acScAddFiles: (e) => { const f = Array.from((e.target && e.target.files) || []).map((x) => ({ name: x.name })); this.setState({ acScAtt: (s.acScAtt || []).concat(f).slice(0, 8), acErr: '' }); try { e.target.value = ''; } catch (x) {} },
      acCanChat: !!T && !qMsg, acChat: s.acChat || '', setAcChat: (e) => this.setState({ acChat: e.target.value, acErr: '' }),
      acChatLinkOpen: !!s.acChatLinkOpen, acChatLinkToggle: () => this.setState({ acChatLinkOpen: !s.acChatLinkOpen, acErr: '' }),
      acChatLink: s.acChatLink || '', setAcChatLink: (e) => this.setState({ acChatLink: e.target.value, acErr: '' }),
      acChatAddLink: () => { const u = this.acLink(s.acChatLink); if (!u) return err('That doesn’t look like a web link. Paste the full address, e.g. https://drive.google.com/…'); this.setState({ acAtts: (s.acAtts || []).concat([{ name: '🔗 ' + u }]).slice(0, 5), acChatLink: '', acChatLinkOpen: false, acErr: '' }); },
      acChatSend: () => {
        const a = (s.acChat || '').trim(), atts = s.acAtts || [];
        if (!a && !atts.length) return err('Type a message, attach a file or add a link.');
        upd(pi, ti, (t) => { t.msgs.push({ who: 'you', text: a || (atts.length > 1 ? 'Files attached' : 'File attached'), att: atts.map((x) => x.name).join(', '), meta: 'Just now' }); t.msgs.push({ who: 'wq', text: '', meta: 'WeQuote is typing…', typing: true }); return t; });
        this.setState({ acChat: '', acAtts: [], acChatLink: '', acChatLinkOpen: false, acErr: '' });
        this.acFlash('Message sent to WeQuote');
        clearTimeout(this.acChatT); this.acChatT = setTimeout(() => { const ps = (this.state.acProjects || []).map((p, i) => i !== pi ? p : Object.assign({}, p, { trades: p.trades.map((t, j) => j !== ti ? t : Object.assign({}, t, { msgs: t.msgs.map((m) => m.typing ? { who: 'wq', text: 'Thanks, got it' + (atts.length ? ' (and your ' + (atts.length > 1 ? atts.length + ' attachments' : 'attachment') + ')' : '') + '. It’s on this project’s file. We’ll reply here, usually within 2 business hours. If it changes what subbies price, we’ll update the scope and ask you to OK it first.', meta: 'Just now · WeQuote team' } : m) })) })); this.setState({ acProjects: ps }); }, 2200);
      },
      ''' + ANCH)

# --- helper method: normalise a pasted link
rep('  acFlash(t) {', '''  acLink(v) {
    let u = String(v || '').trim();
    if (!u) return '';
    if (!/^https?:\\/\\//i.test(u)) u = 'https://' + u;
    try { const x = new URL(u); if (!/^https?:$/.test(x.protocol) || !/\\.[a-z]{2,}$/i.test(x.hostname)) return ''; return x.href.length > 70 ? x.href.slice(0, 67) + '…' : x.href; } catch (e) { return ''; }
  }
  acFlash(t) {''')

open(out, 'w', encoding='utf-8').write(s)
print('ok', len(s))
