import math,io,urllib.request,numpy as np,concurrent.futures as cf
from PIL import Image
def ia(nume,lat,lon,z=13,n=6):
    x=(lon+180)/360*2**z; y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z
    x0,y0=int(x-n/2+.5),int(y-n/2+.5); H=np.zeros((n*256,n*256),np.float32)
    def t(i,j):
        d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x0+i}/{y0+j}.png',timeout=60).read()
        a=np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(np.float32); H[j*256:j*256+256,i*256:i*256+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    with cf.ThreadPoolExecutor(12) as ex: list(ex.map(lambda p:t(*p),[(i,j) for i in range(n) for j in range(n)]))
    pas=40075016*math.cos(math.radians(lat))/2**z/256; np.savez(f'ph/dem_{nume}.npz',H=H,pas=pas); 
    gy,gx=np.gradient(H,pas); s=np.clip((gx*-.6+gy*-.6+.6)/np.sqrt(gx*gx+gy*gy+1),0,1); Image.fromarray((s*255).astype('uint8')).resize((900,900)).save(f'iesire/dem_{nume}.png'); print(nume,H.shape,pas,H.min(),H.max())
ia('fagaras',45.62,24.62); ia('rodna',47.55,24.80); ia('tatra',49.18,20.08)
