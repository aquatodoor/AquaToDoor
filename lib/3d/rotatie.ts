/** Corpuri de rotație cu profil neted, nervuri și canale: sticle, pahare, capace. */
import { BufferAttribute, BufferGeometry, SplineCurve, Vector2, Vector3 } from "three";

/** Rază și înălțime, în decimetri. */
export type Punct = [r: number, y: number];

/** Un profil neted prin punctele date, de jos în sus. */
export function neted(puncte: Punct[], pasi = puncte.length * 14): Punct[] {
  const curba = new SplineCurve(puncte.map(([r, y]) => new Vector2(r, y)));
  return curba.getPoints(pasi).map((p) => [Math.max(0, p.x), p.y]);
}

/** Adâncimea unei nervuri rotunjite, centrată la `centru`. */
export const nervura = (y: number, centru: number, latime: number, adancime: number) =>
  adancime * Math.exp(-(((y - centru) / latime) ** 2));

/**
 * Rotește profilul în jurul axei y. `raza` modifică raza în funcție de unghi și
 * înălțime. Unghiul 0 privește spre +z, iar textura are mijlocul în față.
 */
export function rotatie(
  profil: Punct[],
  segmente = 160,
  raza?: (r: number, y: number, unghi: number) => number,
): BufferGeometry {
  const coloane = segmente + 1;
  const pozitii = new Float32Array(profil.length * coloane * 3);
  const uv = new Float32Array(profil.length * coloane * 2);
  const yMin = profil[0][1];
  const yMax = profil.at(-1)![1];

  for (let i = 0; i < profil.length; i++) {
    const [r, y] = profil[i];
    for (let j = 0; j < coloane; j++) {
      const unghi = (j / segmente) * Math.PI * 2 - Math.PI;
      const final = raza && r > 0 ? raza(r, y, unghi) : r;
      const k = i * coloane + j;
      pozitii.set([final * Math.sin(unghi), y, final * Math.cos(unghi)], k * 3);
      uv.set([j / segmente, (y - yMin) / (yMax - yMin || 1)], k * 2);
    }
  }

  const indici: number[] = [];
  for (let i = 0; i < profil.length - 1; i++) {
    for (let j = 0; j < segmente; j++) {
      const a = i * coloane + j;
      const b = a + 1;
      const c = a + coloane;
      const d = c + 1;
      // triunghiurile degenerate de pe axă se sar
      if (profil[i][0] > 0) indici.push(a, b, c);
      if (profil[i + 1][0] > 0) indici.push(b, d, c);
    }
  }

  const geometrie = new BufferGeometry();
  geometrie.setAttribute("position", new BufferAttribute(pozitii, 3));
  geometrie.setAttribute("uv", new BufferAttribute(uv, 2));
  geometrie.setIndex(indici);
  geometrie.computeVertexNormals();

  // cusătura: cele două margini au aceeași normală
  const normale = geometrie.getAttribute("normal") as BufferAttribute;
  const n = new Vector3();
  const m = new Vector3();
  for (let i = 0; i < profil.length; i++) {
    const a = i * coloane;
    const b = a + segmente;
    n.fromBufferAttribute(normale, a).add(m.fromBufferAttribute(normale, b)).normalize();
    normale.setXYZ(a, n.x, n.y, n.z);
    normale.setXYZ(b, n.x, n.y, n.z);
    // pe axă normala urmează capătul profilului
    if (profil[i][0] === 0) {
      const sus = i === 0 ? -1 : 1;
      for (let j = 0; j < coloane; j++) normale.setXYZ(a + j, 0, sus, 0);
    }
  }
  return geometrie;
}
