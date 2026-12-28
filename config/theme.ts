/**
 * Culorile de bază ale site-ului, fiecare cu un rol. Este singurul fișier în
 * care apare o culoare scrisă direct; `npm run lint` refuză culorile din orice
 * alt loc. O schimbare aici se vede peste tot, după reconstruirea site-ului.
 *
 * Borderele, umbrele și stările de hover sunt amestecuri ale acestora, în
 * config/nuante.ts. O culoare nouă se leagă și în app/globals.css.
 *
 * Fișierul este citit și de scripturile rulate direct cu Node, deci nu importă nimic.
 */
export const theme = {
  // brand și acțiuni
  primary: "#0B6FB8", // albastrul brandului, butoane secundare, linkuri
  secondary: "#35BFD6", // apă, accente vizuale, 3D
  accent: "#FFB23E", // butoanele de cumpărare și ofertele

  // natură și materiale
  nature: "#4E9F6B", // verde discret: titluri mari și pictograme
  adanc: "#0A4A78", // apa adâncă, stare apăsată
  spuma: "#E2F5F8", // spuma apei: benzi de secțiune, subsol
  piatra: "#C5C9C4", // piatră deschisă: margini și suprafețe neutre
  nisip: "#F2EDE2", // piatra caldă în lumina dimineții: panouri, ofertă

  // suprafețe și text
  fundal: "#F6FAFC", // fundalul paginii
  suprafata: "#FFFFFF", // carduri, antet, text pe fundal închis
  ink: "#0E2A47", // text

  // stări; toate se citesc ca text pe fundal deschis
  succes: "#1F7347", // confirmări, „în stoc”
  avertizare: "#8F5200", // atenționări, date de test
  eroare: "#B8342B", // erori de formular
};
