  componentDidMount() {
    this.introTimer = setTimeout(() => this.setState({ showIntro: false }), 6000);
    let raf = 0;
    this.onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; try { document.documentElement.style.setProperty('--sy', String(Math.min(window.scrollY || 0, 6000))); } catch (e) {} }); };
    try { window.addEventListener('scroll', this.onScroll, { passive: true }); } catch (e) {}
  }
  componentWillUnmount() { clearTimeout(this.introTimer); clearTimeout(this.chatIdle); try { window.removeEventListener('scroll', this.onScroll); } catch (e) {} }
  toScreen(sc, extra) { this.setState(Object.assign({ screen: sc }, extra || {})); try { window.scrollTo(0, 0); } catch (e) {} }
  homeVals() {
    const s = this.state, logo = this.props.logo ?? 'Three-quote stack', slogan = this.props.slogan ?? 'WeQuote. You build.';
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
    const QUOTES = {
      '1 · Tender closes 2 pm': ['Tender closes at 2 pm. Every quote lands at 1:58.', 'Every estimator, every Friday'],
      '2 · The missing grinder': ['The building costs $4.2 million. The missing grinder somehow costs more.', 'Site foreman, day two'],
      '3 · Excludes the expensive bit': ['Excludes: anything that turned out to be expensive.', 'The fine print on quote #3'],
      '4 · Rev C vs the ute': ['Rev C on the drawings. Rev “whatever’s in the ute” on site.', 'Every site, everywhere'],
      '5 · Measure twice': ['Measure twice, cut once, re-quote three times.', 'The old carpenter’s rule, updated'],
      '6 · Three scopes': ['Three quotes. Three different scopes. One very long Friday night.', 'Estimators who haven’t met us yet'],
      '7 · Send it tonight': ['“I’ll send it through tonight.” Five of the most hopeful words in construction.', 'Every inbox, Monday morning'],
      '8 · Allow for': ['Allow for: whatever the architect draws next week.', 'Provisional sums, explained']
    };
    const qk = this.props.weekQuote ?? '5 · Measure twice', q = QUOTES[qk] || QUOTES['1 · Tender closes 2 pm'];
    const qWords = q[0].split(' ').map((t, i) => ({ t: t, d: (0.75 + i * 0.07).toFixed(2) + 's' }));
    const now = new Date(), th = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); th.setUTCDate(th.getUTCDate() + 4 - (th.getUTCDay() || 7));
    const wk = Math.ceil(((th - Date.UTC(th.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
    return Object.assign(this.chatVals(), this.pageVals(), {
      slogan: slogan, showIntro: s.showIntro,
      qText: q[0], qBy: q[1], qWords: qWords, qByDelay: (0.75 + qWords.length * 0.07 + 0.25).toFixed(2) + 's', qWeek: 'WK ' + wk,
      skipIntro: () => { clearTimeout(this.introTimer); this.setState({ showIntro: false }); },
      isLogoStack: logo === 'Three-quote stack', isLogoBubble: logo === 'Wordmark bubble', isLogoQ: logo === 'Q speech bubble',
      isHome: s.screen === 'home', isQuote: s.screen === 'quote', notQuote: s.screen !== 'quote',
      goHome: () => this.toScreen('home'), goQuote: () => this.toScreen('quote', { step: 0 }),
      pickFit: pick(['PAINT']), pickClean: pick(['CLEAN']), pickCon: pick(['CONREC']),
      compare: compare, isLev: lev, showRaw: () => this.setState({ view: 'raw' }), showLev: () => this.setState({ view: 'lev' }),
      rawBg: lev ? 'transparent' : '#1A1A1A', rawFg: lev ? '#1A1A1A' : '#FFFFFF', levBg: lev ? '#1C7C3C' : 'transparent', levFg: lev ? '#FFFFFF' : '#1A1A1A',
      levNote: lev ? 'Once every gap is priced in, Subbie C is $2,200 cheaper than the quote that looked lowest.' : 'Subbie A looks $4,700 cheaper. But it leaves out ceilings and access.',
      days: d, setDays: (e) => this.setState({ days: Number(e.target.value) }),
      dayTier: t.name, dayBg: t.bg, dayFg: t.fg, dayLabel: d + (d === 1 ? ' working day' : ' working days'),
      dayPaint: k === 'call' ? 'Call us' : this.money(295 + t.sur), dayClean: k === 'call' ? 'Call us' : this.money(195 + t.sur),
      dayText: k === 'std' ? 'No surcharge. Best odds of 3+ solid quotes.' : k === 'exp' ? '+$100 per trade. We prioritise your RFQs.' : k === 'rush' ? '+$200 per trade. Best efforts, chased daily.' : 'Too tight to price online. Give us a call.'
    });
  }
