# Phone layout for V6 (Tam 07/12: site looked disorganised on his phone).
# apply(html) adds class hooks to the built page; CSS is the @media block.

HOOKS = [
    # header
    ('padding: 16px 28px 12px; display: flex; align-items: center; justify-content: space-between; gap: 16px"',
     'padding: 16px 28px 12px; display: flex; align-items: center; justify-content: space-between; gap: 16px" class="mHead"'),
    # hero
    ('<section style="position: relative; background: radial-gradient(ellipse 80% 70% at 68% 45%',
     '<section class="mHero" style="position: relative; background: radial-gradient(ellipse 80% 70% at 68% 45%'),
    ('<div style="position: absolute; left: 46%; right: -2%; top: 1%; height: 97%">',
     '<div class="mHsvg" style="position: absolute; left: 46%; right: -2%; top: 1%; height: 97%">'),
    ('<div style="position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,12,15,.96)',
     '<div class="mHide" style="position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,12,15,.96)'),
    ('<div style="position: absolute; right: 28px; top: 26px; font: 500 11px',
     '<div class="mHide" style="position: absolute; right: 28px; top: 26px; font: 500 11px'),
    ('<div style="position: absolute; left: 50%; top: 26px; width: 26px',
     '<div class="mHide" style="position: absolute; left: 50%; top: 26px; width: 26px'),
    ('<div style="position: relative; max-width: 1200px; margin: 0 auto; padding: 92px 28px 0">',
     '<div class="mHtxt" style="position: relative; max-width: 1200px; margin: 0 auto; padding: 92px 28px 0">'),
    ('<h1 class="h" style="font-size: 76px', '<h1 class="h mH1" style="font-size: 76px'),
    ('<p style="font-size: 20px; line-height: 1.55; color: rgba(255,255,255,.78)',
     '<p class="mHp" style="font-size: 20px; line-height: 1.55; color: rgba(255,255,255,.78)'),
    ('<div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">',
     '<div class="mCtas" style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">'),
    ('<div style="position: absolute; right: 22px; bottom: 70px; width: 286px',
     '<div class="mPanel" style="position: absolute; right: 22px; bottom: 70px; width: 286px'),
    ('<div style="position: absolute; left: 0; right: 0; bottom: 30px">',
     '<div class="mStage" style="position: absolute; left: 0; right: 0; bottom: 30px">'),
    # sections
    ('<section style="max-width: 1200px; margin: 0 auto; padding: 96px 28px 40px;',
     '<section class="mSec" style="max-width: 1200px; margin: 0 auto; padding: 96px 28px 40px;'),
    ('<section id="how" style=', '<section id="how" class="mSec" style='),
    ('<section id="pricing" style="background: rgba(255,240,239,.55); padding: 96px 0">\n<div style="',
     '<section id="pricing" class="mSec" style="background: rgba(255,240,239,.55); padding: 96px 0">\n<div class="mIn" style="'),
    ('<section id="faq" style=', '<section id="faq" class="mSec" style='),
    ('<div class="glass" style="border-radius: 28px; padding: 40px 44px',
     '<div class="glass mGlass" style="border-radius: 28px; padding: 40px 44px'),
    ('<div style="max-width: 1200px; margin: 0 auto; padding: 90px 28px 40px; text-align: center">',
     '<div class="mCtaIn" style="max-width: 1200px; margin: 0 auto; padding: 90px 28px 40px; text-align: center">'),
    ('<h2 class="h" style="font-size: 72px', '<h2 class="h mCta" style="font-size: 72px'),
    ('<div style="display: flex; gap: 22px; font-weight: 700"><span>Painting',
     '<div style="display: flex; flex-wrap: wrap; gap: 6px 22px; font-weight: 700"><span>Painting'),
]
ALL = [
    ('<h2 class="h" style="font-size: 54px', '<h2 class="h mH2" style="font-size: 54px'),
    ('<div class="h" style="font-size: 64px', '<div class="h mPrice" style="font-size: 64px'),
    ('minmax(420px, 1fr)', 'minmax(min(100%, 420px), 1fr)'),
    ('minmax(380px, 1fr)', 'minmax(min(100%, 380px), 1fr)'),
    ('minmax(300px, 1fr)', 'minmax(min(100%, 300px), 1fr)'),
    ('minmax(240px, 1fr)', 'minmax(min(100%, 240px), 1fr)'),
]
# Tam dislikes "level/levelled": plain words site-wide (slogan options untouched)
WORDS = [
    ('sourced and levelled', 'sourced and compared'),
    ('We source, chase and level subcontractor quotes', 'We source, chase and compare subcontractor quotes'),
    ('WHY LEVELLING MATTERS', 'WHY COMPARING MATTERS'),
    ('>Levelled</button>', '>Compared</button>'),
    ('You get it levelled', 'You get them compared'),
    ('What does "levelled" mean?', 'How do you compare quotes?'),
    ('you still get whatever came in, levelled.', 'you still get whatever came in, compared.'),
    ('you still get what came in, levelled.', 'you still get what came in, compared.'),
]

CSS = '''
@media (max-width: 760px){
.mHead{padding:10px 14px !important;gap:10px !important}
.mHead > button svg{width:112px;height:auto}
.mHead .nl{display:none}
.mHead nav{flex-wrap:nowrap !important}
.mHead nav:has(.ghost) .btn{display:none}
.mHead .ghost{font-size:14px !important;padding:8px 10px !important;white-space:nowrap}
.mHead .btn{padding:10px 16px !important;min-height:40px !important;font-size:14px !important}
.mHero{display:flex !important;flex-direction:column;min-height:0 !important;padding-bottom:22px}
.mHtxt{order:1;padding:34px 20px 0 !important;width:100%;box-sizing:border-box}
.mH1{font-size:50px !important;max-width:none !important;margin-bottom:16px !important}
.mHp{font-size:16.5px !important;margin-bottom:24px !important}
.mCtas > *{flex:1 1 100%;text-align:center;justify-content:center;box-sizing:border-box}
.mHsvg{order:2;position:relative !important;left:auto !important;right:auto !important;top:auto !important;height:auto !important;aspect-ratio:1639/1300;margin:18px 0 0;width:100%}
.mHide{display:none !important}
.mPanel{order:3;position:relative !important;right:auto !important;bottom:auto !important;width:auto !important;margin:0 16px}
.mStage{display:none !important}
.marq{font-size:16px !important;gap:24px !important}
.mSec{padding:56px 18px !important}
.mSec .mIn{padding:0 !important}
.mSec > div[style*="grid"], .mSec{gap:28px !important}
.mH2{font-size:36px !important;line-height:1.05 !important}
.mSec p{font-size:16px !important}
.wq .card{padding:22px 18px !important}
.mPrice{font-size:50px !important}
.mGlass{padding:26px 20px !important;border-radius:22px !important}
details summary{font-size:16px !important;padding:18px 34px 18px 0 !important}
details summary::after{top:12px !important}
.mCtaIn{padding:64px 20px 32px !important}
.mCta{font-size:44px !important;max-width:300px;margin-left:auto !important;margin-right:auto !important}
.mCtaIn > div{margin-top:48px !important}
.bpcalcs,.bpscene{display:none}
.bpfade{background:rgba(251,247,244,.6) !important}
.wqc-fab{font-size:0 !important;gap:8px !important;padding:12px 16px 12px 14px !important;right:14px !important;bottom:14px !important}
.wqc-fab::after{content:"Chat";font-size:14px}
.wqc{left:8px !important;right:8px !important;bottom:8px !important;width:auto !important;max-width:none !important;height:calc(100vh - 16px) !important;max-height:none !important}
.intro .ib{width:250px;height:98px}
.intro .itag{margin-top:160px;font-size:18px}
}
'''


def apply(html):
    for a, b in HOOKS:
        assert html.count(a) >= 1, 'hook missing: ' + a[:70]
        html = html.replace(a, b, 1)
    for a, b in ALL + WORDS:
        html = html.replace(a, b)
    return html
