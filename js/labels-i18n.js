// Страница «Печать QR-наклеек» на языке пользователя (granite.lang). Тексты в разметке помечены data-i18n / data-i18n-ph.
// window.LABELS_T(key) — сообщения для labels-5.js (ошибки и подписи на наклейке).
(function () {
  var T = {
    ru: {
      title: "Печать QR-наклеек",
      note: "Наклейка 20 × 60 мм, QR 18 мм. Печатайте в масштабе 100 %, без «По размеру страницы». Номера S-001… берутся из счётчика приложения, поэтому повторов не будет. В QR записаны номер, название, размер, ячейка, номер работы и производитель.",
      name: "Название камня (обязательно)", namePh: "Например: Silestone Raw G 3CM",
      maker: "Производитель (необязательно)", makerPh: "Например: Caesarstone — выберите из списка или впишите свой",
      makerHint: "Можно не заполнять. Пригодится, если у разных производителей камни называются одинаково.",
      size: "Размер, дюймы (необязательно)", cell: "Ячейка (необязательно)", job: "Номер работы (необязательно)",
      count: "Сколько наклеек", mode: "Какой принтер", roll: "Рулон наклеек (по одной на страницу)", sheet: "Лист A4 (сетка 10 × 4)",
      make: "Сформировать", print: "Печатать",
      eCount: "Введите число от 1 до 50.", eName: "Введите название камня: оно печатается на наклейке и попадает в QR.",
      eNet: "Не удалось получить номера с сервера. Войдите в SlabTrail (Офис или Админ) в этом браузере и проверьте интернет.",
      eFirst: "Сначала сформируйте наклейки.", lCell: "яч.", lJob: "Работа"
    },
    en: {
      title: "Print QR labels",
      note: "Label 20 × 60 mm, QR 18 mm. Print at 100 % scale, without “Fit to page”. S-001… numbers come from the app counter, so there are no duplicates. The QR holds the number, name, size, cell, job number and manufacturer.",
      name: "Stone name (required)", namePh: "For example: Silestone Raw G 3CM",
      maker: "Manufacturer (optional)", makerPh: "For example: Caesarstone — pick from the list or type your own",
      makerHint: "Optional. Useful when stones from different manufacturers have the same name.",
      size: "Size, inches (optional)", cell: "Cell (optional)", job: "Job number (optional)",
      count: "How many labels", mode: "Printer", roll: "Label roll (one per page)", sheet: "A4 sheet (10 × 4 grid)",
      make: "Generate", print: "Print",
      eCount: "Enter a number from 1 to 50.", eName: "Enter the stone name: it is printed on the label and stored in the QR.",
      eNet: "Could not get numbers from the server. Sign in to SlabTrail (Office or Admin) in this browser and check the internet.",
      eFirst: "Generate the labels first.", lCell: "Cell", lJob: "Job"
    },
    fr: {
      title: "Imprimer des étiquettes QR",
      note: "Étiquette 20 × 60 mm, QR 18 mm. Imprimez à 100 %, sans « Ajuster à la page ». Les numéros S-001… viennent du compteur de l’application, sans doublons. Le QR contient le numéro, le nom, les dimensions, l’emplacement, le numéro de travail et le fabricant.",
      name: "Nom de la pierre (obligatoire)", namePh: "Par exemple : Silestone Raw G 3CM",
      maker: "Fabricant (facultatif)", makerPh: "Par exemple : Caesarstone — choisissez dans la liste ou saisissez le vôtre",
      makerHint: "Facultatif. Utile quand des pierres de fabricants différents portent le même nom.",
      size: "Dimensions, pouces (facultatif)", cell: "Emplacement (facultatif)", job: "Numéro de travail (facultatif)",
      count: "Nombre d’étiquettes", mode: "Imprimante", roll: "Rouleau d’étiquettes (une par page)", sheet: "Feuille A4 (grille 10 × 4)",
      make: "Générer", print: "Imprimer",
      eCount: "Entrez un nombre de 1 à 50.", eName: "Entrez le nom de la pierre : il est imprimé sur l’étiquette et enregistré dans le QR.",
      eNet: "Impossible d’obtenir les numéros du serveur. Connectez-vous à SlabTrail (Bureau ou Admin) dans ce navigateur et vérifiez Internet.",
      eFirst: "Générez d’abord les étiquettes.", lCell: "Empl.", lJob: "Travail"
    },
    es: {
      title: "Imprimir etiquetas QR",
      note: "Etiqueta de 20 × 60 mm, QR de 18 mm. Imprima al 100 %, sin «Ajustar a la página». Los números S-001… salen del contador de la aplicación, sin repetidos. El QR guarda el número, el nombre, las medidas, la celda, el número de trabajo y el fabricante.",
      name: "Nombre de la piedra (obligatorio)", namePh: "Por ejemplo: Silestone Raw G 3CM",
      maker: "Fabricante (opcional)", makerPh: "Por ejemplo: Caesarstone — elija de la lista o escriba el suyo",
      makerHint: "Opcional. Sirve cuando piedras de fabricantes distintos tienen el mismo nombre.",
      size: "Medidas, pulgadas (opcional)", cell: "Celda (opcional)", job: "Número de trabajo (opcional)",
      count: "Cuántas etiquetas", mode: "Impresora", roll: "Rollo de etiquetas (una por página)", sheet: "Hoja A4 (cuadrícula 10 × 4)",
      make: "Generar", print: "Imprimir",
      eCount: "Escriba un número del 1 al 50.", eName: "Escriba el nombre de la piedra: se imprime en la etiqueta y se guarda en el QR.",
      eNet: "No se pudieron obtener los números del servidor. Entre en SlabTrail (Oficina o Admin) en este navegador y revise internet.",
      eFirst: "Primero genere las etiquetas.", lCell: "Celda", lJob: "Trabajo"
    }
  };
  var lang = "en";
  try { lang = localStorage.getItem("granite.lang") || "en"; } catch (e) {}
  var D = T[lang] || T.en;
  window.LABELS_T = function (k) { return D[k] || T.ru[k] || k; };
  document.documentElement.lang = lang;
  [].forEach.call(document.querySelectorAll("[data-i18n]"), function (el) { el.textContent = window.LABELS_T(el.getAttribute("data-i18n")); });
  [].forEach.call(document.querySelectorAll("[data-i18n-ph]"), function (el) { el.placeholder = window.LABELS_T(el.getAttribute("data-i18n-ph")); });
})();
