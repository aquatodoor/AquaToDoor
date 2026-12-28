/**
 * Singurul set de iconițe al site-ului: desenate pe o grilă de 24, cu linia de
 * aceeași grosime la orice mărime (`non-scaling-stroke`), capete rotunde.
 * Culoarea vine din text (`currentColor`).
 */
const desene = {
  // coș de sticle: toartă, buză și două nervuri
  cos: "M8 9.5 10.5 4M16 9.5 13.5 4M3 9.5h18M4.5 9.5l1.4 9.1a1.6 1.6 0 0 0 1.6 1.4h9a1.6 1.6 0 0 0 1.6-1.4l1.4-9.1M9.5 13v3.5M14.5 13v3.5",
  // bidon cu gât și două nervuri
  sticla: "M10 3h4M10.5 3v3L8 9.5V19a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V9.5L13.5 6V3M8 12h8M8 16h8",
  camion: "M3 6.5h11v10H3zM14 9.5h4l3 3.5v3.5h-2M9 16.5h5M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  telefon: "M5 4h3.5l1.8 4.6-2.3 1.4a11.5 11.5 0 0 0 6 6l1.4-2.3 4.6 1.8V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4Z",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  inchide: "M6 6l12 12M18 6 6 18",
  bifa: "M4.5 12.5 9.5 17.5 19.5 6.5",
  "chevron-jos": "M6 9.5l6 6 6-6",
  "chevron-dreapta": "M9.5 6l6 6-6 6",
  sageata: "M4 12h16M14 6l6 6-6 6",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.5M12 7.5v.01",
  atentie: "M10.4 4.6 3 17.8A1.5 1.5 0 0 0 4.3 20h15.4a1.5 1.5 0 0 0 1.3-2.2L13.6 4.6a1.85 1.85 0 0 0-3.2 0ZM12 9.5v4.5M12 17v.01",
  eroare: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 9l6 6M15 9l-6 6",
  cautare: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.5 4.5",
  meniu: "M4 7h16M4 12h11M4 17h16",
  calendar: "M4 6.5h16V20H4zM4 10.5h16M8 3.5v5M16 3.5v5",
  ceas: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3.5 2",
  loc: "M12 21c-4-4.2-6.5-7.6-6.5-11a6.5 6.5 0 0 1 13 0c0 3.4-2.5 6.8-6.5 11ZM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  eticheta: "M3.5 12V4.5a1 1 0 0 1 1-1H12l8.5 8.5-8.5 8.5ZM8 8v.01",
  repeta: "M4 11a8 8 0 0 1 14-4.5L20 9M20 4v5h-5M20 13a8 8 0 0 1-14 4.5L4 15M4 20v-5h5",
  cladire: "M5 20.5v-16h9v16M14 9.5h5v11M3 20.5h18M8 8h3M8 11.5h3M8 15h3M16.5 13.5v.01M16.5 17v.01",
  document: "M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 12h6M9 16h6",
  scut: "M12 3.5 19.5 6v5.5c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9V6ZM8.5 12l2.5 2.5 4.5-5",
  sterge: "M4 7h16M9.5 7V4.5h5V7M6 7l1 13.5h10L18 7M10 11v5.5M14 11v5.5",
  email: "M3.5 6h17v12.5h-17zM4 6.5l8 6.5 8-6.5",
} as const;

export type NumeIconita = keyof typeof desene;

export const numeIconite = Object.keys(desene) as NumeIconita[];

export function Iconita({
  nume,
  className = "size-5",
  eticheta,
}: {
  nume: NumeIconita;
  className?: string;
  /** Text pentru cititoarele de ecran; fără el, iconița e decorativă. */
  eticheta?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      role={eticheta ? "img" : undefined}
      aria-label={eticheta}
      aria-hidden={eticheta ? undefined : true}
    >
      <path d={desene[nume]} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
