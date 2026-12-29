"use client";
/**
 * `next/link` în limba paginii: codul scrie adresa românească, iar la /ru primește
 * prefixul. Limba vine din layout, nu din adresă, ca să meargă și la prerandare.
 */
import NextLink from "next/link";
import { createContext, useContext, type ComponentProps } from "react";
import { localizeaza } from "@/lib/seo/limbi";

const Context = createContext("ro");

export const useLimba = () => useContext(Context);

export function LimbaProvider({ limba, children }: { limba: string; children: React.ReactNode }) {
  return <Context value={limba}>{children}</Context>;
}

export default function Legatura({ href, ...restul }: ComponentProps<typeof NextLink>) {
  const limba = useLimba();
  return <NextLink {...restul} href={typeof href === "string" ? localizeaza(href, limba) : href} />;
}
