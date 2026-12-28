/**
 * Aparatul scenei izvorului, același pentru randarea statică
 * (scripts/randare) și pentru scena animată (componente/3d): din el se află
 * unde cade în imagine un punct din lume, deci cele două se suprapun exact.
 */
import type { PerspectiveCamera } from "three";

/** Cadrele late (2:1 și 4:1) au stânga liberă pentru titlu; cel de 4:5 e pentru telefon. */
export const esteLat = (raport: number) => raport > 1;

const DISTANTA = 21;

/** `baza` este cota la care stă bidonul pe piatră. */
export function asazaCamera(camera: PerspectiveCamera, raport: number, baza: number): { focalizare: number } {
  const lat = esteLat(raport);
  const inaltimeCadru = lat ? 8.4 : 9.1;
  const inclinare = (lat ? 6.2 : 6.6) * (Math.PI / 180);
  const centruY = baza + (lat ? 1.56 : 1.86);

  camera.fov = (2 * Math.atan(inaltimeCadru / 2 / DISTANTA) * 180) / Math.PI;
  camera.aspect = raport;
  camera.near = 0.5;
  camera.far = 4000;
  camera.position.set(0, centruY + Math.tan(inclinare) * DISTANTA, DISTANTA);
  camera.rotation.set(-inclinare, 0, 0);
  // decalajul obiectivului pune produsul la 68% din lățime fără să-l privească din lateral
  if (lat) camera.setViewOffset(1000 * raport, 1000, -0.18 * 1000 * raport, 0, 1000 * raport, 1000);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  return { focalizare: DISTANTA / Math.cos(inclinare) - 1 };
}
