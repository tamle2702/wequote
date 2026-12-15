import json
base=lambda trade,code,extra: [["Quote reference",f"WQ-SAMPLE-0001-{code}"],["Project","Planet Fitness Broadmeadows - gym fitout of Tenancy 4 & 5"],
 ["Site","1185-1197 Pascoe Vale Road, Broadmeadows VIC 3047"],["Trade",trade],["Job type","Fitout of existing tenancy"],
 ["Building type","Gym / retail tenancy (BCA Class 6)"],["Region","Melbourne - north"],["Floor area","1,812 m2 total (zone areas in the pricing table)"]]+extra+[
 ["Drawings","Architectural Tender Issue 06/10/2026 + Retail Standards + Structural 02/11/2026 (link in email)"],["Quotes due","TBC"]]
Z=[("Lobby & airlock",74),("Main gym floor",890),("Functional training",289),("Black Card spa, pilates, cryo/hydro",252),("Lockers & WCs",165),("Back of house",58),("Miscellaneous / circulation",83)]
other=[["Other (add your own)","",None,None,None,""]]*2
specs={}
specs['PAINT']=None
specs['PLAST']=dict(title="Plasterboard and ceilings quote form",project=base("Plasterboard walls & ceilings","PLAST",[
 ["Wall types","T1/T2 76x0.55 studs @600 to 3.3 m; T3 150x0.75 @400 full height to 4.0 m; T4 92x0.75 @400 braced; T5 low wall with 75x4.0 SHS (structural S01-S12)"],
 ["Ceilings","Existing ceiling retained; new flush PB and MR PB ceilings/bulkheads; 600x600 white and MR grid ceilings; 590x590 black tile ceiling (A300)"]]),
 lines=[["Whole tenancy","Partition T1/T2 - 76 stud, PB both sides, to 3.3 m","T1, T2",None,None,"m2"],
 ["Whole tenancy","Partition T3 - 150 stud, full height to purlins, deflection head","T3",None,None,"m2"],
 ["Whole tenancy","Partition T4 - 92 stud, braced at 4200 AFFL","T4",None,None,"m2"],
 ["Whole tenancy","Low wall T5 - 150 stud with 75x4.0 SHS posts @1200","T5",None,None,"lm"],
 ["Lockers & WCs","Moisture-resistant PB to wet area walls","PBM",165,None,"m2"],
 ["Whole tenancy","Flush PB ceilings and bulkheads","PB",None,None,"m2"],
 ["Lockers & WCs","MR flush PB ceilings","PBM",165,None,"m2"],
 ["Whole tenancy","Suspended grid ceiling 600x600 white tile (incl. MR tile in wet areas)","ACT",None,None,"m2"],
 ["Black Card spa, pilates, cryo/hydro","Suspended grid ceiling 590x590 black tile, black trims","ACT",252,None,"m2"],
 ["Whole tenancy","Dragon ties and wall braces as per structural","DT, WB",None,None,"item"],
 ["Whole tenancy","Ceiling access panels to services engineers' requirements","-",None,None,"no."],
 ["Whole tenancy","Backing boards / noggings for fixtures (stretching bars, TVs, mirrors)","-",None,1,"item"],
 ["Whole tenancy","Site establishment, access equipment, clean-up, rubbish","-",None,1,"item"]]+other,
 yn_questions=["Fire/acoustic sealant included?","Access equipment included?"])
specs['FLOOR']=dict(title="Floor coverings quote form",project=base("Floor coverings","FLOOR",[
 ["Supply notes","Rubber gym flooring is tenant supply / vendor install - EXCLUDED. Tiling is a separate package."],
 ["Substrate","Slab grind/level is in the concrete rectification package - confirm on G001"]]),
 lines=[[z,"Vinyl flooring (where shown on A500)","VINYL",a,None,"m2"] for z,a in Z if z in ("Back of house","Black Card spa, pilates, cryo/hydro","Miscellaneous / circulation","Lobby & airlock")]+[
 ["Whole tenancy","Vinyl coved skirting 40 black (RB1)","RB1",None,None,"lm"],
 ["Whole tenancy","Vinyl wrap skirting to columns, mechanically fixed","RB1",None,None,"no."],
 ["Whole tenancy","Transition strips / edge trims between finishes","-",None,None,"lm"],
 ["Whole tenancy","Floor prep / minor patching by flooring trade (if not by CONREC)","-",None,1,"item"],
 ["Whole tenancy","Site establishment, protection, clean-up, rubbish","-",None,1,"item"]]+other,
 yn_questions=["Moisture testing of slab included?","Supply as specified brands?"])
specs['TILE']=dict(title="Tiling quote form",project=base("Wall & floor tiling","TILE",[
 ["Tiles","CT6 porcelain grey hexagon mosaic; 600x600 grey wall tile; grey floor tile (A940). Tile SUPPLY likely by tenant - confirm G001"],
 ["Wet areas","Screed to falls to drainage by tiler (A011 note 4); waterproofing per AS 3740"]]),
 lines=[["Lockers & WCs","Floor tiling incl. screed to falls","CT / floor tile",165,None,"m2"],
 ["Lockers & WCs","Wall tiling 600x600 grey","Wall tile",None,None,"m2"],
 ["Lockers & WCs","Feature mosaic tiling CT6","CT6",None,None,"m2"],
 ["Black Card spa, pilates, cryo/hydro","Floor/wall tiling where shown","CT",252,None,"m2"],
 ["Whole tenancy","Waterproofing membrane to wet areas (if in tiler's scope)","WPM",None,None,"m2"],
 ["Whole tenancy","Trims, movement joints and silicone","-",None,1,"item"],
 ["Whole tenancy","Site establishment, protection, clean-up, rubbish","-",None,1,"item"]]+other,
 yn_questions=["Tile supply included (if not tenant)?","Waterproofing certificate provided?"])
specs['CLEAN']=dict(title="Builders clean quote form",project=base("Builders clean","CLEAN",[
 ["Scope","Detail clean at completion (G001). Quantities below are floor areas from A100."],
 ["Glazing","Shopfront glazing clean inside and out; existing shopfront retained"]]),
 lines=[[z,"Final detail clean (floors, walls, fixtures, glazing)","-",a,a,"m2"] for z,a in Z]+[
 ["Shopfront (external)","External glazing and entry clean","-",None,1,"item"],
 ["Whole tenancy","Progressive / builders rough clean (if required)","-",None,None,"visit"],
 ["Whole tenancy","Rubbish removal from clean","-",None,1,"item"]]+other,
 yn_questions=["High-level cleaning (above 3 m) included?","Consumables and equipment included?"])
specs['CONREC']=dict(title="Concrete preparation quote form",project=base("Concrete rectification","CONREC",[
 ["Scope","Grinding, levelling and filler as required for flooring substrate (G001 slab/floor preparation)"],
 ["Site check","Existing slab condition unknown - site inspection recommended before pricing"]]),
 lines=[[z,"Grind and prepare slab for new floor finish","-",a,None,"m2"] for z,a in Z]+[
 ["Whole tenancy","Levelling compound / self-levelling where required","-",None,None,"m2"],
 ["Whole tenancy","Crack and joint repairs","-",None,None,"lm"],
 ["Whole tenancy","Concrete cutting / chasing and patching for services (A011)","-",None,None,"lm"],
 ["Whole tenancy","Core holes","-",None,None,"no."],
 ["Whole tenancy","Dust extraction, protection, clean-up, rubbish","-",None,1,"item"]]+other,
 yn_questions=["Site inspection done before pricing?","Dust-extracted equipment included?"])
for k,v in specs.items():
    if v: json.dump(v,open(f'/tmp/specs/{k}.json','w'),indent=1)
