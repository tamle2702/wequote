import re, subprocess, sys
SRC = '/mnt/project-files/legal/source/'
inp, out = sys.argv[1], sys.argv[2]
s = open(inp).read()
assert 'isLegal' not in s, 'legal already present'

DOCS = [  # key, file, tab label, title, intro kicker
 ('terms','01-terms.md','Terms of service','Terms of service'),
 ('privacy','02-privacy.md','Privacy policy','Privacy policy'),
 ('disclaimer','03-disclaimer.md','Quote disclaimer','Quote disclaimer'),
 ('subbies','04-subbies.md','For subcontractors','Terms for subcontractors'),
 ('comms','05-comms.md','Emails, calls & AI','Emails, calls and AI'),
 ('website','06-website.md','Website terms','Website terms of use'),
]
GO = {k: 'goL' + k.capitalize() for k,*_ in DOCS}
UPDATED = '12 December 2026'

def md2html(path):
    h = subprocess.run(['pandoc','-f','markdown','-t','html5','--wrap=none',path],capture_output=True,text=True,check=True).stdout
    h = re.sub(r' id="[^"]*"', '', h)
    h = re.sub(r'<a href="#legal-(\w+)">(.*?)</a>', lambda m: f'<button class="lgLink" onClick="{{{{ {GO[m.group(1)]} }}}}">{m.group(2)}</button>', h)
    h = re.sub(r'<a href="(https?://[^"]+)">', r'<a href="\1" target="_blank" rel="noopener">', h)
    assert '#legal' not in h and '{{ ' not in h.replace('{{ goL','') , h[:200]
    return h.strip()

tabs = ''.join(f'<button class="lgTab" onClick="{{{{ {GO[k]} }}}}" style="background: {{{{ lgBg_{k} }}}}; color: {{{{ lgFg_{k} }}}}">{lab}</button>' for k,_,lab,_t in DOCS)
bodies = ''.join(
  f'<sc-if value="{{{{ lgIs_{k} }}}}" hint-placeholder-val="{{{{ {str(k=="terms").lower()} }}}}"><div class="card lgDoc"><div class="pgKick2">WEQUOTE · {t.upper()}</div><h2 class="h pgH2" style="margin-top: 6px">{t}</h2><div class="lgMeta">Last updated {UPDATED} · Draft v0.1</div><div class="lgBody">{md2html(SRC+f)}</div></div></sc-if>'
  for k,f,lab,t in DOCS)

# footer of the About page, reused for Legal
ai = s.find('{{ isAbout }}')
fi = s.find('</section><section style="background: #E8262C; color: #FFFFFF"><div class="pgIn"', ai)
fe = s.find('</section></sc-if>', fi)
footer = s[fi+len('</section>'):fe+len('</section>')]
assert footer.count('pgFootLinks') == 1

legal = ('<sc-if value="{{ isLegal }}" hint-placeholder-val="{{ false }}"><section class="pgBan"><div class="pgBanGrid"></div><div class="pgIn" style="position: relative; padding-top: 72px; padding-bottom: 64px">'
 '<div class="pgKick">LEGAL</div><h1 class="h pgH1">The fine print, in plain English.</h1>'
 '<p class="pgSub">How we work with builders and subcontractors, what we do and don\'t guarantee, and how we look after your information.</p>'
 '<div class="lgDraft">DRAFT · These documents are being reviewed by a lawyer and are not yet in force.</div></div></section>'
 f'<section class="pgIn pgSec" style="padding-top: 40px"><div class="lgTabs">{tabs}</div>{bodies}</section>'
 + footer + '</sc-if>\n')

ci = s.find('<sc-if value="{{ isContact }}"')
qi = s.find('</section></sc-if>\n', ci) + len('</section></sc-if>\n')
assert ci > 0 and qi > ci  # insert right after the Contact screen, at top level
s = s[:qi] + legal + s[qi:]

# footers: legal row + fine print under every pgFootLinks
FOOT = ('<div class="pgFootLinks lgFootLinks">' + ''.join(f'<button onClick="{{{{ {GO[k]} }}}}">{lab}</button>' for k,_,lab,_t in DOCS) + '</div>'
 '<div class="lgFine">© 2026 WeQuote · ABN 11 751 126 196 · Quotes are prepared by independent subcontractors. WeQuote passes them on but doesn\'t guarantee them.</div>')
NF = s.count('<div class="pgFootLinks">') - 1
n = 0
def addfoot(m):
    global n; n += 1; return m.group(0) + FOOT
s = re.sub(r'<div class="pgFootLinks">.*?</div>', addfoot, s)
assert n == NF + 1, (n, NF)

# form notes
a = 'We only use these details to send this quote and arrange the job. See our privacy policy.'
assert s.count(a) == 1
s = s.replace(a, 'We only use these details to send this quote and arrange the job. By sending, you agree to our <button class="lgLink" onClick="{{ goLTerms }}">terms</button> and <button class="lgLink" onClick="{{ goLPrivacy }}">privacy policy</button>.')
b = 'We only use your details to reply to you. We never sell or share them.'
assert s.count(b) == 1
s = s.replace(b, 'We only use your details to reply to you, and we never sell them. See our <button class="lgLink" onClick="{{ goLPrivacy }}">privacy policy</button>.')

c = "I agree to WeQuote's terms of service, including the under-3-quotes refund. On the live site this links to the full terms."
if c in s:
    s = s.replace(c, 'I agree to WeQuote\'s <button class="lgLink" onClick="{{ goLTerms }}">terms of service</button>, including the under-3-quotes refund.')
else:
    print('WARN pay agree text not found')
# CSS
css = ('.lgTabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:22px}'
 '.lgTab{cursor:pointer;border:1.5px solid #EADADA;border-radius:999px;padding:10px 16px;font:700 14px \'Plus Jakarta Sans\',sans-serif;min-height:42px}'
 '.lgDoc{padding:36px 40px;max-width:880px}'
 '.lgMeta{font-size:13px;color:#8A5A58;font-weight:600;margin:4px 0 22px}'
 '.lgBody{font-size:15.5px;line-height:1.7;color:#2A2222}'
 '.lgBody h2{font-size:19px;font-weight:800;letter-spacing:-.01em;margin:28px 0 8px;color:#1A1A1A}'
 '.lgBody p{margin:0 0 12px}.lgBody ul{margin:0 0 12px;padding-left:22px}.lgBody li{margin:0 0 6px}'
 '.lgBody a{color:#E8262C;font-weight:700}'
 '.lgLink{background:none;border:0;padding:0;font:inherit;color:#E8262C;font-weight:700;text-decoration:underline;cursor:pointer}'
 '.lgDraft{display:inline-block;margin-top:22px;background:rgba(232,38,44,.16);border:1px solid rgba(232,38,44,.55);color:#FFD9D8;border-radius:10px;padding:10px 14px;font-size:13.5px;font-weight:700}'
 '.lgFootLinks{margin-top:4px}.lgFootLinks button{font-weight:600;opacity:.8;font-size:13px}'
 '.lgFine{font-size:12px;opacity:.75;text-align:center;margin-top:8px;line-height:1.6}'
 '@media (max-width:760px){.lgDoc{padding:22px 18px}.lgTab{padding:8px 12px;font-size:13px;min-height:38px}.lgBody{font-size:15px}}\n')
hi = s.find('</style>', s.rfind('<helmet>', 0, s.find('</helmet>')))
s = s[:hi] + css + s[hi:]

# logic
old = "      goAbout: go('about'), goValues: go('values'), goContact: go('contact'),\n"
assert s.count(old) == 1
keys = [k for k,*_ in DOCS]
add = old + "      isLegal: s.screen === 'legal',\n"
for k in keys:
    on = f"(s.screen === 'legal' && (s.legalTab || 'terms') === '{k}')"
    add += (f"      {GO[k]}: () => this.toScreen('legal', {{ legalTab: '{k}', menuOpen: false }}), lgIs_{k}: (s.legalTab || 'terms') === '{k}', "
            f"lgBg_{k}: {on} ? '#E8262C' : '#FFFFFF', lgFg_{k}: {on} ? '#FFFFFF' : '#1A1A1A',\n")
s = s.replace(old, add)
open(out, 'w').write(s)
print('ok', len(s))
