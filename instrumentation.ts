/** Câte o secundă între încercări, cât serverul încă nu răspunde. */
const INCERCARI = 60;

/**
 * Lista etichetelor invalidate stă numai în memorie, deci după o repornire
 * paginile păstrate pe disc pot fi vechi (docs/arhitectura.md, secțiunea 5):
 * serverul își golește singur cache-ul, o dată, imediat ce începe să asculte.
 */
function golesteCacheDupaPornire(incercare = 1) {
  setTimeout(async () => {
    const { PORT, SECRET_INTERN } = process.env;
    if (PORT && SECRET_INTERN) {
      const raspuns = await fetch(`http://127.0.0.1:${PORT}/api/invalideaza`, {
        method: "POST",
        headers: { authorization: `Bearer ${SECRET_INTERN}` },
      }).catch(() => null);
      if (raspuns?.ok) return;
    }
    if (incercare < INCERCARI) golesteCacheDupaPornire(incercare + 1);
    // fără PORT (Vercel) nu există server local de chemat
    else if (PORT) console.error("Cache-ul nu a putut fi golit după pornire: apelați POST /api/invalideaza.");
  }, 1000).unref();
}

/**
 * O dată la jumătate de minut serverul se întreabă dacă a început sau s-a
 * încheiat vreo ofertă ori vreun banner (app/api/sarcini/oferte). Fără cron
 * separat: merge oriunde rulează `next start`.
 */
const PAUZA = 30_000;

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV === "production") golesteCacheDupaPornire();
  setInterval(() => {
    // portul se citește aici: serverul îl scrie abia după ce începe să asculte
    const { PORT, SECRET_INTERN } = process.env;
    if (!PORT || !SECRET_INTERN) return;
    void fetch(`http://127.0.0.1:${PORT}/api/sarcini/oferte`, {
      method: "POST",
      headers: { authorization: `Bearer ${SECRET_INTERN}` },
    })
      .then((raspuns) => {
        if (!raspuns.ok) throw new Error(`răspuns ${raspuns.status}`);
      })
      .catch((eroare) => console.error("Verificarea programului ofertelor nu a reușit:", eroare));
  }, PAUZA).unref();
}
