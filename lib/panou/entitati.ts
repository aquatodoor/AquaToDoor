/**
 * Ce se poate adăuga și modifica din panou: câmpurile fiecărei secțiuni și cine
 * are voie. Citirea și scrierea în baza de date sunt în lib/date/panou.ts.
 */
import { sectiuniGenerice } from "../../config/rute.ts";
import { panou as t } from "../../dictionare/panou.ts";
import { drept, type Rol } from "../roluri.ts";
import type { Camp, SectiuneFormular } from "./tipuri.ts";

export { sectiuniGenerice };

export type IdSectiune = (typeof sectiuniGenerice)[number];

export const esteSectiune = (id: string): id is IdSectiune => (sectiuniGenerice as readonly string[]).includes(id);

export type Entitate = {
  vede: readonly Rol[];
  /** Cine poate trimite formularul. */
  scrie: readonly Rol[];
  /** Cine scrie un câmp fără `scriu` propriu; implicit, cei din `scrie`. */
  scrieImplicit?: readonly Rol[];
  creeaza: readonly Rol[];
  sterge: readonly Rol[];
  sectiuni: SectiuneFormular[];
};

const text = (nume: string, eticheta: string, extra: Partial<Camp> = {}) => ({ tip: "text", nume, eticheta, ...extra }) as Camp;
const lung = (nume: string, eticheta: string, extra: Partial<Camp> = {}) => ({ tip: "textLung", nume, eticheta, ...extra }) as Camp;
const intreg = (nume: string, eticheta: string, extra: Partial<Camp> = {}) =>
  ({ tip: "intreg", nume, eticheta, scurt: true, ...extra }) as Camp;
const bani = (nume: string, eticheta: string, extra: Partial<Camp> = {}) => ({ tip: "bani", nume, eticheta, scurt: true, ...extra }) as Camp;
const bifa = (nume: string, eticheta: string, extra: Partial<Camp> = {}) => ({ tip: "bifa", nume, eticheta, ...extra }) as Camp;

const nume = text("nume", t.campuri.nume, { obligatoriu: true });
const slug = (prefix: string, sursa = "nume"): Camp => ({
  tip: "slug",
  nume: "slug",
  sursa,
  prefix,
  eticheta: t.campuri.slug,
  ajutor: t.campuri.slugAjutor,
  obligatoriu: true,
});
const publicat = bifa("publicat", t.campuri.publicat);
/**
 * Ce hotărăște prețul pe care îl plătește clientul sau ce primește pe el, inclusiv
 * dacă și când se aplică o ofertă: numai administratorul.
 */
const dePret = { scriu: [...drept.preturi] };
const esteTest = bifa("esteTest", t.campuri.esteTest);
const ordine = intreg("ordine", t.campuri.ordine, { ajutor: t.campuri.ordineAjutor, implicit: 0 } as Partial<Camp>);

const seo = (prefix: string, campNume = "nume", campDescriere = "rezumat"): SectiuneFormular => ({
  titlu: t.sectiuniFormular.seo,
  campuri: [{ tip: "seo", nume: "seo", eticheta: t.sectiuniFormular.seo, prefix, campNume, campDescriere }],
});

const intrebari: Camp = {
  tip: "lista",
  nume: "intrebari",
  eticheta: t.campuri.intrebari,
  campuri: [
    text("intrebare", t.campuri.intrebare, { obligatoriu: true }),
    lung("raspuns", t.campuri.raspuns, { obligatoriu: true }),
  ],
};

/**
 * Traducerea în rusă. Apare pe /ru numai publicată și cu câmpurile completate
 * (lib/date/traducere.ts); ce lipsește nu se înlocuiește cu textul românesc.
 */
const inRusa = (campuri: Camp[]): SectiuneFormular => ({
  titlu: t.rusa.titlu,
  ajutor: t.rusa.ajutor,
  campuri: [{ tip: "grup", nume: "ru", eticheta: t.rusa.titlu, campuri: [bifa("publicat", t.rusa.publicat), ...campuri] }],
});

const alegereProdus = (extra: Partial<Camp> = {}): Camp =>
  ({ tip: "alegere", nume: "produsId", eticheta: t.produs.produs, optiuni: "produse", obligatoriu: true, scurt: true, ...extra }) as Camp;

const optiuni = (obiect: Record<string, string>) => Object.entries(obiect).map(([valoare, eticheta]) => ({ valoare, eticheta }));

/** Catalogul: textele le scrie și editorul, prețurile numai administratorul. */
const catalog = { vede: drept.catalogVede, scrie: drept.texte };
const vanzare = { vede: drept.vanzare, scrie: drept.vanzare, creeaza: drept.vanzare, sterge: drept.preturi };
const continut = { vede: drept.continut, scrie: drept.continut, creeaza: drept.continut, sterge: drept.continut };

/** Paginile de listare își au textele în cod: din panou primesc numai titlul și descrierea din Google. */
const listari = ["acasa", "produse", "oferte", "blog"];
const cuText = {
  arataDaca: { camp: "slug", valori: ["", ...Object.keys(t.pagina.pagini).filter((slug) => !listari.includes(slug))] },
};

const cerere = (campuri: Camp[] = []): Entitate => ({
  vede: drept.vanzare,
  scrie: drept.vanzare,
  creeaza: [],
  sterge: drept.preturi,
  sectiuni: [
    {
      titlu: t.comun.stare,
      campuri: [
        { tip: "alegere", nume: "stare", eticheta: t.comun.stare, optiuni: optiuni(t.cereri.stari), obligatoriu: true },
        ...campuri,
      ],
    },
  ],
});

export const entitati: Record<IdSectiune, Entitate> = {
  produse: {
    ...catalog,
    // operatorul intră în formular numai pentru stoc
    scrie: ["ADMINISTRATOR", "EDITOR", "OPERATOR"],
    scrieImplicit: drept.texte,
    creeaza: drept.preturi,
    sterge: drept.preturi,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [
          nume,
          slug("/produs/"),
          { tip: "alegere", nume: "categorieId", eticheta: t.produs.categorie, optiuni: "categorii", obligatoriu: true, scurt: true },
          { tip: "alegere", nume: "tip", eticheta: t.produs.tip, optiuni: optiuni(t.produs.tipuri), implicit: "SIMPLU", obligatoriu: true, scurt: true, ...dePret },
          intreg("volumMl", t.produs.volumMl, { obligatoriu: true, ajutor: t.produs.volumAjutor, min: 0, ...dePret } as Partial<Camp>),
          intreg("unitati", t.produs.unitati, { implicit: 1, min: 1, ...dePret } as Partial<Camp>),
          text("sku", t.produs.sku, { ajutor: t.produs.skuAjutor, scurt: true, faraSpatii: true } as Partial<Camp>),
          bifa("carbogazoasa", t.produs.carbogazoasa),
          publicat,
          bifa("popular", t.produs.popular),
          esteTest,
        ],
      },
      {
        titlu: t.sectiuniFormular.pret,
        campuri: [
          bani("pret", t.produs.pret, { obligatoriu: true, ajutor: t.produs.pretAjutor, scriu: [...drept.preturi] }),
          bani("garantie", t.produs.garantie, { scriu: [...drept.preturi] }),
          intreg("stoc", t.produs.stoc, { implicit: 0, scriu: [...drept.stoc], arataDaca: { camp: "tip", valori: ["SIMPLU"] } } as Partial<Camp>),
          intreg("pragStocMic", t.produs.pragStocMic, { implicit: 0, scriu: [...drept.stoc], arataDaca: { camp: "tip", valori: ["SIMPLU"] } } as Partial<Camp>),
          {
            tip: "lista",
            nume: "componente",
            eticheta: t.produs.componente,
            scriu: [...drept.preturi],
            arataDaca: { camp: "tip", valori: ["PACHET"] },
            campuri: [alegereProdus(), intreg("cantitate", t.produs.cantitate, { implicit: 1, min: 1, obligatoriu: true } as Partial<Camp>)],
          },
          {
            tip: "lista",
            nume: "reduceriCantitate",
            eticheta: t.produs.reduceri,
            scriu: [...drept.preturi],
            campuri: [
              intreg("deLa", t.produs.deLa, { obligatoriu: true, min: 2 } as Partial<Camp>),
              intreg("procent", t.produs.procent, { obligatoriu: true, min: 1, max: 90 } as Partial<Camp>),
            ],
          },
        ],
      },
      {
        titlu: t.sectiuniFormular.imagini,
        campuri: [{ tip: "imagini", nume: "imagini", eticheta: t.campuri.imagini, ajutor: t.campuri.imaginiAjutor, dosar: "produse" }],
      },
      {
        titlu: t.sectiuniFormular.continut,
        campuri: [
          lung("rezumat", t.produs.rezumat, { obligatoriu: true, randuri: 2 } as Partial<Camp>),
          lung("descriere", t.produs.descriere, { obligatoriu: true, randuri: 6 } as Partial<Camp>),
          text("producator", t.produs.producator, { scurt: true }),
          text("sursaApei", t.produs.sursaApei, { scurt: true }),
          text("familie", t.produs.familie, { ajutor: t.produs.familieAjutor }),
          intrebari,
        ],
      },
      {
        titlu: t.sectiuniFormular.compozitie,
        ajutor: t.compozitie.ajutor,
        campuri: [
          {
            tip: "grup",
            nume: "compozitie",
            eticheta: t.sectiuniFormular.compozitie,
            campuri: [
              ...(["calciu", "magneziu", "sodiu", "potasiu", "bicarbonati", "sulfati", "cloruri", "nitrati", "mineralizare"] as const).map(
                (ion): Camp => ({ tip: "numar", nume: ion, eticheta: t.compozitie[ion], scurt: true }),
              ),
              { tip: "numar", nume: "ph", eticheta: t.compozitie.ph, max: 14, scurt: true },
              text("buletinNr", t.compozitie.buletinNr, { scurt: true }),
              { tip: "data", nume: "buletinData", eticheta: t.compozitie.buletinData, scurt: true },
              { tip: "document", nume: "buletinFisier", eticheta: t.compozitie.buletinFisier },
            ],
          },
        ],
      },
      {
        titlu: t.sectiuniFormular.legaturi,
        campuri: [{ tip: "alegeri", nume: "asociateIds", eticheta: t.produs.asociate, optiuni: "produse" }, ordine],
      },
      inRusa([
        text("nume", t.rusa.nume),
        lung("rezumat", t.rusa.rezumat, { randuri: 2 } as Partial<Camp>),
        lung("continut", t.rusa.descriere, { randuri: 6 } as Partial<Camp>),
        intrebari,
      ]),
      seo("/produs/"),
    ],
  },

  categorii: {
    ...catalog,
    creeaza: drept.texte,
    sterge: drept.texte,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [nume, slug("/produse/"), publicat, esteTest, ordine],
      },
      {
        titlu: t.sectiuniFormular.continut,
        campuri: [
          text("h1", t.categorie.h1, { obligatoriu: true }),
          lung("introducere", t.categorie.introducere, { obligatoriu: true, randuri: 3 } as Partial<Camp>),
          lung("textJos", t.categorie.textJos, { randuri: 6 } as Partial<Camp>),
          intrebari,
          { tip: "imagine", nume: "imagine", eticheta: t.campuri.imagine, dosar: "continut" },
        ],
      },
      inRusa([
        text("nume", t.rusa.nume),
        lung("rezumat", t.rusa.introducere, { randuri: 3 } as Partial<Camp>),
        lung("continut", t.rusa.textJos, { randuri: 6 } as Partial<Camp>),
        intrebari,
      ]),
      seo("/produse/", "nume", "introducere"),
    ],
  },

  oferte: {
    ...catalog,
    creeaza: drept.preturi,
    sterge: drept.preturi,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        // publicarea unei oferte pornește o reducere, deci nu e un simplu text
        campuri: [nume, slug("/oferte/"), bifa("publicat", t.campuri.publicat, dePret), esteTest],
      },
      {
        titlu: t.sectiuniFormular.oferta,
        campuri: [
          { tip: "alegere", nume: "tip", eticheta: t.oferta.tip, optiuni: optiuni(t.oferta.tipuri), implicit: "PRET_PACHET", obligatoriu: true, scriu: [...drept.preturi] },
          intreg("procent", t.oferta.procent, { obligatoriu: true, min: 1, max: 90, scriu: [...drept.preturi], arataDaca: { camp: "tip", valori: ["PROCENT"] } } as Partial<Camp>),
          bani("sumaBucata", t.oferta.sumaBucata, { obligatoriu: true, scriu: [...drept.preturi], arataDaca: { camp: "tip", valori: ["SUMA_FIXA"] } }),
          bani("pretPachet", t.oferta.pretPachet, { obligatoriu: true, scriu: [...drept.preturi], arataDaca: { camp: "tip", valori: ["PRET_PACHET"] } }),
          intreg("cumperi", t.oferta.cumperi, { obligatoriu: true, min: 1, scriu: [...drept.preturi], arataDaca: { camp: "tip", valori: ["CUMPERI_X_PRIMESTI_Y"] } } as Partial<Camp>),
          intreg("primesti", t.oferta.primesti, { obligatoriu: true, min: 1, scriu: [...drept.preturi], arataDaca: { camp: "tip", valori: ["CUMPERI_X_PRIMESTI_Y"] } } as Partial<Camp>),
          {
            tip: "lista",
            nume: "produse",
            eticheta: t.oferta.produse,
            ajutor: t.oferta.produseAjutor,
            obligatoriu: true,
            scriu: [...drept.preturi],
            campuri: [alegereProdus(), intreg("cantitate", t.produs.cantitate, { implicit: 1, min: 1, obligatoriu: true } as Partial<Camp>)],
          },
        ],
      },
      {
        titlu: t.sectiuniFormular.perioada,
        campuri: [
          { tip: "dataOra", nume: "incepeLa", eticheta: t.oferta.incepeLa, obligatoriu: true, scurt: true, ...dePret },
          { tip: "dataOra", nume: "seTerminaLa", eticheta: t.oferta.seTerminaLa, ajutor: t.oferta.seTerminaAjutor, scurt: true, ...dePret },
          bifa("recurenta", t.oferta.recurenta),
          bifa("retrasa", t.oferta.retrasa, { ajutor: t.oferta.retrasaAjutor, ...dePret }),
          text("inlocuitor", t.oferta.inlocuitor, { arataDaca: { camp: "retrasa", valori: ["true"] }, ...dePret }),
        ],
      },
      {
        titlu: t.sectiuniFormular.continut,
        campuri: [
          lung("rezumat", t.oferta.rezumat, { obligatoriu: true, randuri: 2 } as Partial<Camp>),
          lung("continut", t.oferta.continut, { obligatoriu: true, randuri: 6 } as Partial<Camp>),
          lung("conditii", t.oferta.conditii, { obligatoriu: true, randuri: 3 } as Partial<Camp>),
          { tip: "imagine", nume: "imagine", eticheta: t.campuri.imagine, dosar: "oferte" },
          ordine,
        ],
      },
      inRusa([
        text("nume", t.rusa.nume),
        lung("rezumat", t.rusa.rezumat, { randuri: 2 } as Partial<Camp>),
        lung("continut", t.rusa.continut, { randuri: 6 } as Partial<Camp>),
        lung("conditii", t.rusa.conditii, { randuri: 3 } as Partial<Camp>),
      ]),
      seo("/oferte/"),
    ],
  },

  bannere: {
    ...catalog,
    creeaza: drept.texte,
    sterge: drept.texte,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [
          { tip: "alegere", nume: "pozitie", eticheta: t.banner.pozitie, optiuni: optiuni(t.banner.pozitii), implicit: "acasa-principal", obligatoriu: true },
          text("titlu", t.banner.titlu, { obligatoriu: true }),
          lung("text", t.banner.text, { randuri: 2 } as Partial<Camp>),
          text("buton", t.banner.buton, { obligatoriu: true, scurt: true }),
          text("catre", t.banner.catre, { obligatoriu: true, ajutor: t.banner.catreAjutor, scurt: true }),
          { tip: "alegere", nume: "ofertaId", eticheta: t.banner.oferta, optiuni: "oferte" },
          publicat,
          esteTest,
          ordine,
        ],
      },
      {
        titlu: t.sectiuniFormular.imagini,
        campuri: [
          { tip: "imagine", nume: "imagineDesktop", eticheta: t.banner.imagineDesktop, ajutor: t.banner.imagineDesktopAjutor, dosar: "bannere", obligatoriu: true },
          { tip: "imagine", nume: "imagineMobil", eticheta: t.banner.imagineMobil, ajutor: t.banner.imagineMobilAjutor, dosar: "bannere", obligatoriu: true },
        ],
      },
      {
        titlu: t.sectiuniFormular.perioada,
        campuri: [
          { tip: "dataOra", nume: "incepeLa", eticheta: t.banner.incepeLa, obligatoriu: true, scurt: true },
          { tip: "dataOra", nume: "seTerminaLa", eticheta: t.banner.seTerminaLa, scurt: true },
        ],
      },
      inRusa([text("nume", t.rusa.titluBanner), lung("rezumat", t.rusa.textBanner, { randuri: 2 } as Partial<Camp>), text("continut", t.rusa.buton)]),
    ],
  },

  zone: {
    vede: drept.administrare,
    scrie: drept.administrare,
    creeaza: drept.administrare,
    sterge: drept.administrare,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [
          text("nume", t.zona.nume, { obligatoriu: true }),
          { tip: "textLista", nume: "localitati", eticheta: t.zona.localitati, ajutor: t.campuri.peRand, obligatoriu: true },
          bifa("activa", t.zona.activa, { implicit: true } as Partial<Camp>),
          bifa("implicita", t.zona.implicita),
          esteTest,
          ordine,
        ],
      },
      {
        titlu: t.sectiuniFormular.livrare,
        campuri: [
          bani("cost", t.zona.cost, { obligatoriu: true }),
          bani("pragGratuit", t.zona.pragGratuit, { ajutor: t.zona.pragAjutor }),
          bani("comandaMinima", t.zona.comandaMinima),
          text("termen", t.zona.termen, { obligatoriu: true, ajutor: t.zona.termenAjutor, scurt: true }),
          text("numeRu", t.rusa.zonaNume, { scurt: true }),
          text("termenRu", t.rusa.zonaTermen, { scurt: true }),
          {
            tip: "lista",
            nume: "intervale",
            eticheta: t.zona.intervale,
            obligatoriu: true,
            campuri: [
              { tip: "zile", nume: "zile", eticheta: t.zona.zile, obligatoriu: true },
              text("deLa", t.zona.deLa, { obligatoriu: true, scurt: true }),
              text("panaLa", t.zona.panaLa, { obligatoriu: true, scurt: true }),
              intreg("capacitate", t.zona.capacitate, { min: 1 } as Partial<Camp>),
            ],
          },
        ],
      },
    ],
  },

  companii: {
    ...vanzare,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [
          text("denumire", t.companie.denumire, { obligatoriu: true }),
          text("idno", t.companie.idno, { obligatoriu: true, scurt: true }),
          text("codTva", t.companie.codTva, { scurt: true }),
          text("adresaJuridica", t.companie.adresaJuridica),
          esteTest,
        ],
      },
      {
        titlu: t.sectiuniFormular.contract,
        campuri: [
          intreg("reducereProcent", t.companie.reducere, { implicit: 0, max: 90, scriu: [...drept.preturi] } as Partial<Camp>),
          intreg("termenPlataZile", t.companie.termenPlata, { implicit: 0 } as Partial<Camp>),
          text("contractNr", t.companie.contractNr),
          {
            tip: "lista",
            nume: "preturiNegociate",
            eticheta: t.companie.preturi,
            scriu: [...drept.preturi],
            campuri: [alegereProdus(), bani("pret", t.companie.pret, { obligatoriu: true })],
          },
        ],
      },
    ],
  },

  clienti: {
    ...vanzare,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [
          nume,
          text("telefon", t.client.telefon, { obligatoriu: true, scurt: true }),
          text("email", t.client.email, { scurt: true }),
          { tip: "alegere", nume: "companieId", eticheta: t.client.companie, optiuni: "companii" },
          bifa("acordMarketing", t.client.acordMarketing),
          esteTest,
        ],
      },
      {
        titlu: t.sectiuniFormular.adrese,
        campuri: [
          {
            tip: "lista",
            nume: "adrese",
            eticheta: t.client.adrese,
            campuri: [
              text("localitate", t.client.localitate, { obligatoriu: true, scurt: true }),
              text("strada", t.client.strada, { obligatoriu: true, scurt: true }),
              ...(["bloc", "scara", "etaj", "apartament", "interfon"] as const).map((c) => text(c, t.client[c], { scurt: true })),
              text("detalii", t.client.detalii),
            ],
          },
        ],
      },
    ],
  },

  articole: {
    ...continut,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [
          text("titlu", t.articol.titlu, { obligatoriu: true }),
          slug("/blog/", "titlu"),
          { tip: "alegere", nume: "stare", eticheta: t.articol.stare, optiuni: optiuni(t.articol.stari), implicit: "CIORNA", obligatoriu: true },
          { tip: "alegere", nume: "autorId", eticheta: t.articol.autor, optiuni: "autori", obligatoriu: true, scurt: true },
          { tip: "alegere", nume: "categorieId", eticheta: t.articol.categorie, optiuni: "categoriiBlog", obligatoriu: true, scurt: true },
          esteTest,
        ],
      },
      {
        titlu: t.sectiuniFormular.continut,
        campuri: [
          lung("rezumat", t.articol.rezumat, { obligatoriu: true, randuri: 2 } as Partial<Camp>),
          lung("continut", t.articol.continut, { obligatoriu: true, randuri: 16, ajutor: t.articol.continutAjutor } as Partial<Camp>),
          { tip: "imagine", nume: "imagine", eticheta: t.campuri.imagine, dosar: "continut" },
          { tip: "textLista", nume: "surse", eticheta: t.articol.surse, ajutor: t.campuri.peRand },
          { tip: "alegeri", nume: "produseIds", eticheta: t.articol.produse, optiuni: "produse" },
        ],
      },
      inRusa([
        text("nume", t.rusa.nume),
        lung("rezumat", t.rusa.rezumat, { randuri: 2 } as Partial<Camp>),
        lung("continut", t.rusa.continut, { randuri: 16 } as Partial<Camp>),
      ]),
      seo("/blog/", "titlu"),
    ],
  },

  "categorii-articole": {
    ...continut,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [
          nume,
          slug("/blog/categorie/"),
          lung("introducere", t.categorie.introducere, { obligatoriu: true, randuri: 3 } as Partial<Camp>),
          esteTest,
        ],
      },
      inRusa([text("nume", t.rusa.nume), lung("rezumat", t.rusa.introducere, { randuri: 3 } as Partial<Camp>)]),
      seo("/blog/categorie/", "nume", "introducere"),
    ],
  },

  autori: {
    ...continut,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.general,
        campuri: [
          nume,
          slug("/autor/"),
          text("functie", t.autor.functie),
          lung("biografie", t.autor.biografie),
          { tip: "imagine", nume: "imagine", eticheta: t.autor.imagine, dosar: "continut" },
          esteTest,
        ],
      },
    ],
  },

  pagini: {
    ...continut,
    // „slug” gol: înainte de a alege pagina se văd toate câmpurile
    sectiuni: [
      {
        titlu: t.sectiuniFormular.continut,
        campuri: [
          { tip: "alegere", nume: "slug", eticheta: t.pagina.slug, optiuni: optiuni(t.pagina.pagini), obligatoriu: true, doarLaCreare: true },
          text("titlu", t.pagina.titlu, { obligatoriu: true, ...cuText }),
          lung("continut", t.pagina.continut, { randuri: 16, ...cuText } as Partial<Camp>),
          { ...intrebari, ...cuText },
          esteTest,
        ],
      },
      inRusa([intrebari]),
      seo("/", "titlu", "titlu"),
    ],
  },

  redirecturi: {
    ...continut,
    sectiuni: [
      {
        titlu: t.sectiuniFormular.detalii,
        campuri: [
          text("deLa", t.redirect.deLa, { obligatoriu: true }),
          text("catre", t.redirect.catre, { obligatoriu: true }),
        ],
      },
    ],
  },

  "cereri-oferta": cerere(),
  mesaje: cerere(),
  retururi: cerere(),
};

/** Toate câmpurile unei secțiuni, într-o singură listă. */
export const campurile = (id: IdSectiune): Camp[] => entitati[id].sectiuni.flatMap((s) => s.campuri);
