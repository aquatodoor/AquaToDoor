import Link from "@/componente/magazin/Legatura";
import { cuPretAcum } from "@/componente/acasa/date";
import { FormCautare } from "@/componente/magazin/FormCautare";
import { ListaCategorii } from "@/componente/magazin/ListaCategorii";
import { GrilaProduse } from "@/componente/magazin/Vitrina";
import type { Dictionar } from "@/dictionare/ro";
import { cauta } from "@/lib/date/in-limba";
import { preturiCuOferta } from "@/lib/date/in-limba";

/** Formularul cu ce s-a căutat și rezultatele. Fără termen rămân categoriile. */
export async function RezultateCautare({ dict, searchParams }: { dict: Dictionar; searchParams: PageProps<"/[limba]/cautare">["searchParams"] }) {
  const { q } = await searchParams;
  const termen = (Array.isArray(q) ? q[0] : (q ?? "")).trim().slice(0, 80);
  const rezultate = termen ? await cauta(termen) : null;
  const preturi = rezultate ? await preturiCuOferta() : {};
  const t = dict.cautare;
  const gol = rezultate && Object.values(rezultate).every((lista) => !lista.length);
  const grupuri = rezultate
    ? [
        { titlu: dict.sectiuni.categorii, legaturi: rezultate.categorii },
        { titlu: dict.sectiuni.oferte, legaturi: rezultate.oferte },
        { titlu: dict.sectiuni.articole, legaturi: rezultate.articole },
      ].filter((grup) => grup.legaturi.length)
    : [];

  return (
    <div className="space-y-10">
      <FormCautare key={termen} texte={t} valoare={termen} />
      {termen && !gol && <h2 className="text-2xl wrap-break-word">{t.rezultate.replace("{q}", () => termen)}</h2>}
      {gol && (
        <div className="space-y-2">
          <h2 className="text-2xl wrap-break-word">{t.niciunul.titlu.replace("{q}", () => termen)}</h2>
          <p className="text-ink-slab">{t.niciunul.text}</p>
        </div>
      )}
      {rezultate && <GrilaProduse produse={cuPretAcum(rezultate.produse, preturi)} dict={dict} />}
      {grupuri.map((grup) => (
        <section key={grup.titlu} className="space-y-3">
          <h2 className="text-xl">{grup.titlu}</h2>
          <ul className="divide-y border-y">
            {grup.legaturi.map((legatura) => (
              <li key={legatura.href}>
                <Link href={legatura.href} className="block py-3 text-primary underline-offset-4 hover:underline">
                  {legatura.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {(!termen || gol) && <ListaCategorii dict={dict} />}
    </div>
  );
}
