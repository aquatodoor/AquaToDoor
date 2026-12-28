import type { Scene } from "three";
import type { PhysicalCamera } from "three-gpu-pathtracer/src/objects/PhysicalCamera.js";
import type { Straturi } from "../masti";
import { erou } from "./erou";
import { esteProdus, produs } from "./produs";

export async function construieste(
  scena: string,
  raport: number,
  optiuni: Parameters<typeof erou>[1] = {},
): Promise<{ scene: Scene; camera: PhysicalCamera; expunere?: number; straturi?: Straturi }> {
  if (scena.startsWith("erou-")) return erou(raport, optiuni);
  if (esteProdus(scena)) return produs(scena, raport);
  throw new Error(`Scenă necunoscută: ${scena}`);
}
