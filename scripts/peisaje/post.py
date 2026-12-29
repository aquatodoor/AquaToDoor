"""EXR -> imagine: ceață aeriană, expunere, AgX. python post.py intrare.exr iesire.png [k=v]"""
import sys,glob,os,numpy as np,OpenEXR,PyOpenColorIO as ocio
from PIL import Image
cfg=ocio.Config.CreateFromFile(glob.glob('blender/*/5.2/datafiles/colormanagement/config.ocio')[0])
def citeste(f):
    p={k:v for q in OpenEXR.File(f,separate_channels=True).parts for k,v in q.channels.items()}; g=lambda n:next(np.asarray(v.pixels) for k,v in p.items() if k.endswith(n))
    def un(x): return next(np.asarray(v.pixels) for k,v in p.items() if ('.'+x+'.') in ('.'+k)).astype(np.float32)
    return np.stack([g('Combined.'+c) for c in 'RGB'],-1).astype(np.float32),un('Mist'),un('Depth')
def look(rgb,expun=0,contrast='AgX - Medium High Contrast'):
    t=ocio.LookTransform(src='Linear Rec.709',dst='AgX Base sRGB',looks=contrast) if contrast else ocio.ColorSpaceTransform(src='Linear Rec.709',dst='AgX Base sRGB')
    c=cfg.getProcessor(t).getDefaultCPUProcessor(); a=np.ascontiguousarray(rgb*2**expun,np.float32); c.applyRGB(a); return np.clip(a,0,1)
def ceata(rgb,m,L=5200,cul=(.62,.78,.95),tarie=.8,D=9000):
    import cv2
    # marginile frunzișului pe cer: ceața ține de prim-plan, nu de amestecul cu cerul
    mf=cv2.erode(cv2.medianBlur(m,3),np.ones((5,5))); ac=np.clip((1-m)/np.maximum(1-mf,1e-3),0,1); ac=np.where(mf>.999,0,ac)
    d=np.where(m-mf>.25,mf,cv2.medianBlur(m,3))*D
    q=((1-np.exp(-d/L))*tarie*np.where(m-mf>.25,ac,np.where(m>.999,0,1)))[...,None]
    return rgb*(1-q)+np.array(cul,np.float32)*q
def grad(i,sat=1.16,cald=.012,verde=.10,umbre=.03):
    '''Verdele mai viu, umbrele puțin ridicate, lumina puțin caldă.'''
    y=(i*np.array([.2126,.7152,.0722],np.float32)).sum(-1,keepdims=True); o=y+(i-y)*sat
    g=np.clip((i[...,1:2]-np.maximum(i[...,0:1]*.96,i[...,2:3]))*7,0,1); o=o*(1+g*np.array([.10,.17,-.12],np.float32)*(verde/.1))
    t=np.clip(y,0,1); o=o+np.array([cald,cald*.35,-cald],np.float32)*t+umbre*(1-t)**4*np.array([.7,.95,1.1],np.float32); return np.clip(o,0,1)
if __name__=='__main__':
    kw=dict(a.split('=') for a in sys.argv[3:]); rgb,m,z=citeste(sys.argv[1])
    rgb=ceata(rgb,m,float(kw.get('L',5200)),tarie=float(kw.get('ceata',.8))); i=grad(look(rgb,float(kw.get('ev',0))),float(kw.get('sat',1.16)),float(kw.get('cald',.012)),float(kw.get('verde',.1)))
    Image.fromarray((i*255+.5).astype('uint8')).save(sys.argv[2]); print(rgb.shape,'mediana',np.median(rgb))
