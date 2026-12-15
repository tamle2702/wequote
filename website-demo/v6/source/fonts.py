#!/usr/bin/env python3
"""Swap WeQuote website V6 typography to a less generic, more 'human' pairing.

Usage: python3 -I fonts.py <V6.dc.html in> <V6.dc.html out>
Idempotent guard: FONTS marker. Anchor based. Logo SVG text keeps Plus Jakarta Sans
(the logo is a fixed brand asset).

Adds Tweak "fonts" (enum):
  Crafted · Fraunces + Schibsted   (default: soft, slightly wonky serif headings, sturdy grotesk body)
  Architect · Instrument Serif     (thin drawing-office serif + Instrument Sans)
  Site sign · Bricolage Grotesque  (chunky signwriter grotesk + Hanken Grotesk)
  Original · Plus Jakarta Sans
"""
import re
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()
if '/* FONTS */' in h:
    sys.exit('already patched')


def rep(old, new, count=1):
    global h
    n = h.count(old)
    if n != count:
        sys.exit('anchor problem (%d found): %r' % (n, old[:90]))
    h = h.replace(old, new)


# 1. Load fonts
old_link = 'fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&amp;family=JetBrains+Mono:wght@500;700&amp;display=swap'
new_link = ('fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800'
            '&amp;family=JetBrains+Mono:wght@500;700'
            '&amp;family=Fraunces:opsz,wght,SOFT,WONK@9..144,400..900,0..100,0..1'
            '&amp;family=Schibsted+Grotesk:wght@400..900'
            '&amp;family=Instrument+Serif:ital@0;1&amp;family=Instrument+Sans:wght@400..700'
            '&amp;family=Bricolage+Grotesque:opsz,wght@12..96,400..800&amp;family=Hanken+Grotesk:wght@400..800'
            '&amp;display=swap')
rep(old_link, new_link)

# 2. Display-size CSS shorthands (weight 800, >= 40px) -> display font; all other quoted uses -> body font.
def disp(m):
    size = float(m.group(2))
    fam = 'var(--fd)' if size >= 40 else 'var(--fb)'
    return 'font:' + m.group(1) + ' ' + m.group(2) + 'px' + (m.group(3) or '') + ' ' + fam
h, n1 = re.subn(r"font:\s?(\d{3}) ([\d.]+)px(/[\d.]+)? 'Plus Jakarta Sans'", disp, h)
h, n2 = re.subn(r"'Plus Jakarta Sans'", 'var(--fb)', h)

# 3. Heading class + root variables
rep('.h{font-weight:800;letter-spacing:-0.03em}',
    '/* FONTS */.wq{--fd:\'Fraunces\',Georgia,serif;--fb:\'Schibsted Grotesk\',system-ui,sans-serif;--fdw:700;--fdl:-0.02em;--fdv:"SOFT" 100,"WONK" 1,"opsz" 96}'
    '.h{font-family:var(--fd);font-weight:var(--fdw);letter-spacing:var(--fdl);font-variation-settings:var(--fdv)}'
    '.h em,.h i{font-style:italic}')
rep('<div class="wq" style="min-height: 100vh; color: #1A1A1A; position: relative">',
    '<div class="wq" style="min-height: 100vh; color: #1A1A1A; position: relative; --fd: {{ fontD }}; --fb: {{ fontB }}; --fdw: {{ fontDW }}; --fdl: {{ fontDL }}; --fdv: {{ fontDV }}">')

# 4. Tweak + vals
rep("data-props='{", "data-props='{\"fonts\":{\"editor\":\"enum\",\"default\":\"Crafted · Fraunces + Schibsted\",\"options\":[\"Crafted · Fraunces + Schibsted\",\"Architect · Instrument Serif\",\"Site sign · Bricolage Grotesque\",\"Original · Plus Jakarta Sans\"]},")
rep('return Object.assign(this.chatVals(), this.pageVals(), this.payVals(),',
    'return Object.assign(this.fontVals(), this.chatVals(), this.pageVals(), this.payVals(),')
JS = r"""
  fontVals() {
    const f = String(this.props.fonts ?? 'Crafted').split(' ')[0];
    const F = {
      Crafted: ["'Fraunces', Georgia, serif", "'Schibsted Grotesk', system-ui, sans-serif", '700', '-0.02em', '"SOFT" 100, "WONK" 1, "opsz" 96'],
      Architect: ["'Instrument Serif', Georgia, serif", "'Instrument Sans', system-ui, sans-serif", '400', '-0.01em', 'normal'],
      Site: ["'Bricolage Grotesque', system-ui, sans-serif", "'Hanken Grotesk', system-ui, sans-serif", '800', '-0.035em', '"opsz" 96'],
      Original: ["'Plus Jakarta Sans', system-ui, sans-serif", "'Plus Jakarta Sans', system-ui, sans-serif", '800', '-0.03em', 'normal']
    }[f] || null;
    const v = F || ["'Fraunces', Georgia, serif", "'Schibsted Grotesk', system-ui, sans-serif", '700', '-0.02em', '"SOFT" 100, "WONK" 1, "opsz" 96'];
    return { fontD: v[0], fontB: v[1], fontDW: v[2], fontDL: v[3], fontDV: v[4] };
  }
"""
rep('  iso(d) { return d.getFullYear()', JS + '  iso(d) { return d.getFullYear()')

open(dst, 'w', encoding='utf-8').write(h)
print('ok', n1, n2)
