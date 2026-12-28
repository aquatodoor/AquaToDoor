import "server-only";
/**
 * Cine este cel care cere. Fiecare citire și scriere din panou trece pe aici,
 * aproape de date, nu doar prin Proxy sau prin layout.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/date/client";
import { are, type Rol } from "@/lib/roluri";
import { auth } from "./auth";

export type Utilizator = {
  id: string;
  nume: string;
  email: string;
  rol: Rol;
  esteTest: boolean;
  are2fa: boolean;
};

/** Contul merge: activ și, în producție, nu unul de test. */
export const contValid = (u: { activ: boolean; esteTest: boolean }) =>
  u.activ && !(u.esteTest && process.env.MEDIU === "productie");

export const utilizatorCurent = cache(async (): Promise<Utilizator | null> => {
  const sesiune = await auth.api.getSession({ headers: await headers() });
  if (!sesiune) return null;
  // din baza de date: un rol schimbat sau un cont dezactivat se aplică imediat
  const u = await prisma.user.findUnique({ where: { id: sesiune.user.id } });
  if (!u || !contValid(u)) return null;
  return { id: u.id, nume: u.name, email: u.email, rol: u.rol, esteTest: u.esteTest, are2fa: u.twoFactorEnabled };
});

/** Codul din aplicație este obligatoriu pentru orice cont care nu e de test. */
export const cere2fa = (u: Utilizator) => !u.are2fa && !u.esteTest;

export async function cereUtilizator({ permiteFara2fa = false } = {}): Promise<Utilizator> {
  const utilizator = await utilizatorCurent();
  if (!utilizator) redirect("/panou/intrare");
  if (!permiteFara2fa && cere2fa(utilizator)) redirect("/panou/cont");
  return utilizator;
}

export class FaraDrept extends Error {
  constructor() {
    super("fara-drept");
    this.name = "FaraDrept";
  }
}

export async function cereRol(permise: readonly Rol[]): Promise<Utilizator> {
  const utilizator = await cereUtilizator();
  if (!are(utilizator.rol, permise)) throw new FaraDrept();
  return utilizator;
}
