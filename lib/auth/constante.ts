/** Constante folosite și de Proxy și de scripturi. Fără importuri. */
export const PREFIX_COOKIE = "panou";
export const PAROLA_MINIMA = 12;
/** Numele cookie-ului de sesiune, cu și fără prefixul pentru HTTPS. */
export const COOKIE_SESIUNE = [`${PREFIX_COOKIE}.session_token`, `__Secure-${PREFIX_COOKIE}.session_token`];
