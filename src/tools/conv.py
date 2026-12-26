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
ROAD=(0,-7.7,900,6.4,0)
hs=[]
for h in H:
    x,z=mp(h[0],h[1]); hs.append([x,z,h[2]*S,h[3]*S,yaw(h[4]),h[5],h[6]])
# 挤开：不压院子、不压马路、彼此不叠
for it in range(120):
    mv=0
    for i,a in enumerate(hs):
        A=corners(*a[:5])
        for C in CORE+[ROAD]:
            o,v=over(A,corners(*C))
            if o>0: a[0]+=v[0]*(o+.05); a[1]+=v[1]*(o+.05); mv+=o; A=corners(*a[:5])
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
def dens(ps,n=6):
    out=[]
    for a,b in zip(ps,ps[1:]):
        k=max(1,int(math.hypot(a[0]-b[0],a[1]-b[1])/14))
        out+=[(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k) for i in range(k)]
    return out+[ps[-1]]
roads=[[r1(r[0]*S)]+[[r1(c) for c in mp(*p)] for p in dens(r[1:])] for r in R]
fields=[[f[0]]+[[r1(c) for c in mp(*p)] for p in dens(list(f[1:])+[f[1]])[:-1]] for f in F]
yards=[]
for y in Y:
    x,z=mp(y[0],y[1]); yards.append([r1(x),r1(z),r1(y[2]*S),r1(y[3]*S),round(yaw(y[4]),3),y[5]])
trees=[[r1(c) for c in mp(t[0],t[1])]+[r1(t[2]*S)] for t in T]
def incore(x,z,m): return any(abs(x-c[0])<c[2]/2+m and abs(z-c[1])<c[3]/2+m for c in CORE)
trees=[t for t in trees if not incore(t[0],t[1],2.5)]
D=dict(H=[[r1(a[0]),r1(a[1]),r1(a[2]),r1(a[3]),round(a[4],3),a[5],a[6]] for a in hs],R=roads,F=fields,Y=yards,T=trees)
b=[mp(0,0),mp(811,0),mp(811,739),mp(0,739)]; print('corners',[tuple(map(r1,p)) for p in b])
open('village.json','w').write(json.dumps(D,separators=(',',':'))); print(len(json.dumps(D)),len(trees))
from PIL import Image, ImageDraw
k=3.4; X0,Z0=-235,-175; im=Image.new('RGB',(int(445*k),int(425*k)),(120,115,85)); d=ImageDraw.Draw(im)
P=lambda p:((p[0]-X0)*k,(p[1]-Z0)*k)
fc=dict(b=(140,105,70),g=(90,120,60),s=(190,165,100),m=(125,125,70))
for f in D['F']: d.polygon([P(p) for p in f[1:]],fill=fc[f[0]])
d.rectangle([P((-400,-9.8)),P((400,-5.6))],fill=(190,185,170))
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
D['M']=[[r1(c) for c in mp(*p)] for p in dens([t2(p) for p in MAINR])]
D['M2']=[[r1(c) for c in mp(*p)] for p in dens([t3((735,292)),t3((800,190)),t3((880,68)),t3((945,-30))])]
D['K']=[[r1(k4[0])]+[[r1(c) for c in mp(*p)] for p in dens([t2(p) for p in k4[1:]])] for k4 in K2]
D['n1']=N1
print('plate',D['P'],'houses',len(D['H']),'main',D['M'][0],D['M'][-1],D['M2'][0],D['M2'][-1])
js='''  /* 村子的平面数据：照着卫星图描的（src/tools/conv.py 生成），已经换算成模型坐标（米）
   * H 房子 [x,z,长,宽,转角,屋顶,层数]  屋顶 g灰瓦 f平顶 b蓝铁皮 w白铁皮 r暗红 o橙瓦 e红瓦 s小棚 t褐瓦
   * R 路 [宽,点…]  F 近处的田 [类型,点…]  X 远处的田 [类型,垄向,点…]  Y 水泥院坝 [x,z,长,宽,转角,有没有围墙]
   * K 田埂上的土路 [宽,点…]  T 树 [x,z,半径]  G 成片的树林  W 水塘 [w水 d深水 a长满浮萍,点…]  M/M2 马路两头  P 底板四角  P0 村子中心那块 */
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
d.line([P(p) for p in D['M'][::-1]+[[-203,-7.7],[131,-7.7]]+D['M2']],fill=(225,220,200),width=5)
for y in D['Y']: d.polygon([P(p) for p in corners(*y[:5])],fill=(200,195,175))
for h in D['H']: d.polygon([P(p) for p in corners(*h[:5])],fill=hc[h[5]],outline=(20,20,20))
for C in CORE: d.polygon([P(p) for p in corners(*C)],outline=(255,0,0),width=2)
d.polygon([P(p) for p in D['P']],outline=(255,255,255),width=2); d.polygon([P(p) for p in D['P0']],outline=(0,255,255))
im.save('plan2.png'); im.rotate(-57.3,expand=True).save('plan3.png'); print(im.size)
