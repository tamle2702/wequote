import re,sys,collections
sys.path.insert(0,'/tmp/wqs3'); sys.path.insert(0,'/tmp/wqs')
src=open('/tmp/wqs3/xl3.py').read()
exec(compile(src,'xl3','exec'))
from regions import region,sreg
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
TODAY='12/12/2026'
def fixad(a): return re.sub(r'^0[0-9A-Za-z]*/?\s*','',a).strip(' ,')
fmtabn=lambda a:(f'{a[:2]} {a[2:5]} {a[5:8]} {a[8:]}' if a and len(re.sub(r"\D","",a))==11 else (a or None))
def ab(a): a=re.sub(r'\D','',a or ''); return fmtabn(a)
def btype3(d,n): return 'Fit-out' if d in FIT or re.search(r'FIT ?OUT|INTERIOR|SHOPFIT|JOINERY',n,re.I) else 'Commercial'
CONSENT=' Generic contact only: call, ask for the estimator, get permission before emailing. A public email is not consent.'
PLACE={'firmagroup.com.au','citiglass.com.au'}
rowsB=[]
B.sort(key=lambda b:b['name'].lower())
for i,b in enumerate(B):
    d=b['web']; ph=fixph(b['ph']) if b['ph'] and d not in PLACE else ''
    ad=b['ad'] or ''; extra=''
    mm=re.search(r'\(([^)]*)\)\s*$',ad)
    if mm: extra=mm.group(1); ad=ad[:mm.start()].strip()
    ad=fixad(cleanaddr(ad)) if ad else ''
    note=f'BPC register: Commercial Builder - Limited (CB-L), current at {TODAY}. Website {d} checked {TODAY}.'
    if d in DESC: note+=' '+DESC[d].rstrip('.')+'.'
    if ad: note+=' Location: '+ad+'.'
    if extra and d not in PLACE: note+=' Site note: '+extra[0].upper()+extra[1:].replace("'arccconstructiongroup', check","'arccconstructiongroup'; check the address before using it")+'.'
    if d in PLACE: note+=' Website shows a placeholder phone number, so it was left out.'
    if not (ph or b['em']): note+=' No public phone/email found (contact form only or site not reachable).'
    if b['em'] and re.search(r'@(gmail|hotmail|outlook|yahoo|bigpond)\.',b['em']): note+=' Email is a personal-provider address.'
    if 'residential-leaning' in DESC.get(d,''): note+=' Confirm they do commercial work.'
    note+=' Website matched to BPC name by search: confirm same entity (ABN) on first call.'+CONSENT
    reg=REG.get(d) or region(ad) or None
    rowsB.append([f'CUS-{158+i:04d}',b['name'],ab(b['abn']),b['reg'] or None,btype3(d,b['name']),'Unknown',reg,d,None,None,b['em'] or None,ph or None,'BPC register','Not contacted',None,'Prospect','Call main contact; ask permission to send WeQuote info',None,None,'N',None,note])
order={'CLEAN':0,'CONREC':1,'CONC':2,'GLAZ':3,'CARP':4,'PAINT':5,'FLOOR':6,'TILE':7,'PLAST':8}
rowsS=[]
S.sort(key=lambda s:(order.get(s['tr'],9),s['name'].lower()))
for i,s in enumerate(S):
    d=s['web']; ph=fixph(s['ph']) if s['ph'] and d not in PLACE else ''
    ad=s['ad'] or ''; extra=''
    mm=re.search(r'\(([^)]*)\)\s*$',ad)
    if mm: extra=mm.group(1); ad=ad[:mm.start()].strip()
    ad=fixad(cleanaddr(ad)) if ad else ''
    note=f'Website {d} checked {TODAY}.'
    if ad and not re.search(r'site|bot|cert|down|fail|slow',ad,re.I): note+=' Location: '+ad+'.'
    if extra: note+=' '+extra[0].upper()+extra[1:].rstrip('.')+'.'
    if d in PLACE: note+=' Website shows a placeholder phone number, so it was left out.'
    if not (ph or s['em']): note+=' No public phone/email captured (contact form only or site not reachable).'
    if s['em'] and re.search(r'@(gmail|hotmail|outlook|yahoo|bigpond)\.',s['em']): note+=' Email is a personal-provider address.'
    if s['tr']=='CONREC': note+=' Grouped under CONREC (concrete repair / remedial / waterproofing): confirm actual scope.'
    note+=' Company name taken from website: confirm trading name and ABN. Verify licence and insurance; get consent by phone before any RFQ.'
    rowsS.append([f'SUB-{227+i:04d}',s['name'],None,s['tr'],s['tr2'],sreg(ad) or None,None,s['em'] or None,ph or None,'Company website','Not contacted',None,None,None,None,None,None,None,'Unknown','N','N',note])
hdrB=['Builder ID','Company name','ABN','BPC registration no.','Builder type','Size band (staff)','Region','Website','Main contact','Role','Email','Phone','Source','Consent status','Consent date / evidence','Stage','Next action','Next action date','Last contact date','Estimator conversation done','Willingness-to-pay notes','Notes (paste into column Z)']
hdrS=['Sub ID','Company name','ABN','Primary trade','Second trade','Regions served','Contact name','Email','Phone','Source','Consent status','Consent date / evidence','Licence / registration no.','Public liability expiry','PL cover ($m)','WorkCover / WorkSafe Vic','SWMS on file','Min job size ($)','Capacity',"Related party (Tam's business)",'Do not contact','Notes (paste into column AB)']
wb=Workbook()
H=Font(bold=True,color='FFFFFF');F=PatternFill('solid',fgColor='1F3A5F');wrap=Alignment(wrap_text=True,vertical='top')
def sheet(ws,title,hdr,rows,widths):
    ws.append([title]);ws['A1'].font=Font(bold=True,size=13)
    ws.append(['Proposed IDs assume round 2 (CUS-0046..0157, SUB-0102..0226) is loaded first. Live sheet at 12/12/2026 ends at CUS-0045 / SUB-0101. Check the next free ID before pasting and renumber if needed.'])
    ws.append([]);ws.append(hdr)
    for c in ws[4]: c.font=H;c.fill=F;c.alignment=Alignment(wrap_text=True,vertical='center')
    for r in rows: ws.append(r)
    for i,w in enumerate(widths,1): ws.column_dimensions[ws.cell(4,i).column_letter].width=w
    for row in ws.iter_rows(min_row=5):
        for c in row: c.alignment=wrap if c.column==len(hdr) else Alignment(vertical='top')
    ws.freeze_panes='C5';ws.auto_filter.ref=f'A4:{ws.cell(4,len(hdr)).column_letter}{4+len(rows)}'
nB=sum(1 for x in rowsB if x[10] or x[11]); nS=sum(1 for x in rowsS if x[7] or x[8])
tc=collections.Counter(x[3] for x in rowsS)
r=wb.active;r.title='README'
txt=[('WeQuote new leads, round 3 (12 Dec 2026)',True),('',False),
(f'Builders: {len(rowsB)} new small commercial builders (CUS-0158 to CUS-{157+len(rowsB):04d}), all on the BPC register as Commercial Builder - Limited; {nB} have a public phone or email. Target was 100: the register name-pattern pool ran dry after interstate firms, duplicates and dead sites were removed.',False),
(f'Subcontractors: {len(rowsS)} new subbies (SUB-0227 to SUB-{226+len(rowsS):04d}); {nS} have a public phone or email. Trades: '+', '.join(f'{k} {tc[k]}' for k in order if tc[k])+'. Focus was the gap trades from round 2 (builders clean, concrete repair/remedial, concreting, glazing, carpentry).',False),
('All rows are "Not contacted". None of them has given consent to be emailed.',False),('',False),
('Sources and rules',True),
('Builders: Victorian Building Authority practitioner register (BPC data on DataVic), current companies holding Commercial Builder - Limited, with PROJECTS, CONSTRUCTION/BUILDING GROUP, SERVICES, SOLUTIONS or CONTRACTING-style names, not already used in rounds 1-2. Each was matched to a website by web search; register legal name, registration no. and ABN are filled from the register.',False),
("Subcontractors: web searches by trade and Melbourne area. Contact details come from each company's own website only.",False),
('Not used: LinkedIn, data brokers, ICN, EstimateOne, or anything from your employer. No emails guessed or decoded. Placeholder phone numbers on template websites were left out. Contact name columns are blank.',False),
('De-duplicated against the live sheet (45 builders, 101 subbies) and round 2 (112 builders, 125 subbies) by website domain, email domain, phone and name. No overlaps were found in the final rows. Interstate firms, national chains, residential-only and off-trade firms removed (see Excluded tab).',False),('',False),
('How to load into the Google Sheet',True),
('1. Load round 2 first (or renumber round 3 to follow the last ID in the sheet).',False),
('2. Builders: paste values from Builders_new A to U into A_Builders A to U. Paste Notes into column Z. Leave V to Y alone (formulas).',False),
('3. Subcontractors: paste values from Subcontractors_new A to U into B_Subcontractors A to U. Paste Notes into column AB. Leave V to AA alone (formulas).',False),
('4. Use Paste special > Values only so dropdowns and formats stay intact.',False),('',False),
('Caveats',True),
('Builder websites were matched to register names by search. Confirm the ABN on the first call.',False),
('Several builders are regional (Bendigo, Geelong, Mildura, Swan Hill, Gippsland) or lean residential; notes flag these.',False),
('CONREC rows mix concrete repair, remedial building and waterproofing firms. Confirm scope before using them on a concrete-rectification package.',False),
('Builders clean firms include some general commercial cleaners that also do post-construction cleans. Confirm they do builders cleans.',False),
('Subbie ABN, licence and insurance are blank until verified. Size band is "Unknown" for all builders.',False)]
for t,b in txt:
    r.append([t])
    if b: r.cell(r.max_row,1).font=Font(bold=True,size=12 if r.max_row==1 else 11)
r.column_dimensions['A'].width=140
for row in r.iter_rows():
    for c in row: c.alignment=Alignment(wrap_text=True,vertical='top')
sheet(wb.create_sheet('Builders_new'),'New builder leads, round 3 (paste into A_Builders)',hdrB,rowsB,[11,38,15,14,12,10,15,30,12,10,32,16,16,14,14,11,30,12,12,11,14,90])
sheet(wb.create_sheet('Subcontractors_new'),'New subcontractor leads, round 3 (paste into B_Subcontractors)',hdrS,rowsS,[11,34,12,9,9,18,12,36,16,16,14,12,12,12,10,12,10,10,10,10,10,90])
x=wb.create_sheet('Excluded');x.append(['Website','Type','Reason'])
for c in x[1]: c.font=H;c.fill=F
sd=set(trade)
for w,why in XB: x.append([w,'Subcontractor' if w in sd else 'Builder',why])
for w,why in XS: x.append([w,'Subcontractor',why])
x.column_dimensions['A'].width=38;x.column_dimensions['C'].width=70
out='/mnt/project-files/wequote-system/leads/WeQuote_New_Leads_Round3_Dec2026.xlsx'
wb.save(out);print(out,len(rowsB),len(rowsS),nB,nS,tc,collections.Counter(x[6] for x in rowsB),collections.Counter(x[4] for x in rowsB))
