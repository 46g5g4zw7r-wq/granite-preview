(function () {
  var PHOTOS = Array.apply(null, Array(27)).map(function (_, i) { return i + 1; }).map(function (n) { return "url(img/s" + n + ".webp)"; });
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var space = document.getElementById("space");
  var band = document.getElementById("band");
  var track = document.getElementById("track");

  var W = window.innerWidth, H = window.innerHeight;
  var topZ = 2000;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pickOther(exclude) {
    var c; do { c = PHOTOS[Math.floor(Math.random() * PHOTOS.length)]; } while (exclude.indexOf(c) !== -1);
    return c;
  }

  /* Путь плашки по экрану: несколько синусов разной частоты */
  function pathAt(s, t) {
    var nx = 0.5 + 0.36 * Math.sin(t * s.fx1 + s.px1) + 0.14 * Math.sin(t * s.fx2 + s.px2);
    var ny = 0.5 + 0.34 * Math.sin(t * s.fy1 + s.py1) + 0.12 * Math.sin(t * s.fy2 + s.py2);
    var nz = Math.sin(t * s.fz + s.pz);
    return { x: nx * W, y: ny * H, nz: nz };
  }

  function newParams() {
    return {
      fx1: rnd(0.11, 0.26), fx2: rnd(0.05, 0.13), px1: rnd(0, 6.28), px2: rnd(0, 6.28),
      fy1: rnd(0.09, 0.22), fy2: rnd(0.04, 0.12), py1: rnd(0, 6.28), py2: rnd(0, 6.28),
      fz: rnd(0.07, 0.18), pz: rnd(0, 6.28), depth: rnd(260, 420),
      fr: rnd(0.12, 0.25), pr: rnd(0, 6.28),
      rate: rnd(1 / 18, 1 / 8), off: rnd(0, 360)
    };
  }

  /* Превращает элемент .float в управляемую плашку: мышь ловит её и двигает */
  var state = [];
  function makePlate(el, params) {
    var flip = el.querySelector(".flip");
    var back = el.querySelector(".face.back");
    var front = el.querySelector(".face.front");
    var s = Object.assign(params, {
      el: el, flip: flip, back: back, front: front,
      w: 0, h: 0, turns: -1,
      baseX: 0, baseY: 0, ox: 0, oy: 0, vx: 0, vy: 0,
      spin: 0, spinTarget: 0, drag: null, zBoost: 0
    });

    el.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      var cx = s.baseX + s.ox, cy = s.baseY + s.oy;
      s.drag = {
        id: e.pointerId,
        gx: e.clientX - cx, gy: e.clientY - cy,
        x0: e.clientX, y0: e.clientY, t0: performance.now(),
        lastX: e.clientX, lastY: e.clientY, lastT: performance.now()
      };
      s.vx = 0; s.vy = 0;
      topZ += 1; s.zBoost = topZ;
      el.classList.add("dragging");
    });

    el.addEventListener("pointermove", function (e) {
      var d = s.drag;
      if (!d || e.pointerId !== d.id) return;
      var now = performance.now();
      var dx = e.clientX - d.lastX, dy = e.clientY - d.lastY;
      s.ox = (e.clientX - d.gx) - s.baseX;
      s.oy = (e.clientY - d.gy) - s.baseY;
      s.spin += dx * 0.6;
      s.spinTarget = s.spin;
      s.vx = now - d.lastT > 80 ? 0 : dx;
      s.vy = now - d.lastT > 80 ? 0 : dy;
      d.lastX = e.clientX; d.lastY = e.clientY; d.lastT = now;
    });

    function endDrag(e) {
      var d = s.drag;
      if (!d || e.pointerId !== d.id) return;
      var dt = performance.now() - d.t0;
      var dist = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
      if (dist < 6 && dt < 350) { s.spinTarget = s.spin + 180; }
      s.drag = null;
      el.classList.remove("dragging");
    }
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);

    state.push(s);
    return s;
  }

  // Начальные плашки на главном экране
  Array.prototype.slice.call(space.querySelectorAll(".float")).forEach(function (el) {
    var back = el.querySelector(".face.back");
    var front = el.querySelector(".face.front");
    // Картинка задана классом bg-sN (без style-атрибута в разметке); дальше скрипт работает со style
    var bg = /\bbg-(s\d+)\b/.exec(front.className);
    if (bg && !front.style.backgroundImage) front.style.backgroundImage = "url(img/" + bg[1] + ".webp)";
    back.style.backgroundImage = pickOther([front.style.backgroundImage]);
    makePlate(el, newParams());
  });

  function measure() {
    W = window.innerWidth; H = window.innerHeight;
    state.forEach(function (s) { s.w = s.el.offsetWidth; s.h = s.el.offsetHeight; });
  }

  function frame(ms) {
    var t = ms / 1000;
    state.forEach(function (s) {
      var p = pathAt(s, t);
      var z = p.nz * s.depth;
      s.baseX = p.x;
      s.baseY = p.y;
      var scale = 1 + p.nz * 0.18;

      if (!s.drag) {
        s.ox += s.vx; s.oy += s.vy;
        s.vx *= 0.93; s.vy *= 0.93;
        s.spin += (s.spinTarget - s.spin) * 0.12;
      }
      var cx = Math.min(W, Math.max(0, s.baseX + s.ox));
      var cy = Math.min(H, Math.max(0, s.baseY + s.oy));
      s.ox = cx - s.baseX; s.oy = cy - s.baseY;

      var rx = 22 * Math.sin(t * s.fr + s.pr);
      var rz = 10 * Math.sin(t * s.fr * 0.6 + s.pr * 2);
      var angle = t * s.rate * 360 + s.off;
      var turns = Math.floor(angle / 360);
      if (turns !== s.turns) {
        s.turns = turns;
        if (turns > 0) {
          s.back.style.backgroundImage = pickOther([s.front.style.backgroundImage, s.back.style.backgroundImage]);
        }
      }

      s.el.style.transform =
        "translate3d(" + (cx - s.w / 2).toFixed(1) + "px," + (cy - s.h / 2).toFixed(1) + "px," + z.toFixed(1) + "px) " +
        "rotateX(" + rx.toFixed(1) + "deg) rotateZ(" + rz.toFixed(1) + "deg) " +
        "scale(" + scale.toFixed(3) + ")";
      s.flip.style.transform = "rotateY(" + (angle + s.spin).toFixed(1) + "deg)";
      s.el.style.zIndex = s.drag || s.zBoost ? String(s.zBoost || topZ) : String(Math.round(z + 1000));
      s.el.style.opacity = String(0.82 + 0.18 * (p.nz + 1) / 2);
    });
    if (!reduce) requestAnimationFrame(frame);
  }

  window.addEventListener("resize", measure);
  measure();
  if (reduce) {
    state.forEach(function (s, i) {
      var cols = 4, col = i % cols, row = Math.floor(i / cols);
      var x = (0.15 + col * 0.23) * W, y = (0.3 + row * 0.4) * H;
      s.el.style.transform = "translate3d(" + (x - s.w / 2) + "px," + (y - s.h / 2) + "px,0)";
    });
  } else {
    requestAnimationFrame(frame);
  }

  /* ---------- Плашка из нижней строки: тянешь вверх — становится обычной ---------- */
  function promoteFlyer(flyer, e) {
    var r = flyer.getBoundingClientRect();
    var cxScreen = r.left + r.width / 2, cyScreen = r.top + r.height / 2;
    var frontImg = flyer.querySelector(".card.front").style.backgroundImage;
    var backImg = flyer.querySelector(".card.back").style.backgroundImage;

    var el = document.createElement("div");
    el.className = "float";
    el.innerHTML = '<div class="flip"><div class="face front"></div><div class="face back"></div></div>';
    el.querySelector(".face.front").style.backgroundImage = frontImg;
    el.querySelector(".face.back").style.backgroundImage = backImg;
    space.appendChild(el);

    var params = newParams();
    var s = makePlate(el, params);
    s.w = el.offsetWidth; s.h = el.offsetHeight;
    var t = performance.now() / 1000;
    var p = pathAt(s, t);
    // Плашка появляется ровно там, где была в строке
    s.ox = cxScreen - p.x; s.oy = cyScreen - p.y;
    s.baseX = p.x; s.baseY = p.y;

    // Сразу начинаем тянуть её мышкой
    el.setPointerCapture(e.pointerId);
    s.drag = {
      id: e.pointerId,
      gx: e.clientX - cxScreen, gy: e.clientY - cyScreen,
      x0: e.clientX, y0: e.clientY, t0: performance.now(),
      lastX: e.clientX, lastY: e.clientY, lastT: performance.now()
    };
    topZ += 1; s.zBoost = topZ;
    el.classList.add("dragging");
    flyer.remove();
    if (window.pulseHand) window.pulseHand(cxScreen, cyScreen);
  }

  /* ---------- Бегущая строка: плашки пролетают по одной ---------- */
  function spawnFlyer() {
    var el = document.createElement("div");
    el.className = "fly";
    el.style.animationDuration = rnd(7, 11).toFixed(1) + "s";
    var inner = document.createElement("div");
    inner.className = "fly-in";
    inner.style.animationDuration = rnd(2.5, 5).toFixed(1) + "s";
    inner.style.animationDelay = rnd(0, 2).toFixed(1) + "s";
    var front = document.createElement("div");
    front.className = "card front";
    var frontImg = pickOther([]);
    front.style.backgroundImage = frontImg;
    var back = document.createElement("div");
    back.className = "card back";
    back.style.backgroundImage = pickOther([frontImg]);
    inner.appendChild(front);
    inner.appendChild(back);
    el.appendChild(inner);
    band.appendChild(el);

    var pending = null;
    el.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      pending = { id: e.pointerId, y0: e.clientY };
    });
    el.addEventListener("pointermove", function (e) {
      if (!pending || e.pointerId !== pending.id) return;
      // Потянули вверх больше чем на 14 пикселей — плашка вылетает в главное поле
      if (pending.y0 - e.clientY > 14) {
        var p = pending; pending = null;
        promoteFlyer(el, e);
      }
    });
    function clearPending() { pending = null; }
    el.addEventListener("pointerup", clearPending);
    el.addEventListener("pointercancel", clearPending);

    el.addEventListener("animationend", function (e) {
      if (e.animationName === "fly" && el.parentNode) el.remove();
    });
  }

  function flyerLoop() {
    spawnFlyer();
    setTimeout(flyerLoop, rnd(900, 1800));
  }
  if (!reduce) {
    spawnFlyer();
    setTimeout(spawnFlyer, 700);
    setTimeout(flyerLoop, 1400);
  }

  /* ---------- Рука-указатель ---------- */
  (function () {
    var hand = document.getElementById("hand");
    var icon = document.getElementById("handIcon");
    var hovering = false, pressed = false;

    function place(x, y) { hand.style.left = x + "px"; hand.style.top = y + "px"; }
    function refresh() {
      hand.classList.toggle("show", hovering || pressed);
      hand.classList.toggle("press", pressed);
      icon.textContent = pressed ? "✊" : "🖐️";
    }
    function grabbable(t) { return !!(t && t.closest && t.closest(".fly, .float")); }

    document.addEventListener("pointermove", function (e) { place(e.clientX, e.clientY); });
    document.addEventListener("pointerover", function (e) { hovering = grabbable(e.target); refresh(); });
    document.addEventListener("pointerout", function (e) {
      if (grabbable(e.target) && !grabbable(e.relatedTarget)) { hovering = false; refresh(); }
    });
    document.addEventListener("pointerdown", function (e) {
      if (grabbable(e.target)) { pressed = true; place(e.clientX, e.clientY); refresh(); }
    });
    function release() { pressed = false; refresh(); }
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);

    // Вспышка, когда плашка вытащена из строки
    window.pulseHand = function (x, y) {
      hand.classList.remove("pulse");
      void hand.offsetWidth;
      place(x, y);
      hand.classList.add("pulse");
    };
  })();

  /* ---------- Окно входа (превью: пароль никуда не отправляется и не сохраняется) ---------- */
  var LOGIN = {
    ru: { enter: "Войти", title: "Вход", pw: "Пароль", show: "Показать", hide: "Скрыть", back: "Назад", submit: "Войти",
          email: "Логин", emailAdmin: "E-mail", emailEmpty: "Введите логин.", emailBad: "Проверьте логин или e-mail: похоже, ошибка.",
          forgotNote: "Превью: письмо для сброса пароля не отправляется.",
          empty: "Введите пароль.", wrong: "Пароль не подошёл. Попробуйте ещё раз.",
          demo: "Превью: проверка пароля ещё не подключена.", forgot: "Забыли пароль?" },
    fr: { enter: "Se connecter", title: "Connexion", pw: "Mot de passe", show: "Afficher", hide: "Masquer", back: "Retour", submit: "Se connecter",
          email: "Identifiant", emailAdmin: "E-mail", emailEmpty: "Saisissez votre identifiant.", emailBad: "Vérifiez l’identifiant ou l’e-mail : il semble y avoir une erreur.",
          forgotNote: "Aperçu : l’e-mail de réinitialisation n’est pas envoyé.",
          empty: "Saisissez le mot de passe.", wrong: "Mot de passe incorrect. Réessayez.",
          demo: "Aperçu : la vérification du mot de passe n’est pas encore branchée.", forgot: "Mot de passe oublié ?" },
    en: { enter: "Sign in", title: "Sign in", pw: "Password", show: "Show", hide: "Hide", back: "Back", submit: "Sign in",
          email: "Login", emailAdmin: "E-mail", emailEmpty: "Enter your login.", emailBad: "Check the login or e-mail: it looks wrong.",
          forgotNote: "Preview: the reset e-mail is not sent.",
          empty: "Enter the password.", wrong: "Wrong password. Try again.",
          demo: "Preview: password check is not connected yet.", forgot: "Forgot password?" }
  };
  // Разделы и подписи формы входа (4 языка)
  var SEC = {
    ru: { office: "Офис", admin: "Админ", shop: "Цех", pw2: "Повторите пароль", newPw: "Новый пароль", newPw2: "Повторите новый пароль",
          firstAdmin: "Первый вход администратора: придумайте пароль (не меньше 8 символов).",
          mustChange: "Это временный пароль от администратора. Придумайте свой (не меньше 8 символов).",
          other: "Ваш раздел — {s}. Войдите через кнопку «{s}».", wrongCred: "Неверный e-mail или пароль.",
          short: "Пароль должен быть не короче 8 символов.", same: "Новый пароль должен отличаться от временного.", mismatch: "Пароли не совпадают.", wait: "Проверяю…",
          proto: "", net: "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.", notOwner: "Первый вход администратора доступен только владельцу (его e-mail).",
          forgot: "Забыли пароль? Обратитесь к администратору — он выдаст временный пароль.",
          captcha: "Проверка от ботов не прошла. Обновите страницу и попробуйте ещё раз.", needEmail: "Введите свой e-mail выше и нажмите «Забыли пароль?» ещё раз.", resetSent: "Письмо со ссылкой отправлено на {e}. Откройте его и задайте новый пароль. Нет письма — проверьте «Спам».", resetFail: "Не удалось отправить письмо. Проверьте интернет и попробуйте позже." },
    fr: { office: "Bureau", admin: "Admin", shop: "Atelier", pw2: "Répétez le mot de passe", newPw: "Nouveau mot de passe", newPw2: "Répétez le nouveau mot de passe",
          firstAdmin: "Première connexion de l’administrateur : choisissez un mot de passe (8 caractères minimum).",
          mustChange: "C’est un mot de passe temporaire de l’administrateur. Choisissez le vôtre (8 caractères minimum).",
          other: "Votre section : {s}. Connectez-vous avec le bouton « {s} ».", wrongCred: "E-mail ou mot de passe incorrect.",
          short: "Le mot de passe doit contenir au moins 8 caractères.", same: "Le nouveau mot de passe doit être différent du temporaire.", mismatch: "Les mots de passe ne correspondent pas.", wait: "Vérification…",
          proto: "", net: "Pas de connexion au serveur. Vérifiez Internet et réessayez.", notOwner: "La première connexion administrateur est réservée au propriétaire (son e-mail).",
          forgot: "Mot de passe oublié ? Demandez à l’administrateur un mot de passe temporaire.",
          captcha: "La vérification anti-robot a échoué. Rechargez la page et réessayez.", needEmail: "Saisissez votre e-mail ci-dessus, puis touchez à nouveau « Mot de passe oublié ? ».", resetSent: "Un e-mail avec un lien a été envoyé à {e}. Ouvrez-le pour choisir un nouveau mot de passe. Pas d’e-mail ? Vérifiez les indésirables.", resetFail: "Impossible d’envoyer l’e-mail. Vérifiez Internet et réessayez plus tard." },
    en: { office: "Office", admin: "Admin", shop: "Shop floor", pw2: "Repeat password", newPw: "New password", newPw2: "Repeat new password",
          firstAdmin: "First administrator sign-in: choose a password (at least 8 characters).",
          mustChange: "This is a temporary password from the administrator. Choose your own (at least 8 characters).",
          other: "Your section is {s}. Sign in with the “{s}” button.", wrongCred: "Wrong e-mail or password.",
          short: "The password must be at least 8 characters.", same: "The new password must differ from the temporary one.", mismatch: "Passwords do not match.", wait: "Checking…",
          proto: "", net: "No connection to the server. Check the internet and try again.", notOwner: "The first administrator sign-in is for the owner only (their e-mail).",
          forgot: "Forgot your password? Ask the administrator for a temporary one.",
          captcha: "The bot check failed. Reload the page and try again.", needEmail: "Type your e-mail above and press “Forgot password?” again.", resetSent: "An e-mail with a link was sent to {e}. Open it to set a new password. No e-mail? Check spam.", resetFail: "Could not send the e-mail. Check the internet and try again later." },
    es: { office: "Oficina", admin: "Admin", shop: "Taller", pw2: "Repita la contraseña", newPw: "Contraseña nueva", newPw2: "Repita la contraseña nueva",
          firstAdmin: "Primer acceso del administrador: elija una contraseña (mínimo 8 caracteres).",
          mustChange: "Es una contraseña temporal del administrador. Elija la suya (mínimo 8 caracteres).",
          other: "Su sección es {s}. Entre con el botón «{s}».", wrongCred: "E-mail o contraseña incorrectos.",
          short: "La contraseña debe tener al menos 8 caracteres.", same: "La contraseña nueva debe ser distinta de la temporal.", mismatch: "Las contraseñas no coinciden.", wait: "Comprobando…",
          proto: "", net: "Sin conexión con el servidor. Compruebe Internet e inténtelo de nuevo.", notOwner: "El primer acceso de administrador es solo para el propietario (su e-mail).",
          forgot: "¿Olvidó la contraseña? Pida al administrador una temporal.",
          captcha: "La comprobación anti-bots falló. Recargue la página e inténtelo de nuevo.", needEmail: "Escriba su e-mail arriba y pulse de nuevo «¿Olvidó la contraseña?».", resetSent: "Se envió un correo con un enlace a {e}. Ábralo para elegir una contraseña nueva. ¿No llega? Revise el spam.", resetFail: "No se pudo enviar el correo. Compruebe Internet e inténtelo más tarde." }
  };
  // Регистрация компании и код компании для входа сотрудников
  var SU = {
    ru: { coCode: "Код компании (с QR-листка)", signupLink: "Новая компания? Создать — 14 дней бесплатно", newCo: "＋ Создать новую компанию — 14 дней бесплатно", more: "Что умеет SlabTrail (по-английски) →", taken: "Этот e-mail уже зарегистрирован. Войдите или нажмите «Забыли пароль?».", disposable: "Одноразовые адреса почты не принимаются. Укажите обычный рабочий e-mail.", title: "Регистрация компании",
          coName: "Название компании", submit: "Создать компанию", note: "Вы станете администратором. Мы пришлём письмо: нажмите ссылку в нём, потом войдите здесь с этим e-mail и паролем.",
          sent: "Готово! Письмо отправлено на {e}. Откройте его и нажмите ссылку, затем войдите. Нет письма — проверьте «Спам».", nameBad: "Введите название компании (от 2 символов).",
          rate: "Слишком много попыток. Подождите минуту и попробуйте снова.", confirmed: "E-mail подтверждён. Войдите с вашим e-mail и паролем — компания создастся сама.", codeBad: "Код компании: только латинские буквы, цифры и дефис." },
    fr: { coCode: "Code de l’entreprise (sur la feuille QR)", signupLink: "Nouvelle entreprise ? Créer — 14 jours gratuits", newCo: "＋ Créer une nouvelle entreprise — 14 jours gratuits", more: "Découvrir SlabTrail (en anglais) →", taken: "Cet e-mail est déjà inscrit. Connectez-vous ou cliquez sur « Mot de passe oublié ? ».", disposable: "Les adresses e-mail jetables ne sont pas acceptées. Indiquez une adresse e-mail habituelle.", title: "Inscription de l’entreprise",
          coName: "Nom de l’entreprise", submit: "Créer l’entreprise", note: "Vous serez l’administrateur. Nous vous enverrons un e-mail : cliquez sur le lien, puis connectez-vous ici avec cet e-mail et ce mot de passe.",
          sent: "C’est fait ! E-mail envoyé à {e}. Ouvrez-le et cliquez sur le lien, puis connectez-vous. Rien reçu ? Vérifiez les indésirables.", nameBad: "Saisissez le nom de l’entreprise (2 caractères minimum).",
          rate: "Trop de tentatives. Attendez une minute et réessayez.", confirmed: "E-mail confirmé. Connectez-vous avec votre e-mail et votre mot de passe : l’entreprise sera créée automatiquement.", codeBad: "Code de l’entreprise : lettres latines, chiffres et tiret uniquement." },
    en: { coCode: "Company code (from the QR sheet)", signupLink: "New company? Create one — 14 days free", newCo: "＋ Create a new company — 14 days free", more: "See how SlabTrail works →", taken: "This e-mail is already registered. Sign in or press “Forgot password?”.", disposable: "Disposable e-mail addresses are not accepted. Use your regular work e-mail.", title: "Register your company",
          coName: "Company name", submit: "Create company", note: "You will be the administrator. We will send you an e-mail: click the link in it, then sign in here with this e-mail and password.",
          sent: "Done! We sent an e-mail to {e}. Open it and click the link, then sign in. Nothing there? Check your spam folder.", nameBad: "Enter the company name (at least 2 characters).",
          rate: "Too many attempts. Wait a minute and try again.", confirmed: "E-mail confirmed. Sign in with your e-mail and password — your company will be created automatically.", codeBad: "Company code: Latin letters, digits and dashes only." },
    es: { coCode: "Código de la empresa (de la hoja QR)", signupLink: "¿Empresa nueva? Créela: 14 días gratis", newCo: "＋ Crear una empresa nueva — 14 días gratis", more: "Cómo funciona SlabTrail (en inglés) →", taken: "Este e-mail ya está registrado. Entre o pulse «¿Olvidó la contraseña?».", disposable: "No se aceptan direcciones de correo desechables. Use su e-mail habitual.", title: "Registro de la empresa",
          coName: "Nombre de la empresa", submit: "Crear empresa", note: "Usted será el administrador. Le enviaremos un correo: pulse el enlace y luego entre aquí con este e-mail y contraseña.",
          sent: "¡Listo! Enviamos un correo a {e}. Ábralo y pulse el enlace; luego entre. ¿No llegó? Revise el spam.", nameBad: "Escriba el nombre de la empresa (mínimo 2 caracteres).",
          rate: "Demasiados intentos. Espere un minuto e inténtelo de nuevo.", confirmed: "E-mail confirmado. Entre con su e-mail y contraseña: la empresa se creará sola.", codeBad: "Código de la empresa: solo letras latinas, números y guion." }
  };
  function U() { return SU[currentLang] || SU.en; }
  // Главная — всегда с чистого листа: вернулся сюда — вышел из раздела (общий компьютер в офисе)
  if (window.SlabAuth) window.SlabAuth.logout();
  // QR-код входа компании: slabtrail.com/?c=код — телефон запоминает компанию
  var urlQ = new URLSearchParams(location.search);
  if (window.SlabAuth && urlQ.get("c")) window.SlabAuth.setCompanyCode(urlQ.get("c"));
  var sectionsEl = document.getElementById("sections");
  var loginBox = document.getElementById("login");
  var loginForm = document.getElementById("loginForm");
  var pwInput = document.getElementById("pw");
  var showBtn = document.getElementById("showPw");
  var cancelBtn = document.getElementById("cancelBtn");
  var submitBtn = document.getElementById("submitBtn");
  var errEl = document.getElementById("err");
  var currentLang = "en";
  var cur = { section: null, mode: "in", email: "", pw: "" };
  function S() { return SEC[currentLang] || SEC.ru; }
  function $(id) { return document.getElementById(id); }

  function applyLogin(code) {
    currentLang = LOGIN[code] ? code : "en";
    var L = LOGIN[currentLang], T = S();
    $("goOffice").textContent = T.office; $("goAdmin").textContent = T.admin; $("goShop").textContent = T.shop;
    var company = getCompany();
    var head = cur.section ? L.title + " · " + T[cur.section] : L.title;
    $("loginTitle").textContent = company ? head + " · " + company : head;
    $("pwLabel").textContent = L.pw;
    $("pw2Label").textContent = T.pw2; $("newPwLabel").textContent = T.newPw; $("newPw2Label").textContent = T.newPw2;
    showBtn.textContent = pwInput.type === "text" ? L.hide : L.show;
    cancelBtn.textContent = L.back;
    submitBtn.textContent = L.submit;
    $("demoNote").textContent = T.proto;
    $("emailLabel").textContent = cur.section === "admin" ? (L.emailAdmin || "E-mail") : L.email;
    $("forgotBtn").textContent = L.forgot || "Забыли пароль?";
    $("modeNote").textContent = cur.mode === "setAdmin" ? T.firstAdmin : cur.mode === "change" ? T.mustChange : cur.mode === "signup" ? U().note : cur.confirmed ? U().confirmed : "";
    $("coCodeLabel").textContent = U().coCode; $("coNameLabel").textContent = U().coName; $("signupBtn").textContent = U().signupLink; $("goSignup").textContent = U().newCo; $("moreLink").textContent = U().more;
    if (cur.mode === "signup") { $("loginTitle").textContent = U().title; submitBtn.textContent = U().submit; }
    errEl.textContent = cur.notice || "";
  }

  function setMode(mode) {
    cur.mode = mode;
    var admin = cur.section === "admin";
    $("emailRow").hidden = mode === "change";
    $("pwRow").hidden = mode === "change";
    $("pw2Row").hidden = mode !== "setAdmin";
    $("chgRows").hidden = mode !== "change";
    $("forgotBtn").parentNode.hidden = mode !== "in";
    $("pw2Row").hidden = mode !== "setAdmin" && mode !== "signup";
    $("coNameRow").hidden = mode !== "signup";
    $("coCodeRow").hidden = admin || mode !== "in";
    $("signupRow").hidden = !admin || mode !== "in";
    if (mode !== "in") $("forgotBtn").parentNode.hidden = true;
    applyLogin(currentLang);
  }

  function openLogin(section, confirmed) {
    cur = { section: section, mode: "in", email: "", pw: "", confirmed: !!confirmed };
    $("coCode").value = window.SlabAuth && window.SlabAuth.companyCode ? window.SlabAuth.companyCode().replace(/^main$/, "") : "";
    setMode("in");
    if (section === "admin") window.SlabAuth.adminExists().then(function (has) { if (!has && cur.section === "admin" && cur.mode === "in") setMode("setAdmin"); });
    loginBox.classList.add("open");
    sectionsEl.hidden = true;
    document.body.classList.add("login-open");
    // Курсор в «Логин», только если ничего ещё не вводят (менеджер паролей заполняет сразу)
    setTimeout(function () { if (!loginBox.contains(document.activeElement)) $("email").focus(); }, 60);
    if (window.SlabCaptcha) window.SlabCaptcha.mount($("captchaBox")).catch(function () {});
  }
  function closeLogin() {
    loginBox.classList.remove("open");
    sectionsEl.hidden = false;
    document.body.classList.remove("login-open");
    ["pw", "pw2", "newPw", "newPw2"].forEach(function (id) { $(id).value = ""; });
    pwInput.type = "password";
    cur = { section: null, mode: "in", email: "", pw: "" };
    setMode("in");
  }

  $("goOffice").addEventListener("click", function () { openLogin("office"); });
  $("goAdmin").addEventListener("click", function () { openLogin("admin"); });
  $("goShop").addEventListener("click", function () { openLogin("shop"); });
  $("goSignup").addEventListener("click", function () { openLogin("admin"); cur.notice = ""; cur.confirmed = false; setMode("signup"); setTimeout(function () { $("coName").focus(); }, 80); });
  $("signupBtn").addEventListener("click", function () { cur.notice = ""; cur.confirmed = false; setMode("signup"); $("coName").focus(); });
  cancelBtn.addEventListener("click", closeLogin);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && loginBox.classList.contains("open")) closeLogin();
  });
  showBtn.addEventListener("click", function () {
    pwInput.type = pwInput.type === "password" ? "text" : "password";
    showBtn.textContent = pwInput.type === "text" ? LOGIN[currentLang].hide : LOGIN[currentLang].show;
    pwInput.focus();
  });
  $("forgotBtn").addEventListener("click", function () {
    // Сотрудникам пароль сбрасывает админ; самому админу приходит письмо со ссылкой
    if (cur.section !== "admin") { errEl.textContent = S().forgot; return; }
    var e = $("email").value.trim();
    if (e.indexOf("@") < 1) { errEl.textContent = S().needEmail; $("email").focus(); return; }
    var btn = $("forgotBtn"); btn.disabled = true; errEl.textContent = S().wait;
    window.SlabAuth.requestReset(e).then(function (r) {
      btn.disabled = false;
      errEl.textContent = r.ok ? S().resetSent.replace("{e}", e) : r.reason === "email" ? S().needEmail : r.reason === "captcha" ? S().captcha : S().resetFail;
    });
  });

  function shake() {
    loginBox.classList.remove("shake"); void loginBox.offsetWidth; loginBox.classList.add("shake");
  }
  function fail(msg) { errEl.textContent = msg; submitBtn.disabled = false; shake(); }
  function go(section) { window.location.href = "app.html?s=" + section; }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var L = LOGIN[currentLang], T = S(), A = window.SlabAuth;
    if (!A) { errEl.textContent = T.net; return; }
    if (cur.mode === "setAdmin") {
      var am = $("email").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(am)) return fail(L.emailBad);
      if (pwInput.value.length < A.MIN_PW) return fail(T.short);
      if (pwInput.value !== $("pw2").value) return fail(T.mismatch);
      submitBtn.disabled = true; errEl.textContent = T.wait;
      A.setAdminPw(am, pwInput.value).then(function (r) {
        if (r.ok) return go("admin");
        if (r.reason === "admin_exists") { setMode("in"); return fail(T.wrongCred); }
        fail(r.reason === "short" ? T.short : r.reason === "not_owner" ? T.notOwner : T.net);
      }, function () { fail(T.net); });
      return;
    }
    if (cur.mode === "signup") {
      var sm = $("email").value.trim(), cn = $("coName").value.trim();
      if (cn.length < 2) return fail(U().nameBad);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sm)) return fail(L.emailBad);
      if (pwInput.value.length < A.MIN_PW) return fail(T.short);
      if (pwInput.value !== $("pw2").value) return fail(T.mismatch);
      submitBtn.disabled = true; errEl.textContent = T.wait;
      A.signUp(cn, sm, pwInput.value).then(function (r) {
        submitBtn.disabled = false;
        if (!r.ok) return fail(r.reason === "name" ? U().nameBad : r.reason === "email" ? L.emailBad : r.reason === "short" ? T.short : r.reason === "captcha" ? S().captcha : r.reason === "rate" ? U().rate : r.reason === "disposable" ? (U().disposable || T.net) : r.reason === "taken" ? (U().taken || T.net) : (r.reason === "server" && r.message) ? r.message : T.net);
        ["pw", "pw2"].forEach(function (id) { $(id).value = ""; });
        cur.notice = U().sent.replace("{e}", sm);
        setMode("in");
      });
      return;
    }
    if (cur.mode === "change") {
      var np = $("newPw").value;
      if (np.length < A.MIN_PW) return fail(T.short);
      if (np !== $("newPw2").value) return fail(T.mismatch);
      submitBtn.disabled = true; errEl.textContent = T.wait;
      if (np === cur.pw) return fail(T.same);
      A.changePw(cur.email, cur.pw, np).then(function (r) { if (r.ok) go(r.section); else fail(r.reason === "same" ? T.same : r.reason === "net" ? T.net : T.wrongCred); });
      return;
    }
    var mail = $("email").value.trim();
    if (!mail) return fail(L.emailEmpty);
    if (mail.indexOf("@") >= 0 ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) : A.toLogin(mail).length < 2) return fail(L.emailBad);
    if (!pwInput.value) return fail(L.empty);
    if (cur.section !== "admin" && A.setCompanyCode) {
      var cc = $("coCode").value.trim();
      if (cc && !A.normCode(cc)) return fail(U().codeBad);
      A.setCompanyCode(cc);
    }
    submitBtn.disabled = true; cur.notice = ""; errEl.textContent = T.wait;
    A.login(cur.section, mail, pwInput.value).then(function (r) {
      submitBtn.disabled = false; errEl.textContent = "";
      if (r.ok) return go(r.section);
      if (r.mustChange) { cur.email = mail; cur.pw = pwInput.value; setMode("change"); setTimeout(function () { $("newPw").focus(); }, 30); return; }
      if (r.reason === "section") return fail(T.other.split("{s}").join(T[r.section]));
      fail(r.reason === "net" ? T.net : r.reason === "captcha" ? S().captcha : T.wrongCred);
    });
  });

  /* ---------- Язык ---------- */
  var DICT = {
    ru: {
      title: "SlabTrail", tag: "Остатки гранита и кварца",
      hint: "Поймай плашку мышкой · тяни, крути, нажми — перевернётся · тяни снизу вверх — вылетит",
      ticker: "SlabTrail · Гранит · Кварц · Остатки · Приход · Журнал",
      demo: "Посмотреть склад без входа", support: "Поддержка"
    },
    fr: {
      title: "SlabTrail", tag: "Stock de granit et de quartz",
      hint: "Attrapez une plaque · glissez, tournez, cliquez — elle se retourne · tirez vers le haut depuis le bas — elle s’envole",
      ticker: "SlabTrail · Granit · Quartz · Stock · Entrées · Journal",
      demo: "Voir l’entrepôt sans se connecter", support: "Assistance"
    },
    en: {
      title: "SlabTrail", tag: "Granite and quartz inventory",
      hint: "Grab a slab · drag, spin, click — it flips · pull it up from the strip — it flies out",
      ticker: "SlabTrail · Granite · Quartz · Stock · Intake · Journal",
      demo: "View the warehouse without signing in", support: "Support"
    }
  };
  var titleEl = document.getElementById("title");
  var tagEl = document.getElementById("tag");
  var hintEl = document.getElementById("hint");
  var buttons = document.querySelectorAll(".lang button");

  function renderTitle(text, el) {
    el = el || titleEl;
    el.setAttribute("aria-label", text);
    el.innerHTML = "";
    var i = 0;
    Array.prototype.forEach.call(text, function (ch) {
      var s = document.createElement("span");
      if (ch === " ") { s.className = "sp"; }
      else { s.textContent = ch; }
      s.style.setProperty("--i", i++);
      el.appendChild(s);
    });
  }

  function renderTicker(text) {
    var group = "";
    for (var k = 0; k < 4; k++) { group += "<span>" + text + "</span>"; }
    track.innerHTML = group + group;
  }

  function setLang(code) {
    if (!DICT[code]) code = "en";
    document.documentElement.lang = code;
    renderTitle(DICT[code].title);
    tagEl.textContent = DICT[code].tag;
    hintEl.textContent = DICT[code].hint;
    renderTicker(DICT[code].ticker);
    applyLogin(code);
    Array.prototype.forEach.call(buttons, function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === code));
    });
    try { localStorage.setItem("granite.lang", code); } catch (e) { /* хранилище недоступно */ }
  }

  Array.prototype.forEach.call(buttons, function (b) {
    b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
  });

  /* ---------- Испанский ---------- */
  LOGIN.es = { enter: "Entrar", title: "Acceso", pw: "Contraseña", show: "Mostrar", hide: "Ocultar", back: "Atrás", submit: "Entrar",
    email: "Usuario", emailAdmin: "E-mail", emailEmpty: "Introduzca su usuario.", emailBad: "Revise el usuario o el e-mail: parece que hay un error.",
    forgot: "¿Olvidó la contraseña?", forgotNote: "Vista previa: el correo para restablecer la contraseña no se envía.",
    empty: "Introduzca la contraseña.", wrong: "La contraseña no coincide. Inténtelo de nuevo.",
    demo: "Vista previa: la comprobación de la contraseña aún no está conectada." };
  DICT.es = { title: "SlabTrail", tag: "Inventario de granito y cuarzo",
    hint: "Atrape una placa · arrastre, gire, pulse: se da la vuelta · tire hacia arriba desde la franja: sale volando",
    ticker: "SlabTrail · Granito · Cuarzo · Existencias · Entradas · Diario",
    demo: "Ver el almacén sin entrar", support: "Soporte" };

  var saved = null;
  try { saved = localStorage.getItem("granite.lang"); } catch (e) { saved = null; }
  setLang(saved || "en");

  /* Название компании, заданное в админке (тот же браузер) */
  function getCompany() {
    var DEFAULT_CO = "";
    try { return localStorage.getItem("granite.company") || DEFAULT_CO; } catch (e) { return DEFAULT_CO; }
  }
  var companyEl = document.getElementById("companyTitle");
  function showCompany(name) {
    companyEl.hidden = !name;
    if (name) renderTitle(name, companyEl);
    applyLogin(currentLang);
  }
  // Название показываем только устройству с кодом компании; посетителю — просто SlabTrail
  showCompany(window.SlabAuth && window.SlabAuth.companyCode && window.SlabAuth.companyCode() ? getCompany() : "");
  // Свежее название с сервера — одинаковое на всех телефонах и компьютерах
  var cloudB = window.SlabCloud && window.SlabCloud.backend();
  // Название показываем только устройствам своей компании (код из QR-кода входа или из входа админа);
  // посторонний посетитель видит просто SlabTrail
  var coArg = window.SlabAuth && window.SlabAuth.companyCode && window.SlabAuth.companyCode();
  if (cloudB && coArg) cloudB.rpc("company_name", { p_code: coArg }).then(function (name) {
    name = name ? String(name).trim() : "";
    try { if (name) Storage.prototype.setItem.call(localStorage, "granite.company", name); else Storage.prototype.removeItem.call(localStorage, "granite.company"); } catch (e) {}
    showCompany(name);
  }, function () {});
  // Возврат по ссылке из письма-подтверждения: сразу открываем вход администратора
  if (urlQ.get("s") === "admin") openLogin("admin", !/error/.test(location.hash));
})();
