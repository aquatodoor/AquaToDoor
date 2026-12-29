import "server-only";
/**
 * Citirile din lib/date în limba paginii, pentru pagini și componente de server.
 * Acțiunile și rutele importă modulul datelor și dau limba explicit.
 */
import { limbaCurenta } from "@/lib/limba-curenta";
import * as articole from "./articole";
import * as bannere from "./bannere";
import * as categorii from "./categorii";
import * as cautare from "./cautare";
import * as oferte from "./oferte";
import * as pagini from "./pagini";
import * as produse from "./produse";
import * as recenzii from "./recenzii";
import * as setari from "./setari";
import * as zone from "./zone";

export type { ProdusLista } from "./produse";
export type { OfertaPublica } from "./oferte";

export const listaArticole = async (categorie?: string) => articole.listaArticole(categorie, await limbaCurenta());
export const getArticol = async (slug: string) => articole.getArticol(slug, await limbaCurenta());
export const listaCategoriiBlog = async () => articole.listaCategoriiBlog(await limbaCurenta());
export const getCategorieBlog = async (slug: string) => articole.getCategorieBlog(slug, await limbaCurenta());
export const bannerActiv = async (pozitie: Parameters<typeof bannere.bannerActiv>[0]) =>
  bannere.bannerActiv(pozitie, await limbaCurenta());
export const listaCategorii = async () => categorii.listaCategorii(await limbaCurenta());
export const getCategorie = async (slug: string) => categorii.getCategorie(slug, await limbaCurenta());
export const cauta = async (termen: string) => cautare.cauta(termen, await limbaCurenta());
export const listaOferte = async () => oferte.listaOferte(await limbaCurenta());
export const preturiCuOferta = async () => oferte.preturiCuOferta(await limbaCurenta());
export const pretProdus = async (slug: string) => oferte.pretProdus(slug, await limbaCurenta());
export const oferteNavigatie = async () => oferte.oferteNavigatie(await limbaCurenta());
export const getOferta = async (slug: string) => oferte.getOferta(slug, await limbaCurenta());
export const getIntrebari = async (slug: string) => pagini.getIntrebari(slug, await limbaCurenta());
export const listaProduse = async (categorie?: string) => produse.listaProduse(categorie, await limbaCurenta());
export const getProdus = async (slug: string) => produse.getProdus(slug, await limbaCurenta());
export const calitateaApei = async () => produse.calitateaApei(await limbaCurenta());
export const garantiiAmbalaj = async () => produse.garantiiAmbalaj(await limbaCurenta());
export const listaRecenzii = async () => recenzii.listaRecenzii(await limbaCurenta());
export const ipotezaConsum = async () => setari.ipotezaConsum(await limbaCurenta());
export const listaZone = async () => zone.listaZone(await limbaCurenta());
export const pragLivrare = async () => zone.pragLivrare(await limbaCurenta());
