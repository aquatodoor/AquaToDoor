/** RSS 2.0 scris de mână: câteva câmpuri, toate trecute prin `xml`. */
export const xml = (text: string) =>
  text
    // caracterele de control nu sunt permise în XML
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

type Flux = {
  titlu: string;
  descriere: string;
  limba: string;
  legatura: string;
  adresa: string;
  articole: { titlu: string; rezumat: string; categorie: string; publicatLa: string | null; legatura: string }[];
};

export function fluxRss({ titlu, descriere, limba, legatura, adresa, articole }: Flux) {
  const elemente = articole.map((a) =>
    [
      "<item>",
      `<title>${xml(a.titlu)}</title>`,
      `<link>${xml(a.legatura)}</link>`,
      `<guid isPermaLink="true">${xml(a.legatura)}</guid>`,
      `<description>${xml(a.rezumat)}</description>`,
      `<category>${xml(a.categorie)}</category>`,
      a.publicatLa ? `<pubDate>${new Date(a.publicatLa).toUTCString()}</pubDate>` : "",
      "</item>",
    ].join(""),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    `<title>${xml(titlu)}</title>`,
    `<link>${xml(legatura)}</link>`,
    `<description>${xml(descriere)}</description>`,
    `<language>${xml(limba)}</language>`,
    `<atom:link href="${xml(adresa)}" rel="self" type="application/rss+xml"/>`,
    ...elemente,
    "</channel></rss>",
  ].join("\n");
}
