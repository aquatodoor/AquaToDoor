import { Antet } from "@/componente/magazin/Antet";
import { Continut } from "@/componente/magazin/Continut";
import { Subsol } from "@/componente/magazin/Subsol";

/** Proces de cumpărare: antet redus, fără 3D. */
export default function LayoutCumparare({ children }: LayoutProps<"/[limba]">) {
  return (
    <>
      <Antet redus />
      <Continut>{children}</Continut>
      <Subsol />
    </>
  );
}
