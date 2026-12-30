"""Side panel: one map of the whole website, down the left.

Computers (1280 px and wider): it stays on the left of every page. On the home page it slides in once the film has scrolled past.
Phones and tablets: the same panel is a drawer. The menu button opens it, and so does the "You're in: ..." button on the home page.

To change it:
- Add, rename or reorder a home page stop in HOME below. The second value is the CSS selector of the section it jumps to.
- Other pages are in PAGES: label, the page logic's click handler, and the name of the page (state.screen).
- Styles are in side_panel.css. Jumping and "where am I" are in site-build/wq-nav.js.
Then rebuild: see site-build/README.md."""

HOME = [
    ('The daily chase', '.lg9'),
    ('Three quotes, one sheet', '.lv9'),
    ('How it works', '#how'),
    ('Trades and prices', '#pricing'),
    ('What we promise', '.pr9'),
    ('Common questions', '#faq'),
]
PAGES = [('Who we are', 'goAbout', 'about'), ('Our values', 'goValues', 'values'), ('Contact', 'goContact', 'contact')]
LEGAL = [('Terms of service', 'goLTerms', 'terms'), ('Privacy policy', 'goLPrivacy', 'privacy'), ('Quote disclaimer', 'goLDisclaimer', 'disclaimer'),
         ('For subcontractors', 'goLSubbies', 'subbies'), ('Emails, calls &amp; AI', 'goLComms', 'comms'), ('Website terms', 'goLWebsite', 'website')]


def _if(name, body):
    return '<sc-if value="{{ %s }}" hint-placeholder-val="{{ false }}">%s</sc-if>' % (name, body)


def markup(logo):
    stops = ''.join(f'<li><button data-sn="{sel}" onClick="{{{{ snHome }}}}">{label}</button></li>' for label, sel in HOME)
    cats = ('<ul class="snSub"><sc-for list="{{ tpCats }}" as="c" hint-placeholder-count="10"><li><button data-sn=".trBar" aria-pressed="{{ c.on }}" onClick="{{ c.pick }}">'
            '<span>{{ c.name }}</span><small>{{ c.n }}</small></button></li></sc-for></ul>')
    pages = ''.join(f'<li><button class="snP" aria-current="{{{{ snOn_{k} }}}}" onClick="{{{{ {go} }}}}">{label}</button></li>' for label, go, k in PAGES)
    legal = '<ul class="snSub">' + ''.join(f'<li><button aria-current="{{{{ snLg_{k} }}}}" onClick="{{{{ {go} }}}}">{label}</button></li>' for label, go, k in LEGAL) + '</ul>'
    return ('<sc-if value="{{ notQuote }}" hint-placeholder-val="{{ false }}">\n'
            '<div class="snScrim" onClick="{{ snClose }}"></div>\n'
            '<aside class="{{ snCls }}" id="sidePanel" aria-label="Site menu">\n'
            f'<div class="snTop"><button class="snLogo" onClick="{{{{ goHomeTop }}}}" aria-label="WeQuote home">{logo}</button><button class="snX" onClick="{{{{ snClose }}}}" aria-label="Close menu">✕</button></div>\n'
            '<nav class="snNav" aria-label="Pages and sections"><ul>\n'
            '<li><button class="snP" aria-current="{{ snOn_home }}" onClick="{{ goHomeTop }}">Home</button>' + _if('snStops', f'<ul class="snSub">{stops}</ul>') + '</li>\n'
            '<li><button class="snP" aria-current="{{ snOn_trades }}" onClick="{{ goTrades }}">All 55 trades</button>' + _if('isTradesPg', cats) + '</li>\n'
            + pages + '\n' + _if('isLegal', '<li><button class="snP" aria-current="page" onClick="{{ goLTerms }}">Legal</button>' + legal + '</li>') + '\n'
            '</ul></nav>\n'
            '<div class="snEnd"><button class="b9 b9Red" onClick="{{ goQuote }}">Get a price</button><button class="b9 snSign" onClick="{{ acNavBtn }}">{{ acNavLabel }}</button><div class="snMore">\n'
            + _if('acSignedIn', '<button onClick="{{ goAcct }}">Dashboard</button>') +
            # live_patch.py drops "Pay an invoice" from the live site and points the sign-in button at a page that works today
            '<button class="snTeam" onClick="{{ goTeam }}">WeQuote team</button><button onClick="{{ goPay }}">Pay an invoice</button></div></div>\n'
            '</aside>\n'
            + _if('isHome', '<button class="snPill" onClick="{{ toggleMenu }}" aria-controls="sidePanel" aria-expanded="{{ menuOpen }}"><i aria-hidden="true"></i><span>Jump to a section</span></button>') +
            '\n</sc-if>\n')


VALUES = ("snCls: 'sn' + (/^(home|trades|about|values|contact|legal|signin)$/.test(s.screen) ? ' snSide' : '') + (s.menuOpen ? ' snOpen' : ''), snStops: !/^(trades|legal)$/.test(s.screen),\n"
          "      snClose: () => this.setState({ menuOpen: false }), snHome: () => (s.screen === 'home' ? this.setState({ menuOpen: false }) : this.toScreen('home', { menuOpen: false })),\n      "
          + ' '.join(f"snOn_{k}: s.screen === '{k}' ? 'page' : null," for k in ['home', 'trades'] + [p[2] for p in PAGES]) + '\n      '
          + ' '.join(f"snLg_{k}: (s.legalTab || 'terms') === '{k}' ? 'true' : null," for _, _, k in LEGAL) + '\n      ')


def add(s, rep, css):
    """s = the page source, rep = v9_patch's checked replace, which edits the same source."""
    a = s.index('<svg width="135" height="53" viewBox="0 0 300 118"'); logo = s[a:s.index('</svg>', a) + 6]
    a = s.index('<sc-if value="{{ menuOpen }}" hint-placeholder-val="{{ false }}"><div class="mMenu">'); b = s.index('</div></sc-if>', a) + len('</div></sc-if>')
    rep(s[a:b] + '\n', '')  # the old drop-down menu: the panel does its job
    rep('</header>\n<sc-if value="{{ isHome }}" hint-placeholder-val="{{ true }}">\n<!-- HOME', '</header>\n' + markup(logo) + '<sc-if value="{{ isHome }}" hint-placeholder-val="{{ true }}">\n<!-- HOME')
    rep("hdrCls: s.screen === 'home' ? (s.menuOpen ? 'wqHdr wqFloat wqOpen' : 'wqHdr wqFloat') : 'wqHdr',", "hdrCls: s.screen === 'home' ? 'wqHdr wqFloat' : /^(trades|about|values|contact|legal|signin)$/.test(s.screen) ? 'wqHdr wqSn' : 'wqHdr',\n      " + VALUES)
    rep("menuIcon: s.menuOpen ? '✕' : '☰',", "menuIcon: '☰',")
    rep("toScreen(sc, extra) { this.setState(Object.assign({ screen: sc }, extra || {})); try { window.scrollTo(0, 0); }",
        "toScreen(sc, extra) { this.setState(Object.assign({ screen: sc }, extra || {})); try { window.scrollTo({ top: 0, behavior: 'instant' }); }")  # a new page opens at its top, no glide
    rep('</helmet>', '<style>\n' + css + '</style>\n</helmet>')
