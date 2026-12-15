import json,re,sys
sys.path.insert(0,'/tmp/wqs')
from seg import name as segname
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.worksheet.datavalidation import DataValidation
d=json.load(open('/tmp/wqs/data.json'))
TODAY='08/12/2026'
OV={'questpaintings.com.au':'Quest Paintings','safecoatflooring.com.au':'Safecoat Flooring','artistictilingstones.com.au':'Artistic Tiling & Stones','top1group.com.au':'TopOne Tiling Group','jmtilingandstone.com.au':'JM Tiling & Stone','dvcp.net.au':'Diamond Valley Ceilings & Partitions (DVCP)','melbpg.com.au':'Melbourne Plasterboard Group','plastercore.com.au':'Plastercore','thepaintpimp.com.au':'The Paint Pimp','housepaintersgeelong.com.au':'House Painters Geelong','pakenhamhousepainters.com.au':'Pakenham House Painters','russellmckinlaypainting.com.au':'Russell McKinlay Painting','dconpainting.com.au':'DCON Painting','bntiling.com.au':'BN Tiling','citytile.au':'City Tiling Group','victileservices.com.au':'Victile Services','hcpartition.com.au':'HC Partition','expresstiling.com.au':'Express Tiling & Stone Craft','commercialtilingandstone.com.au':'Commercial Tiling & Stone Craft','westpropainting.com.au':'WestPro Painting','melvicpainting.com':'MelVic Painting','durasafe.com.au':'Durasafe','auscraftgroup.com.au':'Auscraft Group','paintg.com':'PaintG','greenxpainting.com.au':'GreenX Painting','mitchartpainters.com.au':'Mitchart Painters','paintandprotect.com.au':'Paint and Protect','akdecorating.com.au':'AK Decorating','alleviatepp.com.au':'Alleviate Painting & Plastering'}
def region(a):
    a=a or ''
    if re.search(r'Geelong|Bellarine|Surf ?coast',a,re.I): return 'Geelong'
    if re.search(r'Ballarat|Bendigo|Frankston?|Pakenham',a,re.I) and not re.search(r'\b3\d{3}\b',a):
        return 'Regional VIC' if re.search('Ballarat|Bendigo',a) else 'South-East'
    m=re.search(r'VIC,? (3\d{3})',a) or re.search(r'\b(3\d{3})\b',a)
    if not m: return ''
    p=int(m.group(1))
    if p<=3006 or p in(3008,): return 'Melbourne CBD' if p in(3000,3001,3008) else 'Inner Melbourne'
    if p<=3009 or (3050<=p<=3068 and p!=3064) or 3121<=p<=3124 or 3141<=p<=3146 or 3181<=p<=3185 or 3205<=p<=3207: return 'Inner Melbourne'
    if 3010<=p<=3049 and p not in range(3040,3050): return 'West' if p<=3030 or p>=3335 else 'North'
    if 3040<=p<=3049 or p==3064 or 3069<=p<=3099 or 3750<=p<=3765: return 'North'
    if 3100<=p<=3140 or 3147<=p<=3160 or 3766<=p<=3799: return 'East'
    if 3161<=p<=3210 or 3800<=p<=3999: return 'South-East'
    if 3211<=p<=3229: return 'Geelong'
    if 3300<=p<=3749: return 'Regional VIC'
    return ''
def sreg(ad):
    r=region(ad); a=(ad or '')
    if not r:
        for k,v in [('Dandenong|Cranbourne|Hallam|Keysborough|Springvale|south-east','South-East'),('Sunshine|Werribee|Braybrook|west','West'),('Bayswater|Croydon|Ringwood|east|Yarra','East'),('north|Thomastown','North'),('Ballarat|Bendigo|Victoria$','Regional VIC'),('Frankston|Pakenham','South-East')]:
            if re.search(k,a,re.I): r=v;break
    if not r: return 'Melbourne (area not stated)' if 'Melbourne' in a else None
    place=re.sub(r',? ?VIC,? ?\d{4}|\b\d{4}\b','',a.split(',')[-1] if ',' in a else a).strip(' ,')
    return f'{r} ({place})' if place and place.lower() not in (r.lower(),'melbourne','victoria') and len(place)<30 else r
def btype(n): return 'Fit-out' if re.search(r'FIT ?OUT|INTERIOR|SHOPFIT|JOINERY|SPACE',n,re.I) else 'Commercial'
DROPB={'alexanderinteriors.com.au':'Chatswood NSW address','cyclogroup.com.au':'Unanderra NSW address','sheeth.com.au':'Head office Marrickville NSW','shopfitco.com.au':'Gold Coast QLD','interiorseven.com.au':'Sydney HQ','eliteprojects.com.au':'Brisbane HQ (national)'}
B=[];XB=list(d['XB'])
for b in d['B']:
    if b['web'] in DROPB: XB.append((b['web'],'DROP ('+DROPB[b['web']]+')')); continue
    B.append(b)
S=[];XS=[(w,r) for w,r in d['XS']];seen=set()
for s in d['S']:
    if s['web'] in seen: continue
    seen.add(s['web'])
    if s['dup']: XS.append((s['web'],'Already in B_Subcontractors (matched on '+'/'.join(s['dup'])+')')); continue
    S.append(s)
hdrB=['Builder ID','Company name','ABN','BPC registration no.','Builder type','Size band (staff)','Region','Website','Main contact','Role','Email','Phone','Source','Consent status','Consent date / evidence','Stage','Next action','Next action date','Last contact date','Estimator conversation done','Willingness-to-pay notes','Notes (paste into column Z)']
hdrS=['Sub ID','Company name','ABN','Primary trade','Second trade','Regions served','Contact name','Email','Phone','Source','Consent status','Consent date / evidence','Licence / registration no.','Public liability expiry','PL cover ($m)','WorkCover / WorkSafe Vic','SWMS on file','Min job size ($)','Capacity',"Related party (Tam's business)",'Do not contact','Notes (paste into column AB)']
fmtabn=lambda a:(f'{a[:2]} {a[2:5]} {a[5:8]} {a[8:]}' if a and len(a)==11 else (a or None))
rowsB=[]
B.sort(key=lambda b:(not b['bpcmatch'],b['name'].lower()))
for i,b in enumerate(B):
    has=bool(b['ph'] or b['em'])
    src='BPC register' if b['bpcmatch'] else 'Company website'
    note=('BPC register: Commercial Builder - Limited (CB-L), current at 08/12/2026. ' if b['bpcmatch'] else 'Found by web search for small Melbourne commercial builders; BPC registration and ABN not yet checked. ')
    note+=f'Website {b["web"]} checked {TODAY}.'
    if b['note']: note+=' '+b['note'][0].upper()+b['note'][1:].rstrip('.')+'.'
    if b['ad']: note+=' Location: '+b['ad'].strip(' ,')+'.'
    if not has: note+=' No public phone/email found (contact form only).'
    if b['bpcmatch']: note+=' Website matched to BPC name by search: confirm it is the same entity (ABN) on first call.'
    note+=' Generic contact only: call, ask for the estimator, get permission before emailing.'
    rowsB.append([f'CUS-{46+i:04d}',b['name'],fmtabn(b['abn']),b['reg'] or None,btype(b['name']),'Unknown',region(b['ad']) or None,b['web'],None,None,b['em'] or None,b['ph'] or None,src,'Not contacted',None,'Prospect','Call main contact; ask permission to send WeQuote info',None,None,'N',None,note])
rowsS=[]
order={'PAINT':0,'PLAST':1,'FLOOR':2,'TILE':3}
S.sort(key=lambda s:(order.get(s['tr'],9),s['web']))
for i,s in enumerate(S):
    nm=OV.get(s['web']) or segname(s['web'])
    ad=s['ad'];extra=''
    mm=re.search(r'\(([^)]*)\)\s*$',ad)
    if mm: extra=mm.group(1); ad=ad[:mm.start()].strip()
    second=None
    if 'also plastering' in extra: second='PLAST'
    note=f'Website {s["web"]} checked {TODAY}.'
    if ad and not ad.startswith('('): note+=' Location: '+ad.strip(' ,')+'.'
    if extra and 'site slow' not in extra: note+=' '+extra[0].upper()+extra[1:]+'.'
    if not (s['ph'] or s['em']): note+=' No public phone/email captured (contact form only or site slow).'
    if s['em'] and re.search(r'@(gmail|hotmail|outlook|yahoo|bigpond)\.',s['em']): note+=' Email is a personal-provider address.'
    if s['tr']=='PAINT' and not re.search(r'commercial|coating|epoxy|group|projects',s['web']): note+=' May be residential-leaning: confirm commercial work on first call.'
    note+=' Company name taken from website/domain: confirm trading name and ABN. Verify licence and insurance; get consent by phone before any RFQ.'
    rowsS.append([f'SUB-{102+i:04d}',nm,None,s['tr'],second,sreg(ad),None,s['em'] or None,s['ph'] or None,'Company website','Not contacted',None,None,None,None,None,None,None,'Unknown','N','N',note])
wb=Workbook()
H=Font(bold=True,color='FFFFFF');F=PatternFill('solid',fgColor='1F3A5F');wrap=Alignment(wrap_text=True,vertical='top')
def sheet(ws,title,hdr,rows,widths):
    ws.append([title]);ws['A1'].font=Font(bold=True,size=13)
    ws.append(['Proposed IDs follow the last IDs in the Operations workbook as at 08/12/2026. Before pasting, check the next free ID in the Google Sheet and renumber if other rows were added.'])
    ws.append([])
    ws.append(hdr)
    for c in ws[4]: c.font=H;c.fill=F;c.alignment=Alignment(wrap_text=True,vertical='center')
    for r in rows: ws.append(r)
    for i,w in enumerate(widths,1): ws.column_dimensions[ws.cell(4,i).column_letter].width=w
    for row in ws.iter_rows(min_row=5):
        for c in row: c.alignment=wrap if c.column==len(hdr) else Alignment(vertical='top')
    ws.freeze_panes='C5';ws.auto_filter.ref=f'A4:{ws.cell(4,len(hdr)).column_letter}{4+len(rows)}'
r=wb.active;r.title='README'
txt=[('WeQuote new leads, round 2 (8 Dec 2026)',True),('',False),
(f'Builders: {len(rowsB)} new small commercial builders (CUS-0046 to CUS-{45+len(rowsB):04d}); {sum(1 for x in rowsB if x[10] or x[11])} have a public phone or email.',False),
(f'Subcontractors: {len(rowsS)} new subbies (SUB-0102 to SUB-{101+len(rowsS):04d}); {sum(1 for x in rowsS if x[7] or x[8])} have a public phone or email. Trades: '+', '.join(f'{k} {sum(1 for x in rowsS if x[3]==k)}' for k in order),False),
('All rows are "Not contacted". None of them has given consent to be emailed.',False),('',False),
('Sources and rules',True),
('Builders: the Victorian Building Authority practitioner register (BPC data on DataVic), filtered to current companies holding Commercial Builder - Limited (the small commercial builder class), with fit-out, shopfit or commercial in the name. Each was matched to a website by web search. Rows with Source = Company website were found by a web search for small Melbourne commercial builders and have not yet been checked against the register.',False),
('Subcontractors: web searches by trade and area (commercial painting, coatings, flooring, tiling, ceilings and partitions, plastering). Contact details come from each company\'s own website, home and contact pages only.',False),
('Not used: LinkedIn, data brokers, ICN, EstimateOne, or anything from your employer. No emails were guessed or decoded. Only emails and phone numbers published on the company\'s own site were taken. Most are generic inboxes; a few are named staff addresses the company publishes (e.g. on its contact page). Contact name columns are left blank.',False),
('De-duplicated against A_Builders (45) and B_Subcontractors (101) in WeQuote_Operations_A-C.xlsx by website domain, email domain, phone and name. Interstate-based firms removed (see Excluded tab).',False),('',False),
('How to load into the Google Sheet',True),
('1. Open the Operations Google Sheet and find the next free row and ID on A_Builders and B_Subcontractors.',False),
('2. Builders: copy columns A to U of Builders_new and paste values into A to U of A_Builders. Paste the Notes column into column Z. Leave V to Y alone (they are formulas).',False),
('3. Subcontractors: copy columns A to U of Subcontractors_new and paste values into A to U of B_Subcontractors. Paste the Notes column into column AB. Leave V to AA alone (formulas).',False),
('4. Use Paste special > Values only so the dropdowns and formats stay intact.',False),('',False),
('Caveats',True),
('Builder websites were matched to register names by search. Most matches are clear, but confirm the ABN on the first call.',False),
('Builders publish generic inboxes (info@, admin@). The route is to call the switchboard, ask for the estimator, and get permission to send info. A public email is not consent under the Spam Act.',False),
('Many painters found by search lean residential. Notes flag those whose name does not suggest commercial work. Expect a share to be a poor fit.',False),
('Subbie company names are the trading names shown on the website or domain. ABN, licence and insurance are blank until verified.',False),
('Size band is "Unknown" for all builders. Fill it in after the first call.',False)]
for t,b in txt:
    r.append([t]); 
    if b: r.cell(r.max_row,1).font=Font(bold=True,size=12 if r.max_row==1 else 11)
r.column_dimensions['A'].width=140
for row in r.iter_rows():
    for c in row: c.alignment=Alignment(wrap_text=True,vertical='top')
sheet(wb.create_sheet('Builders_new'),'New builder leads (paste into A_Builders)',hdrB,rowsB,[11,38,15,14,12,10,15,30,12,10,32,16,16,14,14,11,30,12,12,11,14,90])
sheet(wb.create_sheet('Subcontractors_new'),'New subcontractor leads (paste into B_Subcontractors)',hdrS,rowsS,[11,34,12,9,9,18,12,36,16,16,14,12,12,12,10,12,10,10,10,10,10,90])
x=wb.create_sheet('Excluded');x.append(['Website','Type','Reason']);
for c in x[1]: c.font=H;c.fill=F
for w,why in XB: x.append([w,'Builder',why.replace('DROP ','').strip('() ')])
for w,why in XS: x.append([w,'Subcontractor',why.replace('DROP','').strip()])
x.column_dimensions['A'].width=38;x.column_dimensions['C'].width=70
out='/mnt/project-files/wequote-system/leads/WeQuote_New_Leads_Round2_Dec2026.xlsx'
wb.save(out);print(out,len(rowsB),len(rowsS),len(XB),len(XS))
import collections;print(collections.Counter(x[6] for x in rowsB),collections.Counter(x[5] for x in rowsS))
