import { Iconita } from "@/componente/ui/Iconita";
import { formatLei } from "@/lib/preturi/format";

export type TexteBaraLivrare = {
  eticheta: string;
  /** Conține `{suma}`. */
  pana: string;
  atins: string;
  moneda: string;
};

/**
 * Progresul spre livrarea gratuită. Pragul vine din datele zonei, niciodată
 * scris în componentă.
 */
export function BaraLivrare({ subtotal, prag, texte }: { subtotal: number; prag: number; texte: TexteBaraLivrare }) {
  const procent = Math.min(100, Math.round((subtotal * 100) / prag));
  const atins = subtotal >= prag;
  const mesaj = atins ? texte.atins : texte.pana.replace("{suma}", `${formatLei(prag - subtotal)} ${texte.moneda}`);

  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-sm font-bold">
        <Iconita nume={atins ? "bifa" : "camion"} className={atins ? "size-5 text-succes" : "size-5 text-primary"} />
        {mesaj}
      </p>
      <div
        role="progressbar"
        aria-label={texte.eticheta}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={procent}
        aria-valuetext={mesaj}
        className="relative h-2 overflow-hidden rounded-full bg-fundal-adanc"
      >
        <span
          className="absolute inset-y-0 -left-full w-full bg-primary transition-transform duration-500 ease-apa"
          style={{ transform: `translateX(${procent}%)` }}
        />
      </div>
    </div>
  );
}
