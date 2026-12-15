#!/usr/bin/env python3
"""Add the client login + dashboard (demo) to WeQuote website V6.

Usage: python3 -I acct.py <V6.dc.html in> <V6.dc.html out>
Run after payments.py / payments_checkout.py / build_legal.py (needs the pay screen).
Idempotent guard: refuses to run twice (looks for the ACCOUNT marker).
Anchor based, so it can be re-run on a freshly downloaded V6.

What it adds (all demo, sample data, nothing real):
- 'acct' screen: sign in (Google / Microsoft / email code), sign-up after first
  payment (details + ABN + notification choice app/email/both), dashboard with
  "quote line" per trade, Waiting on you, trade detail with scope approval and
  the subbie question -> client answer (text/voice/file) -> quality check ->
  formal email to subbies (checked by WeQuote before sending), Buy more
  (new tender, add a trade, trade credits), Account (details, alerts, receipts).
- Header "Log in"/"My dashboard", mobile menu + footer links.
- Pay screen override (payCustom) so dashboard purchases use the same checkout,
  and a "create your login" card on the receipt.
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()
if '<!-- ACCOUNT -->' in h:
    sys.exit('already patched')


def rep(old, new, count=1, every=False):
    global h
    n = h.count(old)
    if n == 0 or (not every and n != count):
        sys.exit('anchor problem (%d found): %r' % (n, old[:90]))
    h = h.replace(old, new)


CSS = r"""
.acWrap{max-width:1200px;margin:0 auto;padding:30px 28px 70px;box-sizing:border-box}
.acDemo{display:inline-block;font-size:12.5px;font-weight:800;color:#B3141A;background:#FFE9E8;border-radius:999px;padding:6px 12px;margin-bottom:16px;letter-spacing:.02em}
.acAuth{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:0;border-radius:28px;overflow:hidden;border:1.5px solid #F1DAD9;background:#fff;box-shadow:0 30px 60px -40px rgba(120,20,20,.35)}
.acAuthL{position:relative;background:radial-gradient(ellipse 90% 90% at 80% 10%,#FF4A4F 0%,#E8262C 45%,#B3141A 100%);color:#fff;padding:44px 40px;overflow:hidden}
.acAuthL:before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.09) 1px,transparent 1px);background-size:36px 36px;pointer-events:none}
.acAuthR{padding:40px 38px}
.acKick{display:inline-block;font:700 12px 'JetBrains Mono',monospace;letter-spacing:.12em;border:1px solid rgba(255,255,255,.6);border-radius:999px;padding:7px 12px;margin-bottom:18px;position:relative}
.acH1{font-size:52px;line-height:.98;margin:0 0 14px;position:relative}
.acAuthP{font-size:17px;line-height:1.55;opacity:.93;margin:0 0 24px;max-width:460px;position:relative}
.acPts{display:flex;flex-direction:column;gap:10px;position:relative;font-size:15px;font-weight:600}
.acPts div{display:flex;gap:10px;align-items:flex-start}
.acPts b{flex:0 0 24px;height:24px;border-radius:50%;background:#fff;color:#E8262C;display:flex;align-items:center;justify-content:center;font-size:13px}
.acMini{position:relative;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.35);border-radius:18px;padding:16px 18px;margin:0 0 24px;backdrop-filter:blur(4px)}
.acMiniRow{display:grid;grid-template-columns:88px minmax(0,1fr) 70px;gap:10px;align-items:center;font-size:13px;font-weight:700;padding:5px 0}
.acMiniBar{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
.acMiniBar i{height:8px;border-radius:4px;background:rgba(255,255,255,.28)}
.acMiniBar i.on{background:#fff}
.acMiniBar i.now{background:#FFD8D6;animation:acPulse 1.6s ease-in-out infinite}
@keyframes acPulse{0%,100%{opacity:1}50%{opacity:.35}}
.acH2{font-size:28px;margin:0 0 6px}
.acP{font-size:15px;color:#5A4A49;line-height:1.55;margin:0 0 18px}
.acSso{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:52px;border-radius:14px;border:1.5px solid #E6D3D2;background:#fff;font:700 16px 'Plus Jakarta Sans',sans-serif;color:#1A1A1A;cursor:pointer;margin-bottom:10px}
.acSso:hover{border-color:#E8262C;background:#FFF8F7}
.acOr{display:flex;align-items:center;gap:12px;color:#9A8584;font-size:13px;font-weight:700;margin:14px 0}
.acOr:before,.acOr:after{content:"";flex:1;height:1px;background:#EEDCDB}
.acLab{display:block;font-size:13px;font-weight:700;color:#3F3434;margin:0 0 6px}
.acBtnR{width:100%;margin-top:12px;background:#E8262C;color:#fff}
.acFine{font-size:13px;color:#7A6463;line-height:1.55;margin:12px 0 0}
.acLink{background:none;border:0;padding:0;color:#E8262C;font:inherit;font-weight:700;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.acErr{color:#B3141A;font-weight:700;font-size:14px;margin:10px 0 0}
.acG2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.acChips{display:flex;flex-wrap:wrap;gap:8px}
.acChip{border-radius:999px;padding:9px 14px;font:700 14px 'Plus Jakarta Sans',sans-serif;cursor:pointer;border:1.5px solid #E6D3D2;min-height:40px}
.acOpt{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;border-radius:16px;padding:14px;cursor:pointer;font:inherit;border:1.5px solid #E6D3D2;background:#fff;min-height:44px}
.acOpts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.acHello{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end;justify-content:space-between;margin-bottom:18px}
.acHelloK{font:700 12px 'JetBrains Mono',monospace;letter-spacing:.1em;color:#E8262C;margin-bottom:8px}
.acHelloH{font-size:46px;line-height:1;margin:0 0 8px}
.acTabs{display:flex;gap:6px;border-bottom:1.5px solid #F1DAD9;margin:6px 0 22px;overflow-x:auto}
.acTab{background:none;border:0;border-bottom:3px solid transparent;padding:12px 14px;font:700 15px 'Plus Jakarta Sans',sans-serif;cursor:pointer;white-space:nowrap;margin-bottom:-1.5px}
.acStats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:20px}
.acStat{border-radius:20px;padding:16px 18px;border:1.5px solid #F1DAD9;background:#fff}
.acStatN{font-size:38px;font-weight:800;letter-spacing:-.03em;line-height:1}
.acStatL{font-size:13.5px;font-weight:700;color:#7A6463;margin-top:6px}
.acCols{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:18px;align-items:start}
.acProjHead{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;flex-wrap:wrap;padding:18px 20px 10px;border-top:1.5px solid #F1DAD9}
.acProjHead.first{border-top:0}
.acMono{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:700;letter-spacing:.02em}
.acRow{display:grid;grid-template-columns:62px minmax(0,1.2fr) minmax(0,1.3fr) 104px;gap:12px;align-items:center;width:100%;text-align:left;background:#fff;border:0;border-top:1px dashed #F1DAD9;padding:14px 20px;cursor:pointer;font:inherit;color:#1A1A1A}
.acRow:hover{background:#FFF8F7}
.acCode{font:700 11.5px 'JetBrains Mono',monospace;background:#1A1A1A;color:#fff;border-radius:6px;padding:5px 6px;text-align:center}
.acBars{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
.acBars i{height:9px;border-radius:5px;background:#F3E3E2}
.acPill{display:inline-block;font-size:12.5px;font-weight:800;border-radius:999px;padding:5px 10px;white-space:nowrap}
.acWait{display:block;width:100%;text-align:left;border:1.5px solid #F7C9C7;background:#FFF6F5;border-radius:16px;padding:13px 14px;cursor:pointer;font:inherit;margin-bottom:10px;color:#1A1A1A}
.acWait:hover{border-color:#E8262C}
.acBack{background:none;border:0;padding:8px 0;font:700 14px 'Plus Jakarta Sans',sans-serif;color:#E8262C;cursor:pointer;margin-bottom:6px}
.acLineBig{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));margin:6px 0 4px}
.acStop{position:relative;text-align:center;padding-top:34px}
.acStop:before{content:"";position:absolute;top:13px;left:0;right:0;height:4px;background:var(--ln,#F1DAD9)}
.acStop.s0:before{left:50%}
.acStop.s5:before{right:50%}
.acDot{position:absolute;top:3px;left:50%;margin-left:-12px;width:24px;height:24px;border-radius:50%;box-sizing:border-box;z-index:1}
.acDot.now{box-shadow:0 0 0 0 rgba(232,38,44,.55);animation:acRing 1.8s ease-out infinite}
@keyframes acRing{0%{box-shadow:0 0 0 0 rgba(232,38,44,.5)}100%{box-shadow:0 0 0 14px rgba(232,38,44,0)}}
.acStopL{font-size:13px;font-weight:800;line-height:1.25;padding:0 4px}
.acStopS{font-size:12px;color:#8A7473;margin-top:3px}
.acGate{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;border-radius:999px;padding:6px 11px}
.acKV{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.acKV div{background:#FBF7F4;border-radius:14px;padding:12px 14px}
.acKV b{display:block;font-size:24px;letter-spacing:-.02em}
.acKV span{font-size:12.5px;font-weight:700;color:#7A6463}
.acCh{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;padding:8px 0;border-bottom:1px solid #F4E4E3}
.acCh b{margin-left:auto;font-family:'JetBrains Mono',monospace}
.acThread{display:flex;flex-direction:column;gap:12px;margin:8px 0 6px}
.acMsg{display:flex}
.acBub{max-width:82%;border-radius:20px;padding:12px 15px;font-size:15px;line-height:1.5;position:relative}
.acBubL{font-size:12px;font-weight:800;letter-spacing:.04em;margin-bottom:4px}
.acBubM{font-size:12px;margin-top:6px;opacity:.75}
.acMail{white-space:pre-wrap;font:500 13px/1.55 'JetBrains Mono',ui-monospace,monospace;background:#fff;color:#1A1A1A;border:1px solid #EADADA;border-radius:12px;padding:12px;margin-top:10px}
.acMailBtn{background:none;border:0;padding:0;margin-top:8px;font:700 13px 'Plus Jakarta Sans',sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.acBox{border:1.5px solid #E8262C;border-radius:20px;padding:14px;background:#fff;margin-top:12px}
.acTools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
.acTool{display:inline-flex;align-items:center;gap:7px;border:1.5px solid #E6D3D2;background:#fff;border-radius:999px;padding:9px 14px;font:700 14px 'Plus Jakarta Sans',sans-serif;cursor:pointer;min-height:40px;color:#1A1A1A}
.acAtt{display:inline-flex;align-items:center;gap:6px;background:#FBF1F0;border-radius:999px;padding:6px 6px 6px 12px;font-size:13px;font-weight:700;margin:8px 6px 0 0}
.acAtt button{border:0;background:#fff;border-radius:50%;width:22px;height:22px;cursor:pointer;font-weight:800}
.acTip{background:#FFF7E0;border:1.5px solid #F2D27A;border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.5;margin-top:10px}
.acRec{display:inline-block;width:10px;height:10px;border-radius:50%;background:#E8262C;animation:acPulse 1s infinite}
.acBuy{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.acBuyC{display:flex;flex-direction:column;padding:22px}
.acPrice{font-size:40px;font-weight:800;letter-spacing:-.03em;line-height:1;color:#E8262C}
.acToast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1A1A1A;color:#fff;border-radius:999px;padding:12px 20px;font-weight:700;font-size:14px;z-index:60;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.acAsk{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;background:#1A1A1A;color:#fff;border-radius:20px;padding:16px 18px;margin-bottom:18px}
.acRc{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid #F4E4E3;font-size:14.5px}
.acUrg{display:flex;flex-wrap:wrap;gap:12px;align-items:center;border:1.5px dashed #E6D3D2;border-radius:18px;padding:12px 14px;margin-bottom:16px;background:#fff}
.acUrgOn{display:flex;gap:12px;align-items:flex-start;background:#1A1A1A;color:#fff;border-radius:18px;padding:14px 16px;margin-bottom:16px;font-size:14.5px;line-height:1.5}
.acUrgOn b{color:#FF8A86}
.acLS{display:none}.acLogBtn{white-space:nowrap;display:inline-flex;align-items:center;gap:8px;padding:11px 18px;min-height:46px;font-size:15px;margin-left:10px;border:1.5px solid #1A1A1A !important}
.acCmpWrap{overflow-x:auto;margin:6px -4px 0}
.acCmp{display:grid;grid-template-columns:minmax(150px,1.25fr) repeat(3,minmax(130px,1fr));min-width:560px;font-size:14px}
.acCmp > div{padding:10px 12px;border-bottom:1px solid #F1E6E5;line-height:1.4}
.acCmpH{font-weight:800;font-size:15px;padding-top:14px !important}
.acCmpL{color:#6A5655;font-weight:700;font-size:13px}
.acRecTag{display:inline-block;background:#1C7C3C;color:#fff;font-size:11px;font-weight:800;letter-spacing:.05em;border-radius:999px;padding:3px 8px;margin-bottom:4px}
.acFile{display:inline-flex;align-items:center;gap:8px;border:1.5px solid #E6D3D2;background:#fff;border-radius:12px;padding:9px 12px;font:700 13.5px var(--fb,sans-serif);cursor:pointer;margin:0 8px 8px 0;color:#1A1A1A}
.acFile b{font:700 10.5px 'JetBrains Mono',monospace;background:#E8262C;color:#fff;border-radius:4px;padding:2px 5px}
.acStar{background:none;border:0;font-size:30px;line-height:1;cursor:pointer;padding:2px 3px}
.acSignup{border:2px solid #E8262C;background:linear-gradient(135deg,#FFF6F5,#fff);border-radius:24px;padding:22px;margin-top:16px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}
@media (max-width:980px){.acAuth{grid-template-columns:minmax(0,1fr)}.acCols{grid-template-columns:minmax(0,1fr)}.acBuy{grid-template-columns:minmax(0,1fr)}}
@media (max-width:760px){.mHead{gap:8px !important;padding-left:10px !important;padding-right:10px !important}.mHead > button:first-child svg{width:108px;height:auto}.mHead nav{gap:3px !important}.mHead .btn{white-space:nowrap;margin-left:0 !important}.acLogBtn{padding:9px 11px !important;min-height:40px !important;margin-left:0;gap:6px}.acLogBtn svg{display:none}.acLL{display:none}.acLS{display:inline}.acLogBtn span{font-size:13.5px}.acWrap{padding:20px 14px 60px}.acAuthL{padding:28px 22px}.acAuthR{padding:26px 20px}.acH1{font-size:36px}.acHelloH{font-size:34px}.acStats{grid-template-columns:repeat(2,minmax(0,1fr))}.acG2{grid-template-columns:minmax(0,1fr)}.acOpts{grid-template-columns:minmax(0,1fr)}.acRow{grid-template-columns:50px minmax(0,1fr) 88px;padding:12px 14px}.acRow .acPill{white-space:normal;font-size:11px;padding:4px 8px;text-align:center;line-height:1.25}.acLineCard{overflow-x:auto}.acLineBig{min-width:600px}.acRow .acBars{grid-column:2 / 4;grid-row:2}.acKV b{font-size:20px}.acBub{max-width:92%}.acProjHead{padding:16px 14px 8px}}
"""
rep('</style>\n</helmet>\n<div class="wq"', CSS + '</style>\n</helmet>\n<div class="wq"')

ERR = '<sc-if value="{{ acHasErr }}" hint-placeholder-val="{{ false }}"><div role="alert" class="acErr">{{ acErr }}</div></sc-if>'
GLOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>'
MLOGO = '<svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true"><rect x="0" y="0" width="10" height="10" fill="#F25022"/><rect x="12" y="0" width="10" height="10" fill="#7FBA00"/><rect x="0" y="12" width="10" height="10" fill="#00A4EF"/><rect x="12" y="12" width="10" height="10" fill="#FFB900"/></svg>'

ACCT = """<!-- ACCOUNT -->
<sc-if value="{{ isAcct }}" hint-placeholder-val="{{ false }}">
<div class="acWrap">
<div class="acDemo">DEMO · sample data. No real sign-in, emails or payments.</div>

<sc-if value="{{ acIsAuth }}" hint-placeholder-val="{{ true }}">
<div class="acAuth">
<div class="acAuthL">
<div class="acKick">{{ acAuthKick }}</div>
<h1 class="h acH1">{{ acAuthTitle }}</h1>
<p class="acAuthP">{{ acAuthSub }}</p>
<div class="acMini" aria-hidden="true">
<div style="font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .1em; opacity: .85; margin-bottom: 6px">YOUR QUOTE LINE · LIVE</div>
<div class="acMiniRow"><span>Painting</span><span class="acMiniBar"><i class="on"></i><i class="on"></i><i class="on"></i><i class="now"></i><i></i><i></i></span><span style="text-align: right">2 of 6 in</span></div>
<div class="acMiniRow"><span>Plaster</span><span class="acMiniBar"><i class="on"></i><i class="now"></i><i></i><i></i><i></i><i></i></span><span style="text-align: right">Your OK</span></div>
<div class="acMiniRow"><span>Flooring</span><span class="acMiniBar"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="now"></i><i></i></span><span style="text-align: right">4 of 5 in</span></div>
</div>
<div class="acPts"><div><b>1</b><span>Watch every trade move from RFQ to compared quotes.</span></div><div><b>2</b><span>Answer subbie questions by text, voice note or file. We email them properly.</span></div><div><b>3</b><span>Add a trade or book a new tender in two taps.</span></div></div>
</div>
<div class="acAuthR">

<sc-if value="{{ acIsSignin }}" hint-placeholder-val="{{ true }}">
<h2 class="h acH2">{{ acMethodTitle }}</h2>
<p class="acP">{{ acMethodSub }}</p>
<button class="acSso" onClick="{{ acGoogle }}">""" + GLOGO + """Continue with Google</button>
<button class="acSso" onClick="{{ acMicrosoft }}">""" + MLOGO + """Continue with Microsoft</button>
<div class="acOr">or use your work email</div>
<label class="acLab" for="acEm">Work email</label>
<input id="acEm" class="pgIn2" type="email" autocomplete="email" placeholder="you@yourcompany.com.au" value="{{ acEmail }}" onInput="{{ setAcEmail }}">
""" + ERR + """
<button class="btn acBtnR" onClick="{{ acSendCode }}">Email me a sign-in code</button>
<p class="acFine">No passwords to remember. We email a 6-digit code that works for 10 minutes. One login per person.</p>
<sc-if value="{{ acNotNew }}" hint-placeholder-val="{{ true }}"><div style="border-top: 1px solid #F1DAD9; margin-top: 18px; padding-top: 16px; font-size: 14px; color: #4A3D3C; line-height: 1.6">New to WeQuote? Your login is set up after you book and pay for your first job. <button class="acLink" onClick="{{ goQuote }}">Get a price</button><br><button class="acLink" onClick="{{ acTryDemo }}">Have a look around the demo account →</button></div></sc-if>
</sc-if>

<sc-if value="{{ acIsCode }}" hint-placeholder-val="{{ false }}">
<h2 class="h acH2">Check your email</h2>
<p class="acP">We sent a 6-digit code to <b>{{ acEmailShow }}</b>. It works for 10 minutes.<br><span style="color: #B3141A; font-weight: 700">Demo code: 123456</span></p>
<label class="acLab" for="acCd">Sign-in code</label>
<input id="acCd" class="pgIn2 acMono" inputmode="numeric" autocomplete="one-time-code" placeholder="123456" value="{{ acCode }}" onInput="{{ setAcCode }}" style="font-size: 24px; letter-spacing: .3em; text-align: center">
""" + ERR + """
<button class="btn acBtnR" onClick="{{ acCheckCode }}">{{ acCodeBtn }}</button>
<p class="acFine"><button class="acLink" onClick="{{ acBackSignin }}">Use a different email</button> · <button class="acLink" onClick="{{ acResend }}">Send a new code</button></p>
</sc-if>

<sc-if value="{{ acIsDetails }}" hint-placeholder-val="{{ false }}">
<h2 class="h acH2">Last step: your details</h2>
<p class="acP">{{ acViaNote }}</p>
<div class="acG2">
<label><span class="acLab">Full name</span><input class="pgIn2" autocomplete="name" value="{{ acName }}" onInput="{{ setAcName }}"></label>
<label><span class="acLab">Mobile</span><input class="pgIn2" type="tel" autocomplete="tel" placeholder="04xx xxx xxx" value="{{ acPhone }}" onInput="{{ setAcPhone }}"></label>
<label><span class="acLab">Company</span><input class="pgIn2" autocomplete="organization" value="{{ acCo }}" onInput="{{ setAcCo }}"></label>
<label><span class="acLab">ABN</span><input class="pgIn2 acMono" inputmode="numeric" placeholder="11 digits" value="{{ acAbn }}" onInput="{{ setAcAbn }}"></label>
</div>
<div class="acLab" style="margin-top: 14px">Your role</div>
<div class="acChips"><sc-for list="{{ acRoles }}" as="r" hint-placeholder-count="4"><button class="acChip" onClick="{{ r.pick }}" style="background: {{ r.bg }}; color: {{ r.fg }}; border-color: {{ r.bd }}">{{ r.label }}</button></sc-for></div>
<div class="acLab" style="margin-top: 18px">When something changes on your jobs, how should we tell you?</div>
<div style="font-size: 13px; color: #7A6463; margin: -2px 0 10px">Subbie questions, scopes to approve and quotes ready. You can change this any time.</div>
<div class="acOpts"><sc-for list="{{ acNotifyOpts }}" as="o" hint-placeholder-count="3"><button class="acOpt" onClick="{{ o.pick }}" style="border-color: {{ o.bd }}; background: {{ o.bg }}"><span style="font-size: 20px">{{ o.icon }}</span><span style="font-weight: 800; font-size: 15px">{{ o.label }}</span><span style="font-size: 12.5px; color: #6A5655">{{ o.hint }}</span></button></sc-for></div>
<label style="display: flex; gap: 10px; align-items: flex-start; margin: 16px 0 0; font-size: 14px; color: #3F3434; cursor: pointer"><input type="checkbox" checked="{{ acAgree }}" onChange="{{ toggleAcAgree }}" style="width: 20px; height: 20px; accent-color: #E8262C; margin-top: 1px"><span>I agree to WeQuote's <button class="lgLink" onClick="{{ goLTerms }}">terms of service</button> and <button class="lgLink" onClick="{{ goLPrivacy }}">privacy policy</button>.</span></label>
""" + ERR + """
<button class="btn acBtnR" onClick="{{ acCreate }}">Create my login and open my dashboard</button>
</sc-if>

</div>
</div>
</sc-if>

<sc-if value="{{ acIsDash }}" hint-placeholder-val="{{ false }}">
<div class="acHello">
<div><div class="acHelloK">{{ acCompanyLine }}</div><h1 class="h acHelloH">G'day {{ acFirst }}.</h1><div style="font-size: 16px; color: #5A4A49">{{ acSummary }}</div></div>
<div style="display: flex; flex-wrap: wrap; gap: 10px"><button class="btn" onClick="{{ acTabBuy }}" style="background: #FFFFFF; color: #1A1A1A; border: 1.5px solid #E6D3D2">Buy more</button><button class="btn" onClick="{{ goQuote }}" style="background: #E8262C; color: #FFFFFF">+ New tender</button></div>
</div>
<sc-if value="{{ acAskNotify }}" hint-placeholder-val="{{ false }}"><div class="acAsk"><div><div style="font-weight: 800; font-size: 16px">How should we tell you when something changes?</div><div style="font-size: 13.5px; opacity: .8">Subbie questions, scopes to approve and quotes ready.</div></div><div style="display: flex; flex-wrap: wrap; gap: 8px"><sc-for list="{{ acNotifyOpts }}" as="o" hint-placeholder-count="3"><button class="acChip" onClick="{{ o.pick }}" style="background: #FFFFFF; color: #1A1A1A; border-color: #FFFFFF">{{ o.icon }} {{ o.label }}</button></sc-for></div></div></sc-if>
<div class="acTabs" role="tablist"><sc-for list="{{ acTabs }}" as="t" hint-placeholder-count="3"><button class="acTab" role="tab" onClick="{{ t.go }}" style="color: {{ t.fg }}; border-bottom-color: {{ t.bd }}">{{ t.label }}</button></sc-for></div>

<sc-if value="{{ acTabIsProjects }}" hint-placeholder-val="{{ true }}">
<sc-if value="{{ acNoTrade }}" hint-placeholder-val="{{ true }}">
<div class="acStats"><sc-for list="{{ acStats }}" as="st" hint-placeholder-count="4"><div class="acStat" style="background: {{ st.bg }}; border-color: {{ st.bd }}"><div class="acStatN" style="color: {{ st.fg }}">{{ st.n }}</div><div class="acStatL">{{ st.label }}</div></div></sc-for></div>
<div class="acCols">
<div class="card" style="overflow: hidden">
<div style="display: flex; justify-content: space-between; align-items: center; padding: 18px 20px 4px"><h2 class="h" style="font-size: 22px; margin: 0">Your projects</h2><div style="font-size: 12.5px; color: #8A7473; font-weight: 700">Received → Your approval → Out to subbies → Chasing → Comparing → Done</div></div>
<sc-for list="{{ acRows }}" as="r" hint-placeholder-count="5">
<sc-if value="{{ r.isHead }}" hint-placeholder-val="{{ true }}"><div class="acProjHead"><div><div class="acMono" style="font-size: 12px; color: #E8262C">{{ r.id }}</div><div style="font-weight: 800; font-size: 18px">{{ r.name }}</div></div><div style="font-size: 13px; color: #7A6463; font-weight: 600">{{ r.site }}</div></div></sc-if>
<sc-if value="{{ r.isTrade }}" hint-placeholder-val="{{ false }}"><button class="acRow" onClick="{{ r.open }}"><span class="acCode">{{ r.code }}</span><span><span style="display: block; font-weight: 800; font-size: 15px">{{ r.name }}</span><span style="display: block; font-size: 12.5px; color: #7A6463">{{ r.sub }}</span></span><span class="acBars"><i style="background: {{ r.b0 }}"></i><i style="background: {{ r.b1 }}"></i><i style="background: {{ r.b2 }}"></i><i style="background: {{ r.b3 }}"></i><i style="background: {{ r.b4 }}"></i><i style="background: {{ r.b5 }}"></i></span><span style="text-align: right"><span class="acPill" style="background: {{ r.pbg }}; color: {{ r.pfg }}">{{ r.pill }}</span></span></button></sc-if>
</sc-for>
</div>
<div>
<div class="card" style="padding: 20px">
<h2 class="h" style="font-size: 22px; margin: 0 0 4px">Waiting on you</h2>
<div style="font-size: 13.5px; color: #7A6463; margin-bottom: 14px">{{ acWaitNote }}</div>
<sc-for list="{{ acWaiting }}" as="w" hint-placeholder-count="2"><button class="acWait" onClick="{{ w.open }}"><span style="display: block; font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em">{{ w.kind }}</span><span style="display: block; font-weight: 800; font-size: 15px; margin: 2px 0">{{ w.title }}</span><span style="display: block; font-size: 13px; color: #5A4A49">{{ w.sub }}</span></button></sc-for>
<sc-if value="{{ acNoWaiting }}" hint-placeholder-val="{{ false }}"><div style="background: #EFF8F1; color: #1C7C3C; border-radius: 16px; padding: 16px; font-weight: 700; font-size: 15px">All clear. We're chasing, you're building.</div></sc-if>
</div>
<div class="card" style="padding: 20px; margin-top: 16px">
<h3 class="h" style="font-size: 18px; margin: 0 0 8px">Alerts</h3>
<div style="font-size: 14px; color: #4A3D3C; line-height: 1.55">{{ acNotifyNow }} <button class="acLink" onClick="{{ acTabAccount }}">Change</button></div>
</div>
<div class="card" style="padding: 20px; margin-top: 16px">
<sc-if value="{{ acFbGenIdle }}" hint-placeholder-val="{{ true }}"><h3 class="h" style="font-size: 18px; margin: 0 0 6px">Tell us how we're doing</h3><div style="font-size: 14px; color: #4A3D3C; line-height: 1.55; margin-bottom: 12px">Good or bad, it helps us get better. Takes 30 seconds.</div><button class="btn" onClick="{{ acFbGenStart }}" style="background: #FFFFFF; color: #1A1A1A; border: 1.5px solid #E6D3D2; min-height: 44px; padding: 10px 18px; font-size: 15px">Give feedback</button></sc-if>
<sc-if value="{{ acFbGenOpen }}" hint-placeholder-val="{{ false }}"><div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em">HOW DID WE DO?</div>
<h2 class="h" style="font-size: 22px; margin: 4px 0 6px">{{ acFbTitle }}</h2>
<div style="display: flex; gap: 2px; margin: 6px 0 10px" role="radiogroup" aria-label="Rating"><sc-for list="{{ acFbStars }}" as="st" hint-placeholder-count="5"><button class="acStar" onClick="{{ st.pick }}" style="color: {{ st.fg }}" aria-label="{{ st.label }}">★</button></sc-for></div>
<div class="acLab">What stood out? (pick any)</div>
<div class="acChips" style="margin-bottom: 12px"><sc-for list="{{ acFbTags }}" as="t" hint-placeholder-count="5"><button class="acChip" onClick="{{ t.pick }}" style="background: {{ t.bg }}; color: {{ t.fg }}; border-color: {{ t.bd }}">{{ t.label }}</button></sc-for></div>
<textarea class="pgIn2" rows="3" placeholder="Anything we should keep doing, or do better?" value="{{ acFbTxt }}" onInput="{{ setAcFbTxt }}"></textarea>
<label style="display: flex; gap: 10px; align-items: flex-start; margin: 12px 0 0; font-size: 13.5px; color: #3F3434; cursor: pointer"><input type="checkbox" checked="{{ acFbOk }}" onChange="{{ toggleAcFbOk }}" style="width: 18px; height: 18px; accent-color: #E8262C; margin-top: 1px"><span>You can quote this on the WeQuote website (first name and company only).</span></label>
""" + ERR + """
<button class="btn" onClick="{{ acFbSend }}" style="background: #1A1A1A; color: #FFFFFF; margin-top: 12px; min-height: 46px; padding: 11px 20px; font-size: 15px">Send feedback</button></sc-if>
<sc-if value="{{ acFbGenSent }}" hint-placeholder-val="{{ false }}"><div style="display: flex; gap: 12px; align-items: center"><span style="font-size: 26px">🙏</span><div><div style="font-weight: 800; font-size: 16px">Thanks for the feedback.</div><div style="font-size: 13.5px; color: #5A4A49">Tam reads every one. If something went wrong, we'll be in touch.</div></div></div></sc-if>
</div>
</div>
</div>
</sc-if>

<sc-if value="{{ acHasTrade }}" hint-placeholder-val="{{ false }}">
<button class="acBack" onClick="{{ acCloseTrade }}">← All projects</button>
<div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: flex-end; margin-bottom: 14px">
<div><div class="acMono" style="font-size: 13px; color: #E8262C">{{ acT.ref }}</div><h1 class="h" style="font-size: 40px; line-height: 1; margin: 4px 0 6px">{{ acT.name }}</h1><div style="font-size: 15px; color: #5A4A49">{{ acT.proj }}</div></div>
<span class="acPill" style="background: {{ acT.pbg }}; color: {{ acT.pfg }}; font-size: 14px; padding: 8px 14px">{{ acT.pill }}</span>
</div>
<sc-if value="{{ acCanUrgent }}" hint-placeholder-val="{{ true }}"><div class="acUrg">
<sc-if value="{{ acUrgClosed }}" hint-placeholder-val="{{ true }}"><button class="btn" onClick="{{ acUrgOpen }}" style="background: #1A1A1A; color: #FFFFFF; min-height: 44px; padding: 10px 18px; font-size: 15px">⚑ Request urgent follow-up</button><span style="font-size: 14px; color: #5A4A49; flex: 1 1 240px">Running out of time? We put this trade at the top of our list and chase it first.</span></sc-if>
<sc-if value="{{ acUrgForm }}" hint-placeholder-val="{{ false }}"><div style="width: 100%"><div style="font-weight: 800; font-size: 16px; margin-bottom: 8px">What's the rush?</div><div class="acChips"><sc-for list="{{ acUrgReasons }}" as="u" hint-placeholder-count="4"><button class="acChip" onClick="{{ u.pick }}" style="background: {{ u.bg }}; color: {{ u.fg }}; border-color: {{ u.bd }}">{{ u.label }}</button></sc-for></div><textarea class="pgIn2" rows="2" placeholder="Anything else we should know? (optional)" value="{{ acUrgTxt }}" onInput="{{ setAcUrgTxt }}" style="margin-top: 10px"></textarea>""" + ERR + """<div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px"><button class="btn" onClick="{{ acUrgSend }}" style="background: #E8262C; color: #FFFFFF; min-height: 44px; padding: 10px 18px; font-size: 15px">Flag as urgent</button><button class="acTool" onClick="{{ acUrgCancel }}">Cancel</button></div></div></sc-if>
</div></sc-if>
<sc-if value="{{ acIsUrgent }}" hint-placeholder-val="{{ false }}"><div class="acUrgOn"><span style="font-size: 20px">⚑</span><div><b>Urgent follow-up requested</b> · {{ acUrgWhen }}<br>It's flagged on the WeQuote team dashboard. We'll call the subbies who haven't quoted yet and post an update here.</div></div></sc-if>
<div class="card acLineCard" style="padding: 20px 18px 16px; margin-bottom: 16px">
<div class="acLineBig"><sc-for list="{{ acStops }}" as="p" hint-placeholder-count="5"><div class="acStop {{ p.cls }}" style="--ln: {{ p.ln }}"><span class="acDot {{ p.now }}" style="background: {{ p.bg }}; border: {{ p.bd }}"></span><div class="acStopL" style="color: {{ p.fg }}">{{ p.label }}</div><div class="acStopS">{{ p.sub }}</div></div></sc-for></div>
<div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; justify-content: center"><sc-for list="{{ acGates }}" as="g" hint-placeholder-count="3"><span class="acGate" style="background: {{ g.bg }}; color: {{ g.fg }}">{{ g.icon }} {{ g.label }}</span></sc-for></div>
</div>
<div class="acCols">
<div>
<sc-if value="{{ acScopeNeeds }}" hint-placeholder-val="{{ false }}"><div class="card" style="padding: 20px; border-color: #E8262C; margin-bottom: 16px">
<div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em">NEEDS YOUR OK</div>
<h2 class="h" style="font-size: 22px; margin: 4px 0 6px">Check the scope before RFQs go out</h2>
<p class="acP" style="margin-bottom: 10px">This is what subbies will price. Spot something wrong? Tell us and we'll fix it before anything is sent.</p>
<sc-for list="{{ acScope }}" as="sc" hint-placeholder-count="4"><div class="acRc"><span style="color: #7A6463; font-weight: 700; flex: 0 0 38%">{{ sc.k }}</span><span style="text-align: right">{{ sc.v }}</span></div></sc-for>
<sc-if value="{{ acScopeEditing }}" hint-placeholder-val="{{ false }}"><label class="acLab" style="margin-top: 14px">What should change?</label><textarea class="pgIn2" rows="3" placeholder="e.g. Ceilings in meeting rooms 1–3 are existing, not new. Exclude the kitchen bulkhead." value="{{ acScopeTxt }}" onInput="{{ setAcScopeTxt }}"></textarea></sc-if>
""" + ERR + """
<div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px"><button class="btn" onClick="{{ acApproveScope }}" style="background: #1C7C3C; color: #FFFFFF">✓ Scope is right, send RFQs</button><button class="btn" onClick="{{ acScopeChange }}" style="background: #FFFFFF; color: #1A1A1A; border: 1.5px solid #E6D3D2">{{ acScopeBtn }}</button></div>
</div></sc-if>
<sc-if value="{{ acHasCmp }}" hint-placeholder-val="{{ false }}"><div class="card" style="padding: 20px; margin-bottom: 16px">
<div style="font-size: 12px; font-weight: 800; color: #1C7C3C; letter-spacing: .05em">YOUR COMPARED QUOTES</div>
<h2 class="h" style="font-size: 24px; margin: 4px 0 6px">{{ acCmpTitle }}</h2>
<p class="acP" style="margin-bottom: 8px">Same scope, side by side. Gaps in a quote are priced so you compare like for like. <b style="color: #1C7C3C">Green is our recommendation.</b> It's your call.</p>
<div class="acCmpWrap"><div class="acCmp">
<div class="acCmpH"></div><sc-for list="{{ acCmpCols }}" as="c" hint-placeholder-count="3"><div class="acCmpH" style="background: {{ c.bg }}; border-top: {{ c.bt }}; border-radius: 12px 12px 0 0"><sc-if value="{{ c.rec }}" hint-placeholder-val="{{ false }}"><span class="acRecTag">RECOMMENDED</span><br></sc-if>{{ c.name }}</div></sc-for>
<sc-for list="{{ acCmpRows }}" as="w" hint-placeholder-count="6"><div class="acCmpL" style="font-weight: {{ w.fw }}; color: {{ w.lc }}">{{ w.label }}</div><div style="background: {{ w.b0 }}; color: {{ w.f0 }}; font-weight: {{ w.fw }}">{{ w.c0 }}</div><div style="background: {{ w.b1 }}; color: {{ w.f1 }}; font-weight: {{ w.fw }}">{{ w.c1 }}</div><div style="background: {{ w.b2 }}; color: {{ w.f2 }}; font-weight: {{ w.fw }}">{{ w.c2 }}</div></sc-for>
</div></div>
<div style="background: #EFF8F1; border-radius: 14px; padding: 12px 14px; margin: 14px 0; font-size: 14px; line-height: 1.5; color: #1F4D2C"><b>Why we'd pick {{ acCmpRecName }}:</b> {{ acCmpWhy }}</div>
<div class="acLab">Attachments</div>
<div><sc-for list="{{ acCmpFiles }}" as="f" hint-placeholder-count="4"><button class="acFile" onClick="{{ f.open }}"><b>PDF</b>{{ f.name }}</button></sc-for></div>
<div style="font-size: 12.5px; color: #8A7473; margin-top: 4px">Sample figures for this demo. In the live portal these open the real report and the subbies' original quotes.</div>
</div></sc-if>
<sc-if value="{{ acFbTradeOpen }}" hint-placeholder-val="{{ false }}"><div class="card" style="padding: 20px; margin-bottom: 16px"><div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em">HOW DID WE DO?</div>
<h2 class="h" style="font-size: 22px; margin: 4px 0 6px">{{ acFbTitle }}</h2>
<div style="display: flex; gap: 2px; margin: 6px 0 10px" role="radiogroup" aria-label="Rating"><sc-for list="{{ acFbStars }}" as="st" hint-placeholder-count="5"><button class="acStar" onClick="{{ st.pick }}" style="color: {{ st.fg }}" aria-label="{{ st.label }}">★</button></sc-for></div>
<div class="acLab">What stood out? (pick any)</div>
<div class="acChips" style="margin-bottom: 12px"><sc-for list="{{ acFbTags }}" as="t" hint-placeholder-count="5"><button class="acChip" onClick="{{ t.pick }}" style="background: {{ t.bg }}; color: {{ t.fg }}; border-color: {{ t.bd }}">{{ t.label }}</button></sc-for></div>
<textarea class="pgIn2" rows="3" placeholder="Anything we should keep doing, or do better?" value="{{ acFbTxt }}" onInput="{{ setAcFbTxt }}"></textarea>
<label style="display: flex; gap: 10px; align-items: flex-start; margin: 12px 0 0; font-size: 13.5px; color: #3F3434; cursor: pointer"><input type="checkbox" checked="{{ acFbOk }}" onChange="{{ toggleAcFbOk }}" style="width: 18px; height: 18px; accent-color: #E8262C; margin-top: 1px"><span>You can quote this on the WeQuote website (first name and company only).</span></label>
""" + ERR + """
<button class="btn" onClick="{{ acFbSend }}" style="background: #1A1A1A; color: #FFFFFF; margin-top: 12px; min-height: 46px; padding: 11px 20px; font-size: 15px">Send feedback</button></div></sc-if>
<sc-if value="{{ acFbTradeSent }}" hint-placeholder-val="{{ false }}"><div class="card" style="padding: 18px 20px; margin-bottom: 16px; background: #EFF8F1; border-color: #CBE8D3"><div style="display: flex; gap: 12px; align-items: center"><span style="font-size: 26px">🙏</span><div><div style="font-weight: 800; font-size: 16px">Thanks for the feedback.</div><div style="font-size: 13.5px; color: #5A4A49">Tam reads every one. If something went wrong, we'll be in touch.</div></div></div></div></sc-if>
<div class="card" style="padding: 20px">
<h2 class="h" style="font-size: 22px; margin: 0 0 4px">Questions and updates</h2>
<div style="font-size: 13.5px; color: #7A6463; margin-bottom: 8px">Subbies never see your name or contact details. Everything goes through us.</div>
<div class="acThread"><sc-for list="{{ acMsgs }}" as="m" hint-placeholder-count="4"><div class="acMsg" style="justify-content: {{ m.align }}"><div class="acBub" style="background: {{ m.bg }}; color: {{ m.fg }}; border: {{ m.bd }}"><div class="acBubL" style="color: {{ m.lc }}">{{ m.label }}</div><div>{{ m.text }}</div><sc-if value="{{ m.hasAtt }}" hint-placeholder-val="{{ false }}"><div style="font-size: 13px; font-weight: 700; margin-top: 6px">📎 {{ m.att }}</div></sc-if><div class="acBubM">{{ m.meta }}</div><sc-if value="{{ m.hasMail }}" hint-placeholder-val="{{ false }}"><button class="acMailBtn" onClick="{{ m.toggle }}" style="color: {{ m.lc }}">{{ m.mailBtn }}</button><sc-if value="{{ m.mailOpen }}" hint-placeholder-val="{{ false }}"><div class="acMail">{{ m.mail }}</div></sc-if></sc-if></div></div></sc-for></div>
<sc-if value="{{ acCanAnswer }}" hint-placeholder-val="{{ false }}"><div class="acBox">
<div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em; margin-bottom: 6px">YOUR ANSWER</div>
<textarea class="pgIn2" rows="3" placeholder="Type your answer, or record a voice note. Say which areas, drawings or specs it applies to." value="{{ acAns }}" onInput="{{ setAcAns }}" style="border: 0; padding: 4px 2px"></textarea>
<sc-for list="{{ acAtts }}" as="a" hint-placeholder-count="0"><span class="acAtt">{{ a.name }}<button onClick="{{ a.remove }}" aria-label="Remove">×</button></span></sc-for>
<div class="acTools"><button class="acTool" onClick="{{ acVoice }}" style="border-color: {{ acRecBd }}"><sc-if value="{{ acRecording }}" hint-placeholder-val="{{ false }}"><span class="acRec"></span></sc-if>{{ acRecLabel }}</button><label class="acTool" style="cursor: pointer"><input type="file" multiple onChange="{{ acAddFiles }}" style="display: none">📎 Attach file</label><button class="btn" onClick="{{ acSend }}" style="background: #E8262C; color: #FFFFFF; margin-left: auto; min-height: 44px; padding: 10px 20px; font-size: 15px">Send to WeQuote</button></div>
<sc-if value="{{ acHasTip }}" hint-placeholder-val="{{ false }}"><div class="acTip"><b>Quick check:</b> {{ acTip }}<div style="display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap"><button class="acTool" onClick="{{ acTipMore }}">Add more detail</button><button class="acTool" onClick="{{ acTipSend }}">Send as is</button></div></div></sc-if>
""" + ERR + """
<div class="acFine" style="margin-top: 8px">We turn your answer into a clear, formal email for every subbie on this trade. A real person checks it before it's sent. Voice notes stay with us.</div>
</div></sc-if>
</div>
</div>
<div>
<div class="card" style="padding: 20px">
<div class="acKV"><div><b>{{ acT.invited }}</b><span>Subbies invited</span></div><div><b>{{ acT.quotes }}</b><span>Quotes in</span></div><div><b style="font-size: 16px; line-height: 1.5">{{ acT.closes }}</b><span>Quotes due</span></div></div>
<h3 class="h" style="font-size: 17px; margin: 18px 0 4px">How we're reaching subbies</h3>
<sc-for list="{{ acChannels }}" as="c" hint-placeholder-count="4"><div class="acCh"><span style="font-size: 18px">{{ c.icon }}</span>{{ c.label }}<b>{{ c.n }}</b></div></sc-for>
<div style="font-size: 12.5px; color: #8A7473; margin-top: 10px; line-height: 1.5">Each subbie gets the RFQ by email with a link to our online quote form, then reminders. Subbie names and prices come in your compared report.</div>
</div>
<sc-if value="{{ acScopeDone }}" hint-placeholder-val="{{ true }}"><div class="card" style="padding: 20px; margin-top: 16px">
<h3 class="h" style="font-size: 17px; margin: 0 0 6px">Scope sent to subbies</h3>
<sc-for list="{{ acScope }}" as="sc" hint-placeholder-count="4"><div class="acRc" style="font-size: 13.5px"><span style="color: #7A6463; font-weight: 700; flex: 0 0 40%">{{ sc.k }}</span><span style="text-align: right">{{ sc.v }}</span></div></sc-for>
<div style="font-size: 12.5px; color: #8A7473; margin-top: 10px">Need a change now? Send it as a message and we'll issue an addendum to every subbie.</div>
</div></sc-if>
</div>
</div>
</sc-if>
</sc-if>

<sc-if value="{{ acTabIsBuy }}" hint-placeholder-val="{{ false }}">
<div class="acBuy">
<div class="card acBuyC"><div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em">NEW TENDER</div><h2 class="h" style="font-size: 24px; margin: 6px 0 8px">Book quotes for a new job</h2><p class="acP">Pick trades, size and deadline. Your price shows before you pay, and the job lands here straight after.</p><div class="acPrice">$295<span style="font-size: 16px; color: #5A4A49; font-weight: 700"> + GST a trade</span></div><div style="font-size: 13px; color: #7A6463; margin: 6px 0 18px">$250 each for 3+ trades on one tender. Clean $195.</div><button class="btn" onClick="{{ goQuote }}" style="background: #E8262C; color: #FFFFFF; margin-top: auto">Get a price</button></div>
<div class="card acBuyC"><div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em">ADD A TRADE</div><h2 class="h" style="font-size: 24px; margin: 6px 0 8px">Add a trade to a live project</h2>
<div class="acLab">Project</div><div class="acChips" style="margin-bottom: 12px"><sc-for list="{{ acBuyProjs }}" as="p" hint-placeholder-count="2"><button class="acChip" onClick="{{ p.pick }}" style="background: {{ p.bg }}; color: {{ p.fg }}; border-color: {{ p.bd }}">{{ p.label }}</button></sc-for></div>
<div class="acLab">Trade</div><div class="acChips" style="margin-bottom: 14px"><sc-for list="{{ acBuyTrades }}" as="t" hint-placeholder-count="4"><button class="acChip" onClick="{{ t.pick }}" style="background: {{ t.bg }}; color: {{ t.fg }}; border-color: {{ t.bd }}">{{ t.label }}</button></sc-for></div>
<div class="acPrice">{{ acAddPrice }}<span style="font-size: 16px; color: #5A4A49; font-weight: 700"> + GST</span></div><div style="font-size: 13px; color: #7A6463; margin: 6px 0 18px">{{ acAddNote }}</div>
""" + ERR + """
<button class="btn" onClick="{{ acBuyTrade }}" style="background: #1A1A1A; color: #FFFFFF; margin-top: auto">Add and pay</button></div>
<div class="card acBuyC"><div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em">TRADE CREDITS · PROPOSED</div><h2 class="h" style="font-size: 24px; margin: 6px 0 8px">Pay once, use any time</h2><p class="acP">Pre-buy trades at the $250 rate and use them on any tender. One click to book, no card each time.</p>
<sc-for list="{{ acPacks }}" as="k" hint-placeholder-count="2"><button class="acOpt" onClick="{{ k.pick }}" style="width: 100%; margin-bottom: 8px; border-color: {{ k.bd }}; background: {{ k.bg }}; flex-direction: row; justify-content: space-between; align-items: center"><span style="font-weight: 800; font-size: 16px">{{ k.label }}</span><span style="font-weight: 800; color: #E8262C">{{ k.price }} + GST</span></button></sc-for>
<div style="font-size: 13px; color: #7A6463; margin: 4px 0 18px">You have <b>{{ acCredits }}</b> trade credits. Credits apply to $295 trades.</div>
<button class="btn" onClick="{{ acBuyPack }}" style="background: #1A1A1A; color: #FFFFFF; margin-top: auto">Buy credits</button></div>
</div>
</sc-if>

<sc-if value="{{ acTabIsAccount }}" hint-placeholder-val="{{ false }}">
<div class="acCols">
<div>
<div class="card" style="padding: 22px">
<h2 class="h" style="font-size: 22px; margin: 0 0 8px">Your details</h2>
<sc-for list="{{ acDetails }}" as="d" hint-placeholder-count="5"><div class="acRc"><span style="color: #7A6463; font-weight: 700">{{ d.k }}</span><span style="font-weight: 700; text-align: right">{{ d.v }}</span></div></sc-for>
<div style="font-size: 13px; color: #7A6463; margin-top: 12px; line-height: 1.55">One login per person. Need a colleague on your projects? Email <a href="mailto:hello@wequote.com.au" style="color: #E8262C; font-weight: 700">hello@wequote.com.au</a> and we'll set them up with their own login.</div>
</div>
<div class="card" style="padding: 22px; margin-top: 16px">
<h2 class="h" style="font-size: 22px; margin: 0 0 4px">Alerts</h2>
<div style="font-size: 13.5px; color: #7A6463; margin-bottom: 12px">When a subbie asks a question, a scope needs your OK, or quotes are ready.</div>
<div class="acOpts"><sc-for list="{{ acNotifyOpts }}" as="o" hint-placeholder-count="3"><button class="acOpt" onClick="{{ o.pick }}" style="border-color: {{ o.bd }}; background: {{ o.bg }}"><span style="font-size: 20px">{{ o.icon }}</span><span style="font-weight: 800; font-size: 15px">{{ o.label }}</span><span style="font-size: 12.5px; color: #6A5655">{{ o.hint }}</span></button></sc-for></div>
</div>
</div>
<div>
<div class="card" style="padding: 22px">
<h2 class="h" style="font-size: 22px; margin: 0 0 8px">Receipts</h2>
<sc-for list="{{ acReceipts }}" as="rc" hint-placeholder-count="2"><div class="acRc"><span><span style="display: block; font-weight: 700">{{ rc.what }}</span><span class="acMono" style="font-size: 12px; color: #8A7473">{{ rc.no }} · {{ rc.date }}</span></span><span style="font-weight: 800">{{ rc.amt }}</span></div></sc-for>
<sc-if value="{{ acNoReceipts }}" hint-placeholder-val="{{ false }}"><div style="font-size: 14px; color: #7A6463">No receipts yet.</div></sc-if>
<button class="btn" onClick="{{ goPay }}" style="background: #FFFFFF; color: #1A1A1A; border: 1.5px solid #E6D3D2; margin-top: 14px">Pay an invoice</button>
</div>
<button class="btn" onClick="{{ acSignOut }}" style="background: #1A1A1A; color: #FFFFFF; margin-top: 16px; width: 100%">Sign out</button>
</div>
</div>
</sc-if>
</sc-if>
</div>
<sc-if value="{{ acHasToast }}" hint-placeholder-val="{{ false }}"><div class="acToast" role="status">{{ acToast }}</div></sc-if>
<section style="background: #E8262C; color: #FFFFFF"><div class="pgIn" style="padding-top: 30px; padding-bottom: 26px; text-align: center"><div style="font-size: 14px; opacity: .92">WeQuote · Melbourne, Victoria · <a href="mailto:hello@wequote.com.au" style="color: #FFFFFF; font-weight: 700">hello@wequote.com.au</a></div><div class="pgFootLinks"><button onClick="{{ goHomeTop }}">Home</button><button onClick="{{ goContact }}">Contact</button><button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goPay }}">Pay an invoice</button></div><div class="pgFootLinks lgFootLinks"><button onClick="{{ goLTerms }}">Terms of service</button><button onClick="{{ goLPrivacy }}">Privacy policy</button></div><div class="lgFine">© 2026 WeQuote · ABN 11 751 126 196</div></div></section>
</sc-if>
"""
rep('<!-- PAYMENTS -->', ACCT + '<!-- PAYMENTS -->')

# Receipt: sign-up / dashboard card, before "What happens next"
SIGNUP = """<sc-if value="{{ acRcShow }}" hint-placeholder-val="{{ true }}"><div class="acSignup"><div style="flex: 1 1 280px"><div style="font-size: 12px; font-weight: 800; color: #E8262C; letter-spacing: .05em">{{ acRcKick }}</div><div class="h" style="font-size: 22px; margin: 4px 0 4px">{{ acRcTitle }}</div><div style="font-size: 14.5px; color: #5A4A49; line-height: 1.5">{{ acRcSub }}</div></div><button class="btn" onClick="{{ acRcGo }}" style="background: #E8262C; color: #FFFFFF">{{ acRcBtn }}</button></div></sc-if>
"""
rep('<div class="pyCard" style="margin-top: 16px">\n<h2 class="h" style="font-size: 22px; margin: 0 0 10px">What happens next</h2>',
    SIGNUP + '<div class="pyCard" style="margin-top: 16px">\n<h2 class="h" style="font-size: 22px; margin: 0 0 10px">What happens next</h2>')

# Header, mobile menu, footers
rep('<button class="btn" onClick="{{ goQuote }}" style="background: #E8262C; color: #FFFFFF; padding: 12px 22px; min-height: 46px; font-size: 15px; margin-left: 8px">Get a price</button>',
    '<button class="btn acLogBtn" onClick="{{ goAcct }}" style="background: {{ acLogBg }}; color: {{ acLogFg }}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg><span class="acLL">{{ acNavLabel }}</span><span class="acLS">{{ acNavShort }}</span></button><button class="btn" onClick="{{ goQuote }}" style="background: #E8262C; color: #FFFFFF; padding: 12px 22px; min-height: 46px; font-size: 15px; margin-left: 8px">Get a price</button>')
rep('<button onClick="{{ goContact }}">Contact</button><button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goPay }}">Pay an invoice</button>\n</div></sc-if>',
    '<button onClick="{{ goContact }}">Contact</button><button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goPay }}">Pay an invoice</button><button onClick="{{ goAcct }}">{{ acNavLabel }}</button>\n</div></sc-if>')
rep('<button onClick="{{ goPay }}">Pay an invoice</button></div><div class="pgFootLinks lgFootLinks">',
    '<button onClick="{{ goPay }}">Pay an invoice</button><button onClick="{{ goAcct }}">Client login</button></div><div class="pgFootLinks lgFootLinks">', every=True)

# Logic hooks
rep('return Object.assign(this.chatVals(), this.pageVals(), this.payVals(), {',
    'return Object.assign(this.chatVals(), this.pageVals(), this.payVals(), this.acctVals(), {')
rep('  payJob() {\n', '  payJob() {\n    if (this.state.payCustom) return this.state.payCustom;\n')
rep("goPay: () => this.toScreen('pay', { menuOpen: false, payStep: 'find', payFromQuiz: false,",
    "goPay: () => this.toScreen('pay', { menuOpen: false, payStep: 'find', payFromQuiz: false, payCustom: null, acPending: null,")
rep("goPayFromQuiz: () => this.toScreen('pay', { payStep: 'review', payFromQuiz: true,",
    "goPayFromQuiz: () => this.toScreen('pay', { payCustom: null, acPending: null, payStep: 'review', payFromQuiz: true,")
rep("payDoneHome: () => this.toScreen('home', { payStep: 'find', payFromQuiz: false,",
    "payDoneHome: () => this.toScreen('home', { payCustom: null, acPending: null, payStep: 'find', payFromQuiz: false,")
rep("componentWillUnmount() { clearTimeout(this.payT);", "componentWillUnmount() { clearTimeout(this.payT); clearTimeout(this.acT); clearTimeout(this.acT2); clearInterval(this.acRecI);")

JS = r"""
  // ---------- CLIENT LOGIN + DASHBOARD (demo). Live: Firebase Auth (Google, Microsoft, email link) + Apps Script portal backend. ----------
  acSample() {
    const sc = (a, b, c, d) => [['Scope sheets', a], ['Supply / install', b], ['Exclusions', c], ['Drawings issued', d]];
    return [
      { id: 'WQ-2026-0042', name: 'Office fit-out, Level 3', site: 'Richmond VIC', trades: [
        { code: 'PAINT', name: 'Painting', phase: 3, invited: 6, quotes: 2, closes: 'Fri 18 Dec, 2 pm', scopeOk: true, ch: [6, 6, 4, 2],
          scope: sc('A-201 to A-206, finishes schedule FS-01', 'Supply and install, all paint and access', 'Feature wall vinyl, signage', 'Rev C, 4 Dec'),
          msgs: [
            { who: 'sys', text: 'You confirmed the scope.', meta: 'Mon 7 Dec' },
            { who: 'wq', text: 'RFQ emailed to 6 painters, each with a link to our online quote form.', meta: 'Tue 8 Dec · email + online form' },
            { who: 'wq', text: 'Reminder sent to the 4 painters who hadn’t replied. 2 quotes are in so far.', meta: 'Thu 10 Dec · email' },
            { who: 'sub', label: 'PAINTER 3 · ASKED BY PHONE', text: 'Are the existing ceilings in the open office being repainted, or only the new plasterboard? A-201 doesn’t say.', meta: 'Fri 11 Dec, 3:40 pm', q: true, open: true }] },
        { code: 'PLAST', name: 'Plasterboard & ceilings', phase: 1, invited: 0, quotes: 0, closes: 'Fri 18 Dec, 2 pm', scopeOk: false, ch: [0, 0, 0, 0],
          scope: sc('A-201, A-301 to A-305 (RCP), wall types WT-01 to WT-04', 'Supply and install incl. insulation to WT-02', 'Fire-rated shaft walls (by others)', 'Rev C, 4 Dec'),
          msgs: [{ who: 'wq', text: 'We’ve drafted the scope from your drawings. Please check it before RFQs go out.', meta: 'Fri 11 Dec, 9:15 am' }] },
        { code: 'FLOOR', name: 'Floor coverings', phase: 4, invited: 5, quotes: 4, closes: 'Mon 14 Dec, 12 pm', scopeOk: true, ch: [5, 5, 6, 3],
          scope: sc('A-401 finishes plan, FS-01', 'Supply and install carpet tile, vinyl, skirting', 'Floor prep beyond 3 mm levelling', 'Rev B, 1 Dec'),
          msgs: [
            { who: 'wq', text: 'RFQ emailed to 5 flooring subbies with the online quote form.', meta: 'Mon 30 Nov · email + online form' },
            { who: 'sub', label: 'FLOORING 2 · ASKED BY EMAIL', text: 'Is the carpet tile nominated or can we offer an equal?', meta: 'Wed 2 Dec' },
            { who: 'you', text: 'Nominated product only please (Interface, per FS-01). No equals for this client.', meta: 'Wed 2 Dec' },
            { who: 'wq', text: 'Clarification emailed to all 5 flooring subbies.', meta: 'Thu 3 Dec · checked by WeQuote', mail: 'Subject: WQ-2026-0042-FLOOR · Clarification 1\n\nHi all,\n\nThanks for pricing this job. One of the subcontractors asked whether an equal carpet tile can be offered.\n\nThe builder has confirmed:\n• Nominated product only (Interface, per finishes schedule FS-01). Equal or alternative products will not be accepted for this project.\n\nPlease allow for this in your quote. All other tender documents are unchanged.\n\nKind regards,\nWeQuote, on behalf of the builder' },
            { who: 'wq', text: '4 quotes in. We’re lining them up against the same scope now.', meta: 'Fri 11 Dec' }] }] },
      { id: 'WQ-2026-0031', name: 'Medical centre', site: 'Box Hill VIC', trades: [
        { code: 'TILE', name: 'Wall & floor tiling', phase: 5, invited: 5, quotes: 3, closes: 'Fri 4 Dec, 2 pm', scopeOk: true, ch: [5, 5, 5, 2],
          scope: sc('A-210, A-211, wet area details', 'Supply and install, waterproofing by others', 'Stone benchtops', 'Rev A, 20 Nov'),
          cmp: { cols: ['Tiler A', 'Tiler B', 'Tiler C'], rec: 0, why: 'Lowest price once the gaps are priced, everything in the scope is included, and they can start in 2 weeks.',
            rows: [['Quoted price', ['$38,400', '$41,250', '$36,900'], 'b'], ['Floor tiles, supply & lay', ['✓ Included', '✓ Included', '✓ Included']], ['Wall tiles to wet areas', ['✓ Included', '✓ Included', '✓ Included']],
              ['Floor prep & levelling', ['✓ Included', '✓ Included', '✗ Excluded (+$2,600)']], ['Silicone, trims & angles', ['✓ Included', '✓ Included', '✗ Excluded (+$1,200)']],
              ['Waterproofing', ['By others (per scope)', 'By others (per scope)', 'By others (per scope)']], ['Start & time on site', ['2 wks notice · 3 wks', '3 wks notice · 3 wks', '1 wk notice · 4 wks']],
              ['Quote valid for', ['30 days', '60 days', '30 days']], ['Compared total', ['$38,400', '$41,250', '$40,700'], 't']] },
          msgs: [{ who: 'wq', text: '3 quotes compared. Report and original quotes are below and in your inbox.', meta: 'Fri 4 Dec · report sent', att: 'Comparison report + 3 quotes' }] }] }];
  }
  acMail(ref, tname, q, ans, n) {
    let a = (ans || '').trim().replace(/\s+/g, ' ');
    a = a.charAt(0).toUpperCase() + a.slice(1); if (!/[.!?]$/.test(a)) a += '.';
    const qs = (q || '').trim();
    return 'Subject: ' + ref + ' · Clarification\n\nHi all,\n\nThanks for pricing this job. One of the subcontractors asked:\n“' + qs + '”\n\nThe builder has confirmed:\n• ' + a + '\n\nPlease allow for this in your quote. All other tender documents are unchanged, and quotes are still due as per the RFQ.\n\nKind regards,\nWeQuote, on behalf of the builder';
  }
  acNewProject(job) {
    const s = this.state, list = s.acProjects || [];
    const ref = (s.payRef || 'WQ-2026-' + String(100 + list.length).padStart(4, '0')).toUpperCase();
    const code = (n) => { const t = TRADES.find((x) => n.indexOf(x.name) === 0 || x.name.indexOf(n) === 0); return t ? t.code : n.slice(0, 5).toUpperCase(); };
    return { id: ref, name: job.name.replace(/^Sample job · /, ''), site: 'Just booked', trades: job.lines.map((l) => ({ code: code(l.name), name: l.name, phase: 0, invited: 0, quotes: 0, closes: 'Confirming', scopeOk: true, ch: [0, 0, 0, 0],
      scope: [['Scope sheets', 'Being drafted from your drawings'], ['Supply / install', 'To confirm'], ['Exclusions', 'To confirm'], ['Drawings issued', 'As uploaded']],
      msgs: [{ who: 'sys', text: 'Paid. Thanks!', meta: 'Today' }, { who: 'wq', text: 'We’re checking your deadline and drafting the scope. You’ll get it to approve within 2 business hours.', meta: 'Today' }] })) };
  }
  acApply() {
    const s = this.state, p = s.acPending, rc = { what: (this.payJob().name || 'Payment'), no: s.payReceipt || 'RC-000000', date: this.nice(this.iso(new Date())), amt: '$' + this.payJob().lines.reduce((a, l) => a + l.amt, 0).toLocaleString('en-AU', { minimumFractionDigits: 2 }) };
    let projects = (s.acProjects || []).map((x) => Object.assign({}, x, { trades: x.trades.slice() })), credits = s.acCredits || 0, toast = '';
    if (p && p.kind === 'trade') {
      const pr = projects[p.proj]; const t = TRADES.find((x) => x.code === p.code);
      pr.trades.push({ code: t.code, name: t.name, phase: 1, invited: 0, quotes: 0, closes: 'Confirming', scopeOk: false, ch: [0, 0, 0, 0],
        scope: [['Scope sheets', 'Draft from your drawings'], ['Supply / install', 'Supply and install'], ['Exclusions', 'To confirm'], ['Drawings issued', 'Latest on file']],
        msgs: [{ who: 'sys', text: t.name + ' added and paid.', meta: 'Today' }, { who: 'wq', text: 'Scope drafted from the drawings already on file. Please check it before RFQs go out.', meta: 'Today' }] });
      toast = t.name + ' added to ' + pr.name;
    } else if (p && p.kind === 'credits') { credits += p.n; toast = p.n + ' trade credits added'; }
    else { projects = [this.acNewProject(this.payJob())].concat(projects); toast = 'New project added'; }
    this.toScreen('acct', { acView: 'dash', acTab: 'projects', acProj: null, acTrade: null, acProjects: projects, acCredits: credits, acReceipts: [rc].concat(s.acReceipts || []), acPending: null, payCustom: null, payStep: 'find', payFromQuiz: false, menuOpen: false });
    this.acFlash(toast);
  }
  acFlash(t) { this.setState({ acToast: t }); clearTimeout(this.acT2); this.acT2 = setTimeout(() => this.setState({ acToast: '' }), 2600); }
  acctVals() {
    const s = this.state, view = s.acView || 'signin', user = s.acUser, tab = s.acTab || 'projects', projects = s.acProjects || [];
    const PH = ['Received', 'Your approval', 'Out to subbies', 'Chasing & questions', 'Comparing quotes', 'Done'];
    const err = (t) => this.setState({ acErr: t });
    const okEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((v || '').trim());
    const money = (n) => '$' + n.toLocaleString('en-AU');
    const pillOf = (t) => { const q = t.msgs.some((m) => m.q && m.open); if (!t.scopeOk) return ['Needs your OK', '#E8262C', '#FFFFFF']; if (q) return ['Question for you', '#E8262C', '#FFFFFF']; if (t.phase === 5) return ['Done', '#E3F4E8', '#1C7C3C']; if (t.urgent) return ['Urgent · flagged', '#1A1A1A', '#FFFFFF']; return [PH[t.phase], '#FBF1F0', '#8A2A27']; };
    const subOf = (t) => (t.urgent && t.phase < 5 ? '⚑ Urgent follow-up requested · ' : '') + (t.phase <= 1 ? (t.scopeOk ? 'Drafting the scope' : 'Scope ready for you to check') : t.phase === 5 ? t.quotes + ' quotes compared · report sent' : t.quotes + ' of ' + t.invited + ' quotes in · due ' + t.closes);
    const openTrade = (pi, ti) => () => this.setState({ acTab: 'projects', acProj: pi, acTrade: ti, acErr: '', acAns: '', acAtts: [], acTip: '', acRec: false, acUrgOpen: false, acFbRate: 0, acFbTagsOn: [], acFbTxt: '', acFbOk: false, acScopeEdit: false, acScopeTxt: '', acMailOpen: null }, () => { try { window.scrollTo(0, 0); } catch (e) {} });
    const upd = (pi, ti, fn) => { const ps = projects.map((p, i) => i !== pi ? p : Object.assign({}, p, { trades: p.trades.map((t, j) => j !== ti ? t : fn(Object.assign({}, t, { msgs: t.msgs.slice() }))) })); this.setState({ acProjects: ps }); return ps; };
    const login = (u, extra) => this.toScreen('acct', Object.assign({ acUser: u, acView: 'dash', acTab: 'projects', acProj: null, acTrade: null, acErr: '', acCode: '' }, extra || {}));
    const demoUser = (via, email) => ({ name: 'Sam Nguyen', first: 'Sam', company: 'Demo Builders Pty Ltd', abn: '12 345 678 901', phone: '0400 000 000', role: 'Estimator', email: email || 'sam@demobuilders.com.au', via: via });
    const loginDemo = (via, email) => login(demoUser(via, email), { acProjects: this.acSample(), acCredits: 0, acNotify: s.acNotify || null, acReceipts: [{ what: 'Office fit-out, Level 3 · 3 trades', no: 'RC-104233', date: 'Fri 4 Dec 2026', amt: '$750.00' }, { what: 'Medical centre · Tiling', no: 'RC-103910', date: 'Mon 23 Nov 2026', amt: '$295.00' }] });
    const toDetails = (via) => this.setState({ acView: 'details', acVia: via, acErr: '', acName: s.acName || s.pcName || s.name || '', acEmail: s.acEmail || s.payEmail || s.email || '' });
    const NOTIFY = [['app', '🔔', 'In the app', 'See it on your dashboard. Add it to your phone’s home screen for alerts.'], ['email', '✉️', 'By email', 'One clear email each time something needs you.'], ['both', '⚡', 'Both', 'Recommended. Never miss a subbie question.']];
    const nPick = (k) => () => { this.setState({ acNotify: k }); if (view === 'dash') this.acFlash('Alerts set: ' + NOTIFY.find((n) => n[0] === k)[2].toLowerCase()); };
    const notifyNow = { app: 'You get alerts in the app.', email: 'You get alerts by email.', both: 'You get alerts in the app and by email.' }[s.acNotify] || 'You haven’t picked how to get alerts yet.';

    // rows + waiting
    const rows = [], waiting = []; let inProg = 0, done = 0;
    projects.forEach((p, pi) => {
      rows.push({ isHead: true, isTrade: false, id: p.id, name: p.name, site: p.site });
      p.trades.forEach((t, ti) => {
        const pl = pillOf(t), bar = (i) => i < t.phase || t.phase === 5 ? '#E8262C' : i === t.phase ? '#F7A3A1' : '#F3E3E2';
        rows.push({ isHead: false, isTrade: true, code: t.code, name: t.name, sub: subOf(t), b0: bar(0), b1: bar(1), b2: bar(2), b3: bar(3), b4: bar(4), b5: bar(5), pill: pl[0], pbg: pl[1], pfg: pl[2], open: openTrade(pi, ti) });
        if (t.phase === 5) done++; else inProg++;
        if (!t.scopeOk) waiting.push({ kind: 'SCOPE TO APPROVE', title: t.name + ' · ' + p.name, sub: 'Check the scope so RFQs can go out.', open: openTrade(pi, ti) });
        const q = t.msgs.find((m) => m.q && m.open);
        if (q) waiting.push({ kind: 'SUBBIE QUESTION', title: t.name + ' · ' + p.name, sub: q.text, open: openTrade(pi, ti) });
      });
    });

    // trade detail
    const pi = s.acProj, ti = s.acTrade, P = pi != null ? projects[pi] : null, T = P ? P.trades[ti] : null;
    let acT = { ref: '', name: '', proj: '', pill: '', pbg: '', pfg: '', invited: 0, quotes: 0, closes: '' }, stops = [], gates = [], msgs = [], channels = [], scope = [], qMsg = null;
    if (T) {
      const pl = pillOf(T);
      acT = { ref: P.id + '-' + T.code, name: T.name, proj: P.name + ' · ' + P.site, pill: pl[0], pbg: pl[1], pfg: pl[2], invited: T.invited, quotes: T.quotes, closes: T.closes };
      const subs = ['Docs in', T.scopeOk ? 'Scope approved' : 'Check the scope', T.invited ? T.invited + ' invited' : 'After your OK', 'Reminders + calls', T.quotes + ' quotes', 'Report sent'];
      stops = PH.map((l, i) => { const past = i < T.phase || T.phase === 5, now = i === T.phase && T.phase !== 5; return { label: l, sub: subs[i], cls: 's' + i, ln: i < T.phase ? '#E8262C' : '#F1DAD9', bg: past ? '#E8262C' : '#FFFFFF', bd: past ? '0' : (now ? '6px solid #E8262C' : '3px solid #E6D3D2'), now: now ? 'now' : '', fg: past || now ? '#1A1A1A' : '#9A8584' }; });
      const g = [['Scope confirmed', T.scopeOk], ['3+ quotes in', T.quotes >= 3], ['Report sent', T.phase === 5]];
      gates = g.map((x) => ({ label: x[0], icon: x[1] ? '✓' : '○', bg: x[1] ? '#E3F4E8' : '#F6EEEE', fg: x[1] ? '#1C7C3C' : '#8A7473' }));
      channels = [['✉️', 'RFQ emailed', T.ch[0]], ['🌐', 'Online quote form links', T.ch[1]], ['🔁', 'Reminders sent', T.ch[2]], ['📞', 'Follow-up calls', T.ch[3]]].map((c) => ({ icon: c[0], label: c[1], n: c[2] }));
      scope = T.scope.map((x) => ({ k: x[0], v: x[1] }));
      qMsg = T.msgs.find((m) => m.q && m.open) || null;
      const ST = { sub: ['flex-start', '#FFFFFF', '#1A1A1A', '1.5px solid #F1DAD9', '#E8262C'], you: ['flex-end', '#1A1A1A', '#FFFFFF', '0', '#FFB4B1'], wq: ['flex-start', '#FFE9E8', '#1A1A1A', '0', '#B3141A'], sys: ['center', '#F2F7F3', '#1C7C3C', '0', '#1C7C3C'] };
      msgs = T.msgs.map((m, mi) => { const st = ST[m.who] || ST.wq, key = pi + '-' + ti + '-' + mi, open = s.acMailOpen === key;
        return { align: st[0], bg: st[1], fg: st[2], bd: st[3], lc: st[4], label: m.label || { you: 'YOU', wq: 'WEQUOTE', sys: 'UPDATE', sub: 'SUBBIE' }[m.who], text: m.text, meta: m.meta + (m.q && m.open ? ' · waiting on your answer' : ''), hasAtt: !!m.att, att: m.att || '',
          hasMail: !!m.mail, mailOpen: open, mail: m.mail || '', mailBtn: open ? 'Hide the email' : 'See the email subbies get', toggle: () => this.setState({ acMailOpen: open ? null : key }) }; });
    }
    const sendAnswer = () => {
      const ans = (s.acAns || '').trim(), atts = s.acAtts || [];
      const n = T.invited, ref = P.id + '-' + T.code, mail = this.acMail(ref, T.name, qMsg.text, ans || 'Please see the attached file.', n);
      const voice = atts.some((a) => a.voice), files = atts.filter((a) => !a.voice).map((a) => a.name);
      upd(pi, ti, (t) => { t.msgs = t.msgs.map((m) => m === qMsg ? Object.assign({}, m, { open: false }) : m);
        t.msgs.push({ who: 'you', text: ans || (voice ? 'Voice note' : 'File attached'), att: atts.map((a) => a.name).join(', '), meta: 'Just now' + (voice ? ' · voice note stays with WeQuote' : '') });
        t.msgs.push({ who: 'wq', text: 'Thanks. We’ve written your answer up as a formal clarification for all ' + n + ' ' + t.name.toLowerCase() + ' subbies' + (files.length ? ', with your file attached' : '') + '. A real person is checking it now.', meta: 'Just now · being checked', mail: mail, pend: true });
        return t; });
      this.setState({ acAns: '', acAtts: [], acTip: '', acTipShown: false, acErr: '', acMailOpen: pi + '-' + ti + '-' + (T.msgs.length + 1) });
      this.acFlash('Answer sent to WeQuote');
      clearTimeout(this.acT); this.acT = setTimeout(() => { const ps = (this.state.acProjects || []).map((p, i) => i !== pi ? p : Object.assign({}, p, { trades: p.trades.map((t, j) => j !== ti ? t : Object.assign({}, t, { msgs: t.msgs.map((m) => m.pend ? Object.assign({}, m, { pend: false, text: 'Clarification emailed to all ' + n + ' ' + t.name.toLowerCase() + ' subbies.', meta: 'Just now · checked by WeQuote' }) : m) })) })); this.setState({ acProjects: ps }); }, 4000);
    };

    // buy
    const bp = s.acBuyProj ?? 0, bt = s.acBuyTrade || null, BP = projects[bp];
    const have = BP ? BP.trades.map((t) => t.code) : [];
    const addable = TRADES.filter((t) => have.indexOf(t.code) < 0 && t.code !== 'CONREC');
    const pick = addable.find((t) => t.code === bt) || null;
    const n295 = BP ? BP.trades.filter((t) => { const x = TRADES.find((y) => y.code === t.code); return !x || x.base === 295; }).length : 0;
    const addPrice = pick ? (pick.base === 295 && n295 + 1 >= 3 ? 250 : pick.base) : null;
    const packs = [[5, 1250], [10, 2500]], pk = s.acPack || 5;

    const isNew = !!s.acNew;
    return {
      isAcct: s.screen === 'acct',
      goAcct: () => this.toScreen('acct', { menuOpen: false, acView: user ? 'dash' : 'signin', acNew: user ? s.acNew : false, acErr: '', acProj: null, acTrade: null }),
      cAcct: s.screen === 'acct' ? '#E8262C' : '#1A1A1A', acNavLabel: user ? 'Dashboard' : 'Log in', acNavShort: user ? 'My jobs' : 'Log in', acLogBg: user || s.screen === 'acct' ? '#1A1A1A' : '#FFFFFF', acLogFg: user || s.screen === 'acct' ? '#FFFFFF' : '#1A1A1A',
      acIsAuth: view !== 'dash', acIsSignin: view === 'signin', acIsCode: view === 'code', acIsDetails: view === 'details', acIsDash: view === 'dash' && !!user,
      acAuthKick: isNew ? 'PAID · ONE MORE STEP' : 'CLIENT LOGIN',
      acAuthTitle: isNew ? 'Track this job live.' : 'Your quotes, live.',
      acAuthSub: isNew ? 'Create your login in under a minute. Your job is already waiting on your dashboard.' : 'Every trade, every subbie question and every quote on one page. No more “where are we at?” emails.',
      acMethodTitle: isNew ? 'Create your login' : 'Log in to WeQuote', acMethodSub: isNew ? 'Use your work Google or Microsoft account, or your email.' : 'Use the account you signed up with.',
      acNotNew: !isNew,
      acEmail: s.acEmail || '', setAcEmail: (e) => this.setState({ acEmail: e.target.value, acErr: '' }), acEmailShow: (s.acEmail || '').trim(),
      acGoogle: () => (isNew ? toDetails('Google') : loginDemo('Google')), acMicrosoft: () => (isNew ? toDetails('Microsoft') : loginDemo('Microsoft')),
      acSendCode: () => { if (!okEmail(s.acEmail)) return err('Please enter your work email.'); this.setState({ acView: 'code', acCode: '', acErr: '' }); },
      acCode: s.acCode || '', setAcCode: (e) => this.setState({ acCode: e.target.value.replace(/\D/g, '').slice(0, 6), acErr: '' }),
      acCodeBtn: isNew ? 'Continue' : 'Log in',
      acCheckCode: () => { if ((s.acCode || '') !== '123456') return err('That code doesn’t match. In this demo it’s 123456.'); if (isNew) return toDetails('Email'); loginDemo('Email code', s.acEmail.trim()); },
      acBackSignin: () => this.setState({ acView: 'signin', acErr: '' }), acResend: () => this.acFlash('New code sent (demo)'),
      acTryDemo: () => loginDemo('Demo'),
      acViaNote: s.acVia === 'Email' ? 'Signed in with ' + (s.acEmail || '').trim() + '. Tell us who you are so we can set up your account.' : 'Connected with ' + (s.acVia || 'Google') + '. Check these details and add your company.',
      acName: s.acName || '', acPhone: s.acPhone || '', acCo: s.acCo || '', acAbn: s.acAbn || '',
      setAcName: (e) => this.setState({ acName: e.target.value, acErr: '' }), setAcPhone: (e) => this.setState({ acPhone: e.target.value, acErr: '' }),
      setAcCo: (e) => this.setState({ acCo: e.target.value, acErr: '' }), setAcAbn: (e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 11); this.setState({ acAbn: d.replace(/^(\d{2})(\d{0,3})(\d{0,3})(\d{0,3}).*/, (m, a, b, c, d2) => [a, b, c, d2].filter(Boolean).join(' ')), acErr: '' }); },
      acRoles: ['Estimator', 'Project manager', 'Director', 'Other'].map((r) => { const on = (s.acRole || '') === r; return { label: r, bg: on ? '#1A1A1A' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1A1A1A', bd: on ? '#1A1A1A' : '#E6D3D2', pick: () => this.setState({ acRole: r, acErr: '' }) }; }),
      acNotifyOpts: NOTIFY.map((n) => { const on = s.acNotify === n[0]; return { icon: n[1], label: n[2], hint: n[3], bd: on ? '#E8262C' : '#E6D3D2', bg: on ? '#FFF6F5' : '#FFFFFF', pick: nPick(n[0]) }; }),
      acAgree: !!s.acAgree, toggleAcAgree: () => this.setState({ acAgree: !s.acAgree, acErr: '' }),
      acCreate: () => {
        const abn = (s.acAbn || '').replace(/\D/g, ''), w = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
        const abnOk = abn.length === 11 && abn.split('').map(Number).map((d, i) => (i === 0 ? d - 1 : d) * w[i]).reduce((a, b) => a + b, 0) % 89 === 0;
        if ((s.acName || '').trim().split(/\s+/).length < 2) return err('Please add your full name.');
        if (!(s.acCo || '').trim()) return err('Please add your company name.');
        if (!abnOk) return err('That ABN doesn’t check out. Please use the 11-digit ABN on your invoices.');
        if ((s.acPhone || '').replace(/\D/g, '').length < 9) return err('Please add a mobile number in case we need to reach you about a deadline.');
        if (!s.acRole) return err('Please pick your role.');
        if (!s.acNotify) return err('Please choose how you’d like to get alerts.');
        if (!s.acAgree) return err('Please tick the box to agree to the terms.');
        const nm = s.acName.trim();
        this.setState({ acUser: { name: nm, first: nm.split(/\s+/)[0], company: s.acCo.trim(), abn: s.acAbn, phone: s.acPhone, role: s.acRole, email: (s.acEmail || s.payEmail || '').trim() || 'you@company.com.au', via: s.acVia || 'Email' }, acNew: false, acProjects: [], acReceipts: [], acCredits: 0 }, () => this.acApply());
      },
      acFirst: user ? user.first : '', acCompanyLine: user ? (user.company + ' · ' + user.role).toUpperCase() : '',
      acSummary: inProg + (inProg === 1 ? ' trade' : ' trades') + ' on the go' + (waiting.length ? ', ' + waiting.length + (waiting.length === 1 ? ' thing needs' : ' things need') + ' you.' : '. Nothing needs you right now.'),
      acAskNotify: !!user && !s.acNotify,
      acTabs: [['projects', 'Projects'], ['buy', 'Buy more'], ['account', 'Account']].map((t) => ({ label: t[1] + (t[0] === 'projects' && waiting.length ? ' (' + waiting.length + ')' : ''), fg: tab === t[0] ? '#E8262C' : '#5A4A49', bd: tab === t[0] ? '#E8262C' : 'transparent', go: () => this.setState({ acTab: t[0], acProj: null, acTrade: null, acErr: '' }) })),
      acTabIsProjects: tab === 'projects', acTabIsBuy: tab === 'buy', acTabIsAccount: tab === 'account',
      acTabBuy: () => this.setState({ acTab: 'buy', acProj: null, acTrade: null, acErr: '' }), acTabAccount: () => this.setState({ acTab: 'account', acProj: null, acTrade: null }),
      acNoTrade: !T, acHasTrade: !!T,
      acStats: [[inProg, 'Trades in progress', '#1A1A1A'], [waiting.length, 'Waiting on you', '#E8262C'], [done, 'Done', '#1C7C3C'], [s.acCredits || 0, 'Trade credits', '#1A1A1A']].map((x, i) => ({ n: x[0], label: x[1], fg: x[2], bg: i === 1 && x[0] ? '#FFF6F5' : '#FFFFFF', bd: i === 1 && x[0] ? '#F7C9C7' : '#F1DAD9' })),
      acRows: rows, acWaiting: waiting, acNoWaiting: !waiting.length, acWaitNote: waiting.length ? 'Answer these and we keep things moving.' : 'Nothing for you right now.',
      acNotifyNow: notifyNow,
      acCloseTrade: () => this.setState({ acProj: null, acTrade: null, acErr: '' }),
      acT: acT, acStops: stops, acGates: gates, acMsgs: msgs, acChannels: channels, acScope: scope,
      acScopeNeeds: !!T && !T.scopeOk, acScopeDone: !!T && T.scopeOk, acScopeEditing: !!s.acScopeEdit, acScopeTxt: s.acScopeTxt || '',
      setAcScopeTxt: (e) => this.setState({ acScopeTxt: e.target.value, acErr: '' }), acScopeBtn: s.acScopeEdit ? 'Send this change' : 'Something’s wrong',
      acApproveScope: () => { upd(pi, ti, (t) => { t.scopeOk = true; t.phase = 2; t.invited = 7; t.ch = [7, 7, 0, 0]; t.closes = t.closes === 'Confirming' ? 'Per your deadline' : t.closes; t.msgs.push({ who: 'sys', text: 'You approved the scope.', meta: 'Just now' }); t.msgs.push({ who: 'wq', text: 'RFQ emailed to 7 subbies, each with a link to our online quote form. We’ll chase from here.', meta: 'Just now · email + online form' }); return t; }); this.setState({ acScopeEdit: false }); this.acFlash('Scope approved. RFQs on their way.'); },
      acScopeChange: () => { if (!s.acScopeEdit) return this.setState({ acScopeEdit: true }); const v = (s.acScopeTxt || '').trim(); if (v.length < 8) return err('Tell us what should change, so we can fix it.'); upd(pi, ti, (t) => { t.msgs.push({ who: 'you', text: 'Scope change: ' + v, meta: 'Just now' }); t.msgs.push({ who: 'wq', text: 'Got it. We’ll update the scope and send it back to you to approve, usually within 2 business hours.', meta: 'Just now' }); return t; }); this.setState({ acScopeEdit: false, acScopeTxt: '' }); this.acFlash('Change sent to WeQuote'); },
      acCanUrgent: !!T && T.phase >= 2 && T.phase < 5 && !T.urgent, acIsUrgent: !!T && !!T.urgent && T.phase < 5, acUrgWhen: T && T.urgent ? T.urgent.when + ' · ' + T.urgent.why : '',
      acUrgClosed: !s.acUrgOpen, acUrgForm: !!s.acUrgOpen, acUrgOpen: () => this.setState({ acUrgOpen: true, acUrgWhy: '', acUrgTxt: '', acErr: '' }), acUrgCancel: () => this.setState({ acUrgOpen: false, acErr: '' }),
      acUrgReasons: ['Tender closes sooner', 'Client is pushing', 'Need numbers today', 'Other'].map((u) => { const on = s.acUrgWhy === u; return { label: u, bg: on ? '#1A1A1A' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1A1A1A', bd: on ? '#1A1A1A' : '#E6D3D2', pick: () => this.setState({ acUrgWhy: u, acErr: '' }) }; }),
      acUrgTxt: s.acUrgTxt || '', setAcUrgTxt: (e) => this.setState({ acUrgTxt: e.target.value }),
      acUrgSend: () => { if (!s.acUrgWhy) return err('Pick a reason so we know how fast to move.'); const why = s.acUrgWhy, note = (s.acUrgTxt || '').trim(), d = new Date(), when = 'Today ' + d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
        upd(pi, ti, (t) => { t.urgent = { when: when, why: why }; t.msgs.push({ who: 'you', text: '⚑ Urgent follow-up: ' + why + (note ? '. ' + note : ''), meta: 'Just now' }); t.msgs.push({ who: 'wq', text: 'Flagged as urgent on our team dashboard. We’re calling the ' + Math.max(0, t.invited - t.quotes) + ' subbies who haven’t quoted yet and will update you here.', meta: 'Just now · urgent' }); return t; });
        this.setState({ acUrgOpen: false, acUrgWhy: '', acUrgTxt: '' }); this.acFlash('Flagged as urgent. We’re on it.'); },
      acHasCmp: !!T && !!T.cmp, acCmpTitle: T && T.cmp ? T.cmp.cols.length + ' quotes, ' + T.name.toLowerCase() : '',
      acCmpCols: T && T.cmp ? T.cmp.cols.map((n, i) => ({ name: n, rec: i === T.cmp.rec, bg: i === T.cmp.rec ? '#E6F5EA' : 'transparent', bt: i === T.cmp.rec ? '3px solid #1C7C3C' : '3px solid transparent' })) : [],
      acCmpRows: T && T.cmp ? T.cmp.rows.map((w) => { const o = { label: w[0], fw: w[2] ? '800' : '500', lc: w[2] === 't' ? '#1A1A1A' : '#6A5655' }; [0, 1, 2].forEach((i) => { const v = w[1][i] || ''; o['c' + i] = v; o['b' + i] = i === T.cmp.rec ? '#E6F5EA' : (w[2] === 't' ? '#FBF7F4' : 'transparent'); o['f' + i] = v.indexOf('✗') === 0 ? '#B3141A' : (v.indexOf('✓') === 0 ? '#1C7C3C' : '#1A1A1A'); }); return o; }) : [],
      acCmpRecName: T && T.cmp ? T.cmp.cols[T.cmp.rec] : '', acCmpWhy: T && T.cmp ? T.cmp.why : '',
      acCmpFiles: T && T.cmp ? [P.id + '-' + T.code + ' comparison report'].concat(T.cmp.cols.map((n) => 'Original quote · ' + n)).map((n) => ({ name: n, open: () => this.acFlash('Demo: the PDF opens here in the live portal') })) : [],
      ...(() => {
        const sent = s.acFbSent || {}, ref = T ? P.id + '-' + T.code : 'general', rate = s.acFbRate || 0, tags = s.acFbTagsOn || [];
        const RL = ['Poor', 'Not great', 'OK', 'Good', 'Excellent'];
        return {
          acFbTitle: T ? 'Rate this job: ' + T.name.toLowerCase() : 'Rate WeQuote',
          acFbTradeOpen: !!T && T.phase === 5 && !sent[ref], acFbTradeSent: !!T && !!sent[ref],
          acFbGenIdle: !T && !s.acFbGen && !sent.general, acFbGenOpen: !T && !!s.acFbGen && !sent.general, acFbGenSent: !T && !!sent.general,
          acFbGenStart: () => this.setState({ acFbGen: true, acFbRate: 0, acFbTagsOn: [], acFbTxt: '', acFbOk: false, acErr: '' }),
          acFbStars: [1, 2, 3, 4, 5].map((n) => ({ label: n + ' of 5, ' + RL[n - 1], fg: n <= rate ? '#F2A90F' : '#E6D3D2', pick: () => this.setState({ acFbRate: n, acErr: '' }) })),
          acFbTags: ['Saved me time', 'Quote quality', 'Kept me updated', 'Clear comparison', 'Value for money', 'Something went wrong'].map((t) => { const on = tags.indexOf(t) >= 0; return { label: t, bg: on ? '#1A1A1A' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1A1A1A', bd: on ? '#1A1A1A' : '#E6D3D2', pick: () => this.setState({ acFbTagsOn: on ? tags.filter((x) => x !== t) : tags.concat([t]) }) }; }),
          acFbTxt: s.acFbTxt || '', setAcFbTxt: (e) => this.setState({ acFbTxt: e.target.value, acErr: '' }),
          acFbOk: !!s.acFbOk, toggleAcFbOk: () => this.setState({ acFbOk: !s.acFbOk }),
          acFbSend: () => {
            if (!rate) return err('Tap the stars to rate us first.');
            const txt = (s.acFbTxt || '').trim(), stars = '★'.repeat(rate) + '☆'.repeat(5 - rate);
            if (T) upd(pi, ti, (t) => { t.msgs.push({ who: 'you', text: 'Feedback ' + stars + (tags.length ? ' · ' + tags.join(', ') : '') + (txt ? ': ' + txt : ''), meta: 'Just now' }); return t; });
            this.setState({ acFbSent: Object.assign({}, sent, { [ref]: true }), acFbGen: false, acFbRate: 0, acFbTagsOn: [], acFbTxt: '', acFbOk: false, acErr: '' });
            this.acFlash('Thanks! Feedback sent.');
          }
        };
      })(),
      acCanAnswer: !!qMsg, acAns: s.acAns || '', setAcAns: (e) => this.setState({ acAns: e.target.value, acErr: '', acTip: '' }),
      acAtts: (s.acAtts || []).map((a, i) => ({ name: a.name, remove: () => this.setState({ acAtts: (s.acAtts || []).filter((x, j) => j !== i) }) })),
      acAddFiles: (e) => { const f = Array.from((e.target && e.target.files) || []).slice(0, 3).map((x) => ({ name: x.name })); this.setState({ acAtts: (s.acAtts || []).concat(f).slice(0, 3), acErr: '' }); },
      acRecording: !!s.acRec, acRecBd: s.acRec ? '#E8262C' : '#E6D3D2', acRecLabel: s.acRec ? 'Stop · 0:' + String(s.acRecSec || 0).padStart(2, '0') : '🎙️ Voice note',
      acVoice: () => {
        if (!s.acRec) { this.setState({ acRec: true, acRecSec: 0 }); clearInterval(this.acRecI); this.acRecI = setInterval(() => this.setState({ acRecSec: Math.min(59, (this.state.acRecSec || 0) + 1) }), 1000); return; }
        clearInterval(this.acRecI); const sec = Math.max(3, s.acRecSec || 0);
        this.setState({ acRec: false, acAtts: (s.acAtts || []).concat([{ name: 'Voice note 0:' + String(sec).padStart(2, '0'), voice: true }]).slice(0, 3), acAns: (s.acAns || '').trim() ? s.acAns : 'Repaint the existing ceilings in the open office only. Meeting rooms 1 to 3 are new plasterboard, so paint those as new work.' });
        this.acFlash('Voice note added. Check the words we heard.');
      },
      acHasTip: !!s.acTip, acTip: s.acTip || '',
      acSend: () => {
        if (s.acRec) return err('Stop the recording first.');
        const a = (s.acAns || '').trim();
        if (!a && !(s.acAtts || []).length) return err('Type an answer, record a voice note or attach a file.');
        const vague = a && (a.split(/\s+/).length < 6 || /^(yes|no|yep|nah|ok|okay|same|tbc|as per|see (dwg|drawings?)|not sure|whatever)\b/i.test(a));
        if (vague && !s.acTipShown) return this.setState({ acTip: 'Subbies price exactly what they’re told. “' + (a.length > 40 ? a.slice(0, 40) + '…' : a) + '” might not be enough. Try saying which areas, drawings or specs it covers, and whether it adds or removes work.', acTipShown: true });
        sendAnswer();
      },
      acTipMore: () => this.setState({ acTip: '' }), acTipSend: () => sendAnswer(),
      acBuyProjs: projects.filter((p) => p.trades.some((t) => t.phase < 5)).map((p) => { const i = projects.indexOf(p), on = i === bp; return { label: p.name, bg: on ? '#1A1A1A' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1A1A1A', bd: on ? '#1A1A1A' : '#E6D3D2', pick: () => this.setState({ acBuyProj: i, acBuyTrade: null, acErr: '' }) }; }),
      acBuyTrades: addable.map((t) => { const on = t.code === bt; return { label: t.name, bg: on ? '#E8262C' : '#FFFFFF', fg: on ? '#FFFFFF' : '#1A1A1A', bd: on ? '#E8262C' : '#E6D3D2', pick: () => this.setState({ acBuyTrade: t.code, acErr: '' }) }; }),
      acAddPrice: addPrice ? money(addPrice) : '$—', acAddNote: !pick ? 'Pick a trade to see the price.' : (addPrice === 250 ? 'Bundle rate: this makes 3+ trades on this tender.' : pick.base === 295 ? 'Add one more $295 trade to this tender and both drop to $250.' : 'Standard price for this trade.'),
      acBuyTrade: () => { if (!pick || !BP) return err('Pick a project and a trade first.'); this.toScreen('pay', { payCustom: { name: BP.name + ' · add a trade', lines: [{ name: pick.name, sub: 'Added to ' + BP.id + (addPrice === 250 ? ' · bundle rate' : ''), amt: addPrice }] }, acPending: { kind: 'trade', proj: bp, code: pick.code }, payStep: 'review', payFromQuiz: false, payRef: BP.id, payEmail: user ? user.email : '', payAgree: false, payErr: '', acErr: '' }); },
      acPacks: packs.map((k) => { const on = pk === k[0]; return { label: k[0] + ' trade credits', price: money(k[1]), bd: on ? '#E8262C' : '#E6D3D2', bg: on ? '#FFF6F5' : '#FFFFFF', pick: () => this.setState({ acPack: k[0] }) }; }),
      acCredits: s.acCredits || 0,
      acBuyPack: () => { const k = packs.find((x) => x[0] === pk); this.toScreen('pay', { payCustom: { name: 'Trade credits', lines: [{ name: k[0] + ' trade credits', sub: '$250 each · use on any tender', amt: k[1] }] }, acPending: { kind: 'credits', n: k[0] }, payStep: 'review', payFromQuiz: false, payRef: 'WQ-2026-CR' + String(k[0]).padStart(2, '0'), payEmail: user ? user.email : '', payAgree: false, payErr: '' }); },
      acDetails: user ? [['Name', user.name], ['Company', user.company], ['ABN', user.abn], ['Role', user.role], ['Email', user.email], ['Mobile', user.phone], ['Signs in with', user.via]].map((d) => ({ k: d[0], v: d[1] })) : [],
      acReceipts: s.acReceipts || [], acNoReceipts: !(s.acReceipts || []).length,
      acSignOut: () => this.toScreen('home', { acUser: null, acView: 'signin', acProjects: [], acReceipts: [], acCredits: 0, acNotify: null, acProj: null, acTrade: null, acEmail: '', acCode: '' }),
      acErr: s.acErr || '', acHasErr: !!s.acErr, acHasToast: !!s.acToast, acToast: s.acToast || '',
      // receipt card
      acRcShow: s.screen === 'pay',
      acRcKick: user ? 'YOUR DASHBOARD' : 'TRACK THIS JOB LIVE',
      acRcTitle: user ? (s.acPending && s.acPending.kind === 'credits' ? 'Credits ready to use' : 'It’s on your dashboard') : 'Create your client login',
      acRcSub: user ? 'See it move from RFQ to compared quotes, and answer subbie questions as they come in.' : 'Sign in with Google, Microsoft or your email. Watch each trade move, answer subbie questions by text, voice or file, and book more in two taps.',
      acRcBtn: user ? 'Open my dashboard →' : 'Create my login →',
      acRcGo: () => (user ? this.acApply() : this.toScreen('acct', { acView: 'signin', acNew: true, acEmail: s.payEmail || s.email || '', acErr: '' }))
    };
  }

"""
rep('  iso(d) { return d.getFullYear()', JS + '  iso(d) { return d.getFullYear()')

open(dst, 'w', encoding='utf-8').write(h)
print('ok')
