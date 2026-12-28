/**
 * `npm run panou:admin -- adresa@exemplu.md "Numele"`: creează un administrator
 * real sau îi dă o parolă nouă. Cu `--fara-cod` îi resetează și codul din
 * aplicație (telefon pierdut).
 */
import { randomBytes } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { asiguraBaza, cuClient, incarcaMediu } from "./baza.mts";

incarcaMediu();

const argumente = process.argv.slice(2);
const faraCod = argumente.includes("--fara-cod");
const [email = "", nume = ""] = argumente.filter((a) => !a.startsWith("--"));

if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('Folosire: npm run panou:admin -- adresa@exemplu.md "Numele" [--fara-cod]');
  process.exit(1);
}

const baza = await asiguraBaza();
try {
  const parola = randomBytes(12).toString("base64url");
  const hash = await hashPassword(parola);
  await cuClient(async (db) => {
    const adresa = email.toLowerCase();
    const u = await db.user.upsert({
      where: { email: adresa },
      create: { email: adresa, name: nume || adresa, rol: "ADMINISTRATOR", emailVerified: true },
      update: { rol: "ADMINISTRATOR", activ: true, esteTest: false, ...(nume ? { name: nume } : {}) },
    });
    await db.account.deleteMany({ where: { userId: u.id, providerId: "credential" } });
    await db.account.create({ data: { userId: u.id, accountId: u.id, providerId: "credential", password: hash } });
    await db.session.deleteMany({ where: { userId: u.id } });
    if (faraCod) {
      await db.twoFactor.deleteMany({ where: { userId: u.id } });
      await db.user.update({ where: { id: u.id }, data: { twoFactorEnabled: false } });
    }
  });
  console.log(`Administrator: ${email.toLowerCase()}\nParola (o singură dată afișată): ${parola}`);
  console.log("La prima intrare configurezi codul din aplicație, apoi schimbă parola din „Contul meu”.");
} finally {
  await baza.opreste();
}
