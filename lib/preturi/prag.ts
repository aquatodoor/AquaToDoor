/**
 * Ce prag de livrare gratuită se poate anunța pe tot site-ul. Unul singur e
 * adevărat peste tot numai dacă toate zonele îl au; altfel se spune pentru care
 * zonă este (cea implicită). Fără el, bara de sus nu promite nimic.
 */
type Zona = { nume: string; pragGratuit: number | null; implicita: boolean; esteTest: boolean };

export function alegePrag(zone: Zona[]) {
  const comun = zone.length > 0 && zone[0].pragGratuit !== null && zone.every((z) => z.pragGratuit === zone[0].pragGratuit);
  const zona = comun ? zone[0] : zone.find((z) => z.implicita && z.pragGratuit !== null);
  if (!zona || zona.pragGratuit === null) return null;
  return {
    suma: zona.pragGratuit,
    zona: comun ? null : zona.nume,
    esteTest: comun ? zone.some((z) => z.esteTest) : zona.esteTest,
  };
}
