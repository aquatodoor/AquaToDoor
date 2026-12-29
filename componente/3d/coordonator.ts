/**
 * Cel mult o scenă activă în tot site-ul. O scenă nouă o închide pe cea veche
 * numai dacă aceea s-a depărtat de ecran sau i se mai vede doar o margine;
 * altfel așteaptă.
 */
export type Scena = { /** Cât din fereastră ocupă pe înălțime, 0–1. */ vizibil: () => number; sePoateInchide: () => boolean; inchide: () => void; incearca: () => void };

let activa: Scena | null = null;
const inPagina = new Set<Scena>();

export function inscrie(scena: Scena): () => void {
  inPagina.add(scena);
  return () => {
    inPagina.delete(scena);
    elibereaza(scena);
  };
}

/** Pragurile sunt depărtate, ca două scene vecine să nu-și ia locul una alteia la fiecare mișcare. */
const cedeaza = (veche: Scena, noua: Scena) => veche.vizibil() < 0.25 && noua.vizibil() > 0.5;

/** Cere dreptul de a porni. Fals: altă scenă e încă pe ecran. */
export function ocupa(scena: Scena): boolean {
  if (activa && activa !== scena) {
    if (!activa.sePoateInchide() && !cedeaza(activa, scena)) return false;
    // întâi trece rândul, ca închiderea să nu-i cheme și pe ceilalți
    const veche = activa;
    activa = scena;
    veche.inchide();
  }
  activa = scena;
  return true;
}

/** Scena s-a oprit; următoarea aflată aproape de ecran poate porni. */
export function elibereaza(scena: Scena) {
  if (activa !== scena) return;
  activa = null;
  queueMicrotask(anuntaPeCeilalti.bind(null, scena));
}

/** Scena activă s-a depărtat de ecran: cine așteaptă mai încearcă o dată. */
export function anuntaPeCeilalti(scena: Scena) {
  for (const alta of inPagina) if (alta !== scena) alta.incearca();
}
