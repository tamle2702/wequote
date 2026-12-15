# Round 4 leads + 55-trade expansion workbook. Run: python3 -I build4.py (from this folder)
import os,sys,re,collections
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import trades as TR
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table,TableStyleInfo
TODAY='14/12/2026'; OUT='/mnt/project-files/wequote-system/leads/WeQuote_New_Leads_Round4_Dec2026.xlsx'
RED='E8262C'; INK='1A1A1A'; BLUSH='FFE9E8'
H=Font(bold=True,color='FFFFFF'); HF=PatternFill('solid',fgColor=INK); TF=Font(bold=True,size=14,color=RED)
wrap=Alignment(wrap_text=True,vertical='top')
# ABS 8165DC02, Vic, June 2025: class -> (total, 5-19, 20-199)
ABS={'3212':(5344,394,144),'3221':(4721,308,57),'3222':(2797,93,8),'3223':(1265,161,18),'3224':(1162,145,44),'3231':(9096,859,151),'3232':(11908,1083,179),'3233':(1583,232,59),'3234':(1001,139,44),'3239':(1736,161,31),'3241':(4737,105,15),'3242':(14441,653,76),'3243':(5609,71,15),'3244':(6831,133,10),'3245':(1045,125,19),'3291':(5274,355,63),'3299':(7286,308,91),'7311':(14323,648,286),'3739':(1203,175,63)}
ANZ={'3212':'Site preparation services','3221':'Concreting services','3222':'Bricklaying services','3223':'Roofing services','3224':'Structural steel erection services','3231':'Plumbing services','3232':'Electrical services','3233':'Air conditioning and heating services','3234':'Fire and security alarm installation services','3239':'Other building installation services','3241':'Plastering and ceiling services','3242':'Carpentry services','3243':'Tiling and carpeting services','3244':'Painting and decorating services','3245':'Glazing services','3291':'Landscape construction services','3299':'Other construction services n.e.c.','7311':'Building and other industrial cleaning services','3739':'Other goods wholesaling n.e.c.','1499':'Other wood product manufacturing n.e.c.','2921':'Waste collection services','3101':'Road and bridge construction'}
CORE={'CONC','CONREC','GLAZ','PLAST','CARP','PAINT','FLOOR','TILE','CLEAN'}
W1={'CEIL','PART','DEMO','DOOR','JOIN'}
W2={'SCAF','WPRF','EPOXY','POLC','PFIRE','SIGN','ELEC','MECH','PLUMB','FIREP','DATA','SEC','ROOF','STEEL','LINE','INSUL','ACOUS','CAULK','RENDER','TIMBF'}
def wave(t):
  c,tier=t[0],t[4]
  if tier=='req': return 'On request'
  if c in CORE: return '1 - Sell now (core)'
  if c in W1: return '1 - Sell now (fitout add)'
  if c in W2: return '2 - Next'
  return '3 - Add-on'
def speed(t):
  c,base,tier=t[0],t[3],t[4]
  if tier=='req': return 'Specialist: often needs site visit or design; 1-3 weeks'
  if c=='SCAF': return 'Fast-medium: from elevations and hire period; 2-5 working days'
  if c=='CONREC': return 'Slow: needs site inspection or defect schedule; 5-10 working days'
  if c=='STEEL': return 'Slow: shop drawings and engineering; 5-10 working days'
  if base==395: return 'Slow: design-dependent, often D&C; 5-10 working days'
  if base==195: return 'Fast: scope from area, count or photos; 1-3 working days'
  return 'Medium: needs drawings and finishes schedule; 3-7 working days'
NOTE={'DEMO':'Every fitout starts with it; good door-opener. Asbestos must be split out.','CEIL':'Often same subbie as PLAST: reuse plaster leads.','PART':'Glazed partitions overlap glazing leads.','JOIN':'High value, slow (shop drawings). Many small joiners.','DOOR':'Usually with carpentry; hardware schedule drives price.','ELEC':'Biggest Vic pool (11,908). Builders ask for it on every fitout.','MECH':'Fewer firms; design-dependent. Expect slower quotes.','PLUMB':'Large pool; drawings essential.','FIREP':'Licensed, few firms, often D&C.','SCAF':'Quick quotes from elevation and duration.','PFIRE':'Growing compliance demand; few specialists.','SIGN':'Fitout and retail close-out item.','LINE':'Small, fast, low value: bundle with paving/carpark.','EPOXY':'Warehouse and food fitouts.','POLC':'Retail and showroom floors.','WPRF':'Remedial packages pair with CONREC.','ROOF':'Pairs with remedial and warehouse jobs.','STEEL':'Shop drawings slow it down; priced $395.','DATA':'Often the electrician quotes it too.','SEC':'Often bundled with DATA.'}
# --- round 4 rows
raw=[l.rstrip('\n').split('|') for l in open(os.path.join(HERE,'raw.txt')) if l.strip()]
rows=[r for r in raw if r[0]!='DROP']; drops=[r for r in raw if r[0]=='DROP']
TN={t[0]:t[1] for t in TR.T}; LIC={t[0]:t[7] for t in TR.T}
order=[t[0] for t in TR.T]; rows.sort(key=lambda r:(order.index(r[0]),r[2].lower()))
r4=collections.Counter(r[0] for r in rows)
PREV={'PAINT':134,'FLOOR':31,'CLEAN':35,'PLAST':29,'CONREC':41,'TILE':15,'CONC':15,'GLAZ':26,'CARP':11}
wb=Workbook()
# README
ws=wb.active; ws.title='README'; ws.column_dimensions['A'].width=120
L=[('WeQuote trade expansion + new subbie leads, round 4 (14 Dec 2026)',TF),None,
f'Subcontractors_new: {len(rows)} new subbies (SUB-0338 to SUB-{337+len(rows):04d}) across {len(r4)} new trades. {sum(1 for r in rows if r[4]!="-")} have a public email, {sum(1 for r in rows if r[3]!="-")} a public phone.',
'Trades: all 55 trades now on the website (V7.1), with proposed price, launch wave, Vic market size (ABS), licence notes, likely quote speed and how many subbie leads we hold.',
'All rows are "Not contacted". A public email is not consent: call first, ask permission, then send RFQs.',None,
('How the leads were found',Font(bold=True)),
'Web search for each new trade (Melbourne, commercial), then each company website read once for name, phone, email and address. Checked against 656 domains already in the Operations workbook and lead rounds 2 and 3.',
'Rules kept: public company websites only; no LinkedIn, directories, brokers, ICN or EstimateOne; no guessed or decoded emails; emails that belong to a named person were left out (phone kept); interstate firms excluded.',
'Company names come from the website: confirm trading name, ABN, licence and insurance on the first call.',
'Stopped at 97 because the web-fetch limit (100 per hour) ran out. Gaps still to fill: CEIL/PART (most Melbourne ceiling firms are already in our lists), DOOR (1), TOIL, ACOUS, INSUL, FIRED, GAS, SOLAR, LAND, PAVE, FENCE, BRICK, CUT, HOARD, WASTE.',None,
('Key assumptions (not validated)',Font(bold=True)),
'Prices are PROPOSED, + GST, not tested with builders: $195 simple, $295 fitout/building, $395 licensed services + structural steel + concrete rectification. 3+ trades on one tender: $295 -> $250, $395 -> $350.',
'Assumption: each trade needs roughly 15-20 vetted subbies before we can reliably return 3 quotes on deadline. Only PAINT, FLOOR, CLEAN, PLAST, CONREC, GLAZ, CONC and TILE clear that today (see Trades tab, column "Leads held").',
'Quote speed is an estimate from scope type, not measured. Measure it from the first real jobs and update.',
'ABS counts are all Victorian businesses in the ANZSIC class (including sole traders and residential-only firms). Several trades share one class (e.g. 3299 Other construction), so the count is the class size, not the trade size.',None,
('Recommendation',Font(bold=True)),
'Launch with wave 1 (9 core trades + ceilings, partitions, demolition, doors, joinery): these are in nearly every fitout, scopes are clear from drawings, and we already hold most of the leads.',
'Keep wave 2 visible on the website and take orders, but only promise a deadline once 15+ subbies per trade have agreed to receive RFQs. Services (ELEC, MECH, PLUMB, FIREP) are the biggest markets but the slowest, most design-dependent quotes.',
'Listing 55 trades creates a fulfilment risk. The "price on request" tier and the 2-business-hour deadline check (full refund if we can not meet it) are the safety net.',None,
('Sources',Font(bold=True)),
'ABS, Counts of Australian Businesses, including Entries and Exits, Jul 2021 - Jun 2025 (data cube 8165DC02, released 16 Dec 2025): https://www.abs.gov.au/statistics/economy/business-indicators/counts-australian-businesses-including-entries-and-exits/jul2021-jun2025 . June 2026 cubes due 18 Dec 2026: refresh then.',
'Victorian Building Authority / BPC plumber classes: https://www.bpc.vic.gov.au/plumbers/plumber-classes-and-categories',
'Energy Safe Victoria, registered electrical contractors: https://www.energysafe.vic.gov.au/licensing/electrical-licences/licence-types/registered-electrical-contractors-rec']
for i,x in enumerate(L,1):
  if x is None: continue
  if isinstance(x,tuple): ws.cell(i,1,x[0]).font=x[1]
  else: c=ws.cell(i,1,x); c.alignment=Alignment(wrap_text=True)
# Trades
ws=wb.create_sheet('Trades')
hd=['Code','Trade','Category','Proposed price (+ GST)','Price at 3+ trades (+ GST)','Sold online?','Launch wave','ANZSIC class','Vic businesses (class total)','Vic 5-19 staff','Vic 20-199 staff','Licence / compliance note','Likely quote speed (estimate)','Leads held (base + rounds 2-4)','Gap to 15 leads','Notes']
ws.append(['55 trades on the website (V7.1): price, wave, market size, leads held']); ws['A1'].font=TF
ws.append(['Prices are proposed, not validated. Market counts: ABS 8165DC02, Victoria, June 2025, by ANZSIC class (shared classes shown in full). Wave and quote speed are our assessment.'])
ws.append([]); ws.append(hd)
CN=dict(TR.CATS)
for t in TR.T:
  c,name,cat,base,tier,kw,anz,lic=t
  a=ABS.get(anz)
  held=PREV.get(c,0)+r4.get(c,0)
  disc='' if tier=='req' else (250 if base==295 else 350 if (base==395 and c!='CONREC') else base)
  r=len(ws['A'])+1
  ws.append([c,name,CN[cat],'On request' if tier=='req' else base,disc,'No - price on request' if tier=='req' else 'Yes',wave(t),f'{anz} {ANZ.get(anz,"")}',a[0] if a else 'not pulled',a[1] if a else '',a[2] if a else '',lic or '-',speed(t),held,f'=MAX(0,15-N{r})',NOTE.get(c,'')])
n=len(ws['A']); 
for col,w in zip('ABCDEFGHIJKLMNOP',[8,34,26,14,14,16,20,34,13,10,11,42,40,12,10,48]): ws.column_dimensions[col].width=w
for cell in ws[4]: cell.font=H; cell.fill=HF; cell.alignment=Alignment(wrap_text=True,vertical='center')
for row in ws.iter_rows(min_row=5,max_row=n):
  for cell in row: cell.alignment=wrap
  for k in (3,4): row[k].number_format='"$"#,##0'
  for k in (8,9,10): row[k].number_format='#,##0'
ws.freeze_panes='C5'; ws.auto_filter.ref=f'A4:P{n}'
ws.append([]); ws.append(['Totals','','','','','=COUNTIF(F5:F%d,"Yes")&" online"'%n,'=COUNTIF(G5:G%d,"1*")&" in wave 1"'%n,'','','','','','',f'=SUM(N5:N{n})',f'=COUNTIF(O5:O{n},0)&" trades at 15+"'])
for cell in ws[n+2]: cell.font=Font(bold=True)
# Subcontractors_new (same columns as B_Subcontractors)
ws=wb.create_sheet('Subcontractors_new')
ws.append(['New subcontractor leads, round 4 (paste into B_Subcontractors)']); ws['A1'].font=TF
ws.append(['Proposed IDs assume rounds 2 and 3 (to SUB-0337) are loaded first. Check the next free ID before pasting and renumber if needed.'])
ws.append([])
sh=['Sub ID','Company name','ABN','Primary trade','Second trade','Regions served','Contact name','Email','Phone','Source','Consent status','Consent date / evidence','Licence / registration no.','Public liability expiry','PL cover ($m)','WorkCover / WorkSafe Vic','SWMS on file','Min job size ($)','Capacity',"Related party (Tam's business)",'Do not contact','Notes (paste into column AB)']
ws.append(sh)
for i,r in enumerate(rows):
  tr,dom,name,ph,em,addr,svc=r
  reg='Regional VIC' if 'regional' in addr.lower() else 'Melbourne'
  note=f'Website {dom} checked 14/12/2026 ({TN[tr]}). Location: {addr}. Services: {svc}. Company name taken from website: confirm trading name and ABN.'
  if LIC.get(tr): note+=f' Licence to check: {LIC[tr]}.'
  note+=' Verify insurance; get consent by phone before any RFQ. A public email is not consent.'
  ws.append([f'SUB-{338+i:04d}',name,None,tr,None,reg,None,None if em=='-' else em,None if ph=='-' else ph,'Company website','Not contacted',None,None,None,None,None,None,None,'Unknown','N','N',note])
m=len(ws['A'])
for col,w in zip('ABCDEFGHIJKLMNOPQRSTUV',[10,34,10,9,9,13,10,34,16,15,13,12,12,12,8,10,8,9,9,10,9,90]): ws.column_dimensions[col].width=w
for cell in ws[4]: cell.font=H; cell.fill=HF; cell.alignment=Alignment(wrap_text=True)
ws.freeze_panes='C5'; ws.auto_filter.ref=f'A4:V{m}'
# Excluded
ws=wb.create_sheet('Excluded'); ws.append(['Website','Type','Reason'])
for r in drops: ws.append([r[1],'Subcontractor',r[2]])
for d,why in [('melbournepowergroup.vercel.app','template site, not a real business page'),('controlsystems.net','US company'),('usafiredoor.com','US company'),('makomillworkinc.com','US company'),('in-forme.co','design studio, not a trade contractor'),('nettlescs.com','not confirmed as Australian'),('firesafeboard (manufacturer list)','manufacturer, not installer'),('bslgroup.com.au','excluded by standing rule'),('15 domains','already in Operations workbook or rounds 2-3 (e.g. parkon, masterlinings, hydrostop, integrityglazing, mpegrp)')]: ws.append([d,'Subcontractor',why])
ws.column_dimensions['A'].width=40; ws.column_dimensions['C'].width=70
for cell in ws[1]: cell.font=H; cell.fill=HF
wb.save(OUT); print(OUT,len(rows),dict(r4))
