import re,json,collections
from openpyxl import load_workbook
L='/mnt/project-files/wequote-system/leads/'
dom=set();ph=set();names=set();cnt=collections.Counter()
DRE=re.compile(r'([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com\.au|net\.au|org\.au|au|com|net|melbourne))',re.I)
def add(row,tr):
    txt=' '.join(str(x) for x in row if x)
    for d in DRE.findall(txt.lower()):
        d=d.replace('www.','')
        if not re.search('gmail|outlook|hotmail|bigpond|yahoo|icloud|live\.',d): dom.add(d)
    for p in re.findall(r'(?:\(?0\d\)?[\s-]?\d{4}[\s-]?\d{4}|04\d{2}[\s-]?\d{3}[\s-]?\d{3}|1[38]00[\s-]?\d{3}[\s-]?\d{3})',txt):
        ph.add(re.sub(r'\D','',p)[-9:])
    if row[1]: names.add(re.sub(r'[^a-z]','',str(row[1]).lower())[:14])
    cnt[tr]+=1
wb=load_workbook('/mnt/project-files/wequote-system/WeQuote_Operations_A-C.xlsx',read_only=True)
for r in wb['B_Subcontractors'].iter_rows(min_row=5,values_only=True):
    if r[0]: add(r,r[3])
for f in ['Round2','Round3','Round4']:
    wb=load_workbook(L+f'WeQuote_New_Leads_{f}_Dec2026.xlsx',read_only=True)
    for r in wb['Subcontractors_new'].iter_rows(min_row=5,values_only=True):
        if r[0]: add(r,r[3])
json.dump(dict(dom=sorted(dom),ph=sorted(ph),names=sorted(names),cnt=cnt),open('/tmp/wq5/held.json','w'))
print(len(dom),len(ph),len(names),sum(cnt.values()))
