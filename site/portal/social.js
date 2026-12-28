/* WeQuote Portal, team side: Marketing tab (ad spend and results by platform) and Social inbox tab
   (comments, DMs and reviews from every social account, sorted into good / hit / bad / question / spam).
   Questions and complaints that need Tam are flagged and can go straight to Customer support.
   DEMO: fictional sample numbers and comments, kept in this browser. Replies are only simulated.
   LIVE: reads the Operations Sheet tabs M_Traffic, M_Campaigns, M_Content, M_Activity and M_Social through p.ops.
   Nothing here posts to a social network. Live replies are sent from the social tool (Metricool / Meta Business Suite)
   after Tam approves them; auto-replies stay off until Tam switches them on per category. */
(function () {
  'use strict';
  let H = null;
  const DB = () => H.DB();

  /* ---------------------------------------------------------------- platforms */
  const PLAT = {
    'Google Ads': { c: '#2457C5', paid: true, short: 'Google' },
    'Facebook': { c: '#1877F2', paid: true, short: 'Facebook' },
    'Instagram': { c: '#C13584', paid: true, short: 'Instagram' },
    'LinkedIn': { c: '#0A66C2', paid: false, short: 'LinkedIn' },
    'Google Business Profile': { c: '#14935A', paid: false, short: 'Google reviews' },
    'TikTok': { c: '#111111', paid: true, short: 'TikTok' },
    'YouTube': { c: '#C4302B', paid: true, short: 'YouTube' },
    'Website / direct': { c: '#8A9099', paid: false, short: 'Direct' },
    'Other': { c: '#8A9099', paid: false, short: 'Other' }
  };
  // Sheet "Source" values are free text (Meta, google cpc, fb, ig, GBP...). Map them to one platform name.
  function platOf(src) {
    const s = String(src || '').toLowerCase();
    if (/google ads|adwords|google.?cpc|search ads|^google$|^google search/.test(s)) return 'Google Ads';
    if (/business profile|gbp|google review|maps/.test(s)) return 'Google Business Profile';
    if (/insta|^ig\b/.test(s)) return 'Instagram';
    if (/face|^fb\b|^meta/.test(s)) return 'Facebook';
    if (/linked/.test(s)) return 'LinkedIn';
    if (/tiktok/.test(s)) return 'TikTok';
    if (/youtube|^yt\b/.test(s)) return 'YouTube';
    if (/direct|organic|website|referr|seo|email/.test(s)) return 'Website / direct';
    return PLAT[src] ? src : 'Other';
  }
  const pc = p => (PLAT[p] || PLAT.Other).c;
  const ptag = p => `<span class="ptag" style="--pc:${pc(p)}">${H.esc((PLAT[p] || {}).short || p)}</span>`;
  const n0 = v => Math.round(v).toLocaleString('en-AU');
  const pct = (a, b) => b ? (a / b * 100).toFixed(a / b < 0.1 ? 1 : 0) + '%' : '—';
  const per = (spend, n) => n ? H.money(spend / n) : (spend ? 'none yet' : '—');
  const live = () => H.live && H.live();

  /* ---------------------------------------------------------------- sample data (fictional) */
  const monOf = iso => H.addD(-((new Date(iso + 'T00:00:00').getDay() + 6) % 7), iso);
  function seedTraffic() {
    const m = monOf(H.TODAY), wk = i => H.addD(-(5 - i) * 7, m), rows = [];
    const P = (src, camp, spend, impr, clicks, likes, optins, quotes, paying) => spend.forEach((_, i) => rows.push({
      wk: wk(i), src, camp, spend: spend[i], impr: impr[i], clicks: clicks[i], likes: likes[i], visits: clicks[i], optins: optins[i], quotes: quotes[i], paying: paying[i], sample: true }));
    P('Google Ads', 'CMP-9007', [12, 15, 14, 16, 15, 18], [220, 260, 240, 270, 255, 300], [5, 6, 6, 7, 6, 8], [0, 0, 0, 0, 0, 0], [0, 1, 0, 0, 1, 0], [0, 1, 0, 1, 0, 1], [0, 0, 0, 1, 0, 0]);
    P('Facebook', 'CMP-9005', [16, 18, 17, 19, 18, 20], [2100, 2300, 2250, 2400, 2350, 2500], [15, 18, 17, 19, 18, 20], [28, 35, 31, 40, 36, 44], [1, 0, 1, 0, 1, 1], [0, 0, 1, 0, 0, 1], [0, 0, 0, 0, 0, 0]);
    P('Instagram', 'CMP-9005', [10, 11, 11, 12, 11, 12], [1800, 1900, 1850, 2000, 1950, 2100], [9, 11, 10, 12, 11, 12], [55, 61, 58, 70, 66, 82], [0, 0, 1, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]);
    P('LinkedIn', 'CMP-9006', [0, 0, 0, 0, 0, 0], [480, 520, 500, 560, 540, 610], [9, 10, 9, 11, 10, 12], [18, 22, 19, 25, 23, 29], [1, 0, 1, 1, 0, 1], [0, 1, 0, 0, 1, 0], [0, 0, 0, 0, 1, 0]);
    P('Google Business Profile', '', [0, 0, 0, 0, 0, 0], [60, 75, 70, 80, 85, 95], [2, 3, 2, 3, 4, 4], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0], [0, 0, 0, 0, 0, 0]);
    return rows;
  }
  function seedCampaigns() {
    return [
      { id: 'CMP-9005', name: 'Meta Reels test (sample)', status: 'Active', start: H.addD(-38), end: H.addD(4), ch: 'Meta', budget: 180, tVisits: 40, tOptins: 2, tQuotes: 1, sample: true },
      { id: 'CMP-9006', name: 'LinkedIn posts (sample)', status: 'Active', start: H.addD(-38), end: H.addD(4), ch: 'LinkedIn', budget: 0, tVisits: 80, tOptins: 4, tQuotes: 2, sample: true },
      { id: 'CMP-9007', name: 'Google Search: urgent painting quotes (sample)', status: 'Active', start: H.addD(-38), end: H.addD(4), ch: 'Google Ads', budget: 100, tVisits: 30, tOptins: 1, tQuotes: 2, sample: true }
    ];
  }
  function seedContent() {
    const C = (id, d, ch, topic, likes, comments, impr, visits, optins) => ({ id, date: H.addD(d), ch, camp: '', topic, status: 'Posted', link: '', likes, comments, impr, visits, optins, sample: true });
    return [
      C('CNT-9001', -33, 'Instagram', 'V2 Three quotes, three different jobs (Reel)', 118, 14, 4300, 9, 0),
      C('CNT-9002', -26, 'Facebook', 'V1 Tender closes Friday (Reel)', 64, 9, 3900, 21, 1),
      C('CNT-9003', -24, 'LinkedIn', 'Why I started WeQuote', 52, 17, 1900, 18, 2),
      C('CNT-9004', -19, 'Instagram', 'Before and after: one painting scope, three prices', 96, 6, 3600, 6, 0),
      C('CNT-9005', -12, 'LinkedIn', 'RFQ tip: send drawings with the revision', 31, 8, 1200, 14, 2),
      C('CNT-9006', -5, 'Facebook', 'V4 Cost of chasing (illustration)', 47, 11, 3100, 17, 1)
    ];
  }
  function seedSocial() {
    const at = (d, t) => H.addD(d) + ' ' + t;
    const S = (id, plat, kind, who, post, text, d, t, likes, x) => Object.assign({ id, plat, kind, who, post, text, at: at(d, t), likes, stars: 0, link: '', cat: '', status: '', reply: '', sample: true }, x || {});
    return [
      S('SOC-9001', 'Facebook', 'Ad comment', 'Chris P.', 'V1 Tender closes Friday', 'How much do you charge for a painting package? Got a tender closing next Thursday.', 0, '08:12', 2),
      S('SOC-9002', 'Instagram', 'Comment', 'buildlife_mel', 'V2 Three quotes, three different jobs', 'This is so true 😂 three quotes and none of them cover the same scope', -1, '19:40', 48),
      S('SOC-9003', 'Facebook', 'Comment', 'Dave R.', 'V4 Cost of chasing', 'Scam. Called twice and no one called back.', 0, '07:05', 6),
      S('SOC-9004', 'Google Business Profile', 'Review', 'Sample Fitouts (sample)', '', 'Saved our estimator a full day chasing painters. Clear comparison, would use again.', -3, '14:22', 0, { stars: 5, status: 'Replied', reply: 'Thanks so much, really glad it saved your team a day. Good luck with the tender!' }),
      S('SOC-9005', 'LinkedIn', 'Comment', 'Priya S.', 'Why I started WeQuote', 'Do you cover regional Victoria, e.g. Geelong and Ballarat?', -1, '12:31', 3),
      S('SOC-9006', 'Instagram', 'Message', 'dandy_painting_co', '', "Hi I'm a painter in Dandenong, how do I get on your list for jobs?", -2, '16:03', 0),
      S('SOC-9007', 'Facebook', 'Comment', 'Wealth Coach 88', 'V1 Tender closes Friday', 'Earn $5000 a week from home!!! DM me for details', -1, '02:14', 0),
      S('SOC-9008', 'LinkedIn', 'Comment', 'Mark T. (Estimating Manager)', 'Why I started WeQuote', "Interesting model. How do you stop subbies inflating prices when they know it's a broker asking?", -1, '09:50', 31),
      S('SOC-9009', 'Google Business Profile', 'Review', 'Harbour Builders (sample)', '', 'Comparison was good but took longer than promised.', -2, '17:45', 0, { stars: 2 }),
      S('SOC-9010', 'Facebook', 'Comment', 'Jess M.', 'RFQ checklist', 'Legend, thanks for the tender checklist 👍', -4, '10:10', 4, { status: 'Replied', reply: 'Thanks Jess, glad it helps!' }),
      S('SOC-9011', 'Instagram', 'Comment', 'estimator.ella', 'Before and after: one painting scope', 'What software do you use for the comparison?', -1, '21:15', 7),
      S('SOC-9012', 'Facebook', 'Message', 'Tony B.', '', 'Are you open on Saturdays?', 0, '06:40', 0)
    ];
  }
  function ensure() {
    const d = DB();
    if (live()) { ['traffic', 'campaigns', 'content', 'activity', 'social'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; }); }
    else {
      if (!d.traffic) d.traffic = seedTraffic();
      if (!d.campaigns) d.campaigns = seedCampaigns();
      if (!d.content) d.content = seedContent();
      if (!d.activity) d.activity = [];
      if (!d.social) d.social = seedSocial();
    }
    if (!d.mkt) d.mkt = { cap: 300, capEnd: '2027-02-28', range: 'w8' };
    if (!d.socCfg) d.socCfg = { good: 'draft', question: 'draft', bad: 'draft', spam: 'off', toSupport: true, hitLikes: 25 };
    if (!d.socSt) d.socSt = {};
    return d;
  }

  /* ================================================================ MARKETING */
  const RANGES = [['w4', 'Last 4 weeks'], ['w8', 'Last 8 weeks'], ['month', 'This month'], ['test', 'Channel test (11 Jan – 6 Feb)'], ['all', 'All']];
  function inRange(wk, r) {
    if (!wk) return r === 'all';
    const m = monOf(H.TODAY);
    if (r === 'w4') return wk >= H.addD(-21, m);
    if (r === 'w8') return wk >= H.addD(-49, m);
    if (r === 'month') return wk.slice(0, 7) === H.TODAY.slice(0, 7);
    if (r === 'test') return wk >= '2027-01-11' && wk <= '2027-02-06';
    return true;
  }
  function byPlatform(rows) {
    const o = {};
    rows.forEach(r => {
      const p = platOf(r.src), a = o[p] = o[p] || { p, spend: 0, impr: 0, clicks: 0, likes: 0, visits: 0, optins: 0, quotes: 0, paying: 0 };
      ['spend', 'impr', 'clicks', 'likes', 'visits', 'optins', 'quotes', 'paying'].forEach(k => { a[k] += +r[k] || 0; });
    });
    // same rule as the dashboard channel-test scoreboard: quote requests, then opt-ins, then cost per result
    return Object.values(o).sort((a, b) => (b.paying - a.paying) || (b.quotes - a.quotes) || (b.optins - a.optins) || ((a.quotes ? a.spend / a.quotes : 1e9) - (b.quotes ? b.spend / b.quotes : 1e9)));
  }
  let mAdd = false;
  function marketing(ctx, helpers) {
    H = helpers; const d = ensure(), L = live(), S = H.sample;
    const rng = d.mkt.range || 'w8';
    const rows = d.traffic.filter(r => inRange(r.wk, rng));
    const P = byPlatform(rows);
    const tot = P.reduce((a, x) => { Object.keys(x).forEach(k => { if (k !== 'p') a[k] = (a[k] || 0) + x[k]; }); return a; }, {});
    const paid = P.filter(x => x.spend > 0);
    const best = P.find(x => x.quotes || x.paying);
    const mostLiked = P.slice().sort((a, b) => b.likes - a.likes)[0];
    const cheapest = paid.filter(x => x.quotes).sort((a, b) => a.spend / a.quotes - b.spend / b.quotes)[0];
    const spentCap = d.traffic.filter(r => r.wk && r.wk <= d.mkt.capEnd).reduce((s, r) => s + (+r.spend || 0), 0);
    const leadsBySrc = {}; (d.leads || []).forEach(l => { const p = platOf(l.src); leadsBySrc[p] = (leadsBySrc[p] || 0) + 1; });

    // plain-English verdict (likes are not the goal: quote requests and paying builders are)
    const verdict = [];
    if (mostLiked && mostLiked.likes) verdict.push(`<b>${H.esc(mostLiked.p)}</b> gets the most likes (${n0(mostLiked.likes)})${mostLiked.quotes ? ` and ${mostLiked.quotes} quote request${mostLiked.quotes === 1 ? '' : 's'}` : ' but brought <b>no quote requests</b>'}.`);
    if (cheapest) verdict.push(`<b>${H.esc(cheapest.p)}</b> is the cheapest paid channel per quote request (${H.money(cheapest.spend / cheapest.quotes)}).`);
    paid.filter(x => !x.quotes && x.spend >= 50).forEach(x => verdict.push(`<b>${H.esc(x.p)}</b> has spent ${H.money(x.spend)} with no quote requests yet. Pause it or change the ad before spending more.`));
    const free = P.filter(x => !x.spend && (x.quotes || x.optins));
    if (free.length) verdict.push(`Free channels (${free.map(x => H.esc(x.p)).join(', ')}) brought ${n0(free.reduce((s, x) => s + x.quotes, 0))} quote request(s) for $0 ad spend, but they cost your time.`);
    if (!verdict.length) verdict.push('No results in this date range yet. Add a week of numbers below, or pick a wider range.');

    const cols = [['Platform'], ['Spend', 'r'], ['Impressions', 'r'], ['Clicks', 'r'], ['CTR', 'r'], ['Cost per click', 'r'], ['Likes', 'r'], ['Opt-ins', 'r'], ['Quote requests', 'r'], ['Paying', 'r'], ['Cost per quote request', 'r']];
    const trow = x => `<tr><td>${ptag(x.p)}</td><td class="r"><b>${x.spend ? H.money(x.spend) : '$0'}</b></td><td class="r">${n0(x.impr)}</td><td class="r">${n0(x.clicks)}</td><td class="r">${pct(x.clicks, x.impr)}</td><td class="r">${x.clicks && x.spend ? H.money(x.spend / x.clicks, 2) : '—'}</td><td class="r">${n0(x.likes)}</td><td class="r">${n0(x.optins)}</td><td class="r"><b>${n0(x.quotes)}</b></td><td class="r">${n0(x.paying)}</td><td class="r">${x.spend ? per(x.spend, x.quotes) : 'free'}</td></tr>`;
    const totRow = P.length ? `<tr class="ttot"><td><b>Total</b></td><td class="r"><b>${H.money(tot.spend || 0)}</b></td><td class="r">${n0(tot.impr || 0)}</td><td class="r">${n0(tot.clicks || 0)}</td><td class="r">${pct(tot.clicks, tot.impr)}</td><td class="r">${tot.clicks && tot.spend ? H.money(tot.spend / tot.clicks, 2) : '—'}</td><td class="r">${n0(tot.likes || 0)}</td><td class="r">${n0(tot.optins || 0)}</td><td class="r"><b>${n0(tot.quotes || 0)}</b></td><td class="r">${n0(tot.paying || 0)}</td><td class="r">${per(tot.spend || 0, tot.quotes)}</td></tr>` : '';

    // campaigns: budget vs spent, target vs actual
    const campRows = d.campaigns.filter(c => !/closed/i.test(c.status)).map(c => {
      const r = d.traffic.filter(t => t.camp === c.id), sp = r.reduce((s, t) => s + (+t.spend || 0), 0);
      const q = r.reduce((s, t) => s + (+t.quotes || 0), 0), v = r.reduce((s, t) => s + (+t.visits || 0), 0), o = r.reduce((s, t) => s + (+t.optins || 0), 0);
      const over = c.budget && sp > c.budget;
      return `<tr><td><b>${H.esc(c.name)}</b><small class="d">${H.esc(c.id)} · ${H.esc(c.ch)} · ${H.fds(c.start)} – ${H.fds(c.end)}</small></td><td>${H.pill(c.status || '—', /active/i.test(c.status) ? 'green' : '')}</td>
        <td class="r">${H.money(sp)} / ${c.budget ? H.money(c.budget) : '$0'}${over ? ' ' + H.pill('Over budget', 'red') : ''}</td><td class="r">${v} / ${c.tVisits || 0}</td><td class="r">${o} / ${c.tOptins || 0}</td><td class="r"><b>${q}</b> / ${c.tQuotes || 0}</td></tr>`;
    });

    // content: which posts get the likes, and which get the visits
    const posted = d.content.filter(c => c.likes || c.visits || /posted/i.test(c.status));
    const topLiked = posted.slice().sort((a, b) => b.likes - a.likes).slice(0, 5);
    const likeByCh = {}; posted.forEach(c => { const p = platOf(c.ch); likeByCh[p] = (likeByCh[p] || 0) + (+c.likes || 0) + (+c.comments || 0); });

    const act30 = (d.activity || []).filter(a => a.date && a.date >= H.addD(-30));
    const actBy = {}; act30.forEach(a => { actBy[a.ch || 'Other'] = (actBy[a.ch || 'Other'] || 0) + 1; });

    const capPct = Math.min(100, spentCap / (d.mkt.cap || 1) * 100);
    const plats = Object.keys(PLAT).filter(p => p !== 'Other');

    return {
      html: H.head('Marketing', 'What we spend on each platform, what it brings in, and which one is actually worth it.', S) +
        (L ? '' : `<div class="onote">Sample numbers. Live numbers come from the Operations Sheet (M_Traffic, M_Campaigns, M_Content, M_Activity). Fill M_Traffic each Monday from Ads Manager and Google Ads, or let the social tool export it (see "Where the numbers come from").</div>`) +
        `<div class="chips" style="margin-bottom:12px">${RANGES.map(([k, l]) => `<button class="chip ${rng === k ? 'on' : ''}" data-mr="${k}">${l}</button>`).join('')}</div>` +
        H.kpis([H.kpi(H.money(tot.spend || 0), 'Ad spend', '', 'as charged by the platforms'), H.kpi(n0(tot.quotes || 0), 'Quote requests', tot.quotes ? 'ok' : ''),
          H.kpi(per(tot.spend || 0, tot.quotes), 'Cost per quote request'), H.kpi(n0(tot.paying || 0), 'New paying builders', tot.paying ? 'ok' : ''),
          H.kpi(best ? (PLAT[best.p] || {}).short || best.p : '—', 'Best channel so far', '', 'judged on quote requests, not likes')]) +
        H.card('Which platform is working', `<ul class="otips mverdict">${verdict.map(v => `<li>${v}</li>`).join('')}</ul>`) +
        H.card('Spend and results by platform', H.table(cols, P.map(trow).concat(totRow ? [totRow] : []), 'mtbl'), `<button class="btn ghost sm" data-madd>${mAdd ? 'Close' : (L ? 'How to add a week' : '+ Add a week')}</button>`) +
        (mAdd ? H.card(L ? 'Add a week in the Sheet' : 'Add a week of numbers', L ? `<p class="small">Live mode reads the Operations Sheet. Add one row per platform per week to <b>M_Traffic</b> (Week of, Source, Campaign ID, Visits, Opt-ins, Quote requests, Spend $, Impressions, Clicks, Likes, Paying clients), then press Refresh.</p>` :
          `<form class="oform mform" id="mF"><input class="inp sm" type="date" name="wk" value="${monOf(H.TODAY)}" aria-label="Week of (Monday)"><select class="inp sm" name="src" aria-label="Platform">${plats.map(p => `<option>${p}</option>`).join('')}</select>
          <input class="inp sm" name="spend" inputmode="decimal" placeholder="Spend $"><input class="inp sm" name="impr" inputmode="numeric" placeholder="Impressions"><input class="inp sm" name="clicks" inputmode="numeric" placeholder="Clicks"><input class="inp sm" name="likes" inputmode="numeric" placeholder="Likes">
          <input class="inp sm" name="optins" inputmode="numeric" placeholder="Opt-ins"><input class="inp sm" name="quotes" inputmode="numeric" placeholder="Quote requests"><input class="inp sm" name="paying" inputmode="numeric" placeholder="Paying"><button class="btn sm">Add week</button></form>
          <p class="tiny">Takes about 5 minutes each Monday: spend, impressions, clicks and likes from Ads Manager / Google Ads; opt-ins and quote requests from the website (utm tags).</p>`) : '') +
        `<div class="ogrid2">` +
        H.card('Spend by platform', H.hbar(paid.length ? paid.map(x => ({ l: x.p, v: x.spend, c: pc(x.p) })) : [{ l: 'No paid ads in this range', v: 0 }], v => H.money(v))) +
        H.card('Likes vs quote requests', `<div class="mvs">${P.filter(x => x.likes || x.quotes).map(x => `<div class="mvs-r"><span class="mvs-l">${ptag(x.p)}</span><span class="mvs-b"><i style="width:${Math.max(2, x.likes / Math.max(1, ...P.map(y => y.likes)) * 100)}%;background:${pc(x.p)}"></i></span><span class="mvs-v">${n0(x.likes)} likes</span><span class="mvs-q ${x.quotes ? 'ok' : ''}">${x.quotes} quote req.</span></div>`).join('') || '<p class="empty">Nothing yet.</p>'}</div><p class="tiny">Likes show reach, not demand. A platform earns more budget only when it brings quote requests.</p>`) +
        `</div><div class="ogrid2">` +
        H.card('Ad budget (cap to ' + H.fds(d.mkt.capEnd) + ')', `<div class="mcap"><div class="mcap-t"><i style="width:${capPct}%;${spentCap > d.mkt.cap ? 'background:var(--red)' : ''}"></i></div><div class="row"><b>${H.money(spentCap)}</b> spent of <b>${H.money(d.mkt.cap)}</b><span class="sp"></span>${spentCap > d.mkt.cap ? H.pill('Over the cap', 'red') : H.pill(H.money(d.mkt.cap - spentCap) + ' left', 'green')}</div></div>
          <p class="tiny">Cap from the marketing plan (max $300 to end Feb). Google and Meta add 10% GST to Australian ad accounts; "as charged" includes it, and it can't be claimed back until WeQuote registers for GST.</p>
          <form class="row" id="capF" style="margin-top:8px"><label class="tiny">Cap $ <input class="inp sm r" name="cap" inputmode="decimal" value="${d.mkt.cap}"></label><label class="tiny">until <input class="inp sm" type="date" name="end" value="${d.mkt.capEnd}"></label><button class="btn ghost sm">Save</button></form>`) +
        H.card('Leads by source', H.hbar(Object.keys(leadsBySrc).length ? Object.entries(leadsBySrc).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v, c: pc(l) })) : [{ l: 'No leads yet', v: 0 }]), '<a class="olink" href="#/sales">Sales →</a>') +
        `</div>` +
        (campRows.length ? H.card('Campaigns: budget and targets', H.table([['Campaign'], ['Status'], ['Spent / budget', 'r'], ['Visits / target', 'r'], ['Opt-ins / target', 'r'], ['Quote req. / target', 'r']], campRows)) : '') +
        `<div class="ogrid2">` +
        H.card('Most-liked posts', `<ul class="olist">${topLiked.map(c => `<li><span>${ptag(platOf(c.ch))} ${c.link ? `<a href="${H.esc(c.link)}" target="_blank" rel="noopener">${H.esc(c.topic)}</a>` : H.esc(c.topic)}<small>${H.fds(c.date)} · ${n0(c.comments || 0)} comments · ${n0(c.visits || 0)} visits · ${n0(c.optins || 0)} opt-ins</small></span><b>${n0(c.likes)} ♥</b></li>`).join('') || '<li class="empty">No posts with results yet (M_Content).</li>'}</ul>`) +
        H.card('Likes and comments by platform', H.hbar(Object.keys(likeByCh).length ? Object.entries(likeByCh).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v, c: pc(l) })) : [{ l: 'No posts yet', v: 0 }], n0) +
          (act30.length ? `<p class="tiny" style="margin-top:10px">Outreach touches, last 30 days: ${Object.entries(actBy).map(([k, v]) => H.esc(k) + ' ' + v).join(' · ')}</p>` : '')) +
        `</div>` +
        H.card('Where the numbers come from', `<ul class="otips">
          <li><b>Now (free):</b> each Monday, copy spend, impressions, clicks and likes from Meta Ads Manager and Google Ads into M_Traffic, and post results into M_Content. The portal reads them.</li>
          <li><b>Recommended tool:</b> Metricool. One login for Facebook, Instagram, LinkedIn, Google Business Profile, TikTok and YouTube, with a shared inbox and Google Ads / Meta Ads reporting. Free plan covers 1 brand (no LinkedIn); Starter about US$20/month billed yearly adds LinkedIn; Advanced about US$53/month yearly adds the API that would fill these tabs automatically.</li>
          <li><b>Free automatic option later:</b> a Google Ads script that writes weekly spend to the Sheet, and an n8n flow that reads Meta Ads results. Only worth it once spend is regular.</li></ul>`) +
        `<div class="mgrid">${organic()}</div>`,
      bind(el, re) {
        el.querySelectorAll('[data-mr]').forEach(b => b.onclick = () => { d.mkt.range = b.dataset.mr; H.save(); re(); });
        const ma = el.querySelector('[data-madd]'); if (ma) ma.onclick = () => { mAdd = !mAdd; re(); };
        const f = el.querySelector('#mF');
        if (f) f.onsubmit = e => {
          e.preventDefault(); const F = new FormData(f), num = k => Math.max(0, parseFloat(F.get(k)) || 0);
          const row = { wk: monOf(F.get('wk') || H.TODAY), src: F.get('src'), camp: '', spend: num('spend'), impr: num('impr'), clicks: num('clicks'), likes: num('likes'), visits: num('clicks'), optins: num('optins'), quotes: num('quotes'), paying: num('paying') };
          d.traffic.push(row); H.save(); re('Week added for ' + row.src);
        };
        const cf = el.querySelector('#capF');
        if (cf) cf.onsubmit = e => { e.preventDefault(); const F = new FormData(cf); d.mkt.cap = Math.max(0, parseFloat(F.get('cap')) || 0); d.mkt.capEnd = F.get('end') || d.mkt.capEnd; H.save(); re('Budget cap saved'); };
      }
    };
  }
  function organic() {
    const ch = [
      { c: 'Website', m: [['Visitors', 412], ['Price quiz started', 58], ['Quiz finished', 31], ['Paid', 4]], note: 'Connect Google Analytics 4 for live numbers.' },
      { c: 'Google search (SEO)', m: [['Impressions', 3260], ['Clicks', 88], ['Avg position', 18.4]], note: 'Connect Google Search Console.' },
      { c: 'Email (opted-in only)', m: [['Subscribers', 37], ['Open rate', '52%'], ['Click rate', '9%'], ['Unsubscribes', 0]], note: 'Only people who asked to hear from us (Spam Act).' }
    ];
    return ch.map(x => H.card(x.c + ' <span class="osample">Sample</span>', `<dl class="mstat">${x.m.map(([k, v]) => `<div><dt>${H.esc(k)}</dt><dd>${H.esc(typeof v === 'number' ? v.toLocaleString('en-AU') : v)}</dd></div>`).join('')}</dl><p class="tiny">${H.esc(x.note)}</p>`)).join('');
  }

  /* ================================================================ SOCIAL INBOX */
  const CAT = { question: ['Question', 'blue'], bad: ['Bad', 'red'], good: ['Good', 'green'], spam: ['Spam', ''], neutral: ['Other', ''] };
  const RX = {
    spam: /(crypto|bitcoin|forex|follow (me|back)|check (out )?my (page|profile)|promo code|whatsapp\s*\+?\d|earn \$?\d|giveaway|work from home|dm me for|onlyfans|sugar daddy)/i,
    bad: /(scam|rip.?off|rubbish|terrible|awful|useless|worst|waste of|never again|rude|disappoint|a joke|dodgy|didn'?t (reply|respond|call|turn up)|no one (replied|called|rang)|one star|1 star|complain|overpriced|ignored|unprofessional|took longer|late again|not happy)/i,
    question: /\?|^\s*(how|what|when|where|who|why|can|do|does|is|are|could|would|will)\b|\b(how much|do you (cover|do|work)|are you open)\b/i,
    good: /(thank|thanks|great|love|awesome|legend|helpful|brilliant|recommend|amazing|well done|top job|5 stars?|five stars?|cheers|nice work|saved (me|us|our)|so true|spot on|100%|🙌|👏|🔥)/i,
    lead: /(tender|my job|our job|project|quote for|price for|need (a |some )?quotes?|how much|pricing|charge)/i
  };
  // safe answers to common questions (no prices promised, no commitments). Claude drafts the rest in live mode.
  const FAQ = [
    { k: 'price', rx: /(how much|what do you charge|your (price|fee|rate)s?|pricing|what does it cost|cost to use|charge for)/i, a: 'Our prices are listed upfront at wequote.com.au. Send us the tender details through the website and we will confirm the price before we start.' },
    { k: 'area', rx: /(regional|geelong|ballarat|bendigo|sydney|brisbane|interstate|outside melbourne|do you cover|which areas?)/i, a: 'We are starting with Melbourne jobs and adding regional Victoria soon. Send the job details through wequote.com.au and we will tell you straight away if we can cover it.' },
    { k: 'subbie', rx: /(get on your (list|books)|join your|i'?m a (painter|subbie|tradie|plasterer|electrician)|work with you as a|send me (jobs|rfqs))/i, a: 'Thanks for reaching out! Subbies can register their trade and area at wequote.com.au. We only send RFQs to people who opt in.' },
    { k: 'how', rx: /(how does (it|this) work|what do you (do|guys do)|what is wequote)/i, a: 'We chase subcontractor quotes for builders and estimators: you send the tender docs, we send the RFQs, chase the subbies and give you a side-by-side comparison. More at wequote.com.au.' },
    { k: 'hours', rx: /(open on|opening hours|saturday|sunday|weekend|what hours|business hours)/i, a: 'We reply Monday to Friday, 8 am to 6 pm. Leave your details at wequote.com.au or email hello@wequote.com.au and we will get back to you first thing.' },
    { k: 'trades', rx: /(which trades|what trades|do you do (electrical|plumbing|tiling|ceilings|flooring|joinery))/i, a: 'We are starting with commercial painting and adding more trades. Send us the job at wequote.com.au and we will let you know what we can cover.' }
  ];
  const first = w => String(w || '').replace(/[@_.]/g, ' ').trim().split(/\s+/)[0] || 'there';
  function classify(it) {
    const cfg = DB().socCfg, t = it.text || '', sheetCat = (it.cat || '').toLowerCase();
    let cat = CAT[sheetCat] ? sheetCat : '';
    if (!cat) {
      if (RX.spam.test(t)) cat = 'spam';
      else if (RX.bad.test(t) || (it.stars && it.stars <= 2)) cat = 'bad';
      else if (RX.question.test(t)) cat = 'question';
      else if (RX.good.test(t) || it.stars >= 4) cat = 'good';
      else cat = 'neutral';
    }
    const faq = cat === 'question' ? FAQ.find(f => f.rx.test(t)) : null;
    const lead = cat === 'question' && RX.lead.test(t);
    const hit = (+it.likes || 0) >= (cfg.hitLikes || 25);
    const needs = cat === 'bad' || (cat === 'question' && (!faq || lead)) || (it.stars && it.stars <= 3);
    let draft = '';
    const nm = first(it.who);
    if (cat === 'good') draft = it.kind === 'Review' ? `Thanks so much for the review, ${nm}. Really glad it helped. Good luck with the next tender!` : hit ? `Thanks ${nm}! Glad this one rang true. 🙌` : `Thanks ${nm}, really appreciate it!`;
    else if (cat === 'bad') draft = `Sorry to hear that, ${nm}. That's not the experience we want anyone to have. Could you message us or email hello@wequote.com.au with the job details so we can look into it properly today?`;
    else if (cat === 'question') draft = faq ? (it.kind === 'Message' ? `Hi ${nm}, ` : `Hi ${nm}, `) + faq.a.charAt(0).toLowerCase() + faq.a.slice(1) : `Good question, ${nm}. We'll come back to you on this shortly.`;
    if (lead && cat === 'question') draft += ' Happy to have a quick chat about your job too: send us a message with the tender close date.';
    return { cat, faq: faq ? faq.k : '', lead, hit, needs, draft };
  }
  const st = it => { const s = DB().socSt[it.id] = DB().socSt[it.id] || {}; return s; };
  // one view of an item: sheet/sample fields + classification + what Tam has done in the portal
  function view(it) {
    const c = classify(it), s = st(it);
    const status = s.status || it.status || 'New';
    const done = /replied|done|hidden|resolved/i.test(status);
    const flag = s.flag != null ? s.flag : c.needs;
    return Object.assign({}, it, c, { status, done, flag: flag && !done, draft: s.draft != null ? s.draft : c.draft, reply: s.reply || it.reply || '', ticket: s.ticket || '', log: s.log || [] });
  }
  function ticketOf(v) { return v.ticket ? (DB().tickets || []).find(t => t.id === v.ticket) : null; }
  const stamp = () => { const n = new Date(); return H.TODAY + 'T' + String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); };
  function toSupport(v, auto) {
    const d = DB(); if (!d.tickets) d.tickets = [];
    if (v.ticket && ticketOf(v)) return ticketOf(v);
    const t = { id: 'SUP-S' + v.id.replace(/\W/g, '').slice(-4).toUpperCase(), soc: v.id, client: '', who: v.who + ' (' + ((PLAT[v.plat] || {}).short || v.plat) + ')', ch: v.plat + ' ' + String(v.kind || 'comment').toLowerCase(),
      subj: (v.cat === 'bad' ? 'Complaint: ' : v.lead ? 'Possible job: ' : 'Question: ') + String(v.text).slice(0, 80), opened: stamp(), status: 'Open', owner: 'Tam', pri: v.cat === 'bad' || v.hit ? 'High' : 'Normal', note: 'From Social inbox' + (auto ? ' (auto)' : '') };
    d.tickets.unshift(t);
    const s = st(v); s.ticket = t.id; (s.log = s.log || []).push({ at: stamp(), text: 'Sent to Customer support as ' + t.id + (auto ? ' (rule: flagged questions go to support)' : '') });
    return t;
  }
  // flagged questions and complaints go to Customer support automatically when the rule is on
  function sync(helpers) {
    H = helpers || H; if (!H) return 0; const d = ensure(); let n = 0;
    if (!d.socCfg.toSupport) return 0;
    d.social.forEach(it => { const v = view(it); if (v.flag && !v.done && !v.ticket && (v.cat === 'question' || v.cat === 'bad')) { toSupport(v, true); n++; } });
    if (n) H.save();
    return n;
  }
  function flagged(helpers) { H = helpers || H; if (!H) return 0; ensure(); return DB().social.map(view).filter(v => v.flag).length; }

  let sFilter = 'me', sPlat = '', sOpen = '', sTest = false, sConfirm = '';
  const RULES = [
    { k: 'good', l: 'Good comments and reviews', opts: [['off', 'Do nothing'], ['draft', 'Draft a thank-you, I approve'], ['auto', 'Auto-send the thank-you']] },
    { k: 'question', l: 'Questions', opts: [['off', 'Do nothing'], ['draft', 'Draft an answer, I approve'], ['auto', 'Auto-send standard answers only (hours, area, how it works, joining)']] },
    { k: 'bad', l: 'Bad comments and low reviews', opts: [['off', 'Just flag it'], ['draft', 'Draft an apology, I approve']] },
    { k: 'spam', l: 'Spam', opts: [['off', 'Show it so I can hide it']] }
  ];
  function autoReply(it) {
    const d = DB(), v = view(it), rule = d.socCfg[v.cat];
    if (rule !== 'auto' || v.done) return false;
    if (v.cat === 'question' && (!v.faq || v.lead || v.faq === 'price')) return false;   // never auto-answer price or a possible job
    if (v.cat !== 'good' && v.cat !== 'question') return false;
    const s = st(it); s.status = 'Auto-replied'; s.reply = v.draft; (s.log = s.log || []).push({ at: stamp(), text: 'Auto-reply sent by rule (' + v.cat + ')' + (live() ? '' : ' · demo, nothing was posted') });
    return true;
  }

  function socialView(ctx, helpers) {
    H = helpers; const d = ensure(), L = live(); sync();
    const all = d.social.map(view).sort((a, b) => (b.flag - a.flag) || (b.hit - a.hit) || String(b.at).localeCompare(String(a.at)));
    const byF = {
      me: v => v.flag, question: v => v.cat === 'question' && !v.done, bad: v => v.cat === 'bad', hit: v => v.hit, good: v => v.cat === 'good', spam: v => v.cat === 'spam' && !v.done, done: v => v.done, all: () => true
    };
    const rows = all.filter(byF[sFilter] || byF.all).filter(v => !sPlat || v.plat === sPlat);
    const cnt = k => all.filter(byF[k]).length;
    const platsIn = [...new Set(all.map(v => v.plat))];
    const auto = all.filter(v => v.status === 'Auto-replied').length;
    const sent = d.socCfg;

    const cardOf = v => {
      const tk = ticketOf(v), open = sOpen === v.id || v.flag;
      const stars = v.stars ? '<span class="sstars">' + '★'.repeat(v.stars) + '☆'.repeat(5 - v.stars) + '</span>' : '';
      return `<article class="scard ${v.flag ? 'flagged' : ''} ${v.done ? 'done' : ''} c-${v.cat}" data-id="${H.esc(v.id)}">
        <div class="row wrapflex">${ptag(v.plat)}<span class="tiny">${H.esc(v.kind)}</span><b class="swho">${H.esc(v.who)}</b>${stars}<span class="sp"></span>
          ${v.hit ? H.pill('Hit · ' + n0(v.likes) + ' likes', 'amber') : v.likes ? `<span class="tiny">♥ ${n0(v.likes)}</span>` : ''}${H.pill(CAT[v.cat][0], CAT[v.cat][1])}${v.lead ? H.pill('Possible job', 'green') : ''}${v.flag ? H.pill('🚩 You answer', 'red') : ''}${v.done ? H.pill(v.status, 'green') : ''}
          <span class="tiny">${H.esc(String(v.at).slice(0, 10) ? H.rel(String(v.at).slice(0, 10)) : '')} ${H.esc(String(v.at).slice(11, 16))}</span></div>
        <p class="stext">${H.esc(v.text)}</p>${v.post ? `<div class="tiny">On: ${v.link ? `<a href="${H.esc(v.link)}" target="_blank" rel="noopener">${H.esc(v.post)}</a>` : H.esc(v.post)}</div>` : ''}
        ${v.reply ? `<div class="sreply"><span class="tiny">Our reply</span>${H.esc(v.reply)}</div>` : ''}
        ${tk ? `<div class="tiny">In Customer support: <a href="#/support">${H.esc(tk.id)}</a> · ${H.esc(tk.status)}</div>` : ''}
        ${open && !v.done && v.cat !== 'spam' ? `<textarea class="inp sdraft" data-draft="${H.esc(v.id)}" rows="2" placeholder="Write a reply">${H.esc(v.draft)}</textarea>` : ''}
        <div class="row wrapflex sact">
          ${!v.done && v.cat !== 'spam' ? (open ? `<button class="btn sm" data-send="${H.esc(v.id)}">Approve and send</button>` : `<button class="btn ghost sm" data-open="${H.esc(v.id)}">Reply</button>`) : ''}
          ${!v.done ? `<button class="btn ghost sm" data-flag="${H.esc(v.id)}">${v.flag ? 'Unflag' : '🚩 Flag for me'}</button>` : ''}
          ${!tk && !v.done && v.cat !== 'spam' ? `<button class="btn ghost sm" data-sup="${H.esc(v.id)}">To Customer support</button>` : ''}
          ${v.lead ? `<button class="btn ghost sm" data-lead="${H.esc(v.id)}">Add to Sales</button>` : ''}
          ${v.cat === 'spam' && !v.done ? `<button class="btn ghost sm" data-hide="${H.esc(v.id)}">Hide spam</button>` : ''}
          ${!v.done ? `<button class="btn ghost sm" data-done="${H.esc(v.id)}">Done, no reply</button>` : `<button class="btn ghost sm" data-undo="${H.esc(v.id)}">Reopen</button>`}
        </div>
        ${v.log.length ? `<div class="tiny slog">${v.log.slice(-2).map(l => H.esc(l.at.replace('T', ' ') + ' · ' + l.text)).join('<br>')}</div>` : ''}
      </article>`;
    };

    const ruleSel = r => `<label class="srule"><span>${r.l}</span><select class="sel" data-rule="${r.k}" ${r.opts.length < 2 ? 'disabled' : ''}>${r.opts.map(([k, l]) => `<option value="${k}" ${sent[r.k] === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
    const sent7 = {}; all.forEach(v => { const p = v.plat; sent7[p] = sent7[p] || { g: 0, b: 0, q: 0 }; if (v.cat === 'good') sent7[p].g++; if (v.cat === 'bad') sent7[p].b++; if (v.cat === 'question') sent7[p].q++; });

    return {
      html: H.head('Social inbox', 'Every comment, message and review from the WeQuote accounts in one list, sorted for you. Flagged items are the ones you need to answer yourself.', H.sample) +
        (L ? '' : `<div class="onote">Sample comments. Live: the social tool (Metricool, or Meta Business Suite for Facebook and Instagram) copies new comments into the Sheet tab M_Social and sends the replies you approve here. Nothing is posted from this demo.</div>`) +
        H.kpis([H.kpi(cnt('me'), '🚩 You answer', cnt('me') ? 'hot' : ''), H.kpi(cnt('question'), 'Open questions', cnt('question') ? 'warn' : ''), H.kpi(all.filter(v => v.cat === 'bad' && !v.done).length, 'Bad (open)', all.some(v => v.cat === 'bad' && !v.done) ? 'hot' : ''),
          H.kpi(cnt('hit'), 'Hits', '', (d.socCfg.hitLikes || 25) + '+ likes'), H.kpi(cnt('good'), 'Good'), H.kpi(auto, 'Auto-replies sent', '', Object.values(d.socCfg).includes('auto') ? 'rules on' : 'all off')]) +
        `<div class="row wrapflex" style="margin-bottom:12px"><div class="chips">${[['me', '🚩 You answer'], ['question', 'Questions'], ['bad', 'Bad'], ['hit', 'Hits'], ['good', 'Good'], ['spam', 'Spam'], ['done', 'Done'], ['all', 'All']].map(([k, l]) => `<button class="chip ${sFilter === k ? 'on' : ''}" data-sf="${k}">${l}<span class="c">${cnt(k)}</span></button>`).join('')}</div><span class="sp"></span>
          <select class="sel" data-sp aria-label="Platform"><option value="">All platforms</option>${platsIn.map(p => `<option ${sPlat === p ? 'selected' : ''}>${H.esc(p)}</option>`).join('')}</select></div>` +
        `<div class="sgrid"><div class="slist">${rows.map(cardOf).join('') || `<p class="empty">${sFilter === 'me' ? 'Nothing waiting on you. 🎉' : 'Nothing here.'}</p>`}</div><aside>` +
        H.card('Auto-reply rules', RULES.map(ruleSel).join('') +
          (sConfirm ? `<div class="sconfirm"><b>Turn on auto-send for ${H.esc(RULES.find(r => r.k === sConfirm).l.toLowerCase())}?</b><p class="tiny">Replies will post publicly in WeQuote's name without you seeing them first. Price questions, possible jobs and complaints are never auto-answered.</p><div class="row"><button class="btn sm" data-auto-yes>Yes, turn on</button><button class="btn ghost sm" data-auto-no>Keep drafts</button></div></div>` : '') +
          `<label class="srule chk"><input type="checkbox" data-tosup ${d.socCfg.toSupport ? 'checked' : ''}> Send flagged questions and complaints to Customer support</label>
          <label class="srule"><span>A "hit" is a comment with at least</span><span><input class="inp sm r" data-hitl inputmode="numeric" value="${d.socCfg.hitLikes || 25}" style="width:70px"> likes</span></label>
          <p class="tiny">Default is drafts only: nothing is posted until you press Approve and send. Never hide or delete a genuine negative comment or review (ACCC: removing negative reviews can mislead customers). Hide only spam, abuse or someone's personal details.</p>`) +
        H.card('Mood by platform', `<ul class="olist">${Object.entries(sent7).map(([p, x]) => `<li><span>${ptag(p)}</span><span class="tiny"><b style="color:var(--green)">${x.g} good</b> · <b style="color:var(--red)">${x.b} bad</b> · ${x.q} questions</span></li>`).join('') || '<li class="empty">No comments yet.</li>'}</ul>`) +
        H.card('Test the sorter', sTest ? `<form id="sT" class="stest"><select class="inp sm" name="plat">${Object.keys(PLAT).filter(p => !/Google Ads|Website|Other/.test(p)).map(p => `<option>${p}</option>`).join('')}</select><select class="inp sm" name="kind"><option>Comment</option><option>Message</option><option>Review</option><option>Ad comment</option></select>
          <input class="inp sm" name="who" placeholder="From (name)"><textarea class="inp" name="text" rows="2" placeholder="Paste or type a comment" required></textarea><input class="inp sm" name="likes" inputmode="numeric" placeholder="Likes"><button class="btn sm">Sort it</button></form>` :
          `<p class="small">Paste a real comment to see how it would be sorted, flagged and answered.</p><button class="btn ghost sm" data-test>Try one</button>`) +
        `</aside></div>`,
      bind(el, re) {
        const find = id => d.social.find(x => x.id === id);
        el.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => { sFilter = b.dataset.sf; re(); });
        const sp = el.querySelector('[data-sp]'); if (sp) sp.onchange = () => { sPlat = sp.value; re(); };
        el.querySelectorAll('[data-draft]').forEach(t => t.oninput = () => { st(find(t.dataset.draft)).draft = t.value; H.save(); });
        el.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { sOpen = b.dataset.open; re(); });
        el.querySelectorAll('[data-send]').forEach(b => b.onclick = () => {
          const it = find(b.dataset.send), v = view(it), s = st(it), txt = (s.draft != null ? s.draft : v.draft).trim();
          if (!txt) return re('Write a reply first');
          s.status = 'Replied'; s.reply = txt; s.flag = false; (s.log = s.log || []).push({ at: stamp(), text: L ? 'Approved by you; sent to the social tool to post' : 'Approved by you (demo: nothing was posted)' });
          const tk = ticketOf(v); if (tk && tk.status !== 'Resolved') tk.status = 'Resolved';
          sOpen = ''; H.save(); re(L ? 'Reply approved' : 'Reply approved (demo, not posted)');
        });
        el.querySelectorAll('[data-flag]').forEach(b => b.onclick = () => { const it = find(b.dataset.flag), v = view(it); st(it).flag = !v.flag; H.save(); re(v.flag ? 'Unflagged' : 'Flagged for you'); });
        el.querySelectorAll('[data-sup]').forEach(b => b.onclick = () => { const it = find(b.dataset.sup), t = toSupport(view(it)); st(it).flag = true; H.save(); re('Sent to Customer support as ' + t.id); });
        el.querySelectorAll('[data-lead]').forEach(b => b.onclick = () => {
          const it = find(b.dataset.lead), v = view(it); d.leads = d.leads || [];
          if (d.leads.some(l => l.soc === it.id)) return re('Already in Sales');
          d.leads.unshift({ id: 'L-S' + it.id.replace(/\W/g, '').slice(-4), soc: it.id, co: v.who + ' (' + v.plat + ')', who: '', stage: 'New', value: 0, next: 'Reply, then ask them to send the job through the website', due: H.addD(1), src: v.plat });
          (st(it).log = st(it).log || []).push({ at: stamp(), text: 'Added to Sales as a new lead. No marketing emails unless they opt in.' }); H.save(); re('Added to Sales');
        });
        el.querySelectorAll('[data-hide]').forEach(b => b.onclick = () => { const it = find(b.dataset.hide); const s = st(it); s.status = 'Hidden'; (s.log = s.log || []).push({ at: stamp(), text: L ? 'Hide requested in the social tool' : 'Hidden (demo)' }); H.save(); re('Spam hidden'); });
        el.querySelectorAll('[data-done]').forEach(b => b.onclick = () => { const it = find(b.dataset.done); const s = st(it); s.status = 'Done'; s.flag = false; (s.log = s.log || []).push({ at: stamp(), text: 'Marked done without a reply' }); H.save(); re('Marked done'); });
        el.querySelectorAll('[data-undo]').forEach(b => b.onclick = () => { const it = find(b.dataset.undo); const s = st(it); s.status = 'New'; delete s.flag; H.save(); re('Reopened'); });
        el.querySelectorAll('[data-rule]').forEach(s => s.onchange = () => {
          if (s.value === 'auto') { sConfirm = s.dataset.rule; return re(); }
          d.socCfg[s.dataset.rule] = s.value; H.save(); re('Rule saved');
        });
        const ay = el.querySelector('[data-auto-yes]'); if (ay) ay.onclick = () => { d.socCfg[sConfirm] = 'auto'; sConfirm = ''; let n = 0; d.social.forEach(it => { if (autoReply(it)) n++; }); H.save(); re('Auto-send on' + (n ? ' · ' + n + ' sent' : '')); };
        const an = el.querySelector('[data-auto-no]'); if (an) an.onclick = () => { sConfirm = ''; re(); };
        const ts = el.querySelector('[data-tosup]'); if (ts) ts.onchange = () => { d.socCfg.toSupport = ts.checked; H.save(); re(ts.checked ? 'Flagged items go to Customer support' : 'Rule off'); };
        const hl = el.querySelector('[data-hitl]'); if (hl) hl.onchange = () => { d.socCfg.hitLikes = Math.max(1, parseInt(hl.value, 10) || 25); H.save(); re('Hit level saved'); };
        const tb = el.querySelector('[data-test]'); if (tb) tb.onclick = () => { sTest = true; re(); };
        const tf = el.querySelector('#sT');
        if (tf) tf.onsubmit = e => {
          e.preventDefault(); const F = new FormData(tf);
          const it = { id: 'SOC-T' + Date.now().toString(36).slice(-5), plat: F.get('plat'), kind: F.get('kind'), who: (F.get('who') || 'Test person').slice(0, 60), post: 'Test', text: String(F.get('text') || '').slice(0, 1000), at: H.TODAY + ' ' + stamp().slice(11), likes: parseInt(F.get('likes'), 10) || 0, stars: F.get('kind') === 'Review' ? 0 : 0, link: '', cat: '', status: '', reply: '', sample: true };
          if (L) return re('Live mode: add test rows to the M_Social tab instead');
          d.social.unshift(it); const sentAuto = autoReply(it); sync(); const v = view(it);
          sFilter = 'all'; sOpen = it.id; sTest = false; H.save();
          re('Sorted as ' + CAT[v.cat][0] + (v.hit ? ', hit' : '') + (v.flag ? ', flagged for you' : '') + (sentAuto ? ', auto-replied' : ''));
        };
      }
    };
  }

  window.WQSocial = { marketing, inbox: socialView, sync, flagged, classify: it => { return classify(it); }, platOf };
})();
