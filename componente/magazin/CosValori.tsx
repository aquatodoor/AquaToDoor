"use client";

/** Totalul și numărul de bucăți din antet și din bara de jos. */
import { bucati, useCos } from "@/lib/cos/depozit";
import { formatLei } from "@/lib/preturi/format";

/** `sablon` conține `{suma}`. */
export function TotalCos({ sablon }: { sablon: string }) {
  return <>{sablon.replace("{suma}", formatLei(useCos().total))}</>;
}

export function BucatiCos({ className }: { className: string }) {
  const numar = bucati(useCos());
  if (!numar) return null;
  return (
    <span aria-hidden className={className}>
      {numar > 99 ? "99+" : numar}
    </span>
  );
}
