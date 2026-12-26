# 把描好的路网接起来：路口接到位、宽窄渐变、转角圆滑，输出一整张路面（模型坐标，米）
import math, json, numpy as np, os
from shapely.geometry import LineString, Point, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
import roads as RD
MAIN_W=5.2
THRU=[('NW1',0,'WST',0,5),('SEL',0,'SEL2',0,5),('HEL',0,'SR',0,5),('UP',1,'US',0,4),('PL',0,'PR',1,3.4)]      # (前一段,要不要倒过来,后一段,要不要倒过来,顺的程度)
def smooth(ps,sig=2.6,step=1.5):
    L=LineString(ps); n=max(2,int(round(L.length/step))); q=np.array([L.interpolate(i/n,normalized=True).coords[0] for i in range(n+1)])
    k=int(3*sig/step)+1; w=np.exp(-.5*(np.arange(-k,k+1)*step/sig)**2); w/=w.sum()
    # 两头按中心对称延出去，端点不动
    pre=2*q[0]-q[1:k+1][::-1]; post=2*q[-1]-q[-k-1:-1][::-1]
    if len(pre)<k: pre=np.vstack([np.repeat(pre[:1],k-len(pre),0),pre]); post=np.vstack([post,np.repeat(post[-1:],k-len(post),0)])
    e=np.vstack([pre,q,post]); return [tuple(p) for p in np.stack([np.convolve(e[:,j],w,'valid') for j in (0,1)],1)]
def extend_to(ps,at_end,target,reach=26):
    """顺着自己的方向延到对面那条路的中线；延不到就接最近点"""
    p=ps[::-1] if at_end else ps[:]        # p[0] 是要接的那头
    T=LineString(target); me=LineString(p)
    # 已经越过去了：剪到交点
    X=me.intersection(T)
    if not X.is_empty:
        pts=[X] if X.geom_type=='Point' else [g for g in getattr(X,'geoms',[X]) if g.geom_type=='Point']
        if pts:
            c=max(pts,key=lambda g:me.project(g)) if False else min(pts,key=lambda g:me.project(g)); s=me.project(c)
            if s<reach: p=[c.coords[0]]+[me.interpolate(d).coords[0] for d in np.arange(s+1.5,me.length,1.5)]+[p[-1]]; return p[::-1] if at_end else p
    a=np.array(p[0]); b=np.array(me.interpolate(min(9,me.length*.5)).coords[0]); d=a-b; d/=np.linalg.norm(d)
    X=LineString([a,a+d*reach]).intersection(T); near=np.array(T.interpolate(T.project(Point(a))).coords[0])
    if not X.is_empty:
        c=min([X] if X.geom_type=='Point' else X.geoms,key=lambda g:g.distance(Point(a))); c=np.array(c.coords[0])
        if np.linalg.norm(c-a)>2.2*np.linalg.norm(near-a)+2: c=(c+near)/2; c=np.array(T.interpolate(T.project(Point(c))).coords[0])
    else: c=near
    n=max(1,int(np.linalg.norm(c-a)/1.5)); p=[tuple(c+(a-c)*i/n) for i in range(n)]+p
    return p[::-1] if at_end else p
def tie(ps,at_end,node,fade=16):
    """这头正好落在节点上，前面十几米慢慢挪过去"""
    q=np.array(ps[::-1] if at_end else ps,float); d=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]); D=np.array(node)-q[0]
    k=np.clip(1-d/fade,0,1); k=k*k*(3-2*k); q=q+D[None]*k[:,None]; r=[tuple(p) for p in q]; return r[::-1] if at_end else r
def capsule(ps,wf,quad=10):
    L=LineString(ps); n=max(2,int(math.ceil(L.length/1.6))); P=[L.interpolate(i/n,normalized=True) for i in range(n+1)]; ds=[P[i].buffer(max(.3,wf(i/n*L.length,L.length)/2),quad_segs=quad) for i in range(n+1)]
    return unary_union([unary_union([a,b]).convex_hull for a,b in zip(ds,ds[1:])])
def build(mp,core,mainpts,R=None):
    px=R or {k:[tuple(p) for p in v] for k,v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'roads_px1.json'))).items()}
    WW={r[0]:r[2] for r in RD.NET}
    C={k:smooth([mp(*p) for p in RD.resample(v,3.0)],4.6 if WW.get(k,3)>=4.2 else 3.6) for k,v in px.items()}
    C['MAIN']=mainpts; W={'MAIN':MAIN_W}; free={}
    N={r[0]:r for r in RD.NET}
    order=[r[0] for r in RD.NET]
    for rnd in range(2):
        for nm in order:
            _,k,w,s,e,*_p=N[nm]; W[nm]=w
            for at_end,t in((False,s),(True,e)):
                if not t: continue
                if t[0]=='=':
                    o=C[t[1:]]; me=C[nm][-1 if at_end else 0]; node=min((o[0],o[-1]),key=lambda q:math.dist(q,me)); C[nm]=tie(C[nm],at_end,node)
                else: C[nm]=extend_to(C[nm],at_end,C[t])
            C[nm]=smooth(C[nm],1.8)
    # 两段首尾相接的路当成一条来顺，中间不留折角；同一个节点上的第三条路再接过来
    rv=lambda nm,f:C[nm][::-1] if f else C[nm]
    for a,ra,b,rb,sg in THRU:
        A=rv(a,ra); B=rv(b,rb); node=A[-1]; q=smooth(A+B[1:],sg); k=min(range(len(q)),key=lambda i:math.dist(q[i],node)); A2,B2=q[:k+1],q[k:]
        C[a]=A2[::-1] if ra else A2; C[b]=B2[::-1] if rb else B2
        for nm in order:
            if nm in(a,b): continue
            for at_end in(False,True):
                if math.dist(C[nm][-1 if at_end else 0],node)<.6: C[nm]=smooth(tie(C[nm],at_end,q[k]),1.8)
    for nm in order:
        for at_end,t in((False,N[nm][3]),(True,N[nm][4])):
            if t and t[0]!='=': C[nm]=smooth(extend_to(C[nm],at_end,C[t]),1.5)
    # 大伯家院子、咱家大门：从最近的路上拐进去
    for nm,(w,road,f) in core.get('spurs',{}).items(): C[nm]=f(C[road]); W[nm]=w
    ends=[]
    def wf(nm):
        w=W[nm]; _,k,_w,s,e,*_p=N[nm]; w0=W[s[1:]] if s and s[0]=='=' else w; w1=W[e[1:]] if e and e[0]=='=' else w
        def f(d,L):
            v=w
            if w0!=w: v+= (w0-w)*max(0,1-d/16)**1.5
            if w1!=w: v+= (w1-w)*max(0,1-(L-d)/16)**1.5
            # 断头路：最后几米慢慢收窄
            for t,dd in((s,d),(e,L-d)):
                if t is None and nm not in core['open']: v*=.55+.45*min(1,dd/7)
            return v
        return f
    polys={'MAIN':capsule(C['MAIN'],lambda d,L:MAIN_W)}
    for nm in order: polys[nm]=capsule(C[nm],wf(nm))
    for nm,(w,road,f) in core.get('spurs',{}).items(): polys[nm]=capsule(C[nm],lambda d,L,w=w:w)
    J=[]
    for nm in order:
        for at_end,t in((False,N[nm][3]),(True,N[nm][4])):
            if t: p=C[nm][-1 if at_end else 0]; J.append((p[0],p[1],t.strip('=') ,nm))
    for nm,(w,road,f) in core.get('spurs',{}).items(): J.append((*C[nm][-1],road,nm))
    parts=list(polys.values())+core.get('extra',[])
    return C,W,fuse(parts,J,C),J,parts
def fuse(parts,J,C=None):
    """合成一整张路面。路口两边各自倒圆角：能开大就开大，斜着接的那个尖角只圆到合适为止，不铺出一大片水泥地"""
    U=unary_union(parts); add=[]
    for x,z,t,nm in J:
        big,lim=(11,17) if t=='MAIN' else (9,14) if t in('NE2','WST','SEL','NW1','SEL2') else (7,11)
        if nm=='DRV': big,lim=(5,8) if t=='MAIN' else (4,6.5)
        P=Point(x,z); loc=U.intersection(P.buffer(70)); got=[]
        r=big
        while r>=1.6:
            f=loc.buffer(r,quad_segs=16).buffer(-r,quad_segs=16).difference(loc.buffer(.004))
            for g in getattr(f,'geoms',[f]):
                if g.is_empty or g.geom_type!='Polygon' or g.area<.02: continue
                if g.distance(P)>9 or any(g.representative_point().within(o) or g.intersection(o).area>.3*g.area for o in got): continue
                if max(math.dist(q,(x,z)) for q in g.exterior.coords)<=lim+3: got.append(g)
            r*=.82
        add+=[g.buffer(.02) for g in got]
    out=unary_union([U]+add); out=out.buffer(2.2,quad_segs=10).buffer(-2.2,quad_segs=10)
    return out.buffer(-.7,quad_segs=8).buffer(.7,quad_segs=8)       # 去掉毛刺
