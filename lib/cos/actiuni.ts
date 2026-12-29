"use server";
/**
 * Adresă publică: nimic din ce primește nu e de încredere. Întoarce numai ce
 * se poate cumpăra, cu totalul calculat din baza de date.
 */
import { z } from "zod";
import { tiparSlug } from "@/config/rute";
import { socotesteCos } from "@/lib/date/cos";
import { MAXIM_BUCATI, MAXIM_LINII } from "./reguli";

const schema = z
  .array(z.object({ slug: z.string().regex(tiparSlug), cantitate: z.number().int().min(1).max(MAXIM_BUCATI) }))
  .max(MAXIM_LINII);

export async function calculeazaCosPublic(linii: unknown, localitate?: unknown, limba?: unknown) {
  return socotesteCos(schema.parse(linii), z.string().max(100).optional().parse(localitate), limba === "ru" ? "ru" : "ro");
}
