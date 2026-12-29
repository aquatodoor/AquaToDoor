# Fotografiile produselor și scena de sus

Produsele (`produs.py`) stau într-un decor natural (`decor.py`): stâncă udă scanată, mușchi, plante, lac de munte cu unde line, stropi mici și inel de lumină. Nu rulează la build; rezultatul e în `resurse/randari/` și `resurse/erou/`.

Se lucrează cu dosarul de la `scripts/peisaje/README.md` (Blender în `blender/`, modele în `ph/`, mediul Python în `py/`), la care se adaugă:

1. `descarca.py` din `scripts/peisaje` aduce și modelele de aici (`namaqualand_boulder_04/05/06`, `shrub_sorrel_01`, `nettle_plant`, `lemon`, `food_lime_01`).
2. `python scripts/produse/fundal.py resurse/peisaje <natura>/viu` face fundalurile din peisajele site-ului.
3. `NATURA=... BLENDER=... npm run produse` randează fotografiile; `--ciorna` le face mici.

Filmul scenei de sus: `produs.py` cu `cadre=0-96-1` și `bord=`, un cadru cu `straturi=1 spp=16` în `.exr`, apoi `straturi.py`.

| Cadru | Film | `bord` |
|---|---|---|
| inalt | `w=960 h=1200` | `0,1,0,.66` |
| lat | `w=1680 h=840` | `0,1,0,.70` |
| panoramic | `w=2304 h=576` | `.40,.94,0,.72` |
