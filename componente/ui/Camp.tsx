/**
 * Câmpurile de formular: etichetă vizibilă, ajutor, eroare legată prin
 * `aria-describedby`, stare de verificare și dezactivat.
 */
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Iconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";

type Comune = {
  eticheta: string;
  ajutor?: string;
  eroare?: string;
  /** Text scurt cât serverul verifică valoarea. */
  seVerifica?: string;
};

const casuta =
  "w-full rounded-camp border-2 border-linie-camp bg-suprafata px-4 text-base text-ink transition-colors " +
  "hover:border-ink focus:border-primary " +
  "disabled:cursor-not-allowed disabled:border-linie disabled:bg-fundal-dezactivat disabled:text-ink-dezactivat " +
  "aria-invalid:border-eroare aria-invalid:bg-fundal-eroare";

function Invelis({
  eticheta,
  ajutor,
  eroare,
  seVerifica,
  id,
  obligatoriu,
  children,
}: Comune & { id: string; obligatoriu?: boolean; children: (descris: string | undefined) => ReactNode }) {
  const mesaj = eroare ?? seVerifica ?? ajutor;
  const idMesaj = mesaj ? `${id}-mesaj` : undefined;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-bold">
        {eticheta}
        {obligatoriu && (
          <span aria-hidden="true" className="text-eroare">
            {" "}
            *
          </span>
        )}
      </label>
      {children(idMesaj)}
      {mesaj && (
        <p
          id={idMesaj}
          className={cx("flex items-start gap-2 text-sm", eroare ? "font-bold text-eroare" : "text-ink-slab")}
        >
          {eroare && <Iconita nume="atentie" className="mt-1 size-4" />}
          {!eroare && seVerifica && (
            <span aria-hidden="true" className="mt-1 size-4 shrink-0 animate-spin rounded-full border-2 border-primary border-r-transparent" />
          )}
          {mesaj}
        </p>
      )}
    </div>
  );
}

export function Camp({
  eticheta,
  ajutor,
  eroare,
  seVerifica,
  className,
  id,
  ...rest
}: Comune & InputHTMLAttributes<HTMLInputElement>) {
  const generat = useId();
  const idCamp = id ?? generat;
  return (
    <Invelis {...{ eticheta, ajutor, eroare, seVerifica }} id={idCamp} obligatoriu={rest.required}>
      {(descris) => (
        <input
          {...rest}
          id={idCamp}
          aria-invalid={eroare ? true : undefined}
          aria-describedby={descris}
          className={cx(casuta, "min-h-12", className)}
        />
      )}
    </Invelis>
  );
}

export function CampText({
  eticheta,
  ajutor,
  eroare,
  seVerifica,
  className,
  id,
  ...rest
}: Comune & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generat = useId();
  const idCamp = id ?? generat;
  return (
    <Invelis {...{ eticheta, ajutor, eroare, seVerifica }} id={idCamp} obligatoriu={rest.required}>
      {(descris) => (
        <textarea
          rows={4}
          {...rest}
          id={idCamp}
          aria-invalid={eroare ? true : undefined}
          aria-describedby={descris}
          className={cx(casuta, "py-3", className)}
        />
      )}
    </Invelis>
  );
}

export function CampLista({
  eticheta,
  ajutor,
  eroare,
  seVerifica,
  className,
  id,
  children,
  ...rest
}: Comune & SelectHTMLAttributes<HTMLSelectElement>) {
  const generat = useId();
  const idCamp = id ?? generat;
  return (
    <Invelis {...{ eticheta, ajutor, eroare, seVerifica }} id={idCamp} obligatoriu={rest.required}>
      {(descris) => (
        <span className="relative block">
          <select
            {...rest}
            id={idCamp}
            aria-invalid={eroare ? true : undefined}
            aria-describedby={descris}
            className={cx(casuta, "peer min-h-12 appearance-none pr-12", className)}
          >
            {children}
          </select>
          <Iconita
            nume="chevron-jos"
            className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-ink peer-disabled:text-ink-dezactivat"
          />
        </span>
      )}
    </Invelis>
  );
}

export function Bifa({
  eticheta,
  eroare,
  className,
  ...rest
}: { eticheta: ReactNode; eroare?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 has-disabled:cursor-not-allowed has-disabled:text-ink-dezactivat">
        <span className="relative mt-1 grid size-5 shrink-0 place-items-center">
          <input
            type="checkbox"
            {...rest}
            aria-invalid={eroare ? true : undefined}
            aria-describedby={eroare ? id : undefined}
            className="peer size-5 cursor-[inherit] appearance-none rounded-sm border-2 border-linie-camp bg-suprafata checked:border-primary checked:bg-primary disabled:border-linie disabled:bg-fundal-dezactivat aria-invalid:border-eroare"
          />
          <Iconita nume="bifa" className="pointer-events-none absolute size-4 text-suprafata opacity-0 peer-checked:opacity-100" />
        </span>
        <span>{eticheta}</span>
      </label>
      {eroare && (
        <p id={id} className="flex items-center gap-2 text-sm font-bold text-eroare">
          <Iconita nume="atentie" className="size-4" />
          {eroare}
        </p>
      )}
    </div>
  );
}

/** Alegere între două-trei variante, de exemplu persoană fizică sau companie. */
export function Comutator({
  legenda,
  nume,
  optiuni,
  implicit,
  laSchimbare,
}: {
  legenda: string;
  nume: string;
  optiuni: { valoare: string; eticheta: string; dezactivata?: boolean }[];
  implicit?: string;
  laSchimbare?: (valoare: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{legenda}</legend>
      <div className="inline-flex flex-wrap gap-1 rounded-control border-2 border-linie-camp bg-suprafata p-1">
        {optiuni.map((optiune) => (
          <label key={optiune.valoare} className="relative">
            <input
              type="radio"
              name={nume}
              value={optiune.valoare}
              defaultChecked={optiune.valoare === implicit}
              disabled={optiune.dezactivata}
              onChange={laSchimbare && (() => laSchimbare(optiune.valoare))}
              className="peer absolute inset-0 cursor-pointer appearance-none rounded-control disabled:cursor-not-allowed"
            />
            <span className="pointer-events-none flex min-h-11 items-center rounded-control px-4 text-sm font-bold peer-checked:bg-ink peer-checked:text-suprafata peer-hover:bg-spuma peer-checked:peer-hover:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:text-ink-dezactivat">
              {optiune.eticheta}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
