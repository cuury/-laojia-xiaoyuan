# 姥爷家村子的平面数据 → vdata2.js（格式跟 vdata.js 一样，village.js / life.js / weeds.js 直接能用）
import math, json, sys, os, numpy as np
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union, nearest_points
from shapely.prepared import prep
import geo3 as g, geo27, net; geo27.apply(g)
AL=math.radians(32.1); ex=(math.sin(AL),math.cos(AL)); ez=(math.cos(AL),-math.sin(AL)); O=(15.0,-60.0)      # 跟咱村一个朝向，日头、影子才对得上
T=lambda p:((p[0]-O[0])*ex[0]+(p[1]-O[1])*ex[1],(p[0]-O[0])*ez[0]+(p[1]-O[1])*ez[1]+30.0)
r1=lambda v:round(float(v),1); r2=lambda v:round(float(v),2); R3=lambda ps:[[r1(c) for c in p] for p in ps]
SOUTH=(-math.cos(AL),math.sin(AL))
def yaw(a):
    dx,dz=(lambda v:(v[0]*ex[0]+v[1]*ex[1],v[0]*ez[0]+v[1]*ez[1]))((math.cos(math.radians(a)),math.sin(math.radians(a)))); return math.atan2(-dz,dx)
def corners(x,z,L,W,y,m=0):
    c,s=math.cos(y),math.sin(y); L=L/2+m; W=W/2+m
    return [(x+c*i*L+s*j*W, z-s*i*L+c*j*W) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
def over(A,B):
    best=1e9; bv=None
    for P in(A,B):
        for i in range(4):
            ax,az=P[(i+1)%4][0]-P[i][0],P[(i+1)%4][1]-P[i][1]; n=math.hypot(ax,az); nx,nz=-az/n,ax/n
            a=[p[0]*nx+p[1]*nz for p in A]; b=[p[0]*nx+p[1]*nz for p in B]; o=min(max(a),max(b))-max(min(a),min(b))
            if o<=0: return 0,None
            if o<best: best=o; sg=1 if sum(a)>sum(b) else -1; bv=(nx*sg,nz*sg)
    return best,bv
D={}; PE=(-298,212,298,-328)
q4=lambda e0,n1,e1,n0:[[r1(c) for c in T(q)] for q in((e0,n1),(e1,n1),(e1,n0),(e0,n0))]
D['P']=q4(*PE); D['P0']=q4(-216,132,226,-256); PL=Polygon(D['P'])
# ---------- 路 ----------
net.MAIN_W=4.0; net.THRU=[]; net.RD.NET=[[r[0],'x',r[1],r[2],r[3]]+list(r[5:]) for r in g.R]
bnd={'CAN','SW','FW','NB','NF','BR1','BR2'}; MAIN=net.smooth([T(p) for p in g.MAIN],3.4)
CC,CW,ROADS,JN,CP=net.build(lambda x,z:T((x,z)),dict(spurs={},open=bnd,extra=[]),MAIN,{r[0]:list(r[5:]) for r in g.R})
cap=net.capsule(CC['MAIN'],lambda d,L:4.0); ROADM=ROADS.buffer(.5); PR=prep(ROADM)
CAN=Polygon([T(p) for p in g.CANAL]); PONDS=[Polygon([T(p) for p in w[1:]]).buffer(0) for w in g.W]; WAT=unary_union([CAN]+PONDS); WB=WAT.buffer(2.0)
# ---------- 房子 ----------
rg=np.random.default_rng(1988); hs=[]; src=[]; FIX=set(); SPC=set(); SK={}
for i,(e,n,L,W0,a,rf,fl) in enumerate(g.H):
    x,z=T((e,n)); u=rg.random(); v=rg.random(); new=i>=g.N14; ly=rf if rf in('LY','DJ','KT','XP') else ''
    if ly: rf='g'; FIX.add(i); SPC.add(i); SK[i]=ly      # 姥爷家两栋、大舅家两栋：位置不许动，样子另外做（lyj.js）
    # 小时候的样子：铁皮顶、平顶多半是后来的，换成瓦顶；楼房只留几栋
    if rf in 'rbw' and not new: rf='t' if u<.5 else 'g'
    if rf=='f' and not new: rf='f' if u<.16 and fl<2 else 'g'
    if fl>1 and not new: fl=2 if v<.4 else 1
    side=W0>L*1.15 and L<9
    if side and not ly or ly in('LY','DJ'): L,W0,a=W0,L,a+90
    y=yaw(a); f=(math.sin(y),math.cos(y))
    if ly in('KT','XP'): y=yaw(a); y=y if math.sin(y)*SOUTH[0]+math.cos(y)*SOUTH[1]>0 else y+math.pi
    elif ly: y=yaw(a); y=y if (math.sin(y)*ex[0]+math.cos(y)*ez[0]>0)==(e<113) else y+math.pi      # 砖瓦房门朝东、土坯房门朝西，当中是院子
    elif side:      # 厢房朝院子开门：看哪边离大房子近
        big=[T(h[:2]) for h in g.H if h[2]*h[3]>60 and h[2]>=h[3]*.95]; b=min(big,key=lambda b:math.hypot(b[0]-x,b[1]-z)); s=f[0]*(b[0]-x)+f[1]*(b[1]-z)
        if s<0: y+=math.pi
    elif f[0]*SOUTH[0]+f[1]*SOUTH[1]<0: y+=math.pi
    hs.append([x,z,L,W0,math.atan2(math.sin(y),math.cos(y)),rf,fl]); src.append((x,z,i))
for it in range(260):
    mv=0
    for i,a in enumerate(hs):
        A=corners(*a[:5])
        for bad in() if i in FIX else(ROADM,WB):
            P0=Polygon(A)
            if bad.intersects(P0):
                X=P0.intersection(bad)
                if X.area>.02: c=X.centroid; d0,d1=a[0]-c.x,a[1]-c.y; l=math.hypot(d0,d1) or 1; st=min(.5,.06+X.area/max(a[2],a[3])*.5); a[0]+=d0/l*st; a[1]+=d1/l*st; mv+=st; A=corners(*a[:5])
        for j,b in enumerate(hs):
            if j==i or abs(a[0]-b[0])+abs(a[1]-b[1])>(a[2]+a[3]+b[2]+b[3])*.75: continue
            o,v=over(A,corners(*b[:5],.12))
            if o>.02:
                wa,wb=a[2]*a[3],b[2]*b[3]; k=0 if i in FIX else 1 if j in FIX else wb/(wa+wb); a[0]+=v[0]*o*k; a[1]+=v[1]*o*k; b[0]-=v[0]*o*(1-k); b[1]-=v[1]*o*(1-k); mv+=o; A=corners(*a[:5])
    if mv<.05: break
sh=sorted([(round(math.hypot(a[0]-s[0],a[1]-s[1]),1),s[2]) for a,s in zip(hs,src)],reverse=True); print('挪动',it,round(mv,2),sh[:8])
drop={s[1] for s in sh if s[0]>7}-SPC; idx=[s[2] for s in src if s[2] not in drop]; hs=[a for a,s in zip(hs,src) if s[2] not in drop]; print('不要',drop,'房子',len(hs),'楼',sum(h[6]>1 for h in hs))
HP=[Polygon(corners(*h[:5])) for h in hs]; HU=unary_union(HP); print('路压房',round(ROADS.intersection(HU).area,2),'水压房',round(WAT.intersection(HU).area,2),'房压房',round(sum(p.area for p in HP)-HU.area,2))
# ---------- 院子：大房子门前一块，一半是土坯、砖墙围着的泥地院子，两成打了水泥 ----------
yards=[]; YP=[]
for ps,wl,sd in g.YX:      # 照新图描的院子：碰到房子、马路就往回缩
    c0=[T(p) for p in ps]; y=yaw(0); y=y if math.sin(y)*SOUTH[0]+math.cos(y)*SOUTH[1]>0 else y+math.pi; c,s_=math.cos(y),math.sin(y); O0=np.mean(c0,0); loc=[((p[0]-O0[0])*c-(p[1]-O0[1])*s_,(p[0]-O0[0])*s_+(p[1]-O0[1])*c) for p in c0]; b=[min(p[0] for p in loc),max(p[0] for p in loc),min(p[1] for p in loc),max(p[1] for p in loc)]
    def rect(b,m=0): u,v=(b[0]+b[1])/2,(b[2]+b[3])/2; q=(O0[0]+c*u+s_*v,O0[1]-s_*u+c*v); return q,b[1]-b[0],b[3]-b[2],Polygon(corners(*q,b[1]-b[0],b[3]-b[2],y))
    BAD=unary_union([HU.buffer(.06),ROADS.buffer(.35),WB]+YP)
    for _ in range(400):
        q,L,d,P=rect(b); a0=P.intersection(BAD).area
        if a0<.15 or min(L,d)<2.5: break
        t=[]
        for k,dv in((0,.12),(1,-.12),(2,.12),(3,-.12)): n=b[:]; n[k]+=dv; P2=rect(n)[3]; t.append(((a0-P2.intersection(BAD).area)/(P.area-P2.area+1e-6)+1e-4*(k==2),k,dv))
        t.sort(reverse=True); b[t[0][1]]+=t[0][2]
    q,L,d,P=rect(b)
    if min(L,d)<2.5 or P.area<14: print('院子放不下',[round(v) for v in ps[0]]); continue
    YP.append(P); yards.append([r1(q[0]),r1(q[1]),r1(L),r1(d),round(math.atan2(math.sin(y),math.cos(y)),3),wl,({1:1,3:3}.get(sd,sd)) if sd!=9 else 9])
for i,h in enumerate(hs):
    x,z,L,W0,y=h[:5]
    if L*W0<62 or L<W0*.95 or idx[i]>=g.N14: continue
    f=(math.sin(y),math.cos(y)); dep=rg.uniform(6.2,8.6); k=rg.random(); best=None
    for d in np.arange(dep,3.4,-.4):
        q=(x+f[0]*(W0/2+d/2+.05),z+f[1]*(W0/2+d/2+.05)); P=Polygon(corners(*q,L,d,y)); c=P.intersection(HU).area
        if c<.09*P.area and P.intersection(ROADS.buffer(.35)).area<.05 and P.intersection(WB).area<.05 and all(P.intersection(o).area<.05 for o in YP) and PL.buffer(-3).contains(P): best=(q,d,P); break
    if not best: continue
    q,d,P=best; wl=2 if k<.58 else 0 if k<.8 else None
    if wl is None: continue
    if wl==0 and d<4.4: wl=2
    YP.append(P); yards.append([r1(q[0]),r1(q[1]),r1(L if wl==0 else L+.1),r1(d),round(y,3),wl]+([0] if wl==2 else []))
print('院子',len(yards),'泥地围墙',sum(y[5]==2 for y in yards)); YU=unary_union(YP+[Polygon([T(p) for p in g.CY]).buffer(.35),Point(T(g.HAY)).buffer(2.1)]+[Polygon([T(p) for p in q]) for q in g.KEEP])
# ---------- 汇总 ----------
thin=lambda ps,s:[ps[0]]+[p for k,p in enumerate(ps[1:-1]) if k%s==s-1]+[ps[-1]]
D['H']=[[r1(a[0]),r1(a[1]),r1(a[2]),r1(a[3]),round(a[4],3),*a[5:]]+([0,1] if i in SPC else []) for a,i in zip(hs,idx)]; D['LJ'],D['DH'],D['KT']=[[[round(c,3) for c in hs[k][:5]] for k,i in enumerate(idx) if SK.get(i)==t] for t in('LY','DJ','KT')]; D['DH']=D['DH'][0]; D['XP']=[[round(c,3) for c in hs[k][:5]] for k,i in enumerate(idx) if SK.get(i)=='XP'][0]; D['KT']=D['KT'][0]; D['DJ']=D['H'][[SK.get(i) for i in idx].index('DJ')][:2]; D['NW']=[R3([T(p) for p in q]) for q in g.NW]
NAMES=[r[0] for r in g.R]; inn=lambda l:[p for p in l]
def clipl(l,m=-.5):
    q=LineString(l).intersection(PL.buffer(m)); q=max(getattr(q,'geoms',[q]),key=lambda e:e.length); return list(q.coords)
D['R']=[[r1(CW[n])]+R3(thin(clipl(CC[n]),3)) for n in NAMES]; D['CR']=[]; D['MC']=R3(thin(clipl(CC['MAIN']),3)); D['MW']=4.0; D['Y']=yards
D['X']=[[f[0],round(-yaw(f[1]),3)]+R3([T(p) for p in f[2:]]) for f in g.X]; D['F']=[[f[0]]+R3([T(p) for p in f[1:]]) for f in g.F]
ch=lambda ps:Polygon(net.smooth(ps+[ps[0]],1.6)).simplify(.12).exterior.coords[:-1]
cc=CAN.intersection(PL.buffer(-.02)); D['W']=[['c']+R3(cc.exterior.coords[:-1])]+[[w[0]]+R3([tuple(q) for q in ch([T(p) for p in w[1:]])]) for w in g.W]
D['GP']=[[[r2(c) for c in p] for p in q.exterior.coords[:-1]] for q in PL.difference(CAN).geoms if q.area>50]; print('地面几块',[len(q) for q in D['GP']])
CN=[LineString([T(p) for p in q]).intersection(PL) for q in(g.CANAL[:8],g.CANAL[8:][::-1])]; D['CE']=[R3(q.coords) for q in CN]          # 水渠两边的坎：北、南，都从西往东
D['BR']=R3([T(p) for p in g.BR]); D['CL']=R3([T(p) for p in((-306,156.2),(-200,153),(-39,146.8),(0,145.2),(100,141.2),(200,136.5),(306,132))])
D['G']=[]; D['B']=[]; D['BK']=[]; D['K']=[[k[0]]+R3(thin(net.smooth(clipl([T(p) for p in k[1:]]),2.6),4)) for k in g.K]
KU=unary_union([LineString(k[1:]).buffer(k[0]/2+.3) for k in D['K']]); XU=unary_union([Polygon(f[2:]).buffer(0) for f in D['X']]); FU=unary_union([Polygon(f[1:]).buffer(0) for f in D['F']])
BRG=LineString([T(p) for p in g.BR]).buffer(4)
hb=lambda h:2.75 if h[6]>1 else 1.5 if h[2]*h[3]<34 else 2.2
TB=PL.buffer(-3).difference(unary_union([ROADS.buffer(.8),WAT.buffer(.5),YU.buffer(.35),KU,XU.buffer(-1.0),FU.buffer(-.5),BRG]+[Polygon(corners(*h[:5])).buffer(hb(h)) for h in hs]))
TT=[]; tg=[T(p[:2]) for p in g.HS]; D['HS']=[[*(r1(c) for c in T(p[:2])),p[2]] for p in g.HS]; D['CY']=[[r2(c) for c in T(p)] for p in g.CY]; D['HAY']=[r1(c) for c in T(g.HAY)]; D['F'].append(['v']+R3([T(p) for p in g.CY])); r5=np.random.default_rng(23); SP=np.array([(a+r5.uniform(-15,15),b+r5.uniform(-15,15),int(r5.random()<.3)) for a in np.arange(-460,500,40) for b in np.arange(-460,500,40)]); kd9=lambda x,z:int(SP[np.argmin((SP[:,0]-x)**2+(SP[:,1]-z)**2),2])
def plant(x,z,h,k): tg.append((x,z)); TT.append([r1(x),r1(z),r1(h),k])
if g.ROWS:
    ps,du,dv=g.ROWS; q=Polygon([T(p) for p in ps]).buffer(0).intersection(TB); qp=prep(q)
    for e in np.arange(-14,48,dv):
        for n in np.arange(-208,-150,du):
            x,z=T((e+rg.normal(0,.18),n+rg.normal(0,.25)))
            if qp.contains(Point(x,z)): plant(x,z,rg.uniform(11,14.5),0)
for kd,gap,h0,h1,*ps in g.TT:
    q=Polygon([T(p) for p in ps]).buffer(0).buffer(1).intersection(TB)
    if q.is_empty: continue
    x0,z0,x1,z1=q.bounds; qp=prep(q); gp=gap*1.12
    for _ in range(int(q.area*2.2)+30):
        x,z=rg.uniform(x0,x1),rg.uniform(z0,z1)
        if not qp.contains(Point(x,z)) or any((x-a)**2+(z-b)**2<gp*gp for a,b in tg): continue
        plant(x,z,rg.uniform(h0,h1),1 if kd=='m' else 0 if kd=='P' else kd9(x,z))
D['TT']=TT; print('高树',len(TT),'水杉',sum(t[3] for t in TT))
# 房前屋后的矮树（枣树、椿树、柿子树那样的）
D['T']=[]; tp=[]; TH=PL.buffer(-3).difference(unary_union([ROADS.buffer(1),WAT.buffer(1),KU,XU,FU,YU.buffer(.5),BRG]+[Polygon(corners(*h[:5])).buffer(1.6) for h in hs])); thp=prep(TH)
for h in hs:
    for _ in range(14):
        a=rg.uniform(0,6.283); d=rg.uniform(4,15); x,z=h[0]+math.cos(a)*d,h[1]+math.sin(a)*d
        if thp.contains(Point(x,z)) and all((x-t[0])**2+(z-t[1])**2>19 for t in tp) and all((x-t[0])**2+(z-t[1])**2>12 for t in tg): tp.append((x,z)); D['T'].append([r1(x),r1(z),r1(rg.uniform(1.6,3.1))]); break
print('矮树',len(D['T']))
# 菜园子
busy=unary_union([unary_union([Point(p).buffer(1.6) for p in tg+tp]),HU.buffer(.9),ROADS.buffer(.9),YU.buffer(.4),WAT.buffer(3),XU,FU,KU,BRG]); gd=0
for h in hs:
    for _ in range(9):
        L=rg.uniform(4.5,10); W0=rg.uniform(4,7); sd=rg.integers(4); c,s_=math.cos(h[4]),math.sin(h[4]); off=rg.uniform(-.3,.3)
        a,b=(off*h[2],(h[3]/2+W0/2+1.1+rg.uniform(0,2.5))*(1 if sd==0 else -1)) if sd<2 else ((h[2]/2+L/2+1.1+rg.uniform(0,2.5))*(1 if sd==2 else -1),off*h[3])
        P=Polygon(corners(h[0]+c*a+s_*b,h[1]-s_*a+c*b,L,W0,h[4]))
        if P.intersects(busy) or not PL.contains(P): continue
        busy=busy.union(P.buffer(1)); D['F'].append(['g' if rg.random()<.62 else 'b']+R3(P.exterior.coords[:-1])); gd+=1; break
print('菜园子',gd)
# 灌木、竹丛
D['S']=[]; FU=unary_union([Polygon(f[1:]).buffer(0) for f in D['F']]); SB=prep(PL.buffer(-3).difference(unary_union([ROADS.buffer(.9),HU.buffer(.4),YU.buffer(.3),FU,XU,KU,WAT.buffer(1.4),BRG])))
def bush(x,z,r):
    if SB.contains(Point(x,z).buffer(r*.72)) and all((x-t[0])**2+(z-t[1])**2>r*r for t in tp+tg) and all((x-t[0])**2+(z-t[1])**2>(r+t[2])**2*.7 for t in D['S']): D['S'].append([r1(x),r1(z),r1(r)])
for h in hs:
    for _ in range(4): a=rg.uniform(0,6.283); d=rg.uniform(4,17); bush(h[0]+math.cos(a)*d,h[1]+math.sin(a)*d,rg.uniform(.6,1.7))
for P in PONDS:
    B=P.buffer(3).exterior
    for s in np.arange(0,B.length,5): p=B.interpolate(s+rg.uniform(0,4)); bush(p.x,p.y,rg.uniform(.7,1.6))
print('灌木',len(D['S']))
clip=lambda f,k:(lambda q:f if PL.buffer(-1.5).contains(q) else f[:k]+R3(max(getattr(q.intersection(PL.buffer(-1.5)),'geoms',[q.intersection(PL.buffer(-1.5))]),key=lambda e:e.area).exterior.coords[:-1]))(Polygon(f[k:]).buffer(0))
D['F']=[clip(f,1) for f in D['F']]
rings=lambda G:[[[[r2(c) for c in p] for p in r.coords[:-1]] for r in [q.exterior,*q.interiors]] for q in (G.geoms if hasattr(G,'geoms') else [G]) if q.geom_type=='Polygon' and q.area>.5]
RS=ROADS.difference(HU.buffer(.05)).difference(WAT.buffer(.3)).simplify(.035); D['RP']=rings(RS.intersection(PL.buffer(-.05))); D['RO']=[]; D['RC']=[]; D['RE']=[]
# 底板外面接着走的路（实景里才看得见）
for k,(nm,e) in enumerate([('MAIN',0),('CAN',0),('CAN',1),('FW',1),('SW',1),('NB',0),('NB',1)]):
    l=clipl(CC[nm],-.2); l=l if e else l[::-1]; L=LineString(l); a=np.array(L.interpolate(L.length-16).coords[0]); b=np.array(l[-1]); h=math.atan2(b[1]-a[1],b[0]-a[0]); q=b.copy(); pts=[np.array(L.interpolate(L.length-.3).coords[0])]; s=0; amp=.1*(1 if k%2 else -1) if nm in('MAIN','FW','SW') else 0
    while s<620: s+=20; t=h+amp*math.sin(s/150); q=q+20*np.array([math.cos(t),math.sin(t)]); pts.append(q.copy())
    D['RE'].append([CW[nm]]+R3(pts))
print('底板',D['P'],'路面点',sum(len(r) for q in D['RP'] for r in q),'块',len(D['RP']))
# 小水渠：别处的树和灌木一棵不动，只把压在埂面上的高树挪到坡上、矮的去掉
sm=lambda ps,e,k:(lambda l:[[r2(c) for c in l.interpolate(i*l.length/round(l.length/k)).coords[0]] for i in range(round(l.length/k)+1)])(LineString(net.smooth(ps,e)))
old=[i for i,k in enumerate(D['K']) if k[0]==1.8][0]; old2=next(i for i,k in enumerate(g.K) if k[0]==1.4 and k[1:]==[(298,-203),(214,-193)]); D['XQ']=sm([T(p) for p in g.XQ],2,2); xs=[p[0] for p in D['XQ']]; zs=[p[1] for p in D['XQ']]; D['XQB']=[r1(min(xs)),r1(min(zs)),r1(max(xs)),r1(max(zs))]
D['XO']=[sm([T(p) for p in o],.5,1.5) for o in g.XO]; l9=LineString(D['XQ']); D['XB']=[[r2(c) for c in l9.interpolate(l9.project(Point(T(p)))).coords[0]] for p in g.XB]
D['K'].append([]); D['XR']=[[*D['XB'][i]] if i<2 else [r2(c) for c in l9.interpolate(l9.project(Point(T(p)))).coords[0]] for i,(p,*_) in enumerate(g.XR)]; D['XR']=[q+list(g.XR[i][1:]) for i,q in enumerate(D['XR'])]
for k,i,e,t in((1.8,old,2,4),('X',old+1,1,3),('Y',old2,1,3),('W',len(D['K'])-1,2,3)): D['K'][i]=[g.K2[k][0]]+R3(thin(net.smooth(clipl([T(p) for p in g.K2[k][1:]]),e),t))
no=unary_union([Point(T((208.5,112.6))).buffer(3.4)]+[LineString([T(p),T((p[0]-sd*(3.1+L),p[1]))]).buffer(w+2.6) for p,sd,L,w in g.XR]+[LineString(o[2:]).buffer(.95) for o in D['XO']]+[LineString(k[1:]).buffer(k[0]/2+.5) for k in(D['K'][i] for i in(old,old+1,old2,len(D['K'])-1))]); n0=[len(D[k]) for k in('TT','T','S')]; nm=nk=0; r7=np.random.default_rng(77); bad9=unary_union([WAT.buffer(1),ROADS.buffer(1.2),no]+[Polygon(corners(*h[:5])).buffer(2.4) for h in hs]+[Polygon(corners(*y[:5])).buffer(.5) for y in D['Y']]); keep=[]
for t in D['TT']:
    q=Point(t[:2]); d=l9.distance(q)
    if d>3.9 and no.distance(q)>0: keep.append(t); continue
    c=np.array(l9.interpolate(l9.project(q)).coords[0]); v=np.array(t[:2])-c; v=v/(np.hypot(*v) or 1); w=(c+v*(4.6+r7.random()*.6)) if d<=3.9 else np.array(t[:2])
    for a in(0,2,-2,4,-4,6,-6):
        u=w+np.array([-v[1],v[0]])*a; q=Point(u)
        if 4.4<l9.distance(q)<6 and bad9.distance(q)>0 and all((u[0]-k[0])**2+(u[1]-k[1])**2>9 for k in D['TT'] if k is not t) and all((u[0]-k[0])**2+(u[1]-k[1])**2>9 for k in keep): keep.append([r1(u[0]),r1(u[1])]+t[2:]); nm+=1; break
    else: nk+=1
D['TT']=keep
for k in('T','S'): D[k]=[t for t in D[k] if no.distance(Point(t[:2]))>.3*t[2] and l9.distance(Point(t[:2]))>5.2+.35*t[2]]
D['NW'].append([[r1(c) for c in T(p)] for p in((206.0,113.5),(209.3,113.5),(209.3,111.2),(206.0,111.2))])   # 抽水机跟前不长草
bx=l9.buffer(5.6); print('小水渠',len(D['XQ']),'点',round(l9.length),'米；高树挪',nm,'去',nk,'；',n0,[len(D[k]) for k in('TT','T','S')],'；压着：水',round(bx.intersection(WAT).area,1),'房',[round(bx.intersection(Polygon(corners(*h[:5]))).area,1) for h in hs if bx.intersects(Polygon(corners(*h[:5])))],'院',[round(bx.intersection(Polygon(corners(*y[:5]))).area,1) for y in D['Y'] if bx.intersects(Polygon(corners(*y[:5])))],'田',round(bx.intersection(XU).area,1),'菜地',round(bx.intersection(FU).area,1),'路',round(bx.intersection(ROADS).area,1))
D['HM']=[r1(c) for c in T(g.HM)]; D['YE']=R3([T(p) for p in g.YE]); D['GO']=[r1(c) for c in T((157,-224))]
js='''  /* 姥爷家那个村子的平面数据：照卫星图描的：北半边 2014 年，南半边 2026 年（src/tools/conv3.py 生成），格式同 vdata.js；原点是村子当中。
   * 多出来的：GP 地面（水渠把底板切成两块）  BR 桥两头  CL 水渠中线  CE 水渠两边的坎 [北, 南]  MW 主街宽  HM 村中心  GO 南边村口；W 里的 c = 水渠 */
  var VIL2 = '''+json.dumps(D,separators=(',',':'))+''';
  VIL2.inQuad = VIL.inQuad; VIL2.inside = (x, z, m = 0) => VIL.inQuad(VIL2.P, x, z, m);
'''
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','vdata2.js')
open(OUT,'w').write(js); print(OUT,len(js))
if len(sys.argv)>2:
    import cairocffi as ca
    S=2.2; xs=[p[0] for p in D['P']]; zs=[p[1] for p in D['P']]; x0,z0=min(xs),min(zs); w,h=int((max(xs)-x0)*S),int((max(zs)-z0)*S); sf=ca.ImageSurface(ca.FORMAT_RGB24,w,h); c=ca.Context(sf); c.set_source_rgb(.35,.38,.25); c.paint(); c.scale(S,S); c.translate(-x0,-z0)
    def poly(ps,col,ln=0):
        c.new_path(); [c.line_to(*p) for p in ps]; c.close_path(); c.set_source_rgb(*col)
        if ln: c.set_line_width(ln); c.stroke()
        else: c.fill()
    for f in D['X']: poly(f[2:],(.55,.45,.3))
    for f in D['F']: poly(f[1:],(.45,.6,.3))
    for f in D['W']: poly(f[1:],(.25,.42,.5))
    for q in D['RP']:
        c.new_path()
        for r in q: c.new_sub_path(); [c.line_to(*p) for p in r]; c.close_path()
        c.set_fill_rule(ca.FILL_RULE_EVEN_ODD); c.set_source_rgb(.85,.75,.55); c.fill()
    for y in D['Y']: poly(corners(*y[:5]),(.8,.75,.65) if y[5]==0 else (.68,.56,.4))
    for t in D['TT']: c.arc(t[0],t[1],2.2,0,7); c.set_source_rgb(.15,.3,.12) if not t[3] else c.set_source_rgb(.1,.35,.25); c.fill()
    for t in D['T']: c.arc(t[0],t[1],t[2],0,7); c.set_source_rgb(.3,.5,.2); c.fill()
    for t in D['S']: c.arc(t[0],t[1],t[2],0,7); c.set_source_rgb(.4,.6,.3); c.fill()
    for a in D['H']:
        poly(corners(*a[:5]),{'g':(.6,.58,.55),'t':(.55,.4,.33),'f':(.8,.8,.76),'s':(.5,.45,.4),'r':(.6,.25,.2),'b':(.35,.45,.75),'w':(.95,.95,.95)}[a[5]]); f=(math.sin(a[4]),math.cos(a[4])); c.arc(a[0]+f[0]*a[3]*.4,a[1]+f[1]*a[3]*.4,.8,0,7); c.set_source_rgb(1,.2,.1); c.fill()
        if a[6]>1: poly(corners(*a[:5]),(1,1,0),.6)
    sf.write_to_png(sys.argv[2])
