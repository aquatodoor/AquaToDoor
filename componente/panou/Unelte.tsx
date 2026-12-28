/** Butoanele mici de lângă un rând: mutare, eliminare. */
import { Iconita, type NumeIconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";

export function Unelte({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-1 empty:hidden">{children}</div>;
}

export function Unealta({
  iconita,
  text,
  rotit,
  dezactivat,
  apasa,
}: {
  iconita: NumeIconita;
  text: string;
  rotit?: string;
  dezactivat?: boolean;
  apasa: () => void;
}) {
  return (
    <button
      type="button"
      title={text}
      aria-label={text}
      disabled={dezactivat}
      onClick={apasa}
      className="grid size-11 place-items-center rounded-control border hover:bg-spuma disabled:cursor-not-allowed disabled:text-ink-dezactivat"
    >
      <Iconita nume={iconita} className={cx("size-4", rotit)} />
    </button>
  );
}
