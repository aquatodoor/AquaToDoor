import "server-only";
import { PrismaClient } from "@prisma/client";

/** Un singur client pe proces; în dezvoltare supraviețuiește reîncărcărilor. */
const global_ = globalThis as typeof globalThis & { prisma?: PrismaClient };

export const prisma = global_.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") global_.prisma = prisma;
