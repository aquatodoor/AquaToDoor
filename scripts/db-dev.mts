/** `npm run db:dev`: ține pornită baza locală până la Ctrl+C. */
import { cereBazaLocala, cuClient, incarcaMediu, portDeschis, pornesteMongo, portLocal, pregatesteSchema } from "./baza.mts";
import { populeazaStructura, populeazaTest } from "./populare.mts";

incarcaMediu();
cereBazaLocala();
const port = portLocal()!;

if (await portDeschis(port)) {
  console.log(`Baza de date rulează deja pe portul ${port}.`);
  process.exit(0);
}

const opreste = await pornesteMongo(port);
await pregatesteSchema();
await cuClient(async (db) => {
  await populeazaStructura(db);
  await populeazaTest(db);
});
console.log(`Baza de date locală merge pe portul ${port}. Ctrl+C o oprește.`);

const tine = setInterval(() => {}, 1 << 30);
for (const semnal of ["SIGINT", "SIGTERM"] as const) {
  process.once(semnal, async () => {
    clearInterval(tine);
    await opreste();
    process.exit(0);
  });
}
