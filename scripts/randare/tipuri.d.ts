/** Declarații care lipsesc din tipurile publicate. */
declare module "three-gpu-pathtracer/src/objects/PhysicalCamera.js" {
  import { PerspectiveCamera } from "three";

  export class PhysicalCamera extends PerspectiveCamera {
    bokehSize: number;
    apertureBlades: number;
    focusDistance: number;
  }
}

declare module "node:module" {
  export function stripTypeScriptTypes(cod: string, optiuni?: { mode?: "strip" | "transform" }): string;
}
