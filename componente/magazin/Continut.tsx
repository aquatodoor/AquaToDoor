/**
 * `<main>` cu aceeași lățime și aceleași margini ca antetul și subsolul. Fără
 * `lat`, conținutul rămâne pe o coloană de citit, aliniată la stânga cu sigla;
 * o pagină cu grilă își cere singură lățimea, cu `data-lat` pe elementul ei.
 *
 * O pagină care începe cu scena de sus (`Erou`, primul element returnat, ca
 * fragment) primește toată lățimea și își pune singură `cadru` pe secțiuni.
 */
import { cx } from "@/lib/cx";

export function Continut({ children, lat = false }: { children: React.ReactNode; lat?: boolean }) {
  return (
    <main id="continut" tabIndex={-1} className="flex-1 overflow-x-clip">
      <div data-cadru-continut className={cx("cadru py-6 sm:py-10 cu-scena:max-w-none cu-scena:p-0", !lat && "fara-scena:[&>:not([data-lat])]:max-w-3xl")}>
        {children}
      </div>
    </main>
  );
}
