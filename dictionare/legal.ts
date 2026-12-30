/**
 * Textele documentelor legale. PROIECT, de verificat de jurist înainte de
 * lansare. Pornesc de la ce colectează codul: orice câmp, serviciu extern sau
 * cheie din browser adăugată ulterior se trece și aici.
 *
 * {zile} = termenul de revocare; {plata} = metodele de plată active.
 */
export type SectiuneLegala = {
  id: string;
  titlu: string;
  paragrafe?: string[];
  lista?: string[];
  /** Fișe: un nume și perechi etichetă, valoare. */
  fise?: { titlu: string; randuri: [string, string][] }[];
  legaturi?: { ruta: "confidentialitate" | "termeni" | "cookies" | "livrare" | "contact" | "oferte"; text: string }[];
  /** Ce se pune în plus sub text. */
  bloc?: "operator" | "alegeri";
};

export type DocumentLegal = { introducere: string; peScurt: [string, string][]; sectiuni: SectiuneLegala[] };

const DATE = "Ce date";
const SCOP = "Pentru ce";
const TEMEI = "Temei (Legea 195/2024, art. 6)";
const TIMP = "Cât le păstrăm";

const confidentialitate: DocumentLegal = {
  introducere: "Ce date ne lași când cumperi sau ne scrii, ce facem cu ele, cine le mai vede și cum ceri să le corectăm sau să le ștergem.",
  peScurt: [
    ["Cont de client", "Nu există. Comanzi fără să îți faci cont."],
    ["Publicitate", "Nu vindem datele și nu trimitem mesaje publicitare."],
    ["Analiza vizitelor", "Numai cu acordul tău."],
  ],
  sectiuni: [
    {
      id: "operator",
      titlu: "Cine răspunde de datele tale",
      paragrafe: ["Operatorul este vânzătorul, cu datele de mai jos. Pentru orice cerere despre datele tale, scrie-ne la adresa de email de mai jos sau prin pagina de contact."],
      bloc: "operator",
    },
    {
      id: "date",
      titlu: "Ce colectăm și de ce",
      paragrafe: ["Datele le primim de la tine, din formularele site-ului."],
      fise: [
        {
          titlu: "Comanda",
          randuri: [
            [DATE, "Nume, telefon, email (opțional pentru persoane fizice), localitate, stradă, indicații pentru curier, ziua și intervalul, produsele, sumele și metoda de plată. Pentru firme: denumire, IDNO, cod TVA, adresa juridică. Telefonul, numele și adresa se țin și într-o fișă de client, ca să recunoaștem comenzile aceluiași număr."],
            [SCOP, "Confirmare telefonică, livrare, plată, factură, evidență."],
            [TEMEI, "Executarea contractului (lit. b); obligațiile legale contabile și fiscale (lit. c)."],
            [TIMP, "Cât cere legislația contabilă și fiscală pentru documentele vânzării."],
          ],
        },
        {
          titlu: "Comandă într-un click",
          randuri: [
            [DATE, "Nume, telefon, produsul și cantitatea."],
            [SCOP, "Te sunăm ca să completăm comanda."],
            [TEMEI, "Demersuri la cererea ta, înainte de contract (lit. b)."],
            [TIMP, "Până rezolvăm cererea și cât e nevoie ca să răspundem unei reclamații legate de ea."],
          ],
        },
        {
          titlu: "Mesaj din pagina de contact",
          randuri: [
            [DATE, "Nume, telefon sau email, textul mesajului."],
            [SCOP, "Îți răspundem."],
            [TEMEI, "Interesul nostru legitim de a răspunde celor care ne scriu (lit. f) sau demersuri înainte de contract (lit. b)."],
            [TIMP, "Până încheiem discuția și cât e nevoie ca să răspundem unei reclamații legate de ea."],
          ],
        },
        {
          titlu: "Cerere de ofertă pentru firme",
          randuri: [
            [DATE, "Firma, IDNO, persoana de contact, telefon, email, numărul de angajați, mesaj."],
            [SCOP, "Pregătim oferta și te contactăm."],
            [TEMEI, "Demersuri înainte de contract (lit. b); pentru persoana de contact, interesul legitim de a discuta cu firma (lit. f)."],
            [TIMP, "Cât durează discuția despre ofertă și contractul care urmează din ea."],
          ],
        },
        {
          titlu: "Cerere de retur",
          randuri: [
            [DATE, "Numărul comenzii, nume, telefon, email, produsele și detaliile scrise de tine."],
            [SCOP, "Rezolvăm revocarea sau reclamația și confirmăm primirea ei pe email."],
            [TEMEI, "Obligații legale față de consumator (lit. c) și executarea contractului (lit. b)."],
            [TIMP, "Cât e nevoie ca să dovedim că am rezolvat cererea, în termenele legale."],
          ],
        },
        {
          titlu: "Protecția site-ului",
          randuri: [
            [DATE, "Adresa IP și, la formulare, telefonul sau emailul scris; jurnalele tehnice ale serverului (IP, browser, pagina cerută, ora)."],
            [SCOP, "Limităm trimiterile repetate, oprim abuzurile și reparăm erorile."],
            [TEMEI, "Interesul legitim de a ține site-ul în funcțiune (lit. f)."],
            [TIMP, "Contoarele de limitare stau numai în memoria serverului și sunt valabile 15 minute. Jurnalele, cât le păstrează furnizorul de găzduire."],
          ],
        },
        {
          titlu: "Analiza vizitelor",
          randuri: [
            [DATE, "Pagini văzute și acțiuni în magazin, prin cookie-urile Google Analytics 4, cu adresa paginii fără alți parametri decât cei de campanie. La comandă păstrăm și campania din linkul pe care ai venit (parametrii UTM)."],
            [SCOP, "Vedem ce pagini ajută și ce nu și de unde vin comenzile."],
            [TEMEI, "Acordul tău (lit. a), pe care îl poți retrage oricând din subsol."],
            [TIMP, "Cookie-urile, ca în politica de cookies; campania, odată cu comanda. Datele din Google Analytics, cât e setată păstrarea în contul nostru (cel mult 14 luni)."],
          ],
        },
      ],
      legaturi: [{ ruta: "cookies", text: "Politica de cookies" }],
    },
    {
      id: "obligatoriu",
      titlu: "Ce e obligatoriu să completezi",
      paragrafe: [
        "Câmpurile cu steluță sunt necesare ca să putem încheia și livra comanda sau să îți răspundem. Fără ele formularul nu se trimite. Restul sunt opționale.",
      ],
    },
    {
      id: "destinatari",
      titlu: "Cine mai vede datele",
      paragrafe: ["Personalul nostru care preia comenzile și curierul care livrează. Furnizorii de mai jos le prelucrează pentru noi:"],
      lista: [
        "Găzduirea site-ului și a bazei de date: toate datele din formulare trec și se păstrează acolo.",
        "Serviciul de email (Resend): adresa ta și conținutul confirmării; anunțurile trimise către noi, cu datele din comandă sau din formular.",
        "Telegram, pentru anunțurile către noi: la comandă, numele, telefonul, localitatea, ziua, intervalul și produsele; la firme, denumirea firmei în comandă sau cerere, persoana și telefonul; la mesaje și „Comandă într-un click”, numele, telefonul sau emailul și textul; la retur, numai numărul comenzii.",
        "OpenStreetMap, pentru harta din pagina de contact: numai dacă apeși să o deschizi, și atunci primește adresa ta IP.",
        "Google (Google Analytics 4), numai dacă accepți analiza vizitelor: datele de navigare de mai sus, fără nume, telefon, email sau adresă.",
        "Autoritățile, numai când legea ne obligă.",
      ],
    },
    {
      id: "transfer",
      titlu: "Date care ies din Republica Moldova",
      paragrafe: [
        "Unii dintre furnizorii de mai sus au servere în alte state. Transferul se face numai în condițiile art. 44–49 din Legea 195/2024: către state cu protecție adecvată sau cu garanții contractuale. Poți cere de la noi informații despre garanțiile folosite și o copie a lor.",
      ],
    },
    {
      id: "drepturi",
      titlu: "Drepturile tale",
      lista: [
        "Acces la datele tale și o copie a lor.",
        "Rectificarea datelor greșite sau incomplete.",
        "Ștergerea datelor, când nu mai avem un temei sau o obligație legală să le păstrăm.",
        "Restricționarea prelucrării.",
        "Opoziția la prelucrarea bazată pe interes legitim.",
        "Portabilitatea datelor date de tine pentru contract sau pe bază de acord.",
        "Retragerea acordului oricând, fără efect asupra prelucrării făcute până atunci.",
      ],
      paragrafe: [
        "Răspundem în cel mult o lună de la primirea cererii; termenul se poate prelungi cu două luni pentru cereri complexe, caz în care te anunțăm. Putem cere o confirmare a identității.",
        "Nu luăm decizii automate cu efect juridic asupra ta și nu facem profiluri.",
      ],
    },
    {
      id: "plangere",
      titlu: "Plângere",
      paragrafe: [
        "Poți depune o plângere la Centrul Național pentru Protecția Datelor cu Caracter Personal (datepersonale.md), în termen de un an de la data la care puteai afla de încălcare, dar nu mai târziu de trei ani de la ea, sau te poți adresa instanței de judecată.",
      ],
    },
  ],
};

const termeni: DocumentLegal = {
  introducere: "Condițiile în care vindem apă prin acest magazin: comanda, prețul, plata, livrarea, retragerea din contract și reclamațiile.",
  peScurt: [
    ["Comanda", "Fără cont. O confirmăm telefonic."],
    ["Plata", "{plata} (transferul, numai firme)."],
    ["Revocare", "{zile} zile pentru persoane fizice, cu excepțiile legii."],
  ],
  sectiuni: [
    {
      id: "vanzator",
      titlu: "Vânzătorul",
      paragrafe: ["Magazinul este al vânzătorului de mai jos. Aceste date sunt cele cerute de Legea 284/2004 privind serviciile societății informaționale și de Codul civil pentru vânzarea la distanță."],
      bloc: "operator",
    },
    {
      id: "comanda",
      titlu: "Cum se încheie comanda",
      lista: [
        "Pui produsele în coș și completezi datele de livrare. Până la trimitere poți corecta cantitățile și datele.",
        "Trimiterea comenzii este cererea ta de a cumpăra. Îți arătăm numărul comenzii și, dacă ai scris emailul, îți trimitem confirmarea de primire.",
        "Te sunăm ca să confirmăm adresa și intervalul. Contractul se consideră încheiat la această confirmare.",
        "Putem refuza o comandă dacă produsul nu mai este în stoc, nu livrăm în acea localitate sau nu te putem contacta.",
        "Fiecare comandă de pe site este o comandă separată: magazinul nu vinde abonamente. Livrările repetate pentru firme se stabilesc separat, prin ofertă sau contract.",
        "Contractul se încheie în limba română.",
      ],
    },
    {
      id: "pret",
      titlu: "Prețul și plata",
      paragrafe: [
        "Prețurile sunt în lei moldovenești. Totalul, cu livrarea și garanția de ambalaj acolo unde există, îl vezi înainte să trimiți comanda și se calculează pe server în acel moment. Dacă între timp s-a schimbat ceva, comanda nu pleacă până nu vezi noul total.",
        "Metode de plată: {plata}. Transferul este numai pentru firme, care primesc factură. Nu cerem datele cardului pe site.",
      ],
      legaturi: [{ ruta: "oferte", text: "Ofertele și condițiile lor" }],
    },
    {
      id: "livrare",
      titlu: "Livrarea",
      paragrafe: [
        "Zonele, costurile, pragul de livrare gratuită, comanda minimă, termenele și intervalele sunt cele din pagina „Livrare și returnare” și din coș în momentul comenzii.",
        "Verifică la primire sigiliul, ambalajul și cantitatea.",
      ],
      legaturi: [{ ruta: "livrare", text: "Livrare și returnare" }],
    },
    {
      id: "revocare",
      titlu: "Retragerea din contract",
      paragrafe: [
        "Dacă ești consumator, te poți retrage din contractul la distanță în {zile} zile de la primirea produselor, fără motiv, în condițiile art. 1054–1065 din Codul civil. Excepțiile, costul returului, restituirea banilor și formularul sunt în pagina de livrare și returnare.",
        "Firmele nu au acest drept legal; returul lor se face după contract sau ofertă.",
      ],
      legaturi: [{ ruta: "livrare", text: "Condiții și formular de retur" }],
    },
    {
      id: "neconform",
      titlu: "Produs neconform",
      paragrafe: [
        "Pentru un produs deteriorat, greșit sau necorespunzător ai drepturile prevăzute de Codul civil și de Legea 105/2003 privind protecția consumatorilor, inclusiv dacă observi problema după plecarea curierului. Anunță-ne prin formularul de retur, la telefon sau în scris și păstrează produsul și dovada comenzii.",
      ],
    },
    {
      id: "reclamatii",
      titlu: "Reclamații și litigii",
      paragrafe: [
        "Scrie-ne întâi nouă; răspundem în termenele legale. Pentru produse alimentare, inclusiv apa îmbuteliată, te poți adresa Agenției Naționale pentru Siguranța Alimentelor (ansa.gov.md). Orice litigiu poate fi dus în instanță.",
        "Contractului i se aplică legea Republicii Moldova. Nimic din acești termeni nu limitează drepturile pe care legea le dă consumatorului.",
      ],
      legaturi: [{ ruta: "contact", text: "Scrie-ne" }],
    },
    {
      id: "date",
      titlu: "Datele personale și modificarea termenilor",
      paragrafe: [
        "Datele din comandă se prelucrează conform politicii de confidențialitate.",
        "Unei comenzi i se aplică termenii de la data trimiterii ei. O versiune nouă a acestei pagini nu schimbă comenzile deja făcute.",
      ],
      legaturi: [{ ruta: "confidentialitate", text: "Politica de confidențialitate" }],
    },
    {
      id: "fotografii",
      titlu: "Credite foto",
      paragrafe: [
        "Fotografia de pe prima pagină cu Lac de Cap-de-Long: Tournasol7, licență CC BY 4.0 (creativecommons.org/licenses/by/4.0), decupată.",
        "Sursa: commons.wikimedia.org/wiki/File:Lac_de_Cap-de-Long_(22).jpg",
      ],
    },
  ],
};

const cookies: DocumentLegal = {
  introducere: "Ce se păstrează în browserul tău când folosești magazinul, cât timp și cum schimbi alegerea.",
  peScurt: [
    ["Necesare", "Coșul, comanda în curs și alegerea ta."],
    ["Analiză", "Google Analytics 4, numai dacă accepți."],
    ["Marketing", "Niciun instrument."],
    ["Fără alegere", "Totul în afară de cele necesare rămâne refuzat."],
  ],
  sectiuni: [
    {
      id: "alegeri",
      titlu: "Alegerea ta",
      paragrafe: ["Poți accepta sau refuza pe categorii și poți reveni oricând, de aici sau din subsolul oricărei pagini."],
      bloc: "alegeri",
    },
    {
      id: "necesare",
      titlu: "Strict necesare",
      paragrafe: ["Nu cer acord, pentru că fără ele nu merge ce ai cerut (Legea comunicațiilor electronice 72/2025). Sunt păstrate în stocarea locală a browserului, nu în cookie-uri, dacă nu scrie altfel."],
      fise: [
        {
          titlu: "cos-v1",
          randuri: [
            ["La ce folosește", "Ține minte produsele, cantitățile și totalul din coș."],
            ["Cât rămâne", "Până golești coșul, trimiți comanda sau ștergi datele browserului."],
          ],
        },
        {
          titlu: "cheie-comanda-v1",
          randuri: [
            ["La ce folosește", "O amprentă a comenzii în curs și o cheie aleatorie, ca aceeași comandă să nu plece de două ori."],
            ["Cât rămâne", "Se șterge după trimiterea reușită a comenzii sau odată cu datele browserului."],
          ],
        },
        {
          titlu: "consimtamant-v1",
          randuri: [
            ["La ce folosește", "Alegerea ta de mai sus și data ei."],
            ["Cât rămâne", "12 luni, apoi întrebăm din nou."],
          ],
        },
        {
          titlu: "Cookie-urile panoului (nume care încep cu panou.)",
          randuri: [
            ["La ce folosesc", "Autentificarea personalului magazinului. Vizitatorii nu le primesc."],
            ["Cât rămân", "Sesiunea expiră după 12 ore."],
          ],
        },
      ],
    },
    {
      id: "analiza",
      titlu: "Analiză și marketing",
      paragrafe: [
        "Pentru statistica vizitelor folosim Google Analytics 4, numai după ce accepți categoria „Analiza vizitelor”; până atunci nu se încarcă nimic de la Google. La retragerea acordului oprim trimiterea și ștergem cookie-urile și datele de mai jos.",
        "Nu trimitem către Google numele, telefonul, emailul sau adresa ta. Instrumente de marketing nu folosim.",
      ],
      fise: [
        {
          titlu: "_ga și _ga_ urmat de un cod (cookie-uri Google Analytics)",
          randuri: [
            ["La ce folosesc", "Un număr aleatoriu care deosebește vizitele: pagini văzute, produse privite sau puse în coș, comenzi, cereri trimise și apăsări pe telefon sau mesagerie."],
            ["Cât rămân", "Cel mult 12 luni de la ultima vizită."],
          ],
        },
        {
          titlu: "utm-v1, ga-comanda, ga-comenzi (stocarea browserului)",
          randuri: [
            ["La ce folosesc", "Campania din linkul pe care ai venit și marcajul care face ca o comandă să fie numărată o singură dată."],
            ["Cât rămân", "utm-v1 și ga-comanda până închizi fila; ga-comenzi până retragi acordul sau ștergi datele browserului."],
          ],
        },
      ],
    },
    {
      id: "harta",
      titlu: "Harta de pe pagina de contact",
      paragrafe: [
        "Harta vine de la OpenStreetMap și nu se încarcă până nu apeși butonul ei. După apăsare, OpenStreetMap primește adresa ta IP și poate păstra date în browser, după propriile reguli.",
      ],
      legaturi: [{ ruta: "contact", text: "Pagina de contact" }],
    },
    {
      id: "stergere",
      titlu: "Cum ștergi ce s-a păstrat",
      paragrafe: [
        "Din setările browserului, la „date ale site-urilor”. Coșul se golește, iar la următoarea vizită te întrebăm din nou despre cookie-uri.",
        "Ce se întâmplă cu datele trimise prin formulare scrie în politica de confidențialitate.",
      ],
      legaturi: [{ ruta: "confidentialitate", text: "Politica de confidențialitate" }],
    },
  ],
};

export const legalRo = {
  proiect: "Proiect, de verificat de jurist. Textul nu este încă varianta finală.",
  versiune: "Versiunea din 29 decembrie 2026",
  peScurt: "Pe scurt",
  cuprins: "Cuprins",
  documente: "Documente",
  deCompletat: "urmează să fie completat",
  operator: { denumire: "Denumire", idno: "IDNO", adresa: "Adresa juridică", codTva: "Cod TVA", telefon: "Telefon", email: "Email" },
  confidentialitate,
  termeni,
  cookies,
};
