/**
 * Valorile din formular (texte) devin datele din baza de date și invers.
 * Validarea se face cu Zod, pe server, pornind de la aceeași descriere ca
 * formularul.
 */
import { z } from "zod";
import { panou } from "../../dictionare/panou.ts";
import { citesteLei, leiPentruCamp } from "../preturi/format.ts";
import { tiparSlug } from "../../config/rute.ts";
import { dinLocal, pentruCampData, pentruCampDataOra } from "../timp.ts";
import { esteVizibil, valoareGoala, type Camp, type Imagine, type Valori } from "./tipuri.ts";

const t = panou.validare;
const cu = (text: string, n: number) => text.replace("{n}", String(n));

function eroare(ctx: z.RefinementCtx, mesaj: string): never {
  ctx.addIssue({ code: "custom", message: mesaj });
  return z.NEVER;
}

const sir = z.string().max(100_000).catch("");

const imagine = z
  .object({
    cheie: z.string().regex(/^[a-z]+\/[a-z0-9-]+\.webp$/),
    latime: z.number().int().positive(),
    inaltime: z.number().int().positive(),
    alt: z.string().trim().max(300).catch(""),
    altRu: z.string().nullish(),
    provizorie: z.boolean().catch(false),
  })
  .transform((i) => ({ ...i, altRu: i.altRu ?? null }));

function numarDin(text: string, ctx: z.RefinementCtx, intreg: boolean, min?: number, max?: number) {
  const curat = text.trim().replace(",", ".");
  if (!(intreg ? /^-?\d{1,9}$/ : /^-?\d{1,9}(\.\d+)?$/).test(curat)) return eroare(ctx, intreg ? t.intreg : t.numar);
  const n = Number(curat);
  if (min !== undefined && n < min) return eroare(ctx, cu(t.minim, min));
  if (max !== undefined && n > max) return eroare(ctx, cu(t.maxim, max));
  return n;
}

/** Schema unui câmp: primește valoarea din formular, dă valoarea de salvat. */
function schemaCamp(camp: Camp): z.ZodType {
  const gol = (v: string) => v.trim() === "";
  const text = (converteste: (v: string, ctx: z.RefinementCtx) => unknown, faraValoare: unknown = null) =>
    sir.transform((v, ctx) => {
      if (!gol(v)) return converteste(v.trim(), ctx);
      return camp.obligatoriu ? eroare(ctx, t.obligatoriu) : faraValoare;
    });

  switch (camp.tip) {
    case "text":
    case "textLung": {
      const maxim = camp.tip === "text" ? (camp.maxim ?? 300) : 100_000;
      return text((v, ctx) => {
        if (v.length > maxim) return eroare(ctx, cu(t.preaLung, maxim));
        if (camp.tip === "text" && camp.faraSpatii && /\s/.test(v)) return eroare(ctx, t.faraSpatii);
        return v.replace(/\r\n/g, "\n");
      });
    }
    case "slug":
      return text((v, ctx) => (tiparSlug.test(v) ? v : eroare(ctx, t.slug)));
    case "bani":
      return text((v, ctx) => citesteLei(v) ?? eroare(ctx, t.bani));
    case "intreg":
      return text((v, ctx) => numarDin(v, ctx, true, camp.min ?? 0, camp.max), camp.implicit ?? null);
    case "numar":
      return text((v, ctx) => numarDin(v, ctx, false, camp.min ?? 0, camp.max));
    case "dataOra":
    case "data":
      return text((v, ctx) => dinLocal(v) ?? eroare(ctx, t.data));
    case "alegere":
      return text((v, ctx) => {
        // opțiunile din baza de date se verifică la salvare, unde sunt cunoscute
        if (Array.isArray(camp.optiuni) && !camp.optiuni.some((o) => o.valoare === v)) return eroare(ctx, t.alegere);
        return v;
      });
    case "bifa":
      return z.boolean().catch(false);
    case "alegeri":
      return z.array(z.string()).catch([]);
    case "textLista":
      return sir.transform((v, ctx) => {
        const lista = [...new Set(v.split("\n").map((r) => r.trim()).filter(Boolean))];
        return camp.obligatoriu && !lista.length ? eroare(ctx, t.obligatoriu) : lista;
      });
    case "zile":
      return z
        .array(z.number().int().min(1).max(7))
        .catch([])
        .transform((v, ctx) => (camp.obligatoriu && !v.length ? eroare(ctx, t.obligatoriu) : [...v].sort()));
    case "document":
      return text((v, ctx) => (/^documente\/[a-z0-9-]+\.pdf$/.test(v) ? v : eroare(ctx, t.alegere)));
    case "imagine":
      return z
        .unknown()
        .transform((v, ctx) => {
          if (!v) return camp.obligatoriu ? eroare(ctx, t.imagine) : null;
          const rezultat = imagine.safeParse(v);
          return rezultat.success ? rezultat.data : eroare(ctx, t.imagine);
        });
    case "imagini":
      return z.array(imagine).catch([]);
    case "lista":
      return z
        .array(z.record(z.string(), z.unknown()))
        .catch([])
        .superRefine((randuri, ctx) => {
          if (camp.obligatoriu && !randuri.length) ctx.addIssue({ code: "custom", message: t.obligatoriu });
        })
        .pipe(z.array(schemaObiect(camp.campuri)));
    case "grup":
      return z
        .record(z.string(), z.unknown())
        .catch({})
        .pipe(schemaObiect(camp.campuri))
        .transform((v) => (Object.values(v).every((x) => x === null) ? null : v));
    case "seo":
      return z
        .object({ titlu: sir, descriere: sir, imagineOg: sir })
        .catch({ titlu: "", descriere: "", imagineOg: "" })
        .transform((v) => {
          const curat = {
            titlu: v.titlu.trim().slice(0, 200) || null,
            descriere: v.descriere.trim().slice(0, 400) || null,
            imagineOg: v.imagineOg || null,
          };
          return Object.values(curat).every((x) => x === null) ? null : curat;
        });
  }
}

/** Obiectul întreg; câmpurile ascunse de o condiție rămân goale, fără validare. */
function schemaObiect(campuri: Camp[]) {
  return z.record(z.string(), z.unknown()).transform((valori, ctx) => {
    const date: Record<string, unknown> = {};
    for (const camp of campuri) {
      const ascuns = !esteVizibil(camp, valori as Valori);
      const rezultat = schemaCamp(ascuns ? { ...camp, obligatoriu: false } : camp).safeParse(
        ascuns ? valoareGoala(camp) : (valori[camp.nume] ?? valoareGoala(camp)),
      );
      if (rezultat.success) date[camp.nume] = rezultat.data;
      else for (const e of rezultat.error.issues) ctx.addIssue({ code: "custom", message: e.message, path: [camp.nume, ...e.path] });
    }
    return date;
  });
}

export type Erori = Record<string, string>;

export function valideaza(campuri: Camp[], valori: unknown): { date: Record<string, unknown>; erori: Erori } {
  const rezultat = schemaObiect(campuri).safeParse(valori);
  if (rezultat.success) return { date: rezultat.data, erori: {} };
  const erori: Erori = {};
  for (const e of rezultat.error.issues) erori[e.path.join(".")] ??= e.message;
  return { date: {}, erori };
}

/** Un document din baza de date, ca valori de formular. */
export function valoriDin(campuri: Camp[], doc: Record<string, unknown>): Valori {
  const valori: Valori = {};
  for (const camp of campuri) {
    const v = doc[camp.nume];
    if (v === null || v === undefined) {
      valori[camp.nume] = camp.tip === "bifa" ? false : camp.tip === "intreg" ? "" : valoareGoala(camp);
      continue;
    }
    switch (camp.tip) {
      case "bani":
        valori[camp.nume] = leiPentruCamp(v as number);
        break;
      case "intreg":
      case "numar":
        valori[camp.nume] = String(v).replace(".", ",");
        break;
      case "dataOra":
        valori[camp.nume] = pentruCampDataOra(v as Date);
        break;
      case "data":
        valori[camp.nume] = pentruCampData(v as Date);
        break;
      case "textLista":
        valori[camp.nume] = (v as string[]).join("\n");
        break;
      case "bifa":
        valori[camp.nume] = Boolean(v);
        break;
      case "imagine":
        valori[camp.nume] = v as Imagine;
        break;
      case "imagini":
      case "alegeri":
      case "zile":
        valori[camp.nume] = v as Imagine[];
        break;
      case "lista":
        valori[camp.nume] = (v as Record<string, unknown>[]).map((r) => valoriDin(camp.campuri, r));
        break;
      case "grup":
        valori[camp.nume] = valoriDin(camp.campuri, v as Record<string, unknown>);
        break;
      case "seo": {
        const seo = v as { titlu?: string | null; descriere?: string | null; imagineOg?: string | null };
        valori[camp.nume] = { titlu: seo.titlu ?? "", descriere: seo.descriere ?? "", imagineOg: seo.imagineOg ?? "" };
        break;
      }
      default:
        valori[camp.nume] = String(v);
    }
  }
  return valori;
}
