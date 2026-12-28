import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Intrare } from "@/componente/panou/Intrare";
import { panou as t } from "@/dictionare/panou";
import { utilizatorCurent } from "@/lib/auth/sesiune";

export const instant = false;
export const metadata: Metadata = { title: t.intrare.titlu };

export default async function PaginaIntrare() {
  if (await utilizatorCurent()) redirect("/panou");
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-panou border bg-suprafata p-6 shadow-mica sm:p-8">
        <p className="text-sm font-bold text-ink-slab">{t.titlu}</p>
        <h1 className="mt-1 mb-6 text-2xl">{t.intrare.titlu}</h1>
        <Intrare />
      </div>
    </main>
  );
}
