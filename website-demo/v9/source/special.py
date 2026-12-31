"""Special requests: a page for anything that isn't on the trade list. The client says what they need and WeQuote calls back.
Sends through site-build/wq-leads.js as a contact message (page "Special request", kind "special"), so it lands in M_Leads,
Tam's inbox and the portal's Requests tab. Previews send nothing. The way in: home page, Trades page, footer, client dashboard, #special."""
import re

CSS = """
/* special request page + the ways into it */
.as9{display:flex;flex-wrap:wrap;gap:18px 40px;align-items:center;justify-content:space-between;border-top:1px solid #121212;border-bottom:1px solid #121212;padding:clamp(26px,3vw,44px) 0;margin-top:clamp(44px,5vw,80px)}
.as9 h3{font-weight:500;font-size:clamp(28px,3vw,48px);letter-spacing:-.045em;line-height:1.05;margin:0}.as9 p{color:#5E5E5A;font-size:clamp(17px,1.3vw,20px);line-height:1.45;margin:10px 0 0}
.as9 button{border:1px solid #121212;background:#fff;color:#121212;border-radius:4px;min-height:56px;padding:0 28px;font:500 17px 'Host Grotesk',sans-serif;cursor:pointer;transition:background-color .25s,color .25s}.as9 button:hover{background:#121212;color:#fff}
.cdPage .as9{margin-top:64px}
.sp9{max-width:1600px;margin:0 auto;padding:clamp(48px,7vw,120px) clamp(20px,4vw,64px) clamp(60px,8vw,130px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.95fr);gap:clamp(40px,6vw,110px);align-items:start}
.sp9 h1{font-weight:500;font-size:clamp(46px,6.6vw,108px);line-height:.95;letter-spacing:-.055em;margin:0;text-wrap:balance}.sp9L>p{color:#5E5E5A;font-size:clamp(18px,1.5vw,22px);line-height:1.45;margin:26px 0 0;max-width:30em}
.sp9 ol{list-style:none;margin:clamp(34px,4vw,60px) 0 0;padding:0;border-top:1px solid #DCDCD8;max-width:34em}.sp9 li{border-bottom:1px solid #DCDCD8;padding:18px 0;font-size:17px;line-height:1.45;color:#5E5E5A}.sp9 li b{display:block;color:#121212;font-weight:500;font-size:20px;letter-spacing:-.025em}
.sp9F{background:#F5F5F2;border-radius:4px;padding:clamp(22px,2.8vw,44px)}.sp9F fieldset{border:0;margin:0 0 26px;padding:0;min-width:0}.sp9F legend,.sp9F label>span{display:block;padding:0;margin-bottom:10px;font-size:16px;font-weight:500;color:#121212}.sp9F label>span i{font-style:normal;font-weight:400;color:#5E5E5A}
.sp9O{display:flex;flex-wrap:wrap;gap:8px}.sp9O button{border:1px solid #C6C6C1;background:#fff;color:#121212;border-radius:4px;min-height:44px;padding:8px 15px;font:400 16px/1.2 'Host Grotesk',sans-serif;cursor:pointer;text-align:left}.sp9O button:hover{border-color:#121212}.sp9O [aria-pressed=true]{background:#121212;border-color:#121212;color:#fff}
.sp9F label{display:block;margin-bottom:22px}.sp9F input:not([type=file]),.sp9F textarea{width:100%;box-sizing:border-box;border:1px solid #C6C6C1;background:#fff;border-radius:4px;padding:13px 14px;font:400 17px/1.45 'Host Grotesk',sans-serif;color:#121212}.sp9F textarea{resize:vertical;min-height:130px}.sp9F input:focus,.sp9F textarea:focus{border-color:#121212;outline:0;box-shadow:0 0 0 1px #121212}
.sp9R{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px}
.sp9F .sp9A{display:inline-block;margin:0 0 6px;font-size:16px;text-decoration:underline;text-underline-offset:4px;cursor:pointer}.sp9A input{position:absolute;opacity:0;width:1px;height:1px}.sp9A:focus-within{outline:2px solid #121212;outline-offset:3px}.sp9N{color:#5E5E5A;font-size:15px;line-height:1.45;margin:0}.sp9N button{background:none;border:0;padding:0;font:inherit;color:#121212;text-decoration:underline;cursor:pointer}
.sp9X{display:flex;justify-content:space-between;gap:12px;font-size:16px;padding:8px 0;border-bottom:1px solid #DCDCD8}.sp9X span{overflow-wrap:anywhere;min-width:0}.sp9X button{background:none;border:0;font:inherit;color:#5E5E5A;cursor:pointer;text-decoration:underline}
.sp9E{color:#B3141A;font-size:16px;font-weight:500;margin:20px 0 0}.sp9G{width:100%;min-height:60px;border:0;border-radius:4px;background:#E8262C;color:#fff;font:500 18px 'Host Grotesk',sans-serif;cursor:pointer;margin:24px 0 14px}.sp9G:hover{background:#121212}
.sp9D h2{font-weight:500;font-size:clamp(34px,3.4vw,56px);letter-spacing:-.05em;line-height:1;margin:0 0 18px}.sp9D p{font-size:18px;line-height:1.5;margin:0 0 14px}.sp9D .sp9O{margin-top:28px}
@media(max-width:900px){.sp9{grid-template-columns:minmax(0,1fr)}.sp9:has(.sp9D) .sp9L{display:none}}@media(max-width:560px){.sp9R{grid-template-columns:minmax(0,1fr)}.as9 button{width:100%}}
"""

ASK = '<div class="as9%s"><div><h3>%s</h3><p>%s</p></div><button onClick="{{ goSpecial }}">Tell us what you need</button></div>'
TXT = 'Tell us what you’re after. We’ll have a look and give you a call.'

FIELD = lambda label, val, fn, attrs='': '<label><span>%s</span><input value="{{ %s }}" onInput="{{ %s }}" %s></label>' % (label, val, fn, attrs)
CHIPS = lambda legend, lst, n: '<fieldset><legend>%s</legend><div class="sp9O"><sc-for list="{{ %s }}" as="o" hint-placeholder-count="%d"><button type="button" onClick="{{ o.pick }}" aria-pressed="{{ o.on }}">{{ o.l }}</button></sc-for></div></fieldset>' % (legend, lst, n)

PAGE = '''<sc-if value="{{ isSpecial }}" hint-placeholder-val="{{ false }}"><section class="sp9">
<div class="sp9L"><h1>Need something different?</h1><p>If it isn’t on our list, ask anyway. Tell us what you’re after and we’ll call you by the next business day.</p>
<ol><li><b>You tell us</b>A few lines is plenty. Add drawings or photos if you have them.</li><li><b>We look, then call you</b>A real person rings to talk it through.</li><li><b>You get a straight answer</b>If we can help, you get a price before anything starts. If we can’t, we’ll say so.</li></ol></div>
<div class="sp9F">
<sc-if value="{{ spSent }}" hint-placeholder-val="{{ false }}"><div class="sp9D" role="status"><h2>Thanks, {{ spFirst }}. We’ve got it.</h2><p>{{ spDone }}</p><div class="sp9O"><button onClick="{{ spAgain }}">Ask for something else</button><button onClick="{{ spBack }}">{{ spBackL }}</button></div></div></sc-if>
<sc-if value="{{ spForm }}" hint-placeholder-val="{{ true }}">
''' + CHIPS('What’s it about?', 'spKinds', 4) + '''
<label><span>What do you need?</span><textarea rows="5" value="{{ spMsg }}" onInput="{{ setSpMsg }}" placeholder="For example, the job, the suburb and when you need it"></textarea></label>
<div class="sp9R">''' + FIELD('Name', 'spName', 'setSpName', 'autocomplete="name"') + FIELD('Mobile', 'spPhone', 'setSpPhone', 'type="tel" autocomplete="tel"') + FIELD('Email', 'spEmail', 'setSpEmail', 'type="email" autocomplete="email"') + FIELD('Company <i>(optional)</i>', 'spCo', 'setSpCo', 'autocomplete="organization"') + '''</div>
''' + CHIPS('Best time to call', 'spTimes', 3) + '''
<label class="sp9A"><input type="file" multiple onChange="{{ spAdd }}">Attach drawings or photos</label><p class="sp9N">Up to 5 files, 10 MB each.</p>
<sc-for list="{{ spFiles }}" as="f" hint-placeholder-count="0"><div class="sp9X"><span>{{ f.name }}, {{ f.size }}</span><button type="button" onClick="{{ f.rm }}">Remove</button></div></sc-for>
<div aria-hidden="true" style="position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden"><input type="text" name="wq_hp2" tabindex="-1" autocomplete="off" value="{{ spHp }}" onInput="{{ setSpHp }}"></div>
<sc-if value="{{ spHasErr }}" hint-placeholder-val="{{ false }}"><p class="sp9E" role="alert">{{ spErr }}</p></sc-if>
<button class="sp9G" onClick="{{ spSend }}">{{ spBtn }}</button>
<p class="sp9N">Asking costs nothing. We only use your details to reply to you. See our <button onClick="{{ goLPrivacy }}">privacy policy</button>.</p>
</sc-if></div></section>'''

VALUES = r"""
      ...(() => {
        const KINDS = ['A trade not on your list', 'Check quotes I already have', 'A subbie has pulled out', 'Something else'], TIMES = ['Any time', 'Morning', 'Afternoon'];
        const u = s.acUser || {}, v = (k, d) => (s[k] == null ? d || '' : s[k]), put = (k) => (e) => this.setState({ [k]: e.target.value, spErr: '' }), files = s.spFiles || [];
        const nm = v('spName', u.name).trim(), em = v('spEmail', u.email).trim(), ph = v('spPhone', u.phone).trim(), co = v('spCo', u.company).trim(), kind = s.spKind || '', time = s.spTime || TIMES[0];
        const opts = (all, cur, k) => all.map((l) => ({ l: l, on: l === cur ? 'true' : 'false', pick: () => this.setState({ [k]: l, spErr: '' }) }));
        return {
          isSpecial: s.screen === 'special', goSpecial: () => this.toScreen('special', { menuOpen: false, spSent: false, spErr: '' }),
          spSent: !!s.spSent, spForm: !s.spSent, spFirst: nm.split(/\s+/)[0] || 'there', spDone: s.spDone || '', spKinds: opts(KINDS, kind, 'spKind'), spTimes: opts(TIMES, time, 'spTime'),
          spMsg: v('spMsg'), setSpMsg: put('spMsg'), spName: v('spName', u.name), setSpName: put('spName'), spEmail: v('spEmail', u.email), setSpEmail: put('spEmail'), spPhone: v('spPhone', u.phone), setSpPhone: put('spPhone'), spCo: v('spCo', u.company), setSpCo: put('spCo'), spHp: v('spHp'), setSpHp: put('spHp'),
          spFiles: files.map((f, i) => ({ name: f.name, size: f.size, rm: () => this.setState({ spFiles: files.filter((x, j) => j !== i) }) })),
          spAdd: (e) => { const p = window.WQLeads.pick(e.target.files, files.length); this.setState({ spFiles: files.concat(p.files), spErr: p.err }); try { e.target.value = ''; } catch (er) {} },
          spErr: s.spErr || '', spHasErr: !!s.spErr, spBtn: s.spSending || 'Ask for a call back',
          spAgain: () => this.setState({ spSent: false, spMsg: '', spKind: '', spFiles: [], spErr: '' }), spBackL: s.acUser ? 'Back to your projects' : 'Back to the home page', spBack: () => (s.acUser ? this.toScreen('acct', { acView: 'dash', acTab: 'projects', acProj: null, acTrade: null }) : this.toScreen('home')),
          spSend: () => {
            if (this._spSending) return;
            const bad = !v('spMsg').trim() ? 'Tell us what you need, even in a few words.' : nm.length < 2 ? 'Please add your name.' : ph.replace(/\D/g, '').length < 8 ? 'Please add a number we can call you on.' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em) ? 'Please add a valid email in case we miss you.' : '';
            if (bad) return this.setState({ spErr: bad });
            this._spSending = true; this.setState({ spErr: '', spSending: 'Sending…' });
            const when = time === 'Any time' ? 'any time' : 'in the ' + time.toLowerCase();
            window.WQLeads.send({ form: 'contact', kind: 'special', page: 'Special request', name: nm, company: co, email: em, phone: ph, consent: false, hp: v('spHp'), details: 'SPECIAL REQUEST. Please call back, ' + when + ', on ' + ph + '.\n' + (kind ? 'About: ' + kind + '\n' : '') + '\n' + v('spMsg').trim() }, files, (i, n) => this.setState({ spSending: 'Uploading file ' + i + ' of ' + n + '…' }))
              .then((r) => { this.setState({ spSent: true, spSending: '', spDone: (r.preview ? 'This is a preview, so nothing was sent. On the live site we’d call you on ' : 'We’ll have a look and call you on ') + ph + ' by the next business day' + (time === 'Any time' ? '' : ', ' + when) + '.' + (r.failed.length ? ' ' + r.failed.join(', ') + ' didn’t upload, so please email ' + (r.failed.length > 1 ? 'them' : 'it') + ' to quotes@wequote.com.au.' : '') }); try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch (e) {} }, (e) => this.setState({ spSending: '', spErr: e.message }))
              .finally(() => { this._spSending = false; });
          }
        };
      })(),
"""


def build(s, rep_exit):
    def rep(old, new, count=1):
        nonlocal s
        n = s.count(old)
        if n != count: rep_exit('special: anchor found %d times (want %d): %s' % (n, count, old[:90]))
        s = s.replace(old, new)
    a = s.index('<sc-if value="{{ isContact }}"'); foot = re.search(r'<section class="ftIn9">.*?</section>', s[a:], re.S).group(0)
    s = s[:a] + PAGE + foot + '</sc-if>' + s[a:]
    rep('<p class="fine9">Prices are proposed', ASK % (' r9', 'Not on the list?', TXT) + '\n<p class="fine9">Prices are proposed')
    rep('<div class="trHow">', ASK % ('', 'Not on the list?', TXT) + '\n<div class="trHow">')
    a = s.index('<h1 class="h">Order more quotes</h1>'); b = s.index('</section>', a)
    s = s[:b] + ASK % ('', 'Need something different?', TXT) + s[b:]
    link = '<button onClick="{{ goContact }}">Contact</button>'
    if s.count(link) < 6: rep_exit('special: footer links not found')
    s = s.replace(link, link + '<button onClick="{{ goSpecial }}">Special request</button>')
    rep("      isAbout: s.screen === 'about',", VALUES + "      isAbout: s.screen === 'about',")
    rep("      else if (location.hash === '#login')", "      else if (location.hash === '#special') setTimeout(() => this.toScreen('special', { showIntro: false }), 60);\n      else if (location.hash === '#login')")
    # a new page opens at its top straight away, however far down the last one was
    rep("extra || {})); try { window.scrollTo(0, 0); } catch (e) {} }", "extra || {})); try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch (e) {} }")
    return s
