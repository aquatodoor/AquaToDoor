import { Cadru, type GrupMeniu } from "@/componente/panou/Cadru";
import { panou as t } from "@/dictionare/panou";
import { cere2fa, cereUtilizator } from "@/lib/auth/sesiune";
import { are, drept, type Rol } from "@/lib/roluri";

export const instant = false;

type Sectiune = keyof typeof t.sectiuni;

const meniu: { titlu: string; drept: Rol[]; sectiuni: Sectiune[] }[] = [
  {
    titlu: t.grupuri.vanzare,
    drept: drept.vanzare,
    sectiuni: ["comenzi", "raport", "cereri-oferta", "mesaje", "retururi", "clienti", "companii"],
  },
  { titlu: t.grupuri.catalog, drept: drept.catalogVede, sectiuni: ["produse", "categorii", "oferte", "bannere"] },
  { titlu: t.grupuri.continut, drept: drept.continut, sectiuni: ["articole", "categorii-articole", "autori", "pagini", "redirecturi"] },
  { titlu: t.grupuri.administrare, drept: drept.administrare, sectiuni: ["zone", "setari", "utilizatori", "jurnal"] },
];

export default async function LayoutCont({ children }: { children: React.ReactNode }) {
  const utilizator = await cereUtilizator({ permiteFara2fa: true });
  // fără codul din aplicație, meniul rămâne gol: merge numai „Contul meu”
  const grupuri: GrupMeniu[] = cere2fa(utilizator)
    ? []
    : meniu
        .filter((g) => are(utilizator.rol, g.drept))
        .map((g) => ({ titlu: g.titlu, legaturi: g.sectiuni.map((s) => ({ cale: `/panou/${s}`, text: t.sectiuni[s] })) }));

  return (
    <Cadru grupuri={grupuri} nume={utilizator.nume} rol={t.roluri[utilizator.rol]}>
      {children}
    </Cadru>
  );
}
