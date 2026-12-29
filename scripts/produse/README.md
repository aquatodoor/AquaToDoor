# Imaginile produselor

Produsele (`produs.py`) stau pe o stâncă scanată, cu o fotografie adevărată de lac de munte în spate (`decor.py`); dozatoarele, pe fond de studio. Nu rulează la build; rezultatul e în `resurse/randari/`.

1. Într-un dosar gol, numit mai jos `<natura>`: `python scripts/produse/descarca.py` aduce de pe Poly Haven stânca, cerul și încăperea dozatoarelor (parchet, perete, blat, plantă).
2. Fotografia lacului (Lake Sherburne, adresa în `docs/surse-imagini.md`) se salvează ca `<natura>/foto/lac.png`.
3. `NATURA=<natura> BLENDER=<blender.exe> npm run produse` randează tot; `npm run produse -- produs-bidon --ciorna` una, mică și rapidă.
4. `node scripts/produse/peisaje.mts <originale>` taie fotografiile secțiunilor cu peisaj.

Apoi `node scripts/catalog.mts scrie` pune imaginile noi la produsele din bază.
