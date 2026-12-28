/** Textele unei categorii cât timp panoul nu are altele; `text` are paragrafele despărțite de un rând gol. */
export type TexteCategorie = {
  introducere: string;
  titluText: string;
  text: string;
  titluIntrebari: string;
  intrebari: { intrebare: string; raspuns: string }[];
};

/** Cheia este slugul categoriei. Numai fapte care se pot verifica: volume, calcule și cum merge comanda. */
const texteCategorii: Partial<Record<string, TexteCategorie>> = {
  "apa-9-litri": {
    introducere: "Un bidon de 9 litri ține cât șase sticle de 1,5 litri, într-un singur recipient, pentru bucătărie sau birou.",
    titluText: "Cât cântărește și cât loc ocupă un bidon de 9 litri",
    text: [
      "Un litru de apă cântărește aproximativ un kilogram, deci un bidon de 9 litri are cam 9 kg numai din apă, la care se adaugă ambalajul. Două bidoane înseamnă 18 litri și în jur de 18 kg, iar patru înseamnă 36 de litri și în jur de 36 kg.",
      "Ca volum, 9 litri de apă umplu un cub cu latura de aproximativ 21 cm. Bidonul ocupă mai mult, pentru că are pereți, gât și capac și nu este un cub. Înainte să comanzi mai multe, hotărăște unde le pui: pe podea sau pe un raft care ține greutatea lor.",
      "Ca să compari un bidon cu un pachet de sticle, uită-te la prețul pe litru, adică prețul produsului împărțit la numărul de litri din el. Îl vezi pe fiecare card, așa că nu trebuie să faci tu calculul.",
      "Ține bidoanele într-un loc curat și uscat, ferit de soare direct și de surse de căldură, departe de detergenți, vopsele sau carburanți. După ce torni, pune capacul la loc și urmează indicațiile de pe etichetă.",
    ].join("\n\n"),
    titluIntrebari: "Întrebări despre bidoanele de 9 litri",
    intrebari: [
      { intrebare: "Câte pahare ies dintr-un bidon de 9 litri?", raspuns: "36 de pahare de 250 ml sau 45 de pahare de 200 ml." },
      {
        intrebare: "Cum comand bidoane de 9 litri?",
        raspuns: "Alegi cantitatea, apeși „Adaugă” și trimiți comanda din coș. Te sunăm ca să confirmăm adresa și intervalul de livrare.",
      },
      {
        intrebare: "Cât costă livrarea și când plătesc?",
        raspuns: "Plătești la livrare, după ce comanda a fost confirmată telefonic. Costul transportului și termenul depind de zonă și le găsești pe pagina „Livrare și returnare”.",
      },
      {
        intrebare: "Câte bidoane să comand o dată?",
        raspuns: "Împarte litrii comandați la litrii folosiți într-o zi. De exemplu, la un consum de 4,5 litri pe zi, un bidon ajunge două zile, iar patru bidoane ajung opt zile.",
      },
    ],
  },
  "sticle-mici": {
    introducere: "Sticle de pus în geantă, în mașină sau pe masa de ședință. Compară-le după litri și preț pe litru, nu după numărul de sticle.",
    titluText: "Cum compari sticlele mici: de la bucăți la litri",
    text: [
      "La sticlele mici, numărul de bucăți nu spune câtă apă primești. 12 sticle de 0,5 litri fac 6 litri, iar 6 sticle de 1,5 litri fac 9 litri: a doua variantă are pe jumătate atâtea sticle și de o dată și jumătate mai multă apă.",
      "Prețul pe litru arată cât plătești de fapt pentru apă: prețul produsului împărțit la toți litrii din el. Îl vezi pe fiecare card, iar când în listă sunt mai multe produse, le poți ordona după el.",
      "La cărat, socotește cam un kilogram pentru fiecare litru: un pachet cu 6 litri are în jur de 6 kg de apă, fără ambalaj. Pentru un eveniment, înmulțește numărul de oameni cu sticlele pe care vrei să le aibă fiecare, apoi împarte la câte sunt într-un pachet și rotunjește în sus.",
      "Păstrează sticlele într-un loc răcoros, uscat și ferit de soare direct, departe de produse cu miros puternic. Nu le lăsa în mașina încinsă și urmează indicațiile de pe etichetă.",
    ].join("\n\n"),
    titluIntrebari: "Întrebări despre sticlele mici",
    intrebari: [
      {
        intrebare: "Câte pachete îmi trebuie pentru o întâlnire cu 20 de oameni?",
        raspuns: "Depinde de câte sticle are pachetul. La o sticlă de persoană ajung două pachete de 12; la două sticle de persoană ai nevoie de 40, adică patru pachete de 12.",
      },
      {
        intrebare: "Pot comanda sticle și bidoane în aceeași comandă?",
        raspuns: "Da. Pui în coș produse din orice categorie și le trimiți într-o singură comandă.",
      },
      {
        intrebare: "Cum ajung sticlele la mine?",
        raspuns: "După ce trimiți comanda, te sunăm ca să confirmăm adresa și intervalul de livrare. Plătești când primești apa.",
      },
    ],
  },
  pachete: {
    introducere: "Mai multe sticle sau bidoane într-un singur produs. La fiecare vezi câte bucăți are, ce volum are una și cât costă litrul.",
    titluText: "Ce verifici la un pachet de apă înainte să-l pui în coș",
    text: [
      "Trei lucruri spun ce cumperi: câte bucăți are pachetul, volumul uneia și totalul în litri. De exemplu, 2 bidoane de 9 litri fac 18 litri, iar 6 sticle de 1,5 litri fac 9 litri.",
      "Un pachet nu este automat mai ieftin pe litru. Compară prețul pe litru de pe cardul lui cu cel al aceluiași volum luat la bucată, atunci când magazinul îl vinde și așa.",
      "Gândește-te și la loc și la cărat: fiecare litru de apă înseamnă cam un kilogram, deci un pachet cu 18 litri are peste 18 kg cu tot cu ambalaj. Pregătește dinainte un loc uscat, ferit de soare, cât mai aproape de locul în care îl vei folosi.",
      "Așază pachetele pe o suprafață plană, departe de surse de căldură și de produse cu miros puternic, fără alte greutăți deasupra, și urmează indicațiile de pe etichetă.",
    ].join("\n\n"),
    titluIntrebari: "Întrebări despre pachetele de apă",
    intrebari: [
      {
        intrebare: "Câte zile îmi ajunge un pachet?",
        raspuns: "Împarte litrii din pachet la consumul zilnic al casei sau al biroului. 18 litri, la un consum de 3 litri pe zi, ajung 6 zile.",
      },
      {
        intrebare: "Pot comanda mai multe pachete o dată?",
        raspuns: "Da. Alegi cantitatea pe cardul produsului și o poți adăuga în coș alături de alte produse.",
      },
      {
        intrebare: "Cum comand un pachet și când plătesc?",
        raspuns: "Îl pui în coș și trimiți comanda. Te sunăm pentru adresă și interval, iar plata o faci la livrare.",
      },
    ],
  },
};

/** Toate textele de interfață în română. Componentele nu conțin text scris direct. */
export const ro = {
  comun: {
    paginaInConstructie: "Pagina este în construcție.",
    sariLaContinut: "Sari la conținut",
    meniuPrincipal: "Meniu principal",
    meniuInformatii: "Informații",
    paginaPrincipala: "Pagina principală",
    produsDeTest: "Date de test, nu este un produs real.",
    ofertaDeTest: "Date de test, nu este o ofertă reală.",
    articolDeTest: "Date de test, nu este un articol real.",
  },
  /** Numele scurte din meniuri. */
  navigare: {
    acasa: "Acasă",
    produse: "Produse",
    oferte: "Oferte",
    companii: "Pentru companii",
    livrare: "Livrare și returnare",
    livrareScurt: "Livrare",
    blog: "Blog",
    contact: "Contact",
    cos: "Coș",
    despre: "Despre noi",
    intrebari: "Întrebări frecvente",
    confidentialitate: "Politica de confidențialitate",
    termeni: "Termeni și condiții",
    cookies: "Politica de cookies",
  },
  antet: {
    meniu: "Meniu",
    inchide: "Închide meniul",
    categorii: "Categorii de produse",
    toateProdusele: "Toate produsele",
    produseText: "Bidoane, sticle și baxuri. La fiecare vezi prețul și prețul pe litru.",
    suna: "Sună",
    cos: "Coș",
    cosTotal: "Coș, total {suma} lei",
    baraRapida: "Navigare rapidă",
    comanda: "Comandă apă",
    livrareGratuita: "Livrare gratuită de la {suma} lei",
    livrareGratuitaZona: "{zona}: livrare gratuită de la {suma} lei",
    livrareMereuGratuita: "Livrare gratuită",
    /** Când pragul nu e stabilit. */
    faraPrag: "Confirmăm comanda telefonic. Plată la livrare.",
    program: "Program: {program}",
    programEticheta: "Program:",
    deTest: "date de test",
  },
  subsol: {
    text: "Apă potabilă în bidoane, sticle și baxuri, cu livrare la ușă în Moldova.",
    produse: "Produse",
    oferte: "Oferte",
    toateOfertele: "Toate ofertele",
    informatii: "Informații",
    legal: "Documente",
    /** Cât timp nu există telefon sau email. */
    scrie: "Pagina de contact",
    idno: "IDNO {v}",
    codTva: "Cod TVA {v}",
    retele: "Rețele sociale",
  },
  /** Titlul (H1 și <title>) al fiecărei rute fără date proprii. */
  pagini: {
    acasa: "Livrare de apă potabilă",
    produse: "Toate produsele",
    oferte: "Oferte și reduceri",
    companii: "Apă potabilă pentru companii",
    livrare: "Livrare și returnare",
    contact: "Contact",
    despre: "Despre noi și sursa apei",
    intrebari: "Întrebări frecvente",
    blog: "Blog",
    confidentialitate: "Politica de confidențialitate",
    termeni: "Termeni și condiții",
    cookies: "Politica de cookies",
    cos: "Coșul tău",
    comanda: "Finalizarea comenzii",
    confirmare: "Confirmarea comenzii",
    cautare: "Căutare",
    designSystem: "Componente de design",
    panou: "Panou de administrare",
  },
  /** Titlul din rezultate și descrierea fiecărei rute fără date proprii, plus piesele pentru paginile cu date. */
  seo: {
    pagini: {
      acasa: {
        titlu: "Livrare de apă potabilă în Moldova: bidoane și sticle",
        descriere:
          "Comandă online apă potabilă cu livrare la ușă: bidoane de 9 litri, sticle mici și pachete. Vezi prețul pe litru, confirmăm telefonic, plătești la livrare.",
      },
      produse: {
        titlu: "Apă potabilă: bidoane, sticle și pachete, cu prețuri",
        descriere:
          "Toate produsele într-un loc: bidoane de 9 litri, sticle mici și pachete de apă potabilă, cu preț în lei, preț pe litru și disponibilitate. Livrare la ușă.",
      },
      oferte: {
        titlu: "Oferte și reduceri la apă potabilă, cu livrare la ușă",
        descriere:
          "Ofertele active la apă potabilă: ce conține fiecare, cât costă, cât economisești în lei, condițiile și perioada. Comandă online, cu livrare la ușă.",
      },
      companii: {
        titlu: "Apă potabilă pentru oficiu și companii, cu factură",
        descriere:
          "Apă potabilă pentru birouri, restaurante, hoteluri și grădinițe: bidoane de 9 litri și baxuri, livrare la sediu, factură pentru firmă și cerere de ofertă.",
      },
      livrare: {
        titlu: "Livrare și returnare apă potabilă: zone și costuri",
        descriere:
          "Cum ajunge apa la tine: zonele de livrare, costul transportului, pragul de livrare gratuită, intervalele orare și ce faci cu un produs deteriorat.",
      },
      contact: {
        titlu: "Contact: comandă apă potabilă la telefon sau email",
        descriere:
          "Telefon, email și program de lucru. Sună sau scrie-ne pentru o comandă de apă potabilă, o întrebare despre livrare ori o ofertă pentru firma ta.",
      },
      despre: {
        titlu: "Despre noi, sursa apei potabile și analizele de laborator",
        descriere:
          "Cine vinde și ce apă livrează: sursa apei, producătorul, compoziția minerală din buletinul de analiză și documentele care însoțesc produsele.",
      },
      intrebari: {
        titlu: "Întrebări frecvente despre comanda și livrarea de apă",
        descriere:
          "Răspunsuri scurte despre comandă, livrare, plată și ambalaje: cum comanzi apă potabilă online, când ajunge, cât costă transportul și cum plătești.",
      },
      blog: {
        titlu: "Blog despre apa potabilă: compoziție, păstrare, consum",
        descriere:
          "Articole despre apa potabilă: cum citești compoziția minerală de pe etichetă, cum păstrezi bidoanele și cât să comanzi pentru acasă sau pentru birou.",
      },
      confidentialitate: {
        titlu: "Politica de confidențialitate a magazinului de apă",
        descriere:
          "Ce date personale colectăm când comanzi apă potabilă online, în ce scop le folosim, cât timp le păstrăm, cui le transmitem și ce drepturi ai asupra lor.",
      },
      termeni: {
        titlu: "Termeni și condiții de vânzare a apei potabile online",
        descriere:
          "Condițiile de vânzare ale magazinului online de apă potabilă: plasarea comenzii, prețul, plata, livrarea, retragerea din contract și reclamațiile.",
      },
      cookies: {
        titlu: "Politica de cookies a magazinului online de apă potabilă",
        descriere:
          "Ce cookie-uri și date locale folosește magazinul de apă potabilă, la ce servesc, cât timp rămân în browser și cum îți retragi acordul pentru analiză.",
      },
      cos: {
        titlu: "Coșul tău de cumpărături",
        descriere: "Produsele alese, cantitățile și totalul comenzii de apă potabilă, înainte de datele pentru livrare.",
      },
      comanda: {
        titlu: "Finalizarea comenzii",
        descriere: "Datele pentru livrare, intervalul dorit și felul plății pentru comanda ta de apă potabilă.",
      },
      confirmare: {
        titlu: "Confirmarea comenzii",
        descriere: "Numărul comenzii, produsele comandate și pașii următori până la livrare.",
      },
      cautare: {
        titlu: "Căutare în magazin",
        descriere: "Caută produse, categorii, oferte și articole din magazinul de apă potabilă.",
      },
      designSystem: {
        titlu: "Componente de design",
        descriere: "Pagină internă cu piesele din care se construiesc paginile magazinului.",
      },
    },
    /** Când numele produsului spune volumul, dar nu și numărul de bucăți. */
    pachet: "pachet de {n}",
    /** Se adaugă la titlu, pe rând, numai cât încap. */
    adaosTitlu: {
      pretLivrare: ": preț și livrare",
      domiciliu: " la domiciliu",
      moldova: " în Moldova",
      oferta: ": ofertă la apă potabilă",
      articole: ": articole despre apă potabilă",
      blog: " | Blog despre apa potabilă",
    },
    /** Propoziții întregi, adăugate la descriere numai cât încap. */
    propozitii: [
      "Comandă online, confirmăm telefonic.",
      "Livrare la ușă în Moldova.",
      "Plată la livrare.",
      "Vezi prețul pe litru.",
      "Comandă online.",
    ],
    produs: "{nume}: {pret} lei, adică {peLitru} lei pe litru.",
    categorie: "{nume}: preț în lei și preț pe litru la fiecare produs.",
    oferta: "{nume}: {include}.",
    ofertaPret: "Preț {pret} lei în loc de {lista} lei.",
    ofertaIncheiata: "Oferta s-a încheiat; vezi ofertele active.",
    articol: "Citește articolul pe blogul nostru despre apa potabilă.",
    categorieBlog: "Articole din categoria {nume}, pe blogul magazinului de apă potabilă.",
  },
  sectiuni: {
    categorii: "Categorii",
    produse: "Produse",
    oferte: "Oferte",
    articole: "Articole",
    categoriiBlog: "Categorii de articole",
    /** Linkurile spre aceeași apă în alte volume; `{familie}` e numele din panou. */
    alteMarimi: "{familie}: alte mărimi",
  },
  /** Lista de produse și categoriile. */
  catalog: {
    /** Introducerea listei tuturor produselor. */
    introducere:
      "Bidoane, sticle mici și pachete de apă potabilă. La fiecare vezi prețul și prețul pe litru, iar comanda o confirmăm telefonic.",
    /** Cât timp o categorie nu are introducere scrisă în panou; `{nume}` e numele ei. */
    introducereCategorie: "{nume}: alegi cantitatea, vezi prețul pe litru și comanzi online, cu livrare la ușă.",
    categoriiImplicite: texteCategorii,
    cifre: { produse: "Produse", deLa: "Prețul de la", peLitru: "Litrul de la" },
    categorii: "Categorii",
    toate: "Toate",
    filtreSiSortare: "Filtre și sortare",
    inchide: "Închide",
    vezi: "Vezi produsele",
    sterge: "Șterge filtrele",
    volum: "Volum",
    tip: "Tip",
    plata: "Plată",
    carbogazoasa: "Carbogazoasă",
    pachet: "În pachet",
    bucata: "1 bucată",
    bucati: "{n} bucăți",
    deBucati: "{n} de bucăți",
    oricare: "Oricare",
    reducere: "Reducere",
    cuReducere: "Cu reducere",
    sortare: "Ordinea",
    sortari: { recomandate: "Recomandate", ieftine: "Preț mic", scumpe: "Preț mare", litru: "Preț pe litru" },
    numar: { unu: "1 produs", multe: "{n} produse", deMulte: "{n} de produse" },
    faraRezultate: { titlu: "Niciun produs cu aceste filtre", text: "Schimbă un filtru sau șterge-le pe toate." },
    faraProduse: { titlu: "Încă nu sunt produse aici", text: "Vezi celelalte produse din magazin.", actiune: "Toate produsele" },
    litru: {
      titlu: "Cât costă un litru",
      text: "Prețul produsului împărțit la numărul de litri, de la cel mai mic. Așa compari un bidon cu un bax.",
    },
    comanda: "Comanda și livrarea",
    text: "Bine de știut",
    intrebari: "Întrebări frecvente",
    alte: "Alte categorii",
  },
  produs: {
    cod: "Cod produs: {sku}",
  },
  articol: {
    autor: "Autor: {nume}",
    publicat: "Publicat pe {data}",
    actualizat: "Actualizat pe {data}",
  },
  culori: {
    introducere:
      "Culorile de bază stau în config/theme.ts. Liniile, umbrele și stările se calculează din ele.",
    baza: "Culorile de bază",
    derivate: "Nuanțe derivate",
    perechi: "Perechi de culori folosite, cu raportul de contrast",
    exemplu: "Izvor de munte",
    minim: "minim",
    roluri: {
      primary: "Brand, linkuri, butoane secundare",
      secondary: "Apă, accente vizuale, 3D",
      accent: "Butoane de cumpărare și oferte",
      nature: "Titluri mari și pictograme, rar",
      adanc: "Stare apăsată, suprafețe închise",
      spuma: "Fundalul fotografiilor, subsol",
      piatra: "Margini și suprafețe neutre",
      nisip: "Panouri calde",
      fundal: "Fundalul paginii",
      suprafata: "Carduri și antet",
      ink: "Text",
      succes: "Confirmări, în stoc",
      avertizare: "Atenționări",
      eroare: "Erori",
    },
    tipuri: { text: "Text", mare: "Text mare", grafic: "Element grafic" },
  },
  /** Pagina principală, în ordinea secțiunilor. */
  acasa: {
    erou: {
      supratitlu: "Bidoane de 9 litri și sticle mici",
      titlu: "Livrare de apă potabilă la ușă",
      /** `{pret}` este cel mai mic preț pe litru din magazin. */
      textPret: "De la {pret} lei pe litru. Confirmăm telefonic, plătești la livrare.",
      text: "Comanzi online, confirmăm telefonic, plătești la livrare.",
      buton: "Comandă apă",
      companii: "Pentru companii",
    },
    rapida: {
      titlu: "Comandă rapidă",
      text: "Apă potabilă direct în coș, cu prețul pe litru la fiecare produs.",
      toate: "Toate produsele",
      livrare: "Livrare",
      gratuita: "Gratuită de la",
      plata: "Plată",
      plataValoare: "La livrare",
      telefon: "La telefon",
      faraOferta: "Fără ofertă:",
    },
    popular: { titlu: "Produse populare" },
    oferte: { titlu: "Oferte curente", toate: "Toate ofertele" },
    categorii: {
      titlu: "Apă în bidoane, sticle și pachete",
      deLa: "de la {pret} lei",
      vezi: "Vezi produsele",
    },
    cum: {
      titlu: "Cum comanzi apă",
      pasi: [
        { titlu: "Alegi", text: "Pui în coș bidoanele, sticlele sau pachetele. Vezi prețul pe litru și totalul." },
        { titlu: "Confirmăm", text: "Te sunăm ca să stabilim adresa și intervalul de livrare." },
        { titlu: "Livrăm", text: "Primești apa la adresa ta și plătești atunci." },
      ],
      zone: "Zone și costuri de livrare",
      cost: "Cost",
      gratuit: "Gratuit de la",
      faraPrag: "Fără prag",
      termen: "Termen",
      intervale: "Intervale",
      /** De luni până duminică. */
      zile: ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"],
      conditii: "Livrare și returnare",
    },
    calculator: {
      titlu: "Câtă apă să comanzi",
      text: "Spune câte persoane beau apă și pentru cât timp. Socotim bucățile și prețul.",
      persoane: "Persoane",
      persoaneCantitate: { eticheta: "Număr de persoane", scade: "O persoană mai puțin", creste: "O persoană în plus" },
      perioada: "Pentru cât timp",
      perioade: { sapte: "O săptămână", paisprezece: "Două săptămâni" },
      consum: "Litri de persoană pe zi",
      produs: "Din ce",
      necesar: "Ai nevoie de circa",
      litri: "L",
      /** Cât ies bucățile întregi: `{litri}`. */
      total: "{litri} L în total",
      adauga: "Adaugă {numar} în coș",
      seAdauga: "Se adaugă",
      adaugat: "Adăugat în coș",
      eroare: "Nu s-a putut adăuga. Încearcă din nou.",
      ipoteza:
        "Ipoteză de calcul: {litri} litri de persoană pe zi, numai din apa cumpărată. Nu este o recomandare medicală; alege valoarea apropiată de consumul tău.",
      sursa: "Sursa ipotezei: {sursa}.",
      reduceri: "Reducerile pe cantitate, dacă există, se scad în coș.",
    },
    companii: {
      titlu: "Apă potabilă pentru oficiu și companii",
      text: "Pentru birouri, restaurante, hoteluri și grădinițe.",
      puncte: [
        "Bidoane de 9 litri și baxuri, aduse la sediu",
        "Factură pe firmă",
        "Cerere de ofertă pentru cantitatea de care ai nevoie",
      ],
      buton: "Cere ofertă pentru firmă",
    },
    calitate: {
      titlu: "Ce apă primești",
      /** `{nume}` este produsul al cărui buletin se arată. */
      text: "Compoziția din buletinul de analiză pentru {nume}.",
      sursa: "Sursa apei",
      producator: "Producător",
      buletin: "Buletinul de analiză (PDF)",
      despre: "Despre sursă și analize",
    },
    recenzii: { titlu: "Ce spun cumpărătorii", nota: "Nota {nota} din 5" },
    articole: { titlu: "Articole despre apa potabilă", toate: "Toate articolele" },
    intrebari: {
      titlu: "Întrebări frecvente",
      toate: "Toate întrebările",
      cum: {
        titlu: "Cum comand apă online?",
        text: "Pui produsele în coș și trimiți comanda. Te sunăm ca să confirmăm adresa și intervalul de livrare.",
      },
      cost: {
        titlu: "Cât costă livrarea apei?",
        /** `{zona}`, `{cost}` în lei și `{termen}`, din zonele de livrare. */
        zona: "{zona}: {cost} lei, {termen}.",
        gratuit: "Gratuită de la {suma} lei.",
      },
      plata: { titlu: "Cum plătesc?", text: "Plătești la livrare, după ce comanda a fost confirmată telefonic." },
      litru: {
        titlu: "Ce înseamnă prețul pe litru?",
        text: "Prețul produsului împărțit la numărul de litri. Așa compari un bidon de 9 litri cu un bax de sticle.",
      },
      firme: {
        titlu: "Livrați apă și pentru firme?",
        text: "Da, cu factură pe firmă. Cantitatea și condițiile se stabilesc printr-o cerere de ofertă.",
      },
    },
  },
  cos: {
    adaugatTitlu: "Adăugat în coș",
    /** `{numar}`, `{nume}` și `{suma}`, totalul din coș. */
    adaugatText: "{numar} × {nume}. Total în coș: {suma} lei.",
  },
  /** Textele componentelor comune; paginile le trimit componentelor client. */
  componente: {
    moneda: "lei",
    /** Textele alternative ale imaginilor randate. */
    fotografii: {
      erou: "Bidon de 9 litri cu apă potabilă, pe o piatră udă în apă limpede",
      bidon: "Bidon de 9 litri cu apă potabilă",
      bidonPahar: "Bidon de 9 litri lângă un pahar cu apă",
      bax: "Bax de șase sticle de 1,5 litri, în folie cu mâner",
      sticla05: "Sticlă de 0,5 litri cu apă",
      sticla15: "Sticlă de 1,5 litri cu apă",
      oferta: "Un bidon de 9 litri și două baxuri de sticle de 1,5 litri",
      bidoane: "Două bidoane de 9 litri cu apă potabilă",
      banner: "Două baxuri de câte șase sticle de 1,5 litri",
    },
    breadcrumb: "Ești aici",
    cantitate: { eticheta: "Cantitate", scade: "Scade cantitatea", creste: "Crește cantitatea" },
    adauga: {
      adauga: "Adaugă",
      seAdauga: "Se adaugă",
      adaugat: "Adăugat",
      epuizat: "Epuizat",
      eroare: "Nu s-a putut adăuga. Încearcă din nou.",
    },
    card: {
      peLitru: "/L",
      pretVechi: "Preț vechi:",
      litru: "L",
      reducere: "Reducere {procent}%",
      inStoc: "În stoc",
      epuizat: "Epuizat",
      seIncarca: "Se încarcă produsul",
    },
    oferta: {
      fel: "Ofertă",
      contine: "Ce conține",
      pret: "Prețul ofertei:",
      pretFaraOferta: "Fără ofertă:",
      economisesti: "Economisești",
      vezi: "Vezi oferta",
      veziProdus: "Vezi produsul",
      incheiata: "Oferta s-a încheiat",
      alternative: "Vezi ofertele active",
      perioada: "{inceput} – {sfarsit}",
      faraTermen: "din {inceput}",
    },
    livrare: {
      eticheta: "Progres spre livrarea gratuită",
      pana: "Mai adaugă {suma} și livrarea este gratuită",
      atins: "Ai livrare gratuită",
    },
    sertar: {
      titlu: "Coșul tău",
      inchide: "Închide coșul",
      subtotal: "Subtotal produse",
      comanda: "Continuă spre comandă",
      livrareLaComanda: "Costul livrării se calculează după adresă.",
      elimina: "Elimină din coș",
      seIncarca: "Se încarcă coșul",
      gol: {
        titlu: "Coșul este gol",
        text: "Alege un bidon, câteva sticle sau un pachet.",
        actiune: "Vezi produsele",
      },
      eroare: {
        titlu: "Coșul nu s-a încărcat",
        text: "Produsele tale sunt păstrate. Verifică legătura la internet.",
        actiune: "Încearcă din nou",
      },
      recomandare: "Se potrivește cu comanda ta",
    },
    toast: { regiune: "Notificări", inchide: "Închide notificarea" },
    compozitie: {
      titlu: "Compoziția minerală",
      element: "Element",
      valoare: "Cantitate",
      unitate: "mg/L",
      mineralizare: "Mineralizare totală",
      ph: "pH",
      straturi: "Ponderea fiecărui ion în suma celor din tabel",
      buletin: "Buletin de analiză nr. {numar} din {data}",
      gol: {
        titlu: "Compoziția nu este publicată",
        text: "Tabelul apare după ce buletinul de analiză este încărcat.",
      },
      ioni: {
        bicarbonati: "Bicarbonați",
        calciu: "Calciu",
        sulfati: "Sulfați",
        magneziu: "Magneziu",
        cloruri: "Cloruri",
        sodiu: "Sodiu",
        potasiu: "Potasiu",
        nitrati: "Nitrați",
      },
    },
  },
  /** Numai pentru pagina /design-system. Toate cifrele de acolo sunt exemple. */
  designSystem: {
    introducere: "Apă limpede, piatră udă și lumină de dimineață. Aici sunt piesele din care se construiesc paginile.",
    exemplu: "Prețurile, produsele și valorile de pe această pagină sunt exemple, nu date reale.",
    cuprins: "Cuprins",
    sectiuni: {
      produse: { titlu: "Card de produs", nota: "Fotografia, cantitatea, prețul și prețul pe litru. Nimic în plus." },
      oferte: { titlu: "Card de ofertă și banner", nota: "Ce cuprinde, cât costă și cât economisești." },
      fotografie: {
        titlu: "Fotografia de produs",
        nota: "Fond deschis, aceeași lumină, același unghi, format 4:5. Paharul arată cât de mare e bidonul.",
      },
      tipografie: { titlu: "Tipografie", nota: "Literata pentru titluri și cifre, Manrope pentru text și interfață." },
      forme: { titlu: "Grilă și forme", nota: "12 coloane, pași de 4 px, colțuri calme." },
      iconite: { titlu: "Iconițe", nota: "Un singur set, pe grila de 24, cu aceeași linie la orice mărime." },
      butoane: { titlu: "Butoane", nota: "Portocaliul este numai pentru cumpărare și oferte." },
      campuri: { titlu: "Câmpuri", nota: "Etichetă mereu vizibilă, eroare lângă câmp, țintă de cel puțin 44 px." },
      etichete: { titlu: "Etichete și cantitate", nota: "Reducerea apare numai când e reală." },
      navigare: { titlu: "Breadcrumb și acordeon", nota: "Legături reale și întrebări care se deschid fără JavaScript." },
      analiza: { titlu: "Tabel de compoziție", nota: "Ca un buletin: straturi, apoi valorile exacte." },
      stari: { titlu: "Gol, eroare, încărcare", nota: "Fiecare spune ce s-a întâmplat și ce urmează." },
      cos: { titlu: "Toast și coș", nota: "Confirmarea apare în colț; coșul urcă de jos pe telefon." },
      culori: { titlu: "Culori", nota: "Toate vin din config/theme.ts." },
    },
    hero: {
      supratitlu: "Bidoane, sticle, baxuri",
      titlu: "Apă potabilă, adusă la ușă",
      text: "Bidoane de 9\u00a0litri și sticle de la 0,5\u00a0litri. La fiecare vezi prețul și prețul pe litru.",
      buton: "Comandă apă",
      companii: "Pentru companii",
    },
    tipografie: {
      titlu: "Apă rece, piatră și lumină",
      diacritice: "Înghețată în fântână, ștrengărița își spală țurțurii. ĂÂÎȘȚ ăâîșț",
      chirilica: "Питьевая вода с доставкой: быстро, честно, по расписанию.",
      text: "Comanzi online, confirmăm telefonic și aducem apa la adresa ta. Plătești la livrare.",
      marunt: "Text mărunt pentru condiții, surse și note. 1234567890",
      cifre: "9 L · 45 lei · 5 lei/L",
    },
    forme: {
      coloane: "Grila de 12 coloane",
      camp: "Câmp",
      control: "Butoane",
      card: "Carduri",
      panou: "Panouri și bannere",
    },
    butoane: {
      cumpara: "Comandă apă",
      principal: "Trimite cererea",
      secundar: "Vezi detaliile",
      discret: "Condiții de livrare",
      stari: ["Normal", "Indicat", "Focus", "Apăsat", "Dezactivat", "Încărcare"],
      seTrimite: "Se trimite",
      mic: "Mic",
      mediu: "Mediu",
      mare: "Mare",
    },
    campuri: {
      nume: "Numele tău",
      numeExemplu: "Ana Rusu",
      telefon: "Telefon",
      telefonAjutor: "Te sunăm numai pentru confirmarea comenzii.",
      telefonEroare: "Scrie un număr de forma +373 6X XXX XXX.",
      adresa: "Adresa",
      adresaVerifica: "Verificăm zona de livrare",
      dezactivat: "Cod de client",
      interval: "Interval de livrare",
      intervale: ["Dimineața", "După-amiaza"],
      observatii: "Observații pentru curier",
      observatiiExemplu: "Scara 2, interfonul nu funcționează.",
      acord: "Vreau să primesc oferte pe email.",
      obligatoriu: "Accept condițiile de vânzare.",
      obligatoriuEroare: "Fără acceptarea condițiilor nu putem prelua comanda.",
      tip: "Comand ca",
      persoana: "Persoană fizică",
      companie: "Companie",
    },
    etichete: {
      succes: "În stoc",
      atentie: "Date de test",
      eroare: "Plată respinsă",
      neutru: "Livrare programată",
      oferta: "Economisești 22 lei",
      descriereReducere: "Reducere 15%",
    },
    breadcrumb: ["Acasă", "Produse", "Apă în bidoane de 9 litri"],
    intrebari: [
      {
        titlu: "Cum se plătește?",
        text: "Exemplu de răspuns: plata se face la livrare. Metodele reale se completează de către proprietar.",
      },
      {
        titlu: "Pot schimba ora livrării?",
        text: "Exemplu de răspuns: da, sunând înainte de intervalul ales.",
      },
      {
        titlu: "Ce se întâmplă cu ambalajul gol?",
        text: "Exemplu de răspuns: condițiile de returnare apar aici după ce sunt stabilite.",
      },
    ],
    produse: {
      bidon: "Apă plată în bidon, exemplu",
      sticla: "Apă plată în sticlă, exemplu",
      pachet: "Bax de șase sticle, exemplu",
      epuizat: "Apă carbogazoasă, exemplu",
      imagini: "Imaginile sunt randări 3D, nu fotografiile produselor reale. Se înlocuiesc cu fotografiile proprietarului.",
    },
    oferta: {
      nume: "Bax pentru birou",
      include: ["2 baxuri de câte 6 sticle de 1,5 L", "1 bidon de 9 L"],
      perioada: "1 – 31 ianuarie (exemplu)",
      conditii: "O singură ofertă pe comandă.",
      numeVechi: "Weekend cu două bidoane",
      includeVechi: ["2 bidoane de 9 L"],
      perioadaVeche: "Încheiată pe 15 decembrie (exemplu)",
    },
    banner: { titlu: "Al doilea bax la jumătate de preț", text: "Exemplu de banner administrat din panou.", buton: "Vezi oferta" },
    analiza: { numar: "000 (exemplu)", data: "data exemplu" },
    stari: { eroareTitlu: "Lista nu s-a încărcat", eroareText: "Verifică legătura la internet și reîncearcă.", reincearca: "Reîncearcă", golTitlu: "Niciun produs aici", golText: "Schimbă filtrele sau vezi toate produsele.", sterge: "Șterge filtrele", seIncarca: "Se încarcă" },
    toast: {
      succes: { titlu: "Adăugat în coș", text: "Apă plată în bidon, 1 bucată" },
      eroare: { titlu: "Comanda nu a plecat", text: "Legătura s-a întrerupt. Datele au rămas în formular." },
      info: { titlu: "Livrare reprogramată", text: "Exemplu de mesaj informativ." },
      arataSucces: "Arată confirmarea",
      arataEroare: "Arată o eroare",
    },
    cos: {
      deschide: "Deschide coșul",
      gol: "Coș gol",
      incarcare: "Coș în încărcare",
      eroare: "Coș cu eroare",
      bidon: "Apă plată în bidon",
      bidonDetalii: "9 L, exemplu",
      pachet: "Bax de șase sticle",
      pachetDetalii: "6 × 1,5 L, exemplu",
    },
  },
  negasit: {
    cod: "Eroare 404",
    titlu: "Pagina nu a fost găsită",
    text: "Adresa nu există sau pagina a fost mutată. Caută ce aveai în minte sau alege o categorie.",
    inapoi: "Mergi la pagina principală",
    produse: "Vezi toate produsele",
    contact: "Scrie-ne",
    deLa: "de la {pret} lei",
    continua: "Legături utile",
  },
  cautare: {
    eticheta: "Caută în magazin",
    buton: "Caută",
    ajutor: "De exemplu: 9 litri, sticle, pachet.",
    rezultate: "Rezultate pentru „{q}”",
    niciunul: {
      titlu: "Nimic pentru „{q}”",
      text: "Încearcă un cuvânt mai scurt, de exemplu „9 litri”, sau alege o categorie.",
    },
  },
};

export type Dictionar = typeof ro;
