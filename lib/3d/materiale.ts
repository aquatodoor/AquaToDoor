/**
 * Materialele comune scenelor 3D: randările statice (scripts/randare) și,
 * din Task 06, scenele animate. Culorile vin din config/theme.ts.
 *
 * Indicii de refracție sunt cei reali: apă 1,333, PET 1,57, sticlă 1,5.
 */
import { Color, DoubleSide, MeshPhysicalMaterial, type MeshPhysicalMaterialParameters } from "three";
import { culoriHex } from "../culoare";
import type { NumeCuloare } from "../../config/nuante";

const c = culoriHex();

/** O culoare din temă, opțional amestecată spre alb (`suprafata`). */
export function culoare(nume: NumeCuloare, spreAlb = 0): Color {
  const rezultat = new Color(c[nume]);
  return spreAlb ? rezultat.lerp(new Color(c.suprafata), spreAlb) : rezultat;
}

const fizic = (parametri: MeshPhysicalMaterialParameters) => new MeshPhysicalMaterial(parametri);

/** Peretele subțire de PET: grosime zero, deci nu refractă, doar reflectă. */
export const pet = () =>
  fizic({
    color: culoare("apa-pal", 0.72),
    roughness: 0.035,
    metalness: 0,
    transmission: 1,
    ior: 1.57,
    thickness: 0,
    side: DoubleSide,
  });

/** Apa dintr-un recipient sau din scenă: volum închis, cu absorbție slabă. */
export const apa = (distanta = 14) =>
  fizic({
    color: culoare("suprafata"),
    roughness: 0,
    transmission: 1,
    ior: 1.333,
    thickness: 1,
    attenuationColor: culoare("apa-lumina"),
    attenuationDistance: distanta,
  });

/** Picăturile de condens și stropii. */
export const picatura = () =>
  fizic({ color: culoare("suprafata"), roughness: 0, transmission: 1, ior: 1.333, thickness: 0.05 });

/** Capacul și mânerul: polietilenă colorată. */
export const plastic = (hex: string) =>
  fizic({ color: new Color(hex), roughness: 0.32, ior: 1.5, clearcoat: 0.4, clearcoatRoughness: 0.2 });
