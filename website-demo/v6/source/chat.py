# Website chat widget (DEMO, scripted; no AI, nothing saved or sent)
CHAT_CSS = '''
.wqc-fab{position:fixed;right:24px;bottom:24px;z-index:70;display:flex;align-items:center;gap:10px;background:#E8262C;color:#fff;border:0;border-radius:999px;padding:14px 20px 14px 16px;font:800 15px 'Plus Jakarta Sans',sans-serif;box-shadow:0 14px 34px rgba(232,38,44,.45);cursor:pointer}
.wqc-fab svg{flex:none}
.wqc{position:fixed;right:24px;bottom:24px;z-index:71;width:380px;max-width:calc(100vw - 32px);height:600px;max-height:calc(100vh - 40px);display:flex;flex-direction:column;background:#FFFFFF;border-radius:22px;box-shadow:0 24px 60px rgba(26,26,26,.28);overflow:hidden;font-family:'Plus Jakarta Sans',sans-serif;color:#1A1A1A}
.wqc-h{background:#E8262C;color:#fff;padding:16px 18px;display:flex;align-items:center;gap:12px}
.wqc-x{margin-left:auto;background:rgba(255,255,255,.18);border:0;color:#fff;width:34px;height:34px;border-radius:50%;font-size:18px;cursor:pointer}
.wqc-note{background:#FFE9E8;color:#8A1D1F;font-size:12.5px;line-height:1.45;padding:10px 16px}
.wqc-b{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#FBF8F6}
.wqc-m{max-width:86%;padding:10px 13px;border-radius:16px;font-size:14.5px;line-height:1.45;white-space:pre-line}
.wqc-bot{background:#FFFFFF;border:1px solid #F1E3E2;border-bottom-left-radius:4px;align-self:flex-start}
.wqc-me{background:#E8262C;color:#fff;border-bottom-right-radius:4px;align-self:flex-end}
.wqc-sys{align-self:center;background:#1A1A1A;color:#fff;font-size:12.5px;border-radius:999px;padding:7px 12px}
.wqc-chips{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px 0;background:#FFFFFF}
.wqc-chip{border:1.5px solid #F3C9C8;background:#fff;color:#B3141A;border-radius:999px;padding:7px 11px;font:700 12.5px 'Plus Jakarta Sans',sans-serif;cursor:pointer}
.wqc-f{display:flex;gap:8px;padding:12px 16px 16px;background:#fff}
.wqc-in{flex:1;border:1.5px solid #EADADA;border-radius:12px;padding:11px 12px;font:500 14.5px 'Plus Jakarta Sans',sans-serif;outline:none;min-width:0}
.wqc-in:focus{border-color:#E8262C}
.wqc-send{background:#E8262C;color:#fff;border:0;border-radius:12px;padding:0 16px;font:800 14px 'Plus Jakarta Sans',sans-serif;cursor:pointer}
.wqc-form{padding:16px;display:flex;flex-direction:column;gap:10px;background:#fff;overflow-y:auto;flex:1}
.wqc-lab{font-size:12.5px;font-weight:700;color:#8A5A58}
.wqc-err{color:#B3141A;font-size:13px;font-weight:700}
.wqc-sum{background:#fff;border:1.5px dashed #E8262C;border-radius:14px;padding:12px;font-size:13px;line-height:1.55;align-self:stretch}
.wqc-link{background:none;border:0;color:#8A5A58;font:600 12px 'Plus Jakarta Sans',sans-serif;text-decoration:underline;cursor:pointer;padding:0 16px 10px;text-align:left}
'''
BUB='<svg width="26" height="22" viewBox="0 0 300 118" aria-hidden="true"><path d="M24 0H276A24 24 0 0 1 300 24V70A24 24 0 0 1 276 94H70L44 116L48 94H24A24 24 0 0 1 0 70V24A24 24 0 0 1 24 0Z" fill="#FFFFFF"/></svg>'
CHAT_HTML = f'''<sc-if value="{{{{ chatClosedFab }}}}" hint-placeholder-val="{{{{ true }}}}">
<button class="wqc-fab" onClick="{{{{ chatOpenIt }}}}" aria-label="Chat with WeQuote">{BUB}Chat with WeQuote</button>
</sc-if>
<sc-if value="{{{{ chatOpen }}}}" hint-placeholder-val="{{{{ false }}}}">
<div class="wqc" role="dialog" aria-label="WeQuote chat">
<div class="wqc-h">{BUB}<div><div style="font-weight: 800; font-size: 16px">Chat with WeQuote</div><div style="font-size: 12.5px; opacity: .9">AI assistant · replies in seconds</div></div><button class="wqc-x" onClick="{{{{ chatCloseIt }}}}" aria-label="Minimise chat">–</button></div>
<div class="wqc-note"><b>DEMO.</b> You're chatting with WeQuote's AI assistant, not a person. This chat is saved so Tam can follow up. It can't confirm prices, deadlines or jobs.</div>
<sc-if value="{{{{ chatIsForm }}}}" hint-placeholder-val="{{{{ true }}}}">
<div class="wqc-form">
<div class="wqc-m wqc-bot" style="max-width: 100%">G'day! Before we start, who am I chatting with? We'll only use your details to reply to this chat.</div>
<label class="wqc-lab">Name<input class="wqc-in" style="width: 100%; margin-top: 4px" value="{{{{ chatName }}}}" onInput="{{{{ setChatName }}}}" placeholder="Your name"></label>
<label class="wqc-lab">Company<input class="wqc-in" style="width: 100%; margin-top: 4px" value="{{{{ chatCo }}}}" onInput="{{{{ setChatCo }}}}" placeholder="Builder or company"></label>
<label class="wqc-lab">Email<input class="wqc-in" type="email" style="width: 100%; margin-top: 4px" value="{{{{ chatEmail }}}}" onInput="{{{{ setChatEmail }}}}" placeholder="you@company.com.au"></label>
<label style="display: flex; gap: 10px; align-items: flex-start; font-size: 13px; line-height: 1.45; color: #5A4544"><input type="checkbox" checked="{{{{ chatOpt }}}}" onChange="{{{{ toggleChatOpt }}}}" style="margin-top: 3px; width: 18px; height: 18px; accent-color: #E8262C">Send me occasional WeQuote updates. Optional, and you can unsubscribe any time.</label>
<sc-if value="{{{{ chatHasErr }}}}" hint-placeholder-val="{{{{ false }}}}"><div class="wqc-err">{{{{ chatErr }}}}</div></sc-if>
<button class="wqc-send" style="padding: 14px; font-size: 15px" onClick="{{{{ chatStart }}}}">Start chat</button>
</div>
</sc-if>
<sc-if value="{{{{ chatIsTalk }}}}" hint-placeholder-val="{{{{ false }}}}">
<div class="wqc-b">
<sc-for list="{{{{ chatMsgs }}}}" as="m" hint-placeholder-count="3"><div class="{{{{ m.cls }}}}">{{{{ m.text }}}}</div></sc-for>
<sc-if value="{{{{ chatIsClosed }}}}" hint-placeholder-val="{{{{ false }}}}"><div class="wqc-sum"><b>Saved to G_Chats (demo, nothing actually saved)</b><br>Name: {{{{ chatName }}}} · Company: {{{{ chatCo }}}}<br>Email: {{{{ chatEmail }}}} · Opt-in: {{{{ chatOptYN }}}}<br>Needs Tam: {{{{ chatNeedsYN }}}}{{{{ chatApproval }}}}</div></sc-if>
</div>
<sc-if value="{{{{ chatLive }}}}" hint-placeholder-val="{{{{ true }}}}">
<div class="wqc-chips"><sc-for list="{{{{ chatChips }}}}" as="c" hint-placeholder-count="5"><button class="wqc-chip" onClick="{{{{ c.go }}}}">{{{{ c.label }}}}</button></sc-for></div>
<div class="wqc-f"><input class="wqc-in" value="{{{{ chatInput }}}}" onInput="{{{{ setChatInput }}}}" placeholder="Ask about trades, prices, timing…" aria-label="Your message"><button class="wqc-send" onClick="{{{{ chatSend }}}}">Send</button></div>
<button class="wqc-link" onClick="{{{{ chatIdleNow }}}}">Demo only: skip ahead to the 5-minute idle timeout</button>
</sc-if>
<sc-if value="{{{{ chatIsClosed }}}}" hint-placeholder-val="{{{{ false }}}}"><div class="wqc-f"><button class="wqc-send" style="flex: 1; padding: 13px" onClick="{{{{ chatReset }}}}">Start a new chat</button></div></sc-if>
</sc-if>
</div>
</sc-if>'''

CHAT_JS = r'''
  componentDidUpdate() { try { const n = (this.state.chatMsgs || []).length; if (n !== this._chatN) { this._chatN = n; document.querySelectorAll('.wqc-b').forEach((b) => { b.scrollTop = b.scrollHeight; }); } } catch (e) {} }
  chatReply(q) {
    const t = q.toLowerCase(), em = this.state.chatEmail || 'your email';
    const commit = /(book|confirm|guarantee|commit|can you (do|start|get|have|price)|by (mon|tue|wed|thu|fri|sat|sun|tomorrow|next)|start (on|my)|deadline for|discount|cheaper|deal|price (my|this|our) (job|tender|project)|quote (my|this|our)|lock in|accept)/;
    if (commit.test(t)) return { text: "I can't confirm prices, deadlines or jobs myself. I'll check with Tam and email you back at " + em + '.', tam: true };
    if (/(price|cost|fee|how much|\$|charge|gst)/.test(t)) return { text: 'Our published prices are proposed and indicative: $295 + GST per fitout trade ($250 each when you book 3 or more on one tender), builders clean $195 + GST, and concrete rectification $395 + GST site-inspected or $195 + GST from photos. Fewer than 3 quotes on a trade? It drops to $150. Tam confirms your actual price before anything starts.' };
    if (/(turnaround|how long|days|time|fast|urgent|rush|express)/.test(t)) return { text: 'Indicative timing, in working days: Standard 10+ (no surcharge), Express 6–9 (+$100 per trade), Rush 3–5 (+$200 per trade, best efforts). Under 3 days, Tam needs to look at it first.' };
    if (/(trade|paint|plaster|floor|tiling|tile|clean|concrete|rectif|cover)/.test(t)) return { text: 'Starting trades: painting, plasterboard & ceilings, floor coverings, wall & floor tiling, builders clean and concrete rectification, for commercial work around Melbourne. Need a trade not on that list? I can ask Tam.' };
    if (/(how (does|do you|it) work|how.*work|process|what do you do|steps)/.test(t)) return { text: "Here's how it works:\n1. You send the tender docs and pick your trades.\n2. We find 3 or more suitable subbies per trade and send RFQs, only after you OK them.\n3. We chase every follow-up so you don't have to.\n4. You get the quotes compared like-for-like, with gaps priced in." };
    if (/(hi|hello|g.?day|hey)/.test(t)) return { text: 'Hi! Ask me about how WeQuote works, which trades we cover, turnaround or our indicative prices.' };
    return { text: "Good question. I don't want to guess, so I'll check with Tam and email you back at " + em + '.', tam: true };
  }
  chatPush(who, text) { const m = (this.state.chatMsgs || []).slice(); m.push({ who: who, text: text }); return m; }
  chatAsk(q) {
    if (!q || !q.trim() || this.state.chatStage !== 'talk') return;
    const r = this.chatReply(q);
    let msgs = this.chatPush('me', q.trim()); msgs.push({ who: 'bot', text: r.text });
    this.setState({ chatMsgs: msgs, chatInput: '', chatTam: this.state.chatTam || !!r.tam, chatAsks: r.tam ? (this.state.chatAsks || []).concat([q.trim()]) : (this.state.chatAsks || []) });
    this.chatArmIdle();
  }
  chatArmIdle() { clearTimeout(this.chatIdle); this.chatIdle = setTimeout(() => this.chatEnd(), 5 * 60 * 1000); }
  chatEnd() { clearTimeout(this.chatIdle); if (this.state.chatStage !== 'talk') return; const m = this.chatPush('sys', "Chat closed, we'll follow up by email."); this.setState({ chatMsgs: m, chatStage: 'closed' }); }
  chatVals() {
    const s = this.state, stage = s.chatStage || 'form';
    const chips = [['How does it work?', 'How does it work?'], ['Which trades?', 'Which trades do you cover?'], ['Turnaround', 'How long does it take?'], ['Prices', 'How much does it cost?'], ['Can you price my job by Friday?', 'Can you price my job by Friday?']];
    return {
      chatOpen: !!s.chatOpen, chatClosedFab: !s.chatOpen,
      chatOpenIt: () => this.setState({ chatOpen: true }), chatCloseIt: () => this.setState({ chatOpen: false }),
      chatIsForm: stage === 'form', chatIsTalk: stage !== 'form', chatLive: stage === 'talk', chatIsClosed: stage === 'closed',
      chatName: s.chatName || '', chatCo: s.chatCo || '', chatEmail: s.chatEmail || '', chatOpt: !!s.chatOpt, chatInput: s.chatInput || '',
      setChatName: (e) => this.setState({ chatName: e.target.value }), setChatCo: (e) => this.setState({ chatCo: e.target.value }),
      setChatEmail: (e) => this.setState({ chatEmail: e.target.value }), toggleChatOpt: () => this.setState({ chatOpt: !s.chatOpt }),
      setChatInput: (e) => this.setState({ chatInput: e.target.value }),
      chatErr: s.chatErr || '', chatHasErr: !!s.chatErr,
      chatStart: () => {
        if (!(s.chatName || '').trim() || !(s.chatCo || '').trim()) return this.setState({ chatErr: 'Please add your name and company.' });
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((s.chatEmail || '').trim())) return this.setState({ chatErr: 'Please add a valid email so we can reply.' });
        const first = (s.chatName || '').trim().split(' ')[0];
        this.setState({ chatErr: '', chatStage: 'talk', chatTam: false, chatAsks: [], chatMsgs: [{ who: 'bot', text: 'Thanks ' + first + '! I can tell you how WeQuote works, which trades we cover, turnaround and our indicative prices. Anything that needs a firm answer, I’ll pass to Tam.' }] });
        this.chatArmIdle();
      },
      chatMsgs: (s.chatMsgs || []).map((m) => ({ text: m.text, cls: 'wqc-m ' + (m.who === 'me' ? 'wqc-me' : m.who === 'sys' ? 'wqc-sys' : 'wqc-bot') })),
      chatChips: chips.map((c) => ({ label: c[0], go: () => this.chatAsk(c[1]) })),
      chatSend: () => this.chatAsk(s.chatInput || ''),
      chatIdleNow: () => this.chatEnd(),
      chatOptYN: s.chatOpt ? 'Y' : 'N', chatNeedsYN: s.chatTam ? 'Y' : 'N',
      chatApproval: s.chatTam ? ' · approval created: "' + (s.chatAsks || [])[0] + '"' : '',
      chatReset: () => { clearTimeout(this.chatIdle); this.setState({ chatStage: 'form', chatMsgs: [], chatTam: false, chatAsks: [], chatInput: '' }); }
    };
  }
'''
