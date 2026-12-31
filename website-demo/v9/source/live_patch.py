#!/usr/bin/env python3
"""Live site = V9 with working forms and without the parts that are still demos.
Usage: python3 -I website-demo/v9/source/live_patch.py website-demo/v9/V9.dc.html OUT.dc.html   (site-build/build_v8.py runs it)

- Quote form and contact form send through site-build/wq-leads.js to the Apps Script backend (Leads.gs).
- "Sign in" opens a plain page: the team goes on to /portal/, builders are told online tracking isn't open yet (section 1b).
  Previews also show a button there that opens the demo client dashboard. It's never shown on the live addresses.
- The demo client dashboard, online payment and website chat are out of reach on the public site until they're real. Their screens
  stay in V9.dc.html; ?demo=client still opens the client dashboard on previews, never on the live addresses.
- Wording that promised those things is changed to match what happens now.
Anchor patches; fails loudly if an anchor is missing or the count is off."""
import re, sys

# Set by Tam. The site promises this on every page, so change it here only.
REPLY = 'by the next business day'

s = open(sys.argv[1], encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit('live_patch: anchor found %d times (want %s): %s' % (n, count, old[:110]))
    s = s.replace(old, new)

def rx(pat, new, least=1):
    global s
    s, n = re.subn(pat, lambda m: new, s, flags=re.S)
    if n < least:
        sys.exit('live_patch: pattern found %d times (want %d+): %s' % (n, least, pat[:110]))

# ---- 1. demo-only doors
rx(r'<button onClick="\{\{ goPay \}\}">Pay an invoice</button>', '', 2)
rep(' Got a WeQuote reference? <button class="pgLink" onClick="{{ goPay }}">Pay online</button>', '')
rx(r'<sc-if value="\{\{ canPayPreview \}\}".*?</sc-if>', '')
rep('<sc-if value="{{ chatClosedFab }}" hint-placeholder-val="{{ true }}">', '<sc-if value="{{ never }}" hint-placeholder-val="{{ false }}">')
rep("      chatOpen: !!s.chatOpen, chatClosedFab: !s.chatOpen,", "      never: false, chatOpen: false, chatClosedFab: false,")
rep("if (/[?&]demo=client/.test(location.search))", "if (!window.WQLeads.live() && /[?&]demo=client/.test(location.search))")
rep("setTimeout(() => this.toScreen('acct', { showIntro: false, acView: 'signin', acErr: '' }), 60);", "setTimeout(() => this.toScreen('signin', { showIntro: false }), 60);")

# ---- 1b. sign in: one page that is true today. When client sign-in is real, delete this section and point goSignIn at the dashboard.
rx(r'<button class="btn acLogBtn".*?</button>', '<button class="btn acLogBtn" onClick="{{ goSignIn }}">Sign in</button>')
rep('<button class="b9 snSign" onClick="{{ acNavBtn }}">{{ acNavLabel }}</button>', '<button class="b9 snSign" onClick="{{ goSignIn }}">Sign in</button>')
rx(r'<button onClick="\{\{ goAcct \}\}">Client sign in</button>', '<button onClick="{{ goSignIn }}">Sign in</button>', 2)
i = s.index('<sc-if value="{{ isContact }}"'); i = s.index('<section class="ftIn9">', i); foot = s[i:s.index('</section>', i) + 10]
rep('<sc-if value="{{ isLegal }}" hint-placeholder-val="{{ false }}"><section class="pgBan">', '''<sc-if value="{{ isSignin }}" hint-placeholder-val="{{ false }}"><section class="pgBan"><div class="pgIn" style="position: relative"><h1 class="h pgH1">Sign in.</h1></div></section>
<section class="pgIn pgSec si9"><div class="siC"><h2>Builders</h2><p>Online job tracking isn’t open yet. Until it is, we send your updates by email.</p><p>Need an update on a job? Send us a message and we’ll reply ''' + REPLY + '''.</p><button class="b9 siB" onClick="{{ goContact }}">Send a message</button>
<sc-if value="{{ siTest }}" hint-placeholder-val="{{ false }}"><div class="siT"><b>Preview only</b><p>Test the client portal with made-up jobs. Visitors to wequote.com.au don’t see this.</p><button class="b9 b9Red" onClick="{{ goTestAcct }}">Open the client portal</button></div></sc-if></div>
<div class="siC"><h2>WeQuote team</h2><p>For staff with a @wequote.com.au Google account.</p><button class="b9 b9Red" onClick="{{ goTeam }}">Team sign in</button></div></section>''' + foot + '''</sc-if>
<sc-if value="{{ isLegal }}" hint-placeholder-val="{{ false }}"><section class="pgBan">''')
rep("isHome: s.screen === 'home',", "isHome: s.screen === 'home', isSignin: s.screen === 'signin', goSignIn: () => this.toScreen('signin', { menuOpen: false }), "
    "siTest: !window.WQLeads.live(), goTestAcct: () => { if (!window.WQLeads.live()) this.toScreen('acct', { menuOpen: false, acView: s.acUser ? 'dash' : 'signin', acErr: '', acProj: null, acTrade: null }); },")  # previews only
rep('</helmet>', '''<style>
.si9{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:40px clamp(32px,5vw,84px);padding-bottom:clamp(80px,10vw,150px) !important;font-family:'Host Grotesk',system-ui,sans-serif}
.siC{border-top:1px solid #121212;padding-top:22px;display:flex;flex-direction:column;align-items:flex-start}.siC h2{font-size:28px;font-weight:500;letter-spacing:-.04em;margin:0 0 12px}.siC p{margin:0 0 12px;font-size:18px;line-height:1.45;color:#4C4C49;max-width:28em}
.siT{margin-top:34px;padding:20px 22px 22px;background:#F1F1EE;border-radius:4px}.siT b{font-weight:500;display:block;margin-bottom:6px}.siT p{margin:0}
.siC button{font-family:inherit;margin-top:12px}.siB{background:#fff;color:#121212;box-shadow:inset 0 0 0 1px #B0B0AB}.siB:hover{background:#121212;color:#fff}
</style>
</helmet>''')

# ---- 2. demo labels
rx(r'<div style="[^"]*">DEMO · nothing is sent</div>', '', 2)
rep('Demo site. Prices are proposed, + GST. No real forms or payments.', 'Prices are shown + GST.')
rx(r'<br>Demo site\. No real forms or payments\.', '<br>Commercial projects across Melbourne', 5)
s = s.replace('Prices are proposed and shown + GST.', 'Prices are shown + GST.')

# ---- 3. quote form
CO = '''<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 600; font-size: 14px">Company<input class="fld" autocomplete="organization" value="{{ qCo }}" onInput="{{ setQCo }}"></label>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 600; font-size: 14px">Work email'''
rep('<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 600; font-size: 14px">Work email', CO)
HP = '<div aria-hidden="true" style="position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden"><input type="text" name="wq_hp" tabindex="-1" autocomplete="off" value="{{ hp }}" onInput="{{ setHp }}"></div>'
rep('<label style="display: flex; gap: 10px; align-items: flex-start; margin-top: 16px; font-size: 14px; color: #333331; cursor: pointer">',
    '''<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 600; font-size: 14px; margin-top: 12px">Project name, suburb or anything we should know (optional)<textarea class="fld" rows="3" value="{{ qNote }}" onInput="{{ setQNote }}" style="resize: vertical"></textarea></label>
''' + HP + '''
<label style="display: flex; gap: 10px; align-items: flex-start; margin-top: 16px; font-size: 14px; color: #333331; cursor: pointer">''')
rep('<span style="font-size: 13px; color: #666662">{{ formHint }}</span>', '<span role="status" style="font-size: 14px; font-weight: 600; color: {{ hintFg }}">{{ formHint }}</span>')
rep('We only use these details to send this quote and arrange the job. By sending, you agree to our <button class="lgLink" onClick="{{ goLTerms }}">terms</button> and <button class="lgLink" onClick="{{ goLPrivacy }}">privacy policy</button>.',
    'We use these details to price your request and reply to you. Sending it isn’t a booking and costs nothing. See our <button class="lgLink" onClick="{{ goLPrivacy }}">privacy policy</button>.')
rep('Demo: files stay on your device and are never uploaded.', 'PDF, DWG, Word, Excel or photos. Up to 5 files, 10 MB each. Bigger set? Choose “Share a link” instead. They’re sent when you send your request.')
rep('<div style="font-size: 14px; margin-top: 8px">📄 {{ f.name }}', '<div style="font-size: 14px; margin-top: 8px">{{ f.name }}')
rep('</div></sc-for>\n</div>\n</sc-if>\n<sc-if value="{{ docLink }}"', '</div></sc-for>\n<sc-if value="{{ fileErrShow }}" hint-placeholder-val="{{ false }}"><div role="alert" style="color: #B3141A; font-weight: 600; font-size: 14px; margin-top: 10px">{{ fileErr }}</div></sc-if>\n</div>\n</sc-if>\n<sc-if value="{{ docLink }}"')
rep("onFiles: (e) => { const list = Array.from((e && e.target && e.target.files) || []).map((f) => ({ name: f.name, size: f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB' })); this.set({ files: list }); },",
    "onFiles: (e) => { const p = window.WQLeads.pick(e.target.files); this.set({ files: p.files, fileErr: p.err }); }, fileErr: s.fileErr || '', fileErrShow: !!s.fileErr,")
rep("optin: false, tried: false };", "optin: false, tried: false, qCo: '', qNote: '', hp: '', sending: '', sendErr: '', leadId: '', leadPreview: false, leadFailed: [], fileErr: '' };")
rep("const formOk = s.name.trim().length > 1 &&", "const formOk = s.name.trim().length > 1 && s.qCo.trim().length > 1 &&")
rep("formHint: s.tried && !formOk ? 'Add your name, email and mobile.' : '', submitOpacity: formOk ? 1 : 0.55,",
    "formHint: s.sending || s.sendErr || (s.tried && !formOk ? 'Add your name, company, email and mobile.' : ''), hintFg: s.sending ? '#4C4C49' : '#B3141A', submitOpacity: formOk && !s.sending ? 1 : 0.55,\n"
    "      qCo: s.qCo, setQCo: (e) => this.set({ qCo: e.target.value }), qNote: s.qNote, setQNote: (e) => this.set({ qNote: e.target.value }), hp: s.hp, setHp: (e) => this.set({ hp: e.target.value }),")
rep("formTitle: allCall || s.notSure ? 'Where should we reach you?' : 'Book it and lock in your deadline',", "formTitle: allCall || s.notSure ? 'Where should we reach you?' : 'Send it to us',")
rx(r"formLead: allCall \|\| s\.notSure \? .*?you get a full refund\.',", "formLead: 'Nothing is charged now. We check your job and reply " + REPLY + ".' + (allCall || s.notSure ? '' : ' Once you’re happy with the price and deadline, we email you an invoice and start when it’s paid.'),")
rep("(s.notSure ? 'Send me suggested trades' : 'Continue to payment \\u2192'),", "(s.notSure ? 'Send me suggested trades' : 'Send my request'),")
rx(r"submit: \(\) => \{ if \(!formOk\) return this\.set\(\{ tried: true \}\);.*?// PAY-AT-CHECKOUT", r"""submit: () => {
        if (!formOk) return this.set({ tried: true });
        if (this._sending) return;
        this._sending = true;
        const shown = s.notSure ? 'Not priced: wants suggested trades' : allCall ? 'Not priced online' : this.money(total) + (anyCall || anyReq ? ' plus trades to confirm' : '');
        const detail = [
          s.ptype ? 'Job type: ' + s.ptype : '', s.size ? 'Size: ' + s.size + (/^Don/.test(s.size) ? '' : ' m²') : '',
          s.notSure ? 'Not sure which trades. Wants suggestions from the drawings.' : 'Trades:\n' + lines.map((l) => '- ' + l.t.name + ': ' + (l.req ? 'price on request' : l.call ? 'under 3 working days, not priced' : this.money(l.total) + ' (' + l.tr.name + ')') + (l.sub ? ', ' + l.sub : '') + (s.split ? ', due ' + this.nice(l.due) : '')).join('\n'),
          'Drawings: ' + (s.docs === 'link' ? (s.link.trim() || 'said they would share a link, none given') : s.docs === 'upload' ? (s.files.length ? s.files.map((f) => f.name).join(', ') : 'chose upload, no file attached') : 'to come later'),
          s.qNote.trim() ? 'Note: ' + s.qNote.trim() : ''
        ].filter(Boolean).join('\n');
        this.set({ sending: 'Sending…', sendErr: '' });
        window.WQLeads.send({ form: 'quote', page: 'Quote form', name: s.name, company: s.qCo, email: s.email, phone: s.phone, consent: !!s.optin, hp: s.hp, due: s.due, trades: s.notSure ? 'Not sure yet' : sel.map((t) => t.name).join(', '), price: shown, details: detail },
          s.docs === 'upload' ? s.files : [], (i, n) => this.set({ sending: 'Request sent. Uploading file ' + i + ' of ' + n + '…' }))
          .then((r) => { this.set({ sending: '', leadId: r.id, leadPreview: r.preview, leadFailed: r.failed }); this.go(this.steps().indexOf('done')); }, (e) => this.set({ sending: '', sendErr: e.message }))
          .finally(() => { this._sending = false; });
      },""")
rx(r"doneText: s\.notSure \? .*?' \+ GST\.'\),", "doneText: (s.leadId ? 'Your reference is ' + s.leadId + '. ' : '') + (s.notSure ? 'We’ll look at your job and reply " + REPLY + " with suggested trades and a price.' : allCall && !allReq ? 'We’ll call you " + REPLY + " to talk through the deadline.' : 'We’ll check your deadline and confirm the price " + REPLY + ".') + ' Nothing has been charged.',\n"
   "      doneNote: s.leadPreview ? 'This is a preview, so nothing was sent.' : s.leadFailed.length ? 'We got your request, but ' + s.leadFailed.join(', ') + ' didn’t upload. Please email ' + (s.leadFailed.length > 1 ? 'them' : 'it') + ' to quotes@wequote.com.au.' : 'Need to add something? Email quotes@wequote.com.au.',")
rep('Demo only: nothing was sent and no payment was taken.', '{{ doneNote }}')
rep("it's on its way.</h1>", "we've got it.</h1>")
rep("notes.push('Trades marked “price on request” aren’t charged now. We confirm their price within 2 business hours and add them only once you OK it.');", "notes.push('Trades marked “price on request” aren’t in the total. We confirm their price with you first and add them only once you OK it.');")
rep("req ? 'Not charged now' : l.call", "req ? 'Not in the total' : l.call")
rep("price confirmed within 2 business hours, not charged now'", "we confirm the price with you first'")

rep('grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px">\n<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 600; font-size: 14px">Name', 'grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px">\n<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 600; font-size: 14px">Name')

# ---- 4. contact form
rep('This is a demo, so nothing was sent{{ cFileNote }}. On the live site this message goes to hello@wequote.com.au.', '{{ cDone }}')
rep('PDF, DWG, Excel, Word or images. Up to 20 MB each.', 'PDF, DWG, Excel, Word or photos. Up to 5 files, 10 MB each.')
rep('<button class="btn" onClick="{{ cSubmit }}" style="background: #E8262C; color: #FFFFFF; width: 100%">Send message</button>', HP + '<button class="btn" onClick="{{ cSubmit }}" style="background: #E8262C; color: #FFFFFF; width: 100%">{{ cBtn }}</button>')
rx(r"addCFiles: \(e\) => \{.*?\n      \},\n", """addCFiles: (e) => {
        const p = window.WQLeads.pick(e.target.files, (this.state.cFiles || []).length);
        this.setState({ cFiles: (this.state.cFiles || []).concat(p.files), cErr: p.err });
        try { e.target.value = ''; } catch (er) {}
      },
""")
rx(r"cFileNote: .*?not uploaded' : '',", "cBtn: s.cSending || 'Send message', cDone: s.cDone || '',")
rep("        this.setState({ cSent: true, cErr: '' });\n", """        if (this._cSending) return;
        this._cSending = true;
        this.setState({ cErr: '', cSending: 'Sending…' });
        window.WQLeads.send({ form: 'contact', page: 'Contact page', name: name, company: s.cCo || '', email: email, phone: s.cPhone || '', consent: !!s.cOpt, hp: s.hp, details: 'About: ' + (s.cTopic || "A tender I'm pricing") + '\\n\\n' + s.cMsg.trim() },
          s.cFiles || [], (i, n) => this.setState({ cSending: 'Uploading file ' + i + ' of ' + n + '…' }))
          .then((r) => this.setState({ cSent: true, cSending: '', cDone: r.preview ? 'This is a preview, so nothing was sent.' : 'We’ve got your message and we’ll reply """ + REPLY + """.' + (r.failed.length ? ' ' + r.failed.join(', ') + ' didn’t upload, so please email ' + (r.failed.length > 1 ? 'them' : 'it') + ' to quotes@wequote.com.au.' : '') }), (e) => this.setState({ cSending: '', cErr: e.message }))
          .finally(() => { this._cSending = false; });
""")

# ---- 5. wording elsewhere
rx(r'<details><summary>When do I pay\?</summary><p>.*?</p></details>',
   '<details><summary>When do I pay?</summary><p>Not when you send the form. We check your deadline and price first and reply ' + REPLY + '. If you’re happy, we email you an invoice and start once it’s paid. Regular clients can ask for 14-day account terms. If a trade gets fewer than 3 quotes, that trade drops to $150 and we refund the difference.</p></details>')
rep('priced online, pay at checkout', 'priced online, nothing to pay until we confirm')
rep('Tick the trade, see the price, pay at checkout. If we can’t meet your deadline we refund in full.', 'Tick the trade and see the price. We confirm your deadline before you pay anything.')
rep('specialist trades, price confirmed in 2 business hours', 'specialist trades, priced on request')
rep('Too tight to price online. Call us first.', 'Too tight to price online. Send it and we’ll call you.')
s = s.replace('Call us first', 'We’ll call you')
s = s.replace("'Call us'", "'We’ll call'")  # there's no phone number on the site to call
s = s.replace('within 2 business hours', REPLY)

# ---- 6. legal pages: the privacy policy applies now, the rest are still drafts
rep('DRAFT · These documents are being reviewed by a lawyer and are not yet in force.', 'Our privacy policy applies now. The other documents are drafts still to be reviewed by a lawyer. The terms of service don’t apply to you unless we agree them with you in writing for a job.')
a = s.index('<div class="pgKick2">WEQUOTE · PRIVACY POLICY</div>'); b = s.index('<sc-if value="{{ lgIs_disclaimer }}"', a)
p = s[a:b]
for old, new in [
    ('Last updated 12 December 2026 · Draft v0.1', 'Last updated 28 December 2026'),
    ('<strong>Website visitors and chat users.</strong>', '<strong>Website visitors.</strong>'),
    ('Emails, chat messages, call notes,', 'Emails, website form messages and the files you attach, call notes,'),
    ('such as the account name and PayID or BSB you use for PayTo or bank transfers. Card payments are processed by Stripe, and we never see or store your full card number.', 'such as the account name and BSB you use for bank transfers. We don’t take card payments on this website.'),
    ('Basic technical information when you use our website, such as browser type and pages visited, if we use analytics. We’ll update this policy before adding any analytics or advertising tools.', 'When you send a form, the website or ad link that brought you here. We don’t use analytics or advertising trackers. We’ll update this policy before adding any.'),
    ('through our website, forms, email, phone and chat.', 'through our website forms, email and phone.'),
    ('such as email and file storage (Google Workspace), workflow automation, AI tools, phone and voice services, payment processing (Stripe), email marketing,', 'such as email, forms and file storage (Google Workspace), website hosting (Cloudflare), workflow automation, AI tools, phone and voice services, email marketing,'),
    ('draft comparisons, emails and call notes, and answer simple questions in our website chat.', 'draft comparisons, emails and call notes.'),
    ('We use access controls, two-factor sign-in, encrypted connections', 'We use access controls, encrypted connections'),
]:
    if p.count(old) != 1: sys.exit('live_patch: privacy policy text not found: ' + old[:80])
    p = p.replace(old, new)
s = s[:a] + p + s[b:]
rx(r'<li>Our website chat is an AI assistant\..*?</li>\n', '')

left = [w for w in ('Demo site', 'nothing is sent</div>\n\n<div style="display: flex; justify', '2 business hours', 'Continue to payment') if w in s[:s.index('<!-- ACCOUNT -->')]]
if left: sys.exit('live_patch: demo wording left on public pages: %s' % left)
open(sys.argv[2], 'w', encoding='utf-8').write(s)
