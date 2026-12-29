/**
 * Adresa celui care trimite, pentru limitarea cererilor. Ultima valoare din
 * `x-forwarded-for` este cea pusă de serverul din fața aplicației; cele de
 * dinainte le poate scrie oricine. Fără un asemenea server, antetul nu e de
 * încredere deloc, de aceea există și limite pe telefon și pe tot site-ul.
 */
export const adresaClient = (antete: Headers) => antete.get("x-forwarded-for")?.split(",").at(-1)?.trim().slice(0, 64) || "local";
