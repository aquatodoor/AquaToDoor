/** Lipește clasele, sărind peste cele false. */
export function cx(...clase: (string | false | null | undefined)[]): string {
  return clase.filter(Boolean).join(" ");
}
