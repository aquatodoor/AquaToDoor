import "server-only";
/** Conturile panoului. Numai administratorul le vede și le schimbă. */
import { hashPassword } from "better-auth/crypto";
import { panou as t } from "@/dictionare/panou";
import { drept, roluri, type Rol } from "@/lib/roluri";
import { PAROLA_MINIMA } from "@/lib/auth/constante";
import { cereRol } from "@/lib/auth/sesiune";
import { prisma } from "./client";
import { Refuz } from "./panou";
import { inTranzactie } from "./tranzactii";

export type ContPanou = {
  id: string;
  nume: string;
  email: string;
  rol: Rol;
  activ: boolean;
  are2fa: boolean;
  esteTest: boolean;
};

export async function listaUtilizatori(): Promise<ContPanou[]> {
  await cereRol(drept.administrare);
  const conturi = await prisma.user.findMany({ orderBy: { name: "asc" } });
  return conturi.map((u) => ({ id: u.id, nume: u.name, email: u.email, rol: u.rol, activ: u.activ, are2fa: u.twoFactorEnabled, esteTest: u.esteTest }));
}

const esteRol = (v: string): v is Rol => (roluri as readonly string[]).includes(v);
const parolaValida = (parola: string) => parola.length >= PAROLA_MINIMA && parola.length <= 128;

async function jurnal(utilizatorId: string, actiune: string, documentId: string, titlu: string) {
  await prisma.jurnal.create({ data: { utilizatorId, actiune, model: "utilizatori", documentId, detalii: { titlu } } });
}

export async function creeazaUtilizator(date: { nume: string; email: string; rol: string; parola: string }) {
  const admin = await cereRol(drept.administrare);
  const email = date.email.trim().toLowerCase();
  const erori: Record<string, string> = {};
  if (!date.nume.trim()) erori.nume = t.validare.obligatoriu;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erori.email = t.validare.email;
  else if (await prisma.user.findUnique({ where: { email } })) erori.email = t.validare.unic;
  if (!esteRol(date.rol)) erori.rol = t.validare.alegere;
  if (!parolaValida(date.parola)) erori.parola = t.cont.parolaScurta;
  if (Object.keys(erori).length) throw new Refuz(t.comun.erori, erori);

  const parola = await hashPassword(date.parola);
  const cont = await inTranzactie(prisma, async (tx) => {
    const u = await tx.user.create({ data: { name: date.nume.trim(), email, rol: date.rol as Rol, emailVerified: true } });
    await tx.account.create({ data: { userId: u.id, accountId: u.id, providerId: "credential", password: parola } });
    return u;
  });
  await jurnal(admin.id, "creare", cont.id, cont.name);
}

/** Refuză schimbarea care ar lăsa panoul fără administrator sau și-ar încuia autorul. */
async function protejeaza(adminId: string, id: string, ramaneAdmin: boolean) {
  if (adminId === id) throw new Refuz(t.utilizatori.pePropriaPersoana);
  if (ramaneAdmin) return;
  const altii = await prisma.user.count({ where: { id: { not: id }, rol: "ADMINISTRATOR", activ: true } });
  if (!altii) throw new Refuz(t.utilizatori.ultimulAdmin);
}

export async function modificaUtilizator(id: string, date: { nume: string; rol: string; activ: boolean }) {
  const admin = await cereRol(drept.administrare);
  const vechi = await prisma.user.findUnique({ where: { id } });
  if (!vechi) throw new Refuz(t.negasit.titlu);
  if (!date.nume.trim() || !esteRol(date.rol)) throw new Refuz(t.comun.erori, { nume: t.validare.obligatoriu });
  if (date.rol !== vechi.rol || date.activ !== vechi.activ) await protejeaza(admin.id, id, date.activ && date.rol === "ADMINISTRATOR");

  await prisma.user.update({ where: { id }, data: { name: date.nume.trim(), rol: date.rol as Rol, activ: date.activ } });
  if (!date.activ) await prisma.session.deleteMany({ where: { userId: id } });
  await jurnal(admin.id, "modificare", id, date.nume);
}

export async function seteazaParola(id: string, parolaNoua: string) {
  const admin = await cereRol(drept.administrare);
  if (!parolaValida(parolaNoua)) throw new Refuz(t.comun.erori, { parola: t.cont.parolaScurta });
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u) throw new Refuz(t.negasit.titlu);
  await prisma.account.updateMany({ where: { userId: id, providerId: "credential" }, data: { password: await hashPassword(parolaNoua) } });
  // cine știa parola veche iese
  if (id !== admin.id) await prisma.session.deleteMany({ where: { userId: id } });
  await jurnal(admin.id, "modificare", id, u.name);
}

export async function reseteaza2fa(id: string) {
  const admin = await cereRol(drept.administrare);
  if (id === admin.id) throw new Refuz(t.utilizatori.pePropriaPersoana);
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u) throw new Refuz(t.negasit.titlu);
  await inTranzactie(prisma, async (tx) => {
    await tx.twoFactor.deleteMany({ where: { userId: id } });
    await tx.user.update({ where: { id }, data: { twoFactorEnabled: false } });
    await tx.session.deleteMany({ where: { userId: id } });
  });
  await jurnal(admin.id, "modificare", id, u.name);
}

export async function stergeUtilizator(id: string) {
  const admin = await cereRol(drept.administrare);
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u) throw new Refuz(t.negasit.titlu);
  await protejeaza(admin.id, id, false);
  await prisma.user.delete({ where: { id } });
  await jurnal(admin.id, "stergere", id, u.name);
}
