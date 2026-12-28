/**
 * Fișierele încărcate din panou (docs/arhitectura.md, secțiunea 9). Aici este
 * varianta locală, pe disc; cea pentru Cloudflare R2 se adaugă când există
 * contul, cu aceleași funcții. În baza de date se păstrează numai cheia.
 *
 * Fișierul este citit și de scripturile rulate direct cu Node.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import sharp from "sharp";
import { faSlug } from "../slug.ts";

export const dosareStocare = ["produse", "oferte", "bannere", "continut", "documente"] as const;
export type DosarStocare = (typeof dosareStocare)[number];

export const MARIME_MAXIMA = 15 * 1024 * 1024;
const LATURA_MAXIMA = 2400;

const tipuri: Record<string, string> = { webp: "image/webp", pdf: "application/pdf" };
const tiparCheie = /^(?:produse|oferte|bannere|continut|documente)\/[a-z0-9-]{1,120}\.(?:webp|pdf)$/;

// dosarul vine din mediu: nu trebuie urmărit de build ca parte din aplicație
const radacina = () => resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.DOSAR_IMAGINI || ".date-locale/imagini");

// pozele produselor de test sunt în proiect, pentru magazinul de probă de pe Vercel
const rezerva = () => resolve(/*turbopackIgnore: true*/ process.cwd(), "resurse/imagini-demo");

export class FisierRespins extends Error {
  readonly cod: "mare" | "tip";
  constructor(cod: "mare" | "tip") {
    super(cod);
    this.name = "FisierRespins";
    this.cod = cod;
  }
}

async function scrie(dosar: DosarStocare, nume: string, extensie: string, continut: Buffer) {
  const amprenta = createHash("sha256").update(continut).digest("hex").slice(0, 10);
  const baza = faSlug(nume.replace(/\.[^.]+$/, "")) || "fisier";
  const cheie = `${dosar}/${baza.slice(0, 80)}-${amprenta}.${extensie}`;
  const cale = join(radacina(), cheie);
  await mkdir(dirname(cale), { recursive: true });
  await writeFile(cale, continut);
  return cheie;
}

/**
 * Verifică tipul real al imaginii (nu extensia), o micșorează la cel mult
 * 2400 px și o salvează ca WebP, fără metadate (locație, aparat).
 */
export async function salveazaImagine(continut: Buffer, dosar: DosarStocare, nume: string) {
  if (continut.length > MARIME_MAXIMA) throw new FisierRespins("mare");
  let iesire: { data: Buffer; info: { width: number; height: number } };
  try {
    const imagine = sharp(continut, { limitInputPixels: 50_000_000 });
    const { format } = await imagine.metadata();
    if (!format || !["jpeg", "png", "webp", "heif", "avif"].includes(format)) throw new FisierRespins("tip");
    iesire = await imagine
      // rotirea din EXIF se aplică înainte ca metadatele să dispară
      .rotate()
      .resize({ width: LATURA_MAXIMA, height: LATURA_MAXIMA, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer({ resolveWithObject: true });
  } catch (eroare) {
    if (eroare instanceof FisierRespins) throw eroare;
    throw new FisierRespins("tip");
  }
  return {
    cheie: await scrie(dosar, nume, "webp", iesire.data),
    latime: iesire.info.width,
    inaltime: iesire.info.height,
  };
}

/** Buletinul de analiză: numai PDF. */
export async function salveazaDocument(continut: Buffer, nume: string) {
  if (continut.length > MARIME_MAXIMA) throw new FisierRespins("mare");
  if (continut.subarray(0, 5).toString("latin1") !== "%PDF-") throw new FisierRespins("tip");
  return { cheie: await scrie("documente", nume, "pdf", continut) };
}

/** `null` când cheia nu e validă sau fișierul nu există. */
export async function citesteFisier(cheie: string) {
  if (!tiparCheie.test(cheie)) return null;
  for (const baza of [radacina(), rezerva()]) {
    const cale = resolve(baza, cheie);
    if (!cale.startsWith(baza + sep)) return null;
    try {
      return { continut: await readFile(cale), tip: tipuri[cheie.slice(cheie.lastIndexOf(".") + 1)] };
    } catch {
      // se încearcă dosarul următor
    }
  }
  return null;
}
