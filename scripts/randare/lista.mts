/**
 * Imaginile statice ale site-ului: ce scenă, la ce mărime, cu câte eșantioane.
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
  ...["produs-bidon", "produs-bidon-pahar", "produs-bax", "produs-sticla-05", "produs-sticla-15"].map((nume) => ({
    nume,
    scena: nume,
    latime: 1000,
    inaltime: 1250,
    esantioane: 500,
  })),
  { nume: "oferta-birou", scena: "oferta-birou", latime: 1500, inaltime: 1200, esantioane: 500 },
  { nume: "oferta-bidoane", scena: "oferta-bidoane", latime: 1500, inaltime: 1200, esantioane: 500 },
  { nume: "banner-bax", scena: "banner-bax", latime: 2000, inaltime: 900, esantioane: 500, calitate: 88 },
  { nume: "pahar-gol", scena: "pahar-gol", latime: 480, inaltime: 480, esantioane: 500 },
];
