import "server-only";
import { cacheLife, cacheTag } from "next/cache";
/** Valorile folosite în mai multe locuri din site; un singur document. */
import { panou as t } from "@/dictionare/panou";
import { drept } from "@/lib/roluri";
import { cereRol } from "@/lib/auth/sesiune";
import { prisma } from "./client";
import { Refuz } from "./panou";
import type { Limba } from "./traducere";

const ID = "general";

/** Ipoteza calculatorului de consum, pentru site. `null` cât timp nu e stabilită în panou. */
export async function ipotezaConsum(limba: Limba = "ro") {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "setari");
  // sursa ipotezei este scrisă în română; o valoare fără sursă nu se afișează
  if (limba !== "ro") return null;
  const setari = await prisma.setari.findUnique({ where: { id: ID } });
  return setari?.litriPePersoanaPeZi && setari.sursaConsum
    ? { litri: setari.litriPePersoanaPeZi, sursa: setari.sursaConsum }
    : null;
}

export async function citesteSetari() {
  await cereRol(drept.administrare);
  const setari = await prisma.setari.findUnique({ where: { id: ID } });
  return {
    litri: setari?.litriPePersoanaPeZi == null ? "" : String(setari.litriPePersoanaPeZi).replace(".", ","),
    sursa: setari?.sursaConsum ?? "",
  };
}

export async function salveazaSetari(litri: string, sursa: string) {
  const utilizator = await cereRol(drept.administrare);
  const text = litri.trim().replace(",", ".");
  const valoare = text ? Number(text) : null;
  const erori: Record<string, string> = {};
  if (valoare !== null && !(valoare > 0 && valoare <= 20)) erori.litri = t.validare.numar;
  // o valoare fără sursă ar fi o afirmație nedovedită pe site
  if (valoare !== null && !sursa.trim()) erori.sursa = t.validare.obligatoriu;
  if (Object.keys(erori).length) throw new Refuz(t.comun.erori, erori);

  const data = { litriPePersoanaPeZi: valoare, sursaConsum: sursa.trim().slice(0, 500) || null };
  await prisma.setari.upsert({ where: { id: ID }, create: { id: ID, ...data }, update: data });
  await prisma.jurnal.create({
    data: { utilizatorId: utilizator.id, actiune: "modificare", model: "setari", documentId: utilizator.id, detalii: { titlu: t.sectiuni.setari } },
  });
}
