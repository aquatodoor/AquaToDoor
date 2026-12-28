import { notFound } from "next/navigation";
import { limba } from "next/root-params";
import { site } from "@/config/site";
import { ro, type Dictionar } from "./ro";
import { ru } from "./ru";

const dictionare: Record<string, Dictionar | null> = { ro, ru };

export function esteLimbaActiva(cod: string | undefined): cod is string {
  return site.limbi.active.includes(cod ?? "");
}

/** Dicționarul limbii din adresă. Numai pentru componente de server. */
export async function getDictionar(): Promise<Dictionar> {
  const cod = await limba();
  if (!esteLimbaActiva(cod)) notFound();

  const dictionar = dictionare[cod];
  if (!dictionar) throw new Error(`Limba "${cod}" este activă, dar nu are dicționar.`);
  return dictionar;
}
