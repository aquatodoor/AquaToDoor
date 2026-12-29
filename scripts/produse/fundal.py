"""Fundalurile de departe ale decorului: lacul și valea, în ceața ușoară a dimineții."""
import sys,numpy as np,cv2
src,out=sys.argv[1:3]
def f(nume,ies,sus,jos,ceata,tarie,sat=1.25,exp=1.25,tinta=(.94,1.03,1.08),bl=2.2):
    a=cv2.cvtColor(cv2.imread(f'{src}/{nume}.webp'),cv2.COLOR_BGR2RGB).astype(np.float32)/255;h=a.shape[0];a=a[int(sus*h):int(jos*h)]**2.2;h,w=a.shape[:2]
    g=a.mean(2,keepdims=True);a=(g+(a-g)*sat)*exp*np.array(tinta);y=np.linspace(0,1,h)[:,None,None];c=np.array(ceata,np.float32)**2.2
    k=tarie[0]+(tarie[1]-tarie[0])*np.exp(-((y-1)/.22)**2)+tarie[2]*np.clip(1-g*2.5,0,1);k=np.clip(k,0,.92);a=a*(1-k)+c*k
    a=cv2.GaussianBlur(a.astype(np.float32),(0,0),bl);cv2.imwrite(f'{out}/{ies}.png',cv2.cvtColor((np.clip(a,0,1)**(1/2.2)*65535).astype(np.uint16),cv2.COLOR_RGB2BGR))
f('lac-lat','fundal-lac',.0,.66,(.70,.90,.95),(.06,.42,.12));f('vale-lat','fundal-vale',.0,.66,(.72,.91,.96),(.06,.55,.20),sat=1.1)
