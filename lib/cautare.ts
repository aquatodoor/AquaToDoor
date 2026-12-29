/** Potrivirea din căutare. Fără importuri, ca testele să o ruleze direct. */
const simplu = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    // „л”, „литр”, „литра”, „литров” înseamnă același lucru cu „l” (și lipite de cifră)
    .replace(/(?<!\p{L})(л|литр(а|ов|ы)?)(?!\p{L})/gu, "l")
    .replace(/(\d)\.(\d)/g, "$1,$2")
    .replace(/(\d)\s*(l\b|litri\b)/g, "$1 $2");

/** Tot ce nu e literă (din orice alfabet), cifră sau virgulă. */
const SEPARATOR = /[^\p{L}\p{N},]+/u;

/**
 * Toate cuvintele căutate trebuie să se regăsească. Cifrele și literele singure
 * se potrivesc numai ca un cuvânt întreg: „9 l” nu găsește „19 litri”, iar „l”
 * este același lucru cu „litri”.
 */
export function potriveste(termen: string): (text: string) => boolean {
  const cuvinte = simplu(termen)
    .split(SEPARATOR)
    .filter(Boolean)
    .slice(0, 8);
  return (text) => {
    if (!cuvinte.length) return false;
    const continut = simplu(text);
    const intregi = new Set(continut.split(SEPARATOR));
    return cuvinte.every((cuvant) => {
      if (cuvant === "l") return intregi.has("l") || intregi.has("litri");
      return cuvant.length < 2 || /^[\d,]+$/.test(cuvant) ? intregi.has(cuvant) : continut.includes(cuvant);
    });
  };
}
