import re,json,sys,collections
sys.path.insert(0,'/tmp/wqs3')
from regions import sreg
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
TODAY='19/12/2026'; START=1091
PREV={r[-1].split()[1] for f in ('rows5.json','rows5b.json','rows5c.json') for r in json.load(open('/tmp/wq5/'+f))}
G=json.load(open('/tmp/wq5/good.json'))
BM=json.load(open('/tmp/wq6/bpcmap.json'))
G=[r for r in G if r['dom'] in BM]
TR={l.split("'")[1]:l.split("'")[3] for l in open('/mnt/project-files/website-demo/v7-1/source/trades.py') if l.strip().startswith("('") and len(l.split("'"))>8}
GENERIC=re.compile(r'^(info|admin|sales|office|enquir\w*|inquir\w*|hello|contact\w*|service\w*|mail|accounts?|quotes?|quoting|estimat\w*|tenders?|projects?|reception|team|support|bookings?|jobs|work|operations|ops|general|design|install\w*|commercial|hire|orders?|help|customerservice|cs|admin\w*)$')
GEN_WORDS=re.compile(r'\b(home|welcome|melbourne|victoria|vic|commercial|residential|industrial|services?|specialists?|experts?|contractors?|company|best|top|local|licensed|trusted|professional|quality|affordable|installation|install|repairs?|near me|suburbs?|eastern|western|northern|south|east|north|west|&|and|in|for|the|your|of|to|we|our)\b',re.I)
def domtokens(d): return re.sub(r'[^a-z]','',d.split('.')[0].lower())
def clean_name(r):
    d=r['dom']; t=(r.get('name') or '').replace('│','|')
    parts=[p.strip() for p in re.split(r'\s[|–—\-:•»]\s|\s\|\s|\|',t) if p.strip()]
    tok=domtokens(d); best=None;bs=-1
    for p in parts:
        k=re.sub(r'[^a-z]','',p.lower())
        if not k or p.lower() in('home','updatesitename'): continue
        sc=sum(1 for i in range(len(k)-3) if k[i:i+4] in tok)/max(1,len(k)-3)
        if len(p)>60: sc-=0.5
        if sc>bs: bs,best=sc,p
    if not best or bs<0.15:
        from importlib import util
        sys.path.insert(0,'/tmp/wqs'); import seg as SG; SG.W.update('electrical electrics electric elec electrician electricians plumbing plumbers plumber air heating cooling conditioning mech mechanical fire fires protection demolition demo defits signs sign signage joinery cabinets kitchens doors door hardware tiling data comms cabling networks power lighting solar refrigeration hvac flow cold advance tric ct systems glass partitions interiors fitouts fitout carpentry construct construction cleaning clean asbestos removal'.split()); segname=SG.name
        return segname(d), True
    best=re.sub(r'\s*(Pty\.? Ltd\.?|PTY LTD)$','',best).strip(' ,.')
    if best.isupper() and len(best)>4: best=best.title()
    return best, False
def gen_email(es,dom=''):
    tok=domtokens(dom)
    out=[]
    for e in es:
        e=e.replace('%20',''); lp=re.sub(r'[^a-z]','',e.split('@')[0])
        if GENERIC.match(e.split('@')[0]) or (len(lp)>=4 and (lp in tok or tok[:5] in lp)): out.append(e)
    return out[0] if out else None
STREET=re.compile(r'((?:(?:Unit|Suite|Shop|Level|Factory|Warehouse)\s*\w+,?\s*)?\d+[A-Za-z]?(?:\s*[/-]\s*\d+[A-Za-z]?)*\s+[A-Z][A-Za-z\']+(?:\s+[A-Z][A-Za-z\']+)*\s+(?:St|Street|Rd|Road|Ave|Avenue|Dr|Drive|Ct|Court|Cres|Crescent|Pde|Parade|Hwy|Highway|Blvd|Boulevard|Way|Pl|Place|Lane|Ln|Cl|Close|Tce|Terrace|Gr|Grove|Loop|Circuit|Cct)\b\.?,?\s+[A-Z][A-Za-z ]+?,?\s+(?:VIC|Vic|Victoria),?\s*3\d{3})')
def clean_addr(a):
    m=STREET.search(a or '')
    if m: return re.sub(r'\s+',' ',m.group(1)).strip(' ,')
    m=re.search(r'([A-Z][A-Za-z ]+,?\s+(?:VIC|Victoria),?\s*3\d{3})',a or '')
    return m.group(1).strip() if m else ''
OV={'aacae.com.au':'Australian Air Conditioning & Electrical','auscool.net.au':'Auscool','csvic.com.au':'Climate Solutions Victoria','hpacs.com.au':'HPACS Air Conditioning & Mechanical','melbournecanopy.com.au':'Melbourne Canopy','qcpe.com.au':'QCPE','sepg.com.au':'South East Plumbing Group','natelecom.com.au':'N & A Australia','pden.com.au':'PDEN','telephonesonline.com.au':'Telephones Online','fwsrgroup.com.au':'FWSR Group','firesp.com.au':'Fire SP','comdefits.com.au':'Commercial Defits and Make Good','o-p-s.com.au':'Office Partitioning Systems','comshop.com.au':'Complete Shopfitters','lmlocksmiths.com.au':'LM Locksmiths','dgraphics.com.au':'Dandenong Graphics','metrictile.com.au':'Metric Tile','tilescape.com.au':'Tilescape','coldflow.net.au':'Coldflow','advancehc.com.au':'Advance Heating & Cooling','myes.com.au':'MYES','spluselec.com.au':'S+ Electrical Services','emeraldcj.com.au':'Emerald Custom Joinery','molec.com.au':'Molec','rosscookeplumbing.com.au':'Ross Cooke Plumbing','electricians.com.au':'Electricians.com.au','operablewalls.com.au':'Operable Walls','themcgroup.com.au':'The Melbourne Carpentry Group'}

OV.update({'priceriteinsulation.com.au':'Pricerite Insulation','decoandco.com.au':'Deco & Co','installco.com.au':'Installco','tint.melbourne':'Tint Melbourne','mi-plumbing.com.au':'MI Plumbing','progressivecorporate.com.au':'Progressive Corporate','australianrenderingcompany.com.au':'Australian Rendering Company','rendercraft.com.au':'Rendercraft','citywidetemporaryfencing.com.au':'Citywide Temporary Fencing','ecotrans.com.au':'Ecotrans','rapidsawing.com':'Rapid Sawing & Drilling','armourcoat.com.au':'Armourcoat','a1fittingsandfabrications.com.au':'A1 Fittings and Fabrications','bluebellwaterproofing.com.au':'Bluebell Waterproofing','sffencing.com.au':'SF Fencing','cathronroads.com.au':'Cathron Roads','fabconcivil.com.au':'Fabcon Civil','vtstainlesssteel.com.au':'VT Stainless Steel','mbcaulkingservices.com.au':'MB Caulking Services','gate.com.au':'Gate.com.au','asphaltpavingco.com.au':'Asphalt Paving Co','asbestosremoved.com.au':'Asbestos Removed','melbourneasbestos.com.au':'Melbourne Asbestos','phaseoneasbestos.com.au':'Phase One Asbestos','metalroofco.com.au':'Metal Roof Co','golemacroofingandplumbing.com.au':'Golemac Roofing & Plumbing','bennettsgutters.com.au':'Bennetts Gutters','thtsteel.com.au':'THT Steel','scaffandbrick.com.au':'Scaff and Brick','qualitybricklayermelbourne.com':'Quality Bricklayer Melbourne','controltechsecurity.com.au':'Controltech Security','defendsecuritygroup.com.au':'Defend Security Group','nexgencgp.com.au':'Nexgen CGP','infra-projects.com.au':'Infra Projects','cgppolishedconcrete.com.au':'CGP Polished Concrete','mansdc.com.au':'MANS DC','earthmovingmelb.com.au':'Kaya Earth Moving','ecotrans.com.au':'Ecotrans','melbournefrostedglass.com.au':'Melbourne Frosted Glass','bpointcomms.com.au':'Bpoint Security','accessscaffolding.com.au':'Access Scaffolding','alltradescaffolding.com.au':'Alltrade Scaffolding','scaffrightscaffolding.com.au':'Scaffright Scaffolding','rbroofing.com.au':'RB Roofing','grmsystems.com':'GRM Systems','sametpainting.com.au':'Samet Painting','1800plumber.com.au':'1800 Plumber','kirkbuild.com.au':'Kirkbuild'})
DROP={'auroraofficefurniture.com.au','rapidsc.com.au','melbourneelevators.com.au','decowallpaper.com.au','awremovals.com.au','littlehamptonbrick.com.au','melbournebrick.com.au','landmarkreblocking.com.au'}
NAMED_EM={'tony@tonycaulk.com.au','tim.rapidsawingdrilling@gmail.com'}
FIXN={'Aps':'APS','Jwt':'JWT','Mps':'MPS','Pta':'PTA','Rb':'RB','Oj':'OJ','At Steel':'AT Steel','Djb':'DJB','Fjr':'FJR','Td':'TD','Cpk':'CPK','Kds':'KDS','Di Sign':'DI Sign','House Hold':'Household'}
DROP2={'morelloearthmoving.com.au','crosbycontractors.com.au','thecabinetjoint.com.au','countrysidecarpentry.com.au','plunkettbuilding.com.au','hedindustries.com.au','idfitouts.com','riofloors.com.au'}
rows=[];seen=set()
order={t:i for i,t in enumerate(['DEMO','JOIN','PART','CARP','CONC','FIREP','STEEL','GLAZ','TILE','PLAST','ROOF','INSUL','ACOUS','TOIL','LOCK','KITCH','TIMBF','WALLC','BLIND','FILM','GAS','SOLAR','LIFT','LAND','PAVE','FENCE','FURN','RENDER','CAULK','CUT','HOARD','WASTE','CIVIL','CLAD','WPRF','EPOXY','POLC','LINE','SEC','SCAF','STEEL','ROOF','BRICK','ELEC','MECH','PLUMB','DATA','FIREP','FIRED','PFIRE','DEMO','ASB','CEIL','PART','CARP','JOIN','DOOR','SIGN','TILE','CLEAN'])}
G.sort(key=lambda r:(order.get(r['tr'],99),r['dom']))
for r in G:
    if r['dom'] in seen or r['dom'] in PREV or r['dom'] in DROP: continue
    seen.add(r['dom'])
    nm,fromdom=clean_name(r)
    if r['dom'] in OV: nm,fromdom=OV[r['dom']],False
    b=BM[r['dom']]; bn=re.sub(r'\s+',' ',b['name']).strip()
    nm=bn.title() if bn.isupper() else bn; nm=re.sub(r"'S\b","'s",nm); fromdom=False
    nm=re.sub(r'\bAnd\b','and',nm)
    for a,b2 in FIXN.items(): nm=re.sub(r'\b'+a+r'\b',b2,nm)
    if r['dom'] in DROP2: continue
    ph=(r.get('ph') or [None])[0]
    em=gen_email(r.get('em') or [],r['dom'])
    if em in NAMED_EM: em=None
    if not ph and not em: continue
    ad=clean_addr(r.get('addr'))
    reg=sreg(clean_addr(r.get('addr'))) if clean_addr(r.get('addr')) else ''
    if reg.startswith('Regional') or re.search(r'NSW|Albury|Wodonga',r.get('addr') or ''): continue
    note=f'Website {r["dom"]} checked {TODAY}. Holds current BPC building practitioner registration as {bn}'+(f' (ABN {b["abn"]})' if b['abn'] else '')+('; ABN matches the website' if b['abn_on_site'] else '')+'.'
    if ad: note+=f' Location: {ad}.'
    if len(r.get('ph') or [])>1: note+=' Other phone on site: '+', '.join(r['ph'][1:3])+'.'
    if r.get('em') and not em: note+=' Only a named-person email is published, so it was left out (phone kept).'
    if em and re.search(r'@(gmail|hotmail|outlook|yahoo|bigpond)\.',em): note+=' Email is a personal-provider address.'
    if r.get('resi',0)>=8 and r.get('resi',0)>2*max(1,r.get('comm',0)): note+=' Site leans residential: confirm commercial work on first call.'
    if not r.get('comm'): note+=' Site does not mention commercial work: confirm fit.'
    if fromdom: note+=' Company name taken from website domain.'
    note+=' Found via the BPC register (DataVic, internal prospecting only); contact details from the company website only. Confirm trading name, ABN, licence and insurance; get consent by phone before any RFQ.'
    rows.append([None,nm,None,r['tr'],None,sreg(ad) if ad else 'Melbourne (area not stated)',None,em,ph,'Company website','Not contacted',None,None,None,None,None,None,None,'Unknown','N','N',note])
for i,x in enumerate(rows): x[0]=f'SUB-{START+i:04d}'
json.dump(rows,open('/tmp/wq5/rows5d.json','w'))
hdr=['Sub ID','Company name','ABN','Primary trade','Second trade','Regions served','Contact name','Email','Phone','Source','Consent status','Consent date / evidence','Licence / registration no.','Public liability expiry','PL cover ($m)','WorkCover / WorkSafe Vic','SWMS on file','Min job size ($)','Capacity',"Related party (Tam's business)",'Do not contact','Notes (paste into column AB)']
wb=Workbook();H=Font(bold=True,color='FFFFFF');F=PatternFill('solid',fgColor='1F3A5F')
H2=collections.Counter(json.load(open('/tmp/wq5/held.json'))['cnt'])+collections.Counter(r[3] for f in ('rows5.json','rows5b.json','rows5c.json') for r in json.load(open('/tmp/wq5/'+f))); c=collections.Counter(x[3] for x in rows)
r0=wb.active;r0.title='README'
txt=[('WeQuote new leads, round 5 part 4 (19 Dec 2026)',True),('',False),
(f'{len(rows)} new subcontractors (SUB-{START:04d} to SUB-{START+len(rows)-1:04d}), companies on the BPC building practitioner register. All have a public phone or generic email. All are "Not contacted".',False),
('IDs follow round 5 parts 1-3 (SUB-0435 to SUB-1090). These rows were loaded into the Operations Google Sheet on 18/12/2026.',False),('',False),('Per trade: held before, new in this round, total',True)]
for t,_ in sorted(c.items(),key=lambda x:order.get(x[0],99)):
    txt.append((f'{t} ({TR.get(t,"")}): {H2.get(t,0)} + {c[t]} = {H2.get(t,0)+c[t]}',False))
txt+=[('',False),('Method and rules',True),
('Web searches by trade and Melbourne area; each company website (home, contact, about pages) checked by script for a published phone, generic email and Victorian address. No directories (Yellow Pages, Localsearch, hipages, Oneflare etc.), LinkedIn, brokers, ICN or EstimateOne were used. No emails guessed or decoded. Named-person emails left out.',False),
('De-duplicated against the Operations sheet and rounds 2-4 by website domain, email domain and phone. Interstate-only firms dropped.',False),
('Caveats: some firms lean residential (flagged in Notes); company names come from the website title and should be confirmed on the first call.',False)]
for t,b in txt:
    r0.append([t]); 
    if b: r0.cell(r0.max_row,1).font=Font(bold=True,size=12)
r0.column_dimensions['A'].width=130
ws=wb.create_sheet('Subcontractors_new');ws.append(['New subcontractor leads, round 5 part 4']);ws['A1'].font=Font(bold=True,size=13);ws.append([]);ws.append([]);ws.append(hdr)
for cc in ws[4]: cc.font=H;cc.fill=F;cc.alignment=Alignment(wrap_text=True,vertical='center')
for x in rows: ws.append(x)
for i,w in enumerate([11,34,12,9,9,22,12,36,16,16,14,12,12,12,10,12,10,10,10,10,10,90],1): ws.column_dimensions[ws.cell(4,i).column_letter].width=w
ws.freeze_panes='C5';ws.auto_filter.ref=f'A4:V{4+len(rows)}'
out='/mnt/project-files/wequote-system/leads/WeQuote_New_Leads_Round5d_Dec2026.xlsx';wb.save(out)
print(out,len(rows),sorted(c.items(),key=lambda x:order.get(x[0],99)))
