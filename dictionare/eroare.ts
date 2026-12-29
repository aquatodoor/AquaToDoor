/**
 * Textele paginii de eroare. Stau separat, ca browserul să nu primească tot
 * dicționarul odată cu ea.
 */
export const eroare = {
  titlu: "Pagina nu se încarcă",
  text: "Datele nu au putut fi citite acum. Încearcă din nou peste câteva momente.",
  reia: "Încearcă din nou",
  acasa: "Prima pagină",
  panou: "Începutul panoului",
};

export const eroareRu: typeof eroare = {
  titlu: "Страница не загружается",
  text: "Сейчас не удалось прочитать данные. Попробуйте ещё раз через несколько минут.",
  reia: "Попробовать ещё раз",
  acasa: "Главная страница",
  panou: eroare.panou,
};
