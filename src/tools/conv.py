import math, json
from data import *
from data2 import *
# 第二、三张图 → 第一张图的像素坐标（SIFT 配准算出来的）
I2=[[2.748502814142231,-0.000501393155736698,-844.4882746323053],[0.000501393155736698,2.748502814142231,178.1593998876261]]
I3=[[1.9439515732274932,-0.0002363268574652677,-716.7835551235025],[0.0002363268574652677,1.9439515732274932,-959.1214829987954]]
k2,k3=I2[0][0],I3[0][0]
t2=lambda p:(k2*p[0]+I2[0][2],k2*p[1]+I2[1][2])
t3=lambda p:(k3*p[0]+I3[0][2],k3*p[1]+I3[1][2])
N1=len(H)
for src,t,k in((H3,t3,k3),(H2,t2,k2)):
    for h in src: H.append([*t(h),h[2]*k,h[3]*k,h[4],h[5],h[6]])
for src,t,k in((Y3,t3,k3),(Y2,t2,k2)):
    for y in src: Y.append([*t(y),y[2]*k,y[3]*k,y[4],y[5]])
for src,t,k in((R3,t3,k3),(R2,t2,k2)):
    for r in src: R.append([r[0]*k,*[t(p) for p in r[1:]]])
FX=[]
for src,t in((F3,t3),(F2,t2),(F1,lambda p:p)):
    for f in src: FX.append([f[0],f[1],[t(p) for p in f[2:]]])
PD=[[w[0],[t3(p) for p in w[1:]]] for w in P3]+[[w[0],[t2(p) for p in w[1:]]] for w in W2]
GV=[[t3(p) for p in g] for g in G3]+[[t2(p) for p in g] for g in G2]
T+= [[*t2(p),14] for p in DYKE]
S=0.37; ax,ay=0.54,-0.8417
def cl(t): return max(0,min(1,t))
def ss(a,b,t): t=cl((t-a)/(b-a)); return t*t*(3-2*t)
def mp(px,py):
    u=ax*px+ay*py; v=-ay*px+ax*py
    x=32.85+(u-2.3)*S
    if v<406: z=-7.7+(v-406)*S
    elif v<466: z=-7.7+(v-406)*0.195
    else: z=4+(v-466)*S
    t=ss(14,34,z)
    x-=(7.5+9.5*t)*cl((8-x)/(14+12*t))
    return x,z
def yaw(a):
    a=math.radians(a); dx,dy=math.cos(a),math.sin(a)
    mx=ax*dx+ay*dy; mz=-ay*dx+ax*dy
    y=math.atan2(-mz,mx)
    # 正面朝南偏东
    fx,fz=math.sin(y),math.cos(y)
    sx,sz=ax*.35+ay*.94, -ay*.35+ax*.94
    if fx*sx+fz*sz<0: y+=math.pi
    return math.atan2(math.sin(y),math.cos(y))
def corners(x,z,L,W,y,m=0):
    c,s=math.cos(y),math.sin(y); L=L/2+m; W=W/2+m
    return [(x+c*i*L+s*j*W, z-s*i*L+c*j*W) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
def over(A,B):
    best=1e9
    for P in(A,B):
        for i in range(4):
            ex,ez=P[(i+1)%4][0]-P[i][0],P[(i+1)%4][1]-P[i][1]; n=math.hypot(ex,ez); nx,nz=-ez/n,ex/n
            a=[p[0]*nx+p[1]*nz for p in A]; b=[p[0]*nx+p[1]*nz for p in B]
            o=min(max(a),max(b))-max(min(a),min(b))
            if o<=0: return 0,None
            if o<best:
                best=o; sg=1 if sum(a)>sum(b) else -1; bv=(nx*sg,nz*sg)
    return best,bv
CORE=[(16.5,14.2,34.6,29.6,0),(-15.6,48.2,40,29,0)]
def dens(ps,n=6):
    out=[]
    for a,b in zip(ps,ps[1:]):
        k=max(1,int(math.hypot(a[0]-b[0],a[1]-b[1])/14))
        out+=[(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k) for i in range(k)]
    return out+[ps[-1]]
# ---------- 路：roads.py 描中线，net.py 接路口 ----------
import numpy as np, net
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union
M1=[mp(*p) for p in dens([t2(p) for p in MAINR])]; M2=[mp(*p) for p in dens([t3((735,292)),t3((800,190)),t3((880,68)),t3((945,-30)),t3((1010,-130))])]
MAIN=net.smooth(M1[::-1]+[(-203,-7.7),(-100,-7.7),(0,-7.7),(100,-7.7),(178,-7.7)]+M2,6)
def bez(p0,p1,p2,p3,n=16): return [(1-u)**3*p0+3*(1-u)**2*u*p1+3*(1-u)*u*u*p2+u**3*p3 for u in np.linspace(0,1,n+1)[1:]]
def spur_uncle(ps):   # 大伯家院子南边 → 小路
    T=LineString(ps); s=T.project(Point(-9,74)); b=np.array(T.interpolate(s).coords[0]); t=np.array(T.interpolate(s+1).coords[0])-np.array(T.interpolate(s-1).coords[0]); t/=np.linalg.norm(t); t=t if t[0]>0 else -t
    p0=np.array([-17.4,60.6]); return [(-17.4,58.3),(-17.4,59.5),tuple(p0)]+[tuple(p) for p in bez(p0,p0+np.array([0,6]),b-t*5,b)]
def spur_gate(ps):    # 咱家大门 → 马路
    return [(3.2,1.2),(3.2,-1),(3.2,-3),(3.2,-7.7)]
fl=lambda x,z,a,b,h:Polygon([(x-a/2,z),(x+a/2,z),(x+b/2,z+h),(x-b/2,z+h)])
CC,CW,ROADS,JN,CP=net.build(mp,dict(spurs=dict(UNC=(3.4,'UP',spur_uncle)),open={'NE2','WST','ER','SR','HAM','SW2','NS','LOTE'},extra=[fl(-17.4,58.3,6.4,3.4,2.6)]),MAIN)
ROADM=ROADS.buffer(.55)
hs=[]
for h in H:
    x,z=mp(h[0],h[1]); hs.append([x,z,h[2]*S,h[3]*S,yaw(h[4]),h[5],h[6]])
# 挤开：不压院子、不压路、彼此不叠
MB=[ROADM.bounds]
from shapely.prepared import prep
PR=prep(ROADM)
for it in range(160):
    mv=0
    for i,a in enumerate(hs):
        A=corners(*a[:5])
        for C in CORE:
            o,v=over(A,corners(*C))
            if o>0: a[0]+=v[0]*(o+.05); a[1]+=v[1]*(o+.05); mv+=o; A=corners(*a[:5])
        P0=Polygon(A)
        if PR.intersects(P0):
            X=P0.intersection(ROADM)
            if X.area>.02:
                c=X.centroid; d0,d1=a[0]-c.x,a[1]-c.y; l=math.hypot(d0,d1) or 1; st=min(.5,.08+X.area/max(a[2],a[3])*.5); a[0]+=d0/l*st; a[1]+=d1/l*st; mv+=st; A=corners(*a[:5])
        for j,b in enumerate(hs):
            if j==i or abs(a[0]-b[0])+abs(a[1]-b[1])>(a[2]+a[3]+b[2]+b[3])*.75: continue
            o,v=over(A,corners(*b[:5]))
            if o>0.02:
                wa=a[2]*a[3]; wb=b[2]*b[3]; k=wb/(wa+wb)
                a[0]+=v[0]*o*k; a[1]+=v[1]*o*k; b[0]-=v[0]*o*(1-k); b[1]-=v[1]*o*(1-k); mv+=o; A=corners(*a[:5])
    if mv<.05: break
print('iters',it,mv)
sh=[(i,round(math.hypot(a[0]-mp(H[i][0],H[i][1])[0],a[1]-mp(H[i][0],H[i][1])[1]),1)) for i,a in enumerate(hs)]
print('moved',[s for s in sh if s[1]>1.5])
r1=lambda v:round(float(v),1)
r2=lambda v:round(float(v),2)
thin=lambda ps,s:[ps[0]]+[p for k,p in enumerate(ps[1:-1]) if k%s==s-1]+[ps[-1]]
roads=[[r1(CW[r[0]])]+[[r1(c) for c in p] for p in thin(CC[r[0]],3)] for r in net.RD.NET]+[[3.4]+[[r1(c) for c in p] for p in CC['UNC']]]
fields=[[f[0]]+[[r1(c) for c in mp(*p)] for p in dens(list(f[1:])+[f[1]])[:-1]] for f in F]
# ---------- 院坝：挨着路的直接铺到路边，离得近的修一条小引道，有围墙的把门开在路这边 ----------
HP=[Polygon(corners(*h[:5])) for h in hs]; HU=unary_union(HP); HU1=HU.buffer(-.4)
WAT=unary_union([Polygon([mp(*p) for p in w[1]]).buffer(0) for w in PD])
from shapely.ops import nearest_points
CLN={k:LineString(v) for k,v in {**CC}.items() if k!='UNC'}
yards=[]; drv=[]; NEWJ=[]; log=[0,0,0]
for y in Y:
    x,z=mp(y[0],y[1]); L,W0,th=y[2]*S,y[3]*S,yaw(y[4]); side=0
    P=Polygon(corners(x,z,L,W0,th)); g=P.distance(ROADS); c,s_=math.cos(th),math.sin(th)
    loc=lambda q:((q[0]-x)*c-(q[1]-z)*s_, (q[0]-x)*s_+(q[1]-z)*c); wor=lambda a,b:(x+c*a+s_*b, z-s_*a+c*b)
    if .05<g<=15:
        a,b=nearest_points(P,ROADS); d=(b.x-a.x,b.y-a.y); dl=(d[0]*c-d[1]*s_, d[0]*s_+d[1]*c)   # 局部方向：x 沿长边，z 正面
        ax0=abs(dl[0])>abs(dl[1]); sd=(1 if dl[0]>0 else 3) if ax0 else (0 if dl[1]>0 else 2)
        if g<=5 and not y[5]:
            # 直接往路边铺过去
            e=min(7,g/max(.5,abs(dl[0] if ax0 else dl[1])/math.hypot(*dl))+.6); L2,W2,cx,cz=L,W0,0,0
            if sd==1: L2+=e; cx=e/2
            elif sd==3: L2+=e; cx=-e/2
            elif sd==0: W2+=e; cz=e/2
            else: W2+=e; cz=-e/2
            q=wor(cx,cz); P2=Polygon(corners(*q,L2,W2,th))
            if P2.difference(P).intersection(HU1).area<1.5: x,z=q; L,W0=L2,W2; log[0]+=1
        else:
            m={0:(0,W0/2),1:(L/2,0),2:(0,-W0/2),3:(-L/2,0)}[sd]; al=loc((a.x,a.y))
            if not y[5]: m=(m[0],max(-W0/2+2,min(W0/2-2,al[1]))) if sd in(1,3) else (max(-L/2+2,min(L/2-2,al[0])),m[1])
            st=np.array(wor(*m)); o=np.array(wor(m[0]+{1:3,3:-3}.get(sd,0),m[1]+{0:3,2:-3}.get(sd,0)))
            nm=min(CLN,key=lambda k:CLN[k].distance(Point(o))); TL=CLN[nm]; e=np.array(TL.interpolate(TL.project(Point(o))).coords[0]); n=(e-o)/np.linalg.norm(e-o)
            ln=[tuple(st-(o-st)*.1),tuple(st)]+[tuple(p) for p in bez(st,o,e-n*4,e,10)]
            cap=net.capsule(ln,lambda d,LL:3.0)
            if cap.intersection(HU).area<.8 and cap.intersection(WAT).area<.5 and LineString(ln).length<26:
                drv.append((ln,cap.difference(P.buffer(-.05)))); NEWJ.append((e[0],e[1],nm,'DRV')); side=sd if y[5] else 0; log[1]+=1
            else: log[2]+=1
    yards.append([r1(x),r1(z),r1(L),r1(W0),round(th,3),y[5]]+([side] if side else []))
ROADS=net.fuse(CP+[d[1] for d in drv],JN+NEWJ,CC)
# 路面到院子边上齐齐收住：大伯家的砖地、房子
BRICK=Polygon([(-27.3,40),(-6.4,40),(-6.4,58.6),(-27.3,58.6)])
ROADS=ROADS.difference(BRICK).difference(HU.buffer(.05)); print('院坝铺到路边',log[0],'引道',log[1],'够不着',log[2],'路压房子',round(ROADS.intersection(HU).area,2),'路压水塘',round(ROADS.intersection(WAT).area,2))
roads+=[[3.0]+[[r1(c) for c in p] for p in thin(d[0],3)] for d in drv]; JN=JN+NEWJ
trees=[[r1(c) for c in mp(t[0],t[1])]+[r1(t[2]*S)] for t in T]
def incore(x,z,m): return any(abs(x-c[0])<c[2]/2+m and abs(z-c[1])<c[3]/2+m for c in CORE)
RB=ROADS.buffer(.8); trees=[t for t in trees if not incore(t[0],t[1],2.5) and not RB.contains(Point(t[0],t[1]))]
D=dict(H=[[r1(a[0]),r1(a[1]),r1(a[2]),r1(a[3]),round(a[4],3),a[5],a[6]] for a in hs],R=roads,F=fields,Y=yards,T=trees)
b=[mp(0,0),mp(811,0),mp(811,739),mp(0,739)]; print('corners',[tuple(map(r1,p)) for p in b])
open('village.json','w').write(json.dumps(D,separators=(',',':'))); print(len(json.dumps(D)),len(trees))
from PIL import Image, ImageDraw
k=3.4; X0,Z0=-235,-175; im=Image.new('RGB',(int(445*k),int(425*k)),(120,115,85)); d=ImageDraw.Draw(im)
P=lambda p:((p[0]-X0)*k,(p[1]-Z0)*k)
fc=dict(b=(140,105,70),g=(90,120,60),s=(190,165,100),m=(125,125,70))
for f in D['F']: d.polygon([P(p) for p in f[1:]],fill=fc[f[0]])
for r in D['R']: d.line([P(p) for p in r[1:]],fill=(205,195,165),width=int(r[0]*k*.8),joint='curve')
for y in D['Y']: d.polygon([P(p) for p in corners(*y[:5])],fill=(200,195,175))
for C in CORE: d.polygon([P(p) for p in corners(*C)],outline=(255,0,0),width=3)
hc=dict(g=(110,112,115),f=(200,200,195),b=(110,130,200),w=(240,240,245),r=(130,50,50),o=(190,110,60),e=(180,80,70),s=(100,90,85),t=(120,80,65))
for i,h in enumerate(D['H']):
    c=corners(*h[:5]); d.polygon([P(p) for p in c],fill=hc[h[5]],outline=(20,20,20)); m=((c[2][0]+c[3][0])/2,(c[2][1]+c[3][1])/2); q=P(m); d.ellipse([q[0]-3,q[1]-3,q[0]+3,q[1]+3],fill=(255,255,0)); q=P(h[:2]); d.text((q[0]-6,q[1]-5),str(i),fill=(255,255,255))
for t in D['T']: q=P(t); r=t[2]*k; d.ellipse([q[0]-r,q[1]-r,q[0]+r,q[1]+r],outline=(40,160,60))
im.save('plan.png')
# 底板四角：三张图拼起来的范围。大范围用不带挤让的直线换算
def lin(px,py):
    u=ax*px+ay*py; v=-ay*px+ax*py; x=32.85+(u-2.3)*S; z=4+(v-466)*S
    return x-9,z
def yawdir(a):
    a=math.radians(a); dx,dy=math.cos(a),math.sin(a); return math.atan2(-ay*dx+ax*dy, ax*dx+ay*dy)
D['P0']=[[35.5,-174.2],[211.0,88.0],[-57.0,248.1],[-222.2,-14.1]]
D['P']=[[r1(c) for c in lin(*p)] for p in PLATE]
D['X']=[[f[0],round(yawdir(f[1]),3)]+[[r1(c) for c in mp(*p)] for p in dens(f[2]+[f[2][0]])[:-1]] for f in FX]
D['W']=[[w[0]]+[[r1(c) for c in mp(*p)] for p in dens(w[1]+[w[1][0]])[:-1]] for w in PD]
D['G']=[[[r1(c) for c in mp(*p)] for p in g] for g in GV]
PL=Polygon(D['P'])
rings=lambda g:[[[[r2(c) for c in p] for p in r.coords[:-1]] for r in [q.exterior,*q.interiors]] for q in (g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type=='Polygon' and q.area>.5]
ROADS2=ROADS.simplify(.035)
D['RP']=rings(ROADS2.intersection(PL.buffer(-.05)))      # 底板上的整张路面：每块 [外圈, 洞…]
D['RO']=rings(ROADS2.difference(PL.buffer(-.05)))        # 伸到底板外面的
D['MC']=[[r1(c) for c in p] for p in thin(MAIN,4)]       # 马路中线
# 咱家大门口到马路的土路：从两棵杨树中间出来，两边张开
GD=unary_union([net.capsule([(2.75,1.2),(2.8,0.2),(3.4,-1.6),(4.1,-3.4),(4.2,-5),(4.2,-7.2)],lambda d,L:3.7+1.1*max(0,1-d/2.4)),Polygon([(-6,-5.2),(16,-5.2),(16,-9),(-6,-9)])])
GD=GD.buffer(2.1,quad_segs=12).buffer(-2.1,quad_segs=12).intersection(Polygon([(-3,-5.25),(12,-5.25),(12,.9),(-3,.9)])); GD=max(getattr(GD,'geoms',[GD]),key=lambda g:g.area)
D['GD']=[[r2(c) for c in p] for p in GD.simplify(.02).exterior.coords[:-1]]
D['K']=[[r1(k4[0])]+[[r1(c) for c in mp(*p)] for p in dens([t2(p) for p in k4[1:]])] for k4 in K2]
D['n1']=N1
# 图外面接着走的路：顺着原来的方向慢慢弯出去，一直到远山脚下
RE=[]
for k,(nm,e) in enumerate([('MAIN',0),('MAIN',-1),('NE2',-1),('WST',-1),('ER',-1),('SR',-1),('HAM',-1),('SW2',-1),('NS',-1),('LOTE',-1)]):
    l=CC[nm] if e else CC[nm][::-1]; L=LineString(l); a=np.array(L.interpolate(max(0,L.length-16)).coords[0]); b=np.array(l[-1]); h=math.atan2(b[1]-a[1],b[0]-a[0]); p=np.array(L.interpolate(L.length-4).coords[0]); pts=[p.copy(),b.copy()]; q=b.copy(); s=0
    amp=0 if nm=='MAIN' else .16*(1 if k%2 else -1)
    while math.hypot(q[0]-3,q[1]-260)<1095 and s<1400: s+=22; t=h+amp*math.sin(s/150); q=q+22*np.array([math.cos(t),math.sin(t)]); pts.append(q.copy())
    RE.append([CW[nm] if nm in CW else net.MAIN_W]+[[r1(v) for v in p] for p in pts])
D['RE']=RE
# 村东头那条巷子往南：接一条田间土路到南边的路上
s0=np.array(CC['LOT'][-1]); s1=np.array(LineString(CC['LOT']).interpolate(LineString(CC['LOT']).length-10).coords[0]); u=(s0-s1)/np.linalg.norm(s0-s1); TE=LineString(CC['ER']); X=LineString([s0,s0+u*400]).intersection(TE)
tp=np.array(X.coords[0]) if X.geom_type=='Point' else np.array(TE.interpolate(TE.project(Point(*s0))).coords[0]); print('LOT->ER',s0,tp,np.linalg.norm(tp-s0))
D['K'].append([2.0]+[[r1(v) for v in p] for p in [tuple(s0-u*3),tuple(s0)]+bez(s0,s0+u*30+np.array([-6,-4]),tp-u*30+np.array([8,6]),tp,14)])
print('plate',D['P'],'houses',len(D['H']),'路面点数',sum(len(r) for g in D['RP'] for r in g),'块',len(D['RP']))
js='''  /* 村子的平面数据：照着卫星图描的（src/tools/conv.py 生成），已经换算成模型坐标（米）
   * H 房子 [x,z,长,宽,转角,屋顶,层数]  屋顶 g灰瓦 f平顶 b蓝铁皮 w白铁皮 r暗红 o橙瓦 e红瓦 s小棚 t褐瓦
   * R 路的中线 [宽,点…]  RP 接好路口的整张路面 [[外圈,洞…]…]  RO 伸出底板的  MC 马路中线  GD 咱家大门口的土路  RE 图外面接出去的路 [宽,点…]
   *  F 近处的田 [类型,点…]  X 远处的田 [类型,垄向,点…]  Y 水泥院坝 [x,z,长,宽,转角,有没有围墙]
   * K 田埂上的土路 [宽,点…]  T 树 [x,z,半径]  G 成片的树林  W 水塘 [w水 d深水 a长满浮萍,点…]  P 底板四角  P0 村子中心那块 */
  var VIL = '''+json.dumps(D,separators=(',',':'))+''';
  VIL.inQuad = (p, x, z, m = 0) => { for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1]; if ((dx * (z - a[1]) - dz * (x - a[0])) / Math.hypot(dx, dz) < m) return false; } return true; };
  VIL.inside = (x, z, m = 0) => VIL.inQuad(VIL.P, x, z, m);
'''
import sys,os
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','vdata.js')
open(OUT,'w').write(js); print(OUT,len(js))
from PIL import Image, ImageDraw
k=1.0; xs=[p[0] for p in D['P']]; zs=[p[1] for p in D['P']]; X0,Z0=min(xs)-20,min(zs)-20; im=Image.new('RGB',(int(max(xs)-X0+20),int(max(zs)-Z0+20)),(120,115,85)); d=ImageDraw.Draw(im); P=lambda p:(p[0]-X0,p[1]-Z0)
fc=dict(b=(140,105,70),g=(90,120,60),s=(190,165,100),m=(125,125,70),x=(150,120,60),c=(200,195,180))
for f in D['X']: d.polygon([P(p) for p in f[2:]],fill=fc[f[0]])
for f in D['F']: d.polygon([P(p) for p in f[1:]],fill=fc[f[0]])
for g in D['G']: d.polygon([P(p) for p in g],fill=(30,70,35))
for w in D['W']: d.polygon([P(p) for p in w[1:]],fill=dict(w=(40,60,60),d=(15,20,30),a=(90,170,80))[w[0]])
for r in D['R']: d.line([P(p) for p in r[1:]],fill=(215,205,175),width=max(2,int(r[0])))
for y in D['Y']: d.polygon([P(p) for p in corners(*y[:5])],fill=(200,195,175))
for h in D['H']: d.polygon([P(p) for p in corners(*h[:5])],fill=hc[h[5]],outline=(20,20,20))
for C in CORE: d.polygon([P(p) for p in corners(*C)],outline=(255,0,0),width=2)
d.polygon([P(p) for p in D['P']],outline=(255,255,255),width=2); d.polygon([P(p) for p in D['P0']],outline=(0,255,255))
im.save('plan2.png'); im.rotate(-57.3,expand=True).save('plan3.png'); print(im.size)
