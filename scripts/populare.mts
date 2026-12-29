/** Structura magazinului și datele de test. */
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { PrismaClient } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import * as date from "../lib/date/date-test.ts";
import { salveazaImagine, type DosarStocare } from "../lib/stocare/index.ts";
import { radacina } from "./baza.mts";

/** Ce trebuie să existe în orice bază, inclusiv în cea reală. */
export async function populeazaStructura(db: PrismaClient) {
  if ((await db.categorie.count()) === 0) {
    for (const [ordine, c] of date.categorii.entries()) {
      await db.categorie.create({
        data: { slug: c.slug, nume: c.nume, h1: c.nume, introducere: "", ordine, publicat: true },
      });
    }
  }
  await db.contor.upsert({ where: { id: "comenzi" }, create: { id: "comenzi", valoare: 1000 }, update: {} });
}

async function imagine(nume: string, alt: string, dosar: DosarStocare) {
  const continut = await readFile(join(radacina, "resurse/randari", `${nume}.webp`));
  return { ...(await salveazaImagine(continut, dosar, `test-${nume}`)), alt, provizorie: true };
}

async function populeazaCatalog(db: PrismaClient) {
  const categorii = new Map((await db.categorie.findMany()).map((c) => [c.slug, c.id]));
  const produse = new Map<string, string>();

  for (const [ordine, p] of date.produse.entries()) {
    const creat = await db.produs.create({
      data: {
        slug: p.slug,
        sku: p.sku,
        tip: p.componente.length ? "PACHET" : "SIMPLU",
        nume: p.nume,
        rezumat: "Produs de test, folosit până la adăugarea produselor reale.",
        descriere: p.descriere,
        categorieId: categorii.get(p.categorie)!,
        volumMl: p.volumMl,
        unitati: p.unitati,
        pret: p.pret,
        stoc: p.stoc,
        pragStocMic: 5,
        componente: p.componente.map((c) => ({ produsId: produse.get(c.slug)!, cantitate: c.cantitate })),
        imagini: [await imagine(p.imagine, p.alt, "produse")],
        ordine,
        publicat: true,
        esteTest: true,
      },
    });
    produse.set(p.slug, creat.id);
  }

  for (const o of date.oferte) {
    await db.oferta.create({
      data: {
        slug: o.slug,
        nume: o.nume,
        tip: "PROCENT",
        valoare: o.procent,
        rezumat: "Ofertă de test, folosită până la adăugarea ofertelor reale.",
        continut: "Aceasta este o ofertă de test.",
        conditii: "Ofertă de test, nu este reală.",
        produseIds: o.produse.map((slug) => produse.get(slug)!),
        incepeLa: new Date(Date.now() - 24 * 60 * 60 * 1000),
        seTerminaLa: null,
        imagine: await imagine(o.imagine, o.alt, "oferte"),
        publicat: true,
        esteTest: true,
      },
    });
  }

  const { oferta, imagine: fotografie, alt, ...banner } = date.banner;
  const imagineBanner = await imagine(fotografie, alt, "bannere");
  await db.banner.create({
    data: {
      ...banner,
      ofertaId: (await db.oferta.findUniqueOrThrow({ where: { slug: oferta } })).id,
      imagineDesktop: imagineBanner,
      imagineMobil: imagineBanner,
      incepeLa: new Date(Date.now() - 24 * 60 * 60 * 1000),
      publicat: true,
    },
  });

  await db.zonaLivrare.create({
    data: {
      ...date.zona,
      intervale: [{ zile: [1, 2, 3, 4, 5, 6], deLa: "09:00", panaLa: "18:00" }],
      implicita: true,
    },
  });

  const autor = await db.autor.create({ data: date.autor });
  const tema = await db.categorieBlog.create({
    data: { ...date.categoriiBlog[0], introducere: "Categorie de test." },
  });
  for (const a of date.articole) {
    await db.articol.create({
      data: {
        slug: a.slug,
        titlu: a.titlu,
        rezumat: "Articol de test.",
        continut: "Acesta este un articol de test.",
        autorId: autor.id,
        categorieId: tema.id,
        stare: "PUBLICAT",
        publicatLa: new Date(),
        esteTest: true,
      },
    });
  }
}

export const fisierCont = join(radacina, ".date-locale/cont-de-test.txt");

/** Parola e aleatorie (sau `SEED_PAROLA`, în teste) și se scrie într-un fișier local. */
async function populeazaConturi(db: PrismaClient) {
  const exista = await db.user.count({ where: { esteTest: true } });
  if (exista >= date.conturi.length && existsSync(fisierCont) && !process.env.SEED_PAROLA) return;

  const parola = process.env.SEED_PAROLA || randomBytes(12).toString("base64url");
  const hash = await hashPassword(parola);
  for (const cont of date.conturi) {
    const utilizator = await db.user.upsert({
      where: { email: cont.email },
      create: { email: cont.email, name: cont.nume, rol: cont.rol, esteTest: true, emailVerified: true },
      update: { rol: cont.rol, activ: true, esteTest: true },
    });
    await db.account.deleteMany({ where: { userId: utilizator.id, providerId: "credential" } });
    await db.account.create({
      data: { userId: utilizator.id, accountId: utilizator.id, providerId: "credential", password: hash },
    });
  }

  // testele își știu parola; fișierul proprietarului rămâne neatins
  if (process.env.SEED_PAROLA) return;
  await mkdir(join(radacina, ".date-locale"), { recursive: true });
  await writeFile(
    fisierCont,
    [
      "Conturi de test pentru panoul local. Nu merg când MEDIU=productie.",
      "Panoul: http://localhost:3000/panou",
      "",
      ...date.conturi.map((c) => `${c.email}  (${c.rol.toLowerCase()})`),
      "",
      `Parola (aceeași): ${parola}`,
      "",
    ].join("\n"),
  );
}

/** O bază umplută mai demult: produsele de test aveau toate aceeași descriere. */
async function descrieriProprii(db: PrismaClient) {
  for (const p of date.produse) {
    await db.produs.updateMany({
      where: { slug: p.slug, esteTest: true, descriere: "Acesta este un produs de test. Nu este de vânzare." },
      data: { descriere: p.descriere },
    });
  }
}

/** Adaugă datele de test dacă lipsesc; nu atinge un magazin care are deja produse. */
export async function populeazaTest(db: PrismaClient) {
  if ((await db.produs.count()) === 0) await populeazaCatalog(db);
  else await descrieriProprii(db);
  await populeazaConturi(db);
}
