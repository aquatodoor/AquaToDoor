/**
 * Adresa (slugul) făcută dintr-un nume: litere mici, cifre și cratime, fără
 * diacritice. Fișierul este folosit și în browser, de scripturi și de teste.
 */
export function faSlug(text: string): string {
  return (
    text
      // diacriticele românești se desfac în literă și semn, iar semnul se scoate
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80)
      .replace(/-+$/, "")
  );
}
