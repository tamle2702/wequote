# Extra pages for V6 (Tam 12/12/2026): Who we are, Our values, Contact + new nav with phone menu.
R = '#E8262C'

NAV = '''<nav class="mNav" style="display: flex; align-items: center; gap: 2px">
<button class="nl nb" onClick="{{ goHomeTop }}" style="color: {{ cHome }}">Home</button>
<button class="nl nb" onClick="{{ goHow }}">How it works</button>
<button class="nl nb" onClick="{{ goPricing }}">Pricing</button>
<button class="nl nb" onClick="{{ goAbout }}" style="color: {{ cAbout }}">Who we are</button>
<button class="nl nb" onClick="{{ goValues }}" style="color: {{ cValues }}">Our values</button>
<button class="nl nb" onClick="{{ goContact }}" style="color: {{ cContact }}">Contact</button>
<button class="btn" onClick="{{ goQuote }}" style="background: #E8262C; color: #FFFFFF; padding: 12px 22px; min-height: 46px; font-size: 15px; margin-left: 8px">Get a price</button>
<button class="mMenuBtn" onClick="{{ toggleMenu }}" aria-label="Menu">{{ menuIcon }}</button>
</nav>'''

MENU = '''<sc-if value="{{ menuOpen }}" hint-placeholder-val="{{ false }}"><div class="mMenu">
<button onClick="{{ goHomeTop }}">Home</button><button onClick="{{ goHow }}">How it works</button><button onClick="{{ goPricing }}">Pricing</button>
<button onClick="{{ goAbout }}">Who we are</button><button onClick="{{ goValues }}">Our values</button>
<button onClick="{{ goContact }}">Contact</button><button onClick="{{ goFaq }}">FAQ</button>
</div></sc-if>'''


def banner(kicker, title, sub):
    return f'''<section class="pgBan"><div class="pgBanGrid"></div><div class="pgIn" style="position: relative; padding-top: 72px; padding-bottom: 64px">
<div class="pgKick">{kicker}</div><h1 class="h pgH1">{title}</h1><p class="pgSub">{sub}</p></div></section>'''


ABOUT = banner('WHO WE ARE', 'Estimators should price jobs, not chase quotes.',
               'WeQuote is a Melbourne quote-sourcing service for commercial builders and estimators. We find the right subcontractors, send clear RFQs, chase every reply and hand you comparable quotes before your tender closes.') + '''
<section class="pgIn pgSec">
<div class="pgGrid2">
<div>
<div class="pgKick2">WHY WE EXIST</div>
<h2 class="h pgH2">Chasing is the hidden cost of every tender.</h2>
<p class="pgP">Sending RFQs is quick. Getting three real, comparable quotes back is not. It's the follow-up emails, the calls, the scopes that don't line up and the quote that arrives two minutes before close. That time comes straight out of pricing and winning work.</p>
<p class="pgP">We take that whole job off your desk. You send the tender, we do the chasing, and you get one clear answer per trade.</p>
</div>
<div class="card pgFounder">
<div style="display: flex; align-items: center; gap: 16px; margin-bottom: 14px"><div class="pgMono">TL</div><div><div style="font-weight: 800; font-size: 20px">Tam Le</div><div style="color: #8A5A58; font-weight: 600">Founder · Civil engineer, Melbourne</div></div></div>
<p class="pgP" style="margin: 0">Tam started WeQuote to give estimators back the hours they lose chasing subbie quotes, so tender time goes into pricing and winning work.</p>
</div>
</div>
<div class="pgFacts">
<div class="pgFact"><b>Where</b><span>Commercial projects across Melbourne</span></div>
<div class="pgFact"><b>Starter trades</b><span>Painting, plasterboard and ceilings, floor coverings, tiling, builders cleans, concrete rectification</span></div>
<div class="pgFact"><b>Our promise</b><span>3 or more comparable quotes per trade, or that trade drops to $150</span></div>
<div class="pgFact"><b>In your name?</b><span>Only if you say so. Nothing goes out in your name without your OK</span></div>
</div>
<div class="pgCta"><div><div class="h" style="font-size: 28px">Got a tender on now?</div><div style="opacity: .9">Price it in about a minute.</div></div><button class="btn" onClick="{{ goQuote }}" style="background: #FFFFFF; color: #E8262C">Get a price →</button></div>
</section>'''

VALUES_LIST = [
    ('Your time is the product', 'We measure ourselves by the hours you get back.', 'You send the tender once. Every follow-up email and call after that is ours.'),
    ('Fair to subbies', 'Good quotes come from subbies who are treated well.', 'Clear scopes, real quantities, a simple form and realistic deadlines. We only invite subbies who do that work, and we never spam.'),
    ('Like for like, no spin', 'The cheapest quote on paper is rarely the cheapest on site.', 'We line every quote up against the same scope, price the gaps openly and attach the originals so you can check our work.'),
    ('Your name, your call', 'Your relationships with subbies are yours.', 'RFQs go out from WeQuote by default. Nothing is sent in your name unless you say so.'),
    ('Straight about deadlines', 'Bad news early beats bad news at 1:58 pm.', 'If a trade is running thin, you hear about it while there is still time to act, not when the tender closes.'),
    ('Your tender stays yours', 'Drawings, prices and contacts are confidential.', 'We use your documents only for your job and never share your prices to win other work.'),
]


def _values():
    cards = ''.join(f'''<div class="card pgVal"><div class="pgNum">{i + 1:02d}</div><div class="h pgVT">{t}</div><div class="pgVL">{l}</div><div class="pgVP"><b>In practice:</b> {p}</div></div>'''
                    for i, (t, l, p) in enumerate(VALUES_LIST))
    return banner('OUR VALUES', 'How we work, in plain words.',
                  'Six rules we hold ourselves to on every tender, for builders and for the subbies who price the work.') + f'''
<section class="pgIn pgSec"><div class="pgVals">{cards}</div></section>'''


VALUES = _values()

CONTACT = banner('CONTACT', 'Talk to a real person.',
                 'Questions about a tender, pricing, or joining our subcontractor list? Get in touch and we’ll get back to you.') + '''
<section class="pgIn pgSec"><div class="pgGrid2" style="align-items: start">
<div style="display: flex; flex-direction: column; gap: 14px">
<div class="card pgC"><div class="pgCK">GENERAL ENQUIRIES</div><a class="pgCL" href="mailto:hello@wequote.com.au">hello@wequote.com.au</a><div class="pgCN">Questions about how it works or pricing.</div></div>
<div class="card pgC"><div class="pgCK">SEND A TENDER</div><a class="pgCL" href="mailto:quotes@wequote.com.au">quotes@wequote.com.au</a><div class="pgCN">Drawings, specs and your quote deadline. Or use <button class="pgLink" onClick="{{ goQuote }}">Get a price</button> for an instant price first.</div></div>
<div class="card pgC"><div class="pgCK">ACCOUNTS</div><a class="pgCL" href="mailto:accounts@wequote.com.au">accounts@wequote.com.au</a><div class="pgCN">Invoices and payments.</div></div>
<div class="pgSub2"><b>Are you a subcontractor?</b> Want to be invited to price commercial work in Melbourne? Email quotes@wequote.com.au with your trade, the areas you cover, and your licence and insurance details.</div>
<div class="pgCN" style="padding: 0 4px">WeQuote · Melbourne, Victoria</div>
</div>
<div class="card pgForm">
<sc-if value="{{ cSent }}" hint-placeholder-val="{{ false }}"><div style="text-align: center; padding: 30px 6px"><div class="pgMono" style="margin: 0 auto 16px">✓</div><div class="h" style="font-size: 26px; margin-bottom: 8px">Thanks, {{ cFirst }}.</div><div class="pgP" style="margin: 0 0 18px">This is a demo, so nothing was sent{{ cFileNote }}. On the live site this message goes to hello@wequote.com.au.</div><button class="btn" onClick="{{ cReset }}" style="background: #1A1A1A; color: #FFFFFF">Send another</button></div></sc-if>
<sc-if value="{{ cNotSent }}" hint-placeholder-val="{{ true }}">
<div style="display: inline-block; font-size: 13px; font-weight: 700; color: #B3141A; background: #FFE9E8; border-radius: 999px; padding: 6px 12px; margin-bottom: 14px">DEMO · nothing is sent</div>
<div class="h" style="font-size: 26px; margin-bottom: 14px">Send us a message</div>
<label class="pgLab">What's it about?<select class="pgIn2" value="{{ cTopic }}" onChange="{{ setCTopic }}"><option>A tender I'm pricing</option><option>Pricing question</option><option>I'm a subcontractor</option><option>Something else</option></select></label>
<div class="pgRow"><label class="pgLab">Name<input class="pgIn2" value="{{ cName }}" onInput="{{ setCName }}" placeholder="Your name"></label><label class="pgLab">Company<input class="pgIn2" value="{{ cCo }}" onInput="{{ setCCo }}" placeholder="Builder or company"></label></div>
<div class="pgRow"><label class="pgLab">Email<input class="pgIn2" type="email" value="{{ cEmail }}" onInput="{{ setCEmail }}" placeholder="you@company.com.au"></label><label class="pgLab">Phone (optional)<input class="pgIn2" type="tel" value="{{ cPhone }}" onInput="{{ setCPhone }}" placeholder="04xx xxx xxx"></label></div>
<label class="pgLab">Message<textarea class="pgIn2" rows="4" value="{{ cMsg }}" onInput="{{ setCMsg }}" placeholder="Tell us about the job or your question"></textarea></label>
<div class="pgLab" style="margin-bottom: 14px">Attachments (optional)
<label class="pgFile"><input type="file" multiple onChange="{{ addCFiles }}" style="display: none"><span style="font-size: 18px">📎</span> Attach drawings, specs or photos</label>
<div style="font-weight: 500; color: #8A5A58; font-size: 12.5px">PDF, DWG, Excel, Word or images. Up to 20 MB each.</div>
<sc-for list="{{ cFiles }}" as="f" hint-placeholder-count="0"><div class="pgFileRow"><span>{{ f.name }}</span><span style="color: #8A5A58; font-weight: 600; white-space: nowrap">{{ f.size }}</span><button onClick="{{ f.remove }}" aria-label="Remove file">✕</button></div></sc-for>
</div>
<label style="display: flex; gap: 10px; align-items: flex-start; font-size: 13.5px; color: #4A3D3C; margin: 4px 0 14px"><input type="checkbox" checked="{{ cOpt }}" onChange="{{ toggleCOpt }}" style="margin-top: 2px; width: 18px; height: 18px; accent-color: #E8262C">Send me occasional WeQuote updates. You can unsubscribe at any time.</label>
<sc-if value="{{ cHasErr }}" hint-placeholder-val="{{ false }}"><div style="color: #B3141A; font-weight: 700; font-size: 14px; margin-bottom: 10px">{{ cErr }}</div></sc-if>
<button class="btn" onClick="{{ cSubmit }}" style="background: #E8262C; color: #FFFFFF; width: 100%">Send message</button>
<div style="font-size: 12.5px; color: #8A5A58; margin-top: 10px">We only use your details to reply to you. We never sell or share them.</div>
</sc-if>
</div>
</div></section>'''

PAGES = ('<sc-if value="{{ isAbout }}" hint-placeholder-val="{{ false }}">' + ABOUT + '</sc-if>'
         '<sc-if value="{{ isValues }}" hint-placeholder-val="{{ false }}">' + VALUES + '</sc-if>'
         '<sc-if value="{{ isContact }}" hint-placeholder-val="{{ false }}">' + CONTACT + '</sc-if>')

FOOT_LINKS = ('<div class="pgFootLinks"><button onClick="{{ goHomeTop }}">Home</button><button onClick="{{ goAbout }}">Who we are</button><button onClick="{{ goValues }}">Our values</button>'
              '<button onClick="{{ goContact }}">Contact</button><button onClick="{{ goFaq }}">FAQ</button></div>')

CSS = f'''
.nb{{background:none;border:0;cursor:pointer;font-family:inherit}}
.mMenuBtn{{display:none;background:#1A1A1A;color:#fff;border:0;border-radius:12px;width:44px;height:40px;font:800 18px 'Plus Jakarta Sans',sans-serif;cursor:pointer;margin-left:6px}}
.mMenu{{display:flex;flex-direction:column;padding:6px 14px 14px;background:#fff;border-top:1.5px solid #F6E3E2}}
.mMenu button{{background:none;border:0;border-bottom:1px solid #F6E3E2;text-align:left;padding:14px 4px;font:700 17px 'Plus Jakarta Sans',sans-serif;color:#1A1A1A;cursor:pointer}}
.pgIn{{max-width:1200px;margin:0 auto;padding-left:28px;padding-right:28px;box-sizing:border-box}}
.pgBan{{position:relative;background:radial-gradient(ellipse 80% 90% at 70% 30%,#1B1E24 0%,#0B0C0F 72%);color:#fff;overflow:hidden}}
.pgBanGrid{{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(rgba(232,38,44,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(232,38,44,.12) 1px,transparent 1px);background-size:24px 24px,24px 24px,120px 120px,120px 120px;mask-image:linear-gradient(90deg,transparent 0%,#000 55%);-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 55%)}}
.pgKick{{display:inline-block;font:700 12px 'JetBrains Mono',monospace;letter-spacing:.12em;color:{R};border:1px solid rgba(232,38,44,.55);background:rgba(232,38,44,.1);border-radius:999px;padding:7px 12px;margin-bottom:20px}}
.pgH1{{font-size:64px;line-height:.98;margin:0 0 18px;max-width:760px}}
.pgSub{{font-size:19px;line-height:1.55;color:rgba(255,255,255,.78);max-width:640px;margin:0}}
.pgSec{{padding-top:72px;padding-bottom:88px}}
.pgGrid2{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:40px;align-items:center}}
.pgKick2{{font-weight:800;color:{R};font-size:14px;letter-spacing:.1em;margin-bottom:12px}}
.pgH2{{font-size:44px;line-height:1.02;margin:0 0 18px}}
.pgP{{font-size:17px;line-height:1.65;color:#4A3D3C;margin:0 0 14px}}
.pgFounder{{padding:28px}}
.pgMono{{width:58px;height:58px;border-radius:18px;background:{R};color:#fff;display:flex;align-items:center;justify-content:center;font:800 22px 'Plus Jakarta Sans',sans-serif;flex:none}}
.pgFacts{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px;margin-top:48px}}
.pgFact{{background:#fff;border-radius:18px;padding:20px;border:1.5px solid #F1DAD9}}
.pgFact b{{display:block;font:700 12px 'JetBrains Mono',monospace;letter-spacing:.08em;color:{R};margin-bottom:6px;text-transform:uppercase}}
.pgFact span{{font-weight:600;line-height:1.5}}
.pgCta{{margin-top:48px;background:{R};color:#fff;border-radius:24px;padding:28px 30px;display:flex;flex-wrap:wrap;gap:18px;align-items:center;justify-content:space-between}}
.pgVals{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:18px}}
.pgVal{{padding:28px;position:relative;overflow:hidden}}
.pgNum{{font:800 54px/1 'Plus Jakarta Sans',sans-serif;color:{R};opacity:.9;margin-bottom:12px}}
.pgVT{{font-size:25px;margin-bottom:8px}}
.pgVL{{font-weight:700;color:#8A5A58;margin-bottom:14px;line-height:1.45}}
.pgVP{{font-size:15.5px;line-height:1.6;color:#4A3D3C;border-top:1.5px dashed #F1DAD9;padding-top:14px}}
.pgVP b{{color:#1A1A1A}}
.pgC{{padding:22px 24px}}
.pgCK{{font:700 12px 'JetBrains Mono',monospace;letter-spacing:.1em;color:#8A5A58;margin-bottom:6px}}
.pgCL{{font-weight:800;font-size:21px;color:{R};text-decoration:none;word-break:break-all}}
.pgCN{{color:#6A5655;font-size:14.5px;line-height:1.5;margin-top:4px}}
.pgLink{{background:none;border:0;padding:0;color:{R};font:inherit;font-weight:700;text-decoration:underline;cursor:pointer}}
.pgSub2{{background:#1A1A1A;color:#fff;border-radius:18px;padding:18px 20px;line-height:1.55;font-size:15px}}
.pgForm{{padding:28px}}
.pgLab{{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:700;color:#8A5A58;margin-bottom:12px;flex:1;min-width:0}}
.pgIn2{{border:1.5px solid #EADADA;border-radius:12px;padding:12px 13px;font:500 15px 'Plus Jakarta Sans',sans-serif;color:#1A1A1A;background:#fff;outline:none;width:100%;box-sizing:border-box}}
.pgIn2:focus{{border-color:{R}}}
textarea.pgIn2{{resize:vertical}}
.pgRow{{display:flex;gap:12px;flex-wrap:wrap}}
.pgRow .pgLab{{flex:1 1 200px}}
.pgFile{{display:flex;align-items:center;justify-content:center;gap:8px;border:1.5px dashed #E8A9A8;background:#FFF8F7;border-radius:12px;padding:14px;color:#B3141A;font-weight:700;font-size:14.5px;cursor:pointer}}
.pgFile:hover{{border-color:{R};background:#FFEFEE}}
.pgFileRow{{display:flex;align-items:center;gap:10px;background:#fff;border:1.5px solid #F1DAD9;border-radius:10px;padding:8px 10px;color:#1A1A1A;font-weight:600;font-size:13.5px}}
.pgFileRow span:first-child{{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
.pgFileRow button{{background:none;border:0;color:#8A5A58;cursor:pointer;font-size:14px}}
.pgFootLinks{{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:22px;justify-content:center}}
.pgFootLinks button{{background:none;border:0;color:#fff;font:700 14px 'Plus Jakarta Sans',sans-serif;opacity:.9;cursor:pointer;padding:6px 2px}}
@media (max-width:1060px){{.mNav .nb{{display:none}}.mMenuBtn{{display:inline-block}}}}
@media (max-width:760px){{.pgIn{{padding-left:18px;padding-right:18px}}.pgH1{{font-size:40px}}.pgSub{{font-size:16.5px}}.pgH2{{font-size:32px}}.pgSec{{padding-top:48px;padding-bottom:60px}}.pgBan .pgIn{{padding-top:44px !important;padding-bottom:44px !important}}.pgVal,.pgForm,.pgFounder{{padding:22px 18px}}.pgCta{{padding:22px}}}}
'''

LOGIC = r'''
  goSec(id) { this.setState({ screen: 'home', menuOpen: false }); setTimeout(() => { try { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 120); }
  pageVals() {
    const s = this.state, on = (k) => (s.screen === k ? '#E8262C' : '#1A1A1A'), go = (k) => () => this.toScreen(k, { menuOpen: false });
    const set = (k) => (e) => this.setState({ [k]: e.target.value, cErr: '' });
    const name = (s.cName || '').trim(), email = (s.cEmail || '').trim();
    return {
      isAbout: s.screen === 'about', isValues: s.screen === 'values', isContact: s.screen === 'contact',
      cHome: on('home'), goHomeTop: () => this.toScreen('home', { menuOpen: false }), cAbout: on('about'), cValues: on('values'), cContact: on('contact'),
      goAbout: go('about'), goValues: go('values'), goContact: go('contact'),
      goHow: () => this.goSec('how'), goPricing: () => this.goSec('pricing'), goFaq: () => this.goSec('faq'),
      menuOpen: !!s.menuOpen, menuIcon: s.menuOpen ? '✕' : '☰', toggleMenu: () => this.setState({ menuOpen: !s.menuOpen }),
      cTopic: s.cTopic || "A tender I'm pricing", cName: s.cName || '', cCo: s.cCo || '', cEmail: s.cEmail || '', cPhone: s.cPhone || '', cMsg: s.cMsg || '', cOpt: !!s.cOpt,
      setCTopic: set('cTopic'), setCName: set('cName'), setCCo: set('cCo'), setCEmail: set('cEmail'), setCPhone: set('cPhone'), setCMsg: set('cMsg'),
      toggleCOpt: () => this.setState({ cOpt: !s.cOpt }),
      cFiles: (s.cFiles || []).map((f, i) => ({ name: f.name, size: f.size, remove: () => this.setState({ cFiles: (this.state.cFiles || []).filter((_, j) => j !== i) }) })),
      addCFiles: (e) => {
        const big = [], add = Array.from((e.target && e.target.files) || []).filter((x) => (x.size > 20 * 1048576 ? (big.push(x.name), false) : true))
          .map((x) => ({ name: x.name, size: x.size > 1048576 ? (x.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(x.size / 1024)) + ' KB' }));
        this.setState({ cFiles: (this.state.cFiles || []).concat(add).slice(0, 10), cErr: big.length ? big.join(', ') + ' is over 20 MB. Email it to quotes@wequote.com.au instead.' : '' });
        try { e.target.value = ''; } catch (er) {}
      },
      cFileNote: (s.cFiles || []).length ? ' and your ' + (s.cFiles.length === 1 ? 'file was' : s.cFiles.length + ' files were') + ' not uploaded' : '',
      cErr: s.cErr || '', cHasErr: !!s.cErr, cSent: !!s.cSent, cNotSent: !s.cSent, cFirst: name.split(' ')[0] || 'there',
      cSubmit: () => {
        if (!name) return this.setState({ cErr: 'Please add your name.' });
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return this.setState({ cErr: 'Please add a valid email so we can reply.' });
        if (!(s.cMsg || '').trim()) return this.setState({ cErr: 'Please add a short message.' });
        this.setState({ cSent: true, cErr: '' });
      },
      cReset: () => this.setState({ cSent: false, cName: '', cCo: '', cEmail: '', cPhone: '', cMsg: '', cOpt: false, cErr: '', cFiles: [] })
    };
  }
'''

PAGE_FOOT = ('<section style="background: #E8262C; color: #FFFFFF"><div class="pgIn" style="padding-top: 34px; padding-bottom: 10px; display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center">'
             '<div>@@LOGO_FOOT@@</div><div style="font-size: 14px; opacity: .9; line-height: 1.7">WeQuote · Melbourne, Victoria<br>Demo site. No real forms or payments.</div></div>'
             + FOOT_LINKS.replace('margin-top:22px', '') + '<div style="height: 24px"></div></section>')
PAGES = ''.join(f'<sc-if value="{{{{ {k} }}}}" hint-placeholder-val="{{{{ false }}}}">' + body + PAGE_FOOT + '</sc-if>' for k, body in (('isAbout', ABOUT), ('isValues', VALUES), ('isContact', CONTACT)))
