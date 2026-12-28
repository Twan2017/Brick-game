# Kiest per set het model dat er het meest op lijkt. Eerst: node tools/lijk_soort.mjs, dan python3 tools/lijk.py (maakt lijk.json, zet dat in data/).
import json,sqlite3,re,math,collections,numpy as np,glob,pickle
import scipy.sparse as sp
D='data/'
S=json.load(open(D+'sets.json'));op={r[0]:r for r in S};ix=json.load(open(D+'echt/index.json'));meta=json.load(open(D+'meta.json'))
L={}
for f in glob.glob(D+'lijst/*.json'): L.update(json.load(open(f)))
delen=[]
for f in sorted(glob.glob(D+'delen/*.json')): delen+=json.load(open(f))
naam=[re.sub(r'\b(with|w/).*? (print|pattern|sticker).*$','',d[0],flags=re.I)[:60] for d in delen]
STOP=set('the of and a with set lego in for to pack box limited edition new kit model s 1 2 3 at on mini -'.split())
def tok(r):
    t=[re.sub(r'(?<=...)s$','',w) for w in re.findall(r'[a-z0-9]+',r[1].lower().replace('-wing','wing'))]
    return [w for w in t if w not in STOP]
SYN={'automobile':'car','racer':'race','racing':'race','aeroplane':'plane','airplane':'plane','jet':'plane','copter':'helicopter','lorry':'truck','ship':'boat','locomotive':'train','engine':'train','fortress':'castle','cottage':'house','home':'house','villa':'house','puppy':'dog','kitten':'cat','digger':'excavator','bike':'motorcycle','motorbike':'motorcycle','chopper':'motorcycle','rover':'rover'}
E=[n for n in ix if n in L]; T=[r[0] for r in S if r[5]>=12 and r[0] not in ix and r[0] in L]
print(len(E),len(T),'te klein:',sum(1 for r in S if 0<r[5]<12 and r[0] not in ix))
def mat(ns,maak):
    v={};R,C,V=[],[],[]
    for i,n in enumerate(ns):
        for k,w in maak(n).items(): R.append(i);C.append(v.setdefault(k,len(v)));V.append(w)
    return v,sp.csr_matrix((V,(R,C)),(len(ns),len(v)))
def deelv(n):
    c=collections.Counter();l=L[n]
    for i in range(0,len(l),2): c[naam[l[i]]]+=l[i+1]
    return {k:math.sqrt(q) for k,q in c.items()}
def naamv(n):
    return {SYN.get(w,w):1. for w in tok(op[n])}
A=E+T
def genorm(maak):
    v,M=mat(A,maak);df=np.asarray((M>0).sum(0)).ravel();M=M@sp.diags(np.log(1+len(A)/df)**1.0)
    M=sp.diags(1/np.maximum(1e-9,np.sqrt(np.asarray(M.multiply(M).sum(1)).ravel())))@M;return M.tocsr()
P=genorm(deelv);Q=genorm(naamv);k=len(E)
N=np.array([op[n][5] for n in A],float);th=np.array([op[n][3] for n in A]);sub=np.array([hash(op[n][4]) for n in A])

K=json.load(open('soort.json'));GR={}
for g in ['stomer boot piratenschip duikboot','ruimteschip sterrenkruiser ruimtestation','auto brandweer bus','graafmachine kraan tractor brandweer','huis kasteel tempel koepel','toren eiffel','raket maanlander ruimteschip','helikopter vliegtuig','loper robot']:
    for a in g.split():
        for b in g.split(): GR.setdefault(a,set()).add(b)
spul=re.compile(r'^gear|^books|storage|service pack|supplemental|bulk|database');GEEN={'steen','cadeau','boek','shirt','tas','mok','potlood','klok','schilderij','emmer'}
soort=[K[n][0] for n in A]
# Geen soort in de naam: kijk welke soort sets met dezelfde onderdelen zijn.
raad=[None]*len(A);wel=np.array([i for i,s in enumerate(soort) if s and s not in GEEN and not spul.search(K[A[i]][2])]);PW=P[wel].T.tocsc()
for b in range(0,len(A),1500):
    i=[x for x in range(b,min(b+1500,len(A))) if not soort[x]]
    if not i: continue
    s=(P[i]@PW).toarray()
    for r,x in enumerate(i):
        s[r]+=.06*(th[wel]==th[x])+.08*(sub[wel]==sub[x]); top=np.argpartition(-s[r],14)[:14];c=collections.Counter()
        for q in top:
            if wel[q]!=x: c[soort[wel[q]]]+=max(0,s[r,q])**2
        if c:
            z,w=c.most_common(1)[0]
            if w/sum(c.values())>=.5 and s[r,top].mean()>.3: raad[x]=z
print('geraden',sum(r is not None for r in raad),'zonder',sum(1 for a,b in zip(soort,raad) if not a and not b))
KE=[soort[j] or raad[j] for j in range(k)];EIGEN=dict(ruimteschip=.3,sterrenkruiser=.3,robot=.3,loper=.3,figuur=.6,hond=.3,vogel=.3,haai=.3,dino=.25,draak=.2,kasteel=.25,tempel=.3,toren=.35,koepel=.5,brug=.25,stadion=.35,eiffel=.5)
uit={};w=collections.Counter();vb=collections.defaultdict(list)
for b in range(0,len(T),2000):
    i=np.arange(k+b,min(k+b+2000,len(A)));p=(P[i]@P[:k].T).toarray();q=(Q[i]@Q[:k].T).toarray();rat=N[None,:k]/N[i][:,None];r=np.abs(np.log(rat))
    s=.55*p+.5*q+.08*(th[i][:,None]==th[None,:k])+.05*(sub[i][:,None]==sub[None,:k])-.22*np.clip(r-.25,0,3)
    for a,x in enumerate(i):
        n=A[x];sn=soort[x];kk=sn or raad[x]
        if re.search('bionicle|hero factory|exo-force|throwbot|slizer|galidor|constraction',K[n][2]): kk=sn='robot'
        if spul.search(K[n][2]) or op[n][3]==th[x] and meta['themas'][op[n][3]].lower().startswith(('gear','duplo','bulk','modulex','clikits')) and 0: w['spul']+=1;continue
        if 'brickheadz' in K[n][2]:
            h=np.where((th[:k]==th[x])&(rat[a]>.42)&(rat[a]<1.7),s[a],-9);j=h.argmax()
            if h[j]>0: uit[n]=[E[j],int(q[a,j]>.9)];w['model']+=1;continue
        if kk in GEEN: kk=None if sn else kk
        duplo=meta['themas'][op[n][3]].lower() in('duplo','primo','quatro')
        h=s[a].copy();zelfde=q[a]>.95;h+=np.where(zelfde,.22*np.clip(r[a]-.25,0,1.4),0);h[((rat[a]<.42)|(rat[a]>1.7))&~(zelfde&(rat[a]>=.42)&(rat[a]<5.5))]=-9
        if kk:
            for j in range(k): h[j]+= .15 if KE[j]==kk else (-.05 if KE[j] in GR.get(kk,()) else -9)
            
            if kk in EIGEN: h[(q[a]<EIGEN[kk])&(p[a]<.75)]=-9
            j=h.argmax();g=.33 if KE[j]==kk else .38
            if h[j]>=g and not duplo: uit[n]=[E[j],int(q[a,j]>.9 or p[a,j]>.8)];w['model']+=1;vb['model'].append((n,E[j],h[j],kk));continue
            uit[n]=kk;w['ontwerp '+('naam' if sn else 'geraden')]+=1;vb['ontwerp'].append((n,kk));continue
        j=h.argmax()
        if h[j]>=.42 and not duplo: uit[n]=[E[j],int(q[a,j]>.9 or p[a,j]>.8)];w['los model']+=1;vb['los'].append((n,E[j],h[j],'-'));continue
        z=K[n][1] if not duplo else None
        if z and z not in GEEN and not re.search('educational|promotional|seasonal|dots',K[n][2]): uit[n]=z;w['ontwerp thema']+=1;vb['thema'].append((n,z));continue
        w['puzzel']+=1;vb['puzzel'].append((n,))
print(w,len(uit));random=__import__('random');random.seed(9)
for g,l in vb.items():
    print('---',g,len(l))
    for e in random.sample(l,min(len(l),16)): print('  ',op[e[0]][1][:40],f'[{meta["themas"][op[e[0]][3]][:14]}]',op[e[0]][5],'->',*( [op[e[1]][1][:38],op[e[1]][5],round(float(e[2]),2),e[3]] if len(e)>2 else e[1:]))
for n in ['75192-1','71043-1','10307-1','75313-1','75257-1','10316-1','76269-1','21061-1','75331-1']: print(op[n][1],'->',uit.get(n), op[uit[n][0]][1] if isinstance(uit.get(n),list) else '')
json.dump(uit,open('lijk.json','w'),separators=(',',':'));print(collections.Counter(v for v in uit.values() if isinstance(v,str)).most_common(70))
