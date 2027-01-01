# 两个村子当中那一片：路、十字路口、大田、水渠下游、别的庄子 → vdata3.js（咱村的模型坐标，格式同 vdata.js，village.js 直接能盖）
import math, json, sys, os, re, numpy as np
from shapely.geometry import Polygon, Point, LineString, box, MultiPolygon
from shapely.ops import unary_union
from shapely.prepared import prep
import net
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=sys.argv[2] if len(sys.argv)>2 else os.path.join(HERE,'..')
def load(p,n): s=open(os.path.join(SRC,p)).read(); i=s.index('var '+n+' = ')+len('var '+n+' = '); return json.JSONDecoder().raw_decode(s[i:])[0]
V1,V2=load('vdata.js','VIL'),load('vdata2.js','VIL2')
AL=math.radians(32.1); ex=(math.sin(AL),math.cos(AL)); ez=(math.cos(AL),-math.sin(AL))
def T(q): a,b=q[0]+140,q[1]-30; return (a*ex[0]+b*ex[1]+7, a*ez[0]+b*ez[1]-5)             # 东、北 → 咱村坐标
def EN(q): a,b=q[0]-7,q[1]+5; return (-140+a*ex[0]+b*ez[0], 30+a*ex[1]+b*ez[1])
OFF=T((-956,560.5)); OFF=(OFF[0],OFF[1]-30.0)                                             # 姥爷家村子的原点在咱村坐标里的位置
W2=lambda q:(q[0]+OFF[0],q[1]+OFF[1])
r1=lambda v:round(float(v),1); r2=lambda v:round(float(v),2); R3=lambda ps:[[r1(c) for c in p] for p in ps]
yaw=lambda a:(lambda c,s:math.atan2(-(c*ez[0]+s*ez[1]),c*ex[0]+s*ex[1]))(math.cos(math.radians(a)),math.sin(math.radians(a)))
SOUTH=(-math.cos(AL),math.sin(AL))
def corners(x,z,L,W,y,m=0):
    c,s=math.cos(y),math.sin(y); L=L/2+m; W=W/2+m; return [(x+c*i*L+s*j*W, z-s*i*L+c*j*W) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]
rg=np.random.default_rng(1227)
JE=(-1269,832.5,445,-470); q4=lambda e0,n1,e1,n0:[T(p) for p in((e0,n1),(e1,n1),(e1,n0),(e0,n0))]
J=Polygon(q4(*JE)); P1=Polygon(V1['P']); P2=Polygon([W2(p) for p in V2['P']]); D={'P':[[r1(c) for c in p] for p in q4(*JE)],'P0':[[r1(c) for c in p] for p in q4(-805,330,-435,60)]}
# ---------- 水渠下游 ----------
c0,c1=[W2(l[-1]) for l in V2['CE']]
u0=(lambda a,b:(a[0]-b[0],a[1]-b[1]))(*[W2(p) for p in V2['CE'][0][-1:-3:-1]]); l0=math.hypot(*u0); b0=[(c[0]-u0[0]/l0*1.5,c[1]-u0[1]/l0*1.5) for c in(c0,c1)]
CN=[c0]+[T(p) for p in((-600,769),(-555,771),(-520,781),(-455,803),(-380,824),(-335,837),(-300,848))]; CS=[c1]+[T(p) for p in((-600,739.5),(-550,740.5),(-500,752),(-455,767),(-380,789),(-300,812),(-215,837),(-180,848))]
CN,CS=[[tuple(p) for p in net.smooth(l,9,3)][::3]+[l[-1]] for l in(CN,CS)]; CAN=Polygon([b0[0]]+CN+CS[::-1]+[b0[1]]).buffer(0)
# ---------- 地面 ----------
MID=J.difference(P1).difference(P2).difference(CAN).buffer(-.12,join_style=2).buffer(.12,join_style=2); GP=[q for q in getattr(MID,'geoms',[MID]) if q.area>60]; print('地面几块',[round(q.area) for q in GP],[len(q.interiors) for q in GP])
REG=unary_union(GP); PR=prep(REG.buffer(-3))
D['GP']=[[[r2(c) for c in p] for p in q.simplify(.01).exterior.coords[:-1]] for q in GP]
# ---------- 路：[宽, 1 = 水泥, 点…]；头一条是南北大路，第二条是咱村往西那条 ----------
h=lambda ps:[T(p) for p in ps]; e2=lambda r:[W2(p) for p in r]
main2=[W2(p) for p in V2['MC']]; gs=min((main2[0],main2[-1]),key=lambda p:math.dist(p,T((-785,293)))); m2=main2 if gs==main2[-1] else main2[::-1]      # 姥爷家主街，末端在南边村口
r1w=[tuple(p) for p in V1['R'][1][1:]]; r1w=[p for p in r1w if P1.contains(Point(p))][-3:]
def out(V,i,f=lambda p:p): return [f(p) for p in V['RE'][i][1:4]]
RD=[
 (4.0,0,m2[-3:]+h([(-778,262),(-768,222),(-750,153),(-734,92),(-719,33),(-700,-40),(-684,-100),(-668,-150),(-655,-185),(-638,-225),(-622,-258),(-605,-290),(-588,-330),(-572,-365),(-552,-410),(-528,-470),(-510,-512)])),
 (4.0,1,r1w+h([(-455,172.5),(-480,169.5),(-505,166.5),(-560,163),(-640,158),(-700,155.5),(-750,153)])),
 (3.0,0,h([(-750,153),(-800,152),(-900,146),(-970,141),(-1060,133),(-1130,127),(-1200,120),(-1290,111)])),
 (2.6,0,h([(-970,141),(-967,100),(-962,80),(-945,42),(-925,0),(-905,-45),(-880,-95),(-850,-150),(-820,-215),(-800,-258),(-790,-292),(-762,-306),(-705,-297),(-655,-275),(-622,-258)])),
 (2.6,0,[W2(p) for p in V2['RE'][4][1:3]]+h([(-1088,245),(-1106,196),(-1130,127)])),
 (2.4,0,h([(-560,163),(-582,136),(-605,110),(-612,95),(-618,50),(-634,32),(-628,15),(-605,-60),(-580,-140),(-568,-190),(-550,-258),(-534,-330),(-518,-400),(-497,-490)])),
 (2.6,0,h([(-655,-185),(-628,-184),(-600,-190),(-568,-190)])),
 (2.4,0,h([(-705,-297),(-735,-335),(-738,-352),(-702,-388),(-665,-420),(-620,-398),(-572,-365)])),
 (5.0,1,[(330,-7.7),(400,-7.7),(470,-7.7)]+h([(138,476),(160,508),(180,545),(200,576),(214,598)])),
 (4.0,1,h([(200,576),(214,597),(262,598),(335,595),(400,592),(470,589)])),
 (4.0,0,h([(316,850),(319,800),(325,740),(330,690),(334,640),(335,595),(338,545),(337,490),(342,455),(356,425)])),
 (2.6,0,h([(330,690),(390,694),(470,690)])),(2.6,0,h([(337,520),(400,517),(470,512)])),(2.6,0,h([(322,770),(380,772),(470,768)])),
 (2.6,0,out(V1,5)[:1]+h([(-322,400),(-332,472)])),(2.8,0,[p for p in out(V1,7)[:2]]+h([(103,412)])),
 (4.0,0,[W2(p) for p in V2['RE'][2][1:2]]+h([(-640,722),(-560,721.5),(-500,733),(-455,747),(-380,770),(-300,793),(-200,822),(-120,846)])),
 (3.2,0,[W2(p) for p in V2['RE'][6][1:2]]+h([(-640,785),(-560,786),(-520,796),(-455,818),(-400,834),(-370,842)])),
]
CC=[net.smooth(p,3.6 if w>=3.6 else 2.8) for w,_,p in RD]; LS=[LineString(c) for c in CC]
RU=unary_union([l.buffer(w/2,cap_style=1) for l,(w,_,_) in zip(LS,RD)]); RU=RU.buffer(4.2).buffer(-4.2).buffer(-.3).buffer(.3)
ROADS=RU.intersection(J).difference(CAN.buffer(.4))
clipl=lambda l:(lambda q:list(max(getattr(q,'geoms',[q]),key=lambda e:e.length).coords) if not q.is_empty else [])(LineString(l).intersection(REG.buffer(-.4)))
thin=lambda ps,s:[ps[0]]+[p for k,p in enumerate(ps[1:-1]) if k%s==s-1]+[ps[-1]]
D['MC']=R3(thin(clipl(CC[0]),3)); D['MW']=RD[0][0]; D['R']=[]; D['CR']=[]
for (w,c,_),l in list(zip(RD,CC))[1:]:
    q=clipl(l)
    if len(q)<2: continue
    if c: D['CR'].append(len(D['R']))
    if not D['R']: q=q[::-1]      # 头一条从十字路口往咱村描：电线从路口那根杆子接过来
    D['R'].append([w]+R3(thin(q,3)))
K=[(1.8,(-1097,-27),(-945,42)),(1.6,(-962,80),(-942,90),(-940,105),(-880,117),(-818,132)),(1.8,(-1280,170),(-1250,230),(-1222,291)),(1.8,(-1130,127),(-1142,98),(-1143,60),(-1128,20),(-1097,-27),(-1080,-62)),(1.6,(-802,291),(-808,200),(-811,153)),(1.5,(-836,-6),(-850,-50),(-866,-108)),
 (1.8,(-500,442),(-440,455),(-332,472),(-265,490),(-262,520),(-150,543),(-10,548),(-2,520),(5,470),(12,400),(19,337)),(1.8,(-957,291),(-963,220),(-970,143)),(1.6,(30,832),(50,797),(90,800)),(1.5,(-392,692),(-372,570),(-361,468)),(1.6,(-680,-60),(-900,-50)),(1.6,(-800,-120),(-1269,-250)),(1.6,(-1000,-40),(-1060,-200),(-990,-470))]
D['K']=[]
for k in K:
    q=clipl(net.smooth(h(k[1:]),2.6)); 
    if len(q)>1: D['K'].append([k[0]]+R3(thin(q,4)))
KU=unary_union([LineString(k[1:]).buffer(k[0]/2+.3) for k in D['K']])
# ---------- 水塘 ----------
WE=[('w',(-804,143),(-782,150),(-776,120),(-773,74),(-811,74),(-808,110)),('a',(-812,54),(-778,55),(-772,22),(-790,6),(-816,11)),('w',(47,614),(98,590),(80,554),(37,579)),('w',(107,591),(163,570),(167,556),(139,503),(121,503),(90,553)),('a',(8,622),(22,618),(24,604),(14,596),(3,606)),
 ('d',(266,452),(290,463),(304,430),(299,372),(286,366),(281,410)),('w',(-604,-272),(-560,-256),(-546,-330),(-578,-330)),('w',(-698,-350),(-620,-300),(-606,-325),(-667,-383)),('d',(-596,-206),(-576,-202),(-570,-244),(-588,-252))]
ch=lambda ps:Polygon(net.smooth(ps+[ps[0]],1.6)).simplify(.12).exterior.coords[:-1]
PD=[Polygon(h(w[1:])) for w in WE]; D['W']=[['c']+R3(CAN.intersection(J.buffer(-.02)).exterior.coords[:-1])]+[[w[0]]+R3([tuple(q) for q in ch(h(w[1:]))]) for w in WE]
WAT=unary_union([CAN]+PD); WB=WAT.buffer(2)
D['CE']=[R3(LineString(l).intersection(J).coords) for l in(CN,CS)]
D['CEJ']=[R3([W2(p) for p in a]+list(LineString(l).intersection(J).coords)[1:]) for a,l in zip(V2['CE'],(CN,CS))]
# ---------- 房子 ----------
ROADM=ROADS.buffer(.7); hs=[]; HU=[]
def put(e,n,L,W,a,rf,fl=1,xy=None):
    x,z=xy or T((e,n)); y=yaw(a); f=(math.sin(y),math.cos(y))
    if f[0]*SOUTH[0]+f[1]*SOUTH[1]<0: y+=math.pi
    P=Polygon(corners(x,z,L,W,y,.15))
    if P.intersects(ROADM) or P.intersects(WB) or not REG.buffer(-3).contains(P) or any(P.intersects(o) for o in HU): return 0
    hs.append([x,z,L,W,math.atan2(math.sin(y),math.cos(y)),rf,fl]); HU.append(P); return 1
for a in [(-506,184,17,12,3,'f',1),(-487,187,12,14,3,'f',2),(-470,188,11,13,3,'f',2),(-485,150,12,18,3,'f',1),(-466,152,11,14,3,'g',1),(247,573,62,7.6,-3,'r',1),(281,541,34,7.4,87,'r',1),(262,611,38,6.6,-2,'r',1),(304,614,28,6.6,-2,'e',1),(170,656,22,6,0,'t',1),(199,657,20,6,0,'t',1),(192,548,13,9,-10,'f',1),(177,533,8,6,-10,'g',1),
 (78,724,30,8,8,'f',1),(92,740,8,11,8,'g',1),(75,640,11,8,-20,'t',1),(103,512,32,5.4,-52,'e',1),(196,613,10,7,0,'g',1),(184,609,8,6,0,'t',1)]: put(*a)
def rows(poly,a,dr,dh,pskip):
    Q=Polygon(poly); c,s=math.cos(math.radians(a)),math.sin(math.radians(a)); cx,cy=Q.centroid.coords[0]; R=260; v=-R; m=0
    while v<R:
        u=-R+rg.uniform(0,9)
        while u<R:
            e,n=cx+c*u-s*v,cy+s*u+c*v; L=rg.uniform(9.5,13.8); W=rg.uniform(6.6,8.6)
            if Q.contains(Point(e,n)) and rg.random()>pskip: m+=put(e+rg.normal(0,.9),n+rg.normal(0,1.3),L,W,a+rg.normal(0,2),rg.choice(list('ggggttttoeff')),2 if rg.random()<.1 else 1)
            if Q.contains(Point(e,n)) and rg.random()<.45: put(e+L/2+2.6,n-4.5,rg.uniform(3.6,5.2),rg.uniform(3,3.8),a,rg.choice(list('gts')))
            u+=L+rg.uniform(2.2,dh)
        v+=dr+rg.uniform(-1.5,2.2)
    return m
print('西南庄子',rows([(-835,-262),(-800,-268),(-770,-250),(-700,-214),(-650,-184),(-592,-162),(-588,-196),(-600,-258),(-622,-290),(-700,-338),(-742,-376),(-790,-392),(-828,-332)],24,17.5,5.5,.12),
 '东北庄子',rows([(272,832),(445,832),(445,440),(356,436),(300,470),(290,560),(290,700)],-4,18.5,6.5,.14))
D['H']=[[r1(a[0]),r1(a[1]),r1(a[2]),r1(a[3]),round(a[4],3),str(a[5]),int(a[6])] for a in hs]; HU=unary_union(HU); print('房子',len(hs))
yards=[]; YP=[]
for i,a in enumerate(hs):
    x,z,L,W,y=a[:5]
    if L*W<62 or rg.random()<.45: continue
    f=(math.sin(y),math.cos(y)); d=rg.uniform(4.4,6.4); q=(x+f[0]*(W/2+d/2+.05),z+f[1]*(W/2+d/2+.05)); P=Polygon(corners(*q,L,d,y))
    if P.intersection(HU).area>2.6 or P.intersects(ROADM) or P.intersects(WB) or not REG.buffer(-3).contains(P) or any(P.intersects(o) for o in YP): continue
    YP.append(P); yards.append([r1(q[0]),r1(q[1]),r1(L+.1),r1(d),round(y,3)]+([2,0] if rg.random()<.6 else [0]))
D['Y']=yards; YU=unary_union(YP); print('院子',len(yards))
# ---------- 沟、低洼的草地、路边的庄稼 ----------
F=[]; strip=lambda ps,w:LineString(net.smooth(h(ps),5)).buffer(w/2,cap_style=2)
DIT=[strip([(-571,700),(-562,640),(-545,560),(-532,500),(-520,445),(-503,350),(-490,290),(-478,238)],15),strip([(-478,238),(-520,206),(-556,170)],7),strip([(-566,158),(-606,114)],5),strip([(-656,152),(-690,226),(-728,310)],7),Polygon(h([(-330,740),(-290,765),(-200,768),(-130,748),(-60,735),(0,690),(0,662),(-40,652),(-90,690),(-180,700),(-240,745),(-300,728)])),
 Polygon(h([(-616,52),(-562,48),(-560,100),(-610,102)])),Polygon(h([(-662,112),(-618,112),(-618,70),(-655,72)])),Polygon(h([(-838,-6),(-752,-8),(-766,152),(-812,152)])),Polygon(h([(170,505),(255,450),(230,430),(160,480)]))]
blk=unary_union([ROADS.buffer(1.0),WAT.buffer(3),HU.buffer(2),YU.buffer(1),KU.buffer(.4)])
def addF(k,P,m):
    P=P.intersection(REG.buffer(-1.5)).difference(m)
    P=P.buffer(-.4).buffer(.4)
    for q in getattr(P,'geoms',[P]):
        if q.geom_type=='Polygon' and q.area>30: F.append([k]+R3(q.simplify(.25).exterior.coords[:-1]))
for P in DIT: addF('m',P,unary_union([WAT.buffer(1),HU]))
DU=unary_union(DIT); nF=len(F)
for l in(CC[1],CC[0]):      # 两条大路两边十几米深的庄稼，走过去的时候是立着的
    L=LineString(l)
    for sd in(-1,1):
        s=0
        while s<L.length:
            w=rg.uniform(26,62); a,b=s+.8,min(L.length,s+w); s+=w
            if b-a<8: continue
            mid=EN(L.interpolate((a+b)/2).coords[0])
            if mid[1]<-150: continue
            seg=LineString([L.interpolate(t).coords[0] for t in np.arange(a,b,4)]+[L.interpolate(b).coords[0]]); P=seg.buffer(sd*17.5,single_sided=True,cap_style=2).difference(seg.buffer(3.3,cap_style=2)); addF('g' if rg.random()<.55 else 'b',P,unary_union([blk,DU.buffer(1)]))
D['F']=F; print('沟和草地',nF,'路边庄稼',len(F)-nF)
# ---------- 大田：一块一块，垄沟的方向照图上的 ----------
D['X']=[]
def big(poly,a,lo=55,hi=130):
    Q=Polygon(h(poly)).buffer(0); y=-yaw(a); c,s=math.cos(y),math.sin(y); x0,z0=Q.centroid.coords[0]; v=-700
    while v<700:      # 顺着垄沟切成条，每条再横着断两刀
        w=rg.uniform(lo,hi); u=-700+rg.uniform(0,200)
        while u<700:
            l=rg.uniform(150,330); P=Polygon([(x0+c*i-s*j,z0+s*i+c*j) for i,j in((u,v),(u+l-1.5,v),(u+l-1.5,v+w-1.2),(u,v+w-1.2))]).intersection(Q).intersection(REG)
            for q in getattr(P,'geoms',[P]):
                if q.geom_type=='Polygon' and q.area>150: D['X'].append(['x',round(y,3)]+R3(q.simplify(.2).exterior.coords[:-1]))
            u+=l
        v+=w
big([(-1269,300),(-810,300),(-810,150),(-1269,112)],4); big([(-1269,110),(-1130,125),(-1142,98),(-1143,60),(-1100,-25),(-1269,-25)],-65); big([(-1128,124),(-972,138),(-965,82),(-945,42),(-1097,-27),(-1128,20),(-1142,98)],22,26,60)
big([(-968,138),(-814,148),(-834,-8),(-866,-110),(-945,42),(-962,80)],10,30,80); big([(-798,300),(-440,300),(-440,176),(-748,156)],-75.5,30,90); big([(-673,300),(-673,718),(-575,715),(-548,560),(-503,350),(-485,300)],-78,30,80); big([(-745,150),(-440,163),(-440,-60),(-700,-60)],-75.5,26,80)
big([(-745,140),(-836,-8),(-866,-110),(-690,-60)],-75,26,60); big([(-1269,-28),(-1100,-28),(-945,40),(-870,-112),(-800,-262),(-840,-300),(-790,-470),(-1269,-470)],-65,40,110); big([(-868,-112),(-690,-62),(-657,-184),(-800,-262)],-66,30,80); big([(-690,-62),(-440,-62),(-440,-470),(-520,-470),(-590,-160),(-655,-182)],-72,30,80)
big([(-790,-394),(-742,-380),(-665,-420),(-572,-366),(-520,-470),(-790,-470)],-65,30,70); big([(-560,712),(-440,700),(-240,744),(-180,700),(-90,690),(-40,652),(-12,550),(-262,522),(-332,474),(-520,446)],-83,16,60); big([(-518,444),(-332,470),(-318,336),(-440,336),(-440,300),(-490,300)],8,24,70); big([(-316,336),(-330,470),(-264,490),(-262,520),(-10,546),(18,336)],3,18,52)
big([(-10,546),(60,545),(130,470),(45,336),(20,336)],-68,24,60); big([(110,336),(103,410),(145,478),(255,450),(280,410),(225,336)],-79,18,44); big([(0,832),(275,832),(285,660),(120,620),(20,625),(0,690),(-200,770),(-300,800),(-200,832)],-4,28,70)
print('大田',len(D['X']))
# ---------- 树 ----------
TT=[]; tg=[]; TB=prep(REG.buffer(-3).difference(unary_union([ROADS.buffer(1.0),WAT.buffer(.6),HU.buffer(1.8),YU.buffer(.4)]))); KP=prep(KU)
def plant(e,n,h0,h1,k,j=.8,gp=2.6):
    x,z=T((e+rg.normal(0,j),n+rg.normal(0,j)))
    if TB.contains(Point(x,z)) and not KP.contains(Point(x,z)) and all((x-a)**2+(z-b)**2>gp*gp for a,b in tg): tg.append((x,z)); TT.append([r1(x),r1(z),r1(rg.uniform(h0,h1)),k])
def row(ps,gap,h0=12,h1=17,k=0):
    L=LineString(ps)
    for s in np.arange(0,L.length,gap): p=L.interpolate(s); plant(p.x,p.y,h0,h1,k)
def clump(ps,gap,h0=10,h1=16,k=0,grid=0):
    Q=Polygon(ps); a,b,c,d=Q.bounds
    for e in np.arange(a,c,gap):
        for n in np.arange(b,d,gap):
            if Q.contains(Point(e,n)): plant(e,n,h0,h1,k,.4 if grid else gap*.3)
row([(-807,150),(-834,-6)],4.6,13,18); row([(-771,150),(-766,80),(-753,-4)],4.6,13,18); row([(-830,-7),(-757,-9)],8,10,14); clump([(-784,150),(-774,150),(-776,125),(-782,125)],4)
row([(-668,714),(-560,712)],5.6); clump([(-586,712),(-547,712),(-554,690),(-575,690)],5); row([(-548,711),(-455,738)],6); row([(-567,690),(-560,652)],5); clump([(-523,402),(-511,402),(-497,345),(-508,345)],5); row([(-545,600),(-532,515),(-512,430)],27); row([(-494,300),(-480,240)],14)
row([(-668,567),(-598,574)],5,11,15); row([(-664,560),(-620,565)],9,10,14)
for a in np.arange(0,6.28,.24): plant(-638+22*math.cos(a),91+20*math.sin(a),9,14,0)
row([(-611,103),(-561,101),(-564,48),(-614,52),(-611,103)],6,9,14); clump([(-530,199),(-512,217),(-480,242),(-468,226),(-498,205)],5.4,10,15); clump([(-464,242),(-443,242),(-443,196),(-456,198)],5.6,10,15); row([(-536,112),(-503,117),(-505,62)],5.6,9,14); clump([(-452,142),(-443,142),(-443,100),(-452,100)],6,9,13)
clump([(101,742),(160,742),(160,830),(98,830)],8.2,8,11,1,1); row([(90,792),(117,690),(135,622)],6); clump([(110,614),(176,594),(186,604),(180,628),(122,628)],6.6); row([(-47,655),(-22,602),(0,577),(38,552),(88,518)],8); clump([(102,470),(130,480),(125,452),(106,450)],5.5); clump([(250,660),(286,660),(286,624),(240,624)],7); row([(222,587),(330,584)],6.5,9,13)
clump([(312,380),(443,384),(443,338),(290,338)],8.4,11,16); clump([(224,400),(241,382),(241,340),(222,340)],6); row([(200,502),(300,456)],8,9,14); row([(-1266,60),(-1243,-35)],4.6); row([(-1259,62),(-1236,-33)],4.6); clump([(-846,-256),(-812,-264),(-820,-300),(-852,-290)],6.4); clump([(-832,-402),(-762,-398),(-772,-458),(-850,-450)],8.2); clump([(-1212,-426),(-1092,-436),(-1082,-464),(-1232,-464)],8.6); row([(-590,-164),(-566,-176)],6)
row([(-545,-255),(-530,-335)],7); row([(150,585),(172,560)],6,9,12)
D['TT']=TT; print('高树',len(TT))
D['T']=[]; tp=[]; TH=prep(REG.buffer(-3).difference(unary_union([ROADS.buffer(1.2),WAT.buffer(1),YU.buffer(.5),HU.buffer(1.6)]))); 
for a in hs:
    for _ in range(9):
        t=rg.uniform(0,6.283); d=rg.uniform(5,14); x,z=a[0]+math.cos(t)*d,a[1]+math.sin(t)*d
        if TH.contains(Point(x,z)) and all((x-t[0])**2+(z-t[1])**2>30 for t in tp) and all((x-t[0])**2+(z-t[1])**2>12 for t in tg): tp.append((x,z)); D['T'].append([r1(x),r1(z),r1(rg.uniform(1.6,3.1))]); break
S=[]; SB=prep(REG.buffer(-3).difference(unary_union([ROADS.buffer(1.1),HU.buffer(.4),YU.buffer(.3),WAT.buffer(1.2),KU])))
def bush(x,z,r):
    if SB.contains(Point(x,z).buffer(r*.72)) and all((x-t[0])**2+(z-t[1])**2>1.4 for t in tp+tg) and all((x-t[0])**2+(z-t[1])**2>(r+t[2])**2*.6 for t in S): S.append([r1(x),r1(z),r1(r)])
for P in DIT[:4]+DIT[7:8]:
    a,b,c,d=P.bounds
    for _ in range(int(P.area/34)): p=(rg.uniform(a,c),rg.uniform(b,d)); P.contains(Point(p)) and bush(*p,rg.uniform(.6,1.5))
for P in PD:
    B=P.buffer(2.6).exterior
    for s in np.arange(0,B.length,7): p=B.interpolate(s+rg.uniform(0,5)); bush(p.x,p.y,rg.uniform(.6,1.4))
for a in hs[::2]: t=rg.uniform(0,6.283); d=rg.uniform(5,13); bush(a[0]+math.cos(t)*d,a[1]+math.sin(t)*d,rg.uniform(.6,1.4))
D['S']=S; print('矮树',len(D['T']),'灌木',len(S)); D['G']=[]; D['B']=[]; D['BK']=[]; D['RO']=[]; D['RE']=[]; D['RC']=[]
rings=lambda G:[[[[r2(c) for c in p] for p in r.coords[:-1]] for r in [q.exterior,*q.interiors]] for q in (G.geoms if hasattr(G,'geoms') else [G]) if q.geom_type=='Polygon' and q.area>.5]
RS=ROADS.difference(HU.buffer(.05)).difference(WAT.buffer(.3)).intersection(REG.buffer(.06)).simplify(.035); D['RP']=rings(RS)
# ---------- 从咱家门口到姥爷家：镜头顺着这条线飞 ----------
j=tuple(V1['R'][1][1]); way=[(4.5,-1.5),(5.5,-7.7),(30,-7.7),j]+[tuple(p) for p in V1['R'][1][2:]]; way=[p for p in way if P1.contains(Point(p))]+[p for p in CC[1] if not P1.contains(Point(p))][::6]
x=T((-750,153)); up=[p for p in CC[0][::-1] if EN(p)[1]>165 and not P2.contains(Point(p))][::6]; way=[p for p in way if math.dist(p,x)>12]+[x]+up+m2[::-1]
hm=W2(V2['HM']); k=min(range(len(way)),key=lambda i:math.dist(way[i],hm)); way=way[:k+1]; way=net.smooth(way,7,6); D['WAY']=R3(way); print('路程',round(LineString(way).length),'点',len(way))
D['OFF']=[round(OFF[0],3),round(OFF[1],3)]; D['HM']=[r1(c) for c in T((-605,165))]
# 大底板外面（实景里才看得见）：水渠往两头流，远处别的庄子 [x, z, 半径]
def ext(l,pts):      # 边线出了大底板以后那一段
    q=LineString(l+[T(p) for p in pts]).difference(J.buffer(-.5)); q=max(getattr(q,'geoms',[q]),key=lambda e:e.length); return R3(q.coords)
wn=[W2(p) for p in V2['CE'][0]][::-1]; ws=[W2(p) for p in V2['CE'][1]][::-1]; far=lambda a,b,L:(lambda d:(b[0]+(b[0]-a[0])/d*L,b[1]+(b[1]-a[1])/d*L))(math.dist(a,b))
D['CX']=[[ext(CN,[(-100,893),(100,922),(400,948),(1300,985)]),ext(CS,[(-90,864),(105,892),(402,918),(1300,955)])],[R3([far(wn[0],wn[-1],-1),far(wn[0],wn[-1],1400)]),R3([far(ws[0],ws[-1],-1),far(ws[0],ws[-1],1400)])]]
UJ=unary_union([J]+[Polygon([tuple(p) for p in a]+[tuple(p) for p in b][::-1]).buffer(0) for a,b in D['CX']]); D['JH']=[[r2(c) for c in p] for p in max(getattr(UJ,'geoms',[UJ]),key=lambda q:q.area).buffer(.02,join_style=2).buffer(-.02,join_style=2).simplify(.03).exterior.coords[:-1]]; print('外圈',len(D['JH']))
D['VS']=[[r1(c) for c in T(p[:2])]+[p[2]] for p in((640,640,150),(1000,120,120),(240,-900,120),(-480,-980,130),(-1680,-720,120),(-1850,260,130),(-1500,1350,140),(-720,1220,120),(150,1330,130),(1150,1250,140),(1500,-700,130),(-2300,-1300,140))]
js='''  /* 两个村子当中那一片：照卫星图描的（src/tools/conv4.py 生成），用咱村的模型坐标，格式同 vdata.js。
   * 多出来的：GP 地面（除去两个村子和水渠）  CE 水渠下游两边的坎  CEJ 整条水渠两边的坎（大底板开口用）  OFF 姥爷家村子的原点在咱村坐标里的位置  WAY 从咱家到姥爷家走的路  CX 水渠出了大底板以后的两边  JH 大底板加上那两截水渠的外圈 */
  var VIL3 = '''+json.dumps(D,separators=(',',':'))+''';
  window.__org = [0, 0]; // 眼下这块场子的原点在咱村坐标里的位置：在咱村是 0，到了姥爷家是 VIL3.OFF
  const HOMEP9 = VIL.P; // 咱村那块的四角
  VIL3.inQuad = VIL.inQuad; VIL3.inside = (x, z, m = 0) => VIL.inQuad(VIL3.P, x, z, m) && !VIL.inQuad(VIL.P, x, z, -m) && !VIL.inQuad(VIL2.P, x - VIL3.OFF[0], z - VIL3.OFF[1], -m);
'''
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'..','vdata3.js'); open(OUT,'w').write(js); print(OUT,len(js))

if len(sys.argv)>3:      # 画一张对照图
    import cv2; sys.path.insert(0,'/home/claude/ge/sf'); os.chdir('/home/claude/ge/sf'); import mid
    e0,e1,n0,n1,Z=-1290,465,-490,850,1.15; o=mid.mos(['over4587','over2100','o14'],e0,e1,n0,n1,Z) if sys.argv[4:]==['sat'] else np.full((int((n1-n0)*Z),int((e1-e0)*Z),3),(60,90,80),np.uint8)
    q=lambda p:(int((EN(p)[0]-e0)*Z),int((n1-EN(p)[1])*Z)); A=lambda ps:np.array([q(p) for p in ps]); sat=sys.argv[4:]==['sat']
    if not sat:
        for f in D['X']: cv2.fillPoly(o,[A(f[2:])],tuple(int(v) for v in rg.integers(70,130,3))); m=np.mean(f[2:],0); cv2.line(o,q(m-14*np.array([math.cos(f[1]),math.sin(f[1])])),q(m+14*np.array([math.cos(f[1]),math.sin(f[1])])),(200,220,220),1,16)
        for f in D['F']: cv2.fillPoly(o,[A(f[1:])],{'m':(70,140,90),'g':(60,170,80),'b':(70,120,170)}[f[0]])
        for w in D['W']: cv2.fillPoly(o,[A(w[1:])],(150,110,60))
        for g in D['RP']: cv2.fillPoly(o,[A(r) for r in g],(190,220,235))
    for g in D['RP']: cv2.polylines(o,[A(r) for r in g],True,(0,255,255),1,16)
    for k in D['K']: cv2.polylines(o,[A(k[1:])],False,(150,220,240),1,16)
    for w in D['W']: cv2.polylines(o,[A(w[1:])],True,(255,200,0),1,16)
    for a in D['H']: cv2.polylines(o,[A(corners(*a[:5]))],True,(80,80,255),1,16)
    for t in D['TT']: cv2.circle(o,q(t),2,(60,255,60),-1,16)
    for g in D['GP']: cv2.polylines(o,[A(g)],True,(255,60,255),1,16)
    cv2.polylines(o,[A(D['WAY'])],False,(0,0,255),2,16); cv2.imwrite(sys.argv[3],o,[1,88])
