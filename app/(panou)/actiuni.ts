"use server";
/**
 * Acțiunile panoului. Sunt adrese publice: nimic de aici nu are încredere în ce
 * primește. Rolul și datele se verifică în lib/date; aici se traduc refuzurile
 * și se golesc etichetele de cache.
 */
import { updateTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { panou as t } from "@/dictionare/panou";
import { FaraDrept } from "@/lib/auth/sesiune";
import * as comenzi from "@/lib/date/comenzi";
import { previzualizareSeo, Refuz, salveaza, sterge } from "@/lib/date/panou";
import { salveazaSetari } from "@/lib/date/setari";
import * as conturi from "@/lib/date/utilizatori";
import { esteSectiune } from "@/lib/panou/entitati";
import type { Valori } from "@/lib/panou/tipuri";

export type Raspuns<T extends object = object> =
  | ({ ok: true } & T)
  | { ok: false; mesaj: string; erori?: Record<string, string> };

async function incearca<T extends object = object>(lucru: () => Promise<T | void>): Promise<Raspuns<T>> {
  try {
    return { ok: true, ...((await lucru()) as T) };
  } catch (eroare) {
    // redirectul spre intrare trebuie să treacă mai departe
    unstable_rethrow(eroare);
    if (eroare instanceof Refuz) return { ok: false, mesaj: eroare.message, erori: eroare.erori };
    if (eroare instanceof FaraDrept) return { ok: false, mesaj: t.interzis.text };
    // fără mesaj și fără obiect: o eroare de la bază poate cuprinde datele clientului
    const { code, name, stack } = eroare as Error & { code?: string };
    console.error("Acțiunea din panou nu a reușit:", code ?? name, stack?.split("\n").filter((r) => /^\s+at /.test(r)).join("\n"));
    return { ok: false, mesaj: t.comun.eroareGenerala };
  }
}

/** Golește etichetele atinse: următoarea cerere vede datele noi, fără redeploy. */
function goleste(etichete: string[]) {
  for (const eticheta of new Set(etichete)) updateTag(eticheta);
}

function sectiuneValida(sectiune: string) {
  if (!esteSectiune(sectiune)) throw new Refuz(t.negasit.titlu);
  return sectiune;
}

export async function salveazaDocument(sectiune: string, id: string | null, valori: Valori, initiale: Valori) {
  return incearca<{ id: string }>(async () => {
    const rezultat = await salveaza(sectiuneValida(sectiune), id, valori, initiale);
    goleste(rezultat.etichete);
    return { id: rezultat.id };
  });
}

export async function previzualizeazaSeo(sectiune: string, id: string | null, valori: Valori) {
  return incearca<{ previzualizare: Awaited<ReturnType<typeof previzualizareSeo>> }>(async () => ({
    previzualizare: await previzualizareSeo(sectiuneValida(sectiune), id, valori),
  }));
}

export async function stergeDocument(sectiune: string, id: string) {
  return incearca(async () => {
    goleste((await sterge(sectiuneValida(sectiune), String(id))).etichete);
  });
}

export async function salveazaSetarile(litri: string, sursa: string) {
  return incearca(async () => {
    await salveazaSetari(String(litri), String(sursa));
    goleste(["setari"]);
  });
}

export async function calculeazaTotal(formular: comenzi.FormularComanda) {
  return incearca<{ calcul: Awaited<ReturnType<typeof comenzi.previzualizare>> }>(async () => ({
    calcul: await comenzi.previzualizare(formular),
  }));
}

export async function plaseazaComanda(formular: comenzi.FormularComanda) {
  return incearca<{ id: string }>(async () => {
    const comanda = await comenzi.creeazaComandaPanou(formular);
    goleste(comanda.etichete);
    return { id: comanda.id };
  });
}

export async function schimbaStareaComenzii(id: string, stare: string, nota: string) {
  return incearca(async () => {
    goleste((await comenzi.schimbaStare(String(id), String(stare), String(nota ?? ""))).etichete);
  });
}

export async function schimbaStareaPlatii(id: string, stare: string) {
  return incearca(async () => {
    await comenzi.schimbaPlata(String(id), String(stare));
  });
}

export async function adaugaCont(date: { nume: string; email: string; rol: string; parola: string }) {
  return incearca(() => conturi.creeazaUtilizator({ ...date }));
}

export async function modificaCont(id: string, date: { nume: string; rol: string; activ: boolean }) {
  return incearca(() => conturi.modificaUtilizator(String(id), { ...date, activ: Boolean(date.activ) }));
}

export async function schimbaParolaContului(id: string, parola: string) {
  return incearca(() => conturi.seteazaParola(String(id), String(parola)));
}

export async function reseteazaCodul(id: string) {
  return incearca(() => conturi.reseteaza2fa(String(id)));
}

export async function stergeCont(id: string) {
  return incearca(() => conturi.stergeUtilizator(String(id)));
}
