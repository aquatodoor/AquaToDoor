/**
 * Secvența stropilor, aceeași pentru randare (scripts/randare) și pentru
 * redare (componente/3d).
 */
export const CADRE_PE_SECUNDA = 30;
/** Câte cadre are un strop întreg: de când iese din apă până cade tot la loc. */
export const CADRE_STROP = 60;
/** Momentul arătat de fotografia statică: șuvițele sus, abia rupându-se. */
export const CADRU_FOTO = 18;
/**
 * Filmul începe din momentul fotografiei și se închide în buclă peste
 * începutul stropului; aici apa e liniștită și redarea poate face pauză.
 */
export const CADRU_CALM = CADRE_STROP - CADRU_FOTO;
/**
 * Cadre goale puse în film de la CADRU_CALM, înaintea izbucnirii. La reluarea
 * după o mutare, browserul sare peste circa 0,3 s de film: aici nu se vede.
 */
export const CADRE_AMORSA = 18;

/** Pătratul din harta luminii de pe fund: x, z minim și latura, în decimetri. */
export const HARTA_LUMINII = [-12, -10, 24] as const;
