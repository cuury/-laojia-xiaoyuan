# 路网：先按卫星图手描，再让每条线自动贴到路面最亮的那条带子中间；路口用名字接上
# [名字, 图, 宽(米), 起点接谁, 终点接谁, 点…]  图：a 第一张 b 第二张 c 第三张的像素
import cv2, numpy as np, math, os
NET=[
['NE2','c',4.6,'MAIN',None,(581,569),(631,560),(677,553),(729,545),(786,529),(880,508),(1000,481),(1095,462),(1190,444),(1290,425),(1400,402),(1470,385),(1590,362),(1714,338),(1800,320)],
['NW1','a',4.4,'MAIN',None,(395,138),(372,122),(330,100),(270,72),(200,38),(150,20),(115,7)],
['WST','c',4.8,'=NW1',None,(427,497),(380,472),(300,440),(240,413),(150,386),(80,372),(0,361),(-60,352)],
['WL','a',4.0,'=NW1','MAIN',(115,7),(114,60),(113,110),(122,180),(130,240),(142,290),(152,340),(170,385),(200,440)],
['SEL','a',4.4,'MAIN',None,(196,482),(245,545),(290,600),(303,640),(320,672),(350,696),(400,712),(470,708),(520,680),(560,650),(620,628),(680,608),(730,598)],
['SEL2','b',3.2,'=SEL','EL',(573,153),(585,149),(612,143),(641,132),(656,122),(670,113),(688,116),(703,122),(722,125),(738,134),(748,143)],
['EL','b',4.2,'ER',None,(884,244),(888,215),(889,180),(888.5,154),(888,141.8),(888,135),(886,127),(881,124),(873.5,124.5),(869,128),(858,128),(824,128),(800,128),(770,131),(750,146),(748,170),(755,200),(740,245),(728,290),(718,328),(716,372)],
['HEL','b',4.4,'SEL','=EL',(496.5,182),(501,196),(511,215),(522,236),(530,262),(533,300),(538,346),(555,360),(600,371),(640,376),(716,372)],
['ER','b',4.2,'EL',None,(720,327),(800,285),(858,256),(884,244),(912,231),(944,217),(1017,200),(1089,191),(1162,180),(1256,168),(1300,163)],
['SR','b',3.6,'=EL',None,(716,372),(725,400),(745,470),(766,522),(782,551),(795,574),(808,602),(824,634),(856,688),(900,742),(945,800)],
['HAM','b',4.2,'SEL',None,(418,173),(405,186),(394.5,198),(395.5,212),(400,226),(404,243),(415,290),(430,330),(443,370),(452,405),(454,414),(425,440),(390,480),(376,510),(380,560),(398,620),(408,720),(412,775),(414,810)],
['HAMY','b',3.2,'HAM',None,(394.5,198),(387,208),(381,219),(380,227)],
['SW2','b',3.6,'HAM',None,(408,720),(440,718),(470,716),(500,701),(530,693),(549,702),(560,720),(575,775),(584,806)],
['UP','a',3.4,'=US',None,(474,454),(500,434),(540,415),(600,380),(655,357),(706,357)],
['US','a',3.0,None,'SEL',(474,454),(465,468),(467,486),(480,503),(500,521),(530,541),(554,556),(565,590),(566,648)],
['CL','c',3.4,'NE2',None,(743,536),(747,553),(752,572),(759,592),(767,608),(775,625),(782,641),(790,653),(803,656)],
['SCH','a',3.2,None,'SEL',(650,474),(656,492),(668,535),(690,590),(697,604)],
['PL','c',3.2,'NE2','=PR',(1063,468),(1066,500),(1068,540),(1068,575),(1080,605),(1092,632),(1100,642),(1128,646),(1148,640)],
['PR','c',3.8,'NE2',None,(1101,461),(1118,500),(1134,560),(1144,610),(1148,640)],
['NS','c',4.2,'NE2',None,(1088,463),(1084,380),(1076,220),(1064,110),(1052,0),(1045,-60)],
['LOT','c',4.2,'NE2',None,(1291,425),(1310,520),(1332,620),(1345,682),(1349,705)],
['LOTE','c',3.4,'LOT',None,(1334,629),(1410,605),(1480,606),(1600,590),(1714,545),(1800,511)],
['WN','c',3.8,'WST','WST',(146,385),(150,340),(160,300),(165,264),(172,261),(210,264),(236,271),(242,277),(240,300),(238,326),(232,350),(226,378),(219,405)],
['WNS','c',3.0,'WN',None,(243,273),(245,262),(246,250)],
['WS1','c',3.8,'WST',None,(145,386),(128,450),(118,478),(110,492)],
['WS2','c',3.4,'WST',None,(65,370),(54,420),(46,456)],
['HEB','b',3.2,'HEL',None,(533,345),(524,351),(514,360),(505,371),(494,384),(484,396),(477,404)],   # 塘边路口往村里拐的巷子（照 Google Earth 图补的）
['WS3','c',4.2,'WST',None,(291,437),(282,460),(268,505),(258,560),(256,588)],
]
# 不去贴图的线（图上被树、灰线挡住，或者是图外接出去的）
FIXED={'HEB','SEL2','HAMY','WNS','SCH','US'}
I2=[[2.748502814142231,-0.000501393155736698,-844.4882746323053],[0.000501393155736698,2.748502814142231,178.1593998876261]]
I3=[[1.9439515732274932,-0.0002363268574652677,-716.7835551235025],[0.0002363268574652677,1.9439515732274932,-959.1214829987954]]
to1=lambda k,p: tuple(p) if k=='a' else tuple(I[0]*p[0]+I[1]*p[1]+I[2] for I in (I2 if k=='b' else I3))
SC={'a':1,'b':I2[0][0],'c':I3[0][0]}; MPP=0.37
def resample(ps,step):
    out=[]; 
    for a,b in zip(ps,ps[1:]):
        L=math.hypot(b[0]-a[0],b[1]-a[1]); n=max(1,round(L/step)); out+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    return out+[tuple(ps[-1])]
def snap(im,ps,wpx,R,step=2.0,alpha=.35,beta=9.0):
    """沿法线方向在 ±R 里找路面（比两边亮的带子），动态规划保证平顺"""
    P=np.array(resample(ps,step)); n=len(P); T=np.gradient(P,axis=0); T/=np.maximum(1e-6,np.linalg.norm(T,axis=1,keepdims=True)); N=np.stack([-T[:,1],T[:,0]],1)
    off=np.arange(-R,R+.01,.5); half=wpx/2
    def samp(d): 
        q=P+N*d; return cv2.remap(im,q[:,0].astype(np.float32)[None],q[:,1].astype(np.float32)[None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0]
    ds=np.arange(-R-half-4,R+half+4.01,.5); prof=np.stack([samp(d) for d in ds],1) # n x m
    k=5; ker=np.ones(k)/k; prof=np.apply_along_axis(lambda c:np.convolve(np.pad(c,(k//2,k//2),mode='edge'),ker,'valid'),0,prof)
    cs=np.concatenate([np.zeros((n,1)),np.cumsum(prof,1)],1)
    def mean(a,b): 
        i=int(round((a-ds[0])/.5)); j=int(round((b-ds[0])/.5))+1; i=max(0,i); j=min(len(ds),j); return (cs[:,j]-cs[:,i])/(j-i)
    F=np.stack([mean(o-half*.8,o+half*.8)-.5*np.minimum(mean(o-half-3.5,o-half-1),mean(o+half+1,o+half+3.5))-.0*0 for o in off],1)
    C=-F+alpha*off[None]**2*.5
    D=C.copy(); B=np.zeros(C.shape,int); pen=beta*(off[:,None]-off[None])**2
    for i in range(1,n):
        t=D[i-1][:,None]+pen; B[i]=t.argmin(0); D[i]=C[i]+t.min(0)
    j=D[-1].argmin(); path=[j]
    for i in range(n-1,0,-1): j=B[i][j]; path.append(j)
    o=off[np.array(path[::-1])]; o=np.convolve(np.pad(o,(3,3),mode='edge'),np.ones(7)/7,'valid')
    return [tuple(p) for p in P+N*o[:,None]], o
IMG={'a':'map1.png','b':'map2.png','c':'map3.png'}
def refined():
    ims={k:cv2.GaussianBlur(cv2.cvtColor(cv2.imread(v),cv2.COLOR_BGR2LAB)[:,:,0],(0,0),.8).astype(np.float32) for k,v in IMG.items()}
    out={}
    for r in NET:
        nm,k,w,s,e,*ps=r; H,W=ims[k].shape
        if nm in FIXED: out[nm]=[to1(k,p) for p in ps]; continue
        inside=[p for p in ps if 1<p[0]<W-2 and 1<p[1]<H-2]; pre=[]; post=[]; i=0
        while not(1<ps[i][0]<W-2 and 1<ps[i][1]<H-2): pre.append(ps[i]); i+=1
        j=len(ps)-1
        while not(1<ps[j][0]<W-2 and 1<ps[j][1]<H-2): post.insert(0,ps[j]); j-=1
        q,o=snap(ims[k],inside,w/MPP/SC[k],{'a':10,'b':3.5,'c':6}[k]); print(f'{nm:5s} 偏移 {o.min()*SC[k]*MPP:+.1f}..{o.max()*SC[k]*MPP:+.1f} 米')
        out[nm]=[to1(k,p) for p in pre+q+post]
    return out
if __name__=='__main__':
    R=refined(); import json; json.dump({k:[[round(c,1) for c in p] for p in v] for k,v in R.items()},open('roads_px1.json','w'))
    # 叠到拼图上看
    k=.9; X0,Y0,X1,Y1=-860,-970,2640,2320
    out=np.zeros((int((Y1-Y0)*k),int((X1-X0)*k),3),np.uint8); T=np.array([[k,0,-X0*k],[0,k,-Y0*k]])
    comp=lambda T,A:T@np.vstack([A,[0,0,1]])
    for key,A in(('c',np.array(I3)),('b',np.array(I2)),('a',np.eye(3)[:2])):
        im=cv2.imread(IMG[key]); w=cv2.warpAffine(im,comp(T,A),(out.shape[1],out.shape[0]),flags=cv2.INTER_LINEAR); m=cv2.warpAffine(np.full(im.shape[:2],255,np.uint8),comp(T,A),(out.shape[1],out.shape[0])); out[m>250]=w[m>250]
    base=out.copy()
    for r in NET:
        ps=R[r[0]]; cv2.polylines(out,[np.int32([[(x-X0)*k*8,(y-Y0)*k*8] for x,y in ps])],False,(255,0,255),1,cv2.LINE_AA,3); x,y=ps[len(ps)//2]; cv2.putText(out,r[0],(int((x-X0)*k)+4,int((y-Y0)*k)),0,.45,(0,255,255),1,cv2.LINE_AA)
    cv2.imwrite('rn.jpg',out); cv2.imwrite('rn_base.jpg',base)
    for n,(x0,y0,x1,y1) in dict(rn1=(-740,-560,660,540),rn2=(60,-420,1160,760),rn3=(900,-560,2300,760),rn4=(-300,400,1600,2300)).items():
        c=out[int((y0-Y0)*k):int((y1-Y0)*k),int((x0-X0)*k):int((x1-X0)*k)]; cv2.imwrite(n+'.jpg',c,[cv2.IMWRITE_JPEG_QUALITY,90])
