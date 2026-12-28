import { Antet, BaraJos } from "@/componente/magazin/Antet";
import { Continut } from "@/componente/magazin/Continut";
import { Subsol } from "@/componente/magazin/Subsol";
import { PaginaNegasita } from "@/componente/magazin/PaginaNegasita";
import { getDictionar } from "@/dictionare";

/** 404 pentru un slug care nu există; arată cu antet și subsol. */
export default async function Negasit() {
  const dict = await getDictionar();
  return (
    <>
      <Antet />
      <Continut lat>
        <PaginaNegasita dict={dict} />
      </Continut>
      <Subsol />
      <BaraJos />
    </>
  );
}
