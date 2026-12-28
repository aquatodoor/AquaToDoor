/** `npm run db:seed`: date marcate ca test, numai în baza locală. */
import { asiguraBaza, cereBazaLocala, cuClient, incarcaMediu, pregatesteSchema } from "./baza.mts";
import { fisierCont, populeazaStructura, populeazaTest } from "./populare.mts";

incarcaMediu();
cereBazaLocala();
const baza = await asiguraBaza();
try {
  await pregatesteSchema();
  await cuClient(async (db) => {
    await populeazaStructura(db);
    await populeazaTest(db);
  });
  console.log(`Datele de test sunt în bază. Conturile: ${fisierCont}`);
} finally {
  await baza.opreste();
}
