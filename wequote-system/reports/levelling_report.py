"""WeQuote quote levelling report (builder-facing) for one trade package.

    python3 -I levelling_report.py <workbook.xlsx> <PACKAGE_ID> <out_dir> [--draft] [--sample]

Reads the Operations workbook (download the Google Sheet as .xlsx: File > Download > Microsoft Excel),
works out ranks, adjusted prices and flags itself (so it doesn't depend on cached formula values),
and writes <PACKAGE_ID>_Levelling-Report.html and .pdf to out_dir.
--draft  adds a DRAFT badge (use until Tam has checked it)
--sample adds a SAMPLE / TEST DATA badge (for demo files only)
The PDF is printed with the Chromium that ships with Playwright; set CHROME=/path/to/chrome to use another.
"""
import sys, os, html, datetime as dt, subprocess, statistics, shutil
import openpyxl

HDR = 4
def table(ws):
    heads = [str(c.value).strip() if c.value is not None else '' for c in ws[HDR]]
    rows = []
    for r in ws.iter_rows(min_row=HDR + 1, values_only=True):
        d = {h: v for h, v in zip(heads, r) if h}
        rows.append(d)
    return rows
def s(v): return '' if v is None else str(v).strip()
def num(v):
    try: return float(v) if v not in (None, '') and not str(v).startswith('=') else None
    except ValueError: return None
def money(v, dp=0): return '' if v is None else f"${v:,.{dp}f}"
def pct(v): return '' if v is None else f"{v:+.0%}"
def date(v):
    if isinstance(v, (dt.date, dt.datetime)): return v.strftime('%-d %b %Y')
    return s(v)
E = html.escape

def build(wb_path, pkg_id, out_dir, draft=False, sample=False):
    wb = openpyxl.load_workbook(wb_path, data_only=False)
    P = {s(r.get('Job no.')) + '-' + s(r.get('Trade code')): r for r in table(wb['C_Packages']) if s(r.get('Job no.'))}
    if pkg_id not in P: sys.exit(f'Package {pkg_id} not found on C_Packages')
    pkg = P[pkg_id]
    job = next((r for r in table(wb['C_Jobs']) if s(r.get('Job no.')) == s(pkg['Job no.'])), {})
    builders = {s(r.get('Builder ID')): r for r in table(wb['A_Builders']) if s(r.get('Builder ID'))}
    subs = {s(r.get('Sub ID')): r for r in table(wb['B_Subcontractors']) if s(r.get('Sub ID'))}
    lists = wb['Lists']
    trade_name = next((s(lists.cell(r, 2).value) for r in range(5, 80) if s(lists.cell(r, 1).value) == s(pkg['Trade code'])), s(pkg['Trade code']))
    outlier = 0.25
    for r in range(5, 40):
        if s(lists.cell(r, 14).value).startswith('Outlier flag'): outlier = num(lists.cell(r, 15).value) or 0.25
    rfqs = [r for r in table(wb['D_RFQ_Log']) if s(r.get('RFQ ID')).startswith(pkg_id + '-') or s(r.get('Package ID')) == pkg_id]
    lines = []
    for r in table(wb['E_Levelling']):
        if s(r.get('Package ID')) != pkg_id or not s(r.get('Sub ID')): continue
        q = num(r.get('Quoted ex-GST'))
        if q is None: continue
        sub = subs.get(s(r['Sub ID']), {})
        gap = num(r.get('Gap adjustment ex-GST')) or 0.0
        ins = s(sub.get('Insurance status'))
        if ins.startswith('='):  # formula not evaluated in this file: work it out from the expiry date
            exp = sub.get('Public liability expiry')
            if isinstance(exp, dt.datetime): exp = exp.date()
            ins = ('Current' if exp >= dt.date.today() else 'Expired') if isinstance(exp, dt.date) else 'Check'
        lines.append(dict(sub_id=s(r['Sub ID']), name=s(sub.get('Company name')) or s(r['Sub ID']), quoted=q, gap=gap, adj=q + gap,
            ref=s(r.get('Quote ref / date')), validity=s(r.get('Validity (days)')), programme=s(r.get('Programme / lead time')),
            scope=s(r.get('Scope complete?')), excl=s(r.get('Exclusions / qualifications')), rec=s(r.get('Recommend (Y)')).upper() == 'Y',
            notes=s(r.get('Notes')), insurance=ins or 'Check'))
    if not lines: sys.exit(f'No quotes on E_Levelling for {pkg_id}')
    lines.sort(key=lambda x: x['adj'])
    avg = statistics.mean(x['adj'] for x in lines)
    for i, x in enumerate(lines):
        x['rank'] = 1 + sum(1 for y in lines if y['adj'] < x['adj'])
        x['vs'] = x['adj'] / avg - 1 if avg else None
        f = [] if len(lines) < 2 else (['Low - check scope'] if x['vs'] < -outlier else ['High'] if x['vs'] > outlier else [])
        if x['insurance'] in ('Expired', 'Check', 'CHECK ID'): f.append('Insurance: ' + x['insurance'].lower())
        x['flag'] = ', '.join(f)
    rec = next((x for x in lines if x['rec']), None)
    area = num(job.get('Floor area (m²)'))
    invited = len(rfqs)
    declined = sum(1 for r in rfqs if s(r.get('Status')) == 'Declined')
    nores = sum(1 for r in rfqs if s(r.get('Status')) in ('No response', 'Unsubscribed'))
    lo, hi = lines[0]['adj'], lines[-1]['adj']
    builder = builders.get(s(job.get('Builder ID')), {})
    proj = s(job.get('Project name')).replace('SAMPLE - ', '')
    today = dt.date.today()
    badge = 'SAMPLE · TEST DATA' if sample else 'DRAFT' if draft else ''

    def row(x):
        cls = ' class="rec"' if x['rec'] else ''
        return (f"<tr{cls}><td class='c'>{x['rank']}</td><td><b>{E(x['name'])}</b>{'<span class=\"pill\">Recommended</span>' if x['rec'] else ''}<div class='sm'>{E(x['ref'])}</div></td>"
                f"<td class='r'>{money(x['quoted'])}</td><td class='r'>{money(x['gap']) if x['gap'] else '–'}</td><td class='r'><b>{money(x['adj'])}</b>"
                f"{'<div class=sm>' + money(x['adj'] / area, 2) + '/m²</div>' if area else ''}</td><td class='r'>{pct(x['vs'])}</td>"
                f"<td>{E(x['scope'] or '–')}</td><td class='nw'>{E(x['validity'] + ' days' if x['validity'] else '–')}</td><td>{E(x['programme'] or '–')}</td>"
                f"<td>{E(x['insurance'])}</td><td class='flag'>{E(x['flag'])}</td></tr>")
    excl = ''.join(f"<div class='ex'><h4>{E(x['name'])}</h4><p>{E(x['excl']) or 'None stated.'}</p>"
                   f"{'<p class=gap>Our allowance for gaps: ' + money(x['gap']) + (' – ' + E(x['notes']) if x['notes'] else '') + '</p>' if x['gap'] else ''}</div>" for x in lines)
    rec_html = (f"<p><b>{E(rec['name'])}</b> at <b>{money(rec['adj'])} ex-GST</b> (adjusted), ranked {rec['rank']} of {len(lines)}.</p>"
                f"<p>{E(rec['notes']) or 'Lowest like-for-like price with a complete scope.'}</p>") if rec else "<p class='warn'>No quote marked as recommended yet. Mark one with Recommend = Y on E_Levelling before issuing.</p>"
    scope_rows = [('Scope basis', pkg.get('Scope sheets / spec refs')), ('Supply / install', pkg.get('Supply / install responsibility')),
                  ('Clarifications / exclusions', pkg.get('Clarifications / exclusions')), ('Documents priced', pkg.get('Doc revisions issued'))]
    scope_html = ''.join(f"<tr><th>{E(k)}</th><td>{E(s(v)) or '–'}</td></tr>" for k, v in scope_rows)
    doc = f"""<!DOCTYPE html><html lang="en-AU"><head><meta charset="utf-8"><title>{E(pkg_id)} quote levelling report</title><style>
@page {{ size: A4 landscape; margin: 10mm 12mm 10mm; }}
* {{ box-sizing: border-box; }}
body {{ font-family: 'Hanken Grotesk', Inter, Arial, sans-serif; color: #1A1A1A; font-size: 9pt; line-height: 1.35; margin: 0; }}
header {{ display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #E8262C; padding-bottom: 6px; margin-bottom: 8px; }}
.brand {{ font-weight: 800; font-size: 20pt; letter-spacing: -0.5px; }} .brand span {{ color: #E8262C; }}
.tag {{ font-size: 8.5pt; color: #666; }}
h1 {{ font-size: 15pt; margin: 0 0 2px; }} h2 {{ font-size: 10.5pt; margin: 10px 0 4px; }} h4 {{ margin: 0 0 2px; font-size: 9.5pt; }}
.meta {{ text-align: right; font-size: 8.5pt; color: #444; }}
.badge {{ display: inline-block; background: #E8262C; color: #fff; font-weight: 700; padding: 2px 8px; border-radius: 3px; font-size: 8.5pt; margin-bottom: 4px; }}
.kpis {{ display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 4px 0 6px; }}
.kpi {{ background: #F5F5F4; border-radius: 6px; padding: 6px 10px; }} .kpi b {{ display: block; font-size: 13pt; }} .kpi span {{ font-size: 8pt; color: #555; }}
.kpi.hl {{ background: #FFD9D7; }}
table.q {{ width: 100%; border-collapse: collapse; }}
table.q th {{ text-align: left; font-size: 8pt; color: #555; font-weight: 600; border-bottom: 1px solid #1A1A1A; padding: 4px 5px; }}
table.q td {{ border-bottom: 1px solid #E4E4E2; padding: 5px; vertical-align: top; }}
table.q tr.rec td {{ background: #FFF1F0; }}
.r {{ text-align: right; white-space: nowrap; }} .nw {{ white-space: nowrap; }} .c {{ text-align: center; }} .sm {{ font-size: 7.5pt; color: #666; }}
.pill {{ background: #E8262C; color: #fff; font-size: 7pt; padding: 1px 5px; border-radius: 8px; margin-left: 6px; font-weight: 700; }}
.flag {{ color: #B3141A; font-weight: 600; font-size: 8pt; }}
.cols {{ display: grid; grid-template-columns: 0.9fr 1.2fr 1.1fr; gap: 16px; }}
table.kv {{ border-collapse: collapse; width: 100%; }} table.kv th {{ text-align: left; width: 32%; font-weight: 600; color: #555; padding: 3px 6px 3px 0; vertical-align: top; }} table.kv td {{ padding: 3px 0; }}
.ex {{ margin-bottom: 6px; }} .ex p {{ margin: 0; }} .gap {{ color: #8A5A00; font-size: 8.5pt; }}
.warn {{ color: #B3141A; font-weight: 700; }}
.note {{ font-size: 7pt; color: #555; border-top: 1px solid #E4E4E2; margin-top: 8px; padding-top: 5px; }}
.note p {{ margin: 0 0 2px; }} .note {{ break-inside: avoid; }}
.pb {{ break-before: page; }}
</style></head><body>
<header><div><div class="brand">We<span>Quote</span></div><div class="tag">WeQuote. You build.</div></div>
<div class="meta">{f'<div class="badge">{badge}</div><br>' if badge else ''}<b>Quote levelling report</b><br>{E(pkg_id)} · issued {today.strftime('%-d %b %Y')}<br>Prepared by Tam Le, WeQuote</div></header>
<h1>{E(trade_name)} – {E(proj)}{', ' + E(s(job.get('Suburb'))) if s(job.get('Suburb')) else ''}</h1>
<div class="tag">For {E(s(builder.get('Company name')) or 'builder')}{' · ' + E(s(job.get('Builder estimator')).split(',')[0]) if s(job.get('Builder estimator')) else ''}{' · Site: ' + E(s(job.get('Site address'))) if s(job.get('Site address')) else ''}{' · Quotes due ' + date(job.get('Quotes due to builder')) if job.get('Quotes due to builder') else ''}</div>
<div class="kpis">
 <div class="kpi hl"><span>Recommended (adjusted, ex-GST)</span><b>{money(rec['adj']) if rec else '–'}</b><span>{E(rec['name']) if rec else 'not marked yet'}</span></div>
 <div class="kpi"><span>Quotes received</span><b>{len(lines)}{f' of {invited}' if invited else ''}</b><span>{declined} declined, {nores} no response</span></div>
 <div class="kpi"><span>Lowest to highest (adjusted)</span><b>{money(lo)} – {money(hi)}</b><span>spread {pct(hi / lo - 1) if lo else ''}</span></div>
 <div class="kpi"><span>Average (adjusted)</span><b>{money(avg)}</b><span>{money(avg / area, 2) + '/m² over ' + f'{area:,.0f} m²' if area else 'floor area not recorded'}</span></div>
 <div class="kpi"><span>All prices</span><b>ex-GST</b><span>originals attached</span></div>
</div>
<h2>Quotes compared like for like</h2>
<table class="q"><thead><tr><th class="c">Rank</th><th>Subcontractor / quote ref</th><th class="r">Quoted</th><th class="r">Our gap allowance</th><th class="r">Adjusted</th><th class="r">vs average</th><th>Scope complete</th><th>Valid for</th><th>Programme / lead time</th><th>Insurance</th><th>Flag</th></tr></thead>
<tbody>{''.join(row(x) for x in lines)}</tbody></table>
<div class="sm" style="margin-top:4px">Adjusted = quoted price plus our indicative allowance for items the subcontractor excluded or qualified that the scope needs. Flags mark prices more than {outlier:.0%} from the package average.</div>
<div class="cols">
 <div><h2>Our recommendation</h2>{rec_html}</div>
 <div><h2>Scope we asked them to price</h2><table class="kv">{scope_html}</table></div>
 <div><h2>Exclusions and qualifications</h2>{excl}</div>
</div>
<div class="note"><p><b>Every quote is prepared by an independent subcontractor, not by WeQuote.</b> Prices, scope, exclusions, validity and conditions are the subcontractor's own; the original quotes are attached unchanged.</p>
<p>Our comparison is a guide. Gap allowances are our estimates, not quotes, and aren't estimating or quantity surveying advice. Before you rely on a quote or engage a subcontractor, check their licence or registration, insurances, safety documents, contract terms and capacity, and confirm the quote with them directly. Your contract is with the subcontractor. Nothing here limits your rights under the Australian Consumer Law.</p>
<p>WeQuote · ABN 11 751 126 196 · tam@wequote.com.au · wequote.com.au</p></div>
</body></html>"""
    os.makedirs(out_dir, exist_ok=True)
    base = os.path.join(out_dir, f'{pkg_id}_Levelling-Report')
    open(base + '.html', 'w', encoding='utf-8').write(doc)
    chrome = os.environ.get('CHROME') or next((p for p in ['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', shutil.which('chromium'), shutil.which('google-chrome')] if p and os.path.exists(p)), None)
    if chrome:
        subprocess.run([chrome, '--headless', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={os.path.abspath(base)}.pdf', 'file://' + os.path.abspath(base) + '.html'],
                       check=True, capture_output=True)
        print('wrote', base + '.html', 'and .pdf')
    else:
        print('wrote', base + '.html', '(no Chromium found: open it in a browser and Print > Save as PDF)')

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if len(a) != 3: sys.exit(__doc__)
    build(*a, draft='--draft' in sys.argv, sample='--sample' in sys.argv)
