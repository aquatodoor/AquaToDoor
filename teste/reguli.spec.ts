/**
 * Ce nu trebuie să treacă: un editor care schimbă prețul prin oferte, un
 * redirect spre alt domeniu, o comandă cu date greșite, un preț imposibil.
 */
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";
import { panou } from "../dictionare/panou";
import { caleInterna } from "../lib/cai";
import { verificaLivrarea } from "../lib/comenzi/reguli";
import { creeazaComanda, type DateComanda } from "../lib/date/tranzactii";
import { entitati } from "../lib/panou/entitati";
import { valideaza } from "../lib/panou/valideaza";
import { calculeazaCos } from "../lib/preturi/calcul";
import { dinLocal, pentruCampData } from "../lib/timp";
import { hidratat, intraCa, urmatoarea, ziDeLivrare } from "./ajutor-panou";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

const sufix = () => randomUUID().slice(0, 6);
const SPRE_ALT_DOMENIU = ["/\\rau.example/x", "/\t/rau.example/x"];

/** Tabela de redirecturi stă în cache, iar o scriere directă în bază nu îl golește (panoul da). */
async function invalideaza(baseURL: string) {
  const raspuns = await fetch(new URL("/api/invalideaza", baseURL), {
    method: "POST",
    headers: { authorization: `Bearer ${envTest.SECRET_INTERN}` },
  });
  expect(raspuns.status).toBe(204);
}

/** Un produs numai al testului, ascuns din listele magazinului. */
async function produs() {
  const categorie = await db.categorie.findFirstOrThrow({ where: { slug: "apa-9-litri" } });
  const id = sufix();
  return db.produs.create({
    data: {
      slug: `reguli-${id}`,
      sku: `REGULI-${id}`,
      nume: `Produs pentru reguli ${id}`,
      rezumat: "test",
      descriere: "test",
      categorieId: categorie.id,
      volumMl: 9000,
      pret: 5000,
      stoc: 10,
      publicat: false,
      esteTest: true,
    },
  });
}

/** O ofertă de −10%, expirată și nepublicată. */
async function oferta(produsId: string) {
  const id = sufix();
  return db.oferta.create({
    data: {
      slug: `reguli-${id}`,
      nume: `Ofertă pentru reguli ${id}`,
      rezumat: "test",
      continut: "test",
      conditii: "test",
      tip: "PROCENT",
      valoare: 10,
      produseIds: [produsId],
      incepeLa: new Date("2025-01-01T00:00:00Z"),
      seTerminaLa: new Date("2025-02-01T00:00:00Z"),
      publicat: false,
      esteTest: true,
    },
  });
}

/**
 * Trimite formularul cu alte valori decât cele de pe ecran, cum ar face cineva
 * care apelează direct acțiunea de server.
 */
async function salveazaCu(page: Page, fals: Record<string, unknown>) {
  await page.route("**/panou/**", async (ruta) => {
    const cerere = ruta.request();
    if (cerere.method() !== "POST" || !cerere.headers()["next-action"]) return ruta.continue();
    const argumente = JSON.parse(cerere.postData()!) as [string, string, Record<string, unknown>, unknown];
    Object.assign(argumente[2], fals);
    await ruta.continue({ postData: JSON.stringify(argumente) });
  });
  await page.getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByText("Modificările au fost salvate").first()).toBeVisible();
  await page.unroute("**/panou/**");
}

test("editorul nu pornește, nu prelungește și nu retrage o ofertă, nici cu o cerere trucată", async ({ page }) => {
  const p = await produs();
  const o = await oferta(p.id);
  const fals = { publicat: true, seTerminaLa: "2030-12-31T23:00", incepeLa: "2024-01-01T00:00", retrasa: true, tip: "PROCENT", procent: "90" };
  const citeste = () => db.oferta.findUniqueOrThrow({ where: { id: o.id } });

  await intraCa(page, "editor");
  await page.goto(`/panou/oferte/${o.id}`);
  await expect(page.getByText("Câmpurile gri le poate schimba numai alt rol.").first()).toBeVisible();
  for (const eticheta of ["Publicat pe site", "Începe la (ora Chișinăului)", "Se termină la", "Retrasă definitiv", "Reducerea (%)"]) {
    await expect(page.getByLabel(eticheta), eticheta).toBeDisabled();
  }
  await hidratat(page.getByLabel("Rezumat").first());
  await page.getByLabel("Rezumat").first().fill("Text schimbat de editor.");
  await salveazaCu(page, fals);

  const dupa = await citeste();
  // cererea a ajuns la server: textul, pe care îl poate scrie, s-a schimbat
  expect(dupa.rezumat).toBe("Text schimbat de editor.");
  expect([dupa.publicat, dupa.valoare, dupa.retrasaLa]).toEqual([false, 10, null]);
  expect([dupa.incepeLa, dupa.seTerminaLa]).toEqual([o.incepeLa, o.seTerminaLa]);

  // la fel pentru ce primește clientul pe același preț
  await page.goto(`/panou/produse/${p.id}`);
  for (const eticheta of [/^Tip/, /^Volumul unei sticle/, /^Sticle în bax/, /^Preț \(lei\)/]) {
    await expect(page.getByLabel(eticheta), String(eticheta)).toBeDisabled();
  }
  await hidratat(page.getByLabel("Rezumat").first());
  await page.getByLabel("Rezumat").first().fill("Text schimbat de editor.");
  await salveazaCu(page, { volumMl: "500", unitati: "12", tip: "PACHET", pret: "1" });
  const produsDupa = await db.produs.findUniqueOrThrow({ where: { id: p.id } });
  expect(produsDupa.rezumat).toBe("Text schimbat de editor.");
  expect([produsDupa.volumMl, produsDupa.unitati, produsDupa.tip, produsDupa.pret]).toEqual([9000, 1, "SIMPLU", 5000]);

  // aceeași cerere, de la administrator, chiar schimbă: deci trucajul de mai sus este cel bun
  await page.context().clearCookies();
  await intraCa(page, "admin");
  await page.goto(`/panou/oferte/${o.id}`);
  await hidratat(page.getByLabel("Rezumat").first());
  await page.getByLabel("Rezumat").first().fill("Text schimbat de administrator.");
  await salveazaCu(page, { ...fals, retrasa: false });
  const alAdministratorului = await citeste();
  expect([alAdministratorului.publicat, alAdministratorului.valoare]).toEqual([true, 90]);
  await db.oferta.delete({ where: { id: o.id } });
});

test("o cale care ar duce pe alt domeniu este recunoscută", () => {
  for (const rea of [...SPRE_ALT_DOMENIU, "/\n/rau.example", "//rau.example", "/a/..//rau.example", "https://rau.example", "rau", ""]) {
    expect(caleInterna(rea), JSON.stringify(rea)).toBeNull();
  }
  for (const buna of ["/", "/produse", "/oferte?x=1", "/produs/apa-9-litri#pret"]) expect(caleInterna(buna)).toBe(buna);
  // un antet HTTP nu primește diacritice
  expect(caleInterna("/produse/apă")).toBe("/produse/ap%C4%83");
});

test("redirectul, înlocuitorul ofertei și bannerul refuză o destinație spre alt domeniu", async ({ page }) => {
  const p = await produs();
  const o = await oferta(p.id);
  // o imagine care există, ca pagina bannerului să nu ceară un fișier lipsă
  const [imagine] = (await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" } })).imagini;
  const banner = await db.banner.create({
    data: {
      pozitie: "produse-sus",
      titlu: `Banner ${sufix()}`,
      buton: "Vezi",
      catre: "/oferte",
      imagineDesktop: imagine,
      imagineMobil: imagine,
      incepeLa: new Date("2025-01-01T00:00:00Z"),
      esteTest: true,
    },
  });
  const veche = `/veche-${sufix()}`;
  const refuzat = () => expect(page.getByText("Scrie o cale din site, care începe cu /.").first()).toBeVisible();
  await intraCa(page, "admin");

  for (const rea of SPRE_ALT_DOMENIU) {
    await page.goto("/panou/redirecturi/nou");
    await page.getByLabel("Adresa veche").fill(veche);
    await page.getByLabel("Adresa nouă").fill(rea);
    await expect(page.getByLabel("Adresa nouă")).toHaveValue(rea);
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await refuzat();

    await page.goto(`/panou/oferte/${o.id}`);
    await page.getByLabel("Retrasă definitiv").check();
    await page.getByLabel("Adresa înlocuitoare").fill(rea);
    await page.getByRole("button", { name: "Salvează" }).click();
    await refuzat();

    await page.goto(`/panou/bannere/${banner.id}`);
    await page.getByLabel("Unde duce butonul").fill(rea);
    await page.getByRole("button", { name: "Salvează" }).click();
    await refuzat();
  }

  expect(await db.redirect.count({ where: { deLa: veche } })).toBe(0);
  expect((await db.oferta.findUniqueOrThrow({ where: { id: o.id } })).retrasaLa).toBeNull();
  expect((await db.banner.findUniqueOrThrow({ where: { id: banner.id } })).catre).toBe("/oferte");
  await db.banner.delete({ where: { id: banner.id } });
  await db.oferta.delete({ where: { id: o.id } });
});

test("o destinație rea deja salvată în bază nu este servită", async ({ request, baseURL }) => {
  for (const rea of [...SPRE_ALT_DOMENIU, "//rau.example/x", "https://rau.example/x"]) {
    // în afara paginilor (prin Proxy) și pe o pagină cu slug (prin pagină)
    for (const deLa of [`/veche-${sufix()}`, `/produs/veche-${sufix()}`]) {
      // martorul arată că tabela citită de server le cuprinde pe cele abia scrise
      const martor = `/martor-${sufix()}`;
      await db.redirect.createMany({
        data: [
          { deLa, catre: rea, automat: false },
          { deLa: martor, catre: "/oferte", automat: false },
        ],
      });
      await invalideaza(baseURL!);
      expect((await request.get(martor, { maxRedirects: 0 })).status()).toBe(308);
      for (const cerere of [deLa, `${deLa}?utm_source=a`]) {
        const raspuns = await request.get(cerere, { maxRedirects: 0 });
        expect(raspuns.status(), `${cerere} spre ${JSON.stringify(rea)}`).toBe(404);
        expect(raspuns.headers().location).toBeUndefined();
      }
      await db.redirect.deleteMany({ where: { deLa: { in: [deLa, martor] } } });
    }
  }
});

test("o destinație cu diacritice redirecționează, nu dă eroare", async ({ request, baseURL }) => {
  for (const deLa of [`/veche-${sufix()}`, `/produs/veche-${sufix()}`]) {
    await db.redirect.create({ data: { deLa, catre: "/produse/apă", automat: false } });
    await invalideaza(baseURL!);
    const raspuns = await request.get(deLa, { maxRedirects: 0 });
    expect(raspuns.status(), deLa).toBe(308);
    expect(new URL(raspuns.headers().location, "http://x").pathname).toBe("/produse/ap%C4%83");
    await db.redirect.delete({ where: { deLa } });
  }
});

test("codul de produs nu primește spații", () => {
  const sku = entitati.produse.sectiuni.flatMap((s) => s.campuri).filter((c) => c.nume === "sku");
  for (const gresit of ["APA 9", "APA\u00a09", "A\tB"]) {
    expect(valideaza(sku, { sku: gresit }).erori.sku, gresit).toBe(panou.validare.faraSpatii);
  }
  // spațiile de la margini se taie, ca la orice text
  expect(valideaza(sku, { sku: " APA-9 " })).toEqual({ date: { sku: "APA-9" }, erori: {} });
});

test("ziua, intervalul și ora livrării, la Chișinău", () => {
  const zona = { intervale: [{ zile: [1, 2, 3, 4, 5, 6], deLa: "09:00", panaLa: "18:00" }] };
  // luni, 5 ianuarie 2026, ora 12:00 la Chișinău
  const acum = dinLocal("2026-01-05T12:00")!;
  const verifica = (zi: string, interval = "09:00–18:00", la = acum) => verificaLivrarea(dinLocal(zi)!, interval, zona, la)?.cod ?? null;
  expect(verifica("2020-01-01")).toBe("dataTrecuta");
  expect(verifica("2026-01-04")).toBe("dataTrecuta");
  expect(verifica("2026-01-05")).toBeNull();
  expect(verifica("2026-01-05", "09:00–18:00", dinLocal("2026-01-05T18:00")!)).toBe("intervalTrecut");
  expect(verifica("2026-01-10")).toBeNull();
  expect(verifica("2026-01-11")).toBe("ziNelivrata");
  // cel mult 60 de zile înainte
  expect(verifica("2026-03-06")).toBeNull();
  expect(verifica("2026-03-07")).toBe("dataPreaDeparte");
  expect(verifica("9999-12-31")).toBe("dataPreaDeparte");
  expect(verifica("2026-01-06", "18:00–20:00")).toBe("interval");
});

test("comanda cu date greșite nu se scrie și nu scade stocul", async () => {
  const p = await produs();
  await db.produs.update({ where: { id: p.id }, data: { publicat: true } });
  const zona = await db.zonaLivrare.findFirstOrThrow({ where: { implicita: true } });
  const buna: DateComanda = {
    linii: [{ produsId: p.id, cantitate: 1 }],
    zonaId: zona.id,
    nume: "Client de test",
    telefon: "+37369000333",
    adresa: { localitate: "Localitate de test", strada: "Strada de test 3" },
    livrareData: ziDeLivrare(),
    livrareInterval: "09:00–18:00",
    metodaPlata: "NUMERAR_LA_LIVRARE",
    cheieIdempotenta: randomUUID(),
    esteTest: true,
  };
  const incearca = (schimbare: Partial<DateComanda>) => creeazaComanda(db, { ...buna, cheieIdempotenta: randomUUID(), ...schimbare });
  await expect(incearca({ livrareData: dinLocal("2020-01-01")! })).rejects.toThrow("dataTrecuta");
  await expect(incearca({ livrareData: urmatoarea([7]) })).rejects.toThrow("ziNelivrata");
  await expect(incearca({ livrareData: dinLocal("9999-12-31")! })).rejects.toThrow("dataPreaDeparte");
  await expect(incearca({ livrareInterval: "01:00–02:00" })).rejects.toThrow("interval");
  await expect(incearca({ email: "nu-e-email" })).rejects.toThrow("email");
  expect((await db.produs.findUniqueOrThrow({ where: { id: p.id } })).stoc).toBe(10);
  expect(await db.comanda.count({ where: { linii: { some: { produsId: p.id } } } })).toBe(0);
  await db.produs.update({ where: { id: p.id }, data: { publicat: false } });
});

test("în panou, greșelile comenzii apar lângă câmpurile lor", async ({ page }) => {
  await intraCa(page, "operator");
  await page.goto("/panou/comenzi/nou");
  await page.getByLabel("Produs", { exact: true }).selectOption({ index: 1 });
  await page.getByLabel("Nume").fill("Client de test");
  await page.getByLabel("Telefon").fill("069 000 333");
  await page.getByLabel("Localitate").fill("Localitate de test");
  await page.getByLabel("Strada și numărul").fill("Strada de test 3");
  await page.getByLabel("Intervalul").selectOption({ index: 1 });
  const email = page.getByLabel("Email");
  const zi = page.getByLabel("Ziua livrării");
  const salveaza = () => page.getByRole("button", { name: "Salvează comanda" }).click();

  await email.fill("nu-e-email");
  await zi.fill("2020-01-01");
  await salveaza();
  await expect(email).toHaveAccessibleDescription(/Adresa de email nu este corectă\./);
  await expect(zi).toHaveAccessibleDescription(/Ziua livrării nu poate fi în trecut\./);

  await zi.fill("9999-12-31");
  await salveaza();
  await expect(zi).toHaveAccessibleDescription(/cu cel mult 60 de zile înainte\./);

  await email.fill("client@example.test");
  await zi.fill(pentruCampData(urmatoarea([7])));
  await salveaza();
  await expect(zi).toHaveAccessibleDescription(/nu are livrare în această zi\. Zile de livrare: Lu, Ma, Mi, Jo, Vi, Sâ\./);
  await expect(email).not.toHaveAccessibleDescription(/nu este corectă/);
  await expect(page).toHaveURL(/\/panou\/comenzi\/nou$/);
});

test("prețul zero și reducerea cât prețul sunt refuzate", async ({ page }) => {
  const p = await produs();
  const o = await oferta(p.id);
  await intraCa(page, "admin");

  await page.goto(`/panou/produse/${p.id}`);
  await page.getByLabel("Publicat pe site").check();
  await page.getByLabel("Preț (lei)").fill("0");
  await page.getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByLabel("Preț (lei)")).toHaveAccessibleDescription(/preț mai mare decât zero/);

  await page.goto(`/panou/oferte/${o.id}`);
  await page.getByLabel("Felul ofertei").selectOption({ label: "Reducere în lei pe bucată" });
  await page.getByLabel("Reducerea pe bucată (lei)").fill("60");
  await page.getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByLabel("Reducerea pe bucată (lei)")).toHaveAccessibleDescription(/mai mică decât prețul/);

  expect((await db.produs.findUniqueOrThrow({ where: { id: p.id } })).pret).toBe(5000);
  expect((await db.oferta.findUniqueOrThrow({ where: { id: o.id } })).tip).toBe("PROCENT");
  await db.oferta.delete({ where: { id: o.id } });

  // nici o dată salvată greșit nu dă produsul gratis
  const calcul = calculeazaCos({
    linii: [{ produsId: "a", cantitate: 1 }],
    produse: new Map([["a", { id: "a", pret: 5000, garantie: 0, reduceriCantitate: [] }]]),
    oferte: [{ id: "o", nume: "o", tip: "SUMA_FIXA", valoare: 6000, cumperi: null, primesti: null, produseIds: ["a"] }],
  });
  expect(calcul.total).toBe(5000);
});

test("ofertele de grup pe același produs dau varianta cea mai ieftină, în orice ordine", () => {
  const produs = { id: "a", pret: 5000, garantie: 0, reduceriCantitate: [] };
  const oferta = (id: string, tip: "PRET_PACHET" | "CUMPERI_X_PRIMESTI_Y" | "PROCENT", valoare: number, bucati = 1) => ({
    id,
    nume: id,
    tip,
    valoare,
    cumperi: 2,
    primesti: 1,
    produseIds: Array<string>(bucati).fill("a"),
  });
  const platit = (cantitate: number, oferte: ReturnType<typeof oferta>[]) =>
    [oferte, [...oferte].reverse()].map((lista) => {
      const c = calculeazaCos({ linii: [{ produsId: "a", cantitate }], produse: new Map([["a", produs]]), oferte: lista });
      return c.total;
    });

  const doiLa90 = oferta("doi", "PRET_PACHET", 9000, 2);
  const treiLa120 = oferta("trei", "PRET_PACHET", 12000, 3);
  const doiPlusUnu = oferta("gratis", "CUMPERI_X_PRIMESTI_Y", 0);
  const treiLa90 = oferta("ieftin", "PRET_PACHET", 9000, 3);
  expect(platit(3, [doiLa90, treiLa120])).toEqual([12000, 12000]);
  expect(platit(3, [doiPlusUnu, treiLa90])).toEqual([9000, 9000]);
  // ambele se iau în același coș: fiecare cu prețul din pagina ei
  expect(platit(5, [doiPlusUnu, doiLa90])).toEqual([19000, 19000]);
  // bucata rămasă în afara seriei păstrează reducerea ei
  expect(platit(4, [doiPlusUnu, oferta("zece", "PROCENT", 10)])).toEqual([14500, 14500]);
  // la cantitatea maximă a coșului căutarea rămâne exactă
  expect(platit(999, [doiLa90, treiLa120, doiPlusUnu])).toEqual([3_330_000, 3_330_000]);
});

/** O reducere în lei pe bucată, publicată. */
async function reducereFixa(produsId: string, lei: number, extra: { incepeLa?: Date; seTerminaLa?: Date; retrasaLa?: Date } = {}) {
  const o = await oferta(produsId);
  return db.oferta.update({
    where: { id: o.id },
    data: { tip: "SUMA_FIXA", valoare: lei * 100, publicat: true, seTerminaLa: null, ...extra },
  });
}

async function schimbaPretul(page: Page, produsId: string, lei: string) {
  await page.goto(`/panou/produse/${produsId}`);
  await page.getByLabel("Preț (lei)").fill(lei);
  await page.getByRole("button", { name: "Salvează" }).click();
}

test("o ofertă încheiată sau retrasă nu oprește ieftinirea", async ({ page }) => {
  const p = await produs();
  const oferte = [
    await reducereFixa(p.id, 30, { seTerminaLa: new Date("2025-02-01T00:00:00Z") }),
    await reducereFixa(p.id, 30, { retrasaLa: new Date("2025-02-01T00:00:00Z") }),
  ];
  await intraCa(page, "admin");
  await schimbaPretul(page, p.id, "25");
  await expect(page.getByText("Modificările au fost salvate").first()).toBeVisible();
  expect((await db.produs.findUniqueOrThrow({ where: { id: p.id } })).pret).toBe(2500);

  // oferta veche, cu reducerea acum peste preț, se mai poate corecta la texte
  await page.goto(`/panou/oferte/${oferte[0].id}`);
  await page.getByLabel("Rezumat").first().fill("Încheiată, cu textul corectat.");
  await page.getByRole("button", { name: "Salvează" }).click();
  await expect(page.getByText("Modificările au fost salvate").first()).toBeVisible();
  await db.oferta.deleteMany({ where: { id: { in: oferte.map((o) => o.id) } } });
});

for (const [stare, extra] of [
  ["activă", {}],
  ["programată", { incepeLa: new Date(Date.now() + 30 * 86_400_000) }],
] as const) {
  test(`o ofertă ${stare} oprește prețul sub reducere, și când alta retrasă este prima`, async ({ page }) => {
    const p = await produs();
    const oferte = [
      await reducereFixa(p.id, 30, { retrasaLa: new Date("2025-02-01T00:00:00Z") }),
      await reducereFixa(p.id, 30, extra),
    ];
    await intraCa(page, "admin");
    await schimbaPretul(page, p.id, "20");
    await expect(page.getByLabel("Preț (lei)")).toHaveAccessibleDescription(new RegExp(`reducerea din oferta „${oferte[1].nume}”`));
    expect((await db.produs.findUniqueOrThrow({ where: { id: p.id } })).pret).toBe(5000);
    await db.oferta.deleteMany({ where: { id: { in: oferte.map((o) => o.id) } } });
  });
}
