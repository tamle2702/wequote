# WeQuote V7.1 trade catalogue (proposed, unvalidated prices, + GST).
# tier: core = subbie lists already started (rounds 1-3) | live = priced online, list to build | req = price on request
# Fields: code, name, cat, base, tier, keywords, anzsic (ABS class used for supply), lic (licence/registration note)
CATS = [
    ('prep', 'Strip-out, site & safety'),
    ('struct', 'Concrete & structure'),
    ('env', 'Roof, facade & waterproofing'),
    ('walls', 'Walls, ceilings & partitions'),
    ('join', 'Carpentry, joinery & doors'),
    ('fin', 'Floors & finishes'),
    ('serv', 'Services (licensed)'),
    ('ext', 'External works'),
    ('close', 'Handover'),
]
T = [
 # prep
 ('DEMO','Demolition & strip-out','prep',295,'live','strip out soft strip make good removal','3212','BPC demolisher registration only for larger demolitions; asbestos needs WorkSafe licence'),
 ('ASB','Asbestos removal','prep',0,'req','hazmat class a b licensed removalist','3299','WorkSafe Vic asbestos removal licence (Class A/B)'),
 ('CUT','Concrete cutting & core drilling','prep',295,'live','saw cutting coring scanning penetrations','3299',''),
 ('SCAF','Scaffolding & edge protection','prep',295,'live','scaffold edge protection mobile tower','3299','High-risk work licence (scaffolding)'),
 ('HOARD','Hoardings & temporary fencing','prep',195,'live','site hoarding temp fence barrier','3299',''),
 ('WASTE','Waste removal & skip bins','prep',195,'live','rubbish skips bins waste','2921',''),
 # struct
 ('CONC','Concreting','struct',295,'core','slab footings pour formwork','3221',''),
 ('CONREC','Concrete rectification','struct',395,'core','spalling concrete repair remedial cancer crack injection','3299',''),
 ('STEEL','Structural steel & metalwork','struct',395,'live','steel fabrication lintels beams balustrades handrails','3224','Shop drawings usually needed'),
 ('BRICK','Brick & blockwork','struct',295,'live','masonry block brick layer','3222',''),
 ('CIVIL','Civil & excavation','struct',0,'req','earthworks excavation bulk dig','3212',''),
 # env
 ('ROOF','Roofing & roof plumbing','env',295,'live','metal roof gutters downpipes sheeting','3223','BPC roofing (stormwater) plumbing licence for roof plumbing'),
 ('CLAD','Cladding & facade','env',0,'req','facade curtain wall acm panels','3299','Combustible cladding rules apply'),
 ('WPRF','Waterproofing','env',295,'live','membrane wet area roof balcony basement tanking','3299',''),
 ('GLAZ','Glazing & shopfronts','env',295,'core','windows glass shopfront aluminium frameless','3245',''),
 ('RENDER','Render & texture coatings','env',295,'live','acrylic render texture coat','3241',''),
 ('CAULK','Caulking & sealants','env',195,'live','silicone sealant joints','3299',''),
 # walls
 ('PLAST','Plasterboard & ceilings','walls',295,'core','plaster stud walls bulkheads drywall','3241',''),
 ('CEIL','Suspended grid ceilings','walls',295,'live','ceiling tiles grid acoustic','3241',''),
 ('PART','Glazed & demountable partitions','walls',295,'live','office partitions operable walls glass','3245',''),
 ('INSUL','Insulation','walls',195,'live','batts acoustic thermal','3239',''),
 ('ACOUS','Acoustic panels & treatments','walls',295,'live','sound absorption panels baffles','3239',''),
 ('PFIRE','Passive fire & fire stopping','walls',295,'live','fire collars penetrations fire rated sealing','3299','Fire stopping must match tested systems'),
 # join
 ('CARP','Carpentry','join',295,'core','framing fix out skirting','3242',''),
 ('JOIN','Joinery & shopfitting','join',295,'live','cabinets kitchenette reception desk benchtops vanities','1499','Shop drawings usually needed'),
 ('DOOR','Doors, frames & hardware','join',295,'live','door hardware locks frames','3242',''),
 ('TOIL','Toilet partitions & washroom accessories','join',295,'live','cubicles grab rails accessories','3239',''),
 ('LOCK','Lockers & shelving','join',195,'live','storage lockers shelving','3239',''),
 ('KITCH','Commercial kitchen equipment','join',0,'req','cafe kitchen exhaust canopy stainless','3239',''),
 # fin
 ('PAINT','Painting','fin',295,'core','paint coatings decorating','3244',''),
 ('FLOOR','Floor coverings','fin',295,'core','carpet vinyl tiles lino','3243',''),
 ('TILE','Wall & floor tiling','fin',295,'core','tiles ceramic porcelain','3243',''),
 ('TIMBF','Timber & hybrid flooring','fin',295,'live','timber floor sanding hybrid','3242',''),
 ('EPOXY','Epoxy & resin flooring','fin',295,'live','epoxy resin seamless','3299',''),
 ('POLC','Polished concrete & grinding','fin',295,'live','grind polish seal concrete floor','3299',''),
 ('WALLC','Wall coverings & vinyl','fin',195,'live','wallpaper vinyl wall','3244',''),
 ('BLIND','Blinds & window furnishings','fin',195,'live','roller blinds curtains','3239',''),
 ('FILM','Window film & manifestation','fin',195,'live','frosting manifestation film','3239',''),
 ('SIGN','Signage & wayfinding','fin',295,'live','signs wayfinding statutory signage','3239',''),
 # serv
 ('ELEC','Electrical & lighting','serv',395,'live','power lighting switchboard electrician','3232','Energy Safe Victoria registered electrical contractor'),
 ('DATA','Data & communications','serv',395,'live','cabling network comms','3232','ACMA cabling registration'),
 ('SEC','Security, CCTV & access control','serv',395,'live','cctv alarm access control intercom','3234',''),
 ('PLUMB','Plumbing & drainage','serv',395,'live','plumber sanitary drainage hot water','3231','BPC plumbing licence (sanitary, drainage, water supply)'),
 ('MECH','Mechanical & air conditioning','serv',395,'live','hvac air con ductwork ventilation','3233','BPC mechanical services licence + ARCtick'),
 ('FIREP','Fire sprinklers & hydrants','serv',395,'live','sprinkler hydrant hose reel fire services','3231','BPC fire protection plumbing licence'),
 ('FIRED','Fire detection & EWIS','serv',395,'live','smoke detection ewis alarm','3234',''),
 ('GAS','Gas fitting','serv',395,'live','gas','3231','BPC gasfitting licence'),
 ('SOLAR','Solar & EV charging','serv',395,'live','solar pv ev chargers','3232','Licensed electrical contractor'),
 ('LIFT','Lifts & escalators','serv',0,'req','lift elevator platform lift','3239',''),
 # ext
 ('LAND','Landscaping','ext',295,'live','garden planting softscape','3291',''),
 ('PAVE','Paving & asphalt','ext',295,'live','pavers asphalt carpark','3101',''),
 ('LINE','Line marking','ext',195,'live','carpark line marking','3299',''),
 ('FENCE','Fencing & gates','ext',295,'live','fence gates bollards','3299',''),
 # close
 ('CLEAN','Builders clean','close',195,'core','final clean builders clean','7311',''),
 ('FURN','Furniture supply & install','close',0,'req','ffe loose furniture workstations','3739',''),
]
POPULAR = ['PAINT','PLAST','CEIL','FLOOR','JOIN','ELEC','MECH','CLEAN','DEMO','GLAZ']
PACKS = [
 ('Office fitout', ['DEMO','PLAST','CEIL','PART','JOIN','PAINT','FLOOR','ELEC','DATA','MECH','FIRED','CLEAN']),
 ('Retail / hospitality', ['DEMO','PLAST','JOIN','TILE','PAINT','FLOOR','SIGN','ELEC','PLUMB','MECH','CLEAN']),
 ('Refurb / make good', ['DEMO','PLAST','CARP','PAINT','FLOOR','CLEAN']),
 ('Remedial / defects', ['CONREC','WPRF','CAULK','RENDER','PAINT']),
]
