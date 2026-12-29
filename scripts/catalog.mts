/**
 * Pune în baza de date catalogul cerut de proprietar: categoriile, produsele,
 * pozele și termenul de livrare. Se poate rula de mai multe ori: un produs
 * existent își schimbă numai poza provizorie, familia și traducerea lipsă, iar
 * prețul, stocul și textele puse din panou rămân.
 *
 *   node scripts/catalog.mts           arată ce ar schimba
 *   node scripts/catalog.mts scrie     schimbă
 *
 * Folosește DATABASE_URL, deci lucrează și cu Atlas. `pret: 0` înseamnă „preț la
 * cerere”: produsul se vede, dar nu se comandă până la completarea prețului în panou.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { categorii as structura } from "../lib/date/date-test.ts";
import { salveazaImagine, type DosarStocare } from "../lib/stocare/index.ts";
import { asiguraBaza, cuClient, incarcaMediu, radacina } from "./baza.mts";

const TERMEN = { ro: "1-3 zile lucrătoare", ru: "1-3 рабочих дня" };
/** Categoriile care și-au schimbat adresa; cea veche trimite la cea nouă. */
const redenumite = [{ din: "apa-9-litri", in: "bidoane" }];
const categoriiRu: Record<string, string> = {
  "sticle-mici": "Вода в маленьких бутылках",
  "sticle-medii": "Вода в средних бутылках",
  bidoane: "Вода в бутылях",
  pachete: "Упаковки воды",
  "dozatoare-hotfrost": "Кулеры и диспенсеры HotFrost",
  "pompe-si-accesorii": "Помпы и аксессуары",
  pahare: "Одноразовые стаканы",
};

type Text = { nume: string; rezumat: string; descriere: string; alt: string };
type Produs = { slug: string; sku: string; categorie: string; volumMl: number; unitati?: number; pret?: number; stoc?: number; familie?: string; producator?: string; imagine: string; ro: Text; ru: Text };

const FAMILIE = "Apă potabilă AquaToDoor";
const pahare = (ml: number) => Math.floor(ml / 250);

const apa = (p: Omit<Produs, "familie">): Produs => ({ ...p, familie: FAMILIE });
const produse: Produs[] = [
  apa({
    slug: "apa-0-25-litri", sku: "ST-025L", categorie: "sticle-mici", volumMl: 250, imagine: "produs-sticla-025",
    ro: {
      nume: "Apă potabilă, sticlă de 0,25 litri",
      rezumat: "Cât un pahar: pentru ședințe, evenimente și ghiozdanul copilului.",
      descriere: "Sticla de 250 ml ține exact cât un pahar, deci se bea dintr-o dată și nu rămâne deschisă. Încape în ghiozdan, în poșetă și pe masa de ședințe. Patru sticle fac un litru.",
      alt: "Sticlă de 0,25 litri cu apă potabilă AquaToDoor, pe o stâncă lângă un lac de munte",
    },
    ru: {
      nume: "Питьевая вода, бутылка 0,25 литра",
      rezumat: "Ровно стакан: для встреч, мероприятий и школьного рюкзака.",
      descriere: "Бутылка 250 мл — это ровно один стакан: её выпивают сразу, и она не стоит открытой. Помещается в рюкзак, в сумку и на стол переговоров. Четыре бутылки — один литр.",
      alt: "Бутылка питьевой воды AquaToDoor 0,25 литра на камне у горного озера",
    },
  }),
  apa({
    slug: "apa-0-33-litri", sku: "ST-033L", categorie: "sticle-mici", volumMl: 330, imagine: "produs-sticla-033",
    ro: {
      nume: "Apă potabilă, sticlă de 0,33 litri",
      rezumat: "Puțin mai mult decât un pahar, pentru drum și pentru masă.",
      descriere: "Sticla de 330 ml este măsura care se pune lângă farfurie, la restaurant sau la o masă de prânz la birou. Trei sticle fac aproape un litru. Încape în suportul de pahar din mașină.",
      alt: "Sticlă de 0,33 litri cu apă potabilă AquaToDoor, cu un lac de munte în spate",
    },
    ru: {
      nume: "Питьевая вода, бутылка 0,33 литра",
      rezumat: "Чуть больше стакана: в дорогу и к обеду.",
      descriere: "Бутылку 330 мл удобно поставить рядом с тарелкой — в ресторане или на обеде в офисе. Три бутылки — почти литр. Помещается в подстаканник автомобиля.",
      alt: "Бутылка питьевой воды AquaToDoor 0,33 литра на фоне горного озера",
    },
  }),
  apa({
    slug: "apa-0-75-litri", sku: "ST-075L", categorie: "sticle-mici", volumMl: 750, imagine: "produs-sticla-075",
    ro: {
      nume: "Apă potabilă, sticlă de 0,75 litri",
      rezumat: "Trei pahare într-o sticlă care încă se ține ușor în mână.",
      descriere: "Sticla de 750 ml ține trei pahare de 250 ml. Este potrivită pentru sală, pentru un drum mai lung sau pentru o dimineață la birou, fără să umpli din nou. Capacul se închide la loc.",
      alt: "Sticlă de 0,75 litri cu apă potabilă AquaToDoor, pe o stâncă în lumina dimineții",
    },
    ru: {
      nume: "Питьевая вода, бутылка 0,75 литра",
      rezumat: "Три стакана в бутылке, которую ещё легко держать в руке.",
      descriere: "В бутылке 750 мл три стакана по 250 мл. Подходит для спортзала, долгой дороги или утра в офисе. Крышка закрывается обратно.",
      alt: "Бутылка питьевой воды AquaToDoor 0,75 литра на камне в утреннем свете",
    },
  }),
  apa({
    slug: "apa-1-litru", sku: "ST-1L", categorie: "sticle-medii", volumMl: 1000, imagine: "produs-sticla-1",
    ro: {
      nume: "Apă potabilă, sticlă de 1 litru",
      rezumat: "Patru pahare, pentru birou și pentru masa de acasă.",
      descriere: "Sticla de 1 litru ține patru pahare de 250 ml și stă ușor pe birou sau în ușa frigiderului. Cu ea socotești simplu câtă apă ai băut: jumătate de sticlă înseamnă jumătate de litru.",
      alt: "Sticlă de 1 litru cu apă potabilă AquaToDoor, cu munți înzăpeziți în spate",
    },
    ru: {
      nume: "Питьевая вода, бутылка 1 литр",
      rezumat: "Четыре стакана: для офиса и домашнего стола.",
      descriere: "В литровой бутылке четыре стакана по 250 мл. Она легко стоит на рабочем столе и в дверце холодильника. По ней просто считать выпитое: полбутылки — это пол-литра.",
      alt: "Бутылка питьевой воды AquaToDoor 1 литр на фоне заснеженных гор",
    },
  }),
  apa({
    slug: "apa-1-5-litri", sku: "ST-15L", categorie: "sticle-medii", volumMl: 1500, imagine: "produs-sticla-15",
    ro: {
      nume: "Apă potabilă, sticlă de 1,5 litri",
      rezumat: "Șase pahare: sticla de pus pe masă, la prânz.",
      descriere: "Sticla de 1,5 litri ține șase pahare de 250 ml, cât pentru masa unei familii de trei persoane, câte două pahare de fiecare. Șase astfel de sticle fac 9 litri, cât un bidon.",
      alt: "Sticlă de 1,5 litri cu apă potabilă AquaToDoor, lângă un lac de munte",
    },
    ru: {
      nume: "Питьевая вода, бутылка 1,5 литра",
      rezumat: "Шесть стаканов: бутылка на обеденный стол.",
      descriere: "В бутылке 1,5 литра шесть стаканов по 250 мл — на обед семьи из трёх человек, по два стакана каждому. Шесть таких бутылок — это 9 литров, как одна бутыль.",
      alt: "Бутылка питьевой воды AquaToDoor 1,5 литра у горного озера",
    },
  }),
  apa({
    slug: "apa-2-litri", sku: "ST-2L", categorie: "sticle-medii", volumMl: 2000, imagine: "produs-sticla-2",
    ro: {
      nume: "Apă potabilă, sticlă de 2 litri",
      rezumat: "Opt pahare, pentru familie și pentru gătit.",
      descriere: "Sticla de 2 litri ține opt pahare de 250 ml. Este cea mai mare sticlă care se toarnă comod cu o mână și ajunge pentru o oală de supă sau pentru ceaiul întregii familii.",
      alt: "Sticlă de 2 litri cu apă potabilă AquaToDoor, pe o stâncă lângă apă",
    },
    ru: {
      nume: "Питьевая вода, бутылка 2 литра",
      rezumat: "Восемь стаканов: для семьи и для готовки.",
      descriere: "В бутылке 2 литра восемь стаканов по 250 мл. Из неё ещё удобно наливать одной рукой, и её хватает на кастрюлю супа или на чай для всей семьи.",
      alt: "Бутылка питьевой воды AquaToDoor 2 литра на камне у воды",
    },
  }),
  apa({
    slug: "apa-bidon-6-litri", sku: "BID-6L", categorie: "bidoane", volumMl: 6000, imagine: "produs-bidon-6",
    ro: {
      nume: "Apă potabilă în bidon, 6 litri",
      rezumat: "Bidonul cel mai ușor de cărat, cu mâner, pentru bucătărie.",
      descriere: `Bidonul de 6 litri are mâner și cântărește cam 6 kg, deci îl ridică aproape oricine. Din el ies ${pahare(6000)} de pahare de 250 ml. Stă pe blatul din bucătărie, la îndemână pentru gătit și pentru cafea.`,
      alt: "Bidon de 6 litri cu apă potabilă AquaToDoor, cu mâner albastru, pe o stâncă",
    },
    ru: {
      nume: "Питьевая вода в бутыли, 6 литров",
      rezumat: "Самая лёгкая бутыль с ручкой — для кухни.",
      descriere: `Бутыль 6 литров с ручкой весит около 6 кг, её поднимет почти каждый. Это ${pahare(6000)} стакана по 250 мл. Стоит на кухонной столешнице, под рукой для готовки и кофе.`,
      alt: "Бутыль питьевой воды AquaToDoor 6 литров с синей ручкой на камне",
    },
  }),
  apa({
    slug: "apa-bidon-19-litri", sku: "BID-19L", categorie: "bidoane", volumMl: 19000, imagine: "produs-bidon-19",
    ro: {
      nume: "Apă potabilă în bidon, 19 litri",
      rezumat: "Bidonul pentru dozator și cooler, la birou și acasă.",
      descriere: `Bidonul de 19 litri se pune pe dozatorul de apă sau se folosește cu o pompă. Din el ies ${pahare(19000)} de pahare de 250 ml. Plin, cântărește cam 19 kg numai din apă: ridică-l cu ambele mâini sau în doi.`,
      alt: "Bidon de 19 litri pentru dozator, cu apă potabilă AquaToDoor, lângă un lac de munte",
    },
    ru: {
      nume: "Питьевая вода в бутыли, 19 литров",
      rezumat: "Бутыль для кулера и диспенсера, в офис и домой.",
      descriere: `Бутыль 19 литров ставят на кулер или используют с помпой. Это ${pahare(19000)} стаканов по 250 мл. Одной воды в ней около 19 кг: поднимайте двумя руками или вдвоём.`,
      alt: "Бутыль питьевой воды AquaToDoor 19 литров для кулера у горного озера",
    },
  }),
  {
    slug: "dozator-hotfrost-de-podea", sku: "HF-PODEA", categorie: "dozatoare-hotfrost", producator: "HotFrost", volumMl: 0, imagine: "dozator-podea",
    ro: {
      nume: "Dozator de apă HotFrost, de podea",
      rezumat: "Stă singur lângă perete, cu bidonul de 19 litri deasupra.",
      descriere: "Dozatorul de podea se folosește cu bidonul de 19 litri și se potrivește la birou, în sala de așteptare sau într-o bucătărie cu loc liber. Fotografia este de prezentare: modelele HotFrost disponibile, dimensiunile și prețul ți le spunem la cerere.",
      alt: "Dozator de apă de podea, cu bidon de 19 litri deasupra, imagine de prezentare",
    },
    ru: {
      nume: "Напольный кулер для воды HotFrost",
      rezumat: "Стоит у стены сам по себе, бутыль 19 литров сверху.",
      descriere: "Напольный кулер работает с бутылью 19 литров и подходит для офиса, приёмной или кухни, где есть место. Фото для примера: доступные модели HotFrost, размеры и цену мы сообщим по запросу.",
      alt: "Напольный кулер для воды с бутылью 19 литров, фото для примера",
    },
  },
  {
    slug: "dozator-hotfrost-de-masa", sku: "HF-MASA", categorie: "dozatoare-hotfrost", producator: "HotFrost", volumMl: 0, imagine: "dozator-masa",
    ro: {
      nume: "Dozator de apă HotFrost, de masă",
      rezumat: "Pentru blat, acolo unde pe podea nu e loc.",
      descriere: "Dozatorul de masă se pune pe un blat solid și ține bidonul de 19 litri deasupra. Verifică înainte ca blatul să suporte aparatul și bidonul plin. Fotografia este de prezentare: modelele HotFrost disponibile și prețul ți le spunem la cerere.",
      alt: "Dozator de apă de masă, cu bidon de 19 litri deasupra, imagine de prezentare",
    },
    ru: {
      nume: "Настольный кулер для воды HotFrost",
      rezumat: "На столешницу, когда на полу нет места.",
      descriere: "Настольный кулер ставят на прочную столешницу, бутыль 19 литров находится сверху. Заранее проверьте, выдержит ли столешница аппарат с полной бутылью. Фото для примера: доступные модели HotFrost и цену мы сообщим по запросу.",
      alt: "Настольный кулер для воды с бутылью 19 литров, фото для примера",
    },
  },
  {
    slug: "pompa-manuala-pentru-bidon", sku: "POMPA-M", categorie: "pompe-si-accesorii", volumMl: 0, imagine: "pompa-manuala",
    ro: {
      nume: "Pompă manuală pentru bidon",
      rezumat: "Se fixează pe gâtul bidonului și merge fără curent.",
      descriere: "Apeși pe capul pompei și apa urcă din bidon direct în pahar, fără să ridici bidonul. Nu are nevoie de curent, deci merge și la țară, și pe terasă. Fotografia este de prezentare. Spune-ne ce bidon ai, ca să verificăm potrivirea.",
      alt: "Pompă manuală albă cu albastru, fixată pe gâtul unui bidon cu apă",
    },
    ru: {
      nume: "Ручная помпа для бутыли",
      rezumat: "Крепится на горлышко бутыли и работает без электричества.",
      descriere: "Нажимаете на головку помпы — и вода поднимается из бутыли прямо в стакан, бутыль поднимать не нужно. Электричество не требуется: подходит для дачи и террасы. Фото для примера. Скажите, какая у вас бутыль, и мы проверим совместимость.",
      alt: "Бело-синяя ручная помпа на горлышке бутыли с водой",
    },
  },
  {
    slug: "pompa-electrica-pentru-bidon", sku: "POMPA-E", categorie: "pompe-si-accesorii", volumMl: 0, imagine: "pompa-electrica",
    ro: {
      nume: "Pompă electrică pentru bidon",
      rezumat: "Cu acumulator: apeși un buton și torni.",
      descriere: "Pompa electrică are acumulator și pornește de la un buton, comod când umpli o oală sau o carafă. Bidonul rămâne pe podea. Fotografia este de prezentare. Spune-ne ce bidon ai, ca să verificăm potrivirea.",
      alt: "Pompă electrică albă cu robinet metalic, fixată pe un bidon cu apă",
    },
    ru: {
      nume: "Электрическая помпа для бутыли",
      rezumat: "На аккумуляторе: нажали кнопку — и наливаете.",
      descriere: "Электрическая помпа работает от аккумулятора и включается кнопкой — удобно, когда наполняете кастрюлю или графин. Бутыль остаётся на полу. Фото для примера. Скажите, какая у вас бутыль, и мы проверим совместимость.",
      alt: "Белая электрическая помпа с металлическим краном на бутыли с водой",
    },
  },
  {
    slug: "pahare-de-unica-folosinta-180-ml", sku: "PAH-180-50", categorie: "pahare", volumMl: 0, unitati: 50, pret: 4100, stoc: 40, imagine: "pahare",
    ro: {
      nume: "Pahare de unică folosință, 180 ml, 50 bucăți",
      rezumat: "Un set de 50 de pahare, pentru dozator, birou și evenimente.",
      descriere: "Setul are 50 de pahare de 180 ml. La două pahare de fiecare om, ajunge pentru 25 de persoane. Ține-le în ambalaj, lângă dozator, ca să rămână curate.",
      alt: "Teanc de pahare albe de unică folosință de 180 ml și două pahare alături",
    },
    ru: {
      nume: "Одноразовые стаканы, 180 мл, 50 штук",
      rezumat: "Набор из 50 стаканов: к кулеру, в офис и на мероприятия.",
      descriere: "В наборе 50 стаканов по 180 мл. По два стакана на человека — хватит на 25 человек. Храните их в упаковке рядом с кулером, чтобы оставались чистыми.",
      alt: "Стопка белых одноразовых стаканов 180 мл и два стакана рядом",
    },
  },
];

/** Produsele care erau deja în magazin: numai poza, familia și traducerea. */
const existente: { slug: string; imagine: string; familie?: string; alt: string; ru: Text }[] = [
  {
    slug: "apa-bidon-9-litri", imagine: "produs-bidon", familie: FAMILIE,
    alt: "Bidon de 9 litri cu apă potabilă AquaToDoor, cu mâner, pe o stâncă lângă un lac de munte",
    ru: {
      nume: "Питьевая вода в бутыли, 9 литров",
      rezumat: "Бутыль 9 литров для кухни или офиса.",
      descriere: "В бутыли 9 литров столько же воды, сколько в шести бутылках по 1,5 литра, но в одной ёмкости. Это 36 стаканов по 250 мл. Храните её в чистом сухом месте, вдали от солнца и источников тепла.",
      alt: "Бутыль питьевой воды AquaToDoor 9 литров с ручкой на камне у горного озера",
    },
  },
  {
    slug: "apa-0-5-litri-12-sticle", imagine: "produs-sticla-05", familie: FAMILIE,
    alt: "Sticlă de 0,5 litri cu apă potabilă AquaToDoor, pe o stâncă lângă un lac de munte",
    ru: {
      nume: "Питьевая вода 0,5 литра, 12 бутылок",
      rezumat: "Упаковка из 12 бутылок по 0,5 литра, всего 6 литров.",
      descriere: "Двенадцать бутылок по полулитра — это 6 литров воды, разделённой на порции. Удобно брать в дорогу, в школу и на тренировку.",
      alt: "Бутылка питьевой воды AquaToDoor 0,5 литра на камне у горного озера",
    },
  },
  {
    slug: "pachet-2-bidoane-9-litri", imagine: "oferta-bidoane",
    alt: "Două bidoane de 9 litri cu apă potabilă AquaToDoor, pe o stâncă lângă un lac de munte",
    ru: {
      nume: "Набор из двух бутылей по 9 литров",
      rezumat: "Две бутыли по 9 литров, всего 18 литров.",
      descriere: "Две бутыли по 9 литров — это 18 литров, или 72 стакана по 250 мл. Одну открываете, вторая остаётся про запас.",
      alt: "Две бутыли питьевой воды AquaToDoor по 9 литров на камне у горного озера",
    },
  },
];

const scrie = process.argv[2] === "scrie";
incarcaMediu();
// pozele provizorii stau în proiect, ca să le aibă și magazinul de pe Vercel
process.env.DOSAR_IMAGINI = join(radacina, "resurse/imagini-demo");

async function poza(nume: string, dosar: DosarStocare, alt: string, altRu: string) {
  const continut = await readFile(join(radacina, "resurse/randari", `${nume}.webp`));
  return { ...(await salveazaImagine(continut, dosar, nume)), alt, altRu, provizorie: true };
}
const ru = (t: Text) => ({ publicat: true, nume: t.nume, rezumat: t.rezumat, continut: t.descriere, intrebari: [] });
/** Poza pusă din panou (neprovizorie) nu se înlocuiește. */
const provizorie = (i?: { provizorie: boolean } | null) => !i || i.provizorie;

const baza = await asiguraBaza();
try {
  await cuClient(async (db) => {
    const face = async (ce: string, cum: () => Promise<unknown>) => {
      console.log(`${scrie ? "" : "ar "}${ce}`);
      if (scrie) await cum();
    };
    for (const { din, in: noua } of redenumite) {
      const veche = await db.categorie.findUnique({ where: { slug: din } });
      if (veche && !(await db.categorie.findUnique({ where: { slug: noua } }))) {
        const { nume } = structura.find((c) => c.slug === noua)!;
        await face(`redenumi categoria ${din} în ${noua}`, () => db.categorie.update({ where: { id: veche.id }, data: { slug: noua, nume, h1: nume } }));
        const redirect = { deLa: `/produse/${din}`, catre: `/produse/${noua}` };
        await face(`trimite ${redirect.deLa} la ${redirect.catre}`, () => db.redirect.upsert({ where: { deLa: redirect.deLa }, create: redirect, update: redirect }));
      }
    }
    for (const [ordine, { slug, nume }] of structura.entries()) {
      const c = await db.categorie.findUnique({ where: { slug } });
      const traducere = { publicat: true, nume: categoriiRu[slug], intrebari: [] };
      const vineDin = redenumite.find((r) => r.in === slug)?.din;
      if (!c && !scrie && vineDin && (await db.categorie.findUnique({ where: { slug: vineDin } }))) continue;
      if (!c) await face(`adăuga categoria ${slug}`, () => db.categorie.create({ data: { slug, nume, h1: nume, introducere: "", ordine, publicat: true, ru: traducere } }));
      else if (c.ordine !== ordine || !c.ru) await face(`actualiza categoria ${slug}`, () => db.categorie.update({ where: { id: c.id }, data: { ordine, ...(c.ru ? {} : { ru: traducere }) } }));
    }
    const idCategorie = new Map((await db.categorie.findMany()).map((c) => [c.slug, c.id]));

    for (const p of existente) {
      const e = await db.produs.findUnique({ where: { slug: p.slug } });
      if (!e) continue;
      const imagine = provizorie(e.imagini[0]) ? await poza(p.imagine, "produse", p.alt, p.ru.alt) : null;
      if (e.familie === (p.familie ?? e.familie) && e.ru && (!imagine || e.imagini[0]?.cheie === imagine.cheie)) continue;
      await face(`actualiza ${p.slug}`, () =>
        db.produs.update({
          where: { id: e.id },
          data: { ...(imagine && { imagini: [imagine, ...e.imagini.slice(1)] }), ...(!e.familie && p.familie && { familie: p.familie }), ...(!e.ru && { ru: ru(p.ru) }) },
        }),
      );
    }
    for (const [i, p] of produse.entries()) {
      const e = await db.produs.findUnique({ where: { slug: p.slug } });
      if (e && !provizorie(e.imagini[0])) continue;
      const imagine = await poza(p.imagine, "produse", p.ro.alt, p.ru.alt);
      if (e) {
        if (e.imagini[0]?.cheie !== imagine.cheie) await face(`schimba poza la ${p.slug}`, () => db.produs.update({ where: { id: e.id }, data: { imagini: [imagine, ...e.imagini.slice(1)] } }));
        continue;
      }
      const { slug, sku, volumMl, unitati = 1, pret = 0, stoc = 0, familie, producator } = p;
      await face(`adăuga ${slug}${pret ? "" : " (preț la cerere)"}`, async () => {
        const creat = await db.produs.create({
          data: {
            slug, sku, volumMl, unitati, pret, stoc, familie, producator,
            pragStocMic: 5,
            nume: p.ro.nume,
            rezumat: p.ro.rezumat,
            descriere: p.ro.descriere,
            categorieId: idCategorie.get(p.categorie)!,
            imagini: [imagine],
            ru: ru(p.ru),
            ordine: 10 + i,
            publicat: true,
          },
        });
        if (pret) await db.istoricPret.create({ data: { produsId: creat.id, pret } });
      });
    }

    const oferta = await db.oferta.findUnique({ where: { slug: "reducere-bidon-9-litri" } });
    if (oferta && provizorie(oferta.imagine)) {
      const imagine = await poza("oferta-bidoane", "oferte", "Două bidoane de 9 litri cu apă potabilă AquaToDoor lângă un lac de munte", "Две бутыли воды AquaToDoor по 9 литров у горного озера");
      if (oferta.imagine?.cheie !== imagine.cheie) await face("schimba poza ofertei", () => db.oferta.update({ where: { id: oferta.id }, data: { imagine } }));
    }
    for (const b of await db.banner.findMany()) {
      if (!provizorie(b.imagineDesktop) || b.esteTest) continue;
      const imagine = await poza("banner-bidon", "bannere", "Bidon de 9 litri cu apă potabilă și un pahar cu apă, lângă un lac de munte", "Бутыль питьевой воды 9 литров и стакан воды у горного озера");
      if (b.imagineDesktop.cheie !== imagine.cheie) await face("schimba poza bannerului", () => db.banner.update({ where: { id: b.id }, data: { imagineDesktop: imagine, ...(b.imagineMobil && { imagineMobil: imagine }) } }));
    }
    for (const z of await db.zonaLivrare.findMany({ where: { esteTest: false } })) {
      if (z.termen !== TERMEN.ro) await face(`pune termenul „${TERMEN.ro}” la zona ${z.nume} (era „${z.termen}”)`, () => db.zonaLivrare.update({ where: { id: z.id }, data: { termen: TERMEN.ro, termenRu: TERMEN.ru } }));
    }
  });
  console.log(scrie ? "Gata." : "Numai citit. Pentru a schimba: node scripts/catalog.mts scrie");
} finally {
  await baza.opreste();
}
