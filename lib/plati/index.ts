/**
 * Plata. La lansare se plătește la livrare (firmele pot plăti și prin transfer,
 * pe baza facturii). Plata online stă în spatele interfeței `ProcesatorPlata`:
 * un procesator (maib sau altă bancă, MIA) se scrie după documentația lui
 * oficială, după semnarea contractului, și se adaugă în `procesatoare`. Cât
 * lista e goală, plata online nu apare nicăieri și nu este acceptată.
 *
 * Fără importuri: îl citesc și formularul din browser, și serverul.
 */
export type MetodaOffline = "NUMERAR_LA_LIVRARE" | "CARD_LA_LIVRARE" | "TRANSFER";
export type MetodaOnline = "CARD_ONLINE" | "MIA";
export type Metoda = MetodaOffline | MetodaOnline;

export type ProcesatorPlata = {
  metoda: MetodaOnline;
  /** Deschide plata unei comenzi deja create și spune unde pleacă clientul. */
  initiaza(comanda: { id: string; numar: number; total: number; urlRevenire: string }): Promise<{
    urlPlata: string;
    referinta: string;
  }>;
  /** Verifică semnătura notificării de la bancă; `null` dacă nu e a ei. */
  verificaNotificare(cerere: Request): Promise<{ referinta: string; platita: boolean } | null>;
};

export const procesatoare: ProcesatorPlata[] = [];

/** „Card la curier” se adaugă aici numai după ce curierul are terminal. */
const laLivrare: MetodaOffline[] = ["NUMERAR_LA_LIVRARE"];

export function metodeDisponibile(firma: boolean): Metoda[] {
  return [...laLivrare, ...(firma ? (["TRANSFER"] as const) : []), ...procesatoare.map((p) => p.metoda)];
}
