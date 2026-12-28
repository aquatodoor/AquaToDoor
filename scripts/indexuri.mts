/** Indexurile pe care schema Prisma nu le poate descrie (docs/arhitectura.md, 4.4). */
import type { PrismaClient } from "@prisma/client";

export async function creeazaIndexuri(db: PrismaClient) {
  await db.$runCommandRaw({
    createIndexes: "Client",
    indexes: [{ key: { email: 1 }, name: "client_email_unic", unique: true, partialFilterExpression: { email: { $type: "string" } } }],
  });
  await db.$runCommandRaw({
    createIndexes: "CosSalvat",
    indexes: [{ key: { expiraLa: 1 }, name: "cos_expira", expireAfterSeconds: 0, partialFilterExpression: { expiraLa: { $type: "date" } } }],
  });
}
