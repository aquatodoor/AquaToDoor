/**
 * Dacă un email către client chiar poate pleca: fără cheie și expeditor nu-i
 * promitem nimic pe ecran.
 */
export const emailConfigurat = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_EXPEDITOR);
