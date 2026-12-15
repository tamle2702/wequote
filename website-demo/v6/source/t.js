class DCLogic{constructor(p){this.props=p}setState(x){Object.assign(this.state,x)}}
globalThis.window={scrollTo(){}};

const RED = '#E8262C', INK = '#1A1A1A', BLUSH = '#FFE9E8';
// Victorian public holidays (weekdays only) Dec 2026 to Apr 2027. Extend before go-live.
const HOL = ['2026-12-25', '2026-12-28', '2027-01-01', '2027-01-26', '2027-03-08', '2027-03-26', '2027-03-29'];
const TRADES = [
  { code: 'PAINT', name: 'Painting', base: 295, price: '$295' },
  { code: 'PLAST', name: 'Plasterboard & ceilings', base: 295, price: '$295' },
  { code: 'FLOOR', name: 'Floor coverings', base: 295, price: '$295' },
  { code: 'TILE', name: 'Wall & floor tiling', base: 295, price: '$295' },
  { code: 'CLEAN', name: 'Builders clean', base: 195, price: '$195' },
  { code: 'CONREC', name: 'Concrete rectification', base: 395, price: '$395 site visit · $195 from photos' }
];
const TYPES = [
  ['Office fitout', 'Tenancies, refurbs, workplaces'], ['Retail / hospitality', 'Shops, cafes, venues'],
  ['Education / health', 'Schools, clinics, aged care'], ['Industrial', 'Warehouses, factories'],
  ['Multi-res', 'Apartments, townhouses'], ['Remedial', 'Defects, repairs, upgrades']
];
const SIZES = [['Under 500', 'm²'], ['500–2k', 'm²'], ['2k–5k', 'm²'], ['5k+', 'm²'], ["Don't know", 'We’ll work it out']];
const TIERS = {
  std: { name: 'Standard', days: '10+ working days', sur: 0, price: '+$0', bg: '#1C7C3C', fg: '#FFFFFF' },
  exp: { name: 'Express', days: '6–9 working days', sur: 100, price: '+$100 / trade', bg: '#F59E0B', fg: '#1A1A1A' },
  rush: { name: 'Rush', days: '3–5 working days', sur: 200, price: '+$200 / trade', bg: RED, fg: '#FFFFFF' },
  call: { name: 'Call us', days: 'Under 3 days', sur: null, price: 'We’ll call', bg: INK, fg: '#FFFFFF' }
};
const FRESH = { step: 0, trades: {}, notSure: false, ptype: null, size: null, due: '', split: false, dueBy: {}, docs: null, files: [], link: '', fu: {}, name: '', email: '', phone: '', optin: false, tried: false };

class Component extends DCLogic {
  constructor(props) { super(props); this.state = Object.assign({}, FRESH, { trades: {}, dueBy: {}, fu: {}, files: [], screen: 'home', showIntro: true, view: 'raw', days: 8 }); }
  componentDidMount() { this.introTimer = setTimeout(() => this.setState({ showIntro: false }), 3300); }
  componentWillUnmount() { clearTimeout(this.introTimer); }
  toScreen(sc, extra) { this.setState(Object.assign({ screen: sc }, extra || {})); try { window.scrollTo(0, 0); } catch (e) {} }
  homeVals() {
    const s = this.state, logo = this.props.logo ?? 'Three-quote stack', slogan = this.props.slogan ?? 'Three quotes. Zero chasing.';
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
    const d = Number(s.days) || 8, k = this.tier(d), t = TIERS[k];
    const pick = (codes) => () => { const tr = {}; codes.forEach((c) => { tr[c] = true; }); this.toScreen('quote', { step: 0, trades: tr, notSure: false }); };
    return {
      slogan: slogan, showIntro: s.showIntro,
      isLogoStack: logo === 'Three-quote stack', isLogoBubble: logo === 'Wordmark bubble', isLogoQ: logo === 'Q speech bubble',
      isHome: s.screen === 'home', isQuote: s.screen === 'quote',
      goHome: () => this.toScreen('home'), goQuote: () => this.toScreen('quote', { step: 0 }),
      pickFit: pick(['PAINT']), pickClean: pick(['CLEAN']), pickCon: pick(['CONREC']),
      compare: compare, isLev: lev, showRaw: () => this.setState({ view: 'raw' }), showLev: () => this.setState({ view: 'lev' }),
      rawBg: lev ? 'transparent' : '#1A1A1A', rawFg: lev ? '#1A1A1A' : '#FFFFFF', levBg: lev ? '#1C7C3C' : 'transparent', levFg: lev ? '#FFFFFF' : '#1A1A1A',
      levNote: lev ? 'Once every gap is priced in, Subbie C is $2,200 cheaper than the quote that looked lowest.' : 'Subbie A looks $4,700 cheaper. But it leaves out ceilings and access.',
      days: d, setDays: (e) => this.setState({ days: Number(e.target.value) }),
      dayTier: t.name, dayBg: t.bg, dayFg: t.fg, dayLabel: d + (d === 1 ? ' working day' : ' working days'),
      dayPaint: k === 'call' ? 'Call us' : this.money(295 + t.sur), dayClean: k === 'call' ? 'Call us' : this.money(195 + t.sur),
      dayText: k === 'std' ? 'No surcharge. Best odds of 3+ solid quotes.' : k === 'exp' ? '+$100 per trade. We prioritise your RFQs.' : k === 'rush' ? '+$200 per trade. Best efforts, chased daily.' : 'Too tight to price online. Give us a call.'
    };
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
  sel() { return TRADES.filter((t) => this.state.trades[t.code]); }
  steps() {
    const s = this.state, list = ['trades', 'type', 'size', 'due', 'docs'];
    if (!s.notSure && (s.trades.CONREC || s.trades.CLEAN || s.trades.FLOOR)) list.push('follow');
    list.push('result', 'done');
    return list;
  }
  go(i) { this.setState({ step: i }); try { window.scrollTo(0, 0); } catch (e) {} }
  price() {
    const s = this.state, sel = this.sel(), many = sel.length >= 3;
    return sel.map((t) => {
      let base = t.base, sub = '';
      if (t.code === 'CONREC') { if (s.fu.CONREC === 'photo') { base = 195; sub = 'Budget price from photos'; } else sub = 'Site-inspected price'; }
      if (t.code === 'CLEAN') sub = s.fu.CLEAN === 'staged' ? 'Staged cleans' : 'Final clean';
      if (t.code === 'FLOOR') sub = s.fu.FLOOR === 'yes' ? 'Finishes schedule supplied' : 'No finishes schedule yet: we’ll confirm selections with you';
      if (t.base === 295 && many) { base = 250; sub = (sub ? sub + ' · ' : '') + '3+ trades rate (usually $295)'; }
      const due = s.split && s.dueBy[t.code] ? s.dueBy[t.code] : s.due;
      const n = this.wd(due), k = this.tier(n) || 'std', tr = TIERS[k];
      return { t: t, base: base, sub: sub, due: due, n: n, k: k, tr: tr, call: k === 'call', total: k === 'call' ? 0 : base + tr.sur };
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
  tile(on) { return { on: on, bg: on ? RED : '#FFFFFF', fg: on ? '#FFFFFF' : INK, border: on ? RED : '#F1DAD9' }; }
  pillStyle(on) { return { on: on, bg: on ? RED : '#FFFFFF', fg: on ? '#FFFFFF' : INK, border: on ? RED : '#EBD3D2' }; }

  renderVals() {
    const s = this.state, steps = this.steps(), idx = Math.min(s.step, steps.length - 1), name = steps[idx];
    const qCount = steps.length - 2, sel = this.sel(), lines = this.price();
    const advance = () => setTimeout(() => this.go(this.state.step + 1), 260);

    const tradeTiles = TRADES.map((t) => Object.assign(this.tile(!!s.trades[t.code]), {
      name: t.name, price: t.price + ' ex-GST',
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
      return { name: t.name, days: t.days, price: t.price, bg: on ? t.bg : '#FFFFFF', fg: on ? t.fg : '#5A4A49', border: on ? t.bg : '#F1DAD9' };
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

    const priced = lines.filter((l) => !l.call), anyCall = lines.some((l) => l.call), allCall = lines.length > 0 && priced.length === 0;
    const total = priced.reduce((a, l) => a + l.total, 0);
    const running = sel.reduce((a, t) => a + (t.base === 295 && sel.length >= 3 ? 250 : (t.code === 'CONREC' && s.fu.CONREC === 'photo' ? 195 : t.base)), 0);
    const lastDue = lines.reduce((a, l) => (l.due && l.due > a ? l.due : a), s.due || '');
    const notes = [];
    if (sel.length >= 3) notes.push('3+ trades on one tender: $295 trades charged at $250 each.');
    if (lines.some((l) => l.k === 'rush')) notes.push('Rush is best efforts. We’ll say straight away if a trade looks unlikely to get 3 quotes in time.');
    notes.push('Fewer than 3 quotes back on a trade? That trade drops to $150 and you still get what came in, levelled.');
    if (anyCall) notes.push('Deadlines under 3 working days can’t be priced online. We’ll call you to see what’s possible.');
    if (s.docs === 'later') notes.push('The deadline is confirmed once we have the drawings.');
    notes.push('Prices are ex-GST. WeQuote isn’t registered for GST yet, so no GST is added.');

    const resLines = lines.map((l) => ({
      name: l.t.name, sub: l.sub + (s.split ? ' · due ' + this.nice(l.due) : ''),
      base: this.money(l.base), sur: l.call ? 'Under 3 days' : (l.tr.name + (l.tr.sur ? ' +$' + l.tr.sur : ' +$0')),
      surColour: l.call ? INK : (l.tr.sur ? RED : '#1C7C3C'), total: l.call ? 'Call us' : this.money(l.total), totColour: l.call ? '#7A6463' : INK
    }));

    const formOk = s.name.trim().length > 1 && /.+@.+\..+/.test(s.email) && s.phone.replace(/\D/g, '').length >= 8;
    const isLast = name === steps[steps.length - 3];
    const canGo = this.ok(name);

    const home = this.homeVals();
    return Object.assign(home, {
      progress: Math.round(Math.min(idx, qCount) / qCount * 100) + '%',
      stepLabel: idx < qCount ? 'Question ' + (idx + 1) + ' of ' + qCount : '',
      showRunning: idx < qCount && sel.length > 0, runningTotal: this.money(running),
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
      canSplit: !s.notSure && sel.length > 1, split: s.split, switchBg: s.split ? RED : '#D9C3C2', knobLeft: s.split ? '23px' : '3px',
      toggleSplit: () => this.set({ split: !this.state.split }), splitRows: splitRows,
      docsTitle: s.notSure ? 'Send us the drawings' : 'Got the drawings?', docTiles: docTiles,
      docUpload: s.docs === 'upload', docLink: s.docs === 'link', docLater: s.docs === 'later',
      onFiles: (e) => { const list = Array.from((e && e.target && e.target.files) || []).map((f) => ({ name: f.name, size: f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB' })); this.set({ files: list }); },
      files: s.files, link: s.link, setLink: (e) => this.set({ link: e.target.value }),
      followQs: followQs, followCount: followQs.length === 1 ? followQs[0].trade.toLowerCase() : 'your trades',
      resultTitle: s.notSure ? 'We’ll suggest your trades' : (allCall ? 'Let’s talk about that deadline' : 'Here’s your price'),
      hasLines: lines.length > 0, lines: resLines, notes: s.notSure ? ['Send the drawings and we’ll come back with the trades we’d price and a fixed quote before anything starts.', 'Prices are ex-GST. WeQuote isn’t registered for GST yet, so no GST is added.'] : notes,
      total: s.notSure ? 'After review' : (allCall ? 'Call us' : this.money(total) + (anyCall ? ' + call' : '')),
      backBy: s.notSure ? 'TBC' : this.nice(lastDue),
      formTitle: allCall || s.notSure ? 'Where should we reach you?' : 'Send me this quote and lock in the deadline',
      submitLabel: allCall ? 'Request a call back' : (s.notSure ? 'Send me suggested trades' : 'Send me this quote'),
      formHint: s.tried && !formOk ? 'Add your name, email and mobile.' : '', submitOpacity: formOk ? 1 : 0.55,
      name: s.name, email: s.email, phone: s.phone, optin: s.optin,
      setName: (e) => this.set({ name: e.target.value }), setEmail: (e) => this.set({ email: e.target.value }), setPhone: (e) => this.set({ phone: e.target.value }),
      toggleOptin: () => this.set({ optin: !this.state.optin }),
      submit: () => { if (formOk) this.go(steps.indexOf('done')); else this.set({ tried: true }); },
      doneText: s.notSure ? 'We\u2019ll review your drawings and come back with suggested trades and a fixed price.' : (allCall ? 'We\u2019ll call you within 2 business hours to talk through the deadline.' : 'We\u2019ll confirm the deadline within 2 business hours, then send a payment link for ' + this.money(total) + ' ex-GST.'),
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

const c=new Component({}); let v=c.renderVals(); console.log(v.isHome, v.isLogoStack, v.slogan, v.dayTier, v.dayPaint, v.compare.map(x=>x.amount+x.badge).join());
v.showLev(); v=c.renderVals(); console.log(v.compare.map(x=>x.amount+x.badge).join(), v.levNote);
v.setDays({target:{value:4}}); v=c.renderVals(); console.log(v.dayTier, v.dayPaint, v.dayClean);
v.pickFit(); v=c.renderVals(); console.log(v.isQuote, v.stepLabel, v.runningTotal);
