import { timingSafeEqual } from "node:crypto";

/** Rutele interne primesc `Authorization: Bearer <SECRET_INTERN>`. */
export function cheieInterna(antet: string | null) {
  const primita = Buffer.from(antet ?? "");
  const asteptata = Buffer.from(`Bearer ${process.env.SECRET_INTERN}`);
  return Boolean(process.env.SECRET_INTERN) && primita.length === asteptata.length && timingSafeEqual(primita, asteptata);
}
