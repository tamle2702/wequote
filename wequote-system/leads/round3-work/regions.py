import re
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
