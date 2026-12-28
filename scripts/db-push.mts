/** `npm run db:push`: aplică schema și indexurile; merge și cu Atlas. */
import { asiguraBaza, incarcaMediu, pregatesteSchema } from "./baza.mts";

incarcaMediu();
const baza = await asiguraBaza();
try {
  await pregatesteSchema();
  console.log("Schema și indexurile sunt aplicate.");
} finally {
  await baza.opreste();
}
