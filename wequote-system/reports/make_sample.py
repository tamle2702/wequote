"""Test helper: copy the workbook and add 3 made-up TEST painters with quotes on WQ-SAMPLE-0001-PAINT,
so levelling_report.py can be tried without real data. Never use the output as a real record.
    python3 -I make_sample.py <workbook.xlsx> <copy.xlsx>"""
import sys, datetime as dt, openpyxl
src, dst = sys.argv[1:3]
wb = openpyxl.load_workbook(src)
def heads(ws): return {str(c.value).strip(): c.column for c in ws[4] if c.value}
def first_empty(ws, col):
    r = 5
    while ws.cell(r, col).value not in (None, ''): r += 1
    return r
def put(ws, row, **kv):
    h = heads(ws)
    for k, v in kv.items(): ws.cell(row, h[k], v)
B, E, D = wb['B_Subcontractors'], wb['E_Levelling'], wb['D_RFQ_Log']
exp = dt.date.today() + dt.timedelta(days=200)
subs = [('SUB-T001', 'TEST Painter A Pty Ltd'), ('SUB-T002', 'TEST Painter B Pty Ltd'), ('SUB-T003', 'TEST Painter C'), ('SUB-T004', 'TEST Painter D Pty Ltd')]
r = first_empty(B, 1)
for i, (sid, name) in enumerate(subs):
    put(B, r + i, **{'Sub ID': sid, 'Company name': name, 'Primary trade': 'PAINT', 'Email': f'test{i}@example.invalid', 'Consent status': 'Opted in (written)',
                     'Public liability expiry': exp if i != 2 else dt.date.today() - dt.timedelta(days=5), 'Notes': 'TEST ONLY - made-up company for the report sample'})
PK = 'WQ-SAMPLE-0001-PAINT'
quotes = [  # sub, quoted, gap, validity, programme, scope, exclusions, recommend, notes
    ('SUB-T001', 18450, 0, 30, '2 weeks, start on 5 days notice', 'Y', 'After-hours work. Wall coverings (by vendor).', 'Y', 'Lowest like-for-like price, full scope, 2 coats Dulux to the Retail Standards, current insurance.'),
    ('SUB-T002', 16900, 2400, 60, '3 weeks, start mid Feb', 'Partial', 'Excludes ceilings to gym floor and CR1 chair rail. Access equipment by builder.', '', 'Gap allowance: ceilings to gym floor (~890 m2) and EWP hire, based on the other quotes.'),
    ('SUB-T003', 24800, 0, 30, '2 weeks', 'Y', 'None stated. Price includes 3 coats to wet areas.', '', 'Insurance certificate expired - ask for a current one before engaging.'),
]
r = first_empty(E, 2)
for i, q in enumerate(quotes):
    put(E, r + i, **{'Package ID': PK, 'Sub ID': q[0], 'Quote ref / date': f'TEST-Q{i+1} {dt.date.today():%d/%m/%Y}', 'Quoted ex-GST': q[1], 'Gap adjustment ex-GST': q[2] or None,
                     'Validity (days)': q[3], 'Programme / lead time': q[4], 'Scope complete?': q[5], 'Exclusions / qualifications': q[6], 'Recommend (Y)': q[7] or None,
                     'Benchmark consent (Y/N)': 'N', 'Notes': q[8]})
r = first_empty(D, 2)
for i, (sid, st) in enumerate([('SUB-T001', 'Quote received'), ('SUB-T002', 'Quote received'), ('SUB-T003', 'Quote received'), ('SUB-T004', 'Declined')]):
    put(D, r + i, **{'RFQ ID': f'{PK}-{sid}', 'Package ID': PK, 'Sub ID': sid, 'Status': st})
wb.save(dst); print('saved', dst)
