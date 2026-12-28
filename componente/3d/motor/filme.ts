/**
 * Redarea filmelor cu stropi. Fiecare parte merge pe cont propriu: stropul
 * cade, apa se liniștește, urmează o pauză de durată întâmplătoare, apoi vine
 * alt strop, puțin mai iute sau mai lent. Filmul începe din momentul
 * fotografiei și face pauză acolo unde nu mai e nimic în aer.
 */
import { CADRE_AMORSA, CADRE_PE_SECUNDA, CADRE_STROP, CADRU_CALM } from "@/lib/3d/secventa";

/*
 * Cadrul liniștit e gol, iar următorul are deja începutul stropului: oprit pe
 * acela, ar sta nemișcat în apă. De aceea oprirea se hotărăște cu două cadre
 * mai devreme și filmul e dus la mijlocul cadrului gol.
 */
const PRAG = (CADRU_CALM - 2) / CADRE_PE_SECUNDA;
const CALM = (CADRU_CALM + 0.5) / CADRE_PE_SECUNDA;
const DURATA = (CADRE_STROP + CADRE_AMORSA) / CADRE_PE_SECUNDA;
const AMORSA = CADRE_AMORSA / CADRE_PE_SECUNDA;

/** Cât film trece de la un moment la altul, ținând cont că se reia de la capăt. */
const pana = (de: number, la: number) => (la - de + DURATA) % DURATA;

/** Cu cât înaintea stropului pleacă valul spre piatră, în secunde. */
export const SOSIRE = 1.1;

export type Cerere = { x: number; z: number; raza: number; tarie: number };

export type FilmStrop = {
  video: HTMLVideoElement;
  /** Unde stă în fotografie: x, y, lățime, înălțime, ca fracțiuni. */
  loc: number[];
  /** Momentele din film la care ceva cade în apă: timp, x, z, tărie. */
  caderi: number[][];
  /** Unde izbucnește stropul pe apă: x, z. */
  centru: number[];
};

export function creeazaRedare(
  filme: FilmStrop[],
  /** Află ce face fiecare parte: stropul e în aer sau apa e liniștită. */
  laSchimbare: (stari: ("cade" | "pauza")[]) => void = () => {},
  /** Browserul nu mai lasă filmul să meargă: un strop înghețat nu rămâne pe ecran. */
  laRefuz: () => void = () => {},
) {
  const stari = filme.map(() => ({ pauza: 0, anterior: 0, urmatoarea: 0, pornit: false, vestit: false }));
  const anunta = () => laSchimbare(stari.map((s) => (s.pauza > 0 ? "pauza" : "cade")));
  let suspendata = false;

  // o pauză cerută imediat după `play` îl întrerupe: aceea nu e un refuz
  const ruleaza = (video: HTMLVideoElement) => void video.play().catch((e: DOMException) => e.name !== "AbortError" && laRefuz());

  return {
    porneste() {
      filme.forEach(({ video }, i) => {
        stari[i].pornit = true;
        if (!suspendata) ruleaza(video);
      });
      anunta();
    },
    suspenda(da: boolean) {
      suspendata = da;
      filme.forEach(({ video }, i) => {
        if (da) video.pause();
        else if (stari[i].pornit && stari[i].pauza <= 0) ruleaza(video);
      });
    },
    /** Adaugă în `caderi` ce a ajuns între timp în apă; `soseste` anunță că urmează un strop. */
    avanseaza(dt: number, caderi: Cerere[], soseste: (parte: number) => void = () => {}) {
      filme.forEach(({ video, caderi: momente }, i) => {
        const stare = stari[i];
        if (!stare.pornit) return;
        if (stare.pauza > 0) {
          stare.pauza -= dt;
          // după pauză mai trece amorsa din film până izbucnește stropul
          if (!stare.vestit && stare.pauza <= SOSIRE - AMORSA) {
            stare.vestit = true;
            soseste(i);
          }
          if (stare.pauza <= 0) {
            video.playbackRate = 0.9 + Math.random() * 0.2;
            ruleaza(video);
            anunta();
          }
          return;
        }
        const acum = video.currentTime;
        // bucla a luat-o de la capăt
        if (acum < stare.anterior - 0.5) stare.urmatoarea = 0;
        while (stare.urmatoarea < momente.length && momente[stare.urmatoarea][0] <= acum) {
          const [, x, z, tarie] = momente[stare.urmatoarea++];
          if (caderi.length < 6) caderi.push({ x, z, raza: 0.14, tarie: Math.min(0.022, tarie) });
        }
        // la cadre rare filmul poate trece de prag și de capăt între două verificări
        const panaLaPrag = pana(stare.anterior, PRAG);
        const inaintat = pana(stare.anterior, acum);
        // aproape o buclă întreagă e de fapt un mic pas înapoi al ceasului filmului
        if (panaLaPrag > 0 && inaintat >= panaLaPrag && inaintat < DURATA - 0.1) {
          video.pause();
          video.currentTime = CALM;
          stare.anterior = CALM;
          // cu amorsa, liniștea ține 1,5-7,5 s
          stare.pauza = 1.5 - AMORSA + Math.random() ** 1.5 * 6;
          stare.vestit = false;
          anunta();
          return;
        }
        stare.anterior = acum;
      });
    },
  };
}

export type Redare = ReturnType<typeof creeazaRedare>;
