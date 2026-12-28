/**
 * Eticheta de pe recipiente, desenată pe o pânză. Nu poartă o marcă: numele
 * comercial lipsește până îl dă proprietarul.
 */
import { CanvasTexture, SRGBColorSpace } from "three";
import { culoriHex } from "../culoare";

export type TexteEticheta = {
  volum: string;
  fel: string;
  /** Familiile de fonturi încărcate de gazdă. */
  fontTitlu: string;
  fontText: string;
};

/** `raport` este lățimea (circumferința) împărțită la înălțime. */
export function eticheta(texte: TexteEticheta, raport: number, inaltimePx = 512): CanvasTexture {
  const c = culoriHex();
  const latime = Math.round(inaltimePx * raport);
  const panza = document.createElement("canvas");
  panza.width = latime;
  panza.height = inaltimePx;
  const g = panza.getContext("2d")!;
  const h = inaltimePx;

  const fond = g.createLinearGradient(0, 0, 0, h);
  fond.addColorStop(0, c.suprafata);
  fond.addColorStop(0.7, c.suprafata);
  fond.addColorStop(1, c["apa-pal"]);
  g.fillStyle = fond;
  g.fillRect(0, 0, latime, h);

  // banda de apă adâncă de jos, cu o linie dreaptă deasupra
  g.fillStyle = c.adanc;
  g.fillRect(0, h * 0.8, latime, h * 0.2);
  g.fillStyle = c.secondary;
  g.fillRect(0, h * 0.775, latime, h * 0.025);

  // fața etichetei (mijlocul texturii) și spatele, repetat la jumătate de tur
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  for (const x of [latime / 2, latime * 0.02, latime * 0.98]) {
    g.fillStyle = c.adanc;
    g.font = `400 ${h * 0.44}px ${texte.fontTitlu}`;
    g.fillText(texte.volum, x, h * 0.53);
    g.fillStyle = c.ink;
    g.font = `500 ${h * 0.085}px ${texte.fontText}`;
    g.letterSpacing = `${h * 0.03}px`;
    g.fillText(texte.fel.toLocaleUpperCase("ro"), x + h * 0.015, h * 0.69);
    g.letterSpacing = "0px";
  }

  const textura = new CanvasTexture(panza);
  textura.colorSpace = SRGBColorSpace;
  textura.anisotropy = 8;
  return textura;
}
