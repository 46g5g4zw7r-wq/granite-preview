/* SlabTrail — вкладка «Подробное описание работы сайта» (страница админа).
   window.SlabAbout.render(box, lang) — строит текст на нужном языке и кнопку отзывов/поддержки. */
(function (root) {
  "use strict";
  var MAIL = "support@slabtrail.com";
  var A = {
    en: {
      tab: "About",
      title: "How SlabTrail works — a detailed guide",
      intro: "SlabTrail keeps track of granite and quartz slabs and remnants, jobs and production in one place. The office works on a computer, the shop floor on phones — everyone sees the same live data.",
      sections: [
        ["Three sections and personal logins", [
          "Office, Shop floor and Admin each have their own screen with only the tools that section needs.",
          "Every employee signs in with their own login and password, so every action is recorded under their name.",
          "The administrator adds employees, sets their positions and decides who on the shop floor may add pieces."]],
        ["Receiving slabs", [
          "Print QR labels on a roll or an A4 sheet — each label gets its own number, no repeats.",
          "Stick the label on the slab and scan it: name, size and manufacturer fill in by themselves.",
          "Take a photo — the slab is saved with who received it and when."]],
        ["Remnants and measuring from a photo", [
          "Every remnant is stored with a photo, a cell number and its size in inches.",
          "Put the printed marker on the piece and take one photo: SlabTrail finds the edge and shows the overall size, the area and the largest rectangle inside — even for L-shaped pieces.",
          "Search by stone name or cell. The office can reserve a piece for a client or mark it sold."]],
        ["Orders", [
          "Open a job by its number and client, then scan the pieces you take — they leave the stock and stay linked to the job.",
          "If a piece doesn't fit, add another one to the same job. Nothing is ever deleted.",
          "You can load the list of open jobs from an Excel file, for example an export from Moraware Systemize. Job numbers then suggest themselves and the client fills in automatically."]],
        ["Production", [
          "On the shop floor each person taps Start and Finish on their stage of the job.",
          "The administrator sees what is in progress right now, who did each stage, when, and how long it took."]],
        ["Journal", [
          "Every action — receiving, cutting, reservations, sales, rejects, job list uploads — is written to the journal with the time and the person's name.",
          "Journal entries are kept in full and cannot be edited or deleted."]],
        ["Your data is safe", [
          "Each company's data is kept separately; other companies can never see it.",
          "Sign-in is protected from bots, and all data lives in the cloud, so it is the same on every phone and computer."]],
        ["Languages", [
          "English, French, Spanish and Russian. Each person picks their own language."]],
        ["Trial and price", [
          "The first 14 days are completely free, with every feature.",
          "After that, your first month is just $1. Then the subscription is $149 USD a month. The first 10 clients pay $99 USD a month for life."]]
      ],
      outroTitle: "We are building SlabTrail together with you",
      outro: [
        "Every shop works a little differently, and we want SlabTrail to fit yours. Tell us what is missing, what is inconvenient, or what you would like to add — we are ready to take your wishes into account and keep improving the service.",
        "We will be glad to hear any feedback, big or small. Thank you for trusting us with your stone!"],
      button: "Leave feedback · Support",
      subject: "SlabTrail — feedback",
      customTitle: "Need something of your own?",
      custom: ["Would you like a website made just for your company — your own workflow, your design, the features you need? Contact us: we will build a site of any kind, exactly the way you want it."],
      customButton: "Order a custom website",
      customSubject: "SlabTrail — Custom website for my company"
    },
    fr: {
      tab: "À propos",
      title: "Comment fonctionne SlabTrail — guide détaillé",
      intro: "SlabTrail suit les plaques et les restes de granit et de quartz, les travaux et la production au même endroit. Le bureau travaille sur ordinateur, l’atelier sur téléphone — tout le monde voit les mêmes données à jour.",
      sections: [
        ["Trois sections et des accès personnels", [
          "Bureau, Atelier et Admin ont chacun leur écran avec seulement les outils utiles.",
          "Chaque employé se connecte avec son identifiant et son mot de passe : chaque action est enregistrée à son nom.",
          "L’administrateur ajoute les employés, définit leurs postes et décide qui, à l’atelier, peut ajouter des pièces."]],
        ["Réception des plaques", [
          "Imprimez des étiquettes QR en rouleau ou sur une feuille A4 — chaque étiquette a son propre numéro, sans doublon.",
          "Collez l’étiquette sur la plaque et scannez-la : nom, dimensions et fabricant se remplissent seuls.",
          "Prenez une photo — la plaque est enregistrée avec qui l’a reçue et quand."]],
        ["Restes et mesure par photo", [
          "Chaque reste est enregistré avec une photo, un numéro d’emplacement et ses dimensions en pouces.",
          "Posez le marqueur imprimé sur la pièce et prenez une photo : SlabTrail trouve le contour et affiche l’encombrement, la surface et le plus grand rectangle intérieur — même pour les pièces en L.",
          "Recherchez par nom de pierre ou par emplacement. Le bureau peut réserver une pièce pour un client ou la marquer vendue."]],
        ["Commandes", [
          "Ouvrez un travail avec son numéro et son client, puis scannez les pièces utilisées : elles quittent le stock et restent liées au travail.",
          "Si une pièce ne convient pas, ajoutez-en une autre au même travail. Rien n’est jamais supprimé.",
          "Vous pouvez importer la liste des travaux ouverts depuis un fichier Excel, par exemple un export de Moraware Systemize. Les numéros sont alors proposés et le client se remplit automatiquement."]],
        ["Production", [
          "À l’atelier, chacun appuie sur Commencer et Terminer pour son étape du travail.",
          "L’administrateur voit ce qui est en cours, qui a fait chaque étape, quand et combien de temps cela a pris."]],
        ["Journal", [
          "Chaque action — réception, découpe, réservations, ventes, rejets, imports de la liste des travaux — est inscrite au journal avec l’heure et le nom de la personne.",
          "Les entrées du journal sont conservées en entier et ne peuvent être ni modifiées ni supprimées."]],
        ["Vos données sont protégées", [
          "Les données de chaque entreprise sont séparées ; les autres entreprises ne les voient jamais.",
          "La connexion est protégée contre les robots, et toutes les données sont dans le nuage : elles sont les mêmes sur chaque téléphone et ordinateur."]],
        ["Langues", [
          "Anglais, français, espagnol et russe. Chacun choisit sa langue."]],
        ["Essai et prix", [
          "Les 14 premiers jours sont entièrement gratuits, avec toutes les fonctions.",
          "Ensuite, le premier mois coûte seulement 1 $. Puis l’abonnement coûte 149 $ US par mois. Les 10 premiers clients paient 99 $ US par mois à vie."]]
      ],
      outroTitle: "Nous construisons SlabTrail avec vous",
      outro: [
        "Chaque atelier travaille un peu différemment, et nous voulons que SlabTrail s’adapte au vôtre. Dites-nous ce qui manque, ce qui gêne ou ce que vous aimeriez ajouter : nous sommes prêts à tenir compte de vos souhaits et à améliorer le service.",
        "Nous serons heureux de recevoir tous vos commentaires, petits ou grands. Merci de nous confier votre pierre !"],
      button: "Laisser un avis · Soutien",
      subject: "SlabTrail — avis",
      customTitle: "Besoin d’une solution sur mesure ?",
      custom: ["Vous souhaitez un site web conçu rien que pour votre entreprise — votre façon de travailler, votre design, les fonctions dont vous avez besoin ? Contactez-nous : nous réaliserons le site de votre choix, exactement comme vous le voulez."],
      customButton: "Commander un site sur mesure",
      customSubject: "SlabTrail — Site sur mesure pour mon entreprise"
    },
    es: {
      tab: "Acerca de",
      title: "Cómo funciona SlabTrail — guía detallada",
      intro: "SlabTrail lleva el control de placas y restos de granito y cuarzo, trabajos y producción en un solo lugar. La oficina trabaja en la computadora, el taller en el teléfono, y todos ven los mismos datos al momento.",
      sections: [
        ["Tres secciones y accesos personales", [
          "Oficina, Taller y Admin tienen cada uno su pantalla, solo con las herramientas que necesitan.",
          "Cada empleado entra con su propio usuario y contraseña, así cada acción queda registrada con su nombre.",
          "El administrador añade empleados, define sus puestos y decide quién en el taller puede añadir piezas."]],
        ["Recepción de placas", [
          "Imprima etiquetas QR en rollo o en hoja A4: cada etiqueta tiene su propio número, sin repeticiones.",
          "Pegue la etiqueta en la placa y escanéela: nombre, medidas y fabricante se rellenan solos.",
          "Tome una foto: la placa se guarda con quién la recibió y cuándo."]],
        ["Restos y medición por foto", [
          "Cada resto se guarda con foto, número de celda y medidas en pulgadas.",
          "Coloque el marcador impreso sobre la pieza y tome una foto: SlabTrail encuentra el borde y muestra la medida total, el área y el rectángulo más grande dentro, incluso en piezas en forma de L.",
          "Busque por nombre de piedra o por celda. La oficina puede reservar una pieza para un cliente o marcarla como vendida."]],
        ["Pedidos", [
          "Abra un trabajo con su número y cliente, y escanee las piezas que usa: salen del almacén y quedan ligadas al trabajo.",
          "Si una pieza no sirve, añada otra al mismo trabajo. Nunca se borra nada.",
          "Puede cargar la lista de trabajos abiertos desde un archivo de Excel, por ejemplo una exportación de Moraware Systemize. Así los números se sugieren solos y el cliente se rellena automáticamente."]],
        ["Producción", [
          "En el taller cada persona pulsa Empezar y Terminar en su etapa del trabajo.",
          "El administrador ve qué está en curso ahora, quién hizo cada etapa, cuándo y cuánto tardó."]],
        ["Diario", [
          "Cada acción —recepción, corte, reservas, ventas, rechazos, cargas de la lista de trabajos— se anota en el diario con la hora y el nombre de la persona.",
          "Las entradas del diario se guardan completas y no se pueden editar ni borrar."]],
        ["Sus datos están seguros", [
          "Los datos de cada empresa se guardan por separado; otras empresas nunca pueden verlos.",
          "El acceso está protegido contra bots y todos los datos están en la nube, así que son los mismos en cada teléfono y computadora."]],
        ["Idiomas", [
          "Inglés, francés, español y ruso. Cada persona elige su idioma."]],
        ["Prueba y precio", [
          "Los primeros 14 días son totalmente gratis, con todas las funciones.",
          "Después, el primer mes cuesta solo 1 $. Luego la suscripción cuesta 149 USD al mes. Los primeros 10 clientes pagan 99 USD al mes de por vida."]]
      ],
      outroTitle: "Construimos SlabTrail junto con usted",
      outro: [
        "Cada taller trabaja un poco diferente y queremos que SlabTrail se adapte al suyo. Cuéntenos qué falta, qué resulta incómodo o qué le gustaría añadir: estamos listos para tener en cuenta sus deseos y seguir mejorando el servicio.",
        "Nos alegrará recibir cualquier opinión, grande o pequeña. ¡Gracias por confiarnos su piedra!"],
      button: "Dejar una opinión · Soporte",
      subject: "SlabTrail — opinión",
      customTitle: "¿Necesita algo propio?",
      custom: ["¿Quiere un sitio web hecho solo para su empresa, con su forma de trabajar, su diseño y las funciones que necesita? Contáctenos: crearemos el sitio que desee, tal como lo imagina."],
      customButton: "Encargar un sitio a medida",
      customSubject: "SlabTrail — Sitio web a medida para mi empresa"
    },
    ru: {
      tab: "Описание",
      title: "Подробное описание работы нашего сайта",
      intro: "SlabTrail ведёт учёт слэбов и остатков гранита и кварца, заказов и производства в одном месте. Офис работает с компьютера, цех — с телефонов, и все видят одни и те же данные в реальном времени.",
      sections: [
        ["Три раздела и личные входы", [
          "У Офиса, Цеха и Админа свои экраны — только с теми инструментами, которые нужны этому разделу.",
          "Каждый сотрудник входит под своим логином и паролем, поэтому любое действие записывается на его имя.",
          "Администратор добавляет сотрудников, задаёт должности и решает, кому в цеху можно добавлять куски."]],
        ["Приход слэбов", [
          "Печатайте QR-наклейки на рулоне или на листе A4 — у каждой свой номер, повторов не будет.",
          "Наклейте наклейку на слэб и отсканируйте: название, размер и производитель заполнятся сами.",
          "Сделайте фото — слэб сохранится вместе с тем, кто его принял и когда."]],
        ["Остатки и измерение по фото", [
          "Каждый остаток хранится с фото, номером ячейки и размером в дюймах.",
          "Положите на кусок напечатанный маркер и сделайте одно фото: SlabTrail сам найдёт край и покажет габарит, площадь и самый большой прямоугольник внутри — даже у Г-образных кусков.",
          "Ищите по названию камня или ячейке. Офис может зарезервировать кусок за клиентом или отметить проданным."]],
        ["Заказы", [
          "Откройте работу по номеру и клиенту, затем сканируйте куски, которые берёте, — они уходят со склада и остаются привязанными к работе.",
          "Если кусок не подошёл, добавьте к той же работе другой. Ничего никогда не удаляется.",
          "Список открытых работ можно загрузить из файла Excel, например из выгрузки Moraware Systemize. Тогда номера работ подсказываются сами, а клиент подставляется автоматически."]],
        ["Производство", [
          "В цеху каждый нажимает «Начать» и «Закончить» на своём этапе работы.",
          "Администратор видит, что сейчас в работе, кто сделал каждый этап, когда и сколько это заняло времени."]],
        ["Журнал", [
          "Каждое действие — приход, распил, резерв, продажа, брак, загрузка списка работ — записывается в журнал со временем и именем сотрудника.",
          "Записи журнала хранятся полностью, их нельзя изменить или удалить."]],
        ["Ваши данные под защитой", [
          "Данные каждой компании хранятся отдельно, другие компании их никогда не увидят.",
          "Вход защищён от ботов, а все данные хранятся в облаке — на любом телефоне и компьютере они одинаковые."]],
        ["Языки", [
          "Английский, французский, испанский и русский. Каждый сотрудник выбирает свой язык."]],
        ["Пробный период и цена", [
          "Первые 14 дней — полностью бесплатно, со всеми возможностями.",
          "Затем первый месяц — всего $1. Дальше подписка стоит $149 USD в месяц. Первые 10 клиентов платят $99 USD в месяц навсегда."]]
      ],
      outroTitle: "Мы создаём SlabTrail вместе с вами",
      outro: [
        "Каждый цех работает немного по-своему, и мы хотим, чтобы SlabTrail подходил именно вашему. Расскажите, чего не хватает, что неудобно или что хотелось бы добавить, — мы готовы учитывать ваши пожелания и дополнения и делать сервис лучше.",
        "Будем рады любым отзывам — большим и маленьким. Спасибо, что доверяете нам свой камень!"],
      button: "Оставить отзыв · Поддержка",
      subject: "SlabTrail — отзыв",
      customTitle: "Нужно что-то своё?",
      custom: ["Хотите сайт, сделанный только для вашей компании, — под ваш порядок работы, в вашем стиле и с нужными вам функциями? Свяжитесь с нами: мы сделаем любой сайт по вашему желанию."],
      customButton: "Заказать сайт под ключ",
      customSubject: "SlabTrail — Сайт для моей компании"
    }
  };
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function render(box, lang) {
    var t = A[lang] || A.en;
    var wrap = el("article", "about", null, box); wrap.id = "aboutView";
    el("h2", "view-title", t.title, wrap);
    el("p", "about-intro", t.intro, wrap);
    t.sections.forEach(function (s) {
      var sec = el("section", "about-sec", null, wrap);
      el("h3", null, s[0], sec);
      var ul = el("ul", null, null, sec);
      s[1].forEach(function (line) { el("li", null, line, ul); });
    });
    var end = el("section", "about-end", null, wrap);
    el("h3", null, t.outroTitle, end);
    t.outro.forEach(function (p) { el("p", null, p, end); });
    var a = el("a", "btn gold about-btn", "✉ " + t.button, end);
    a.id = "aboutFeedback";
    a.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(t.subject);
    el("p", "mnote", MAIL, end);
    // Заказная разработка: сайт только для этой компании
    var cus = el("section", "about-end about-custom", null, wrap);
    el("h3", null, t.customTitle, cus);
    t.custom.forEach(function (p) { el("p", null, p, cus); });
    var ca = el("a", "btn about-btn", "✦ " + t.customButton, cus);
    ca.id = "aboutCustom";
    ca.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(t.customSubject);
  }
  root.SlabAbout = { render: render, tab: function (lang) { return (A[lang] || A.en).tab; }, _A: A };
})(window);
