/** Textul unui articol, din blocurile lui (lib/blog/markdown.ts). */
import Link from "@/componente/magazin/Legatura";
import type { Bloc, Fragment } from "@/lib/blog/markdown";

const legatura = "font-bold text-primary underline underline-offset-4 wrap-anywhere hover:text-primary-hover";

function InText({ f }: { f: Fragment[] }) {
  return f.map((x, i) => {
    if (x.tip === "text") return x.text;
    if (x.tip === "cod")
      return (
        <code key={i} className="rounded-camp bg-spuma px-1.5 py-0.5 text-[0.9em] wrap-anywhere">
          {x.text}
        </code>
      );
    if (x.tip === "tare")
      return (
        <strong key={i}>
          <InText f={x.copii} />
        </strong>
      );
    if (x.tip === "accent")
      return (
        <em key={i}>
          <InText f={x.copii} />
        </em>
      );
    return x.href.startsWith("/") ? (
      <Link key={i} href={x.href} className={legatura}>
        <InText f={x.copii} />
      </Link>
    ) : (
      <a key={i} href={x.href} className={legatura} rel="noopener">
        <InText f={x.copii} />
      </a>
    );
  });
}

export function Markdown({ blocuri }: { blocuri: Bloc[] }) {
  return blocuri.map((b, i) => {
    switch (b.tip) {
      case "titlu":
        return b.nivel === 2 ? (
          <h2 key={i} id={b.id} className="mt-10 scroll-mt-4 border-t border-ink pt-4 text-2xl first:mt-0 lg:text-3xl">
            <InText f={b.continut} />
          </h2>
        ) : (
          <h3 key={i} id={b.id} className="mt-7 scroll-mt-4 text-xl">
            <InText f={b.continut} />
          </h3>
        );
      case "paragraf":
        return (
          <p key={i} className="mt-4">
            <InText f={b.continut} />
          </p>
        );
      case "citat":
        return (
          <blockquote key={i} className="mt-5 border-l-4 border-adanc bg-apa-pal px-5 py-4 font-titlu text-xl">
            <InText f={b.continut} />
          </blockquote>
        );
      case "lista": {
        const Lista = b.ordonata ? "ol" : "ul";
        return (
          <Lista key={i} className={`mt-4 space-y-2 pl-5 marker:text-primary ${b.ordonata ? "list-decimal" : "list-disc"}`}>
            {b.elemente.map((e, j) => (
              <li key={j} className="pl-1">
                <InText f={e} />
              </li>
            ))}
          </Lista>
        );
      }
      case "tabel":
        return (
          // un tabel lat se derulează în chenarul lui, nu lărgește pagina; focus pentru tastatură
          <div key={i} tabIndex={0} className="mt-5 overflow-x-auto rounded-panou border bg-suprafata">
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="bg-spuma">
                <tr>
                  {b.cap.map((c, j) => (
                    <th key={j} scope="col" className="px-3 py-3 align-bottom sm:px-4">
                      <InText f={c} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {b.randuri.map((r, j) => (
                  <tr key={j}>
                    {r.map((c, k) => (
                      <td key={k} className="px-3 py-2.5 align-top sm:px-4">
                        <InText f={c} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case "imagine":
        return (
          // dimensiunile nu se cunosc din text: imaginea stă într-un cadru 3:2, fără salturi
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={b.src} alt={b.alt} loading="lazy" width={1200} height={800} className="mt-5 aspect-3/2 w-full rounded-card bg-spuma object-contain" />
        );
    }
  });
}
