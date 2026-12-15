import re,sys,collections,openpyxl
sys.path.insert(0,'/tmp/wqs3'); sys.path.insert(0,'/tmp/wqs')
from regions import region,sreg
from seg import name as segname
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
W='/tmp/wq3/'; TODAY='12/12/2026'
dom=lambda s:re.sub(r'^(https?://)?(www\.)?','',(s or '').lower().strip()).split('/')[0]
digits=lambda s:re.sub(r'\D','',s or '')[-9:]
# existing: live sheet values captured in xlsx + round 2 file
ex_dom=set(l.strip() for l in open(W+'known_r2.txt') if l.strip()); ex_ph=set(); ex_name=set()
wb=openpyxl.load_workbook('/mnt/project-files/wequote-system/WeQuote_Operations_A-C.xlsx',read_only=True)
for t,(w,e,p) in {'A_Builders':(7,10,11),'B_Subcontractors':(None,7,8)}.items():
  for r in wb[t].iter_rows(min_row=5,values_only=True):
    if not r[0] or not r[1]: continue
    ex_name.add(re.sub(r'[^a-z]','',str(r[1]).lower())[:14])
    if w is not None and r[w]: ex_dom.add(dom(r[w]))
    if r[e] and '@' in str(r[e]): ex_dom.add(str(r[e]).split('@')[1].split(';')[0].strip().lower())
    if r[p]: ex_ph.add(digits(str(r[p]).split('/')[0]))
r2=openpyxl.load_workbook('/mnt/project-files/wequote-system/leads/WeQuote_New_Leads_Round2_Dec2026.xlsx',read_only=True)
for t,(e,p) in {'Builders_new':(10,11),'Subcontractors_new':(7,8)}.items():
  for r in r2[t].iter_rows(min_row=5,values_only=True):
    if not r[0]: continue
    ex_name.add(re.sub(r'[^a-z]','',str(r[1]).lower())[:14])
    if r[e]: ex_dom.add(str(r[e]).split('@')[1].lower())
    if r[p]: ex_ph.add(digits(r[p]))
ex_ph.discard('')
raw={};drops=[]
for l in open(W+'raw.txt'):
  l=l.rstrip('\n')
  if l.startswith('DROP '):
    d,why=l[5:].split(' | ',1); drops.append((dom(d),why)); continue
  p=[x.strip() for x in l.split('|')]
  raw[dom(p[0])]=dict(ph=p[1].split(',')[0].strip(),em=p[2].split(',')[0].strip(),ad=(p[3] if len(p)>3 else '').strip())
def fixph(s):
  d=re.sub(r'\D','',s)
  if d.startswith('61'): d='0'+d[2:]
  if len(d)==10 and d.startswith('04'): return f'{d[:4]} {d[4:7]} {d[7:]}'
  if len(d)==10 and d.startswith('0'): return f'({d[:2]}) {d[2:6]} {d[6:]}'
  if len(d)==10 and d[:4] in('1300','1800'): return f'{d[:4]} {d[4:7]} {d[7:]}'
  return s
def cleanaddr(a):
  a=re.sub(r'^.{0,12}?(?=(Level|Suite|Unit|Factory|Office|PO Box|\d))','',a) if re.match(r'^[a-z .:]{0,12}[A-Z0-9]',a) and not re.match(r'^[A-Z]',a) else a
  return a.strip(' ,.')
bp={}
for l in open(W+'bpc.txt'):
  k,v=l.rstrip('\n').split('~'); n,reg,abn=v.split('^'); bp[k]=(n,reg,abn)
DESC={'1991projects.com.au':'Commercial construction and fit-outs','8projects.com.au':'Specialised project construction','additionprojects.com.au':'Design and fitout','ardorprojects.com.au':'Commercial fit-outs, design and construct (Bendigo)','associatedprojects.com.au':'Commercial and community construction','donmar.com.au':'Childcare and commercial builder','encoreprojects.com.au':'Bespoke architectural builder (residential-leaning)','franklinprojects.com.au':'Commercial builder (Bendigo)','gsprojects.com':'Commercial fitouts','hillbrook.co':'Local builder, Melbourne','juma.com.au':'Office fitouts','magellanprojects.com.au':'Commercial builder, Geelong and regional','perfectprojects.com.au':'Boutique residential and commercial builder','primemp.com.au':'Commercial facility maintenance and projects','riversideprojects.com.au':'Retail and hospitality fitout','twentythreeprojects.com.au':'Retail fitouts and event builds','upgradeprojects.com.au':'New builds, heritage works, high-end finishes','abwgroup.com.au':'Building services, Mildura','uniquebuilding.com.au':'Building maintenance and insurance repairs','tradecraftaust.com.au':'Refurbishment, construction and fitouts','terengroup.com':'Commercial builder','spiritbuild.com':'Commercial construction and office fitouts','skylinebg.com.au':'Building and project management','ppm-group.com.au':'Commercial and industrial builder','mrcconstructions.com.au':'Retail and commercial construction','mdcbuildinggroup.com.au':'Custom construction and renovation, Gippsland (residential-leaning)','keyystone.com.au':'Commercial builder, regional Victoria','kbbuildinggroup.com.au':'Cool room builder','inlineconstructiongroup.com.au':'Passive house and custom homes (residential-leaning)','firmagroup.com.au':'Design-led commercial and residential builder','dashbuilding.com.au':'Development, construction and fitouts','burallconstructiongroup.com':'Building rectification','kubrabuildingservices.com.au':'Residential, commercial and specialist builder','samssons.com.au':'Construction company, Thornbury','swanhillconstructiongroup.com.au':'Regional builder, Swan Hill','amitybg.com.au':'Building group, Camberwell','4dimensions.net.au':'Building contractor, Mulgrave','ablevic.com.au':'Building contractor','precisionconstructiongroup.com.au':'Construction group, Chadstone','notiongroup.com.au':'Building group, Thomastown','morebuildinggroup.com':'Building group, Braeside','kingconstructiongroup.com.au':'Builder, Mildura region'}
FIT={'1991projects.com.au','additionprojects.com.au','ardorprojects.com.au','gsprojects.com','juma.com.au','riversideprojects.com.au','twentythreeprojects.com.au','spiritbuild.com','tradecraftaust.com.au','dashbuilding.com.au'}
REG={'abwgroup.com.au':'Regional VIC','swanhillconstructiongroup.com.au':'Regional VIC','kingconstructiongroup.com.au':'Regional VIC','keyystone.com.au':'Regional VIC','ardorprojects.com.au':'Regional VIC','franklinprojects.com.au':'Regional VIC','mdcbuildinggroup.com.au':'Regional VIC','magellanprojects.com.au':'Geelong','firstimpressionsprojects.com.au':'South-East'}
B=[];XB=list(drops);bdoms=set()
for l in open(W+'bmatch.txt'):
  k,d=l.strip().split('|'); d=dom(d)
  if any(x==d for x,_ in drops): continue
  if d not in raw: XB.append((d,'not extracted')); continue
  r=raw[d]; dup=[]
  if d in ex_dom or (r['em'] and r['em'].split('@')[-1].lower() in ex_dom): dup.append('domain')
  if r['ph'] and digits(r['ph']) in ex_ph: dup.append('phone')
  n,reg,abn=bp[k]
  if re.sub(r'[^a-z]','',n.lower())[:14] in ex_name: dup.append('name')
  if dup: XB.append((d,'Already in sheet/round 2 ('+'/'.join(dup)+')')); continue
  B.append(dict(k=k,name=n,reg=reg,abn=abn,web=d,**r)); bdoms.add(d)
# subs
trade={dom(l.split('|')[1]):l.split('|')[0] for l in open(W+'smatch.txt') if '|' in l}
TOV={'concretetostyle.com.au':('FLOOR','CONREC'),'floormaintenancesolutions.com.au':('FLOOR','CONREC'),'completeconstructionservice.com.au':('CONREC','TILE'),'aluglass.com.au':('GLAZ','PLAST'),'sbshaustralia.com.au':('PAINT',None)}
NAMES={'cleanmybiz.com.au':'Clean My Biz','buildercleaning.com.au':'Builder Cleaning (Builders Cleaning Experts Melbourne)','sparkleoffice.com.au':'Sparkle Office','flexicoservices.com':'Flexico Services','meticuloussolutions.com.au':'Meticulous Solutions','newbuildcleaners.com.au':'New Build Cleaners','coastalbuildersclean.com.au':'Coastal Builder Clean','iklen.com.au':'iKlen','surfcoastcleaningcrew.com.au':'Surf Coast Cleaning Crew','cleaney.com.au':'Cleaney','akbcleaning.com.au':'AK Builders Cleaning','seynar.com.au':'Seynar','wdcfacilityservices.com.au':'WDC Facility Services','flowclean.com.au':'FlowClean','belscleaning.com.au':'Bels Cleaning','vibrantproperty.com.au':'Vibrant Property Services','robotcleaningsolutions.com.au':'Robot Cleaning Solutions','totalcleaningmelbourne.com.au':'Total Cleaning Melbourne','cleansweep.net.au':'Clean Sweep','ccsau.com.au':'Concrete Construction Solutions (CCS)','concretestructuralworks.com.au':'Concrete Structural Works','concretetostyle.com.au':'Concrete To Style','nupave.com.au':'Nupave','floormaintenancesolutions.com.au':'Floor Maintenance Solutions (FMS)','concretecancerrepairmelbourne.au':'Concrete Cancer Repair Melbourne','advanceremedial.com.au':'Advance Remedial','jcon.au':'J-Con Industries','dmgrund.com.au':'DM Grund','structuralservicesaus.au':'Structural Services Australia','bicon.com.au':'Bicon Waterproofing','waterproofingmelbourne.com.au':'Waterproofing Melbourne','completeconstructionservice.com.au':'Complete Construction Service','keelsonwaterproofing.com.au':'Keelson Waterproofing','vanguardwaterproofing.com.au':'Vanguard Waterproofing','prokotecoating.com.au':'ProKote Coating Service','hydrostop.com.au':'Hydrostop Waterproofing','seal-edge-waterproofing.com.au':'Seal Edge Waterproofing','caseyqualitycoatings.com.au':'Casey Quality Coatings','smartshield.com.au':'SmartShield Waterproofing','aquasealwaterproofing.net.au':'Aquaseal Waterproofing Systems','waterproofing.melbourne':'Waterproofing Solutions (waterproofing.melbourne)','vicprowaterproofing.com.au':'Vic Pro Waterproofing','advancewaterproofing.com.au':'Advance Waterproofing','scrmelbourne.com.au':'SCR Melbourne','brownlowbuilding.com.au':'Brownlow Building','dripstop.au':'Dripstop','ironcladremedial.com.au':'Ironclad Remedial','appliedconcrete.com.au':'Applied Concrete Services','3kwaterproofing.com.au':'3K Waterproofing','commercialglazing.com.au':'Commercial Glazing','hustleinstallations.com.au':'Hustle Installations','onestopglazingandaluminium.com.au':'One Stop Glazing & Aluminium','comglaze.com.au':'Commercial Glazing Solutions (Comglaze)','southmelbourneglass.com.au':'South Melbourne Glass','acgwindowsandglass.com.au':'ACG Windows & Glass','citiglass.com.au':'Citiglass','integrityglazing.com.au':'Integrity Glazing','joeyglass.com.au':'Joey Glass','glassyslide.com.au':'Glassy Slide','melbourneglazier.com.au':'Melbourne Glazier','maisonglassaluminium.com':'Maison Glass & Aluminium','originalglazing.com.au':'Original Glazing','economyglass.com.au':'Economy Glass','multiplexglassandglazing.com.au':'Multiplex Glass & Glazing','cuttsglassandglazing.com.au':'Cutts Glass and Glazing','standoutglazing.com.au':'Standout Glazing','berwickglass.com.au':'Berwick Glass','innovativeglass.com.au':'Innovative Glass','aluminiumshopfronts.com.au':'Aluminium Shopfronts','menzelglass.com.au':'Menzel Glass','glassexpress.com.au':'Glass Express','edgeglass.com.au':'Edge Glass & Aluminium','aluglass.com.au':'Aluglass Partitions & Shop Fronts','acwglazing.com':'ACW Glazing','geelongglass.com.au':'Geelong Glass & Aluminium (GGAPL)','melbournecommercialcarpentry.com.au':'Melbourne Commercial Carpentry','greylineconstructions.com.au':'Greyline Constructions','topgradecarpentry.com.au':'Top Grade Carpentry','altitudeco.com.au':'Altitude Co','precisionedgecarpentry.com.au':'Precision Edge Carpentry','bpbuildingconcepts.com.au':'BP Building Concepts','machellsconstruction.com.au':'Machells Construction','mcapcarpentry.com.au':'MCAP Carpentry','gcfsolutions.com.au':'GCF Solutions','dkcbuilding.com':'DKC Building & Carpentry','hutchesondoors.com.au':'Hutcheson Doors','decconcreting.com.au':'DEC Concreting','bcsconcreting.com.au':'BCS Concreting','concretingmelbourne.com.au':'Concreting Melbourne','kingcrete.com.au':'KingCrete Concreting','proformconcreting.com.au':'Proform Concreting','genformconcrete.com.au':'Genform Concrete','ysconcrete.com.au':'YS Concrete','hplconstruction.com.au':'HPL Construction','dandenongconcrete.com.au':'Dandenong Concrete','blurayconcreting.com.au':'Blu Ray Concrete','ymcconcreting.com.au':'YMC Concreting','proconcreting.com.au':'Pro Concreting (Torquay)','iaconoconcrete.com.au':'Iacono Concrete Contractors','dbcc.net.au':'DBCC Geelong Concreters','parrottaconcrete.com.au':'Parrotta Concrete','paintersofgeelong.com.au':'Painters of Geelong','painters-geelong.com.au':'Painters Geelong','stratapainting.com.au':'Strata Painting','sbshaustralia.com.au':'SBS Australia','ballaratpainting.au':'Ballarat Painting','proline-painting.com.au':'Proline Painting Services','painterspro.com.au':'PaintersPro','heathurst.com.au':'Heathurst Coatings','celticdecor.com.au':'Celtic Decor','brushprecision.com':'Brush Precision'}
S=[];XS=[]
for d,tr in trade.items():
  if any(x==d for x,_ in drops): continue
  if d not in raw: XS.append((d,'not extracted')); continue
  r=raw[d]; dup=[]
  if d in ex_dom or (r['em'] and r['em'].split('@')[-1].lower() in ex_dom and not re.search('gmail|outlook|yahoo|hotmail',r['em'])): dup.append('domain')
  if r['ph'] and digits(r['ph']) in ex_ph: dup.append('phone')
  nm=NAMES.get(d) or segname(d)
  if re.sub(r'[^a-z]','',nm.lower())[:14] in ex_name: dup.append('name')
  if dup: XS.append((d,'Already in sheet/round 2 ('+'/'.join(dup)+')')); continue
  t1,t2=TOV.get(d,(tr,None))
  S.append(dict(web=d,name=nm,tr=t1,tr2=t2,**r))
print(len(B),len(S),len(XB),len(XS)); print([x for x in XB if 'Already' in x[1] or 'not' in x[1]]); print([x for x in XS if 'Already' in x[1] or 'not' in x[1]])
import pickle; pickle.dump((B,S,XB,XS),open('/tmp/wqs3/data.pkl','wb'))
