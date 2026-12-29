import { CosSertar } from "@/componente/cos/CosSertar";
import { texteCos } from "@/componente/cos/texte";
import { Antet, BaraJos } from "@/componente/magazin/Antet";
import { Continut } from "@/componente/magazin/Continut";
import { Subsol } from "@/componente/magazin/Subsol";
import { FurnizorToast } from "@/componente/ui/Toast";
import { getDictionar } from "@/dictionare";

export default async function LayoutVitrina({ children }: LayoutProps<"/[limba]">) {
  const dict = await getDictionar();
  return (
    <FurnizorToast texte={dict.componente.toast}>
      <Antet />
      <Continut>{children}</Continut>
      <Subsol />
      <BaraJos />
      <CosSertar texte={texteCos(dict)} />
    </FurnizorToast>
  );
}
