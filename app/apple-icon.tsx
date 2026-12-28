import { iconita } from "@/componente/grafica/desenIconita";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function IconitaApple() {
  return iconita(size.width, { rotunjit: false });
}
