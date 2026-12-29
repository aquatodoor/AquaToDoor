"""Din EXR-uri în fișierele site-ului: fotografia, harta (r aproape, g frunziș, b apă) și filmul apei.
python straturi.py nume lat|inalt still.exr prefix_cadre|- bord|- D L ev verde"""
import sys,glob,json,os,subprocess,numpy as np,cv2,OpenEXR
sys.path.insert(0,'scripturi');import post
from PIL import Image
nume,cadru,still,pref,bord,D,L,ev,verde=sys.argv[1:10];D,L,ev,verde=map(float,(D,L,ev,verde));OUT='iesire/site';os.makedirs(OUT,exist_ok=True)
def dezvolta(f):
    rgb,m,z=post.citeste(f); c=post.ceata(rgb,m,L,tarie=.8,D=D) if L else rgb; return (post.grad(post.look(c,ev),verde=verde)*255+.5).astype('uint8'),m
i,m=dezvolta(still);H,W=m.shape;Image.fromarray(i).save(f'{OUT}/{nume}-{cadru}.webp',quality=88,method=6)
ch={k:v for q in OpenEXR.File(still,separate_channels=True).parts for k,v in q.channels.items()};idx=next(np.asarray(v.pixels) for k,v in ch.items() if 'Object Index' in k or 'IndexOB' in k)
d=cv2.medianBlur(np.minimum(m,1).astype(np.float32),5)*D;k=3. if D>1000 else 2.6;r=.05+.95*np.clip(k/(d+(1. if D>1000 else .0)+1e-3),0,1)**(.55 if D>1000 else .8);r=np.where(m>.995,0,r).astype(np.float32)
r=cv2.GaussianBlur(cv2.dilate(r,np.ones((7,7))),(0,0),3)
apa=(np.round(idx)==1).astype(np.float32);apa=cv2.GaussianBlur(cv2.medianBlur((apa*255).astype('uint8'),5).astype(np.float32)/255,(0,0),1.6)
fr=cv2.GaussianBlur((np.round(idx)==2).astype(np.float32),(0,0),4)
h=np.stack([r,fr,apa],-1);hw=W//2;h=cv2.resize(h,(hw,H*hw//W),interpolation=cv2.INTER_AREA);Image.fromarray((np.clip(h,0,1)*255+.5).astype('uint8')).save(f'{OUT}/{nume}-{cadru}-harta.webp',quality=82,method=6)
if pref!='-':
    F=sorted(glob.glob(pref+'_*.exr'));x0,x1,y0,y1=map(float,bord.split(','));X0,Y0=round(x0*W),round((1-y1)*H)
    def cadre():
        for f in F:
            c,_=dezvolta(f);hh,ww=c.shape[:2];a=cv2.dilate(apa[Y0:Y0+hh,X0:X0+ww],np.ones((9,9)))[...,None];b=i[Y0:Y0+hh,X0:X0+ww];yield (c*a+b*(1-a)+.5).astype('uint8')
    g=list(cadre());n=int(sys.argv[10]) if len(sys.argv)>10 else 0
    if n: # buclă prin topire: ultimele n cadre se amestecă în primele
        g=[(g[j]*((j+1)/(n+1))+g[len(g)-n+j]*(1-(j+1)/(n+1))+.5).astype('uint8') if j<n else g[j] for j in range(len(g)-n)]
    hh,ww=g[0].shape[:2];s=float(sys.argv[11]) if len(sys.argv)>11 else 1;w2,h2=int(ww*s)//2*2,int(hh*s)//2*2;crf=sys.argv[12] if len(sys.argv)>12 else '26'
    p=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{ww}x{hh}','-r','24','-i','-','-vf',f'scale={w2}:{h2}:flags=lanczos:out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','veryslow','-tune','film','-crf',crf,'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart','-an',f'{OUT}/{nume}-{cadru}-apa.mp4'],stdin=subprocess.PIPE)
    for c in g:p.stdin.write(c.tobytes())
    p.stdin.close();p.wait();j=f'{OUT}/peisaje.json';o=json.load(open(j)) if os.path.exists(j) else {};o.setdefault(nume,{})[cadru]=[round(X0/W,5),round(Y0/H,5),round(ww/W,5),round(hh/H,5)];json.dump(o,open(j,'w'),indent=1)
for f in sorted(glob.glob(f'{OUT}/{nume}-{cadru}*')):print(f,os.path.getsize(f)//1024,'KB')
