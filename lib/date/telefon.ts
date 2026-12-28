/**
 * `069 123 456`, `+373 69123456` -> `+37369123456` (E.164). `null` dacă nu e un
 * număr din Moldova sau un număr internațional complet. Fără importuri.
 */
export function normalizeazaTelefon(text: string): string | null {
  const curat = text.replace(/[\s().-]/g, "");
  if (/^0\d{8}$/.test(curat)) return `+373${curat.slice(1)}`;
  if (/^\+373\d{8}$/.test(curat)) return curat;
  if (/^00373\d{8}$/.test(curat)) return `+373${curat.slice(5)}`;
  // alte țări: numai scrise cu prefixul
  return /^\+(?!373)\d{8,15}$/.test(curat) ? curat : null;
}
