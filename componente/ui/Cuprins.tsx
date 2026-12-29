/** Cuprinsul ca o miră de adâncime: o linie, iar secțiunile coboară pe ea. */
export function Cuprins({ titlu, sectiuni }: { titlu: string; sectiuni: { id: string; titlu: string }[] }) {
  return (
    <nav aria-label={titlu}>
      <h2 className="mb-2 font-sans text-xs font-bold tracking-[0.14em] text-ink-slab uppercase">{titlu}</h2>
      <ol className="border-l-2 border-adanc">
        {sectiuni.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.id}`} className="flex min-h-11 items-center gap-3 py-1 leading-snug underline-offset-4 hover:text-primary hover:underline">
              <span aria-hidden className="h-0.5 w-3 shrink-0 bg-adanc" />
              <span className="w-5 shrink-0 font-titlu tabular-nums text-primary">{i + 1}</span>
              {s.titlu}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
