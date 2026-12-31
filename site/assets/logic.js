/* generated from V9-live.dc.html: the page logic, unchanged */
const RED = '#E8262C', INK = '#121212', BLUSH = '#FFE9E8';
// Victorian public holidays (weekdays only) Dec 2026 to Apr 2027. Extend before go-live.
const HOL = ['2026-12-25', '2026-12-28', '2027-01-01', '2027-01-26', '2027-03-08', '2027-03-26', '2027-03-29'];
const TRADES = [
  {"code": "DEMO", "name": "Demolition & strip-out", "cat": "prep", "base": 295, "req": false, "core": false, "price": "$295", "kw": "strip out soft strip make good removal", "pop": true},
  {"code": "ASB", "name": "Asbestos removal", "cat": "prep", "base": 0, "req": true, "core": false, "price": "Price on request", "kw": "hazmat class a b licensed removalist", "pop": false},
  {"code": "CUT", "name": "Concrete cutting & core drilling", "cat": "prep", "base": 295, "req": false, "core": false, "price": "$295", "kw": "saw cutting coring scanning penetrations", "pop": false},
  {"code": "SCAF", "name": "Scaffolding & edge protection", "cat": "prep", "base": 295, "req": false, "core": false, "price": "$295", "kw": "scaffold edge protection mobile tower", "pop": false},
  {"code": "HOARD", "name": "Hoardings & temporary fencing", "cat": "prep", "base": 195, "req": false, "core": false, "price": "$195", "kw": "site hoarding temp fence barrier", "pop": false},
  {"code": "WASTE", "name": "Waste removal & skip bins", "cat": "prep", "base": 195, "req": false, "core": false, "price": "$195", "kw": "rubbish skips bins waste", "pop": false},
  {"code": "CONC", "name": "Concreting", "cat": "struct", "base": 295, "req": false, "core": true, "price": "$295", "kw": "slab footings pour formwork", "pop": false},
  {"code": "CONREC", "name": "Concrete rectification", "cat": "struct", "base": 395, "req": false, "core": true, "price": "$395 site visit · $195 from photos", "kw": "spalling concrete repair remedial cancer crack injection", "pop": false},
  {"code": "STEEL", "name": "Structural steel & metalwork", "cat": "struct", "base": 395, "req": false, "core": false, "price": "$395", "kw": "steel fabrication lintels beams balustrades handrails", "pop": false},
  {"code": "BRICK", "name": "Brick & blockwork", "cat": "struct", "base": 295, "req": false, "core": false, "price": "$295", "kw": "masonry block brick layer", "pop": false},
  {"code": "CIVIL", "name": "Civil & excavation", "cat": "struct", "base": 0, "req": true, "core": false, "price": "Price on request", "kw": "earthworks excavation bulk dig", "pop": false},
  {"code": "ROOF", "name": "Roofing & roof plumbing", "cat": "env", "base": 295, "req": false, "core": false, "price": "$295", "kw": "metal roof gutters downpipes sheeting", "pop": false},
  {"code": "CLAD", "name": "Cladding & facade", "cat": "env", "base": 0, "req": true, "core": false, "price": "Price on request", "kw": "facade curtain wall acm panels", "pop": false},
  {"code": "WPRF", "name": "Waterproofing", "cat": "env", "base": 295, "req": false, "core": false, "price": "$295", "kw": "membrane wet area roof balcony basement tanking", "pop": false},
  {"code": "GLAZ", "name": "Glazing & shopfronts", "cat": "env", "base": 295, "req": false, "core": true, "price": "$295", "kw": "windows glass shopfront aluminium frameless", "pop": true},
  {"code": "RENDER", "name": "Render & texture coatings", "cat": "env", "base": 295, "req": false, "core": false, "price": "$295", "kw": "acrylic render texture coat", "pop": false},
  {"code": "CAULK", "name": "Caulking & sealants", "cat": "env", "base": 195, "req": false, "core": false, "price": "$195", "kw": "silicone sealant joints", "pop": false},
  {"code": "PLAST", "name": "Plasterboard & ceilings", "cat": "walls", "base": 295, "req": false, "core": true, "price": "$295", "kw": "plaster stud walls bulkheads drywall", "pop": true},
  {"code": "CEIL", "name": "Suspended grid ceilings", "cat": "walls", "base": 295, "req": false, "core": false, "price": "$295", "kw": "ceiling tiles grid acoustic", "pop": true},
  {"code": "PART", "name": "Glazed & demountable partitions", "cat": "walls", "base": 295, "req": false, "core": false, "price": "$295", "kw": "office partitions operable walls glass", "pop": false},
  {"code": "INSUL", "name": "Insulation", "cat": "walls", "base": 195, "req": false, "core": false, "price": "$195", "kw": "batts acoustic thermal", "pop": false},
  {"code": "ACOUS", "name": "Acoustic panels & treatments", "cat": "walls", "base": 295, "req": false, "core": false, "price": "$295", "kw": "sound absorption panels baffles", "pop": false},
  {"code": "PFIRE", "name": "Passive fire & fire stopping", "cat": "walls", "base": 295, "req": false, "core": false, "price": "$295", "kw": "fire collars penetrations fire rated sealing", "pop": false},
  {"code": "CARP", "name": "Carpentry", "cat": "join", "base": 295, "req": false, "core": true, "price": "$295", "kw": "framing fix out skirting", "pop": false},
  {"code": "JOIN", "name": "Joinery & shopfitting", "cat": "join", "base": 295, "req": false, "core": false, "price": "$295", "kw": "cabinets kitchenette reception desk benchtops vanities", "pop": true},
  {"code": "DOOR", "name": "Doors, frames & hardware", "cat": "join", "base": 295, "req": false, "core": false, "price": "$295", "kw": "door hardware locks frames", "pop": false},
  {"code": "TOIL", "name": "Toilet partitions & washroom accessories", "cat": "join", "base": 295, "req": false, "core": false, "price": "$295", "kw": "cubicles grab rails accessories", "pop": false},
  {"code": "LOCK", "name": "Lockers & shelving", "cat": "join", "base": 195, "req": false, "core": false, "price": "$195", "kw": "storage lockers shelving", "pop": false},
  {"code": "KITCH", "name": "Commercial kitchen equipment", "cat": "join", "base": 0, "req": true, "core": false, "price": "Price on request", "kw": "cafe kitchen exhaust canopy stainless", "pop": false},
  {"code": "PAINT", "name": "Painting", "cat": "fin", "base": 295, "req": false, "core": true, "price": "$295", "kw": "paint coatings decorating", "pop": true},
  {"code": "FLOOR", "name": "Floor coverings", "cat": "fin", "base": 295, "req": false, "core": true, "price": "$295", "kw": "carpet vinyl tiles lino", "pop": true},
  {"code": "TILE", "name": "Wall & floor tiling", "cat": "fin", "base": 295, "req": false, "core": true, "price": "$295", "kw": "tiles ceramic porcelain", "pop": false},
  {"code": "TIMBF", "name": "Timber & hybrid flooring", "cat": "fin", "base": 295, "req": false, "core": false, "price": "$295", "kw": "timber floor sanding hybrid", "pop": false},
  {"code": "EPOXY", "name": "Epoxy & resin flooring", "cat": "fin", "base": 295, "req": false, "core": false, "price": "$295", "kw": "epoxy resin seamless", "pop": false},
  {"code": "POLC", "name": "Polished concrete & grinding", "cat": "fin", "base": 295, "req": false, "core": false, "price": "$295", "kw": "grind polish seal concrete floor", "pop": false},
  {"code": "WALLC", "name": "Wall coverings & vinyl", "cat": "fin", "base": 195, "req": false, "core": false, "price": "$195", "kw": "wallpaper vinyl wall", "pop": false},
  {"code": "BLIND", "name": "Blinds & window furnishings", "cat": "fin", "base": 195, "req": false, "core": false, "price": "$195", "kw": "roller blinds curtains", "pop": false},
  {"code": "FILM", "name": "Window film & manifestation", "cat": "fin", "base": 195, "req": false, "core": false, "price": "$195", "kw": "frosting manifestation film", "pop": false},
  {"code": "SIGN", "name": "Signage & wayfinding", "cat": "fin", "base": 295, "req": false, "core": false, "price": "$295", "kw": "signs wayfinding statutory signage", "pop": false},
  {"code": "ELEC", "name": "Electrical & lighting", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "power lighting switchboard electrician", "pop": true},
  {"code": "DATA", "name": "Data & communications", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "cabling network comms", "pop": false},
  {"code": "SEC", "name": "Security, CCTV & access control", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "cctv alarm access control intercom", "pop": false},
  {"code": "PLUMB", "name": "Plumbing & drainage", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "plumber sanitary drainage hot water", "pop": false},
  {"code": "MECH", "name": "Mechanical & air conditioning", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "hvac air con ductwork ventilation", "pop": true},
  {"code": "FIREP", "name": "Fire sprinklers & hydrants", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "sprinkler hydrant hose reel fire services", "pop": false},
  {"code": "FIRED", "name": "Fire detection & EWIS", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "smoke detection ewis alarm", "pop": false},
  {"code": "GAS", "name": "Gas fitting", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "gas", "pop": false},
  {"code": "SOLAR", "name": "Solar & EV charging", "cat": "serv", "base": 395, "req": false, "core": false, "price": "$395", "kw": "solar pv ev chargers", "pop": false},
  {"code": "LIFT", "name": "Lifts & escalators", "cat": "serv", "base": 0, "req": true, "core": false, "price": "Price on request", "kw": "lift elevator platform lift", "pop": false},
  {"code": "LAND", "name": "Landscaping", "cat": "ext", "base": 295, "req": false, "core": false, "price": "$295", "kw": "garden planting softscape", "pop": false},
  {"code": "PAVE", "name": "Paving & asphalt", "cat": "ext", "base": 295, "req": false, "core": false, "price": "$295", "kw": "pavers asphalt carpark", "pop": false},
  {"code": "LINE", "name": "Line marking", "cat": "ext", "base": 195, "req": false, "core": false, "price": "$195", "kw": "carpark line marking", "pop": false},
  {"code": "FENCE", "name": "Fencing & gates", "cat": "ext", "base": 295, "req": false, "core": false, "price": "$295", "kw": "fence gates bollards", "pop": false},
  {"code": "CLEAN", "name": "Builders clean", "cat": "close", "base": 195, "req": false, "core": true, "price": "$195", "kw": "final clean builders clean", "pop": true},
  {"code": "FURN", "name": "Furniture supply & install", "cat": "close", "base": 0, "req": true, "core": false, "price": "Price on request", "kw": "ffe loose furniture workstations", "pop": false}
];
const TCATS = [{"id": "prep", "name": "Strip-out, site & safety"}, {"id": "struct", "name": "Concrete & structure"}, {"id": "env", "name": "Roof, facade & waterproofing"}, {"id": "walls", "name": "Walls, ceilings & partitions"}, {"id": "join", "name": "Carpentry, joinery & doors"}, {"id": "fin", "name": "Floors & finishes"}, {"id": "serv", "name": "Services (licensed)"}, {"id": "ext", "name": "External works"}, {"id": "close", "name": "Handover"}];
const TPACKS = [{"name": "Office fitout", "codes": ["DEMO", "PLAST", "CEIL", "PART", "JOIN", "PAINT", "FLOOR", "ELEC", "DATA", "MECH", "FIRED", "CLEAN"]}, {"name": "Retail / hospitality", "codes": ["DEMO", "PLAST", "JOIN", "TILE", "PAINT", "FLOOR", "SIGN", "ELEC", "PLUMB", "MECH", "CLEAN"]}, {"name": "Refurb / make good", "codes": ["DEMO", "PLAST", "CARP", "PAINT", "FLOOR", "CLEAN"]}, {"name": "Remedial / defects", "codes": ["CONREC", "WPRF", "CAULK", "RENDER", "PAINT"]}];
const TDISC = (t, many) => (many && t.base === 295 ? 250 : many && t.base === 395 && t.code !== 'CONREC' ? 350 : t.base);
const TYPES = [
  ['Office fitout', 'Tenancies, refurbs, workplaces'], ['Retail / hospitality', 'Shops, cafes, venues'],
  ['Education / health', 'Schools, clinics, aged care'], ['Industrial', 'Warehouses, factories'],
  ['Multi-res', 'Apartments, townhouses'], ['Remedial', 'Defects, repairs, upgrades']
];
const SIZES = [['Under 500', 'm²'], ['500–2k', 'm²'], ['2k–5k', 'm²'], ['5k+', 'm²'], ["Don't know", 'We’ll work it out']];
const TIERS = {
  std: { name: 'Standard', days: '10+ working days', sur: 0, price: '+$0', bg: '#1C7C3C', fg: '#FFFFFF' },
  exp: { name: 'Express', days: '6–9 working days', sur: 100, price: '+$100 / trade', bg: '#F59E0B', fg: '#121212' },
  rush: { name: 'Rush', days: '3–5 working days', sur: 200, price: '+$200 / trade', bg: RED, fg: '#FFFFFF' },
  call: { name: 'We’ll call', days: 'Under 3 days', sur: null, price: 'We’ll call', bg: INK, fg: '#FFFFFF' }
};
const FRESH = { step: 0, trades: {}, notSure: false, ptype: null, size: null, due: '', split: false, dueBy: {}, docs: null, files: [], link: '', fu: {}, name: '', email: '', phone: '', optin: false, tried: false, qCo: '', qNote: '', hp: '', sending: '', sendErr: '', leadId: '', leadPreview: false, leadFailed: [], fileErr: '' };

class Component extends DCLogic {
  constructor(props) { super(props); this.state = Object.assign({}, FRESH, { trades: {}, dueBy: {}, fu: {}, files: [], screen: 'home', showIntro: true, view: 'raw', days: 10 }); }
  componentDidMount() {
    try { if (window.WQBridge) { this.wqSeen = {}; window.WQBridge.read().forEach((e) => { this.wqSeen[e.id] = 1; }); window.WQBridge.watch((evs) => this.wqApply(evs), this.wqSeen); } } catch (e) {}
    try {
      if (!window.WQLeads.live() && /[?&]demo=client/.test(location.search)) setTimeout(() => { try { this.setState({ showIntro: false }); this.acctVals().acTryDemo(); } catch (e) {} }, 60);
      else if (location.hash === '#special') setTimeout(() => this.toScreen('special', { showIntro: false }), 60);
      else if (location.hash === '#login') setTimeout(() => this.toScreen('signin', { showIntro: false }), 60);
    } catch (e) {}
    this.introTimer = setTimeout(() => this.setState({ showIntro: false }), 3650);
    try { if (sessionStorage.getItem('wq9')) { clearTimeout(this.introTimer); this.setState({ showIntro: false }); } sessionStorage.setItem('wq9', '1'); } catch (e) {}
    let raf = 0;
    this.onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; try { document.documentElement.style.setProperty('--sy', String(Math.min(window.scrollY || 0, 6000))); } catch (e) {} }); };
    try { window.addEventListener('scroll', this.onScroll, { passive: true }); } catch (e) {}
  }
  componentWillUnmount() { clearTimeout(this.payT); clearTimeout(this.acT); clearTimeout(this.acT2); clearTimeout(this.acChatT); clearInterval(this.acRecI); clearTimeout(this.introTimer); clearTimeout(this.chatIdle); try { window.removeEventListener('scroll', this.onScroll); } catch (e) {} }
  toScreen(sc, extra) { this.setState(Object.assign({ screen: sc }, extra || {})); try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch (e) {} }
  homeVals() {
    const s = this.state, logo = this.props.logo ?? 'Wordmark bubble', slogan = this.props.slogan ?? 'WeQuote. You build.';
    const comp = [
      { name: 'Subbie A', quoted: 46800, adj: 9500, note: 'Excludes ceilings and access' },
      { name: 'Subbie B', quoted: 53900, adj: 1200, note: 'Doors qualified' },
      { name: 'Subbie C', quoted: 51500, adj: 2600, note: 'Excludes access' }
    ];
    const lev = s.view === 'lev';
    const vals = comp.map((c) => (lev ? c.quoted + c.adj : c.quoted)), min = Math.min.apply(null, vals), max = Math.max.apply(null, comp.map((c) => c.quoted + c.adj));
    const compare = comp.map((c, i) => ({
      name: c.name, amount: this.money(vals[i]), w: Math.round(vals[i] / max * 100) + '%',
      detail: lev ? 'Quoted ' + this.money(c.quoted) + ' + ' + this.money(c.adj) + ' to cover gaps' : c.note,
      badge: vals[i] === min ? (lev ? 'Real lowest' : 'Looks cheapest') : '', badgeOp: vals[i] === min ? 1 : 0, barBg: vals[i] === min ? (lev ? '#1C7C3C' : '#E8262C') : '#F3C9C8'
    }));
    const d = Number(s.days) || 10, k = this.tier(d), t = TIERS[k];
    const pick = (codes) => () => { const tr = {}; codes.forEach((c) => { tr[c] = true; }); this.toScreen('quote', { step: 0, trades: tr, notSure: false }); };
    const QUOTES = {
      '1 · Tender closes 2 pm': ['Tender closes at 2 pm. Every quote lands at 1:58.', 'Every estimator, every Friday'],
      '2 · The missing grinder': ['The building costs $4.2 million. The missing grinder somehow costs more.', 'Site foreman, day two'],
      '3 · Excludes the expensive bit': ['Excludes: anything that turned out to be expensive.', 'The fine print on quote #3'],
      '4 · Rev C vs the ute': ['Rev C on the drawings. Rev “whatever’s in the ute” on site.', 'Every site, everywhere'],
      '5 · Measure twice': ['Measure twice, cut once, re-quote three times.', 'The old carpenter’s rule, updated'],
      '6 · Three scopes': ['Three quotes. Three different scopes. One very long Friday night.', 'Estimators who haven’t met us yet'],
      '7 · Send it tonight': ['“I’ll send it through tonight.” Five of the most hopeful words in construction.', 'Every inbox, Monday morning'],
      '8 · Allow for': ['Allow for: whatever the architect draws next week.', 'Provisional sums, explained'],
      '9 · One call': ['We make the 20 phone calls. You take the one that\u00a0matters.', 'Every tender, every trade']
    };
    const qk = this.props.weekQuote ?? '9 · One call', q = QUOTES[qk] || QUOTES['1 · Tender closes 2 pm'];
    const qWords = q[0].split(' ').map((t, i) => ({ t: t, d: (0.15 + i * 0.075).toFixed(2) + 's' }));
    const now = new Date(), th = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); th.setUTCDate(th.getUTCDate() + 4 - (th.getUTCDay() || 7));
    const wk = Math.ceil(((th - Date.UTC(th.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
    const bs = this.sel(), bp = bs.filter((t) => !t.req), bMany = bp.length >= 3, bCall = k === 'call', bReq = bs.length - bp.length;
    const bFlip = (code) => () => this.setState((st) => { const tr = Object.assign({}, st.trades); if (tr[code]) delete tr[code]; else tr[code] = true; return { trades: tr, notSure: false }; });
    const bSum = bp.reduce((n, t) => n + TDISC(t, bMany) + (bCall ? 0 : TIERS[k].sur), 0), bSave = bp.reduce((n, t) => n + t.base - TDISC(t, bMany), 0);
    const b9 = {
      b9Groups: TCATS.map((c) => ({ name: c.name, items: TRADES.filter((t) => t.cat === c.id).map((t) => ({ name: t.name, on: !!s.trades[t.code], cls: s.trades[t.code] ? 'bT on' : 'bT', toggle: bFlip(t.code) })) })),
      b9Packs: TPACKS.map((p) => ({ name: p.name, pick: () => { const tr = {}; p.codes.forEach((c) => { tr[c] = true; }); this.setState({ trades: tr, notSure: false }); } })),
      b9Lines: bs.map((t) => ({ name: t.name, price: t.req ? 'On request' : this.money(TDISC(t, bMany) + (bCall ? 0 : TIERS[k].sur)), rm: bFlip(t.code), rmLabel: 'Remove ' + t.name })),
      b9None: !bs.length, b9Any: !!bs.length, b9Count: bs.length ? bs.length + (bs.length === 1 ? ' trade' : ' trades') : 'Prices per trade',
      b9Tier: k === 'std' ? 'Standard. No surcharge.' : k === 'exp' ? 'Express. +$100 per trade.' : k === 'rush' ? 'Rush. +$200 per trade, best efforts.' : 'Too tight to price online. Send it and we’ll call you.',
      b9TotL: bs.length ? 'Total + GST' : 'From, + GST', b9Total: !bs.length ? this.money(195) : !bp.length ? 'On request' : bCall ? 'We’ll call' : this.money(bSum),
      b9Note: bReq ? (bReq === 1 ? 'One trade is' : bReq + ' trades are') + ' priced on request, by the next business day.' : bSave ? 'You’re saving ' + this.money(bSave) + ' with three or more trades.' : bs.length ? 'Add three or more trades and each one gets cheaper.' : 'Three or more trades on one tender: $295 drops to $250, $395 to $350.',
      b9Bar: bs.length + (bs.length === 1 ? ' trade' : ' trades') + (bp.length && !bCall ? ', ' + this.money(bSum) : ''),
      b9See: () => { const e = document.getElementById('slip9'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
      b9GoL: bs.length ? 'Continue with ' + (bs.length === 1 ? 'this trade' : 'these trades') : 'Get a price',
      b9Go: () => this.toScreen('quote', bs.length ? { step: 1, notSure: false, due: bCall ? '' : this.addWd(d) } : { step: 0 })
    };
    return Object.assign(b9, this.fontVals(), this.chatVals(), this.pageVals(), this.payVals(), this.acctVals(), {
      slogan: slogan, showIntro: s.showIntro,
      qText: q[0], qBy: q[1], qWords: qWords, qByDelay: (0.75 + qWords.length * 0.07 + 0.25).toFixed(2) + 's', qWeek: 'WK ' + wk,
      skipIntro: () => { clearTimeout(this.introTimer); this.setState({ showIntro: false }); },
      isLogoStack: logo === 'Three-quote stack', isLogoBubble: logo === 'Wordmark bubble', isLogoQ: logo === 'Q speech bubble',
      isHome: s.screen === 'home', isSignin: s.screen === 'signin', goSignIn: () => this.toScreen('signin', { menuOpen: false }), siTest: !window.WQLeads.live(), goTestAcct: () => { if (!window.WQLeads.live()) this.toScreen('acct', { menuOpen: false, acView: s.acUser ? 'dash' : 'signin', acErr: '', acProj: null, acTrade: null }); }, hdrCls: s.screen === 'home' ? 'wqHdr wqFloat' : /^(trades|about|values|contact|special|legal|signin)$/.test(s.screen) ? 'wqHdr wqSn' : 'wqHdr',
      snCls: 'sn' + (/^(home|trades|about|values|contact|special|legal|signin)$/.test(s.screen) ? ' snSide' : '') + (s.menuOpen ? ' snOpen' : ''), snStops: !/^(trades|legal)$/.test(s.screen),
      snClose: () => this.setState({ menuOpen: false }), snHome: () => (s.screen === 'home' ? this.setState({ menuOpen: false }) : this.toScreen('home', { menuOpen: false })),
      snOn_home: s.screen === 'home' ? 'page' : null, snOn_trades: s.screen === 'trades' ? 'page' : null, snOn_special: s.screen === 'special' ? 'page' : null, snOn_about: s.screen === 'about' ? 'page' : null, snOn_values: s.screen === 'values' ? 'page' : null, snOn_contact: s.screen === 'contact' ? 'page' : null,
      snLg_terms: (s.legalTab || 'terms') === 'terms' ? 'true' : null, snLg_privacy: (s.legalTab || 'terms') === 'privacy' ? 'true' : null, snLg_disclaimer: (s.legalTab || 'terms') === 'disclaimer' ? 'true' : null, snLg_subbies: (s.legalTab || 'terms') === 'subbies' ? 'true' : null, snLg_comms: (s.legalTab || 'terms') === 'comms' ? 'true' : null, snLg_website: (s.legalTab || 'terms') === 'website' ? 'true' : null,
       isQuote: s.screen === 'quote', notQuote: s.screen !== 'quote',
      goHome: () => this.toScreen('home'), goQuote: () => this.toScreen('quote', { step: 0 }),
      pickFit: pick(['PAINT']), pickClean: pick(['CLEAN']), pickCon: pick(['CONREC']),
      compare: compare, isLev: lev, showRaw: () => this.setState({ view: 'raw' }), showLev: () => this.setState({ view: 'lev' }),
      rawBg: lev ? 'transparent' : '#121212', rawFg: lev ? '#121212' : '#FFFFFF', levBg: lev ? '#1C7C3C' : 'transparent', levFg: lev ? '#FFFFFF' : '#121212',
      levNote: lev ? 'Once every gap is priced in, Subbie C is $2,200 cheaper than the quote that looked lowest.' : 'Subbie A looks $4,700 cheaper. But it leaves out ceilings and access.',
      days: d, setDays: (e) => this.setState({ days: Number(e.target.value) }),
      dayTier: t.name, dayBg: t.bg, dayFg: t.fg, dayLabel: d + (d === 1 ? ' working day' : ' working days'),
      dayPaint: k === 'call' ? 'We’ll call' : this.money(295 + t.sur), dayClean: k === 'call' ? 'We’ll call' : this.money(195 + t.sur),
      dayText: k === 'std' ? 'No surcharge. Best odds of 3+ solid quotes.' : k === 'exp' ? '+$100 per trade. We prioritise your RFQs.' : k === 'rush' ? '+$200 per trade. Best efforts, chased daily.' : 'Too tight to price online. Give us a call.'
    });
  }

  componentDidUpdate() { try { const n = (this.state.chatMsgs || []).length; if (n !== this._chatN) { this._chatN = n; document.querySelectorAll('.wqc-b').forEach((b) => { b.scrollTop = b.scrollHeight; }); } } catch (e) {} }
  chatReply(q) {
    const t = q.toLowerCase(), em = this.state.chatEmail || 'your email';
    const commit = /(book|confirm|guarantee|commit|can you (do|start|get|have|price)|by (mon|tue|wed|thu|fri|sat|sun|tomorrow|next)|start (on|my)|deadline for|discount|cheaper|deal|price (my|this|our) (job|tender|project)|quote (my|this|our)|lock in|accept)/;
    if (commit.test(t)) return { text: "I can't confirm prices, deadlines or jobs myself. I'll check with Tam and email you back at " + em + '.', tam: true };
    if (/(price|cost|fee|how much|\$|charge|gst)/.test(t)) return { text: 'Our published prices are proposed and indicative: $295 + GST per fitout trade ($250 each when you book 3 or more on one tender), builders clean $195 + GST, and concrete rectification $395 + GST site-inspected or $195 + GST from photos. Fewer than 3 quotes on a trade? It drops to $150. Tam confirms your actual price before anything starts.' };
    if (/(turnaround|how long|days|time|fast|urgent|rush|express)/.test(t)) return { text: 'Indicative timing, in working days: Standard 10+ (no surcharge), Express 6–9 (+$100 per trade), Rush 3–5 (+$200 per trade, best efforts). Under 3 days, Tam needs to look at it first.' };
    if (/(trade|paint|plaster|floor|tiling|tile|clean|concrete|rectif|cover|joinery|electric|mechanical|hvac|fire|plumb|ceiling|demol|glaz|steel|waterproof|sign)/.test(t)) return { text: 'We price 55 commercial trades across Melbourne: strip-out and site works, concrete and structure, roofing and waterproofing, walls and ceilings, joinery and doors, floors and finishes, licensed services (electrical, mechanical, plumbing, fire, data), external works and builders cleans. Specialist trades like asbestos, lifts and facades are priced on request. Not on the list? I can ask Tam.' };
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
      never: false, chatOpen: false, chatClosedFab: false,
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

  goSec(id) { this.setState({ screen: 'home', menuOpen: false }); setTimeout(() => { try { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 120); }
  pageVals() {
    const s = this.state, on = (k) => (s.screen === k ? '#E8262C' : '#121212'), go = (k) => () => this.toScreen(k, { menuOpen: false });
    const set = (k) => (e) => this.setState({ [k]: e.target.value, cErr: '' });
    const name = (s.cName || '').trim(), email = (s.cEmail || '').trim();
    return {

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
      isAbout: s.screen === 'about', isValues: s.screen === 'values', isContact: s.screen === 'contact',
      cHome: on('home'), goHomeTop: () => this.toScreen('home', { menuOpen: false }), cAbout: on('about'), cValues: on('values'), cContact: on('contact'),
      goAbout: go('about'), goValues: go('values'), goContact: go('contact'),
      isLegal: s.screen === 'legal',
      goLTerms: () => this.toScreen('legal', { legalTab: 'terms', menuOpen: false }), lgIs_terms: (s.legalTab || 'terms') === 'terms', lgBg_terms: (s.screen === 'legal' && (s.legalTab || 'terms') === 'terms') ? '#E8262C' : '#FFFFFF', lgFg_terms: (s.screen === 'legal' && (s.legalTab || 'terms') === 'terms') ? '#FFFFFF' : '#121212',
      goLPrivacy: () => this.toScreen('legal', { legalTab: 'privacy', menuOpen: false }), lgIs_privacy: (s.legalTab || 'terms') === 'privacy', lgBg_privacy: (s.screen === 'legal' && (s.legalTab || 'terms') === 'privacy') ? '#E8262C' : '#FFFFFF', lgFg_privacy: (s.screen === 'legal' && (s.legalTab || 'terms') === 'privacy') ? '#FFFFFF' : '#121212',
      goLDisclaimer: () => this.toScreen('legal', { legalTab: 'disclaimer', menuOpen: false }), lgIs_disclaimer: (s.legalTab || 'terms') === 'disclaimer', lgBg_disclaimer: (s.screen === 'legal' && (s.legalTab || 'terms') === 'disclaimer') ? '#E8262C' : '#FFFFFF', lgFg_disclaimer: (s.screen === 'legal' && (s.legalTab || 'terms') === 'disclaimer') ? '#FFFFFF' : '#121212',
      goLSubbies: () => this.toScreen('legal', { legalTab: 'subbies', menuOpen: false }), lgIs_subbies: (s.legalTab || 'terms') === 'subbies', lgBg_subbies: (s.screen === 'legal' && (s.legalTab || 'terms') === 'subbies') ? '#E8262C' : '#FFFFFF', lgFg_subbies: (s.screen === 'legal' && (s.legalTab || 'terms') === 'subbies') ? '#FFFFFF' : '#121212',
      goLComms: () => this.toScreen('legal', { legalTab: 'comms', menuOpen: false }), lgIs_comms: (s.legalTab || 'terms') === 'comms', lgBg_comms: (s.screen === 'legal' && (s.legalTab || 'terms') === 'comms') ? '#E8262C' : '#FFFFFF', lgFg_comms: (s.screen === 'legal' && (s.legalTab || 'terms') === 'comms') ? '#FFFFFF' : '#121212',
      goLWebsite: () => this.toScreen('legal', { legalTab: 'website', menuOpen: false }), lgIs_website: (s.legalTab || 'terms') === 'website', lgBg_website: (s.screen === 'legal' && (s.legalTab || 'terms') === 'website') ? '#E8262C' : '#FFFFFF', lgFg_website: (s.screen === 'legal' && (s.legalTab || 'terms') === 'website') ? '#FFFFFF' : '#121212',
      goHow: () => this.goSec('how'), goPricing: () => this.goSec('pricing'), goFaq: () => this.goSec('faq'),
      menuOpen: !!s.menuOpen, menuIcon: '☰', toggleMenu: () => this.setState({ menuOpen: !s.menuOpen }),
      cTopic: s.cTopic || "A tender I'm pricing", cName: s.cName || '', cCo: s.cCo || '', cEmail: s.cEmail || '', cPhone: s.cPhone || '', cMsg: s.cMsg || '', cOpt: !!s.cOpt,
      setCTopic: set('cTopic'), setCName: set('cName'), setCCo: set('cCo'), setCEmail: set('cEmail'), setCPhone: set('cPhone'), setCMsg: set('cMsg'),
      toggleCOpt: () => this.setState({ cOpt: !s.cOpt }),
      cFiles: (s.cFiles || []).map((f, i) => ({ name: f.name, size: f.size, remove: () => this.setState({ cFiles: (this.state.cFiles || []).filter((_, j) => j !== i) }) })),
      addCFiles: (e) => {
        const p = window.WQLeads.pick(e.target.files, (this.state.cFiles || []).length);
        this.setState({ cFiles: (this.state.cFiles || []).concat(p.files), cErr: p.err });
        try { e.target.value = ''; } catch (er) {}
      },
      cBtn: s.cSending || 'Send message', cDone: s.cDone || '',
      cErr: s.cErr || '', cHasErr: !!s.cErr, cSent: !!s.cSent, cNotSent: !s.cSent, cFirst: name.split(' ')[0] || 'there',
      cSubmit: () => {
        if (!name) return this.setState({ cErr: 'Please add your name.' });
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return this.setState({ cErr: 'Please add a valid email so we can reply.' });
        if (!(s.cMsg || '').trim()) return this.setState({ cErr: 'Please add a short message.' });
        if (this._cSending) return;
        this._cSending = true;
        this.setState({ cErr: '', cSending: 'Sending…' });
        window.WQLeads.send({ form: 'contact', page: 'Contact page', name: name, company: s.cCo || '', email: email, phone: s.cPhone || '', consent: !!s.cOpt, hp: s.hp, details: 'About: ' + (s.cTopic || "A tender I'm pricing") + '\n\n' + s.cMsg.trim() },
          s.cFiles || [], (i, n) => this.setState({ cSending: 'Uploading file ' + i + ' of ' + n + '…' }))
          .then((r) => this.setState({ cSent: true, cSending: '', cDone: r.preview ? 'This is a preview, so nothing was sent.' : 'We’ve got your message and we’ll reply by the next business day.' + (r.failed.length ? ' ' + r.failed.join(', ') + ' didn’t upload, so please email ' + (r.failed.length > 1 ? 'them' : 'it') + ' to quotes@wequote.com.au.' : '') }), (e) => this.setState({ cSending: '', cErr: e.message }))
          .finally(() => { this._cSending = false; });
      },
      cReset: () => this.setState({ cSent: false, cName: '', cCo: '', cEmail: '', cPhone: '', cMsg: '', cOpt: false, cErr: '', cFiles: [] })
    };
  }


  // ---------- PAYMENTS (demo). Live version: Stripe Checkout link per job, created by n8n. ----------
  luhn(d) { let s = 0, alt = false; for (let i = d.length - 1; i >= 0; i--) { let n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return s % 10 === 0; }
  payJob() {
    if (this.state.payCustom) return this.state.payCustom;
    const s = this.state;
    if (s.payFromQuiz) {
      const ls = this.price().filter((l) => !l.call && !l.req);
      return { name: (s.ptype || 'Your tender') + (s.size ? ' · ' + s.size + (s.size.indexOf('know') < 0 ? ' m²' : '') : ''), lines: ls.map((l) => ({ name: l.t.name, sub: l.tr.name + (l.tr.sur ? ' +$' + l.tr.sur : '') + (l.sub ? ' · ' + l.sub : ''), amt: l.total })) };
    }
    return { name: 'Sample job · Office fitout, Level 3', lines: [
      { name: 'Painting', sub: 'Standard · 10+ working days', amt: 295 },
      { name: 'Plasterboard & ceilings', sub: 'Standard · 10+ working days', amt: 295 },
      { name: 'Builders clean', sub: 'Final clean · Standard', amt: 195 }] };
  }
  payVals() {
    const s = this.state, step = s.payStep || 'find', job = this.payJob(), reg = !!(this.props.gstRegistered ?? false);
    const sub = job.lines.reduce((a, l) => a + l.amt, 0), gst = reg ? Math.round(sub * 10) / 100 : 0, tot = sub + gst;
    const m2 = (n) => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const err = (t) => this.setState({ payErr: t });
    const okEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((s.payEmail || '').trim());
    const meth = s.payMethod || 'card', busy = !!s.payBusy;
    const at = { find: 0, review: 1, card: 2, payto: 2, eft: 2, pending: 3, paid: 3 }[step] || 0;
    const stepNames = [s.payFromQuiz ? '1 · Your price' : '1 · Find invoice', '2 · Review', '3 · Pay', '4 · Receipt'];
    const pay = (by) => { this.setState({ payBusy: true, payErr: '' }); clearTimeout(this.payT); this.payT = setTimeout(() => { this.setState({ payBusy: false, payStep: 'paid', payPaidBy: by, payReceipt: 'RC-' + String(Date.now()).slice(-6) }); try { window.scrollTo(0, 0); } catch (e) {} }, 1300); };
    const to = (st) => { this.setState({ payStep: st, payErr: '' }); try { window.scrollTo(0, 0); } catch (e) {} };
    const METHODS = [
      ['card', 'Card, Apple Pay or Google Pay', 'Visa, Mastercard or Amex. Paid instantly.', 'Instant'],
      ['payto', 'Bank account (PayTo)', 'Approve once in your banking app. No card needed.', 'Usually instant'],
      ['eft', 'Bank transfer', 'Pay from online banking with your reference.', '1–2 days']];
    const goLabel = meth === 'card' ? 'Continue to pay ' + m2(tot) : meth === 'payto' ? 'Continue with PayTo' : 'Show transfer details';
    const fmtNum = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    const fmtExp = (v) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + ' / ' + d.slice(2) : d; };
    return {
      isPay: s.screen === 'pay',
      goPay: () => this.toScreen('pay', { menuOpen: false, payStep: 'find', payFromQuiz: false, payCustom: null, acPending: null, payErr: '', payBusy: false }),
      canPayPreview: !s.notSure && this.price().some((l) => !l.call),
      goPayFromQuiz: () => this.toScreen('pay', { payCustom: null, acPending: null, payStep: 'review', payFromQuiz: true, payRef: 'WQ-2026-' + String(Math.floor(43 + Math.random() * 900)).padStart(4, '0'), payEmail: s.email || '', payErr: '', payAgree: false, payBusy: false }),
      paySteps: stepNames.map((n, i) => ({ label: n, bg: i === at ? '#E8262C' : (i < at ? '#FFE9E8' : '#FFFFFF'), fg: i === at ? '#FFFFFF' : (i < at ? '#B3141A' : '#666662'), bd: i <= at ? '#E8262C' : '#DCDCD8' })),
      payIsFind: step === 'find', payIsReview: step === 'review', payIsCard: step === 'card', payIsPayto: step === 'payto', payIsEft: step === 'eft', payIsPending: step === 'pending', payIsPaid: step === 'paid',
      payRef: s.payRef || '', payEmail: s.payEmail || '', payRefShow: (s.payRef || 'WQ-2026-0042').toUpperCase(),
      setPayRef: (e) => this.setState({ payRef: e.target.value, payErr: '' }), setPayEmail: (e) => this.setState({ payEmail: e.target.value, payErr: '' }),
      payErr: s.payErr || '', payHasErr: !!s.payErr,
      payFind: () => {
        if (!/^WQ-\d{4}-\d{4}$/i.test((s.payRef || '').trim())) return err('That reference doesn’t look right. It should look like WQ-2026-0042.');
        if (!okEmail) return err('Please add the email address the quote was sent to.');
        to('review');
      },
      payUseSample: () => this.setState({ payRef: 'WQ-2026-0042', payEmail: s.payEmail || 'estimator@example.com.au', payFromQuiz: false, payStep: 'review', payErr: '', payAgree: false }),
      payBackFind: () => (s.payFromQuiz ? this.toScreen('quote', { step: this.steps().indexOf('result') }) : to('find')),
      payBackLabel: s.payFromQuiz ? 'Change answers' : 'Different invoice',
      payReviewTitle: s.payFromQuiz ? 'Book and pay' : 'Review and pay',
      payNext1: s.payFromQuiz ? '1. Within 2 business hours we check your deadline and confirm by email. Can\u2019t meet it? Full refund, same day.' : '1. RFQs go out to subbies within 1 business day.',
      payNext2: s.payFromQuiz ? '2. RFQs go out to subbies straight after. We chase every reply.' : '2. We chase every reply. You don\u2019t lift a finger.',
      payJobName: job.name, payLines: job.lines.map((l) => ({ name: l.name, sub: l.sub, amt: m2(l.amt) })),
      paySub: m2(sub), payGst: m2(gst), payTotal: m2(tot),
      payGstNote: reg ? '10% GST included in the total' : 'Not charged. WeQuote isn’t registered for GST yet.',
      payMethods: METHODS.map((m) => { const on = meth === m[0]; return { name: m[1], hint: m[2], tag: m[3], on: on, bg: on ? '#F5F5F2' : '#FFFFFF', bd: on ? '#E8262C' : '#DCDCD8', ring: on ? '7px solid #E8262C' : '2px solid #C6C6C1', pick: () => this.setState({ payMethod: m[0], payErr: '' }) }; }),
      payAgree: !!s.payAgree, togglePayAgree: () => this.setState({ payAgree: !s.payAgree, payErr: '' }),
      payGoLabel: goLabel, payGoOpacity: s.payAgree ? 1 : 0.55,
      payContinue: () => { if (!s.payAgree) return err('Please tick the box to agree to the terms.'); to(meth); },
      payBackReview: () => { clearTimeout(this.payT); this.setState({ payStep: 'review', payErr: '', payBusy: false, ptWait: false }); },
      pcNum: s.pcNum || '', pcExp: s.pcExp || '', pcCvc: s.pcCvc || '', pcName: s.pcName || '',
      setPcNum: (e) => this.setState({ pcNum: fmtNum(e.target.value), payErr: '' }), setPcExp: (e) => this.setState({ pcExp: fmtExp(e.target.value), payErr: '' }),
      setPcCvc: (e) => this.setState({ pcCvc: e.target.value.replace(/\D/g, '').slice(0, 4), payErr: '' }), setPcName: (e) => this.setState({ pcName: e.target.value, payErr: '' }),
      payBusyOpacity: busy ? 0.6 : 1, payCardLabel: busy ? 'Processing…' : 'Pay ' + m2(tot),
      payCardSubmit: () => {
        if (busy) return;
        const d = (s.pcNum || '').replace(/\D/g, ''), ex = (s.pcExp || '').replace(/\D/g, ''), now = new Date();
        if (!okEmail) return err('Please add an email for your receipt.');
        if (d.length < 15 || !this.luhn(d)) return err('That card number isn’t valid.');
        const mm = +ex.slice(0, 2), yy = 2000 + +ex.slice(2, 4);
        if (ex.length !== 4 || mm < 1 || mm > 12 || yy < now.getFullYear() || (yy === now.getFullYear() && mm < now.getMonth() + 1)) return err('Please check the expiry date.');
        if ((s.pcCvc || '').length < 3) return err('Please check the CVC.');
        if (!(s.pcName || '').trim()) return err('Please add the name on the card.');
        if (d === '4000000000000002') return err('Your card was declined. Try another card, or pay from your bank account with PayTo.');
        pay((d[0] === '4' ? 'Visa' : d[0] === '5' || d[0] === '2' ? 'Mastercard' : d[0] === '3' ? 'Amex' : 'Card') + ' ending ' + d.slice(-4));
      },
      payExpressA: () => { if (!okEmail) return err('Please add an email for your receipt.'); pay('Apple Pay'); },
      payExpressG: () => { if (!okEmail) return err('Please add an email for your receipt.'); pay('Google Pay'); },
      ptName: s.ptName || '', ptId: s.ptId || '',
      setPtName: (e) => this.setState({ ptName: e.target.value, payErr: '' }), setPtId: (e) => this.setState({ ptId: e.target.value, payErr: '' }),
      paytoWaiting: !!s.ptWait, paytoNotWaiting: !s.ptWait,
      paytoSend: () => {
        if (!(s.ptName || '').trim()) return err('Please add the account name.');
        const v = (s.ptId || '').trim(), digits = v.replace(/\D/g, '');
        if (!(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || digits.length >= 9)) return err('Please add a PayID, or your BSB and account number.');
        this.setState({ ptWait: true, payErr: '' });
      },
      paytoApprove: () => { this.setState({ ptWait: false }); pay('PayTo · ' + (s.ptName || '').trim()); },
      eftSent: () => to('pending'),
      payEmailShow: (s.payEmail || '').trim() || 'your email', payFirst: (s.pcName || s.name || '').trim() ? ', ' + (s.pcName || s.name).trim().split(/\s+/)[0] : '',
      payPaidTitle: (s.payFromQuiz ? 'Booked and paid. Thanks' : 'Paid. Thanks') + ((s.pcName || s.name || '').trim() ? ', ' + (s.pcName || s.name).trim().split(/\s+/)[0] : '') + '.',
      payReceipt: s.payReceipt || 'RC-000000', payPaidBy: s.payPaidBy || '', payDate: this.nice(this.iso(new Date())),
      payReceiptNote: reg ? 'Your tax invoice, showing GST, is emailed with this receipt.' : 'This is a receipt, not a tax invoice. WeQuote isn’t registered for GST yet, so no GST was charged. ABN 11 751 126 196.',
      payDoneHome: () => this.toScreen('home', { payCustom: null, acPending: null, payStep: 'find', payFromQuiz: false, pcNum: '', pcExp: '', pcCvc: '', ptWait: false })
    };
  }


  // ---------- CLIENT LOGIN + DASHBOARD (demo). Live: Firebase Auth (Google, Microsoft, email link) + Apps Script portal backend. ----------
  // V8: link with the WeQuote Portal (team side). Demo: shared browser event log (assets/wq-bridge.js). Live: same Apps Script backend.
  wqEmit(kind, P, T, text, files) {
    try {
      if (!window.WQBridge || !P) return;
      const u = this.state.acUser || {};
      const e = window.WQBridge.push({ from: 'client', kind: kind, web: P.id, project: P.name, trade: T ? T.name : '', code: T ? (T.code || '') : '', name: u.name || 'Client', company: u.company || '', text: text || '', files: (files || []).map((f) => ({ name: f.name, link: f.link || '' })) });
      if (this.wqSeen) this.wqSeen[e.id] = 1;
    } catch (err) {}
  }
  wqMsg(e, unread) {
    if (e.from === 'team') return { who: 'wq', unread: !!unread, text: e.text, files: e.files || [], label: String((e.name || 'Tam').split(' ')[0]).toUpperCase() + ' · WEQUOTE', meta: 'Just now · from the WeQuote Portal' };
    return { who: 'you', text: e.text, files: e.files || [], meta: 'Earlier · sent to the WeQuote team' };
  }
  wqApply(evs) {
    const ps = this.state.acProjects; if (!ps || !ps.length) return;
    let n = 0;
    const out = ps.map((p, i) => { const mine = evs.filter((e) => e.from === 'team' && e.kind === 'chat' && e.web === p.id); if (!mine.length) return p; n += mine.length; return Object.assign({}, p, { chat: (p.chat || []).concat(mine.map((e) => this.wqMsg(e, this.state.acProj !== i))) }); });
    if (n) { this.setState({ acProjects: out }); this.acFlash(n === 1 ? 'New message from the WeQuote team' : n + ' new messages from the WeQuote team'); }
  }

  acShift(x) {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const base = new Date(2026, 11, 14), wk = Math.floor((now - base) / 6048e5), md = (now.getMonth() + 1) * 100 + now.getDate(), xmas = md >= 1221 || md <= 110;
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const one = (t) => t.replace(/\b((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) )?(\d{1,2}) (Nov|Dec)( 2026)?\b/g, (m, w, d, mo, y) => { const a = new Date(2026, mo === 'Nov' ? 10 : 11, +d), n = wk + (xmas ? (a > base ? 1 : -1) : 0); a.setDate(a.getDate() + n * 7); return (w ? W[a.getDay()] + ' ' : '') + a.getDate() + ' ' + M[a.getMonth()] + (y ? ' ' + a.getFullYear() : ''); });
    return JSON.parse(JSON.stringify(x), (k, v) => (typeof v === 'string' ? one(v) : v));
  }
  acSample() {
    const ps = this.acShift(this.acSample0());
    try { if (window.WQBridge) { const ev = window.WQBridge.read().filter((e) => e.kind === 'chat'); ps.forEach((p) => { const mine = ev.filter((e) => e.web === p.id); if (mine.length) p.chat = (p.chat || []).concat(mine.map((e) => this.wqMsg(e, e.from === 'team'))); }); ev.forEach((e) => { if (this.wqSeen) this.wqSeen[e.id] = 1; }); } } catch (err) {}
    return ps;
  }
  acSample0() {
    const sc = (a, b, c, d) => [['Scope sheets', a], ['Supply / install', b], ['Exclusions', c], ['Drawings issued', d]];
    return [
      { id: 'WQ-2026-0042', name: 'Office fit-out, Level 3', site: 'Richmond VIC', chat: [
          { who: 'you', text: 'Hi, the landlord’s fit-out guide is attached. Painters and plasterers should see the after-hours rules on page 6.', files: [{ name: 'Landlord fit-out guide.pdf' }], meta: 'Mon 7 Dec, 10:12 am' },
          { who: 'wq', text: 'Thanks, saved to the project. We’ll attach it to the painting and plasterboard RFQs and point subbies to page 6.', meta: 'Mon 7 Dec, 10:40 am' },
          { who: 'you', text: 'Site walk is Thursday 8 am if any subbie wants to come. Photos of the ceilings here:', files: [{ name: 'Site photos (Dropbox)', link: 'https://www.dropbox.com/' }], meta: 'Wed 9 Dec, 4:05 pm' },
          { who: 'wq', text: 'Got it. We’ve told all invited subbies about the 8 am site walk and shared the photo link with them.', meta: 'Wed 9 Dec, 4:31 pm' }], trades: [
        { code: 'PAINT', name: 'Painting', phase: 3, invited: 6, quotes: 2, closes: 'Fri 18 Dec, 2 pm', scopeOk: true, ch: [6, 6, 4, 2],
          scope: sc('A-201 to A-206, finishes schedule FS-01', 'Supply and install, all paint and access', 'Feature wall vinyl, signage', 'Rev C, 4 Dec'),
          msgs: [
            { who: 'sys', text: 'You confirmed the scope.', meta: 'Mon 7 Dec' },
            { who: 'wq', text: 'RFQ emailed to 6 painters, each with a link to our online quote form.', meta: 'Tue 8 Dec · email + online form' },
            { who: 'wq', text: 'Reminder sent to the 4 painters who hadn’t replied. 2 quotes are in so far.', meta: 'Thu 10 Dec · email' },
            { who: 'sub', label: 'Painter 3, asked by phone', text: 'Are the existing ceilings in the open office being repainted, or only the new plasterboard? A-201 doesn’t say.', meta: 'Fri 11 Dec, 3:40 pm', q: true, open: true }] },
        { code: 'PLAST', name: 'Plasterboard & ceilings', phase: 1, invited: 0, quotes: 0, closes: 'Fri 18 Dec, 2 pm', scopeOk: false, ch: [0, 0, 0, 0], docs: [{ name: 'RCP mark-ups, Level 3.pdf', meta: 'Fri 11 Dec' }],
          scope: sc('A-201, A-301 to A-305 (RCP), wall types WT-01 to WT-04', 'Supply and install incl. insulation to WT-02', 'Fire-rated shaft walls (by others)', 'Rev C, 4 Dec'),
          msgs: [{ who: 'wq', text: 'We’ve drafted the scope from your drawings. Please check it before RFQs go out.', meta: 'Fri 11 Dec, 9:15 am' }] },
        { code: 'FLOOR', name: 'Floor coverings', phase: 4, invited: 5, quotes: 4, closes: 'Mon 14 Dec, 12 pm', scopeOk: true, ch: [5, 5, 6, 3],
          scope: sc('A-401 finishes plan, FS-01', 'Supply and install carpet tile, vinyl, skirting', 'Floor prep beyond 3 mm levelling', 'Rev B, 1 Dec'),
          msgs: [
            { who: 'wq', text: 'RFQ emailed to 5 flooring subbies with the online quote form.', meta: 'Mon 30 Nov · email + online form' },
            { who: 'sub', label: 'Flooring 2, asked by email', text: 'Is the carpet tile nominated or can we offer an equal?', meta: 'Wed 2 Dec' },
            { who: 'you', text: 'Nominated product only please (Interface, per FS-01). No equals for this client.', meta: 'Wed 2 Dec' },
            { who: 'wq', text: 'Clarification emailed to all 5 flooring subbies.', meta: 'Thu 3 Dec · checked by WeQuote', mail: 'Subject: WQ-2026-0042-FLOOR · Clarification 1\n\nHi all,\n\nThanks for pricing this job. One of the subcontractors asked whether an equal carpet tile can be offered.\n\nThe builder has confirmed:\n• Nominated product only (Interface, per finishes schedule FS-01). Equal or alternative products will not be accepted for this project.\n\nPlease allow for this in your quote. All other tender documents are unchanged.\n\nKind regards,\nWeQuote, on behalf of the builder' },
            { who: 'wq', text: '4 quotes in. We’re lining them up against the same scope now.', meta: 'Fri 11 Dec' }] }] },
      { id: 'WQ-2026-0047', name: 'Office fit-out, Level 3 · services', site: 'Richmond VIC', trades: [
        { code: 'ELEC', name: 'Electrical & lighting', phase: 3, invited: 5, quotes: 1, closes: 'Tue 22 Dec, 12 pm', scopeOk: true, ch: [5, 5, 3, 1],
          scope: sc('E-001 to E-104, lighting schedule LS-01', 'Supply and install, incl. emergency lighting', 'Data cabling (separate trade), base building switchboard', 'Rev B, 7 Dec'),
          msgs: [{ who: 'wq', text: 'RFQ emailed to 5 registered electrical contractors, each with a link to our online quote form.', meta: 'Wed 9 Dec · email + online form' }, { who: 'wq', text: '1 quote in. Reminders sent to the other 4.', meta: 'Fri 11 Dec · email' }] },
        { code: 'MECH', name: 'Mechanical & air conditioning', phase: 2, invited: 4, quotes: 0, closes: 'Tue 22 Dec, 12 pm', scopeOk: true, ch: [4, 4, 0, 0],
          scope: sc('M-001 to M-103, mechanical spec M-SP-01', 'Supply and install, incl. commissioning', 'Base building plant, BMS head end', 'Rev B, 7 Dec'),
          msgs: [{ who: 'wq', text: 'RFQ emailed to 4 mechanical contractors with the online quote form.', meta: 'Fri 11 Dec · email + online form' }] }] },
      { id: 'WQ-2026-0031', name: 'Medical centre', site: 'Box Hill VIC', folder: 'F1', chat: [
          { who: 'wq', text: 'Your tiling report is ready on the trade page, with all three original quotes attached. Happy to talk it through.', meta: 'Fri 4 Dec, 5:10 pm' }], trades: [
        { code: 'TILE', name: 'Wall & floor tiling', phase: 5, invited: 5, quotes: 3, closes: 'Fri 4 Dec, 2 pm', scopeOk: true, ch: [5, 5, 5, 2],
          scope: sc('A-210, A-211, wet area details', 'Supply and install, waterproofing by others', 'Stone benchtops', 'Rev A, 20 Nov'),
          cmp: { cols: ['Tiler A', 'Tiler B', 'Tiler C'], rec: 0, why: 'Lowest price once the gaps are priced, everything in the scope is included, and they can start in 2 weeks.',
            rows: [['Quoted price', ['$38,400', '$41,250', '$36,900'], 'b'], ['Floor tiles, supply & lay', ['✓ Included', '✓ Included', '✓ Included']], ['Wall tiles to wet areas', ['✓ Included', '✓ Included', '✓ Included']],
              ['Floor prep & levelling', ['✓ Included', '✓ Included', '✗ Excluded (+$2,600)']], ['Silicone, trims & angles', ['✓ Included', '✓ Included', '✗ Excluded (+$1,200)']],
              ['Waterproofing', ['By others (per scope)', 'By others (per scope)', 'By others (per scope)']], ['Start & time on site', ['2 wks notice · 3 wks', '3 wks notice · 3 wks', '1 wk notice · 4 wks']],
              ['Quote valid for', ['30 days', '60 days', '30 days']], ['Compared total', ['$38,400', '$41,250', '$40,700'], 't']] },
          msgs: [{ who: 'wq', text: '3 quotes compared. The report and original quotes are on this page and in your inbox.', meta: 'Fri 4 Dec · report sent', att: 'Comparison report + 3 quotes' }] }] }];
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
      msgs: [{ who: 'sys', text: 'Paid. Thanks!', meta: 'Today' }, { who: 'wq', text: 'We’re checking your deadline and drafting the scope. You’ll get it to approve by the next business day.', meta: 'Today' }] })) };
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
    else { const np = this.acNewProject(this.payJob()); const fid = s.payFolder != null ? s.payFolder : this.acFolderFor(s.ptype || ''); let fs2 = s.acFolders || [];
      if (fid === '__new') { const id = 'F' + Date.now(); fs2 = fs2.concat([{ id: id, name: np.name }]); np.folder = id; } else if (fid) np.folder = fid;
      projects = [np].concat(projects); toast = np.folder ? 'New project added to ' + ((fs2.find((f) => f.id === np.folder) || {}).name || 'your folder') : 'New project added'; this.setState({ acFolders: fs2, payFolder: null }); }
    this.toScreen('acct', { acView: 'dash', acTab: 'projects', acProj: null, acTrade: null, acProjects: projects, acCredits: credits, acReceipts: [rc].concat(s.acReceipts || []), acPending: null, payCustom: null, payStep: 'find', payFromQuiz: false, menuOpen: false });
    this.acFlash(toast);
  }
  acTok(p) { const STOP = ['level', 'vic', 'the', 'and', 'job', 'new', 'services', 'stage', 'works', 'sample', 'booked', 'just', 'your', 'tender', 'know', 'don']; return ((p.name || '') + ' ' + (p.site && p.site !== 'Just booked' ? p.site : '')).toLowerCase().replace(/fit-out|fit out/g, 'fitout').split(/[^a-z0-9]+/).filter((w) => w.length > 2 && STOP.indexOf(w) < 0 && !/^\d/.test(w)); }
  acSimilar(a, b) { const ta = this.acTok(a), tb = this.acTok(b); let n = 0; ta.forEach((w) => { if (tb.indexOf(w) >= 0) n++; }); if (a.site && a.site === b.site && a.site !== 'Just booked') n += 2; return n; }
  acFolderFor(name) { const s = this.state, ps = s.acProjects || [], fs = s.acFolders || []; const probe = { name: name, site: '' }; let best = null, sc = 0; ps.forEach((p) => { if (!p.folder) return; const n = this.acSimilar(probe, p); if (n > sc) { sc = n; best = p.folder; } }); return sc >= 1 && fs.some((f) => f.id === best) ? best : ''; }
  folderPickVals() {
    const s = this.state, fs = s.acFolders || [], logged = !!s.acUser, jobName = (s.ptype || 'Your tender'), sug = logged ? this.acFolderFor(jobName) : '';
    const val = s.payFolder != null ? s.payFolder : sug, sf = fs.find((f) => f.id === sug);
    return { qfShow: logged && !s.notSure, qfVal: val, qfSet: (e) => this.setState({ payFolder: e.target.value }),
      qfHint: sf ? 'Looks like it belongs with your “' + sf.name + '” jobs, so we’ve picked that folder. Change it if not.' : 'You’re signed in, so this job lands on your dashboard after payment. Put it in a folder to keep each project’s packages together.',
      qfOpts: [{ v: '', l: 'Don’t file it yet' }].concat(fs.map((f) => ({ v: f.id, l: (f.id === sug ? 'Suggested: ' : '') + f.name }))).concat([{ v: '__new', l: '+ New folder for this job' }]) };
  }
  acFlash(t) { this.setState({ acToast: t }); clearTimeout(this.acT2); this.acT2 = setTimeout(() => this.setState({ acToast: '' }), 2600); }
  acctVals() {
    const s = this.state, view = s.acView || 'signin', user = s.acUser, tab = s.acTab || 'projects', projects = s.acProjects || [];
    const PH = ['Received', 'Your approval', 'Out to subbies', 'Chasing & questions', 'Comparing quotes', 'Done'];
    const err = (t) => this.setState({ acErr: t });
    const okEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((v || '').trim());
    const money = (n) => '$' + n.toLocaleString('en-AU');
    const pillOf = (t) => { const q = t.msgs.some((m) => m.q && m.open); if (!t.scopeOk) return ['Needs your OK', 'transparent', '#C81A20']; if (q) return ['Question for you', 'transparent', '#C81A20']; if (t.phase === 5) return ['Done', 'transparent', '#1F7A4D']; if (t.urgent) return ['Urgent, flagged', 'transparent', '#C81A20']; return [PH[t.phase], 'transparent', '#5E5E5A']; };
    const subOf = (t) => (t.urgent && t.phase < 5 ? '⚑ Urgent follow-up requested · ' : '') + (t.phase <= 1 ? (t.scopeOk ? 'Drafting the scope' : 'Scope ready for you to check') : t.phase === 5 ? t.quotes + ' quotes compared · report sent' : t.quotes + ' of ' + t.invited + ' quotes in · due ' + t.closes);
    const openTrade = (pi, ti) => () => this.setState({ acTab: 'projects', acProj: pi, acTrade: ti, acErr: '', acAns: '', acAtts: [], acTip: '', acRec: false, acUrgOpen: false, acFbRate: 0, acFbTagsOn: [], acFbTxt: '', acFbOk: false, acScopeEdit: false, acScopeTxt: '', acMailOpen: null, acDocLinkOpen: false, acDocLink: '', acChatLinkOpen: false }, () => { try { window.scrollTo(0, 0); } catch (e) {} });
    const upd = (pi, ti, fn) => { const ps = projects.map((p, i) => i !== pi ? p : Object.assign({}, p, { trades: p.trades.map((t, j) => j !== ti ? t : fn(Object.assign({}, t, { msgs: t.msgs.slice() }))) })); this.setState({ acProjects: ps }); return ps; };
    const login = (u, extra) => this.toScreen('acct', Object.assign({ acUser: u, acView: 'dash', acTab: 'projects', acProj: null, acTrade: null, acErr: '', acCode: '' }, extra || {}));
    const demoUser = (via, email) => ({ name: 'Sam Nguyen', first: 'Sam', company: 'Demo Builders Pty Ltd', abn: '12 345 678 901', phone: '0400 000 000', role: 'Estimator', email: email || 'sam@demobuilders.com.au', via: via });
    const loginDemo = (via, email) => login(demoUser(via, email), { acProjects: this.acSample(), acFolders: [{ id: 'F1', name: 'Box Hill medical centre' }], acFolder: 'all', acSugHide: [], acCredits: 0, acNotify: s.acNotify || null, acReceipts: this.acShift([{ what: 'Office fit-out, Level 3 · services · 2 trades', no: 'RC-104311', date: 'Tue 8 Dec 2026', amt: '$790.00' }, { what: 'Office fit-out, Level 3 · 3 trades', no: 'RC-104233', date: 'Fri 4 Dec 2026', amt: '$750.00' }, { what: 'Medical centre · Tiling', no: 'RC-103910', date: 'Mon 23 Nov 2026', amt: '$295.00' }]) });
    const toDetails = (via) => this.setState({ acView: 'details', acVia: via, acErr: '', acName: s.acName || s.pcName || s.name || '', acEmail: s.acEmail || s.payEmail || s.email || '' });
    const NOTIFY = [['app', '🔔', 'In the app', 'See it on your dashboard. Add it to your phone’s home screen for alerts.'], ['email', '✉️', 'By email', 'One clear email each time something needs you.'], ['both', '⚡', 'Both', 'Recommended. Never miss a subbie question.']];
    const nPick = (k) => () => { this.setState({ acNotify: k }); if (view === 'dash') this.acFlash('Alerts set: ' + NOTIFY.find((n) => n[0] === k)[2].toLowerCase()); };
    const notifyNow = { app: 'You get alerts in the app.', email: 'You get alerts by email.', both: 'You get alerts in the app and by email.' }[s.acNotify] || 'You haven’t picked how to get alerts yet.';

    // rows + waiting
    const rows = [], waiting = []; let inProg = 0, done = 0;
    const folders = s.acFolders || [], fsel = s.acFolder || 'all';
    const moveTo = (pi, v) => { if (v === '__new') return this.setState({ acFoldNaming: true, acFoldFor: pi, acFoldName: projects[pi].name.replace(/ · .*$/, '') + (projects[pi].site && projects[pi].site !== 'Just booked' ? ', ' + projects[pi].site.replace(/ VIC$/, '') : '') });
      const ps = projects.map((p, i) => (i === pi ? Object.assign({}, p, { folder: v || null }) : p)); const f = folders.find((x) => x.id === v); this.setState({ acProjects: ps }); this.acFlash(f ? 'Moved to ' + f.name : 'Taken out of the folder'); };
    const openChat = (pi) => () => { const ps = projects.map((p, i) => (i !== pi ? p : Object.assign({}, p, { chat: (p.chat || []).map((m) => (m.unread ? Object.assign({}, m, { unread: false }) : m)) }))); this.setState({ acProjects: ps, acTab: 'projects', acProj: pi, acTrade: 0, acErr: '', acChatTxt: '', acChatAtts: [], acChatLinkOpen: false, acDocLinkOpen: false }, () => { try { const el = document.getElementById('acChat'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + (window.scrollY || 0) - 120)); } catch (e) {} }); };
    let shown = 0;
    projects.forEach((p, pi) => {
      const showP = fsel === 'all' || (fsel === 'none' ? !p.folder : p.folder === fsel); if (showP) shown++;
      const pf = folders.find((f) => f.id === p.folder);
      if (showP) rows.push({ isHead: true, isTrade: false, chat: openChat(pi), chatLabel: 'Project chat with WeQuote about ' + p.id, chatN: (p.chat || []).filter((m) => m.who === 'wq' && m.unread).length, chatNew: (p.chat || []).some((m) => m.who === 'wq' && m.unread), id: p.id, name: p.name, site: p.site, hasF: !!pf && fsel === 'all', fName: pf ? pf.name : '', fv: pf ? pf.id : '', moveLabel: 'Move ' + p.id + ' to a folder', move: (e) => moveTo(pi, e.target.value),
        opts: [{ v: '', l: 'No folder' }].concat(folders.map((f) => ({ v: f.id, l: f.name }))).concat([{ v: '__new', l: '+ New folder…' }]) });
      p.trades.forEach((t, ti) => {
        const pl = pillOf(t), bar = (i) => i < t.phase || t.phase === 5 ? '#121212' : i === t.phase ? '#A9A9A4' : '#E2E2DE';
        if (showP) rows.push({ isHead: false, isTrade: true, code: t.code, name: t.name, sub: subOf(t), b0: bar(0), b1: bar(1), b2: bar(2), b3: bar(3), b4: bar(4), b5: bar(5), pill: pl[0], pbg: pl[1], pfg: pl[2], open: openTrade(pi, ti) });
        if (t.phase === 5) done++; else inProg++;
        if (!t.scopeOk) waiting.push({ kind: 'Scope to approve', title: t.name + ' · ' + p.name, sub: 'Check the scope so RFQs can go out.', open: openTrade(pi, ti) });
        const q = t.msgs.find((m) => m.q && m.open);
        if (q) waiting.push({ kind: 'Subbie question', title: t.name + ' · ' + p.name, sub: q.text, open: openTrade(pi, ti) });
      });
    });

    // folders + grouping suggestion (V7.1)
    const hide = s.acSugHide || []; let sug = null;
    for (let i = 0; i < projects.length && !sug; i++) for (let j = i + 1; j < projects.length && !sug; j++) {
      const a = projects[i], b = projects[j]; if (a.folder && a.folder === b.folder) continue;
      const key = [a.id, b.id].sort().join('|'); if (hide.indexOf(key) >= 0 || this.acSimilar(a, b) < 2) continue;
      const fa = folders.find((f) => f.id === a.folder), fb = folders.find((f) => f.id === b.folder), sameSite = a.site === b.site && a.site !== 'Just booked';
      if (fa || fb) { const F = fa || fb, mv = fa ? j : i, other = projects[mv];
        sug = { key: key, title: 'Move ' + other.id + ' into “' + F.name + '”?', why: other.name + ' looks like part of the same project' + (sameSite ? ' (same site, ' + a.site + ')' : '') + '.', yesLabel: 'Move it', yes: () => { moveTo(mv, F.id); } };
      } else { const nm = a.name.replace(/ · .*$/, '') + (sameSite ? ', ' + a.site.replace(/ VIC$/, '') : '');
        sug = { key: key, title: 'Put ' + a.id + ' and ' + b.id + ' in one folder?', why: 'You booked them as separate packages, but they look like the same project' + (sameSite ? ' at ' + a.site : '') + '. A folder keeps every trade for that job in one place.', yesLabel: 'Create “' + nm + '” folder',
          yes: () => { const id = 'F' + Date.now(); const ps = projects.map((p, k) => (k === i || k === j ? Object.assign({}, p, { folder: id }) : p)); this.setState({ acProjects: ps, acFolders: folders.concat([{ id: id, name: nm }]) }); this.acFlash('Folder created: ' + nm); } };
      }
    }
    const fChip = (id, name, n, isF) => { const o = fsel === id; return { name: name, n: n, isF: isF, on: o, bg: o ? '#121212' : '#FFFFFF', fg: o ? '#FFFFFF' : '#121212', bd: o ? '#121212' : '#D2D2CD', pick: () => this.setState({ acFolder: id, acFoldNaming: false }) }; };
    const nNone = projects.filter((p) => !p.folder).length, curF = folders.find((f) => f.id === fsel);
    const foldVals = {
      acHasSug: !!sug, acSugTitle: sug ? sug.title : '', acSugWhy: sug ? sug.why : '', acSugYesLabel: sug ? sug.yesLabel : '', acSugYes: sug ? sug.yes : () => {}, acSugNo: () => this.setState({ acSugHide: hide.concat(sug ? [sug.key] : []) }),
      acFoldChips: [fChip('all', 'All projects', projects.length, false)].concat(folders.map((f) => fChip(f.id, f.name, projects.filter((p) => p.folder === f.id).length, true))).concat(nNone && folders.length ? [fChip('none', 'Not in a folder', nNone, false)] : []),
      acFoldNewOpen: () => this.setState({ acFoldNaming: true, acFoldFor: null, acFoldName: '' }), acFoldNaming: !!s.acFoldNaming, acFoldName: s.acFoldName || '', setAcFoldName: (e) => this.setState({ acFoldName: e.target.value }),
      acFoldFormLabel: s.acFoldFor != null && projects[s.acFoldFor] ? 'New folder for ' + projects[s.acFoldFor].id : 'Name your folder (one per project works best)',
      acFoldCancel: () => this.setState({ acFoldNaming: false, acFoldFor: null }),
      acFoldCreate: () => { const nm = (s.acFoldName || '').trim(); if (!nm) return this.acFlash('Give the folder a name'); const id = 'F' + Date.now(); const ps = s.acFoldFor != null ? projects.map((p, k) => (k === s.acFoldFor ? Object.assign({}, p, { folder: id }) : p)) : projects;
        this.setState({ acFolders: folders.concat([{ id: id, name: nm }]), acProjects: ps, acFoldNaming: false, acFoldFor: null, acFolder: s.acFoldFor != null ? fsel : id }); this.acFlash(s.acFoldFor != null ? 'Moved to ' + nm : 'Folder created: ' + nm); },
      acFoldIsOne: !!curF, acFoldInfo: curF ? curF.name + ' · ' + shown + (shown === 1 ? ' project' : ' projects') : '', acFoldEmpty: !!curF && shown === 0,
      acFoldRemove: () => { if (!curF) return; this.setState({ acFolders: folders.filter((f) => f.id !== curF.id), acProjects: projects.map((p) => (p.folder === curF.id ? Object.assign({}, p, { folder: null }) : p)), acFolder: 'all' }); this.acFlash('Folder removed. Its projects are still under All projects.'); }
    };

    // trade detail
    const pi = s.acProj, ti = s.acTrade, P = pi != null ? projects[pi] : null, T = P ? P.trades[ti] : null;
    let acT = { ref: '', name: '', proj: '', pill: '', pbg: '', pfg: '', invited: 0, quotes: 0, closes: '' }, stops = [], gates = [], msgs = [], channels = [], scope = [], qMsg = null;
    if (T) {
      const pl = pillOf(T);
      acT = { ref: P.id + '-' + T.code, name: T.name, proj: P.name + ' · ' + P.site, pill: pl[0], pbg: pl[1], pfg: pl[2], invited: T.invited, quotes: T.quotes, closes: T.closes };
      const subs = ['Docs in', T.scopeOk ? 'Scope approved' : 'Check the scope', T.invited ? T.invited + ' invited' : 'After your OK', 'Reminders + calls', T.quotes + ' quotes', 'Report sent'];
      stops = PH.map((l, i) => { const past = i < T.phase || T.phase === 5, now = i === T.phase && T.phase !== 5; return { label: l, sub: subs[i], cls: 's' + i, ln: past ? '#121212' : '#DCDCD8', bg: past ? '#121212' : '#FFFFFF', bd: past ? '0' : (now ? '6px solid #E8262C' : '1px solid #B0B0AB'), now: now ? 'now' : '', fg: past || now ? '#121212' : '#767672' }; });
      const g = [['Scope confirmed', T.scopeOk], ['3+ quotes in', T.quotes >= 3], ['Report sent', T.phase === 5]];
      gates = g.map((x) => ({ label: x[0], icon: x[1] ? '✓' : '○', bg: 'transparent', fg: x[1] ? '#1F7A4D' : '#6A6A66' }));
      channels = [['✉️', 'RFQ emailed', T.ch[0]], ['🌐', 'Online quote form links', T.ch[1]], ['🔁', 'Reminders sent', T.ch[2]], ['📞', 'Follow-up calls', T.ch[3]]].map((c) => ({ icon: c[0], label: c[1], n: c[2] }));
      scope = T.scope.map((x) => ({ k: x[0], v: x[1] }));
      qMsg = T.msgs.find((m) => m.q && m.open) || null;
      const ST = { sub: ['flex-start', '#FFFFFF', '#121212', '1.5px solid #DCDCD8', '#E8262C'], you: ['flex-end', '#121212', '#FFFFFF', '0', '#B9B9B4'], wq: ['flex-start', '#F1F1EE', '#121212', '0', '#5E5E5A'], sys: ['center', '#FFFFFF', '#5E5E5A', '0', '#5E5E5A'] };
      msgs = T.msgs.map((m, mi) => { const st = ST[m.who] || ST.wq, key = pi + '-' + ti + '-' + mi, open = s.acMailOpen === key;
        return { align: st[0], bg: st[1], fg: st[2], bd: st[3], lc: st[4], label: m.label || { you: 'You', wq: 'WeQuote', sys: 'Update', sub: 'Subbie' }[m.who], text: m.text, meta: m.meta + (m.q && m.open ? ' · waiting on your answer' : ''), hasAtt: !!m.att, att: m.att || '',
          hasMail: !!m.mail, mailOpen: open, mail: m.mail || '', mailBtn: open ? 'Hide the email' : 'See the email subbies get', toggle: () => this.setState({ acMailOpen: open ? null : key }) }; });
    }

    // V7.1 part 4: client documents per trade + project chat with WeQuote
    const okLink = (u) => /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test((u || '').trim());
    const linkName = (u) => { try { const x = new URL(u.trim()); return x.hostname.replace(/^www\./, '') + (x.pathname.length > 1 ? x.pathname.slice(0, 24) + (x.pathname.length > 24 ? '…' : '') : ''); } catch (e) { return u; } };
    const updP = (pi2, fn) => { const ps = (this.state.acProjects || projects).map((p, i) => (i !== pi2 ? p : fn(Object.assign({}, p, { chat: (p.chat || []).slice() })))); this.setState({ acProjects: ps }); return ps; };
    const addDocs = (items) => {
      if (!T || !items.length) return; this.wqEmit('docs', P, T, 'Added ' + (items.length === 1 ? 'a document' : items.length + ' documents') + (T.scopeOk ? ' after scope approval (check for addendum)' : ' before RFQs go out'), items);
      const sent = T.scopeOk;
      upd(pi, ti, (t) => { t.docs = (t.docs || []).concat(items.map((x) => Object.assign({ meta: 'Just now' }, x)));
        if (sent) { t.msgs.push({ who: 'you', text: 'Added ' + (items.length === 1 ? 'a document' : items.length + ' documents') + ' for this trade.', att: items.map((x) => x.name).join(', '), meta: 'Just now' });
          t.msgs.push({ who: 'wq', text: 'Thanks. We’ll check ' + (items.length === 1 ? 'it' : 'them') + ' and, if it changes what subbies are pricing, send it to all ' + t.invited + ' as an addendum.', meta: 'Just now' }); }
        return t; });
      this.setState({ acDocLink: '', acDocLinkOpen: false, acErr: '' });
      this.acFlash(sent ? 'Sent to WeQuote. We’ll issue an addendum if needed.' : (items.length === 1 ? 'Added. ' : items.length + ' added. ') + 'We’ll check before RFQs go out.');
    };
    const docs = T ? (T.docs || []).map((d, di) => ({ name: d.name, tag: d.link ? 'LINK' : ((d.name.split('.').pop() || 'FILE').slice(0, 4).toUpperCase()), isLink: !!d.link, isFile: !d.link, href: d.link || '', meta: d.meta || '', canRemove: !T.scopeOk, removeLabel: 'Remove ' + d.name,
      remove: () => { upd(pi, ti, (t) => { t.docs = (t.docs || []).filter((x, k) => k !== di); return t; }); this.acFlash('Removed'); } })) : [];
    const chatList = P ? (P.chat || []) : [];
    const CS = { you: ['flex-end', '#121212', '#FFFFFF', '#B9B9B4', 'You'], wq: ['flex-start', '#F1F1EE', '#121212', '#5E5E5A', 'Tam, WeQuote'] };
    const chat = chatList.map((m) => { const st = CS[m.who] || CS.wq, fs = m.files || [];
      return { align: st[0], bg: st[1], fg: st[2], lc: st[3], label: m.label || st[4], text: m.text || '', hasText: !!m.text, hasAtt: fs.length > 0, att: fs.map((f) => f.name).join('  ·  '), meta: m.meta || '' }; });
    const chatAtts = (s.acChatAtts || []).map((a, k) => ({ label: a.name, remove: () => this.setState({ acChatAtts: (this.state.acChatAtts || []).filter((x, j) => j !== k) }) }));
    const notifyWord = { app: 'in the app', email: 'by email', both: 'in the app and by email' }[s.acNotify] || 'by email';
    const chatSend = () => {
      if (!P) return;
      const txt = (s.acChatTxt || '').trim(), atts = s.acChatAtts || [];
      if (!txt && !atts.length) return this.acFlash('Type a message or attach a file first');
      const projIx = pi, nFiles = atts.length;
      updP(projIx, (p) => { p.chat.push({ who: 'you', text: txt, files: atts, meta: 'Just now · sent to the WeQuote team' }); return p; });
      this.setState({ acChatTxt: '', acChatAtts: [], acChatLink: '', acChatLinkOpen: false, acChatTyping: false }); this.wqEmit('chat', P, null, txt, atts); this.acFlash('Sent to the WeQuote team. Replies land here.');
    };
    const sendAnswer = () => {
      const ans = (s.acAns || '').trim(), atts = s.acAtts || [];
      const n = T.invited, ref = P.id + '-' + T.code, mail = this.acMail(ref, T.name, qMsg.text, ans || 'Please see the attached file.', n);
      const voice = atts.some((a) => a.voice), files = atts.filter((a) => !a.voice).map((a) => a.name); this.wqEmit('answer', P, T, (qMsg && qMsg.text ? 'Q: ' + qMsg.text + '\nA: ' : '') + (ans || (voice ? 'Voice note (kept with WeQuote)' : 'File attached')), atts.filter((a) => !a.voice));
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
    const addable = TRADES.filter((t) => have.indexOf(t.code) < 0 && t.code !== 'CONREC' && !t.req);
    const pick = addable.find((t) => t.code === bt) || null;
    const n295 = BP ? BP.trades.filter((t) => { const x = TRADES.find((y) => y.code === t.code); return !x || !x.req; }).length : 0;
    const addPrice = pick ? TDISC(pick, n295 + 1 >= 3) : null;
    const buyGroups = TCATS.map((c) => ({ name: c.name, items: addable.filter((t) => t.cat === c.id).map((t) => ({ code: t.code, label: t.name + ' · $' + TDISC(t, n295 + 1 >= 3) })) })).filter((g) => g.items.length);
    const packs = [[5, 1250], [10, 2500]], pk = s.acPack || 5;


    // V9 client dashboard: progress as four named steps, plain-word status, and a feed of what WeQuote has done
    const cdNb = (t) => t.replace(/([A-Z]{1,2})-(\d)/g, '$1\u2011$2'); // drawing numbers stay on one line
    const cdDue = (txt) => { const m = /(\d{1,2}) ([A-Z][a-z]{2})/.exec(txt || ''); if (!m) return null; const now = new Date(), d = new Date(m[1] + ' ' + m[2] + ' ' + now.getFullYear()); now.setHours(0, 0, 0, 0); if (d - now < -200 * 864e5) d.setFullYear(d.getFullYear() + 1); if (d - now > 200 * 864e5) d.setFullYear(d.getFullYear() - 1); return Math.round((d - now) / 864e5); };
    // four named steps for every trade, with one building that goes up on the step we're at
    const cdArt = [['M3 39V28M41 39V28M3 31H41'], ['M4 39V21H28V39M4 30H28M12 21V39M20 21V39M35 39V8M39 39V8M35 39l4-6l-4-6l4-6l-4-6l4-7M6 8H46V12H42V8M37 1L6 8M37 1L46 8M35 8L37 1L39 8M14 8V14M11 14H17V17H11z'], ['M7 39V10L35 3V39z'], ['M7 39V10L35 3V39z']];
    const cdWin = [15, 22, 29].map((y) => [12, 19, 26].map((x) => 'M' + x + ' ' + y + 'h4v4h-4z').join('')).join('');
    const cdSteps = (t) => {
      const at = !t.invited ? 0 : t.phase < 4 ? 1 : t.phase === 4 ? 2 : 3, q = t.quotes + ' of ' + t.invited + ' quotes in';
      return [
        [at ? 'Scope approved' : t.scopeOk ? 'Scope approved' : 'Approve the scope', at ? 'By you' : t.scopeOk ? 'Going out next' : 'Waiting on you'],
        [at ? q : 'Quotes', at === 1 ? 'We’re chasing the rest' : at ? 'Closed ' + (t.closes || '').split(',')[0] : 'We ask, chase and call'],
        [['Compare', 'Compare', 'Comparing now', 'Compared'][at], 'Same scope, side by side'],
        [at === 3 ? 'Report ready' : 'Report', at === 3 ? 'Open it below' : 'You pick the subbie']
      ].map((x, i) => ({ t: x[0], s: x[1], c: (i < at || at === 3 ? 'ok' : i === at ? 'now' : 'to') + (i === at ? ' at a' + i : '') + (i === at && !t.scopeOk ? ' you' : ''), f: i < at ? 1 : i === at && i === 1 ? Math.max(.06, t.quotes / t.invited) : 0, o: i === at ? cdArt[i][0] : '', l: i === at && i > 1 ? cdWin : '' }));
    };
    const cdWhen = (t) => { const n = cdDue(t.closes); return n == null ? 'Deadline being confirmed' : n < 0 ? 'Closed ' + t.closes.split(',')[0] : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : 'Due ' + t.closes.split(',')[0] + ', in ' + n + ' days'; };
    const cdStage = (t) => { const pl = pillOf(t); if (!t.scopeOk) return ['Check the scope', '#C81A20']; if (pl[2] === '#C81A20') return pl.filter((x, i) => i !== 1); return [['Checking your deadline', 'Drafting the scope', 'Sent to subbies', 'Chasing the rest', 'Comparing quotes', 'Report ready'][t.phase], t.phase === 5 ? '#1F7A4D' : '#5E5E5A']; };
    const cdNum = (t) => { if (t.phase === 5) return ['Open the report', t.quotes + ' quotes compared']; if (!t.scopeOk) return ['Not sent yet', 'Waiting on your OK']; const w = cdWhen(t).split(', '); return [w[0], w[1] || '']; };
    const cdAll = []; projects.forEach((p, a) => p.trades.forEach((t, b) => cdAll.push({ p: p, t: t, open: openTrade(a, b) })));
    const cdAgo = (m) => { const n = cdDue(m); return n == null ? 0 : n; };
    const cdFeed = cdAll.reduce((l, x) => l.concat(x.t.msgs.filter((m) => m.who === 'wq').map((m) => ({ text: m.text, when: m.meta.split(/,| · /)[0], trade: x.t.name, open: x.open, n: /today/i.test(m.meta) ? 0 : cdAgo(m.meta) }))), []).sort((a, b) => b.n - a.n).slice(0, 5);
    const cdTot = (i) => cdAll.reduce((n, x) => n + x.t.ch[i], 0), cdPl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    const cdW = ['Nothing', 'One thing', 'Two things', 'Three things', 'Four things'][waiting.length] || waiting.length + ' things', cdN = cdNumT();
    function cdNumT() { return !T ? ['', ''] : T.phase === 5 ? [T.quotes + ' quotes', 'on the same scope'] : cdNum(T); }
    const cdTabGo = (k) => () => this.setState({ acTab: k, acProj: null, acTrade: null, acErr: '' }, () => { try { window.scrollTo(0, 0); } catch (e) {} });
    const cd = {
      cdCls: T && tab === 'projects' ? 'isT' : tab === 'projects' ? 'isH' : 'isP', cdHome: tab === 'projects' && !T, cdTrade: tab === 'projects' && !!T,
      cdNav: [['projects', 'Projects', waiting.length], ['buy', 'Order', 0], ['account', 'Account', 0]].map((x) => ({ label: x[1], n: x[2], has: x[2] > 0, cur: tab === x[0] ? 'page' : 'false', go: cdTabGo(x[0]) })),
      cdLine: waiting.length ? cdW + (waiting.length === 1 ? ' needs you.' : ' need you.') : inProg ? 'Nothing needs you today.' : 'Ready for the next one.',
      cdNeeds: waiting.map((w) => { const q = w.kind === 'Subbie question'; return { kind: q ? 'A subbie asked' : 'Before we send it out', say: q ? cdNb(w.sub) : 'Is this scope right?', title: w.title.replace(' · ', ', '), act: q ? 'Answer' : 'Check the scope', open: w.open }; }),
      cdSug: sug ? sug.key.split('|').map((id) => { const p = projects.find((x) => x.id === id); return p.name.replace(' · ', ', '); }).join(' and ') + ' look like the same job.' : '',
      cdProjects: rows.filter((r) => r.isHead).map((r) => { const pi2 = projects.findIndex((p) => p.id === r.id); return { name: r.name.replace(' · ', ', '), site: r.site + ', ' + r.id, chat: r.chat, isNew: r.chatNew, nNew: r.chatN, fv: r.fv, move: r.move, moveLabel: r.moveLabel, opts: r.opts,
        trades: projects[pi2].trades.map((t, ti2) => { const st = cdStage(t), n = cdNum(t); return { name: t.name, stage: st[0], fg: st[1], steps: cdSteps(t), big: n[0], small: n[1], open: openTrade(pi2, ti2) }; }) }; }),
      cdWork: cdTot(0) ? cdPl(cdTot(0), 'RFQ') + ', ' + cdPl(cdTot(2), 'reminder') + ' and ' + cdPl(cdTot(3), 'call') + ' so far. You made none of them.' : 'We’ll list every email, reminder and call here.',
      cdMsgs: T ? msgs.filter((m, i) => !(T.msgs[i].q && T.msgs[i].open)).reverse() : [], cdFeed: cdFeed, cdSteps: T ? cdSteps(T) : [], cdT: { big: cdN[0], small: cdN[1] },
      cdQ: qMsg ? cdNb(qMsg.text) : '', cdQBy: qMsg ? (qMsg.label || 'A subbie').replace(', asked', ' asked') + ', ' + qMsg.meta + '. They don’t see your name or details.' : '',
      cdReach: T ? (T.ch[0] ? cdPl(T.ch[0], 'subbie') + ' emailed, ' + cdPl(T.ch[2], 'reminder') + ' and ' + cdPl(T.ch[3], 'follow-up call') + '. Names and prices come in your report.' : 'Nothing has gone to subbies yet.') : ''
    };
    const isNew = !!s.acNew;
    return Object.assign(foldVals, cd, {
      isAcct: s.screen === 'acct',
      goTeam: () => { try { window.location.href = 'portal/index.html'; } catch (e) {} }, goAcct: () => this.toScreen('acct', { menuOpen: false, acView: user ? 'dash' : 'signin', acNew: user ? s.acNew : false, acErr: '', acProj: null, acTrade: null }),
      cAcct: s.screen === 'acct' ? '#E8262C' : '#121212', acNavLabel: user ? 'Sign out' : 'Sign in', acNavShort: user ? 'Sign out' : 'Sign in', acSignedIn: !!user, acLogBg: !user && s.screen === 'acct' ? '#121212' : '#FFFFFF', acLogFg: !user && s.screen === 'acct' ? '#FFFFFF' : '#121212', acNavBtn: () => (user ? this.acctVals().acSignOut() : this.toScreen('acct', { menuOpen: false, acView: 'signin', acNew: false, acErr: '', acProj: null, acTrade: null })),
      acIsAuth: view !== 'dash', acIsSignin: view === 'signin', acIsCode: view === 'code', acIsDetails: view === 'details', acIsDash: view === 'dash' && !!user,
      acAuthKick: isNew ? 'PAID · ONE MORE STEP' : 'CLIENT LOGIN',
      acAuthTitle: isNew ? 'Track this job live.' : 'Your quotes, live.',
      acAuthSub: isNew ? 'Create your login in under a minute. Your job is already waiting on your dashboard.' : 'Every trade, every subbie question and every quote on one page. No more “where are we at?” emails.',
      acMethodTitle: isNew ? 'Create your login' : 'Sign in to WeQuote', acMethodSub: isNew ? 'Use your work Google or Microsoft account, or your email.' : 'Use the account you signed up with.',
      acNotNew: !isNew,
      acEmail: s.acEmail || '', setAcEmail: (e) => this.setState({ acEmail: e.target.value, acErr: '' }), acEmailShow: (s.acEmail || '').trim(),
      acGoogle: () => (isNew ? toDetails('Google') : loginDemo('Google')), acMicrosoft: () => (isNew ? toDetails('Microsoft') : loginDemo('Microsoft')),
      acSendCode: () => { if (!okEmail(s.acEmail)) return err('Please enter your work email.'); this.setState({ acView: 'code', acCode: '', acErr: '' }); },
      acCode: s.acCode || '', setAcCode: (e) => this.setState({ acCode: e.target.value.replace(/\D/g, '').slice(0, 6), acErr: '' }),
      acCodeBtn: isNew ? 'Continue' : 'Sign in',
      acCheckCode: () => { if ((s.acCode || '') !== '123456') return err('That code doesn’t match. In this demo it’s 123456.'); if (isNew) return toDetails('Email'); loginDemo('Email code', s.acEmail.trim()); },
      acBackSignin: () => this.setState({ acView: 'signin', acErr: '' }), acResend: () => this.acFlash('New code sent (demo)'),
      acTryDemo: () => loginDemo('Demo'),
      acViaNote: s.acVia === 'Email' ? 'Signed in with ' + (s.acEmail || '').trim() + '. Tell us who you are so we can set up your account.' : 'Connected with ' + (s.acVia || 'Google') + '. Check these details and add your company.',
      acName: s.acName || '', acPhone: s.acPhone || '', acCo: s.acCo || '', acAbn: s.acAbn || '',
      setAcName: (e) => this.setState({ acName: e.target.value, acErr: '' }), setAcPhone: (e) => this.setState({ acPhone: e.target.value, acErr: '' }),
      setAcCo: (e) => this.setState({ acCo: e.target.value, acErr: '' }), setAcAbn: (e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 11); this.setState({ acAbn: d.replace(/^(\d{2})(\d{0,3})(\d{0,3})(\d{0,3}).*/, (m, a, b, c, d2) => [a, b, c, d2].filter(Boolean).join(' ')), acErr: '' }); },
      acRoles: ['Estimator', 'Project manager', 'Director', 'Other'].map((r) => { const on = (s.acRole || '') === r; return { label: r, bg: on ? '#121212' : '#FFFFFF', fg: on ? '#FFFFFF' : '#121212', bd: on ? '#121212' : '#D2D2CD', pick: () => this.setState({ acRole: r, acErr: '' }) }; }),
      acNotifyOpts: NOTIFY.map((n) => { const on = s.acNotify === n[0]; return { icon: n[1], label: n[2], hint: n[3], bd: on ? '#E8262C' : '#D2D2CD', bg: on ? '#F5F5F2' : '#FFFFFF', pick: nPick(n[0]) }; }),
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
      acFirst: user ? user.first : '', acHi: 'Good ' + (new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'), acToday: new Date().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) + (user ? ', ' + user.company : ''),
      acSummary: inProg + (inProg === 1 ? ' trade' : ' trades') + ' on the go' + (waiting.length ? ', ' + waiting.length + (waiting.length === 1 ? ' thing needs' : ' things need') + ' you.' : '. Nothing needs you right now.'),
      acAskNotify: !!user && !s.acNotify,
      acTabs: [['projects', 'Projects'], ['buy', 'Buy more'], ['account', 'Account']].map((t) => ({ label: t[1] + (t[0] === 'projects' && waiting.length ? ' (' + waiting.length + ')' : ''), fg: tab === t[0] ? '#E8262C' : '#4C4C49', bd: tab === t[0] ? '#E8262C' : 'transparent', go: () => this.setState({ acTab: t[0], acProj: null, acTrade: null, acErr: '' }) })),
      acTabIsProjects: tab === 'projects', acTabIsBuy: tab === 'buy', acTabIsAccount: tab === 'account',
      acTabBuy: () => this.setState({ acTab: 'buy', acProj: null, acTrade: null, acErr: '' }), acTabAccount: () => this.setState({ acTab: 'account', acProj: null, acTrade: null }),
      acNoTrade: !T, acHasTrade: !!T,
      acStats: [[inProg, 'Trades in progress', '#121212'], [waiting.length, 'Waiting on you', '#E8262C'], [done, 'Done', '#1C7C3C'], [s.acCredits || 0, 'Trade credits', '#121212']].map((x, i) => ({ n: x[0], label: x[1], fg: i === 1 && x[0] ? '#E8262C' : '#121212', bg: i === 1 && x[0] ? '#F5F5F2' : '#FFFFFF', bd: i === 1 && x[0] ? '#F7C9C7' : '#DCDCD8' })),
      acRows: rows, acWaiting: waiting, acNoWaiting: !waiting.length, acWaitNote: waiting.length ? 'Answer these and we keep things moving.' : 'Nothing for you right now.',
      acNotifyNow: notifyNow,
      acCloseTrade: () => this.setState({ acProj: null, acTrade: null, acErr: '' }),
      acT: acT, acStops: stops, acGates: gates, acMsgs: msgs, acChannels: channels, acScope: scope,
      acDocs: docs, acDocsTitle: T && T.scopeOk ? 'Add documents for this trade' : 'Your documents' + (docs.length ? ' (' + docs.length + ')' : ''),
      acDocsHint: T && T.scopeOk ? 'New drawings, a revised spec, site photos? Add them here and we’ll send an addendum to every subbie if it changes the price.' : 'Drawings, specs, site photos, the landlord’s fit-out guide: add anything subbies should see. Files or a link to a shared folder. We check everything before it goes in the RFQ.',
      acDocAdd: (e) => { const f = Array.from((e.target && e.target.files) || []).slice(0, 10).map((x) => ({ name: x.name })); try { e.target.value = ''; } catch (er) {} addDocs(f); },
      acDocLinkOpen: !!s.acDocLinkOpen, acDocLinkToggle: () => this.setState({ acDocLinkOpen: !s.acDocLinkOpen, acDocLink: '' }),
      acDocLink: s.acDocLink || '', setAcDocLink: (e) => this.setState({ acDocLink: e.target.value }),
      acDocLinkAdd: () => { const u = (s.acDocLink || '').trim(); if (!okLink(u)) return this.acFlash('Paste a full link starting with https://'); addDocs([{ name: linkName(u), link: u }]); },
      acChat: chat, acChatNone: !chat.length, acChatTyping: !!s.acChatTyping,
      acChatStatus: 'Replies by the next business day',
      acChatSub: P ? 'Talk to the WeQuote team about ' + P.id + ' (every trade). Send files or links any time. Subbies never see this chat.' : '',
      acChatTxt: s.acChatTxt || '', setAcChatTxt: (e) => this.setState({ acChatTxt: e.target.value }),
      acChatAtts: chatAtts,
      acChatFiles: (e) => { const f = Array.from((e.target && e.target.files) || []).slice(0, 10).map((x) => ({ name: x.name })); try { e.target.value = ''; } catch (er) {} this.setState({ acChatAtts: (s.acChatAtts || []).concat(f).slice(0, 10) }); },
      acChatLinkOpen: !!s.acChatLinkOpen, acChatLinkToggle: () => this.setState({ acChatLinkOpen: !s.acChatLinkOpen, acChatLink: '' }),
      acChatLink: s.acChatLink || '', setAcChatLink: (e) => this.setState({ acChatLink: e.target.value }),
      acChatLinkAdd: () => { const u = (s.acChatLink || '').trim(); if (!okLink(u)) return this.acFlash('Paste a full link starting with https://'); this.setState({ acChatAtts: (s.acChatAtts || []).concat([{ name: linkName(u), link: u }]).slice(0, 10), acChatLink: '', acChatLinkOpen: false }); },
      acChatSend: chatSend,
      acChatFine: 'Tam or the WeQuote team replies here, Mon–Fri 8 am–6 pm. You get an alert ' + notifyWord + '. Files up to 25 MB each, or share a link for big drawing sets.',
      acScopeNeeds: !!T && !T.scopeOk, acScopeDone: !!T && T.scopeOk, acScopeEditing: !!s.acScopeEdit, acScopeTxt: s.acScopeTxt || '',
      setAcScopeTxt: (e) => this.setState({ acScopeTxt: e.target.value, acErr: '' }), acScopeBtn: s.acScopeEdit ? 'Send this change' : 'Something’s wrong',
      acApproveScope: () => { this.wqEmit('scope_ok', P, T, 'Scope approved'); upd(pi, ti, (t) => { t.scopeOk = true; t.phase = 2; t.invited = 7; t.ch = [7, 7, 0, 0]; t.closes = t.closes === 'Confirming' ? 'Per your deadline' : t.closes; t.msgs.push({ who: 'sys', text: 'You approved the scope.', meta: 'Just now' }); t.msgs.push({ who: 'wq', text: 'RFQ emailed to 7 subbies, each with a link to our online quote form. We’ll chase from here.', meta: 'Just now · email + online form' }); return t; }); this.setState({ acScopeEdit: false }); this.acFlash('Scope approved. RFQs on their way.'); },
      acScopeChange: () => { if (!s.acScopeEdit) return this.setState({ acScopeEdit: true }); const v = (s.acScopeTxt || '').trim(); if (v.length < 8) return err('Tell us what should change, so we can fix it.'); this.wqEmit('scope_change', P, T, v); upd(pi, ti, (t) => { t.msgs.push({ who: 'you', text: 'Scope change: ' + v, meta: 'Just now' }); t.msgs.push({ who: 'wq', text: 'Got it. We’ll update the scope and send it back to you to approve, usually by the next business day.', meta: 'Just now' }); return t; }); this.setState({ acScopeEdit: false, acScopeTxt: '' }); this.acFlash('Change sent to WeQuote'); },
      acCanUrgent: !!T && T.phase >= 2 && T.phase < 5 && !T.urgent, acIsUrgent: !!T && !!T.urgent && T.phase < 5, acUrgWhen: T && T.urgent ? T.urgent.when + ' · ' + T.urgent.why : '',
      acUrgClosed: !s.acUrgOpen, acUrgForm: !!s.acUrgOpen, acUrgOpen: () => this.setState({ acUrgOpen: true, acUrgWhy: '', acUrgTxt: '', acErr: '' }), acUrgCancel: () => this.setState({ acUrgOpen: false, acErr: '' }),
      acUrgReasons: ['Tender closes sooner', 'Client is pushing', 'Need numbers today', 'Other'].map((u) => { const on = s.acUrgWhy === u; return { label: u, bg: on ? '#121212' : '#FFFFFF', fg: on ? '#FFFFFF' : '#121212', bd: on ? '#121212' : '#D2D2CD', pick: () => this.setState({ acUrgWhy: u, acErr: '' }) }; }),
      acUrgTxt: s.acUrgTxt || '', setAcUrgTxt: (e) => this.setState({ acUrgTxt: e.target.value }),
      acUrgSend: () => { if (!s.acUrgWhy) return err('Pick a reason so we know how fast to move.'); const why = s.acUrgWhy, note = (s.acUrgTxt || '').trim(), d = new Date(), when = 'Today ' + d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
        this.wqEmit('urgent', P, T, why + (note ? '. ' + note : '')); upd(pi, ti, (t) => { t.urgent = { when: when, why: why }; t.msgs.push({ who: 'you', text: '⚑ Urgent follow-up: ' + why + (note ? '. ' + note : ''), meta: 'Just now' }); t.msgs.push({ who: 'wq', text: 'Flagged as urgent on our team dashboard. We’re calling the ' + Math.max(0, t.invited - t.quotes) + ' subbies who haven’t quoted yet and will update you here.', meta: 'Just now · urgent' }); return t; });
        this.setState({ acUrgOpen: false, acUrgWhy: '', acUrgTxt: '' }); this.acFlash('Flagged as urgent. We’re on it.'); },
      acHasCmp: !!T && !!T.cmp, acCmpTitle: T && T.cmp ? T.cmp.cols.length + ' quotes, ' + T.name.toLowerCase() : '',
      acCmpCols: T && T.cmp ? T.cmp.cols.map((n, i) => ({ name: n, rec: i === T.cmp.rec, bg: i === T.cmp.rec ? '#E6F5EA' : 'transparent', bt: i === T.cmp.rec ? '3px solid #1C7C3C' : '3px solid transparent' })) : [],
      acCmpRows: T && T.cmp ? T.cmp.rows.map((w) => { const o = { label: w[0], fw: w[2] ? '800' : '500', lc: w[2] === 't' ? '#121212' : '#555552' }; [0, 1, 2].forEach((i) => { const v = w[1][i] || ''; o['c' + i] = v; o['b' + i] = i === T.cmp.rec ? '#E6F5EA' : (w[2] === 't' ? '#FFFFFF' : 'transparent'); o['f' + i] = v.indexOf('✗') === 0 ? '#B3141A' : (v.indexOf('✓') === 0 ? '#1C7C3C' : '#121212'); }); return o; }) : [],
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
          acFbStars: [1, 2, 3, 4, 5].map((n) => ({ label: n + ' of 5, ' + RL[n - 1], fg: n <= rate ? '#F2A90F' : '#D2D2CD', pick: () => this.setState({ acFbRate: n, acErr: '' }) })),
          acFbTags: ['Saved me time', 'Quote quality', 'Kept me updated', 'Clear comparison', 'Value for money', 'Something went wrong'].map((t) => { const on = tags.indexOf(t) >= 0; return { label: t, bg: on ? '#121212' : '#FFFFFF', fg: on ? '#FFFFFF' : '#121212', bd: on ? '#121212' : '#D2D2CD', pick: () => this.setState({ acFbTagsOn: on ? tags.filter((x) => x !== t) : tags.concat([t]) }) }; }),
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
      acRecording: !!s.acRec, acRecBd: s.acRec ? '#E8262C' : '#D2D2CD', acRecLabel: s.acRec ? 'Stop · 0:' + String(s.acRecSec || 0).padStart(2, '0') : 'Voice note',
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
      acBuyProjs: projects.filter((p) => p.trades.some((t) => t.phase < 5)).map((p) => { const i = projects.indexOf(p), on = i === bp; return { label: p.name, bg: on ? '#121212' : '#FFFFFF', fg: on ? '#FFFFFF' : '#121212', bd: on ? '#121212' : '#D2D2CD', pick: () => this.setState({ acBuyProj: i, acBuyTrade: null, acErr: '' }) }; }),
      acBuyGroups: buyGroups, acBuyCount: addable.length, acBuyTradeVal: pick ? pick.code : '', acBuyTradeSel: (e) => this.setState({ acBuyTrade: e.target.value || null, acErr: '' }), acBuyTrades: addable.map((t) => { const on = t.code === bt; return { label: t.name, bg: on ? '#E8262C' : '#FFFFFF', fg: on ? '#FFFFFF' : '#121212', bd: on ? '#E8262C' : '#D2D2CD', pick: () => this.setState({ acBuyTrade: t.code, acErr: '' }) }; }),
      acAddPrice: addPrice ? money(addPrice) : '$—', acAddNote: !pick ? 'Pick a trade to see the price.' : (addPrice === 250 ? 'Bundle rate: this makes 3+ trades on this tender.' : pick.base === 295 ? 'Add one more $295 trade to this tender and both drop to $250.' : 'Standard price for this trade.'),
      acBuyTrade: () => { if (!pick || !BP) return err('Pick a project and a trade first.'); this.toScreen('pay', { payCustom: { name: BP.name + ' · add a trade', lines: [{ name: pick.name, sub: 'Added to ' + BP.id + (addPrice === 250 ? ' · bundle rate' : ''), amt: addPrice }] }, acPending: { kind: 'trade', proj: bp, code: pick.code }, payStep: 'review', payFromQuiz: false, payRef: BP.id, payEmail: user ? user.email : '', payAgree: false, payErr: '', acErr: '' }); },
      acPacks: packs.map((k) => { const on = pk === k[0]; return { label: k[0] + ' trade credits', price: money(k[1]), bd: on ? '#E8262C' : '#D2D2CD', bg: on ? '#F5F5F2' : '#FFFFFF', pick: () => this.setState({ acPack: k[0] }) }; }),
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
    });
  }


  fontVals() {
    return { fontD: "'Host Grotesk', system-ui, sans-serif", fontB: "'Host Grotesk', system-ui, sans-serif", fontDW: '500', fontDL: '-0.035em', fontDV: 'normal' };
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
  iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  isWork(d) { const w = d.getDay(); return w !== 0 && w !== 6 && HOL.indexOf(this.iso(d)) < 0; }
  wd(iso) {
    if (!iso) return null;
    const end = new Date(iso + 'T00:00:00'), d = this.today();
    if (isNaN(end)) return null;
    let n = 0, guard = 0;
    while (d < end && guard++ < 800) { d.setDate(d.getDate() + 1); if (this.isWork(d)) n++; }
    return n;
  }
  addWd(n) { const d = this.today(); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); if (this.isWork(d)) k++; } return this.iso(d); }
  tier(n) { if (n === null) return null; if (n >= 10) return 'std'; if (n >= 6) return 'exp'; if (n >= 3) return 'rush'; return 'call'; }
  nice(iso) { if (!iso) return '–'; return new Date(iso + 'T00:00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
  money(n) { return '$' + Math.round(n).toLocaleString('en-AU'); }
  set(patch) { this.setState(patch); }
  sel() { return TRADES.concat(this.state.custom || []).filter((t) => this.state.trades[t.code]); }
  steps() {
    const s = this.state, list = ['trades', 'type', 'size', 'due', 'docs'];
    if (!s.notSure && (s.trades.CONREC || s.trades.CLEAN || s.trades.FLOOR)) list.push('follow');
    list.push('result', 'done');
    return list;
  }
  go(i) { this.setState({ step: i }); try { window.scrollTo(0, 0); } catch (e) {} }
  price() {
    const s = this.state, sel = this.sel(), many = sel.filter((t) => !t.req).length >= 3;
    return sel.map((t) => {
      let base = t.base, sub = '';
      if (t.req) { const due0 = s.split && s.dueBy[t.code] ? s.dueBy[t.code] : s.due; return { t: t, base: 0, sub: (t.cat === 'custom' ? 'Your trade · ' : 'Specialist trade · ') + 'we confirm the price with you first', due: due0, n: this.wd(due0), k: 'std', tr: TIERS.std, call: false, req: true, total: 0 }; }
      if (t.code === 'CONREC') { if (s.fu.CONREC === 'photo') { base = 195; sub = 'Budget price from photos'; } else sub = 'Site-inspected price'; }
      if (t.code === 'CLEAN') sub = s.fu.CLEAN === 'staged' ? 'Staged cleans' : 'Final clean';
      if (t.code === 'FLOOR') sub = s.fu.FLOOR === 'yes' ? 'Finishes schedule supplied' : 'No finishes schedule yet: we’ll confirm selections with you';
      if (t.cat === 'serv') sub = (sub ? sub + ' · ' : '') + 'Licensed trade, priced from your services drawings';
      if (many && TDISC(t, true) !== t.base && t.code !== 'CONREC') { base = TDISC(t, true); sub = (sub ? sub + ' · ' : '') + '3+ trades rate (usually $' + t.base + ')'; }
      const due = s.split && s.dueBy[t.code] ? s.dueBy[t.code] : s.due;
      const n = this.wd(due), k = this.tier(n) || 'std', tr = TIERS[k];
      return { t: t, base: base, sub: sub, due: due, n: n, k: k, tr: tr, call: k === 'call', req: false, total: k === 'call' ? 0 : base + tr.sur };
    });
  }
  ok(name) {
    const s = this.state;
    if (name === 'trades') return s.notSure || this.sel().length > 0;
    if (name === 'type') return !!s.ptype;
    if (name === 'size') return !!s.size;
    if (name === 'due') return !!s.due && (!s.split || this.sel().every((t) => s.dueBy[t.code] || s.due));
    if (name === 'docs') return !!s.docs;
    if (name === 'follow') return (!s.trades.CONREC || s.fu.CONREC) && (!s.trades.CLEAN || s.fu.CLEAN) && (!s.trades.FLOOR || s.fu.FLOOR);
    return true;
  }
  trPageVals() {
    const s = this.state, q = (s.tpQ || '').trim().toLowerCase(), cat = s.tpCat || 'all', on = (c) => !!s.trades[c];
    const toggle = (c) => () => { const tr = Object.assign({}, this.state.trades); if (tr[c]) delete tr[c]; else tr[c] = true; this.setState({ trades: tr, notSure: false }); };
    const words = q.split(/\s+/).filter(Boolean);
    const match = (t) => !words.length || words.every((w) => (t.name + ' ' + (t.kw || '') + ' ' + t.code).toLowerCase().indexOf(w) >= 0);
    const NOTE = { prep: 'Get the site ready and safe.', struct: 'Slabs, steel, masonry and repairs.', env: 'Keep the weather out.', walls: 'Fitout walls, ceilings and fire stopping.', join: 'Built-ins, doors and washrooms.', fin: 'Everything you see and walk on.', serv: 'Licensed trades, priced from your services drawings.', ext: 'Outside the building line.', close: 'Ready to hand over.' };
    const groups = TCATS.map((c, i) => ({ c: c, i: i })).filter((x) => cat === 'all' || x.c.id === cat).map((x) => {
      const items = TRADES.filter((t) => t.cat === x.c.id && match(t)).map((t) => { const o = on(t.code); return { name: t.name, on: o, mark: o ? '✓' : '+', bg: o ? '#F5F5F2' : 'transparent', addBg: o ? RED : '#FFFFFF', addFg: o ? '#FFFFFF' : '#121212', addBd: o ? RED : '#D2D2CD',
        price: t.req ? 'On request' : t.code === 'CONREC' ? 'from $195' : '$' + t.base, prFg: t.req ? '#666662' : '#121212', toggle: toggle(t.code) }; });
      return { no: String(x.i + 1).padStart(2, '0'), name: x.c.name, note: NOTE[x.c.id] || '', items: items };
    }).filter((g) => g.items.length);
    const chip = (id, name, n) => { const o = cat === id; return { name: name, n: n, on: o, bg: o ? '#121212' : '#FFFFFF', fg: o ? '#FFFFFF' : '#121212', bd: o ? '#121212' : '#D2D2CD', pick: () => this.setState({ tpCat: id }) }; };
    const sel = this.sel();
    const EG = { prep: 'Demolition, scaffolding, core drilling, skips', struct: 'Concreting, structural steel, blockwork, rectification', env: 'Roofing, waterproofing, glazing, render', walls: 'Plasterboard, grid ceilings, partitions, fire stopping', join: 'Joinery, carpentry, doors, washrooms', fin: 'Painting, flooring, tiling, signage, blinds', serv: 'Electrical, mechanical, fire, plumbing, data', ext: 'Landscaping, paving, line marking, fencing', close: 'Builders clean, furniture install' };
    return {
      isTradesPg: s.screen === 'trades', goTrades: () => this.toScreen('trades', { menuOpen: false }), cTrades: s.screen === 'trades' ? '#E8262C' : '#121212',
      tpQ: s.tpQ || '', tpQShow: (s.tpQ || '').trim(), setTpQ: (e) => this.setState({ tpQ: e.target.value }),
      tpCats: [chip('all', 'All', TRADES.length)].concat(TCATS.map((c) => chip(c.id, c.name, TRADES.filter((t) => t.cat === c.id).length))),
      tpGroups: groups, tpNone: !!q && !groups.length,
      tpAddCustom: () => { const nm = (this.state.tpQ || '').trim().replace(/^./, (x) => x.toUpperCase()); const c = 'CUST' + ((this.state.custom || []).length + 1); const tr = Object.assign({}, this.state.trades); tr[c] = true; this.setState({ custom: (this.state.custom || []).concat([{ code: c, name: nm, cat: 'custom', base: 0, req: true, price: 'Price on request', kw: '' }]), trades: tr, tpQ: '' }); },
      tpCartLine: sel.length ? sel.length + (sel.length === 1 ? ' trade picked' : ' trades picked') : 'Tap + to add trades',
      tpGoLabel: sel.length ? 'Get my price →' : 'Start a quote →',
      tpGo: () => this.toScreen('quote', { step: sel.length ? 1 : 0, notSure: false, tOpen: false, menuOpen: false }),
      tpCatTiles: TCATS.map((c, i) => ({ no: String(i + 1).padStart(2, '0'), name: c.name, eg: EG[c.id] || '', n: TRADES.filter((t) => t.cat === c.id).length, open: () => this.toScreen('trades', { tpCat: c.id, tpQ: '', menuOpen: false }) }))
    };
  }
  tradeVals() {
    const s = this.state, q = (s.tq || '').trim().toLowerCase(), cat = s.tCat || 'all', custom = s.custom || [];
    const ALL = TRADES.concat(custom), on = (c) => !!s.trades[c];
    const toggle = (c) => () => { const tr = Object.assign({}, this.state.trades); if (tr[c]) delete tr[c]; else tr[c] = true; this.setState({ trades: tr, notSure: false }); };
    const words = q.split(/\s+/).filter(Boolean);
    const match = (t) => !words.length || words.every((w) => (t.name + ' ' + (t.kw || '') + ' ' + t.code + ' ' + ((TCATS.find((c) => c.id === t.cat) || {}).name || '')).toLowerCase().indexOf(w) >= 0);
    const priced = this.sel().filter((t) => !t.req), many = priced.length >= 3;
    const pr = (t) => (t.req ? 'Price on request' : t.code === 'CONREC' ? t.price : '$' + TDISC(t, many && on(t.code)) + ' + GST');
    const item = (t) => { const o = on(t.code); return { code: t.code, name: t.name, pop: !!t.pop, on: o, tick: o ? '✓' : '', price: pr(t), prFg: t.req ? '#666662' : '#121212', bg: o ? '#F5F5F2' : '#FFFFFF', boxBg: o ? RED : '#FFFFFF', boxBd: o ? RED : '#C6C6C1', toggle: toggle(t.code) }; };
    const groups = TCATS.filter((c) => cat === 'all' || c.id === cat).map((c) => { const items = TRADES.filter((t) => t.cat === c.id && match(t)).map(item); return { name: c.name, n: items.length, items: items }; }).filter((g) => g.items.length);
    const cg = custom.filter(match).map(item); if (cg.length) groups.push({ name: 'Your own trades', n: cg.length, items: cg });
    const exact = ALL.some((t) => t.name.toLowerCase() === q);
    const chip = (id, name, n) => { const o = cat === id; return { name: name, n: n, on: o, bg: o ? '#121212' : '#FFFFFF', fg: o ? '#FFFFFF' : '#121212', bd: o ? '#121212' : '#D2D2CD', pick: () => this.setState({ tCat: id }) }; };
    const sel = this.sel();
    const tSel = sel.map((t) => ({ name: t.name, price: t.req ? 'on request' : (t.code === 'CONREC' ? 'from $195' : '$' + TDISC(t, many)), bg: t.req ? '#F4EEEE' : '#FFE9E8', rmLabel: 'Remove ' + t.name, remove: toggle(t.code) }));
    const packs = TPACKS.map((p) => { const all = p.codes.every((c) => on(c)); return { name: p.name, n: p.codes.length, list: p.codes.map((c) => (TRADES.find((t) => t.code === c) || {}).name).join(', '), bd: all ? RED : '#DCDCD8',
      pick: () => { const tr = Object.assign({}, this.state.trades); p.codes.forEach((c) => { tr[c] = true; }); this.setState({ trades: tr, notSure: false }); this.acFlash ? this.acFlash(p.name + ' package added. Remove anything you don’t need.') : null; } }; });
    const pop = TRADES.filter((t) => t.pop).map((t) => { const o = on(t.code); return { name: t.name, on: o, mark: o ? '✓' : '+', bg: o ? RED : '#FFFFFF', fg: o ? '#FFFFFF' : '#121212', bd: o ? RED : '#D2D2CD', toggle: toggle(t.code) }; });
    const nReq = sel.filter((t) => t.req).length;
    return {
      tCount: TRADES.length, tq: s.tq || '', tqShow: (s.tq || '').trim(), tOpen: !!s.tOpen, tClosed: !s.tOpen,
      setTq: (e) => this.setState({ tq: e.target.value, tOpen: true }), openT: () => this.setState({ tOpen: true }), closeT: () => this.setState({ tOpen: false, tq: '' }),
      toggleT: () => this.setState({ tOpen: !this.state.tOpen }), tAllLabel: s.tOpen ? 'Close ▴' : 'Browse all ▾',
      tCatChips: [chip('all', 'All', TRADES.length + custom.length)].concat(TCATS.map((c) => chip(c.id, c.name, TRADES.filter((t) => t.cat === c.id).length))),
      tGroups: groups, tNone: !!q && !groups.length, tCanCustom: q.length >= 3 && !exact,
      addCustom: () => { const nm = (this.state.tq || '').trim().replace(/^./, (x) => x.toUpperCase()); const c = 'CUST' + ((this.state.custom || []).length + 1); const tr = Object.assign({}, this.state.trades); tr[c] = true;
        this.setState({ custom: (this.state.custom || []).concat([{ code: c, name: nm, cat: 'custom', base: 0, req: true, price: 'Price on request', kw: '' }]), trades: tr, tq: '', notSure: false }); },
      tSelLine: sel.length ? sel.length + (sel.length === 1 ? ' trade' : ' trades') + ' picked' + (nReq ? ' · ' + nReq + ' on request' : '') : 'Tick as many as you like',
      tPopular: pop, tHasSel: sel.length > 0, tSelN: sel.length + (nReq ? ' (' + nReq + ' price on request)' : ''), tSel: tSel,
      clearT: () => this.setState({ trades: {} }), tPacks: packs,
      toggleNotSure: () => this.setState({ notSure: !this.state.notSure, trades: {}, tOpen: false }), nsBd: s.notSure ? RED : '#DCDCD8', nsBg: s.notSure ? RED : '#FFFFFF', nsFg: s.notSure ? '#FFFFFF' : '#121212', nsMark: s.notSure ? '✓ Selected' : 'We suggest trades'
    };
  }
  tile(on) { return { on: on, bg: on ? RED : '#FFFFFF', fg: on ? '#FFFFFF' : INK, border: on ? RED : '#DCDCD8' }; }
  pillStyle(on) { return { on: on, bg: on ? RED : '#FFFFFF', fg: on ? '#FFFFFF' : INK, border: on ? RED : '#D2D2CD' }; }

  renderVals() {
    const s = this.state, steps = this.steps(), idx = Math.min(s.step, steps.length - 1), name = steps[idx];
    const qCount = steps.length - 2, sel = this.sel(), lines = this.price();
    const advance = () => setTimeout(() => this.go(this.state.step + 1), 260);

    const tradeTiles = TRADES.map((t) => Object.assign(this.tile(!!s.trades[t.code]), {
      name: t.name, price: t.price + ' + GST',
      toggle: () => { const tr = Object.assign({}, this.state.trades); if (tr[t.code]) delete tr[t.code]; else tr[t.code] = true; this.set({ trades: tr, notSure: false }); }
    })).concat([Object.assign(this.tile(s.notSure), {
      name: 'Not sure yet', price: 'Upload drawings and we’ll suggest trades',
      toggle: () => this.set({ notSure: !this.state.notSure, trades: {} })
    })]);
    const typeTiles = TYPES.map((t) => Object.assign(this.tile(s.ptype === t[0]), { name: t[0], hint: t[1], pick: () => { this.set({ ptype: t[0] }); advance(); } }));
    const sizeTiles = SIZES.map((t) => Object.assign(this.tile(s.size === t[0]), { name: t[0], hint: t[1], pick: () => { this.set({ size: t[0] }); advance(); } }));

    const jobN = this.wd(s.due), jobK = this.tier(jobN), jt = jobK ? TIERS[jobK] : null;
    const quickDates = [[10, 'Standard'], [7, 'Express'], [4, 'Rush']].map((q) => {
      const iso = this.addWd(q[0]), on = s.due === iso;
      return Object.assign(this.pillStyle(on), { label: 'In ' + q[0] + ' working days · ' + q[1], pick: () => this.set({ due: iso }) });
    });
    const tierLegend = ['std', 'exp', 'rush', 'call'].map((k) => {
      const on = k === jobK, t = TIERS[k];
      return { name: t.name, days: t.days, price: t.price, bg: on ? t.bg : '#FFFFFF', fg: on ? t.fg : '#4C4C49', border: on ? t.bg : '#DCDCD8' };
    });
    const splitRows = sel.map((t) => {
      const due = s.dueBy[t.code] || s.due, k = this.tier(this.wd(due)), tt = k ? TIERS[k] : null;
      return {
        name: t.name, due: due, tier: tt ? tt.name + (tt.sur ? ' +$' + tt.sur : '') : 'Pick a date', bg: tt ? tt.bg : BLUSH, fg: tt ? tt.fg : INK,
        set: (e) => { const d = Object.assign({}, this.state.dueBy); d[t.code] = e.target.value; this.set({ dueBy: d }); }
      };
    });

    const docTiles = [['upload', 'Upload', 'PDFs, specs, schedules'], ['link', 'Share a link', 'Drive, Dropbox, portal'], ['later', 'Not yet', 'Send them later']]
      .map((d) => Object.assign(this.tile(s.docs === d[0]), { name: d[1], hint: d[2], pick: () => this.set({ docs: d[0] }) }));

    const fq = (code, trade, ask, opts) => ({
      trade: trade.toUpperCase(), ask: ask,
      opts: opts.map((o) => Object.assign(this.pillStyle(s.fu[code] === o[0]), { label: o[1], pick: () => { const f = Object.assign({}, this.state.fu); f[code] = o[0]; this.set({ fu: f }); } }))
    });
    const followQs = [];
    if (s.trades.CONREC) followQs.push(fq('CONREC', 'Concrete rectification', 'Site visit, or a budget price from your photos?', [['site', 'Site visit · $395'], ['photo', 'Photos only · $195 budget']]));
    if (s.trades.CLEAN) followQs.push(fq('CLEAN', 'Builders clean', 'Final clean only, or staged cleans?', [['final', 'Final clean'], ['staged', 'Staged cleans']]));
    if (s.trades.FLOOR) followQs.push(fq('FLOOR', 'Floor coverings', 'Is a finishes schedule available?', [['yes', 'Yes'], ['no', 'Not yet']]));

    const priced = lines.filter((l) => !l.call && !l.req), anyCall = lines.some((l) => l.call), anyReq = lines.some((l) => l.req), allCall = lines.length > 0 && priced.length === 0, allReq = allCall && !anyCall;
    const total = priced.reduce((a, l) => a + l.total, 0);
    const manyR = sel.filter((t) => !t.req).length >= 3;
    const running = sel.reduce((a, t) => a + (t.req ? 0 : (t.code === 'CONREC' ? (s.fu.CONREC === 'photo' ? 195 : 395) : TDISC(t, manyR))), 0);
    const lastDue = lines.reduce((a, l) => (l.due && l.due > a ? l.due : a), s.due || '');
    const notes = [];
    if (manyR) notes.push('3+ priced trades on one tender: $295 trades charged at $250 and $395 trades at $350 each.');
    if (anyReq) notes.push('Trades marked “price on request” aren’t in the total. We confirm their price with you first and add them only once you OK it.');
    if (lines.some((l) => l.k === 'rush')) notes.push('Rush is best efforts. We’ll say straight away if a trade looks unlikely to get 3 quotes in time.');
    notes.push('Fewer than 3 quotes back on a trade? That trade drops to $150 and you still get what came in, compared.');
    if (anyCall) notes.push('Deadlines under 3 working days can’t be priced online. We’ll call you to see what’s possible.');
    if (s.docs === 'later') notes.push('The deadline is confirmed once we have the drawings.');
    notes.push('Prices are shown + GST. WeQuote isn’t registered for GST yet, so no GST is charged until it is.');

    const resLines = lines.map((l) => ({
      name: l.t.name, sub: l.sub + (s.split ? ' · due ' + this.nice(l.due) : ''),
      base: l.req ? 'On request' : this.money(l.base), sur: l.req ? 'Not in the total' : l.call ? 'Under 3 days' : (l.tr.name + (l.tr.sur ? ' +$' + l.tr.sur : ' +$0')),
      surColour: l.req ? '#666662' : l.call ? INK : (l.tr.sur ? RED : '#1C7C3C'), total: l.req ? 'We confirm' : l.call ? 'We’ll call' : this.money(l.total), totColour: l.call || l.req ? '#666662' : INK
    }));

    const formOk = s.name.trim().length > 1 && s.qCo.trim().length > 1 && /.+@.+\..+/.test(s.email) && s.phone.replace(/\D/g, '').length >= 8;
    const isLast = name === steps[steps.length - 3];
    const canGo = this.ok(name);

    const home = Object.assign(this.homeVals(), this.tradeVals(), this.trPageVals(), this.folderPickVals());
    return Object.assign(home, {
      progress: Math.round(Math.min(idx, qCount) / qCount * 100) + '%',
      stepLabel: idx < qCount ? 'Question ' + (idx + 1) + ' of ' + qCount : '',
      showRunning: idx < qCount && sel.length > 0, runningTotal: this.money(running + (s.due && TIERS[this.tier(this.wd(s.due))] ? (Number(TIERS[this.tier(this.wd(s.due))].sur) || 0) * sel.filter((t) => !t.req).length : 0)),
      isTrades: name === 'trades', isType: name === 'type', isSize: name === 'size', isDue: name === 'due', isDocs: name === 'docs', isFollow: name === 'follow', isResult: name === 'result', isDone: name === 'done',
      tradeTiles: tradeTiles, typeTiles: typeTiles, sizeTiles: sizeTiles,
      quickDates: quickDates, minDate: this.addWd(1), due: s.due,
      setDue: (e) => this.set({ due: e.target.value }),
      tierBg: jt ? jt.bg : BLUSH, tierFg: jt ? jt.fg : INK,
      tierKicker: jt ? jobN + ' WORKING DAYS · QUOTES BY ' + this.nice(s.due).toUpperCase() : 'YOUR TIER',
      tierTitle: jt ? jt.name : 'Pick a date to see your tier',
      tierText: jt ? (jobK === 'std' ? 'No surcharge. The best way to get 3+ solid quotes.' : jobK === 'exp' ? 'A tighter run. We prioritise your RFQs.' : jobK === 'rush' ? 'Best efforts. Subbies get chased daily.' : 'Too tight to price online. We’ll call you.') : 'Standard 10+ days, Express 6–9, Rush 3–5.',
      tierPrice: jt ? jt.price : '',
      tierLegend: tierLegend,
      canSplit: !s.notSure && sel.length > 1, split: s.split, switchBg: s.split ? RED : '#C6C6C1', knobLeft: s.split ? '23px' : '3px',
      toggleSplit: () => this.set({ split: !this.state.split }), splitRows: splitRows,
      docsTitle: s.notSure ? 'Send us the drawings' : 'Got the drawings?', docTiles: docTiles,
      docUpload: s.docs === 'upload', docLink: s.docs === 'link', docLater: s.docs === 'later',
      onFiles: (e) => { const p = window.WQLeads.pick(e.target.files); this.set({ files: p.files, fileErr: p.err }); }, fileErr: s.fileErr || '', fileErrShow: !!s.fileErr,
      files: s.files, link: s.link, setLink: (e) => this.set({ link: e.target.value }),
      followQs: followQs, followCount: followQs.length === 1 ? followQs[0].trade.toLowerCase() : 'your trades',
      resultTitle: s.notSure ? 'We’ll suggest your trades' : (allReq ? 'We’ll confirm your price' : allCall ? 'Let’s talk about that deadline' : 'Here’s your price'),
      hasLines: lines.length > 0, lines: resLines, notes: s.notSure ? ['Send the drawings and we’ll come back with the trades we’d price and a fixed quote before anything starts.', 'Prices are shown + GST. WeQuote isn’t registered for GST yet, so no GST is charged until it is.'] : notes,
      total: s.notSure ? 'After review' : (allReq ? 'We confirm' : allCall ? 'We’ll call' : this.money(total) + (anyCall ? ' + call' : '') + (anyReq ? ' + TBC' : '')),
      backBy: s.notSure ? 'TBC' : this.nice(lastDue),
      formTitle: allCall || s.notSure ? 'Where should we reach you?' : 'Send it to us',
      formLead: 'Nothing is charged now. We check your job and reply by the next business day.' + (allCall || s.notSure ? '' : ' Once you’re happy with the price and deadline, we email you an invoice and start when it’s paid.'),
      submitLabel: allReq ? 'Send for pricing' : allCall ? 'Request a call back' : (s.notSure ? 'Send me suggested trades' : 'Send my request'),
      formHint: s.sending || s.sendErr || (s.tried && !formOk ? 'Add your name, company, email and mobile.' : ''), hintFg: s.sending ? '#4C4C49' : '#B3141A', submitOpacity: formOk && !s.sending ? 1 : 0.55,
      qCo: s.qCo, setQCo: (e) => this.set({ qCo: e.target.value }), qNote: s.qNote, setQNote: (e) => this.set({ qNote: e.target.value }), hp: s.hp, setHp: (e) => this.set({ hp: e.target.value }),
      name: s.name, email: s.email, phone: s.phone, optin: s.optin,
      setName: (e) => this.set({ name: e.target.value }), setEmail: (e) => this.set({ email: e.target.value }), setPhone: (e) => this.set({ phone: e.target.value }),
      toggleOptin: () => this.set({ optin: !this.state.optin }),
      submit: () => {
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
      },
      doneText: (s.leadId ? 'Your reference is ' + s.leadId + '. ' : '') + (s.notSure ? 'We’ll look at your job and reply by the next business day with suggested trades and a price.' : allCall && !allReq ? 'We’ll call you by the next business day to talk through the deadline.' : 'We’ll check your deadline and confirm the price by the next business day.') + ' Nothing has been charged.',
      doneNote: s.leadPreview ? 'This is a preview, so nothing was sent.' : s.leadFailed.length ? 'We got your request, but ' + s.leadFailed.join(', ') + ' didn’t upload. Please email ' + (s.leadFailed.length > 1 ? 'them' : 'it') + ' to quotes@wequote.com.au.' : 'Need to add something? Email quotes@wequote.com.au.',
      firstName: s.name.trim() ? ', ' + s.name.trim().split(/\s+/)[0] : '',
      restart: () => { this.setState(Object.assign({}, FRESH, { trades: {}, dueBy: {}, fu: {}, files: [], screen: 'home' })); try { window.scrollTo(0, 0); } catch (e) {} },
      showNav: idx < qCount, backVis: idx > 0 ? 'visible' : 'hidden',
      goBack: () => this.go(Math.max(0, this.state.step - 1)),
      goNext: () => { if (name === 'result') return; if (canGo) this.go(this.state.step + 1); },
      nextBg: name === 'result' ? 'transparent' : (canGo ? RED : '#E3B5B4'),
      nextLabel: name === 'result' ? '' : (isLast ? 'See my price →' : 'Next →')
    });
  }
}
window.WQComponent = Component;
