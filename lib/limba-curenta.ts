import "server-only";
/**
 * Limba din adresă, pentru componente de server și `generateMetadata`. Nu merge
 * în acțiuni și rute API: acolo limba se primește ca argument (lib/date).
 */
import { limba } from "next/root-params";
import type { Limba } from "@/lib/date/traducere";

export async function limbaCurenta(): Promise<Limba> {
  try {
    return (await limba()) === "ru" ? "ru" : "ro";
  } catch {
    // pagina 404 globală nu are limbă în adresă
    return "ro";
  }
}

