/**
 * Pune în baza de date categoriile blogului și ciornele din docs/articole/.
 * Se poate rula de mai multe ori: ce există deja (după slug) nu se atinge, iar
 * nimic nu se publică. Autorul este un înlocuitor, de completat în panou.
 */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { DE_COMPLETAT } from "../config/site.ts";
import { asiguraBaza, cuClient, incarcaMediu, pregatesteSchema, radacina } from "./baza.mts";

const categorii = [
  { slug: "consum-si-comanda", nume: "Consum și comandă", introducere: "Câtă apă îți trebuie, ce format alegi și cum compari prețurile." },
  { slug: "eticheta-si-calitate", nume: "Etichetă și calitate", introducere: "Ce scrie pe etichetă și în buletinul de analiză și cum compari două ape." },
  { slug: "pastrare-si-folosire", nume: "Păstrare și folosire", introducere: "Unde ții bidoanele și sticlele și cum îngrijești un dozator." },
  { slug: "birouri-si-firme", nume: "Birouri și firme", introducere: "Cât consumă un birou și ce pregătește o firmă înainte de comandă." },
];

/** Valoarea unei linii din antet, fără ghilimelele de la capete. */
const valoare = (text = "") => text.trim().replace(/^"(.*)"$/, "$1");

function ciorna(fisier: string) {
  const [, antet, corp] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(fisier.replace(/\r\n/g, "\n")) ?? [];
  if (!antet) throw new Error("Ciornă fără antet.");
  const camp = (nume: string) => valoare(new RegExp(`^${nume}:(.*)$`, "m").exec(antet)?.[1]);
  const seo = (nume: string) => valoare(new RegExp(`^  ${nume}:(.*)$`, "m").exec(antet)?.[1]);
  const lista = /^surse:\n((?: {2}- .*\n?)+)/m.exec(antet)?.[1] ?? "";
  return {
    slug: camp("slug"),
    categorie: camp("categorie"),
    titlu: camp("titlu"),
    rezumat: camp("rezumat"),
    seo: { titlu: seo("titlu"), descriere: seo("descriere") },
    surse: lista.split("\n").filter(Boolean).map((r) => valoare(r.replace(/^ {2}- /, ""))),
    // titlul și lista surselor au locul lor în șablon
    continut: corp.replace(/^\s*# .*\n/, "").replace(/\n## Surse\n[\s\S]*$/, "").trim(),
  };
}

incarcaMediu();
const baza = await asiguraBaza();
try {
  if (baza.pornita) await pregatesteSchema();
  await cuClient(async (db) => {
    for (const c of categorii) await db.categorieBlog.upsert({ where: { slug: c.slug }, create: c, update: {} });
    const autor = await db.autor.upsert({
      where: { slug: "autor-de-completat" },
      create: { slug: "autor-de-completat", nume: DE_COMPLETAT },
      update: {},
    });
    const dosar = join(radacina, "docs/articole");
    for (const nume of (await readdir(dosar)).filter((n) => n.endsWith(".md"))) {
      const { categorie, ...articol } = ciorna(await readFile(join(dosar, nume), "utf8"));
      if (await db.articol.findUnique({ where: { slug: articol.slug } })) {
        console.log(`există deja: ${articol.slug}`);
        continue;
      }
      const { id: categorieId } = await db.categorieBlog.findUniqueOrThrow({ where: { slug: categorie } });
      await db.articol.create({ data: { ...articol, categorieId, autorId: autor.id, stare: "CIORNA" } });
      console.log(`ciornă adăugată: ${articol.slug}`);
    }
  });
} finally {
  await baza.opreste();
}
