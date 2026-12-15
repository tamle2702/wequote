  componentDidMount() {
    this.introTimer = setTimeout(() => this.setState({ showIntro: false }), 3300);
    let raf = 0;
    this.onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; try { document.documentElement.style.setProperty('--sy', String(Math.min(window.scrollY || 0, 6000))); } catch (e) {} }); };
    try { window.addEventListener('scroll', this.onScroll, { passive: true }); } catch (e) {}
  }
  componentWillUnmount() { clearTimeout(this.introTimer); try { window.removeEventListener('scroll', this.onScroll); } catch (e) {} }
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
