# Peisajele 3D

Valea, izvorul și lacul sunt scene Blender construite în cod. Nu rulează la build; rezultatul e în `resurse/peisaje/`.

Se lucrează într-un dosar separat, cu Blender 5.2 portabil în `blender/`, scripturile în `scripturi/` și un mediu Python cu `numpy pillow OpenEXR opencolorio opencv-python-headless`:

1. `descarca.py` aduce modelele, texturile și cerurile de pe Poly Haven în `ph/`; `dem.py` aduce relieful.
2. `blender -b --python scripturi/izvor.py -- nume=exp export=1`, apoi `sim.py -- res=170 n=158 out=sim` simulează căderea de apă. `impact.npz` (unde lovește apa ochiul) se socotește din cadrele simulării.
3. `vale.py`, `izvor.py`, `lac.py` randează un cadru sau, cu `cadre=1-96` și `bord=`, filmul apei. Dimensiunile și camera finale sunt în tabel.
4. `straturi.py` face fotografia, harta (roșu: cât de aproape, verde: frunziș, albastru: apă) și filmul.

| Scenă | Parametri |
|---|---|
| vale, lat | `w=2400 h=1200 rot=180 sus=3.1 mm=25`, film `bord=.24,.74,0,.31` |
| vale, înalt | `w=1200 h=1500 rot=180 sus=3.0 mm=33`, film `bord=0,1,0,.42` |
| izvor, lat | `w=1800 h=1200 rot=200 sim=62 tx=.30 cx=.05 mm=38 tz=.36`, film `bord=0,1,0,.67` |
| izvor, înalt | `w=1200 h=1500 rot=200 sim=62 tx=.44 cx=.28 mm=46 tz=.37`, film `bord=0,1,0,.63` |
| lac, lat | `loc=22 w=2400 h=1200 rot=25 sus=2.3 mm=26 tx=5` |
| lac, înalt | `loc=22 w=1200 h=1500 rot=25 sus=2.2 mm=30 tx=5.5` |
