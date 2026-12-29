/**
 * Titlul și descrierea fiecărui fel de pagină, când nu sunt scrise în panou. O
 * singură sursă pentru metadata paginilor, pentru refuzul dublurilor și pentru
 * previzualizarea din panou.
 */
import type { IdRuta } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { formatLei, formatLitri, formatMarime, pretPeLitru } from "@/lib/preturi/format";
import { cuBrand } from "@/lib/seo/nume";
import { compuneDescriere, compuneTitlu, curata, descriere, taie, titlu } from "@/lib/seo/text";

export type TextSeo = { titlu: string; descriere: string };

/** `{cheie}` din șablon; valorile se pun ca atare, și când conțin `$&`. */
export const pune = (text: string, valori: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (tot, cheie: string) => valori[cheie] ?? tot);

/** Textul scris în panou are prioritate, câmp cu câmp. */
export const efectiv = (seo: { titlu?: string | null; descriere?: string | null } | null | undefined, compus: TextSeo): TextSeo => ({
  titlu: seo?.titlu || compus.titlu,
  descriere: seo?.descriere || compus.descriere,
});

/** `9 L`, `12 × 0,5 L` sau `50 buc.`. */
export const cantitate = (volumMl: number, unitati: number, dict: Dictionar) => formatMarime(volumMl, unitati, dict.componente.card);

/** Ce lipsește din nume ca să se vadă cât se cumpără; gol când numele spune deja. */
export function lipsaCantitate(nume: string, volumMl: number, unitati: number, dict: Dictionar) {
  const litri = formatLitri(volumMl).replace(",", "[.,]");
  const volum = new RegExp(`(?<![\\d.,])(${litri}\\s*(l|litri|litru)|${volumMl}\\s*ml)(?![\\p{L}\\d])`, "iu");
  if (volumMl > 0 && !volum.test(nume)) return cantitate(volumMl, unitati, dict);
  const bucati = new RegExp(
    `(?<![\\d.,])${unitati}\\s*(×|x(?!\\p{L})|buc|sticle|bidoane)|(pachet|bax|set) (de )?${unitati}(?!\\d)`,
    "iu",
  );
  return unitati <= 1 || bucati.test(nume) ? "" : pune(dict.seo.pachet, { n: String(unitati) });
}

/** Numele cu volumul și numărul de bucăți, care rămân oricât ar fi tăiat numele. */
export function numeCuCantitate(nume: string, volumMl: number, unitati: number, dict: Dictionar, maxim: number) {
  const curat = curata(nume);
  const lipsa = lipsaCantitate(curat, volumMl, unitati, dict);
  const complet = lipsa ? `${curat}, ${lipsa}` : curat;
  if (complet.length <= maxim) return complet;
  const intreaga = cantitate(volumMl, unitati, dict);
  const scurt = taie(curat, maxim - intreaga.length - 2);
  // tăierea poate lua cantitatea din nume: atunci se pune întreagă la sfârșit
  return lipsaCantitate(scurt, volumMl, unitati, dict) ? `${scurt}, ${intreaga}` : scurt;
}

export function textProdus(
  p: { nume: string; volumMl: number; unitati: number; pret: number; rezumat: string },
  dict: Dictionar,
): TextSeo {
  const { adaosTitlu, propozitii } = dict.seo;
  const produs = p.pret <= 0 ? dict.seo.produsLaCerere : p.volumMl > 0 ? dict.seo.produs : dict.seo.produsFaraLitri;
  const valori = { pret: formatLei(p.pret), peLitru: formatLei(pretPeLitru(p.pret, p.volumMl, p.unitati)) };
  const numeLa = (maxim: number) => numeCuCantitate(p.nume, p.volumMl, p.unitati, dict, maxim);
  // numele se scurtează cât să încapă și restul primei propoziții
  const nume = numeLa(descriere.maxim - pune(produs, { ...valori, nume: "" }).length);
  return {
    titlu: cuBrand(compuneTitlu(numeLa(titlu.maxim), [adaosTitlu.pretLivrare, adaosTitlu.moldova])),
    descriere: compuneDescriere(pune(produs, { ...valori, nume }), [p.rezumat, ...propozitii]),
  };
}

export function textCategorie(c: { nume: string; introducere: string }, dict: Dictionar): TextSeo {
  const { adaosTitlu, propozitii, categorie } = dict.seo;
  return {
    titlu: cuBrand(compuneTitlu(c.nume, [adaosTitlu.pretLivrare, adaosTitlu.domiciliu, adaosTitlu.moldova])),
    descriere: compuneDescriere(c.introducere || pune(categorie, { nume: c.nume }), propozitii),
  };
}

export function textOferta(
  o: { nume: string; include: string[]; pret: number | null; pretFaraOferta: number | null; incheiata: boolean; rezumat: string; pretPentru?: string | null },
  dict: Dictionar,
): TextSeo {
  const { adaosTitlu, propozitii, oferta, ofertaPret, ofertaIncheiata } = dict.seo;
  const pret = o.incheiata
    ? ofertaIncheiata
    : o.pret !== null && o.pretFaraOferta !== null && !o.pretPentru
      ? pune(ofertaPret, { pret: formatLei(o.pret), lista: formatLei(o.pretFaraOferta) })
      : "";
  return {
    titlu: cuBrand(compuneTitlu(o.nume, [adaosTitlu.oferta, adaosTitlu.moldova])),
    descriere: compuneDescriere(pune(oferta, { nume: o.nume, include: o.include.join(", ") }), [pret, o.rezumat, ...propozitii]),
  };
}

export function textArticol(a: { titlu: string; rezumat: string }, dict: Dictionar): TextSeo {
  const { adaosTitlu, propozitii, articol } = dict.seo;
  const rezumat = a.rezumat.length >= 120 ? a.rezumat : `${a.titlu}: ${a.rezumat}`;
  return {
    titlu: cuBrand(compuneTitlu(a.titlu, [adaosTitlu.blog, adaosTitlu.moldova])),
    descriere: compuneDescriere(rezumat, [articol, ...propozitii]),
  };
}

export function textCategorieBlog(c: { nume: string; introducere: string }, dict: Dictionar): TextSeo {
  const { adaosTitlu, propozitii, categorieBlog } = dict.seo;
  return {
    titlu: cuBrand(compuneTitlu(c.nume, [adaosTitlu.articole, adaosTitlu.moldova])),
    descriere: compuneDescriere(c.introducere.length >= 120 ? c.introducere : pune(categorieBlog, { nume: c.nume }), [
      c.introducere,
      ...propozitii,
    ]),
  };
}

/** Paginile cu adresă fixă au textele în dicționar. */
export function textRuta(id: keyof Dictionar["seo"]["pagini"] & IdRuta, dict: Dictionar): TextSeo {
  const { titlu, descriere } = dict.seo.pagini[id];
  return { titlu: cuBrand(titlu), descriere };
}
