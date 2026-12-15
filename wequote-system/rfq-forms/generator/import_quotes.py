"""Import returned WeQuote quote forms into the operations workbook.
Usage: python3 -I import_quotes.py <workbook.xlsx> <out.xlsx> <form.xlsx> <SUB-ID> [<form.xlsx> <SUB-ID> ...]
Reads cached values from each form (as saved by Excel/Sheets), then:
  - E_Levelling: adds one row per quote (package, sub, date, subtotal, validity, programme, exclusions, consent)
  - D_RFQ_Log: sets the matching Package+Sub row to 'Quote received' with response date and price
  - E_Rates: one row per priced line (created if missing) for benchmarking
Prints warnings for anything a person should check. Never overwrites an existing levelling row."""
import sys, datetime as dt, openpyxl
from openpyxl.styles import Font, PatternFill
wbp, outp, pairs = sys.argv[1], sys.argv[2], sys.argv[3:]
wb = openpyxl.load_workbook(wbp)
E, D = wb['E_Levelling'], wb['D_RFQ_Log']
pk_ids = {str(c.value) for c in wb['C_Packages']['A'][4:] if c.value}
# package ids are formulas; resolve from Job no. + Trade code instead
P = wb['C_Packages']
pk_ids = {f"{P.cell(r,2).value}-{P.cell(r,4).value}" for r in range(5, 1005) if P.cell(r,2).value and P.cell(r,4).value}
subs = {wb['B_Subcontractors'].cell(r,1).value for r in range(5,1005) if wb['B_Subcontractors'].cell(r,1).value}
if 'E_Rates' not in wb.sheetnames:
    R = wb.create_sheet('E_Rates', wb.sheetnames.index('E_Summary') + 1)
    R['A1'] = 'E. Line rates from quote forms'; R['A1'].font = Font(name='Arial', size=14, bold=True, color='1F3A5F')
    R['A2'] = 'One row per priced line, imported from returned quote forms. Use only rows with Benchmark consent = Yes for pricing benchmarks.'
    R['A2'].font = Font(name='Arial', size=9, color='555555')
    hdr = ['Package ID','Sub ID','Trade','Job type','Building type','Region','Quote date','Line no.','Zone','Item','Finish codes','Unit','Qty','Rate ex-GST','Amount ex-GST','Benchmark consent','Imported']
    for i,h in enumerate(hdr,1):
        c = R.cell(4,i,h); c.font = Font(name='Arial', size=10, bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='1F3A5F')
        R.column_dimensions[openpyxl.utils.get_column_letter(i)].width = 14
    R.freeze_panes = 'A5'
R = wb['E_Rates']
def next_row(ws, col):
    r = 5
    while ws.cell(r, col).value not in (None, ''): r += 1
    return r
warn = []
gaps = []
for form, sub in zip(pairs[0::2], pairs[1::2]):
    q = openpyxl.load_workbook(form, data_only=True)
    Q, DT = q['Quote'], q['Data']
    lab = {}
    for r in range(1, Q.max_row + 1):
        b = Q.cell(r, 2).value
        if isinstance(b, str): lab.setdefault(b.strip(), r)
        h = Q.cell(r, 8).value
        if h == 'Subtotal ex-GST': sub_row = r
    val = lambda k: Q.cell(lab[k], 3).value if k in lab else None
    pkg = val('Quote reference'); subtotal = Q.cell(sub_row, 9).value
    tag = f'{form.split("/")[-1]} ({sub})'
    if pkg not in pk_ids: warn.append(f'{tag}: package {pkg} not in C_Packages - skipped'); continue
    if sub not in subs: warn.append(f'{tag}: {sub} not in B_Subcontractors - skipped'); continue
    if subtotal is None: warn.append(f'{tag}: no cached totals - open and save the form in Excel/Sheets first - skipped'); continue
    if any(E.cell(r,2).value == pkg and E.cell(r,3).value == sub for r in range(5,1005)):
        warn.append(f'{tag}: already in E_Levelling - skipped'); continue
    qdate = val('Date of quote') or dt.date.today()
    lines = [[c.value for c in row] for row in DT.iter_rows(min_row=2, max_col=16) if isinstance(row[7].value,(int,float))]
    priced = [l for l in lines if isinstance(l[14],(int,float))]
    for l in lines:
        if l[12] not in (None,'') and l[13] in (None,''): warn.append(f'{tag}: line {l[7]} ({l[9]}) has a qty but no rate - check for an exclusion')
    if not priced: warn.append(f'{tag}: no priced lines')
    unpriced = [l[7] for l in lines if l[12] not in (None,'') and l[13] in (None,'')]
    start, dur = val('Earliest start after award (days)'), val('Duration on site (working days)')
    e = next_row(E, 2)
    for col, v in {2: pkg, 3: sub, 5: f'Quote form {qdate:%d/%m/%Y}' if hasattr(qdate,'strftime') else str(qdate), 6: subtotal,
                   7: val('Quote valid for (days)'), 8: f'Start {start or "?"} days after award; {dur or "?"} working days on site',
                   10: val('Exclusions and assumptions'), 19: 'Y' if val('OK for WeQuote to use your rates anonymously for pricing benchmarks?') == 'Yes' else 'N',
                   22: f'Imported {dt.date.today():%d/%m/%Y}. Check scope before setting Scope complete.'}.items():
        E.cell(e, col, v)
    if unpriced: gaps.append((pkg, sub, unpriced, e))
    hit = [r for r in range(5,1005) if D.cell(r,2).value == pkg and D.cell(r,3).value == sub]
    if hit:
        r = hit[0]; D.cell(r,10,'Quote received'); D.cell(r,11,qdate); D.cell(r,12,subtotal)
        D.cell(r,11).number_format = 'dd/mm/yyyy'
    else:
        warn.append(f'{tag}: no D_RFQ_Log row for {pkg} + {sub} - add one if this was invited')
    consent = 'Yes' if val('OK for WeQuote to use your rates anonymously for pricing benchmarks?') == 'Yes' else 'No'
    for l in priced:
        r = next_row(R, 1)
        for i, v in enumerate([pkg, sub, l[1], l[2], l[3], l[4], qdate, l[7], l[8], l[9], l[10], l[11], l[12], l[13], l[14], consent, dt.date.today()], 1):
            c = R.cell(r, i, v); c.font = Font(name='Arial', size=10)
            if i in (7, 17): c.number_format = 'dd/mm/yyyy'
            if i in (14, 15): c.number_format = '$#,##0.00'
    print(f'IMPORTED {tag}: {pkg} ${subtotal:,.2f} ex-GST, {len(priced)} priced lines -> levelling row {e}')
# suggest gap adjustments for lines a sub left unpriced (average of other subs' amounts for that line)
rates = [[R.cell(r,c).value for c in (1,2,8,15)] for r in range(5, R.max_row+1) if R.cell(r,1).value]
for (pkg, sub, line_nos, e) in gaps:
    total, parts = 0, []
    for ln in line_nos:
        others = [a for p,s2,l,a in rates if p == pkg and s2 != sub and l == ln and isinstance(a,(int,float))]
        if others:
            avg = sum(others)/len(others); total += avg; parts.append(f'line {ln} ${avg:,.0f}')
    if parts:
        E.cell(e, 22, f'{E.cell(e,22).value} Suggested gap adjustment ${total:,.0f} ex-GST (avg of other quotes: {", ".join(parts)}) - confirm, then enter in Gap adjustment.')
        warn.append(f'{pkg} {sub}: suggested gap adjustment ${total:,.0f} for unpriced lines {line_nos}')
wb.save(outp)
for w in warn: print('CHECK', w)
