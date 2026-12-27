# 村子的平面数据 v2：照 2010 年 11 月的卫星图（geo10.py，比例按经纬度算准），两家院子原样放进去，生成 vdata.js
import math, json, sys, os, numpy as np
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union, nearest_points
from shapely.prepared import prep
import geo10 as g, net
DX,DZ=7.0,-5.0                       # geo10 → 模型：马路中线正好在 z=-7.7，咱家那块地对上院子
T=lambda p:(p[0]+DX,p[1]+DZ)
r1=lambda v:round(float(v),1); r2=lambda v:round(float(v),2)
R3=lambda ps:[[r1(c) for c in p] for p in ps]
def yaw(a):                            # 角度 → 转角，正面朝南偏东
    y=-math.radians(a); f=(math.sin(y),math.cos(y))
    if f[0]*-.61+f[1]*.795<0: y+=math.pi
    return math.atan2(math.sin(y),math.cos(y))
def corners(x,z,L,W,y,m=0):
    c,s=math.cos(y),math.sin(y); L=L/2+m; W=W/2+m
    return [(x+c*i*L+s*j*W, z-s*i*L+c*j*W) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
def over(A,B):
    best=1e9; bv=None
    for P in(A,B):
        for i in range(4):
            ex,ez=P[(i+1)%4][0]-P[i][0],P[(i+1)%4][1]-P[i][1]; n=math.hypot(ex,ez); nx,nz=-ez/n,ex/n
            a=[p[0]*nx+p[1]*nz for p in A]; b=[p[0]*nx+p[1]*nz for p in B]; o=min(max(a),max(b))-max(min(a),min(b))
            if o<=0: return 0,None
            if o<best: best=o; sg=1 if sum(a)>sum(b) else -1; bv=(nx*sg,nz*sg)
    return best,bv
CORE=[(16.5,14.2,33.8,29.6,0),(-15.6,48.0,38.5,28.5,0)]   # 咱家、大伯家
# ---------- 底板：正南正北的一块，四角换到模型方向 ----------
AL=math.radians(32.1); ex=(math.sin(AL),math.cos(AL)); ez=(math.cos(AL),-math.sin(AL)); O=(-140.0,30.0)
en=lambda e,n:T(((e-O[0])*ex[0]+(n-O[1])*ex[1],(e-O[0])*ez[0]+(n-O[1])*ez[1]))
D={}
D['P']=[[r1(c) for c in en(*q)] for q in((-440,335),(445,335),(445,-470),(-440,-470))]
D['P0']=[[r1(c) for c in en(*q)] for q in((-330,185),(20,185),(20,-165),(-330,-165))]
PL=Polygon(D['P'])
# ---------- 路 ----------
NAMES=[r[0] for r in g.R]; DIRT={r[0]:r[4]=='d' for r in g.R}
net.RD.NET=[[r[0],'x',r[1],r[2],r[3]]+list(r[5:]) for r in g.R]; net.THRU=[]
MAIN=[T((x,g.MAINZ)) for x in range(-640,560,20)]
def bez(p0,p1,p2,p3,n=16): return [(1-u)**3*p0+3*(1-u)**2*u*p1+3*(1-u)*u*u*p2+u**3*p3 for u in np.linspace(0,1,n+1)[1:]]
def spur_uncle(ps):
    TL=LineString(ps); s=TL.project(Point(-12,67)); b=np.array(TL.interpolate(s).coords[0]); t=np.array(TL.interpolate(s+1).coords[0])-np.array(TL.interpolate(s-1).coords[0]); t/=np.linalg.norm(t); t=t if t[0]>0 else -t
    p0=np.array([-17.4,59.4]); return [(-17.4,58.3),tuple(p0)]+[tuple(p) for p in bez(p0,p0+np.array([0,3.5]),b-t*3.4,b)]
fl=lambda x,z,a,b,h:Polygon([(x-a/2,z),(x+a/2,z),(x+b/2,z+h),(x-b/2,z+h)])
CC,CW,ROADS,JN,CP=net.build(lambda x,z:T((x,z)),dict(spurs=dict(UNC=(3.0,'L2',spur_uncle)),open={'NE2','NW1','HAM','WSE','PR','NEX'},extra=[fl(-17.4,58.3,6.0,3.0,2.2)]),MAIN,{r[0]:list(r[5:]) for r in g.R})
DIRT['UNC']=True; ROADM=ROADS.buffer(.5)
# ---------- 房子：和两家院子撞上的往外挪，不压路，彼此不叠 ----------
hs=[]; src=[]
GONE=30                                  # 删掉过一栋，后面的编号照旧（屋顶是按编号挑的）
for i,(x,z,L,W0,a,rf,fl2,*ex_) in enumerate(list(g.H)+g.H25):
    if rf=='x': continue                # 后来核实没有的
    x,z=T((x,z)); u=((i+(i>=GONE))*7919%97)/97
    if rf=='f' and not ex_: rf='f' if u<.45 else 'g'
    # 大伯家院子正压着的那几间不要（那几间本来就是大伯家自己的房子）
    if abs(x-CORE[1][0])<CORE[1][2]/2-3 and abs(z-CORE[1][1])<CORE[1][3]/2-2.5: print('让给大伯家',i,g.H[i]); continue
    hs.append([x,z,L,W0,yaw(a)+(math.pi if len(ex_)>1 else 0),rf,fl2]+([1] if ex_ else [])); src.append((x,z,i))
WAT=unary_union([Polygon([T(p) for p in w[1:]]).buffer(0) for w in g.W]); WB=WAT.buffer(1.6)
PR=prep(ROADM)
for it in range(260):
    mv=0
    for i,a in enumerate(hs):
        A=corners(*a[:5])
        for C in CORE:
            o,v=over(A,corners(*C))
            if o>0: a[0]+=v[0]*(o+.05); a[1]+=v[1]*(o+.05); mv+=o; A=corners(*a[:5])
        for bad,pp in((ROADM,PR),(WB,None)):
            P0=Polygon(A)
            if (pp or bad).intersects(P0):
                X=P0.intersection(bad)
                if X.area>.02:
                    c=X.centroid; d0,d1=a[0]-c.x,a[1]-c.y; l=math.hypot(d0,d1) or 1; st=min(.5,.06+X.area/max(a[2],a[3])*.5); a[0]+=d0/l*st; a[1]+=d1/l*st; mv+=st; A=corners(*a[:5])
        for j,b in enumerate(hs):
            if j==i or abs(a[0]-b[0])+abs(a[1]-b[1])>(a[2]+a[3]+b[2]+b[3])*.75: continue
            o,v=over(A,corners(*b[:5]))
            if o>0.02:
                wa=a[2]*a[3]; wb=b[2]*b[3]; k=wb/(wa+wb); a[0]+=v[0]*o*k; a[1]+=v[1]*o*k; b[0]-=v[0]*o*(1-k); b[1]-=v[1]*o*(1-k); mv+=o; A=corners(*a[:5])
    if mv<.05: break
sh=sorted([(round(math.hypot(a[0]-s[0],a[1]-s[1]),1),s[2]) for a,s in zip(hs,src)],reverse=True)
print('挪动',it,round(mv,2),[s for s in sh if s[0]>2.5])
drop={s[1] for s in sh if s[0]>9}; hs=[a for a,s in zip(hs,src) if s[2] not in drop]; print('挪太远不要的',drop)
src=[s for s in src if s[2] not in drop]
# 小房子（厨房、偏房、猪圈、棚子）：跟着旁边的大房子挪，放不下的不要
HERE=os.path.dirname(os.path.abspath(__file__)); AU=json.load(open(os.path.join(HERE,'auto10.json'))); HX=json.load(open(os.path.join(HERE,'hx10.json')))
# 楼房临着水泥路的那一面：门前到路边是一整片水泥地，不会有小房子
CONC=unary_union([LineString(CC[k]).buffer(CW[k]/2,cap_style=2) for k in CC if not DIRT.get(k,False)])
FRONT=[]
for i,h in enumerate(hs):
    if h[6]<2: continue
    c,s_=math.cos(h[4]),math.sin(h[4]); wp=lambda u,v:(h[0]+c*u+s_*v,h[1]-s_*u+c*v)
    for sg in(1,-1):
        ds=[]
        for u in(-.42,0,.42):
            q=LineString([wp(u*h[2],sg*h[3]/2),wp(u*h[2],sg*(h[3]/2+13))]).intersection(CONC)
            if q.is_empty: break
            ds.append(Point(wp(u*h[2],sg*h[3]/2)).distance(q))
        if len(ds)<3 or max(ds)-min(ds)>3.6 or min(ds)<1.2: continue
        d=max(ds)+.15; ctr=wp(0,sg*(h[3]/2+d/2-.1)); P=Polygon(corners(*ctr,h[2],d+.2,h[4]))
        if any(j!=i and P.intersection(Polygon(corners(*b[:5]))).area>1 for j,b in enumerate(hs) if abs(b[0]-h[0])+abs(b[1]-h[1])<50): continue
        FRONT.append([i,sg,P])
FZ=unary_union([f[2] for f in FRONT]); nf=0
def follow(x,z,rad=20):
    n=min(((math.hypot(s[0]-x,s[1]-z),a[0]-s[0],a[1]-s[1]) for a,s in zip(hs[:NB],src)),default=(99,0,0)); return (x+n[1],z+n[2]) if n[0]<rad else (x,z)
NB=len(hs); CZ0=unary_union([Polygon(corners(*C)) for C in CORE]).buffer(.4); nd=0
for (x,z,L,W0,a,rf,fl2) in HX+g.S25+AU['H']:
    auto=[x,z,L,W0,a,rf,fl2] in AU['H'] or [x,z,L,W0,a,rf,fl2] in HX
    if auto and any(q[0]<x<q[1] and q[2]<z<q[3] for q in g.CLR): nf+=1; continue
    x,z=follow(*T((x,z))); big_=L*W0>45
    if auto and L*W0<34 and Polygon(corners(x,z,L,W0,yaw(a))).intersection(FZ).area>.15*L*W0: nf+=1; continue
    for t in range(60):
        A=corners(x,z,L,W0,yaw(a)); mv=0
        for b in hs:
            if abs(x-b[0])+abs(z-b[1])>(L+W0+b[2]+b[3])*.75: continue
            o,v=over(A,corners(*b[:5]))
            if o>.03: x+=v[0]*(o*.55+.03); z+=v[1]*(o*.55+.03); mv+=o; A=corners(x,z,L,W0,yaw(a))
        P0=Polygon(A)
        for bad in(ROADM,WB,CZ0):
            X=P0.intersection(bad)
            if X.area>.02: k=X.centroid; d0,d1=x-k.x,z-k.y; l=math.hypot(d0,d1) or 1; x+=d0/l*.2; z+=d1/l*.2; mv+=.2
        if mv<.02: break
    P0=Polygon(corners(x,z,L,W0,yaw(a)))
    if auto and L*W0<34 and P0.intersection(FZ).area>.12*L*W0: nf+=1; continue
    if P0.intersection(ROADM).area>.05 or P0.intersection(CZ0).area>.05 or P0.intersection(WB).area>.05 or not PL.buffer(-3).contains(P0) or any(P0.intersection(Polygon(corners(*b[:5]))).area>.12 for b in hs if abs(x-b[0])+abs(z-b[1])<30): nd+=1; continue
    hs.append([x,z,L,W0,yaw(a),rf,fl2])
print('大房子',NB,'小房子',len(hs)-NB,'放不下',nd,'楼房门前去掉',nf)
HP=[Polygon(corners(*h[:5])) for h in hs]; HU=unary_union(HP); HU1=HU.buffer(-.4)
# ---------- 院坝 ----------
CLN={k:LineString(v) for k,v in CC.items() if k!='UNC'}; CZ=unary_union([Polygon(corners(*c)) for c in CORE]).buffer(.4)
yards=[]; drv=[]; NEWJ=[]; log=[0,0,0]
for y in list(g.Y)+AU['Y']:
    wl=y[5] if len(y)>5 else 0; x,z=T(y[:2]); L,W0,th=y[2],y[3],yaw(y[4]); side=0
    P=Polygon(corners(x,z,L,W0,th))
    # 跟着被挪动的房子走
    near=[(math.hypot(s[0]-x,s[1]-z),a[0]-s[0],a[1]-s[1]) for a,s in zip(hs[:NB],src) if math.hypot(s[0]-x,s[1]-z)<16]
    if near: n0=min(near); x+=n0[1]; z+=n0[2]; P=Polygon(corners(x,z,L,W0,th))
    if P.intersection(CZ).area>.15*P.area: continue
    if len(y)>6: yards.append([r1(x),r1(z),r1(L),r1(W0),round(th,3),wl,y[6]]); continue
    d=P.distance(ROADS); c,s_=math.cos(th),math.sin(th)
    loc=lambda q:((q[0]-x)*c-(q[1]-z)*s_, (q[0]-x)*s_+(q[1]-z)*c); wor=lambda a,b:(x+c*a+s_*b, z-s_*a+c*b)
    if .05<d<=12:
        a,b=nearest_points(P,ROADS); dv=(b.x-a.x,b.y-a.y); dl=(dv[0]*c-dv[1]*s_, dv[0]*s_+dv[1]*c)
        ax0=abs(dl[0])>abs(dl[1]); sd=(1 if dl[0]>0 else 3) if ax0 else (0 if dl[1]>0 else 2)
        if d<=4 and not wl:
            e=min(6,d/max(.5,abs(dl[0] if ax0 else dl[1])/math.hypot(*dl))+.5); L2,W2,cx,cz=L,W0,0,0
            if sd==1: L2+=e; cx=e/2
            elif sd==3: L2+=e; cx=-e/2
            elif sd==0: W2+=e; cz=e/2
            else: W2+=e; cz=-e/2
            q=wor(cx,cz); P2=Polygon(corners(*q,L2,W2,th))
            if P2.difference(P).intersection(HU1).area<1.2 and P2.intersection(CZ).area<.1: x,z=q; L,W0=L2,W2; log[0]+=1
        elif sd!=2:
            m={0:(0,W0/2),1:(L/2,0),3:(-L/2,0)}[sd]; al=loc((a.x,a.y))
            if not wl: m=(m[0],max(-W0/2+1.6,min(W0/2-1.6,al[1]))) if sd in(1,3) else (max(-L/2+1.6,min(L/2-1.6,al[0])),m[1])
            st=np.array(wor(*m)); o=np.array(wor(m[0]+{1:2.4,3:-2.4}.get(sd,0),m[1]+{0:2.4}.get(sd,0)))
            nm=min(CLN,key=lambda k:CLN[k].distance(Point(o))); TL=CLN[nm]; e=np.array(TL.interpolate(TL.project(Point(o))).coords[0]); n=(e-o)/max(1e-6,np.linalg.norm(e-o))
            ln=[tuple(st-(o-st)*.1),tuple(st)]+[tuple(p) for p in bez(st,o,e-n*3,e,10)]; cap=net.capsule(ln,lambda d,LL:2.4)
            if cap.intersection(HU).area<.6 and cap.intersection(WAT).area<.3 and cap.intersection(CZ).area<.1 and LineString(ln).length<20:
                drv.append((ln,cap.difference(P.buffer(-.05)))); NEWJ.append((e[0],e[1],nm,'DRV')); side=sd if wl else 0; log[1]+=1
            else: log[2]+=1
    yards.append([r1(x),r1(z),r1(L),r1(W0),round(th,3),wl]+([side] if side else []))
# 楼房门前到路边铺水泥：一排挨着的合成一整片；已经有院坝的不重复铺
def rec(i,sg,P): 
    h=hs[i]; c,s_=math.cos(h[4]),math.sin(h[4]); q=[((x-h[0])*c-(z-h[1])*s_,(x-h[0])*s_+(z-h[1])*c) for x,z in P.exterior.coords[:-1]]; return h[4],min(x+z*0 for x,z in P.exterior.coords),max(x for x,z in P.exterior.coords),min(z for x,z in P.exterior.coords),max(z for x,z in P.exterior.coords)
YP=lambda:unary_union([Polygon(corners(*y[:5])) for y in yards]); flat_=[]; na=0
for i,sg,P in FRONT:
    if P.intersection(YP()).area>.45*P.area: continue
    a,x0,x1,z0,z1=rec(i,sg,P)
    if abs(math.sin(a))<.02: flat_.append([sg if math.cos(a)>0 else -sg,x0,x1,z0,z1]); continue
    q=P.centroid; h=hs[i]; cs=np.array(P.exterior.coords[:4]); L=np.linalg.norm(cs[1]-cs[0]); W0=np.linalg.norm(cs[2]-cs[1]); yards.append([r1(q.x),r1(q.y),r1(L),r1(W0),round(h[4],3),0]); na+=1
flat_.sort(); mg=[]
for f in flat_:
    if mg and mg[-1][0]==f[0] and f[1]-mg[-1][2]<4 and abs((f[3] if f[0]<0 else f[4])-(mg[-1][3] if f[0]<0 else mg[-1][4]))<2: m=mg[-1]; m[2]=max(m[2],f[2]); m[3]=min(m[3],f[3]); m[4]=max(m[4],f[4])
    else: mg.append(list(f))
for sg,x0,x1,z0,z1 in mg: yards.append([r1((x0+x1)/2),r1((z0+z1)/2),r1(x1-x0),r1(z1-z0),0,0]); na+=1; print('  门前水泥地',[round(v,1) for v in(x0,x1,z0,z1)])
print('门前铺水泥',na,'处，临水泥路的楼房面',len(FRONT))
ROADS=net.fuse(CP+[d[1] for d in drv],JN+NEWJ,CC)
BRICK=Polygon([(-27.3,40),(-6.4,40),(-6.4,58.6),(-27.3,58.6)])
ROADS=ROADS.difference(BRICK).difference(HU.buffer(.05)); print('院坝到路边',log[0],'引道',log[1],'够不着',log[2],'路压房子',round(ROADS.intersection(HU).area,2),'压水塘',round(ROADS.intersection(WAT).area,2),'压院子',round(ROADS.intersection(unary_union([Polygon(corners(*c)) for c in CORE])).area,2))
# ---------- 汇总 ----------
thin=lambda ps,s:[ps[0]]+[p for k,p in enumerate(ps[1:-1]) if k%s==s-1]+[ps[-1]]
def dens(ps,st=16):
    out=[]
    for a,b in zip(ps,ps[1:]): k=max(1,int(math.dist(a,b)/st)); out+=[(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k) for i in range(k)]
    return out+[ps[-1]]
D['H']=[[r1(a[0]),r1(a[1]),r1(a[2]),r1(a[3]),round(a[4],3),*a[5:]] for a in hs]
allr=[(n,CC[n],CW[n]) for n in NAMES+['UNC']]
D['R']=[[r1(w)]+R3(thin(l,3)) for n,l,w in allr]+[[2.4]+R3(thin(d[0],3)) for d in drv]
D['CR']=[i for i,(n,l,w) in enumerate(allr) if not DIRT[n]]                  # 哪几条是水泥路，剩下的是土路
D['Y']=yards
D['X']=[[f[0],round(math.radians(f[1]),3)]+R3([T(p) for p in f[2:]]) for f in g.X]
D['F']=[[f[0]]+R3([T(p) for p in f[1:]]) for f in g.F]
D['W']=[[w[0]]+R3([tuple(q) for q in Polygon(net.smooth([T(p) for p in w[1:]]+[T(w[1])],1.6)).simplify(.12).exterior.coords[:-1]]) for w in g.W]
D['G']=[q for q in (R3([T(p) for p in q]) for q in g.G) if PL.contains(Polygon(q).centroid)]
D['K']=[[k[0]]+R3(thin(net.smooth([T(p) for p in k[1:]],2.6),4)) for k in g.K]
D['BK']=R3([T(p) for p in g.BRK]); D['B']=[R3([T(p) for p in b]) for b in g.B]
incore=lambda x,z,m:any(abs(x-c[0])<c[2]/2+m and abs(z-c[1])<c[3]/2+m for c in CORE)
RB=prep(ROADS.buffer(.7)); HB=prep(HU.buffer(.5)); YB=prep(unary_union([Polygon(corners(*y[:5])) for y in yards]).buffer(-.6)); KB=prep(unary_union([LineString([p for p in k[1:]]).buffer(k[0]/2+.3) for k in D['K']]))
tr=[[*T(t[:2]),t[2]] for t in g.T25+json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'trees10.json')))]
bad=lambda t:incore(t[0],t[1],2.5) or any(q.contains(Point(t[0],t[1])) for q in(RB,HB,YB,KB)) or WB.contains(Point(t[0],t[1]))
# 南边那块苗圃里一行一行的小树
nur=Polygon([T(p) for p in g.F[[i for i,f in enumerate(g.F) if f[1]==(-196,268)][0]][1:]]).buffer(-3); mx=nur.bounds; rg=np.random.default_rng(3)
for u in np.arange(-90,90,8):
    for v in np.arange(-90,90,7):
        c,s=math.cos(-.85),math.sin(-.85); p=(nur.centroid.x+u*c-v*s+rg.normal(0,.5),nur.centroid.y+u*s+v*c+rg.normal(0,.5))
        if nur.contains(Point(p)): tr.append([*p,1.5])
D['T']=[[r1(t[0]),r1(t[1]),r1(t[2])] for t in tr if not bad(t)]
# 成片的高大树（杨树 p、尖顶的水杉 m）：塘边、田头、村里空地。[x,z,高,种类]
rg=np.random.default_rng(77); TB=PL.buffer(-3).difference(unary_union([ROADS.buffer(.8),WAT.buffer(.4),unary_union([Polygon(corners(*y[:5])) for y in yards]).buffer(.35),unary_union([Polygon(f[1:]).buffer(-1.2) for f in D['F']]+[Polygon(f[2:]).buffer(-1.2) for f in D['X']]),
    unary_union([LineString(k[1:]).buffer(k[0]/2+.5) for k in D['K']]),unary_union([Polygon(corners(*h[:5])).buffer(2.75 if h[6]>1 else 1.5 if h[2]*h[3]<34 else 2.2) for h in hs])]))
D['TT']=[]; tg=[]
# 杨树和水杉一片一片地分开长：约莫四十米一块，靠水的水杉多些（P = 指定杨树，m = 指定水杉）
r5=np.random.default_rng(23); SP=[]
for a in np.arange(-620,640,40):
    for b in np.arange(-460,800,40): q=(a+r5.uniform(-15,15),b+r5.uniform(-15,15)); SP.append((*q,int(r5.random()<(.62 if WAT.distance(Point(q))<22 else .36))))
SPA=np.array(SP); kind9=lambda x,z:int(SPA[np.argmin((SPA[:,0]-x)**2+(SPA[:,1]-z)**2),2])
for kd,h0,h1,gap,ps in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'tall10.json'))):
    q=Polygon([T(p) for p in ps]).buffer(0).buffer(1).intersection(TB)
    if q.is_empty: continue
    x0,z0,x1,z1=q.bounds; qp=prep(q)
    for _ in range(int(q.area*2.2)+30):
        x,z=rg.uniform(x0,x1),rg.uniform(z0,z1)
        if not qp.contains(Point(x,z)) or incore(x,z,.9) or any((x-a)**2+(z-b)**2<gap*gap for a,b in tg): continue
        tg.append((x,z)); D['TT'].append([r1(x),r1(z),r1(rg.uniform(h0,h1)),1 if kd=='m' else 0 if kd=='P' or h1<11 else kind9(x,z)])
D['TT']+=[list(t) for t in g.TX]
print('高树',len(D['TT']),'水杉',sum(t[3] for t in D['TT'])); D['T']=[t for t in D['T'] if not any(abs(t[0]-a)<3.4 and abs(t[1]-b)<3.4 for a,b in tg)]
# 房前屋后的菜园子：见缝插针，不压房子、院坝、路、塘、田
rg=np.random.default_rng(11); busy=unary_union([unary_union([Point(p).buffer(1.6) for p in tg]),HU.buffer(.9),ROADS.buffer(.9),unary_union([Polygon(corners(*y[:5])) for y in yards]).buffer(.4),WAT.buffer(3),CZ.buffer(1.5),unary_union([Polygon(f[1:]).buffer(0) for f in D['F']]+[Polygon(f[2:]).buffer(0) for f in D['X']]+[Polygon(D['BK'])]+[LineString(k[1:]).buffer(k[0]/2+.4) for k in D['K']])]); gd=0
for h in hs:
    for tr_ in range(9):
        L=rg.uniform(4.5,11); W0=rg.uniform(4,7.5); sd=rg.integers(4); c,s_=math.cos(h[4]),math.sin(h[4]); off=rg.uniform(-.3,.3)
        a,b=(off*h[2],(h[3]/2+W0/2+1.1+rg.uniform(0,2.5))*(1 if sd==0 else -1)) if sd<2 else ((h[2]/2+L/2+1.1+rg.uniform(0,2.5))*(1 if sd==2 else -1),off*h[3])
        P=Polygon(corners(h[0]+c*a+s_*b,h[1]-s_*a+c*b,L,W0,h[4]))
        if P.intersects(busy) or not PL.contains(P): continue
        busy=busy.union(P.buffer(1)); D['F'].append(['g' if rg.random()<.62 else 'b']+R3(P.exterior.coords[:-1])); gd+=1
        if rg.random()<.55: break
print('菜园子',gd)
YU=prep(unary_union([Polygon(corners(*y[:5])) for y in yards]).buffer(.2)); FF=prep(unary_union([Polygon(f[1:]).buffer(0) for f in D['F']]).buffer(-.3)); HS=prep(HU.buffer(.25)); RS_=prep(ROADS.buffer(.8))
D['S']=[]
for (x,z,r) in AU['S']:
    x,z=T((x,z)); q=Point(x,z).buffer(r*.72)
    if incore(x,z,1.6+r) or RS_.intersects(q) or HS.intersects(q) or YU.intersects(q) or FF.intersects(q) or KB.intersects(q) or WB.intersects(q): continue
    if any(abs(x-t[0])<r and abs(z-t[1])<r for t in D['T']) or any(abs(x-a)<r and abs(z-b)<r for a,b in tg): continue
    D['S'].append([r1(x),r1(z),r1(r)])
print('灌木',len(D['S']))
def clip(f): # 田只留底板里面的部分，不然庄稼会长到底板外面去
    q=Polygon(f[1:]).buffer(0)
    if PL.buffer(-1.5).contains(q): return f
    q=q.intersection(PL.buffer(-1.5)); q=max(q.geoms,key=lambda e:e.area) if hasattr(q,'geoms') and len(q.geoms) else q
    return [f[0]]+R3(q.exterior.coords[:-1]) if q.geom_type=='Polygon' and q.area>60 else None
D['F']=[f for f in map(clip,D['F']) if f]
D['T']=[t for t in D['T'] if not any(len(f)==5 and Polygon(f[1:]).buffer(-.8).contains(Point(t[0],t[1])) for f in D['F'])]
rings=lambda G:[[[[r2(c) for c in p] for p in r.coords[:-1]] for r in [q.exterior,*q.interiors]] for q in (G.geoms if hasattr(G,'geoms') else [G]) if q.geom_type=='Polygon' and q.area>.5]
RS=ROADS.simplify(.035); D['RP']=rings(RS.intersection(PL.buffer(-.05))); D['RO']=rings(RS.difference(PL.buffer(-.05)))
D['MC']=R3([MAIN[0],MAIN[-1]] if False else thin(MAIN,8))
GD=unary_union([net.capsule([(2.75,1.2),(2.8,0.2),(3.4,-1.6),(4.1,-3.4),(4.2,-5),(4.2,-7.2)],lambda d,L:3.7+1.1*max(0,1-d/2.4)),Polygon([(-6,-5.2),(16,-5.2),(16,-9),(-6,-9)])])
GD=GD.buffer(2.1,quad_segs=12).buffer(-2.1,quad_segs=12).intersection(Polygon([(-3,-5.25),(12,-5.25),(12,.9),(-3,.9)])); GD=max(getattr(GD,'geoms',[GD]),key=lambda q:q.area)
D['GD']=[[r2(c) for c in p] for p in GD.simplify(.02).exterior.coords[:-1]]
# 图外面接着走的路
RE=[]; pc=np.array(PL.centroid.coords[0])
for k,(nm,e) in enumerate([('MAIN',0),('MAIN',-1),('NE2',-1),('NW1',-1),('HAM',-1),('WSE',-1),('PR',-1),('NEX',-1)]):
    l=CC[nm] if e else CC[nm][::-1]; L=LineString(l); a=np.array(L.interpolate(max(0,L.length-16)).coords[0]); b=np.array(l[-1]); h=math.atan2(b[1]-a[1],b[0]-a[0]); p=np.array(L.interpolate(L.length-4).coords[0]); pts=[p.copy(),b.copy()]; q=b.copy(); s=0
    amp=0 if nm=='MAIN' else .16*(1 if k%2 else -1)
    while math.hypot(q[0]-3,q[1]-260)<1095 and s<1400: s+=22; t=h+amp*math.sin(s/150); q=q+22*np.array([math.cos(t),math.sin(t)]); pts.append(q.copy())
    RE.append([CW[nm]]+R3(pts))
D['RE']=RE; D['RC']=[i for i,(nm,_) in enumerate([('MAIN',0),('MAIN',0),('NE2',0),('NW1',0),('HAM',0),('WSE',0),('PR',0),('NEX',0)]) if nm in('MAIN','NE2','NW1','PR')]
D['H2']=0; del D['H2']
print('底板',D['P'],'房子',len(D['H']),'树',len(D['T']),'路面点',sum(len(r) for q in D['RP'] for r in q),'块',len(D['RP']),'院坝',len(yards))
for x,z,sd in g.YW:                       # 种完东西再补墙，菜地、灌木、树的位置就都不变
    y=min(D['Y'],key=lambda y:abs(y[0]-x)+abs(y[1]-z)); assert abs(y[0]-x)+abs(y[1]-z)<1,(x,z); y[5]=1; y[6:]=[sd] if sd else []
for k,p0,new in g.MV:                      # 院里的菜地、灌木让出进门的路
    i=[i for i,v in enumerate(D[k]) if (v[1] if k=='F' else v[:2])==list(p0)]; assert len(i)==1,(k,p0); D[k][i[0]]=[list(q) if isinstance(q,tuple) else q for q in new]
D['Y']+=[list(y) for y in g.YX]; D['K']+=[[k[0]]+[list(q) for q in k[1:]] for k in g.KX]
js='''  /* 村子的平面数据：照 2010 年 11 月的卫星图描的（src/tools/conv10.py 生成），已经换算成模型坐标（米，真实比例）
   * H 房子 [x,z,长,宽,转角,屋顶,层数(,1=水泥灰外墙)]  屋顶 g灰瓦 f平顶 b蓝铁皮 w白铁皮 r暗红 o橙瓦 e红瓦 s小棚 t褐瓦
   * R 路的中线 [宽,点…]  CR 哪几条是水泥路  RP 接好路口的整张路面 [[外圈,洞…]…]  RO 伸出底板的  MC 马路中线  GD 咱家大门口的土路  RE 图外面接出去的路 [宽,点…]
   *  F 近处的田 [类型,点…]  X 大田 [类型,垄向,点…]  Y 院坝 [x,z,长,宽,转角,有没有围墙(2=有墙、里面是泥地),门开哪边(9=不留门)]
   * K 田埂上的土路 [宽,点…]  T 树 [x,z,半径]  G 成片的树林  W 水塘 [w水 d深水 a长满浮萍,点…]  P 底板四角  P0 村子中心那块
   * S 灌木、竹丛 [x,z,半径]
   * BK 砖厂的红土场子  B 一块块码起来晾的砖坯 */
  var VIL = '''+json.dumps(D,separators=(',',':'))+''';
  VIL.inQuad = (p, x, z, m = 0) => { for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1]; if ((dx * (z - a[1]) - dz * (x - a[0])) / Math.hypot(dx, dz) < m) return false; } return true; };
  VIL.inside = (x, z, m = 0) => VIL.inQuad(VIL.P, x, z, m);
'''
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','vdata.js')
open(OUT,'w').write(js); print(OUT,len(js))
