"use client";

/**
 * Scoate conținutul la momentul dat, și de pe o pagină pe care browserul sau
 * serverul o păstrează de dinainte. Pe server conținutul apare întreg.
 */
import { useSyncExternalStore } from "react";

export function PanaLa({
  moment,
  children,
  dupa = null,
}: {
  /** Milisecunde; `null` pentru ce nu are sfârșit. */
  moment: number | null;
  children: React.ReactNode;
  dupa?: React.ReactNode;
}) {
  const trecut = useSyncExternalStore(
    (anunta) => {
      if (moment === null || Date.now() >= moment) return () => {};
      // peste 2^31 ms `setTimeout` ar porni imediat
      const ceas = setTimeout(anunta, Math.min(moment - Date.now() + 50, 2 ** 31 - 1));
      return () => clearTimeout(ceas);
    },
    () => moment !== null && Date.now() >= moment,
    () => false,
  );
  return trecut ? dupa : children;
}
