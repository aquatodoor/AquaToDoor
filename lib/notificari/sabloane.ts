/**
 * Textele emailurilor și ale mesajului de pe Telegram. Funcții pure. Culorile
 * vin din config/theme.ts, ca stiluri inline (clienții de email nu știu
 * variabile CSS). Tot ce a scris un om trece prin `scapa`.
 */
import { rute } from "@/config/rute";
import { site } from "@/config/site";
import { ro } from "@/dictionare/ro";
import { ru } from "@/dictionare/ru";
import { localizeaza } from "@/lib/seo/limbi";
import { culoriHex } from "@/lib/culoare";
import { formatLei } from "@/lib/preturi/format";
import { ZILE_REVOCARE } from "@/lib/retur/formular";
import { formatData, formatDataOra } from "@/lib/timp";

export type ComandaNotificata = {
  id: string;
  numar: number;
  cheiePublica: string;
  nume: string;
  telefon: string;
  email: string | null;
  firma: { denumire: string; idno: string; codTva: string | null; adresaJuridica: string | null } | null;
  adresa: { localitate: string; strada: string; detalii: string | null };
  zonaNume: string;
  livrareData: Date;
  livrareInterval: string;
  metodaPlata: keyof typeof ro.comanda.plata;
  linii: { nume: string; cantitate: number; total: number }[];
  reducere: number;
  costLivrare: number;
  garantii: number;
  total: number;
  esteTest: boolean;
  /** Limba în care a comandat clientul. */
  limba?: string | null;
};

const scapa = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lei = (bani: number) => `${formatLei(bani)} ${ro.componente.moneda}`;
const t = ro.email;

/** Ce e de plătit, rând cu rând. */
function sume(c: ComandaNotificata, dict: typeof ro = ro): [string, string][] {
  const t = dict.email;
  const lei = (bani: number) => `${formatLei(bani)} ${dict.componente.moneda}`;
  return [
    ...c.linii.map((l): [string, string] => [`${l.cantitate} × ${l.nume}`, lei(l.total)]),
    ...(c.reducere ? [[t.reducere, `−${lei(c.reducere)}`] as [string, string]] : []),
    ...(c.garantii ? [[t.garantie, lei(c.garantii)] as [string, string]] : []),
    [t.livrare, c.costLivrare ? lei(c.costLivrare) : t.gratuita],
    [t.total, lei(c.total)],
  ];
}

const cand = (c: ComandaNotificata) => `${formatData(c.livrareData)}, ${c.livrareInterval}`;

function invelis(titlu: string, paragrafe: string[], tabele: [string, string][][], legatura: { text: string; href: string }, limba = "ro") {
  const c = culoriHex();
  const tabel = (randuri: [string, string][]) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border-top:2px solid ${c.ink}">${randuri
      .map(
        ([nume, valoare]) =>
          `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid ${c.linie};vertical-align:top">${scapa(nume)}</td><td style="padding:8px 0;border-bottom:1px solid ${c.linie};text-align:right;vertical-align:top;white-space:pre-line">${scapa(valoare)}</td></tr>`,
      )
      .join("")}</table>`;
  const html = `<!doctype html><html lang="${limba}"><meta charset="utf-8"><body style="margin:0;padding:24px;background:${c.fundal};color:${c.ink};font-family:Arial,sans-serif;font-size:16px;line-height:1.5"><div style="max-width:560px;margin:0 auto;background:${c.suprafata};border-top:6px solid ${c.primary};padding:28px"><h1 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:500;font-size:24px">${scapa(titlu)}</h1>${paragrafe
    .map((p) => `<p style="margin:0 0 12px">${scapa(p)}</p>`)
    .join("")}${tabele.map(tabel).join("")}<p style="margin:0"><a href="${scapa(legatura.href)}" style="color:${c.primary};font-weight:bold">${scapa(legatura.text)}</a></p></div></body></html>`;
  const text = [titlu, "", ...paragrafe, ...tabele.flatMap((r) => ["", ...r.map(([n, v]) => `${n}: ${v}`)]), "", `${legatura.text}: ${legatura.href}`].join("\n");
  return { html, text };
}

/**
 * Confirmarea clientului. Fără numele, adresa sau alt text scris de el: cine
 * pune adresa altcuiva în formular nu poate trimite prin noi ce vrea.
 */
export function emailClient(c: ComandaNotificata, origine: string) {
  const limba = c.limba === "ru" ? "ru" : "ro";
  const dict = limba === "ru" ? ru : ro;
  const t = dict.email;
  const subiect = t.client.subiect.replace("{numar}", String(c.numar));
  return {
    subiect,
    ...invelis(
      subiect,
      [t.client.intro, ...(c.esteTest ? [t.deTest] : [])],
      [
        sume(c, dict),
        [
          [t.cand, `${formatData(c.livrareData, limba)}, ${c.livrareInterval}`],
          [t.unde, c.adresa.localitate],
          [t.plata, dict.comanda.plata[c.metodaPlata].nume],
        ],
      ],
      { text: t.client.vezi, href: `${origine}${localizeaza("/comanda/confirmare", limba)}?c=${c.cheiePublica}` },
      limba,
    ),
  };
}

const adresaIntreaga = (c: ComandaNotificata) => [c.adresa.localitate, c.adresa.strada, c.adresa.detalii].filter(Boolean).join(", ");

export function emailProprietar(c: ComandaNotificata, origine: string) {
  const subiect = `${c.esteTest ? t.prefixTest : ""}${t.proprietar.subiect.replace("{numar}", String(c.numar)).replace("{suma}", lei(c.total))}`;
  const firma = c.firma
    ? [c.firma.denumire, `IDNO ${c.firma.idno}`, c.firma.codTva && `TVA ${c.firma.codTva}`, c.firma.adresaJuridica].filter(Boolean).join(", ")
    : null;
  return {
    subiect,
    ...invelis(
      subiect,
      [t.proprietar.intro],
      [
        [
          [t.nume, c.nume],
          [t.telefon, c.telefon],
          ...(c.email ? [[t.email, c.email] as [string, string]] : []),
          ...(firma ? [[t.firma, firma] as [string, string]] : []),
          [t.unde, adresaIntreaga(c)],
          [t.zona, c.zonaNume],
          [t.cand, cand(c)],
          [t.plata, ro.comanda.plata[c.metodaPlata].nume],
        ],
        sume(c),
      ],
      { text: t.proprietar.vezi, href: `${origine}/panou/comenzi/${c.id}` },
    ),
  };
}

/** Scurt: strada și restul datelor stau în panou. */
export function telegramComanda(c: ComandaNotificata, origine: string) {
  return [
    `${c.esteTest ? t.prefixTest : ""}${t.proprietar.subiect.replace("{numar}", String(c.numar)).replace("{suma}", lei(c.total))}`,
    `${c.nume}, ${c.telefon}${c.firma ? `, ${c.firma.denumire}` : ""}`,
    `${c.adresa.localitate}, ${cand(c)}`,
    ...c.linii.map((l) => `${l.cantitate} × ${l.nume}`),
    `${origine}/panou/comenzi/${c.id}`,
  ].join("\n");
}

/** „Comandă într-un click”: numai nume, telefon și textul compus de server. */
export function cerereProprietar(cerere: { nume: string; contact: string; mesaj: string }, origine: string) {
  const subiect = t.cerere.subiect.replace("{telefon}", () => cerere.contact);
  return {
    subiect,
    ...invelis(
      subiect,
      [cerere.mesaj],
      [
        [
          [t.nume, cerere.nume],
          [t.telefon, cerere.contact],
        ],
      ],
      { text: t.cerere.vezi, href: `${origine}/panou/mesaje` },
    ),
  };
}

/** Mesajul de pe /contact, cu rândurile lui. */
export function mesajProprietar(m: { nume: string; contact: string; mesaj: string }, origine: string) {
  const subiect = t.mesajContact.subiect.replace("{contact}", () => m.contact);
  return {
    subiect,
    ...invelis(
      subiect,
      [],
      [
        [
          [t.nume, m.nume],
          [t.mesajContact.contact, m.contact],
          [t.mesajContact.mesaj, m.mesaj],
        ],
      ],
      { text: t.cerere.vezi, href: `${origine}/panou/mesaje` },
    ),
  };
}

export type CerereOfertaNotificata = {
  id: string;
  companie: string;
  idno: string | null;
  persoana: string;
  telefon: string;
  email: string | null;
  angajati: number | null;
  mesaj: string | null;
  esteTest: boolean;
};

const subiectOferta = (c: CerereOfertaNotificata) =>
  `${c.esteTest ? t.prefixTest : ""}${t.oferta.subiect.replace("{telefon}", () => c.telefon)}`;

export function cerereOfertaProprietar(c: CerereOfertaNotificata, origine: string) {
  const subiect = subiectOferta(c);
  const randuri: [string, string | null][] = [
    [t.firma, c.companie],
    ["IDNO", c.idno],
    [t.oferta.persoana, c.persoana],
    [t.telefon, c.telefon],
    [t.email, c.email],
    [t.oferta.angajati, c.angajati === null ? null : String(c.angajati)],
    [t.oferta.mesaj, c.mesaj],
  ];
  return {
    subiect,
    ...invelis(subiect, [t.oferta.intro], [randuri.filter((r): r is [string, string] => r[1] !== null)], {
      text: t.oferta.vezi,
      href: `${origine}/panou/cereri-oferta/${c.id}`,
    }),
  };
}

/** Scurt: restul datelor stă în panou. */
export function telegramCerereOferta(c: CerereOfertaNotificata, origine: string) {
  return [subiectOferta(c), `${c.companie}, ${c.persoana}`, `${origine}/panou/cereri-oferta/${c.id}`].join("\n");
}

export type ReturNotificat = {
  id: string;
  tip: "revocare" | "deteriorat";
  comandaNumar: number;
  nume: string;
  telefon: string;
  email: string;
  motiv: string;
  creatLa: Date;
  esteTest: boolean;
};

const numarRetur = (text: string, r: ReturNotificat) => text.replace("{numar}", String(r.comandaNumar));

/**
 * Confirmarea de primire. Pleacă la o adresă scrisă în formular, deci nu repetă
 * niciun text liber de acolo.
 */
export function returClient(r: ReturNotificat) {
  const subiect = numarRetur(t.retur.client, r);
  return {
    subiect,
    ...invelis(
      subiect,
      [t.retur.primita.replace("{data}", () => formatDataOra(r.creatLa)), t.retur.pasi[r.tip].replace("{zile}", String(ZILE_REVOCARE))],
      [],
      { text: t.retur.vezi, href: `https://${site.domeniu.principal}${rute.livrare.cale}` },
    ),
  };
}

export function returProprietar(r: ReturNotificat, origine: string) {
  const subiect = `${r.esteTest ? t.prefixTest : ""}${numarRetur(t.retur.proprietar, r)}`;
  const randuri: [string, string][] = [
    [t.nume, r.nume],
    [t.telefon, r.telefon],
    [t.email, r.email],
    [t.retur.cerere, r.motiv],
  ];
  return {
    subiect,
    ...invelis(subiect, [], [randuri], {
      text: t.retur.deschide,
      href: `${origine}/panou/retururi/${r.id}`,
    }),
  };
}
