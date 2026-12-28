import { iconita } from "@/componente/grafica/desenIconita";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Iconita() {
  return iconita(size.width);
}
