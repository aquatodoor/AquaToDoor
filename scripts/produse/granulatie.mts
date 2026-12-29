import sharp from "sharp";

/** Zgomotul fin al unui senzor: fără el, o randare curățată arată prea netedă. Același la fiecare rulare. */
export async function cuGranulatie(png: string, putere = 2.6) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let stare = 20261229;
  const intamplator = () => (stare = (Math.imul(stare, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < data.length; i += 3) {
    // suma a trei numere uniforme e aproape gaussiană; în alb și în negru zgomotul scade
    const zgomot = (intamplator() + intamplator() + intamplator() - 1.5) * 2 * putere;
    const ton = data[i + 1] / 255;
    const cat = zgomot * (0.45 + 2.2 * ton * (1 - ton));
    for (let c = i; c < i + 3; c++) data[c] = Math.max(0, Math.min(255, Math.round(data[c] + cat)));
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
}
