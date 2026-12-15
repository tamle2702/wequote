import json,re
W=set("""ace melbourne painting painters painter paint paints decorating group pro services service solutions solution coatings coating commercial city west east south north victoria victorian vic aus aussie australia perfection precision unlimited redefine house werribee tiling and tilers tile tiles max landmark quest smart red ansell end we do custom artin melbourne's propainter colour colours colourway touch of a apollo mj fresh vy prime vision kops ezy flow pakenham premier mates geelong parker jb master stroke pnd wise choice brett downey con van der kley ballarat can creations ultimate co central alleviate inova exuberant signature finish mak mmp projects mu maxtone kian abm expert wecoat resolute blue sky jet black royal project green x dan home interior protect craft dura safe flooring floor floors line marking on point omega epoxy all surface women at work cbd thepaint pimp kons axea furlong hawthorn westpro sam simon austar russell mckinlay mitch art king david wyndham handyman leo alijee super roy coburg cbd lk ak experts mel poya jass frankston meggy alicon housepainters qp groups the star ceilings partitions partition celtic interiors hc plaster core pg vista plastering urban woodland office carpets christo industries victile top1 jm stone awf arch dv cp express artistic elevated interface bn citi city jet global melbournetiling flexy explicit jst clarkies coastal brighter zalu sunrise build""".split())
def seg(s):
    s=s.lower(); best=[None]*(len(s)+1); best[0]=[]
    for i in range(1,len(s)+1):
        for j in range(max(0,i-14),i):
            if best[j] is not None:
                w=s[j:i]; c=best[j]+[w]
                cost=lambda L:sum(1 if x in W else 3+len(x) for x in L)
                if best[i] is None or cost(c)<cost(best[i]): best[i]=c
    return best[-1]
def name(d):
    b=d.split('.')[0].replace('-',' ')
    out=[]
    for part in b.split():
        for w in seg(part):
            out.append(w.upper() if (w not in W and len(w)<=3) or w in('jb','mj','lk','ak','mu','hc','pg','jst','awf','abm','mmp','bn','pnd','qp','cbd','vy','dv','cp') else w.capitalize())
    return re.sub(r'\bAnd\b','&',' '.join(out))
if __name__=='__main__':
    d=json.load(open('/tmp/wqs/data.json'))
    for s in d['S']: print(s['web'],'=>',name(s['web']))
