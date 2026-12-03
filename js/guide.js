/* SlabTrail — большая кнопка «Как начать» на главной: как подключить компанию, вход админа, пробный период, сотрудники. */
(function () {
  "use strict";
  var MAIL = "support@slabtrail.com";
  var G = {
    en: {
      btn: "How to get started", title: "How to get started with SlabTrail", close: "Close",
      steps: [
        ["Connect your company", "Write to us at " + MAIL + ": your company name and the administrator’s e-mail. We will set up your company and reply with sign-in details."],
        ["Administrator sign-in", "Open slabtrail.com, press Admin and sign in with your e-mail and password. Forgot the password? Press “Forgot password?” — a link to set a new one comes to your e-mail."],
        ["14 days free", "The free period starts at your first sign-in: every feature, no payment. After that, your first month is just $1, then the regular subscription price. Your data is always kept."],
        ["Add your team", "Admin → Staff: enter the name, login, section (Office or Shop floor), position and a temporary password. Employees don’t need an e-mail: they sign in with their login and choose their own password the first time."],
        ["Start working", "Print QR labels, receive slabs, photograph and measure remnants, open jobs — or load them from Excel/Moraware. The shop floor marks each stage, and everything is written to the journal."]
      ],
      more: "A detailed guide is on the admin page, in the “About” tab.",
      write: "Write to us", ask: "Questions? We reply in English, French, Spanish and Russian.", subject: "SlabTrail — connect my company"
    },
    fr: {
      btn: "Comment commencer", title: "Comment commencer avec SlabTrail", close: "Fermer",
      steps: [
        ["Connectez votre entreprise", "Écrivez-nous à " + MAIL + " : le nom de votre entreprise et le courriel de l’administrateur. Nous créons votre entreprise et vous répondons avec les informations de connexion."],
        ["Connexion de l’administrateur", "Ouvrez slabtrail.com, appuyez sur Admin et connectez-vous avec votre courriel et votre mot de passe. Mot de passe oublié ? Appuyez sur « Mot de passe oublié ? » — un lien arrive par courriel."],
        ["14 jours gratuits", "La période gratuite commence à la première connexion : toutes les fonctions, sans paiement. Ensuite, le premier mois coûte seulement 1 $, puis le prix normal de l’abonnement. Vos données sont toujours conservées."],
        ["Ajoutez votre équipe", "Admin → Employés : nom, identifiant, section (Bureau ou Atelier), poste et mot de passe temporaire. Les employés n’ont pas besoin de courriel : ils se connectent avec leur identifiant et choisissent leur mot de passe la première fois."],
        ["Au travail", "Imprimez les étiquettes QR, recevez les plaques, photographiez et mesurez les restes, ouvrez les travaux — ou importez-les depuis Excel/Moraware. L’atelier pointe chaque étape, et tout est inscrit au journal."]
      ],
      more: "Un guide détaillé se trouve sur la page admin, onglet « À propos ».",
      write: "Nous écrire", ask: "Des questions ? Nous répondons en anglais, français, espagnol et russe.", subject: "SlabTrail — connecter mon entreprise"
    },
    es: {
      btn: "Cómo empezar", title: "Cómo empezar con SlabTrail", close: "Cerrar",
      steps: [
        ["Conecte su empresa", "Escríbanos a " + MAIL + ": el nombre de su empresa y el correo del administrador. Creamos su empresa y le respondemos con los datos de acceso."],
        ["Acceso del administrador", "Abra slabtrail.com, pulse Admin y entre con su correo y contraseña. ¿Olvidó la contraseña? Pulse «¿Olvidó la contraseña?» y le llegará un enlace por correo."],
        ["14 días gratis", "El periodo gratuito empieza con el primer acceso: todas las funciones, sin pagar. Después, el primer mes cuesta solo 1 $ y luego el precio normal de la suscripción. Sus datos siempre se conservan."],
        ["Añada a su equipo", "Admin → Empleados: nombre, usuario, sección (Oficina o Taller), puesto y contraseña temporal. Los empleados no necesitan correo: entran con su usuario y eligen su contraseña la primera vez."],
        ["A trabajar", "Imprima etiquetas QR, reciba placas, fotografíe y mida restos, abra trabajos o cárguelos desde Excel/Moraware. El taller marca cada etapa y todo queda en el diario."]
      ],
      more: "La guía detallada está en la página de admin, pestaña «Acerca de».",
      write: "Escríbanos", ask: "¿Preguntas? Respondemos en inglés, francés, español y ruso.", subject: "SlabTrail — conectar mi empresa"
    },
    ru: {
      btn: "Как начать", title: "Как начать работать в SlabTrail", close: "Закрыть",
      steps: [
        ["Подключите компанию", "Напишите нам на " + MAIL + ": название компании и e-mail администратора. Мы создадим вашу компанию и пришлём данные для входа."],
        ["Вход администратора", "Откройте slabtrail.com, нажмите «Админ» и войдите по e-mail и паролю. Забыли пароль? Нажмите «Забыли пароль?» — ссылка для нового пароля придёт на почту."],
        ["14 дней бесплатно", "Бесплатный период начинается с первого входа: все возможности, без оплаты. Затем первый месяц — всего $1, дальше обычная цена подписки. Ваши данные всегда сохраняются."],
        ["Добавьте сотрудников", "Админ → «Сотрудники»: имя, логин, раздел (Офис или Цех), должность и временный пароль. Сотрудникам не нужна почта: они входят по логину и при первом входе задают свой пароль."],
        ["Начинайте работать", "Печатайте QR-наклейки, принимайте слэбы, фотографируйте и меряйте остатки, открывайте заказы — или загружайте их из Excel/Moraware. Цех отмечает каждый этап, а всё записывается в журнал."]
      ],
      more: "Подробное описание — на странице админа, во вкладке «Описание».",
      write: "Написать нам", ask: "Есть вопросы? Отвечаем на английском, французском, испанском и русском.", subject: "SlabTrail — подключить компанию"
    }
  };
  // язык страницы ставит заставка (html lang) — берём его, запасной вариант — сохранённый выбор
  function lang() {
    var l = document.documentElement.lang;
    if (!G[l]) { try { l = localStorage.getItem("granite.lang"); } catch (e) { l = ""; } }
    return G[l] ? l : "en";
  }
  function el(tag, cls, text, parent) {
    var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e;
  }
  var btn = el("button", "guide-btn", null, document.body); btn.type = "button"; btn.id = "guideBtn";
  btn.setAttribute("aria-haspopup", "dialog");
  var panel = el("div", "guide", null, document.body); panel.id = "guide"; panel.hidden = true;
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.setAttribute("aria-labelledby", "guideTitle");
  var card = el("div", "guide-card", null, panel);
  function render() {
    var t = G[lang()];
    btn.textContent = "ⓘ " + t.btn;
    card.innerHTML = "";
    if (panel.hidden) return; // содержимое (и ссылка на почту) появляется только в открытом окне
    var head = el("div", "guide-head", null, card);
    var h = el("h2", null, t.title, head); h.id = "guideTitle";
    var x = el("button", "guide-x", "×", head); x.type = "button"; x.id = "guideClose"; x.setAttribute("aria-label", t.close);
    x.addEventListener("click", close);
    var ol = el("ol", "guide-steps", null, card);
    t.steps.forEach(function (s) { var li = el("li", null, null, ol); el("b", null, s[0], li); el("p", null, s[1], li); });
    el("p", "guide-more", t.more, card);
    var foot = el("div", "guide-foot", null, card);
    var a = el("a", "guide-mail", "✉ " + t.write, foot); a.id = "guideMail";
    a.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(t.subject);
    el("span", null, t.ask, foot);
  }
  var lastFocus = null;
  function open() { lastFocus = document.activeElement; panel.hidden = false; render(); document.body.classList.add("guide-open"); var c = document.getElementById("guideClose"); if (c) c.focus(); }
  function close() { panel.hidden = true; document.body.classList.remove("guide-open"); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  btn.addEventListener("click", open);
  panel.addEventListener("click", function (e) { if (e.target === panel) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) close(); });
  // язык меняется кнопками в правом углу — подписи следом
  Array.prototype.forEach.call(document.querySelectorAll(".lang button"), function (b) {
    b.addEventListener("click", render); // обработчик заставки уже сменил html lang (он подключён раньше)
  });
  render();
})();
