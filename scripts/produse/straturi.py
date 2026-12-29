"""Straturile scenei de sus, din randări: harta (roșu aproape, verde frunze, albastru apă) și filmul apei.
python straturi.py <cadru> <foto.png> <straturi.exr> <prefixul cadrelor> <bord x0,x1,y0,y1> <dosar> <crf>
Filmul începe cu clipa fotografiei, ca trecerea de la una la alta să nu se vadă."""
import sys,glob,json,os,subprocess,numpy as np,cv2,OpenEXR
from PIL import Image
cadru,foto,exr,pref,bord,out,crf=sys.argv[1:8]; POZA=17; os.makedirs(out,exist_ok=True)
ch={k:np.asarray(v.pixels) for q in OpenEXR.File(exr,separate_channels=True).parts for k,v in q.channels.items()}
z=next(v for k,v in ch.items() if k.endswith('Depth.Z')).astype(np.float32); ix=np.round(next(v for k,v in ch.items() if 'Object Index' in k)); H,W=z.shape
r=np.clip(12/np.maximum(cv2.medianBlur(z,5),1),0,1); r=np.where(z>70,0,.05+.95*r).astype(np.float32); r=cv2.morphologyEx(r,cv2.MORPH_OPEN,np.ones((9,9)))  # fără inel: subțire, s-ar îndoi
r=cv2.GaussianBlur(cv2.dilate(r,np.ones((5,5))),(0,0),3)
fr=cv2.GaussianBlur((ix==2).astype(np.float32),(0,0),2)
F=sorted(glob.glob(pref+'_*.png')); x0,x1,y0,y1=map(float,bord.split(',')); C=[cv2.imread(f) for f in F]; h,w=C[0].shape[:2]
X0,X1,Y0,Y1=(round(v) for v in(x0*W,x1*W,(1-y1)*H,(1-y0)*H))
# tot ce se schimbă într-un cadru sau altul e apă care se mișcă
mic=[cv2.resize(c,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA).astype(np.int16) for c in C[::2]]; dif=(np.max(mic,0)-np.min(mic,0)).max(2)
mis=np.zeros((H,W),np.uint8); mis[Y0:Y1,X0:X1]=(dif>16)*255; mis=cv2.morphologyEx(mis,cv2.MORPH_CLOSE,np.ones((9,9))); mis=cv2.dilate(cv2.morphologyEx(mis,cv2.MORPH_OPEN,np.ones((3,3))),np.ones((5,5)))
apa=np.maximum(((ix==1)*255).astype(np.uint8),mis); apa=cv2.GaussianBlur(apa.astype(np.float32)/255,(0,0),1.5)
Image.fromarray((np.clip(np.stack([r,fr,apa],-1),0,1)*255+.5).astype(np.uint8)).save(f'{out}/erou-{cadru}-harta.webp',quality=82,method=6)
C=C[POZA:]+C[:POZA]; w2,h2=w//2*2,h//2*2
p=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','24','-i','-','-vf',f'scale={w2}:{h2}:flags=lanczos:out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','slow','-tune','film','-crf',crf,'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart','-an',f'{out}/erou-{cadru}-apa.mp4'],stdin=subprocess.PIPE)
for c in C: p.stdin.write(c.tobytes())
p.stdin.close(); p.wait(); j=f'{out}/erou.json'; o=json.load(open(j)) if os.path.exists(j) else {}; o[cadru]=[round(x0,5),round(1-y1,5),round(x1-x0,5),round(y1-y0,5)]; json.dump(o,open(j,'w'),indent=1)
print(cadru,len(C),os.path.getsize(f'{out}/erou-{cadru}-apa.mp4')//1024,'KB')
