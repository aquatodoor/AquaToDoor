/**
 * Imaginile scenei de sus: ce scenă, la ce mărime, cu câte eșantioane.
 * Produsele sunt în scripts/produse.
 * Peste 500-600 de eșantioane, după curățarea de zgomot, diferența nu se mai vede.
 */
export type Imagine = {
  nume: string;
  scena: string;
  latime: number;
  inaltime: number;
  esantioane: number;
  calitate?: number;
};

export const imagini: Imagine[] = [
  { nume: "erou-lat", scena: "erou-lat", latime: 2800, inaltime: 1400, esantioane: 500, calitate: 86 },
  { nume: "erou-panoramic", scena: "erou-panoramic", latime: 3840, inaltime: 960, esantioane: 450, calitate: 86 },
  { nume: "erou-inalt", scena: "erou-inalt", latime: 1200, inaltime: 1500, esantioane: 600, calitate: 88 },
];
