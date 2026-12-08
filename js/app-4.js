(function () {
  var DICT = {
    ru: {
      brand: "SlabTrail", role: "Производство", logout: "Выйти",
      tabs: ["Остатки", "Приход", "Журнал", "Заказы", "Сотрудники", "Каталог", "Производство"],
      kpi: ["На складе", "В резерве", "Приход сегодня"],
      search: "Поиск по названию или ячейке", scan: "Сканировать код", add: "+ Добавить",
      st: { ok: "в наличии", low: "мало", hold: "в резерве", cut: "в распиле" },
      kind: { quartz: "кварц", granite: "гранит", dekton: "Dekton", marble: "мрамор", quartzite: "кварцит" },
      cell: "ячейка", move: "Переместить", photo: "Фото", sample: "Пример данных для превью — не настоящий склад.",
      camera: "Камера", gallery: "Галерея", reset: "Сбросить",
      measure: "Сканировать QR-код", mTitle: "Размеры остатка", mNote: "Пока вводите вручную. На втором этапе программа найдёт маркер ArUco на фото и посчитает размеры сама (дюймы).", mW: "Ширина, дюймы", mH: "Высота, дюймы", mOk: "Подтвердить", mCancel: "Отмена", mBad: "Введите размеры больше нуля.", mSaved: "Превью: размеры не сохранены в базу.", foundTitle: "Похожие по цвету и рисунку (грубое сравнение)", photoErr: "Не удалось прочитать фото"
    },
    fr: {
      brand: "SlabTrail", role: "Production", logout: "Quitter",
      tabs: ["Stock", "Entrées", "Journal", "Commandes", "Employés", "Catalogue", "Production"],
      kpi: ["En stock", "Réservées", "Entrées aujourd’hui"],
      search: "Rechercher par nom ou emplacement", scan: "Scanner code", add: "+ Ajouter",
      st: { ok: "en stock", low: "faible", hold: "réservé", cut: "en découpe" },
      kind: { quartz: "quartz", granite: "granit", dekton: "Dekton", marble: "marbre", quartzite: "quartzite" },
      cell: "emplacement", move: "Déplacer", photo: "Photo", sample: "Exemple de données pour l’aperçu — pas un vrai stock.",
      camera: "Appareil photo", gallery: "Galerie", reset: "Réinitialiser",
      measure: "Scanner le QR", mTitle: "Dimensions de la chute", mNote: "Saisie manuelle pour l’instant. À la deuxième étape, le programme trouvera le marqueur ArUco sur la photo et calculera les dimensions (pouces).", mW: "Largeur, pouces", mH: "Hauteur, pouces", mOk: "Confirmer", mCancel: "Annuler", mBad: "Saisissez des dimensions supérieures à zéro.", mSaved: "Aperçu : dimensions non enregistrées dans la base.", foundTitle: "Similaires par couleur et veinage (comparaison approximative)", photoErr: "Impossible de lire la photo"
    },
    en: {
      brand: "SlabTrail", role: "Production", logout: "Sign out",
      tabs: ["Stock", "Intake", "Journal", "Orders", "Staff", "Catalog", "Production"],
      kpi: ["In stock", "Reserved", "Intake today"],
      search: "Search by name or cell", scan: "Scan code", add: "+ Add",
      st: { ok: "in stock", low: "low", hold: "reserved", cut: "cutting" },
      kind: { quartz: "quartz", granite: "granite", dekton: "Dekton", marble: "marble", quartzite: "quartzite" },
      cell: "cell", move: "Move", photo: "Photo", sample: "Sample data for the preview — not a real warehouse.",
      camera: "Camera", gallery: "Gallery", reset: "Reset",
      measure: "Scan QR code", mTitle: "Remnant size", mNote: "Manual entry for now. In the second stage the app will find the ArUco marker in the photo and calculate the size (in).", mW: "Width, in", mH: "Height, in", mOk: "Confirm", mCancel: "Cancel", mBad: "Enter sizes greater than zero.", mSaved: "Preview: sizes are not saved to the database.", foundTitle: "Similar by colour and veining (rough comparison)", photoErr: "Could not read the photo"
    }
  };

  var ITEMS = [];   // тестовые куски убраны: в списке только то, что добавили работники

  // Куски, которые добавили работники, хранятся в браузере и видны в списке
  var ITEM_KEY = "granite.items";
  var MEAS_META = { ru: ["кв. фт", "внутри"], fr: ["pi²", "intérieur"], en: ["ft²", "inside"], es: ["pie²", "dentro"] };
  var ADDED = [];
  try { ADDED = JSON.parse(localStorage.getItem(ITEM_KEY) || "[]"); } catch (e) { ADDED = []; }
  ITEMS = ITEMS.concat(ADDED);

  // Переводы названий позиций. Если перевода нет, показывается исходное название.
  var NAMES = {
    fr: { "Горная волна": "Vague de montagne" },
    en: { "Горная волна": "Mountain Wave" },
    es: { "Горная волна": "Ola de montaña" }
  };
  function displayName(x) {
    var t = NAMES[lang];
    return (t && t[x.name]) || x.name;
  }

  // Размеры хранятся в миллиметрах, на экране показываются в дюймах (1 дюйм = 25,4 мм).
  function mmToIn(mm) { return String(Math.round(mm / 25.4 * 10) / 10); }
  function fmtSize(text) {
    return String(text).replace(/(\d+(?:\.\d+)?)\s*×\s*(\d+(?:\.\d+)?)/, function (m, a, b) {
      return mmToIn(+a) + " × " + mmToIn(+b);
    });
  }

  var lang = "en";
  try { var saved = localStorage.getItem("granite.lang"); if (DICT[saved]) lang = saved; } catch (e) {}
  var grid = document.getElementById("grid");
  var search = document.getElementById("search");
  var query = "";
  var matches = null;
  var currentTab = 0;
  var activeJob = "", activeClient = "";
  var SECTION = document.documentElement.getAttribute("data-section") || "office";
  var admin = SECTION === "admin";
  var scanMode = false;
  var formFilter = "all";
  // Пример: какие позиции в превью — остатки. В приложении признак задаётся при приходе.
  var REST = { "Scandi Black": 1, "Arctic Noir": 1 };
  function formOf(x) { return x.form || (REST[x.name] ? "rest" : "slab"); }
  var found = document.getElementById("found");
  var foundThumb = document.getElementById("foundThumb");
  var foundText = document.getElementById("foundText");
  var photoCam = document.getElementById("photoCam");
  var photoGal = document.getElementById("photoGal");

  var UI = {
    ru: { labels: "Печать QR", search: "Поиск по названию или ячейке", scan: "Сканировать код", cam: "Камера", gal: "Галерея", measure: "Сканировать QR-код", add: "+ Добавить", logout: "Выйти", theme: "Тема", langLbl: "Язык", printLink: "Как распечатать маркер" },
    fr: { labels: "Imprimer les QR", search: "Recherche par nom ou cellule", scan: "Scanner code", cam: "Appareil photo", gal: "Galerie", measure: "Scanner le QR", add: "+ Ajouter", logout: "Quitter", theme: "Thème", langLbl: "Langue", printLink: "Comment imprimer le marqueur" },
    en: { labels: "Print QR", search: "Search by name or cell", scan: "Scan code", cam: "Camera", gal: "Gallery", measure: "Scan QR code", add: "+ Add", logout: "Sign out", theme: "Theme", langLbl: "Language", printLink: "How to print the marker" },
    es: { labels: "Imprimir QR", search: "Buscar por nombre o celda", scan: "Escanear código", cam: "Cámara", gal: "Galería", measure: "Escanear QR", add: "+ Añadir", logout: "Salir", theme: "Tema", langLbl: "Idioma", printLink: "Cómo imprimir el marcador" }
  };

  function renderStatic() {
    var T = DICT[lang];
    var U = UI[lang];
    document.documentElement.lang = lang;
    document.getElementById("brand").textContent = T.brand;
    document.getElementById("role").textContent = ROLES[lang][admin ? "admin" : "staff"];
    document.getElementById("roleHint").textContent = admin ? ADMIN[lang].hintOut : ADMIN[lang].hintIn;
    document.getElementById("search").placeholder = U.search;
    document.getElementById("scan").textContent = U.scan;
    document.getElementById("camBtn").textContent = U.cam;
    document.getElementById("galBtn").textContent = U.gal;
    document.getElementById("measureBtn").textContent = U.measure;
    document.getElementById("labelsTxt").textContent = U.labels;
    document.getElementById("add").textContent = U.add;
    document.getElementById("logoutBtn").textContent = U.logout;
    document.getElementById("themeBtn").title = U.theme;
    document.getElementById("themeBtn").setAttribute("aria-label", U.theme);
    document.querySelector(".lang").setAttribute("aria-label", U.langLbl);
    document.getElementById("printLink").textContent = U.printLink;
    document.getElementById("printBtn").textContent = "🖨️ " + U.printLink;
    renderCompanyBox();
    var SLs = SALE_T[lang] || SALE_T.ru, scount = { all: 0, free: 0, resv: 0, sold: 0 };
    ITEMS.forEach(function (x) {
      if (x.st === "job" || x.st === "brak") return;
      if (x.st === "sold") { scount.sold++; return; }
      scount.all++; if (x.resv) scount.resv++; else scount.free++;
    });
    Array.prototype.forEach.call(document.querySelectorAll("#saleSeg button"), function (b) {
      var k = b.getAttribute("data-sale");
      b.textContent = (k === "free" ? SLs.free : k === "resv" ? SLs.resvF : SLs.soldF) + " · " + scount[k];
      b.setAttribute("aria-pressed", String(saleFilter === k));
    });
    renderHelpBox();
    var segBtns = document.querySelectorAll("#formSeg button");
    var counts = { all: ITEMS.length, slab: 0, rest: 0 };
    ITEMS.forEach(function (x) { counts[formOf(x)]++; });
    Array.prototype.forEach.call(segBtns, function (b) {
      var key = b.getAttribute("data-form");
      var label = key === "all" ? ADMIN[lang].segAll : key === "slab" ? ADMIN[lang].segSlab : ADMIN[lang].segRest;
      b.textContent = label + " · " + counts[key];
      b.setAttribute("aria-pressed", String(formFilter === key));
    });
    document.getElementById("logoutBtn").textContent = T.logout;
    document.getElementById("search").placeholder = T.search;
    document.getElementById("scan").textContent = T.scan;
    document.getElementById("add").textContent = T.add;
    document.getElementById("sample").textContent = "";
    document.getElementById("camBtn").textContent = T.camera;
    document.getElementById("galBtn").textContent = T.gallery;
    document.getElementById("measureBtn").textContent = T.measure;
    document.getElementById("mTitle").textContent = T.mTitle;
    document.getElementById("mNote").textContent = T.mNote;
    document.getElementById("mWl").textContent = T.mW;
    document.getElementById("mHl").textContent = T.mH;
    document.getElementById("mOk").textContent = T.mOk;
    document.getElementById("mCancel").textContent = T.mCancel;
    document.getElementById("foundReset").textContent = T.reset;
    if (matches) foundText.textContent = T.foundTitle;

    var tabs = document.getElementById("tabs");
    tabs.innerHTML = "";
    T.tabs.forEach(function (name, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "tab"; b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(i === currentTab));
      b.textContent = name;
      if (SECTION === "office" && i === 4) b.hidden = true;
      if (SECTION === "shop" && i === 6) b.hidden = true;
      tabs.appendChild(b);
    });
    // «Описание» — подробный рассказ о сайте, только на странице админа
    if (SECTION === "admin" && window.SlabAbout) {
      var ab = document.createElement("button");
      ab.type = "button"; ab.className = "tab"; ab.id = "tabAbout"; ab.setAttribute("role", "tab");
      ab.setAttribute("aria-selected", String(currentTab === T.tabs.length));
      ab.textContent = window.SlabAbout.tab(lang);
      tabs.appendChild(ab);
    }
    sectionLabels();
    officeBarLabels();

    var inStock = ITEMS.filter(function (x) { return x.st !== "job" && x.st !== "brak" && x.st !== "sold"; });
    var low = inStock.filter(function (x) { return x.resv; }).length;
    var todayStr = new Date().toDateString();
    var inToday = ITEMS.filter(function (x) { return x.addedAt && new Date(x.addedAt).toDateString() === todayStr; }).length;
    var kpis = document.getElementById("kpis");
    kpis.innerHTML = "";
    if (shopWorker()) renderWorkerHome();
    else [[inStock.length, T.kpi[0], ""], [low, T.kpi[1], "warn"], [inToday, T.kpi[2], ""]].forEach(function (k) {
      var d = document.createElement("div");
      d.className = "kpi " + k[2];
      d.innerHTML = "<b>" + k[0] + "</b><span></span>";
      d.querySelector("span").textContent = k[1];
      kpis.appendChild(d);
    });

    Array.prototype.forEach.call(document.querySelectorAll(".lang button"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
  }

  // Выбор работы или причины брака
  var pickForm = document.getElementById("pickForm");
  var pkText = document.getElementById("pkText"), pkSelect = document.getElementById("pkSelect");
  var pkTextWrap = document.getElementById("pkTextWrap"), pkSelWrap = document.getElementById("pkSelWrap");
  var pkErr = document.getElementById("pkErr");
  var pickMode = "", pickPiece = null;
  function openPick(mode, x) {
    var L = ITEM_T[lang] || ITEM_T.ru;
    pickMode = mode; pickPiece = x;
    pkErr.textContent = "";
    var SL = SALE_T[lang] || SALE_T.ru;
    document.getElementById("pkClientWrap").hidden = mode !== "resv";
    document.getElementById("pkDateWrap").hidden = mode !== "resv";
    if (mode === "resv") {
      document.getElementById("pkTitle").textContent = SL.resvTitle;
      document.getElementById("pkNote").textContent = SL.resvNote;
      document.getElementById("pkClientL").textContent = SL.client;
      document.getElementById("pkLabel").textContent = L.jobLabel;
      document.getElementById("pkDateL").textContent = SL.until;
      pkTextWrap.hidden = false; pkSelWrap.hidden = true;
      pkText.value = x.jobRef || ""; document.getElementById("pkClient").value = "";
      var dd = new Date(Date.now() + 14 * 86400000);
      document.getElementById("pkDate").value = dd.getFullYear() + "-" + String(dd.getMonth() + 1).padStart(2, "0") + "-" + String(dd.getDate()).padStart(2, "0");
    } else if (mode === "job") {
      document.getElementById("pkTitle").textContent = L.jobTitle;
      document.getElementById("pkNote").textContent = L.jobNote;
      document.getElementById("pkLabel").textContent = L.jobLabel;
      pkTextWrap.hidden = false; pkSelWrap.hidden = true;
      pkText.value = activeJob || (x.resv && x.resv.job) || "";
    } else {
      document.getElementById("pkTitle").textContent = L.brakTitle;
      document.getElementById("pkNote").textContent = L.brakNote;
      document.getElementById("pkSelLabel").textContent = L.brakLabel;
      pkTextWrap.hidden = true; pkSelWrap.hidden = false;
      pkSelect.innerHTML = "";
      [L.r1, L.r2, L.r3].forEach(function (r) { pkSelect.add(new Option(r, r)); });
    }
    document.getElementById("pkCancel").textContent = L.cancel;
    document.getElementById("pkOk").textContent = L.ok;
    pickForm.hidden = false;
    setTimeout(function () { if (mode === "job") pkText.focus(); else if (mode === "resv") document.getElementById("pkClient").focus(); }, 40);
  }
  function attachToJob(x, job) {
    var L = ITEM_T[lang] || ITEM_T.ru;
    var block = resvBlocks(x, job);
    if (block) { foundText.textContent = block; found.hidden = false; return; }
    x.jobClient = (job === activeJob && activeClient) || (x.resv && x.resv.client) || x.jobClient || undefined;
    x.job = job; x.st = "job"; delete x.resv;
    logPiece({ code: x.code || "", name: x.name, action: "job", job: job, client: x.jobClient || "" });
    savePieces();
    foundText.textContent = L.jobAdded + " " + job + ": " + displayName(x);
    found.hidden = false;
    renderGrid();
    if (currentTab === 3) renderView(3);
  }
  /* ---------- Продажа: резерв под клиента или работу, продано, снять ---------- */
  var saleFilter = "all";
  var SALE_T = {
    ru: { all: "Все", free: "Свободные", resvF: "В резерве", soldF: "Проданные", resv: "Резерв", sold: "Продано", unresv: "Снять резерв", unsold: "Отменить продажу",
          resvTitle: "Резерв", resvNote: "Укажите клиента или номер работы (можно оба). Другие продавцы увидят резерв, цех не пустит кусок в другую работу.",
          client: "Клиент", until: "Держать до", needOne: "Укажите клиента или номер работы.", resvBadge: "Резерв", resvOld: "Резерв просрочен", soldBadge: "Продано",
          blockJob: "Кусок в резерве под работу {job}. Для другой работы снимите резерв в офисе.", blockClient: "Кусок в резерве для клиента {client}. Спросите офис.",
          logResv: "Резерв", logUnresv: "Снят резерв", logSold: "Продано", logUnsold: "Отмена продажи", to: "до" },
    fr: { all: "Tout", free: "Libres", resvF: "Réservées", soldF: "Vendues", resv: "Réserver", sold: "Vendu", unresv: "Annuler la réserve", unsold: "Annuler la vente",
          resvTitle: "Réserve", resvNote: "Indiquez le client ou le numéro du travail (ou les deux). Les autres vendeurs verront la réserve, l’atelier ne pourra pas l’utiliser pour un autre travail.",
          client: "Client", until: "Réserver jusqu’au", needOne: "Indiquez le client ou le numéro du travail.", resvBadge: "Réservé", resvOld: "Réserve expirée", soldBadge: "Vendu",
          blockJob: "Pièce réservée pour le travail {job}. Pour un autre travail, annulez la réserve au bureau.", blockClient: "Pièce réservée pour le client {client}. Demandez au bureau.",
          logResv: "Réserve", logUnresv: "Réserve annulée", logSold: "Vendu", logUnsold: "Vente annulée", to: "jusqu’au" },
    en: { all: "All", free: "Free", resvF: "Reserved", soldF: "Sold", resv: "Reserve", sold: "Sold", unresv: "Release", unsold: "Undo sale",
          resvTitle: "Reserve", resvNote: "Enter the client or the job number (or both). Other sellers will see the hold; the shop floor cannot use the piece for another job.",
          client: "Client", until: "Hold until", needOne: "Enter the client or the job number.", resvBadge: "Reserved", resvOld: "Hold expired", soldBadge: "Sold",
          blockJob: "This piece is reserved for job {job}. Release the hold in the office to use it elsewhere.", blockClient: "This piece is reserved for client {client}. Ask the office.",
          logResv: "Reserved", logUnresv: "Released", logSold: "Sold", logUnsold: "Sale undone", to: "until" },
    es: { all: "Todas", free: "Libres", resvF: "Reservadas", soldF: "Vendidas", resv: "Reservar", sold: "Vendido", unresv: "Quitar reserva", unsold: "Anular venta",
          resvTitle: "Reserva", resvNote: "Indique el cliente o el número de trabajo (o ambos). Los demás vendedores verán la reserva; el taller no podrá usar la pieza para otro trabajo.",
          client: "Cliente", until: "Reservar hasta", needOne: "Indique el cliente o el número de trabajo.", resvBadge: "Reservado", resvOld: "Reserva vencida", soldBadge: "Vendido",
          blockJob: "Pieza reservada para el trabajo {job}. Para otro trabajo, quite la reserva en la oficina.", blockClient: "Pieza reservada para el cliente {client}. Pregunte en la oficina.",
          logResv: "Reserva", logUnresv: "Reserva quitada", logSold: "Vendido", logUnsold: "Venta anulada", to: "hasta" }
  };
  function whoAmI() { var s = window.SlabAuth && window.SlabAuth.session(); return s ? (s.name || s.email || "") : ""; }
  function resvExpired(x) {
    if (!x.resv || !x.resv.until) return false;
    var t = new Date(); var today = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0");
    return x.resv.until < today;
  }
  function resvText(x) {
    var r = x.resv || {}, SL = SALE_T[lang] || SALE_T.ru, parts = [];
    if (r.client) parts.push(r.client);
    if (r.job) parts.push("№ " + r.job);
    if (r.until) { var d = r.until.split("-"); parts.push(SL.to + " " + d[2] + "." + d[1]); }
    return parts.length ? " · " + parts.join(" · ") : "";
  }
  // Можно ли отдать кусок в эту работу: резерв под другую работу или клиента без номера — нельзя
  function resvBlocks(x, job) {
    if (!x.resv || resvExpired(x)) return "";
    var SL = SALE_T[lang] || SALE_T.ru;
    if (x.resv.job) return x.resv.job === job ? "" : SL.blockJob.replace("{job}", x.resv.job);
    return SL.blockClient.replace("{client}", x.resv.client || "");
  }
  function afterSale() { savePieces(); renderGrid(); renderStatic(); if (currentTab > 0) renderView(currentTab); }
  function sellPiece(x) {
    var r = x.resv || {};
    x.sold = { client: r.client || "", job: r.job || "", by: whoAmI(), at: new Date().toISOString() };
    x.st = "sold"; delete x.resv;
    logPiece({ code: x.code || "", name: x.name, action: "sold", client: x.sold.client, job: x.sold.job, by: x.sold.by });
    afterSale();
  }
  function unreservePiece(x) {
    delete x.resv;
    logPiece({ code: x.code || "", name: x.name, action: "unresv", by: whoAmI() });
    afterSale();
  }
  function unsellPiece(x) {
    x.st = "ok"; delete x.sold;
    logPiece({ code: x.code || "", name: x.name, action: "unsold", by: whoAmI() });
    afterSale();
  }
  document.getElementById("saleSeg").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var k = b.getAttribute("data-sale");
    saleFilter = saleFilter === k ? "all" : k;
    renderStatic(); renderGrid();
  });

  function logPiece(entry) {
    var list = [];
    try { list = JSON.parse(localStorage.getItem("granite.pieceLog") || "[]"); } catch (e) { list = []; }
    list.unshift(Object.assign({ time: new Date().toISOString() }, entry));
    try { localStorage.setItem("granite.pieceLog", JSON.stringify(list)); } catch (e) {}
  }
  function savePieces() { try { localStorage.setItem(ITEM_KEY, JSON.stringify(ADDED)); } catch (e) {} }
  document.getElementById("pkCancel").addEventListener("click", function () { pickForm.hidden = true; });
  document.getElementById("pkOk").addEventListener("click", function () {
    var L = ITEM_T[lang] || ITEM_T.ru;
    var x = pickPiece;
    if (!x) { pickForm.hidden = true; return; }
    if (pickMode === "resv") {
      var SL = SALE_T[lang] || SALE_T.ru;
      var cl = document.getElementById("pkClient").value.trim(), jb = pkText.value.trim(), un = document.getElementById("pkDate").value;
      if (!cl && !jb) { pkErr.textContent = SL.needOne; return; }
      x.resv = { client: cl, job: jb, until: un, by: whoAmI(), at: new Date().toISOString() };
      logPiece({ code: x.code || "", name: x.name, action: "resv", client: cl, job: jb, until: un, by: whoAmI() });
    } else if (pickMode === "job") {
      var job = pkText.value.trim();
      if (!job) { pkErr.textContent = L.jobErr; return; }
      var block = resvBlocks(x, job);
      if (block) { pkErr.textContent = block; return; }
      x.jobClient = (job === activeJob && activeClient) || (x.resv && x.resv.client) || x.jobClient || undefined;
      x.job = job; x.st = "job"; delete x.resv;
      logPiece({ code: x.code || "", name: x.name, action: "job", job: job, client: x.jobClient || "" });
    } else {
      var reason = pkSelect.value;
      x.st = "brak"; x.reason = reason;
      logPiece({ code: x.code || "", name: x.name, action: "brak", reason: reason });
    }
    savePieces();
    pickForm.hidden = true;
    renderGrid();
    if (currentTab > 0) renderView(currentTab);
  });

  /* ---------- Список открытых работ из файла (выгрузка Moraware в Excel/CSV). Только чтение файла ---------- */
  var JI_T = {
    ru: { btn: "Загрузить работы из Excel / Moraware", hint: "В Moraware (Systemize) откройте список открытых работ и выгрузите в Excel. Загрузите файл сюда — номера и клиенты появятся в «Заказах». Новая загрузка заменяет старый список.",
      job: "Колонка с номером работы", client: "Колонка с клиентом", none: "— нет —", found: "Найдено работ: {n}", ok: "Загрузить список", cancel: "Отмена",
      done: "Список обновлён: {n} работ, {d}", last: "Последняя загрузка: {n} работ, {d}{f}", clear: "Очистить список",
      errOld: "Это старый формат .xls. Сохраните файл как .xlsx или .csv и загрузите снова.", errRead: "Не удалось прочитать файл. Нужен .xlsx или .csv.",
      errEmpty: "В файле нет строк с данными.", errJob: "Выберите колонку с номером работы.", errBig: "Файл больше 5 МБ.", fromFile: "из файла", logImport: "Загружен список работ: {n}", logClear: "Очищен список работ", by: "загрузил(а)" },
    fr: { btn: "Importer les travaux depuis Excel / Moraware", hint: "Dans Moraware (Systemize), ouvrez la liste des travaux ouverts et exportez-la vers Excel. Importez le fichier ici : numéros et clients apparaîtront dans « Commandes ». Un nouvel import remplace l’ancienne liste.",
      job: "Colonne du numéro de travail", client: "Colonne du client", none: "— aucune —", found: "Travaux trouvés : {n}", ok: "Importer la liste", cancel: "Annuler",
      done: "Liste mise à jour : {n} travaux, {d}", last: "Dernier import : {n} travaux, {d}{f}", clear: "Vider la liste",
      errOld: "Ancien format .xls. Enregistrez le fichier en .xlsx ou .csv puis réessayez.", errRead: "Impossible de lire le fichier. Il faut un .xlsx ou un .csv.",
      errEmpty: "Le fichier ne contient aucune ligne de données.", errJob: "Choisissez la colonne du numéro de travail.", errBig: "Le fichier dépasse 5 Mo.", fromFile: "du fichier", logImport: "Liste des travaux importée : {n}", logClear: "Liste des travaux vidée", by: "par" },
    en: { btn: "Import jobs from Excel / Moraware", hint: "In Moraware (Systemize), open the list of open jobs and export it to Excel. Upload the file here: job numbers and clients will appear in Orders. A new upload replaces the old list.",
      job: "Job number column", client: "Client column", none: "— none —", found: "Jobs found: {n}", ok: "Import list", cancel: "Cancel",
      done: "List updated: {n} jobs, {d}", last: "Last import: {n} jobs, {d}{f}", clear: "Clear list",
      errOld: "This is the old .xls format. Save the file as .xlsx or .csv and upload again.", errRead: "Couldn’t read the file. Use .xlsx or .csv.",
      errEmpty: "The file has no data rows.", errJob: "Choose the job number column.", errBig: "The file is over 5 MB.", fromFile: "from file", logImport: "Jobs list imported: {n}", logClear: "Jobs list cleared", by: "by" },
    es: { btn: "Importar trabajos desde Excel / Moraware", hint: "En Moraware (Systemize), abra la lista de trabajos abiertos y expórtela a Excel. Suba el archivo aquí: los números y clientes aparecerán en «Pedidos». Una nueva carga reemplaza la lista anterior.",
      job: "Columna del número de trabajo", client: "Columna del cliente", none: "— ninguna —", found: "Trabajos encontrados: {n}", ok: "Importar lista", cancel: "Cancelar",
      done: "Lista actualizada: {n} trabajos, {d}", last: "Última carga: {n} trabajos, {d}{f}", clear: "Vaciar lista",
      errOld: "Es el formato antiguo .xls. Guarde el archivo como .xlsx o .csv y vuelva a subirlo.", errRead: "No se pudo leer el archivo. Use .xlsx o .csv.",
      errEmpty: "El archivo no tiene filas de datos.", errJob: "Elija la columna del número de trabajo.", errBig: "El archivo supera 5 MB.", fromFile: "del archivo", logImport: "Lista de trabajos importada: {n}", logClear: "Lista de trabajos vaciada", by: "por" }
  };
  var JOBS_KEY = "granite.jobs", jobImport = null; // jobImport: {name, rows, map} — файл ждёт подтверждения
  function importedJobs() {
    var v = null;
    try { v = JSON.parse(localStorage.getItem(JOBS_KEY) || "null"); } catch (e) { v = null; }
    return v && Array.isArray(v.jobs) ? v : { jobs: [] };
  }
  function jobDate(iso) {
    var locale = lang === "ru" ? "ru-RU" : lang === "fr" ? "fr-CA" : lang === "es" ? "es-ES" : "en-CA";
    try { return new Date(iso).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; }
  }
  // Офис: большая кнопка загрузки из Moraware прямо на главной (вкладка «Остатки»)
  function officeBarLabels() {
    var JT = JI_T[lang] || JI_T.ru, b = document.getElementById("officeImport"), n = document.getElementById("officeImportNote");
    if (!b) return;
    b.textContent = "📥 " + JT.btn;
    var cur = importedJobs();
    n.textContent = cur.jobs.length ? JT.last.replace("{n}", cur.jobs.length).replace("{d}", jobDate(cur.at)).replace("{f}", cur.by ? " · " + JT.by + " " + cur.by : "") : "";
  }
  document.getElementById("officeImport").addEventListener("click", function () {
    setTab(3); // «Заказы»: там выбор колонок и подтверждение
    var f = document.getElementById("jobFile");
    if (f) { f.value = ""; f.click(); }
  });
  function jobImportPanel() {
    var JT = JI_T[lang] || JI_T.ru, SJ = window.SlabJobs;
    var wrap = document.createElement("section"); wrap.className = "job-import"; wrap.id = "jobImport";
    var file = document.createElement("input"); file.type = "file"; file.id = "jobFile"; file.hidden = true;
    file.accept = ".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    var open = document.createElement("button"); open.type = "button"; open.className = "btn sm"; open.id = "jobImportBtn"; open.textContent = JT.btn;
    var hint = document.createElement("p"); hint.className = "mnote"; hint.textContent = JT.hint;
    var msg = document.createElement("p"); msg.className = "mnote"; msg.id = "jobImportMsg";
    var err = document.createElement("p"); err.className = "merr"; err.id = "jobImportErr"; err.setAttribute("role", "alert");
    var cur = importedJobs();
    if (cur.jobs.length) msg.textContent = JT.last.replace("{n}", cur.jobs.length).replace("{d}", jobDate(cur.at)).replace("{f}", (cur.file ? " · " + cur.file : "") + (cur.by ? " · " + JT.by + " " + cur.by : ""));
    open.addEventListener("click", function () { file.value = ""; file.click(); });
    file.addEventListener("change", function () {
      var f = file.files && file.files[0];
      if (!f || !SJ) return;
      err.textContent = "";
      if (f.size > 5 * 1024 * 1024) { err.textContent = JT.errBig; return; }
      f.arrayBuffer().then(SJ.readFile).then(function (rows) {
        if (!rows.length || rows.length < 2) { err.textContent = JT.errEmpty; return; }
        jobImport = { name: String(f.name || "").slice(0, 80), rows: rows, map: SJ.guessColumns(rows[0]) };
        renderView(3);
      }, function (e) { err.textContent = e && e.code === "old-xls" ? JT.errOld : JT.errRead; });
    });
    wrap.appendChild(open); wrap.appendChild(file);
    if (cur.jobs.length) {
      var clr = document.createElement("button"); clr.type = "button"; clr.className = "btn sm"; clr.id = "jobImportClear"; clr.textContent = JT.clear;
      clr.addEventListener("click", function () {
        var n = importedJobs().jobs.length;
        try { localStorage.removeItem(JOBS_KEY); } catch (e) {}
        logPiece({ action: "jobsClear", n: n, by: whoAmI() });
        renderView(3);
      });
      wrap.appendChild(clr);
    }
    wrap.appendChild(hint); wrap.appendChild(msg);
    if (jobImport) {
      var head = jobImport.rows[0];
      var form = document.createElement("div"); form.className = "job-map";
      function sel(id, label, val, allowNone) {
        var l = document.createElement("label"); var s = document.createElement("span"); s.textContent = label; l.appendChild(s);
        var c = document.createElement("select"); c.id = id;
        if (allowNone) { var o0 = document.createElement("option"); o0.value = "-1"; o0.textContent = JT.none; c.appendChild(o0); }
        head.forEach(function (h, k) { var o = document.createElement("option"); o.value = String(k); o.textContent = String(h || "").slice(0, 40) || "#" + (k + 1); c.appendChild(o); });
        c.value = String(val >= 0 ? val : allowNone ? -1 : 0);
        l.appendChild(c); form.appendChild(l); return c;
      }
      var sj = sel("jobColJob", JT.job, jobImport.map.job, false);
      var sc = sel("jobColClient", JT.client, jobImport.map.client, true);
      var count = document.createElement("p"); count.className = "mnote"; count.id = "jobImportCount";
      function recount() {
        jobImport.map = { job: parseInt(sj.value, 10), client: parseInt(sc.value, 10) };
        count.textContent = JT.found.replace("{n}", SJ.toJobs(jobImport.rows, jobImport.map).length);
      }
      sj.addEventListener("change", recount); sc.addEventListener("change", recount); recount();
      var okb = document.createElement("button"); okb.type = "button"; okb.className = "btn sm gold"; okb.id = "jobImportOk"; okb.textContent = JT.ok;
      var nob = document.createElement("button"); nob.type = "button"; nob.className = "btn sm"; nob.id = "jobImportCancel"; nob.textContent = JT.cancel;
      okb.addEventListener("click", function () {
        var jobs = SJ.toJobs(jobImport.rows, jobImport.map);
        if (jobImport.map.job < 0 || !jobs.length) { err.textContent = jobImport.map.job < 0 ? JT.errJob : JT.errEmpty; return; }
        var at = new Date().toISOString(), name = jobImport.name, by = whoAmI();
        try { localStorage.setItem(JOBS_KEY, JSON.stringify({ jobs: jobs, at: at, file: name, by: by })); } catch (e) { err.textContent = JT.errBig; return; }
        logPiece({ action: "jobsImport", name: name, n: jobs.length, by: by });
        jobImport = null;
        renderView(3);
        var m = document.getElementById("jobImportMsg");
        if (m) m.textContent = JT.done.replace("{n}", jobs.length).replace("{d}", jobDate(at)) + (by ? " · " + JT.by + " " + by : "");
      });
      nob.addEventListener("click", function () { jobImport = null; renderView(3); });
      form.appendChild(count); form.appendChild(okb); form.appendChild(nob);
      wrap.appendChild(form);
    }
    wrap.appendChild(err);
    return wrap;
  }

  // Строки «Заказов»: кусок в работе
  function readJobRows() {
    var L = ITEM_T[lang] || ITEM_T.ru;
    var rows = ITEMS.filter(function (x) { return x.st === "job"; }).map(function (x) {
      return { cells: [x.job || "—", x.jobClient || "—", displayName(x), "1 шт.", L.jobStatus], src: "l", k: 0 };
    });
    if (activeJob && !ITEMS.some(function (x) { return x.st === "job" && x.job === activeJob; }))
      rows.unshift({ cells: [activeJob, activeClient || "—", "—", "0 шт.", L.jobOpenRow || "открыта"], src: "l", k: 0 });
    // Открытые работы из файла (Moraware), к которым ещё не привязан ни один кусок
    var JT = JI_T[lang] || JI_T.ru, used = {};
    ITEMS.forEach(function (x) { if (x.st === "job" && x.job) used[String(x.job).toLowerCase()] = 1; });
    if (activeJob) used[activeJob.toLowerCase()] = 1;
    importedJobs().jobs.forEach(function (j) {
      if (!used[j.job.toLowerCase()]) rows.push({ cells: [j.job, j.client || "—", "—", "0 шт.", JT.fromFile], src: "l", k: 0 });
    });
    return rows;
  }
  // Записи о распиле, работе, браке и мусоре — в журнал
  function readPieceLog() {
    var L = ITEM_T[lang] || ITEM_T.ru;
    var list = [];
    try { list = JSON.parse(localStorage.getItem("granite.pieceLog") || "[]"); } catch (e) { list = []; }
    return list.map(function (e) {
      var d = new Date(e.time);
      var SL = SALE_T[lang] || SALE_T.ru;
      var who = [e.client, e.job ? "№ " + e.job : ""].filter(Boolean).join(" · ");
      var JT = JI_T[lang] || JI_T.ru;
      if (e.action === "jobsImport" || e.action === "jobsClear")
        return { cells: [d.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
                         e.action === "jobsImport" ? JT.logImport.replace("{n}", e.n || 0) : JT.logClear, e.name || "", "—", e.by || "—"], src: "l", k: 0 };
      var act = e.action === "cut" ? L.logCut : e.action === "job" ? L.logJob + " " + (e.job || "")
              : e.action === "brak" ? L.logBrak + ": " + (e.reason || "")
              : e.action === "resv" ? SL.logResv + (who ? ": " + who : "") : e.action === "unresv" ? SL.logUnresv
              : e.action === "sold" ? SL.logSold + (who ? ": " + who : "") : e.action === "unsold" ? SL.logUnsold : L.logTrash;
      return { cells: [d.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
                       act, e.name || "", e.code || "—", e.by || "—"], src: "l", k: 0 };
    });
  }

  // Кусок выброшен: убираем из базы и пишем в журнал
  function trashPiece(x) {
    var L = ITEM_T[lang] || ITEM_T.ru;
    if (!confirm(L.confirmTrash.replace("{name}", displayName(x)))) return;
    ITEMS = ITEMS.filter(function (y) { return y !== x; });
    ADDED = ADDED.filter(function (y) { return y !== x; });
    if (matches) matches = matches.filter(function (y) { return y !== x; });
    try { localStorage.setItem(ITEM_KEY, JSON.stringify(ADDED)); } catch (e) {}
    var list = [];
    try { list = JSON.parse(localStorage.getItem("granite.pieceLog") || "[]"); } catch (e) { list = []; }
    list.unshift({ time: new Date().toISOString(), code: x.code || "", name: x.name, action: "trash" });
    try { localStorage.setItem("granite.pieceLog", JSON.stringify(list)); } catch (e) {}
    renderGrid();
  }

  // Фото куска: только наши картинки (снимок, локальный файл, подписанная ссылка хранилища); всё прочее не выводим
  // QR-код в контейнер: одна библиотека на весь сайт (vendor/qrcode.min.js, как на странице наклеек)
  function qrInto(box, text, size) {
    if (!window.QRCode || !window.QRCode.toCanvas) return;
    var cv = document.createElement("canvas");
    box.appendChild(cv);
    try { window.QRCode.toCanvas(cv, String(text), { width: size, margin: 1, errorCorrectionLevel: "M" }, function () {}); } catch (e) {}
  }
  function safeImg(u) {
    u = String(u || "");
    if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(u)) return u;
    if (/^blob:/.test(u)) return u;
    if (/^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/sign\/photos\/[^"'()\s<>]+$/.test(u)) return u;
    if (/^(img|vendor)\/[A-Za-z0-9._\/-]+$/.test(u)) return u;
    return "";
  }
  function renderGrid() {
    var T = DICT[lang];
    grid.innerHTML = "";
    var pool = (matches || ITEMS).filter(function (x) {
      if (!(formFilter === "all" || formOf(x) === formFilter) || x.st === "job" || x.st === "brak") return false;
      if (saleFilter === "sold") return x.st === "sold";
      if (x.st === "sold") return false;
      if (saleFilter === "free") return !x.resv;
      if (saleFilter === "resv") return !!x.resv;
      return true;
    });
    var shown = pool.filter(function (x) {
      var q = query.toLowerCase();
      return !q || x.name.toLowerCase().indexOf(q) !== -1 || x.cell.toLowerCase().indexOf(q) !== -1 || String(x.code || "").toLowerCase().indexOf(q) !== -1 || String(x.jobRef || "").toLowerCase().indexOf(q) !== -1 || String(x.maker || "").toLowerCase().indexOf(q) !== -1;
    });
    shown.forEach(function (x, i) {
      var c = document.createElement("article");
      c.className = "card";
      c.style.setProperty("--d", (i * 90) + "ms");
      c.innerHTML =
        '<div class="ph"></div>' +
        '<div class="body">' +
          '<h3></h3>' +
          '<p class="meta"></p>' +
          '<div class="row"><span class="badge"></span><span class="meta"></span></div>' +
          '<div class="actions"><button type="button" class="sm mv"></button><button type="button" class="sm ph2"></button><button type="button" class="sm trash"></button></div>' +
        '</div>';
      c.querySelector("h3").textContent = displayName(x);
      var safe = safeImg(x.img);
      if (safe) c.querySelector(".ph").style.backgroundImage = 'url("' + safe.replace(/["\\\n\r]/g, "") + '")';
      var tb = c.querySelector(".trash");
      tb.textContent = (ITEM_T[lang] || ITEM_T.ru).trash;
      tb.addEventListener("click", function () { trashPiece(x); });
      var LB = ITEM_T[lang] || ITEM_T.ru;
      var mvb = c.querySelector(".mv");
      mvb.textContent = LB.jobBtn;
      mvb.addEventListener("click", function () { openPick("job", x); });
      var phb = c.querySelector(".ph2");
      phb.textContent = LB.brakBtn;
      phb.addEventListener("click", function () { openPick("brak", x); });
      if (x.code && window.QRCode) {
        var qbox = document.createElement("div");
        qbox.className = "qr";
        var acts = c.querySelector(".actions");
        acts.parentNode.insertBefore(qbox, acts);
        qrInto(qbox, x.code, 76);
        var qcap = document.createElement("p");
        qcap.className = "meta";
        qcap.textContent = x.code;
        acts.parentNode.insertBefore(qcap, acts);
      }
      var mm = x.meas && x.meas.areaFt2 > 0 ? " · " + x.meas.areaFt2 + " " + (MEAS_META[lang] || MEAS_META.ru)[0] + " · " + (MEAS_META[lang] || MEAS_META.ru)[1] + " " + x.meas.innerWIn + "×" + x.meas.innerHIn + "″" : "";
      var jr = x.jobRef ? " · " + ((ITEM_T[lang] || ITEM_T.ru).jobLabel || "№") + " " + x.jobRef : "";
      c.querySelector(".meta").textContent = (x.maker ? x.maker + " · " : "") + (T.kind[x.kind] || x.kind) + " · " + fmtSize(x.size) + " · " + T.cell + " " + x.cell + jr + mm;
      var badge = c.querySelector(".badge");
      badge.textContent = T.st[x.st];
      badge.className = "badge st-" + x.st;
      var SL = SALE_T[lang] || SALE_T.ru;
      if (x.st === "sold") { badge.textContent = SL.soldBadge + (x.sold && x.sold.client ? " · " + x.sold.client : ""); badge.className = "badge st-sold"; }
      else if (x.resv) {
        var old = resvExpired(x);
        badge.textContent = (old ? SL.resvOld : SL.resvBadge) + resvText(x);
        badge.className = "badge " + (old ? "st-resvOld" : "st-resv");
      }
      var acts2 = c.querySelector(".actions");
      function saleBtn(cls, label, fn) {
        var b = document.createElement("button"); b.type = "button"; b.className = "sm sale " + cls; b.textContent = label;
        b.addEventListener("click", function () { fn(x); }); acts2.appendChild(b);
      }
      if (x.st === "sold") saleBtn("unsold", SL.unsold, unsellPiece);
      else if (x.resv) { saleBtn("sold", SL.sold, sellPiece); saleBtn("unresv", SL.unresv, unreservePiece); }
      else saleBtn("resv", SL.resv, function (p) { openPick("resv", p); });
      c.querySelectorAll(".row .meta")[0].textContent = x.when;
      c.querySelector(".mv").textContent = T.move;
      c.querySelector(".ph2").textContent = T.photo;
      grid.appendChild(c);
    });
  }

  // Наклон карточки за курсором
  grid.addEventListener("pointermove", function (e) {
    var card = e.target.closest(".card");
    if (!card) return;
    var r = card.getBoundingClientRect();
    var px = (e.clientX - r.left) / r.width - 0.5;
    var py = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty("--ry", (px * 14).toFixed(1) + "deg");
    card.style.setProperty("--rx", (-py * 12).toFixed(1) + "deg");
  });
  grid.addEventListener("pointerleave", function () {
    Array.prototype.forEach.call(grid.children, function (c) {
      c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg");
    });
  }, true);

  search.addEventListener("input", function () { query = search.value.trim(); renderGrid(); });

  document.getElementById("lang") ; // placeholder for clarity
  Array.prototype.forEach.call(document.querySelectorAll(".lang button"), function (b) {
    b.addEventListener("click", function () {
      lang = b.getAttribute("data-lang");
      try { localStorage.setItem("granite.lang", lang); } catch (e) {}
      renderStatic(); renderGrid(); if (currentTab) renderView(currentTab);
      var f = document.getElementById("itemForm");
      if (f && !f.hidden && typeof window.__itemFormLabels === "function") window.__itemFormLabels();
    });
  });

  /* ---------- Поиск по фото: сравнение цвета и рисунка в браузере ---------- */
  var sigCache = {};
  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = reject;
      im.src = src;
    });
  }
  function grid4(img) {
    var c = document.createElement("canvas");
    c.width = 32; c.height = 32;
    var g = c.getContext("2d");
    g.drawImage(img, 0, 0, 32, 32);
    var d = g.getImageData(0, 0, 32, 32).data;
    var out = [];
    for (var gy = 0; gy < 4; gy++) {
      for (var gx = 0; gx < 4; gx++) {
        var r = 0, gg = 0, b = 0, n = 0;
        for (var y = gy * 8; y < gy * 8 + 8; y++) {
          for (var x = gx * 8; x < gx * 8 + 8; x++) {
            var k = (y * 32 + x) * 4;
            r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++;
          }
        }
        out.push(r / n, gg / n, b / n);
      }
    }
    return out;
  }
  function signature(src) {
    if (sigCache[src]) return Promise.resolve(sigCache[src]);
    return loadImg(src).then(function (img) {
      var v = grid4(img);
      sigCache[src] = v;
      return v;
    });
  }
  function dist(a, b) {
    var s = 0;
    for (var i = 0; i < a.length; i++) { var d = a[i] - b[i]; s += d * d; }
    return Math.sqrt(s);
  }
  function clearFound() {
    matches = null;
    found.hidden = true;
    renderGrid();
  }
  document.getElementById("camBtn").addEventListener("click", function () { photoCam.click(); });
  document.getElementById("galBtn").addEventListener("click", function () { photoGal.click(); });
  document.getElementById("foundReset").addEventListener("click", clearFound);
  function onPhotoPick(input) {
    var f = input.files && input.files[0];
    input.value = "";
    if (!f) return;
    var url = URL.createObjectURL(f);
    if (scanMode) {
      scanMode = false;
      takeByQr(url);
      return;
    }
    loadImg(url).then(function (img) {
      var q = grid4(img);
      return Promise.all(ITEMS.map(function (x) {
        return signature(x.img).then(function (s) { return { item: x, d: dist(q, s) }; });
      })).then(function (res) {
        res.sort(function (a, b) { return a.d - b.d; });
        matches = res.slice(0, 4).map(function (r) { return r.item; });
        foundThumb.src = url;
        foundText.textContent = DICT[lang].foundTitle;
        found.hidden = false;
        renderGrid();
      });
    }).catch(function () {
      matches = null;
      foundText.textContent = DICT[lang].photoErr;
      foundThumb.removeAttribute("src");
      found.hidden = false;
    });
  }
  /* ---------- Код с этикетки: сканер вводит код, или фото с телефона ---------- */
  function findCode(code) {
    var hit = null;
    ITEMS.forEach(function (x) { if (x.code === code) hit = x; });
    return hit;
  }
  // Код есть в базе: кусок уходит в распил. Кода нет: открываем форму, чтобы завести кусок
  function handleCode(code) {
    var L = ITEM_T[lang] || ITEM_T.ru;
    var hit = findCode(code);
    if (!hit) {
      openItemForm();
      iCode.value = code;
      iErr.textContent = L.newCode;
      return;
    }
    cutPiece(hit);
  }
  function cutPiece(hit) {
    var L = ITEM_T[lang] || ITEM_T.ru;
    hit.st = "cut";
    hit.when = String(new Date().getHours()).padStart(2, "0") + ":" + String(new Date().getMinutes()).padStart(2, "0");
    try { localStorage.setItem(ITEM_KEY, JSON.stringify(ADDED)); } catch (e) {}
    var list = [];
    try { list = JSON.parse(localStorage.getItem("granite.pieceLog") || "[]"); } catch (e) { list = []; }
    list.unshift({ time: new Date().toISOString(), code: hit.code, name: hit.name, action: "cut" });
    try { localStorage.setItem("granite.pieceLog", JSON.stringify(list)); } catch (e) {}
    foundThumb.src = safeImg(hit.img);
    foundText.textContent = L.took.replace("{name}", hit.name).replace("{code}", hit.code);
    found.hidden = false;
    renderGrid();
  }
  // Кнопка «Сканировать код» с телефона: фото этикетки. Штрих-код и QR читаем, если браузер умеет
  function readCodeFromImage(img) {
    function viaDetector() {
      try {
        if (!("BarcodeDetector" in window)) return Promise.resolve("");
        var det = new BarcodeDetector({ formats: ["qr_code", "code_128", "ean_13", "ean_8", "code_39", "upc_a"] });
        return det.detect(img).then(function (rs) { return rs[0] ? String(rs[0].rawValue).trim() : ""; }).catch(function () { return ""; });
      } catch (e) { return Promise.resolve(""); }
    }
    function viaZxing() {
      if (!(window.ZXing && ZXing.BrowserMultiFormatReader)) return Promise.resolve("");
      return new ZXing.BrowserMultiFormatReader().decodeFromImageElement(img)
        .then(function (r) { return String(r.getText()).trim(); }).catch(function () { return ""; });
    }
    function viaJsQr() {
      var k = Math.min(1, 1200 / Math.max(img.width, img.height));
      var c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      var g = c.getContext("2d");
      g.drawImage(img, 0, 0, c.width, c.height);
      var px = g.getImageData(0, 0, c.width, c.height);
      var r = (typeof jsQR === "function") ? jsQR(px.data, c.width, c.height) : null;
      return Promise.resolve(r && r.data ? String(r.data).trim() : "");
    }
    return viaDetector().then(function (c1) { return c1 || viaZxing(); }).then(function (c2) { return c2 || viaJsQr(); });
  }
  // QR с наклейки: "номер|название|размер|ячейка|работа|производитель" (размер "126x36"). Если разделителей нет — null
  function parsePayload(text) {
    var parts = String(text).split("|");
    if (parts.length < 2) return null;
    var size = parseLabel(parts[2] || "");
    return { code: parts[0].trim(), name: (parts[1] || "").trim(), w: size.w, h: size.h, cell: (parts[3] || "").trim(), job: (parts[4] || "").trim(), maker: (parts[5] || "").trim() };
  }
  // Текст со штрих-кода: название и размеры "W x H" (дюймы; если больше 200 — считаем миллиметрами)
  function parseLabel(v) {
    var m = v.match(/(\d+(?:[.,]\d+)?)\s*[x×*Xх]\s*(\d+(?:[.,]\d+)?)/);
    var out = { name: v, w: "", h: "" };
    if (!m) return out;
    var w = parseFloat(m[1].replace(",", ".")), h = parseFloat(m[2].replace(",", "."));
    if (w > 200 || h > 200) { w = w / 25.4; h = h / 25.4; }
    out.w = String(Math.round(w * 10) / 10);
    out.h = String(Math.round(h * 10) / 10);
    out.name = v.replace(m[0], " ").replace(/[|;,]+/g, " ").replace(/\s+/g, " ").trim() || v;
    return out;
  }
  function takeByQr(url) {
    var L = ITEM_T[lang] || ITEM_T.ru;
    foundThumb.src = url;
    found.hidden = false;
    loadImg(url).then(readCodeFromImage).then(handleScannedText).catch(function () { foundText.textContent = L.noQr; });
  }
  // Общая обработка прочитанного кода: фото или живой сканер
  window.__slabScan = function (t) { handleScannedText(t); }; // для тестов: тот же путь, что у сканера
  function handleScannedText(raw) {
    var L = ITEM_T[lang] || ITEM_T.ru;
    if (!raw) { found.hidden = false; foundText.textContent = L.noQr; return; }
    (function () {
      var pl = parsePayload(raw);
      var code = pl ? pl.code : raw;
      var hit = code ? findCode(code) : null;
      if (code && !hit) {
        found.hidden = true;
        openItemForm();
        var pr = pl ? { name: pl.name, w: pl.w, h: pl.h } : parseLabel(raw);
        iCode.value = code;
        iName.value = pr.name;
        if (pr.w && pr.h) { iW.value = pr.w; iH.value = pr.h; }
        iCell.value = pl ? pl.cell : "";
        iJob.value = pl ? pl.job : "";
        iMaker.value = pl ? pl.maker : "";
        autoMode = true;
        iErr.textContent = L.auto;
        return;
      }
      if (!hit) { found.hidden = false; foundText.textContent = L.noQr; return; }
      found.hidden = true;
      if (activeJob) { attachToJob(hit, activeJob); return; }
      openPick("job", hit);
    })();
  }

  /* ---------- Измерение: заглушка первого этапа, размеры вводятся вручную ---------- */
  var measureSec = document.getElementById("measure");
  var mW = document.getElementById("mW");
  var mH = document.getElementById("mH");
  var mErr = document.getElementById("mErr");
  document.getElementById("measureBtn").addEventListener("click", function () { startLiveScan(); });
  document.getElementById("mCancel").addEventListener("click", function () { measureSec.hidden = true; });
  document.getElementById("mOk").addEventListener("click", function () {
    var w = parseFloat(mW.value), h = parseFloat(mH.value);
    if (!(w > 0) || !(h > 0)) { mErr.textContent = DICT[lang].mBad; return; }
    mErr.textContent = DICT[lang].mSaved;
  });

  /* ---------- Живой сканер QR-кода с камеры ---------- */
  var LIVE = {
    ru: { aim: "Наведите камеру на QR-код на наклейке", nocam: "Камера недоступна. Разрешите камеру в настройках браузера или загрузите фото.", close: "Закрыть" },
    fr: { aim: "Pointez la caméra sur le QR de l’étiquette", nocam: "Caméra indisponible. Autorisez la caméra dans le navigateur ou chargez une photo.", close: "Fermer" },
    en: { aim: "Point the camera at the QR code on the label", nocam: "Camera unavailable. Allow camera access in the browser or upload a photo.", close: "Close" },
    es: { aim: "Apunte la cámara al QR de la etiqueta", nocam: "Cámara no disponible. Permita la cámara en el navegador o suba una foto.", close: "Cerrar" }
  };
  var liveStream = null, liveTimer = 0;
  function stopLive() {
    clearTimeout(liveTimer);
    if (liveStream) liveStream.getTracks().forEach(function (t) { t.stop(); });
    liveStream = null;
    var vid = document.getElementById("liveVid");
    vid.srcObject = null;
    document.getElementById("liveScan").hidden = true;
  }
  function startLiveScan() {
    var T = LIVE[lang] || LIVE.ru;
    var box = document.getElementById("liveScan"), vid = document.getElementById("liveVid"), msg = document.getElementById("liveMsg");
    box.hidden = false;
    msg.textContent = T.aim;
    document.getElementById("liveClose").textContent = T.close;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = T.nocam; return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then(function (st) {
        liveStream = st;
        vid.setAttribute("playsinline", "");
        vid.srcObject = st;
        return vid.play();
      })
      .then(function () { tickLive(); })
      .catch(function () { msg.textContent = T.nocam; });
  }
  function tickLive() {
    if (!liveStream) return;
    var vid = document.getElementById("liveVid"), cv = document.getElementById("liveCv");
    if (vid.readyState >= 2 && vid.videoWidth) {
      // 960 px is plenty for a 17 mm label at arm's length and keeps phones responsive
      var k = Math.min(1, 960 / Math.max(vid.videoWidth, vid.videoHeight));
      cv.width = Math.round(vid.videoWidth * k);
      cv.height = Math.round(vid.videoHeight * k);
      var g = cv.getContext("2d", { willReadFrequently: true });
      g.drawImage(vid, 0, 0, cv.width, cv.height);
      var px = g.getImageData(0, 0, cv.width, cv.height);
      var r = (typeof jsQR === "function") ? jsQR(px.data, cv.width, cv.height, { inversionAttempts: "attemptBoth" }) : null;
      if (r && r.data) {
        var text = String(r.data).trim();
        stopLive();
        handleScannedText(text);
        return;
      }
    }
    liveTimer = setTimeout(tickLive, 120);
  }
  document.getElementById("liveClose").addEventListener("click", stopLive);
  window.addEventListener("pagehide", stopLive);

  document.getElementById("scan").addEventListener("click", function () {
    scanMode = true;
    photoCam.click();
  });
  photoCam.addEventListener("change", function () { onPhotoPick(photoCam); });
  photoGal.addEventListener("change", function () { onPhotoPick(photoGal); });

  /* ---------- Испанский ---------- */
  DICT.es = {
    brand: "SlabTrail", role: "Producción", logout: "Salir",
    tabs: ["Existencias", "Entradas", "Diario", "Pedidos", "Empleados", "Catálogo", "Producción"],
    kpi: ["En almacén", "Reservadas", "Entradas hoy"],
    search: "Buscar por nombre o celda", scan: "Escanear código", add: "+ Añadir",
    st: { ok: "en stock", low: "bajo", hold: "reservado", cut: "en corte" },
    kind: { quartz: "cuarzo", granite: "granito", dekton: "Dekton", marble: "mármol", quartzite: "cuarcita" },
    cell: "celda", move: "Mover", photo: "Foto",
    sample: "Datos de ejemplo para la vista previa, no es un almacén real.",
    camera: "Cámara", gallery: "Galería", reset: "Restablecer",
    foundTitle: "Similares por color y veta (comparación aproximada)", photoErr: "No se pudo leer la foto",
    measure: "Escanear QR", mTitle: "Medidas de la pieza",
    mNote: "Por ahora se introduce a mano. En la segunda etapa la app encontrará el marcador ArUco en la foto y calculará las medidas (pulg.).",
    mW: "Ancho, pulg.", mH: "Alto, pulg.", mOk: "Confirmar", mCancel: "Cancelar",
    mBad: "Introduzca medidas mayores que cero.", mSaved: "Vista previa: las medidas no se guardan en la base."
  };
  var ES_ROLES = { admin: "Administrador", staff: "Producción" };
  var ES_ADMIN = { insecure: "La contraseña solo se puede guardar en una página segura. Abra https://slabtrail.com",
    note: "Modo administrador: aquí puede añadir y eliminar empleados y posiciones.", add: "Añadir", del: "Eliminar",
    fill: "Rellene todos los campos.",
    setTitle: "Contraseña de administrador",
    setNote: "Primera vez: elija su contraseña. En este navegador solo se guarda un hash. Mínimo 8 caracteres.",
    inTitle: "Acceso de administrador",
    inNote: "Introduzca la contraseña de administrador para añadir y eliminar empleados y posiciones.",
    pw: "Contraseña", pw2: "Repita la contraseña", ok: "Entrar", okSet: "Guardar", cancel: "Cancelar",
    short: "Mínimo 8 caracteres.", mismatch: "Las contraseñas no coinciden.", wrong: "Contraseña incorrecta.",
    hintIn: "Pulse «Producción» para entrar como administrador", hintOut: "Pulse para salir del modo administrador",
    coLbl: "Nombre de la empresa (se ve en la entrada y en la portada)", coSave: "Guardar",
    coSaved: "Guardado. Actualice la página de entrada para ver el nombre.",
    coFail: "Este navegador no guarda los datos de la vista previa: el nombre no se guardó.",
    scanned: "Foto hecha. Por ahora las medidas se introducen a mano: la lectura del QR y el autoajuste llegarán en la segunda etapa.",
    segAll: "Todas", segSlab: "Placas enteras", segRest: "Restos"
  };
  var ES_VIEWS = [null,
    { title: "Entradas", cols: ["Fecha", "Fabricante", "Placa", "Medidas", "Recibió"], rows: [
      ["24.11 · 09:40", "Proveedor 1", "Calacatta Borghini Gold", "6 uds.", "Empleado 2"],
      ["24.11 · 08:15", "Proveedor 2", "Nero Marquina", "4 uds.", "Empleado 3"],
      ["23.11 · 16:02", "Proveedor 1", "Arctic Noir", "8 uds.", "Empleado 2"] ] },
    { title: "Diario", cols: ["Hora", "Acción", "Placa", "Celda", "Quién"], rows: [
      ["24.11 · 10:14", "Entrada", "Onda de montaña", "A-01", "Empleado 2"],
      ["24.11 · 11:20", "Traslado", "Nero Marquina", "C-02", "Empleado 3"],
      ["24.11 · 12:05", "Salida", "Arctic Noir", "D-01", "Empleado 1"] ] },
    { title: "Pedidos", cols: ["Número", "Cliente", "Placa", "Cant.", "Estado"], rows: [
      ["P-1042", "Cliente 1", "Nero Marquina", "2 uds.", "reservado"],
      ["P-1043", "Cliente 2", "Paragon", "3 uds.", "listo para recoger"],
      ["P-1044", "Cliente 3", "Madawaska", "1 ud.", "espera material"] ] },
    { title: "Personal", cols: ["Nombre", "Cargo", "E-mail", "Turno"], rows: [
      ["Empleado 1", "Oficina", "—", "día"],
      ["Empleado 2", "Pulidor", "—", "día"],
      ["Empleado 3", "Aserrador", "—", "noche"] ] },
    { title: "Catálogo", cols: ["Nombre", "Tipo", "Tamaño, pulg.", "Celda"], rows: [
      ["Onda de montaña", "cuarzo", "2400 × 1200", "A-01"],
      ["Calacatta Borghini Gold", "cuarzo", "2400 × 1100", "A-02"],
      ["Scandi Black", "cuarzo", "1800 × 600", "B-04"],
      ["Madawaska", "cuarzo", "2400 × 1200", "B-07"],
      ["Nero Marquina", "granito", "2100 × 900", "C-02"],
      ["Paragon", "cuarzo", "2400 × 1200", "C-05"],
      ["Arctic Noir", "cuarzo", "1500 × 900", "D-01"],
      ["White Panda", "cuarzo", "2400 × 1200", "D-03"] ] }
  ];

  /* ---------- Тема: светлая или тёмная, запоминается на устройстве ---------- */
  var themeBtn = document.getElementById("themeBtn");
  function applyTheme(t) {
    if (t === "dark") document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    themeBtn.textContent = t === "dark" ? "☀" : "☾";
    try { localStorage.setItem("granite.theme", t); } catch (e) {}
  }
  themeBtn.addEventListener("click", function () {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });
  var savedTheme = "light";
  try { savedTheme = localStorage.getItem("granite.theme") || "light"; } catch (e) {}
  applyTheme(savedTheme);

  /* ---------- Название компании: пишется здесь, показывается на входе и в заставке ---------- */
  var CO_KEY = "granite.company";
  function getCompany() {
    try { return localStorage.getItem(CO_KEY) || ""; } catch (e) { return ""; }
  }
  function renderCompanyBox() {
    var box = document.getElementById("companyBox");
    box.innerHTML = "";
    box.hidden = !admin;
    if (!admin) return;
    var A = ADMIN[lang];
    var lbl = document.createElement("p");
    lbl.className = "mnote";
    lbl.textContent = A.coLbl;
    var row = document.createElement("div");
    row.className = "addform";
    var inp = document.createElement("input");
    inp.value = getCompany();
    inp.maxLength = 60;
    inp.setAttribute("aria-label", A.coLbl);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn gold";
    btn.textContent = A.coSave;
    var msg = document.createElement("p");
    msg.className = "mnote";
    btn.addEventListener("click", function () {
      var v = inp.value.trim();
      var ok = true;
      try {
        if (v) localStorage.setItem(CO_KEY, v); else localStorage.removeItem(CO_KEY);
        ok = (localStorage.getItem(CO_KEY) || "") === v;
      } catch (e) { ok = false; }
      msg.textContent = ok ? A.coSaved : A.coFail;
    });
    row.appendChild(inp);
    row.appendChild(btn);
    box.appendChild(lbl);
    box.appendChild(row);
    box.appendChild(msg);
  }

  /* ---------- Страницы вкладок: приход, журнал, заказы, персонал, каталог ---------- */
  var VIEWS = {
    ru: [null,
      { title: "Приход", cols: ["Дата", "Производитель", "Плита", "Размер", "Принял"], rows: [
        ["24.11 · 09:40", "Поставщик 1", "Calacatta Borghini Gold", "6 шт.", "Сотрудник 2"],
        ["24.11 · 08:15", "Поставщик 2", "Nero Marquina", "4 шт.", "Сотрудник 3"],
        ["23.11 · 16:02", "Поставщик 1", "Arctic Noir", "8 шт.", "Сотрудник 2"] ] },
      { title: "Журнал", cols: ["Время", "Действие", "Плита", "Ячейка", "Кто"], rows: [
        ["24.11 · 10:14", "Приход", "Горная волна", "A-01", "Сотрудник 2"],
        ["24.11 · 11:20", "Перемещение", "Nero Marquina", "C-02", "Сотрудник 3"],
        ["24.11 · 12:05", "Расход", "Arctic Noir", "D-01", "Сотрудник 1"] ] },
      { title: "Заказы", cols: ["Номер", "Клиент", "Плита", "Кол-во", "Статус"], rows: [
        ["З-1042", "Клиент 1", "Nero Marquina", "2 шт.", "в резерве"],
        ["З-1043", "Клиент 2", "Paragon", "3 шт.", "готов к выдаче"],
        ["З-1044", "Клиент 3", "Madawaska", "1 шт.", "ждёт материал"] ] },
      { title: "Персонал", cols: ["Имя", "Роль", "E-mail", "Смена"], rows: [
        ["Сотрудник 1", "Офис", "—", "день"],
        ["Сотрудник 2", "Полировщик", "—", "день"],
        ["Сотрудник 3", "Пильщик", "—", "ночь"] ] },
      { title: "Каталог", cols: ["Название", "Тип", "Размер, дюймы", "Ячейка"], rows: [
        ["Горная волна", "кварц", "2400 × 1200", "A-01"],
        ["Calacatta Borghini Gold", "кварц", "2400 × 1100", "A-02"],
        ["Scandi Black", "кварц", "1800 × 600", "B-04"],
        ["Madawaska", "кварц", "2400 × 1200", "B-07"],
        ["Nero Marquina", "гранит", "2100 × 900", "C-02"],
        ["Paragon", "кварц", "2400 × 1200", "C-05"],
        ["Arctic Noir", "кварц", "1500 × 900", "D-01"],
        ["White Panda", "кварц", "2400 × 1200", "D-03"] ] }
    ],
    fr: [null,
      { title: "Entrées", cols: ["Date", "Fabricant", "Plaque", "Dimensions", "Reçu par"], rows: [
        ["24.11 · 09:40", "Fournisseur 1", "Calacatta Borghini Gold", "6 pcs", "Employé 2"],
        ["24.11 · 08:15", "Fournisseur 2", "Nero Marquina", "4 pcs", "Employé 3"],
        ["23.11 · 16:02", "Fournisseur 1", "Arctic Noir", "8 pcs", "Employé 2"] ] },
      { title: "Journal", cols: ["Heure", "Action", "Plaque", "Emplacement", "Qui"], rows: [
        ["24.11 · 10:14", "Entrée", "Horn wave", "A-01", "Employé 2"],
        ["24.11 · 11:20", "Déplacement", "Nero Marquina", "C-02", "Employé 3"],
        ["24.11 · 12:05", "Sortie", "Arctic Noir", "D-01", "Employé 1"] ] },
      { title: "Commandes", cols: ["Numéro", "Client", "Plaque", "Qté", "Statut"], rows: [
        ["C-1042", "Client 1", "Nero Marquina", "2 pcs", "réservé"],
        ["C-1043", "Client 2", "Paragon", "3 pcs", "prêt à retirer"],
        ["C-1044", "Client 3", "Madawaska", "1 pc", "attend matériau"] ] },
      { title: "Personnel", cols: ["Nom", "Rôle", "E-mail", "Équipe"], rows: [
        ["Employé 1", "Bureau", "—", "jour"],
        ["Employé 2", "Polisseur", "—", "jour"],
        ["Employé 3", "Scieur", "—", "nuit"] ] },
      { title: "Catalogue", cols: ["Nom", "Type", "Taille, pouces", "Emplacement"], rows: [
        ["Horn wave", "quartz", "2400 × 1200", "A-01"],
        ["Calacatta Borghini Gold", "quartz", "2400 × 1100", "A-02"],
        ["Scandi Black", "quartz", "1800 × 600", "B-04"],
        ["Madawaska", "quartz", "2400 × 1200", "B-07"],
        ["Nero Marquina", "granit", "2100 × 900", "C-02"],
        ["Paragon", "quartz", "2400 × 1200", "C-05"],
        ["Arctic Noir", "quartz", "1500 × 900", "D-01"],
        ["White Panda", "quartz", "2400 × 1200", "D-03"] ] }
    ],
    en: [null,
      { title: "Intake", cols: ["Date", "Manufacturer", "Slab", "Size", "Received by"], rows: [
        ["24.11 · 09:40", "Supplier 1", "Calacatta Borghini Gold", "6 pcs", "Employee 2"],
        ["24.11 · 08:15", "Supplier 2", "Nero Marquina", "4 pcs", "Employee 3"],
        ["23.11 · 16:02", "Supplier 1", "Arctic Noir", "8 pcs", "Employee 2"] ] },
      { title: "Journal", cols: ["Time", "Action", "Slab", "Cell", "Who"], rows: [
        ["24.11 · 10:14", "Intake", "Mountain wave", "A-01", "Employee 2"],
        ["24.11 · 11:20", "Move", "Nero Marquina", "C-02", "Employee 3"],
        ["24.11 · 12:05", "Outgoing", "Arctic Noir", "D-01", "Employee 1"] ] },
      { title: "Orders", cols: ["Number", "Client", "Slab", "Qty", "Status"], rows: [
        ["O-1042", "Client 1", "Nero Marquina", "2 pcs", "reserved"],
        ["O-1043", "Client 2", "Paragon", "3 pcs", "ready for pickup"],
        ["O-1044", "Client 3", "Madawaska", "1 pc", "waiting for material"] ] },
      { title: "Staff", cols: ["Name", "Role", "E-mail", "Shift"], rows: [
        ["Employee 1", "Office", "—", "day"],
        ["Employee 2", "Polisher", "—", "day"],
        ["Employee 3", "Sawyer", "—", "night"] ] },
      { title: "Catalog", cols: ["Name", "Type", "Size, in", "Cell"], rows: [
        ["Mountain wave", "quartz", "2400 × 1200", "A-01"],
        ["Calacatta Borghini Gold", "quartz", "2400 × 1100", "A-02"],
        ["Scandi Black", "quartz", "1800 × 600", "B-04"],
        ["Madawaska", "quartz", "2400 × 1200", "B-07"],
        ["Nero Marquina", "granite", "2100 × 900", "C-02"],
        ["Paragon", "quartz", "2400 × 1200", "C-05"],
        ["Arctic Noir", "quartz", "1500 × 900", "D-01"],
        ["White Panda", "quartz", "2400 × 1200", "D-03"] ] }
    ]
  };

  var stockEls = [document.querySelector(".kpis"), document.querySelector(".toolbar"),
                  document.getElementById("grid"), document.getElementById("sample"),
                  document.getElementById("found"), document.getElementById("measure"),
                  document.getElementById("segRow"), document.getElementById("stockHelp"),
                  document.getElementById("officeBar")];
  var ROLES = {
    ru: { admin: "Администратор", staff: "Производство" },
    fr: { admin: "Administrateur", staff: "Production" },
    en: { admin: "Administrator", staff: "Production" }
  };
  var ADMIN = {
    ru: { insecure: "Пароль можно сохранить только на защищённой странице. Откройте https://slabtrail.com", note: "Режим администратора: здесь можно добавлять и удалять сотрудников и позиции.", add: "Добавить", del: "Удалить", fill: "Заполните все поля.", setTitle: "Пароль администратора", setNote: "Первый вход: придумайте свой пароль. В этом браузере хранится только хеш. Минимум 8 символов.", inTitle: "Вход администратора", inNote: "Введите пароль администратора, чтобы добавлять и удалять сотрудников и позиции.", pw: "Пароль", pw2: "Повторите пароль", ok: "Войти", okSet: "Сохранить", cancel: "Отмена", short: "Минимум 8 символов.", mismatch: "Пароли не совпадают.", wrong: "Неверный пароль.", hintIn: "Нажмите на «Производство», чтобы войти как администратор", hintOut: "Нажмите, чтобы выйти из режима администратора", coLbl: "Название компании (видно на входе и в заставке)", coSave: "Сохранить", coSaved: "Сохранено. Обновите страницу входа, чтобы увидеть название.", coFail: "Этот браузер не сохраняет данные превью: название не запомнилось.", scanned: "Фото сделано. Размеры пока вводятся вручную: считывание QR и автоизмерение будут на втором этапе.", segAll: "Все", segSlab: "Целые плиты", segRest: "Остатки" },
    fr: { insecure: "Le mot de passe ne peut être enregistré que sur une page sécurisée. Ouvrez https://slabtrail.com", note: "Mode administrateur : ici vous pouvez ajouter et supprimer des employés et des plaques.", add: "Ajouter", del: "Supprimer", fill: "Remplissez tous les champs.", setTitle: "Mot de passe administrateur", setNote: "Première connexion : choisissez votre mot de passe. Seul un hachage est gardé dans ce navigateur. 8 caractères minimum.", inTitle: "Connexion administrateur", inNote: "Saisissez le mot de passe administrateur pour ajouter et supprimer des employés et des plaques.", pw: "Mot de passe", pw2: "Répétez le mot de passe", ok: "Se connecter", okSet: "Enregistrer", cancel: "Annuler", short: "8 caractères minimum.", mismatch: "Les mots de passe ne correspondent pas.", wrong: "Mot de passe incorrect.", hintIn: "Cliquez sur « Production » pour vous connecter comme administrateur", hintOut: "Cliquez pour quitter le mode administrateur", coLbl: "Nom de l’entreprise (visible à la connexion et sur l’écran d’accueil)", coSave: "Enregistrer", coSaved: "Enregistré. Rechargez la page d’accueil pour voir le nom.", coFail: "Ce navigateur ne garde pas les données de l’aperçu : le nom n’a pas été enregistré.", scanned: "Photo prise. Saisissez les dimensions à la main : la lecture du QR et des dimensions viendra à la deuxième étape.", segAll: "Tout", segSlab: "Plaques entières", segRest: "Chutes" },
    en: { insecure: "The password can only be saved on a secure page. Open https://slabtrail.com", note: "Administrator mode: you can add and remove staff and items here.", add: "Add", del: "Delete", fill: "Fill in all fields.", setTitle: "Administrator password", setNote: "First time: choose your password. Only a hash is kept in this browser. At least 8 characters.", inTitle: "Administrator sign-in", inNote: "Enter the administrator password to add and remove staff and items.", pw: "Password", pw2: "Repeat password", ok: "Sign in", okSet: "Save", cancel: "Cancel", short: "At least 8 characters.", mismatch: "Passwords do not match.", wrong: "Wrong password.", hintIn: "Click “Production” to sign in as administrator", hintOut: "Click to leave administrator mode", coLbl: "Company name (shown on the sign-in and the splash screen)", coSave: "Save", coSaved: "Saved. Reload the splash page to see the name.", coFail: "This browser does not keep preview data: the name was not saved.", scanned: "Photo taken. Enter the sizes by hand for now: QR and size reading comes in the second stage.", segAll: "All", segSlab: "Whole slabs", segRest: "Remnants" }
  };
  // Правки превью: удалённые строки базовой таблицы и добавленные строки, по индексу вкладки
  // Добавленные сотрудники сохраняются, чтобы страница работника (worker.html) их видела
  var STAFF_KEY = "granite.staff";
  function loadStaff() {
    try { return JSON.parse(localStorage.getItem(STAFF_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveStaff() {
    try { localStorage.setItem(STAFF_KEY, JSON.stringify(editState.extra[4] || [])); } catch (e) {}
  }
  // Удалённые строки и добавленные позиции каталога сохраняются в этом браузере
  var EDIT_KEY = "granite.edits";
  function loadEdits() {
    try { return JSON.parse(localStorage.getItem(EDIT_KEY) || "{}"); } catch (e) { return {}; }
  }
  var savedEdits = loadEdits();
  var editState = { removed: savedEdits.removed || {}, extra: { 4: loadStaff(), 5: savedEdits.catalog || [] } };
  function saveEdits() {
    try { localStorage.setItem(EDIT_KEY, JSON.stringify({ removed: editState.removed, catalog: editState.extra[5] || [] })); } catch (e) {}
  }
  function rowsFor(i) {
    var rows = VIEWS[lang][i].rows;
    var rem = editState.removed[i] || {};
    var base = rows.map(function (cells, k) { return { cells: cells, src: "b", k: k }; })
                   .filter(function (x) { return !rem[x.k]; });
    var extra = (editState.extra[i] || []).map(function (cells, k) { return { cells: cells, src: "e", k: k }; });
    var logRows = i === 2 ? readWorkLog().concat(readPieceLog()) : [];
    var jobRows = i === 3 ? readJobRows() : [];
    if (i === 1) return readIntakeRows();
    return logRows.concat(jobRows).concat(base).concat(extra);
  }
  // Приход: настоящие куски, новые сверху (производитель, кто принял)
  function readIntakeRows() {
    return ADDED.slice().sort(function (a, b) { return String(b.addedAt || "").localeCompare(String(a.addedAt || "")); }).map(function (x) {
      var d = x.addedAt ? new Date(x.addedAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : (x.when || "—");
      return { cells: [d, x.maker || "—", displayName(x), x.size || "—", x.addedBy || "—"], src: "l", k: 0 };
    });
  }
  // Отметки со страницы работников (worker.html), новые сверху
  function readWorkLog() {
    var names = ["Сотрудник 1", "Сотрудник 2", "Сотрудник 3"];
    var ops = ["Полировка", "Пиление", "Резка"];
    try {
      var list = JSON.parse(localStorage.getItem("granite.log") || "[]");
      return list.slice().reverse().map(function (e) {
        var d = new Date(e.time);
        var what = e.job && e.stage && window.SlabStages
          ? (e.ev === "finish" ? "■ " : "▶ ") + window.SlabStages.name(e.stage, lang) + " · № " + e.job
          : (e.role || ops[e.op] || "");
        return { cells: [d.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
                         what, "—", "—", e.name || names[e.worker] || ""], src: "l", k: 0 };
      });
    } catch (err) { return []; }
  }
  function removeRow(i, x) {
    if (x.src === "b") {
      editState.removed[i] = editState.removed[i] || {};
      editState.removed[i][x.k] = true;
    } else {
      editState.extra[i].splice(x.k, 1);
      if (i === 4) saveStaff();
    }
    saveEdits();
    renderView(i);
  }
  function addForm(i, V) {
    var wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.gap = "10px";
    var note = document.createElement("p");
    note.className = "adminnote";
    note.textContent = ADMIN[lang].note;
    wrap.appendChild(note);
    var form = document.createElement("form");
    form.className = "addform";
    var inputs = V.cols.map(function (c) {
      var inp = document.createElement("input");
      inp.placeholder = c;
      inp.setAttribute("aria-label", c);
      form.appendChild(inp);
      return inp;
    });
    var btn = document.createElement("button");
    btn.type = "submit";
    btn.className = "btn gold";
    btn.textContent = ADMIN[lang].add;
    form.appendChild(btn);
    var err = document.createElement("p");
    err.className = "merr";
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var vals = inputs.map(function (inp) { return inp.value.trim(); });
      if (vals.some(function (v) { return !v; })) { err.textContent = ADMIN[lang].fill; return; }
      editState.extra[i] = editState.extra[i] || [];
      editState.extra[i].push(vals);
      if (i === 4) saveStaff();
      saveEdits();
      renderView(i);
    });
    wrap.appendChild(form);
    wrap.appendChild(err);
    return wrap;
  }
  function renderView(i) {
    var V = VIEWS[lang][i];
    var box = document.getElementById("view");
    box.innerHTML = "";
    if (i === 4) { renderStaffView(box); return; }
    if (i === 6) { renderStatusView(box); return; }
    if (i === 7) { if (window.SlabAbout) window.SlabAbout.render(box, lang); return; }
    var h = document.createElement("h2");
    h.className = "view-title";
    h.textContent = V.title;
    box.appendChild(h);
    var hk = { 1: "intake", 2: "journal", 3: "orders", 5: "catalog" }[i];
    if (hk && window.SlabHelp) box.appendChild(window.SlabHelp.box(hk, lang));
    if (i === 3) {
      var LJ = ITEM_T[lang] || ITEM_T.ru;
      var bar = document.createElement("div");
      bar.className = "job-bar";
      var inp = document.createElement("input");
      inp.type = "text"; inp.id = "jobNum"; inp.placeholder = LJ.jobLabel; inp.value = activeJob;
      var cinp = document.createElement("input");
      cinp.type = "text"; cinp.id = "jobClient"; cinp.maxLength = 60; cinp.placeholder = (SALE_T[lang] || SALE_T.ru).client; cinp.value = activeClient;
      var addb = document.createElement("button");
      addb.type = "button"; addb.className = "btn sm gold"; addb.textContent = LJ.jobAdd;
      var note = document.createElement("p");
      note.className = "mnote"; note.id = "jobNote";
      var pickHint = SECTION === "shop" ? LJ.jobPick : (LJ.jobPickOffice || LJ.jobPick);
      note.textContent = activeJob ? LJ.jobOpen + " " + activeJob + ". " + pickHint : "";
      addb.addEventListener("click", function () {
        var v = inp.value.trim();
        if (!v) { note.textContent = LJ.jobNumErr; return; }
        activeJob = v; activeClient = cinp.value.trim();
        renderView(3);
      });
      var closeb = document.createElement("button");
      closeb.type = "button"; closeb.className = "btn sm"; closeb.id = "jobClose"; closeb.textContent = LJ.jobClose;
      closeb.hidden = !activeJob;
      closeb.addEventListener("click", function () { activeJob = ""; activeClient = ""; renderView(3); });
      bar.appendChild(inp); bar.appendChild(cinp); bar.appendChild(addb); bar.appendChild(closeb); bar.appendChild(note);
      // Подсказка номеров из загруженного списка; клиент подставляется сам
      var known = importedJobs();
      if (known.jobs.length) {
        var dl = document.createElement("datalist"); dl.id = "jobList";
        known.jobs.forEach(function (j) { var o = document.createElement("option"); o.value = j.job; if (j.client) o.label = j.client; dl.appendChild(o); });
        bar.appendChild(dl); inp.setAttribute("list", "jobList");
        inp.addEventListener("input", function () {
          var hit = window.SlabJobs && window.SlabJobs.findJob(known, inp.value);
          if (hit && hit.client && !cinp.value.trim()) cinp.value = hit.client;
        });
      }
      box.appendChild(bar);
      if (admin || SECTION === "office") box.appendChild(jobImportPanel()); // правила базы: granite.jobs пишут админ и офис
    }
    var t = document.createElement("div");
    t.className = "tbl";
    var editable = admin && (i === 4 || i === 5);
    function row(cells, head, x) {
      var r = document.createElement("div");
      r.className = "tbl-row" + (head ? " head" : "");
      r.style.gridTemplateColumns = "repeat(" + V.cols.length + ", minmax(0, 1fr))" + (editable ? " auto" : "");
      cells.forEach(function (c) {
        var s = document.createElement("span");
        s.textContent = fmtSize(c);
        r.appendChild(s);
      });
      if (editable) {
        var d = document.createElement("span");
        if (x) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "sm";
          b.textContent = ADMIN[lang].del;
          b.addEventListener("click", function () { removeRow(i, x); });
          d.appendChild(b);
        }
        r.appendChild(d);
      }
      t.appendChild(r);
    }
    row(V.cols, true, null);
    rowsFor(i).forEach(function (x) { row(x.cells, false, x); });
    box.appendChild(t);
    if (editable) box.appendChild(addForm(i, V));
  }
  /* ---------- Статус производства: отметки цеха «Начать / Закончить» по работам и этапам ---------- */
  var ST_T = {
    ru: { title: "Статус производства", live: "Сейчас в работе", jobs: "Работы", search: "Номер работы", none: "Пока нет отметок цеха. Цех отмечает работу на странице «Отметка работы».",
          liveNone: "Сейчас никто не отмечен в работе.", cLive: ["Работа", "Клиент", "Этап", "Кто", "Начал", "Идёт"],
          cJobs: ["Работа", "Клиент", "Сейчас", "Этапов", "Время работы", "Последнее"], cDet: ["Этап", "Кто", "Начал", "Закончил", "Время"],
          done: "✓ Готово", waiting: "Ждёт: после «{s}»", running: "идёт", today: "Сегодня", week: "7 дней", all: "Всё", open: "Нажмите на работу, чтобы увидеть этапы" },
    fr: { title: "Suivi de production", live: "En cours", jobs: "Travaux", search: "Numéro du travail", none: "Aucun pointage pour l’instant. L’atelier pointe sur la page « Pointage du travail ».",
          liveNone: "Personne n’est en cours de travail.", cLive: ["Travail", "Client", "Étape", "Qui", "Début", "Depuis"],
          cJobs: ["Travail", "Client", "Maintenant", "Étapes", "Temps de travail", "Dernier"], cDet: ["Étape", "Qui", "Début", "Fin", "Temps"],
          done: "✓ Terminé", waiting: "En attente : après « {s} »", running: "en cours", today: "Aujourd’hui", week: "7 jours", all: "Tout", open: "Cliquez sur un travail pour voir les étapes" },
    en: { title: "Production status", live: "In progress now", jobs: "Jobs", search: "Job number", none: "No shop-floor check-ins yet. The shop floor checks in on the “Work check-in” page.",
          liveNone: "Nobody is checked in right now.", cLive: ["Job", "Client", "Stage", "Who", "Started", "Running"],
          cJobs: ["Job", "Client", "Now", "Stages", "Work time", "Last"], cDet: ["Stage", "Who", "Started", "Finished", "Time"],
          done: "✓ Done", waiting: "Waiting: after “{s}”", running: "running", today: "Today", week: "7 days", all: "All", open: "Click a job to see its stages" },
    es: { title: "Estado de producción", live: "En curso ahora", jobs: "Trabajos", search: "Número de trabajo", none: "Aún no hay registros del taller. El taller registra en la página «Registro de trabajo».",
          liveNone: "Nadie está registrado ahora.", cLive: ["Trabajo", "Cliente", "Etapa", "Quién", "Inicio", "En curso"],
          cJobs: ["Trabajo", "Cliente", "Ahora", "Etapas", "Tiempo de trabajo", "Último"], cDet: ["Etapa", "Quién", "Inicio", "Fin", "Tiempo"],
          done: "✓ Listo", waiting: "En espera: tras «{s}»", running: "en curso", today: "Hoy", week: "7 días", all: "Todo", open: "Pulse un trabajo para ver sus etapas" }
  };
  var statusQuery = "", statusPeriod = "week", statusOpen = {};
  function workLog() { try { return JSON.parse(localStorage.getItem("granite.log") || "[]"); } catch (e) { return []; } }
  function clientOf(job) {
    var x = ITEMS.filter(function (y) { return y.job === job && y.jobClient; })[0];
    return x ? x.jobClient : (job === activeJob && activeClient) || "—";
  }
  function fmtT(ms) { return ms ? new Date(ms).toLocaleString(lang === "ru" ? "ru-RU" : lang === "fr" ? "fr-CA" : lang === "es" ? "es-ES" : "en-CA", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"; }
  function renderStatusView(box) {
    var T = ST_T[lang] || ST_T.ru, S = window.SlabStages, now = Date.now();
    var h = document.createElement("h2"); h.className = "view-title"; h.textContent = T.title; box.appendChild(h);
    if (window.SlabHelp) box.appendChild(window.SlabHelp.box("status", lang));
    var bar = document.createElement("div"); bar.className = "job-bar";
    var q = document.createElement("input"); q.type = "search"; q.id = "statusSearch"; q.placeholder = T.search; q.value = statusQuery;
    var seg = document.createElement("nav"); seg.className = "seg";
    [["today", T.today], ["week", T.week], ["all", T.all]].forEach(function (p) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = p[1]; b.setAttribute("aria-pressed", String(statusPeriod === p[0]));
      b.addEventListener("click", function () { statusPeriod = p[0]; renderView(6); }); seg.appendChild(b);
    });
    bar.appendChild(q); bar.appendChild(seg); box.appendChild(bar);
    var since = statusPeriod === "today" ? new Date(new Date().setHours(0, 0, 0, 0)).getTime() : statusPeriod === "week" ? now - 7 * 86400000 : 0;
    var all = S.jobs(workLog(), now);
    function match(j) { return !statusQuery || j.job.toLowerCase().indexOf(statusQuery.toLowerCase()) >= 0; }
    function table(id, cols, rows, onRow) {
      var t = document.createElement("div"); t.className = "tbl"; t.id = id;
      function row(cells, head, attrs) {
        var r = document.createElement("div"); r.className = "tbl-row" + (head ? " head" : "");
        r.style.gridTemplateColumns = "repeat(" + cols.length + ", minmax(0, 1fr))";
        cells.forEach(function (c) { var sp = document.createElement("span"); sp.textContent = c; r.appendChild(sp); });
        if (attrs) Object.keys(attrs).forEach(function (k) { r.setAttribute(k, attrs[k]); });
        t.appendChild(r); return r;
      }
      row(cols, true);
      rows.forEach(function (x) { var r = row(x.cells, false, x.attrs); if (onRow) onRow(r, x); });
      return t;
    }
    var h3 = document.createElement("h3"); h3.className = "view-sub"; h3.textContent = T.live; box.appendChild(h3);
    var liveRows = [];
    all.filter(match).forEach(function (j) { j.live.forEach(function (s) {
      liveRows.push({ cells: [j.job, clientOf(j.job), S.name(s.stage, lang), s.who, fmtT(s.start), S.dur(s.ms, lang)] });
    }); });
    if (liveRows.length) box.appendChild(table("liveTbl", T.cLive, liveRows));
    else { var e1 = document.createElement("p"); e1.className = "mnote"; e1.id = "liveTbl"; e1.textContent = T.liveNone; box.appendChild(e1); }
    var h4 = document.createElement("h3"); h4.className = "view-sub"; h4.textContent = T.jobs; box.appendChild(h4);
    var shown = all.filter(function (j) { return match(j) && (j.live.length || j.last >= since); });
    if (!shown.length) { var e2 = document.createElement("p"); e2.className = "mnote"; e2.id = "jobsTbl"; e2.textContent = T.none; box.appendChild(e2); return; }
    var hint = document.createElement("p"); hint.className = "mnote"; hint.textContent = T.open; box.appendChild(hint);
    var rows = [];
    shown.forEach(function (j) {
      var now1 = j.done ? T.done : j.current ? S.name(j.current, lang) + " · " + T.running : T.waiting.replace("{s}", S.name(j.lastStage, lang));
      rows.push({ cells: [j.job, clientOf(j.job), now1, String(j.spans.length), S.dur(j.totalMs, lang), fmtT(j.last)], attrs: { "data-job": j.job, "role": "button", "tabindex": "0" }, job: j });
      if (statusOpen[j.job]) j.spans.forEach(function (s) {
        rows.push({ cells: ["  " + S.name(s.stage, lang), s.who, fmtT(s.start), s.end ? fmtT(s.end) : T.running, S.dur(s.ms, lang)], attrs: { "class": "tbl-row sub" } });
      });
    });
    box.appendChild(table("jobsTbl", T.cJobs, rows, function (r, x) {
      if (!x.job) return;
      r.style.cursor = "pointer";
      function toggle() { statusOpen[x.job.job] = !statusOpen[x.job.job]; renderView(6); }
      r.addEventListener("click", toggle);
      r.addEventListener("keydown", function (e) { if (e.key === "Enter") toggle(); });
    }));
    q.addEventListener("input", function () {
      statusQuery = q.value.trim();
      var pos = q.selectionStart; renderView(6);
      var nq = document.getElementById("statusSearch"); if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {} }
    });
  }
  setInterval(function () { if (currentTab === 6 && !document.hidden) renderView(6); }, 30000);

  function setTab(i) {
    currentTab = i;
    // открытые формы (новый кусок, работа/брак/резерв) закрываются при смене вкладки
    itemForm.hidden = true;
    var pf = document.getElementById("pickForm"); if (pf) pf.hidden = true;
    var stock = i === 0;
    stockEls.forEach(function (el) { el.classList.toggle("off", !stock); });
    var box = document.getElementById("view");
    if (stock) {
      box.classList.add("off");
      box.innerHTML = "";
    } else {
      renderView(i);
      box.classList.remove("off");
    }
    renderStatic();
  }
  /* ---------- Пароль администратора: хранится только хеш с солью, в этом браузере ---------- */
  var PW_KEY = "granite.adminpw";
  var gate = document.getElementById("gate");
  var gPw = document.getElementById("gPw");
  var gPw2 = document.getElementById("gPw2");
  var gPw2wrap = document.getElementById("gPw2wrap");
  var gErr = document.getElementById("gErr");
  function storedPw() {
    try { return JSON.parse(localStorage.getItem(PW_KEY) || "null"); } catch (e) { return null; }
  }
  // Passwords: PBKDF2-SHA-256 with 310000 rounds (v:2). Older SHA-256 entries are checked once and upgraded.
  function hashPwLegacy(salt, pw) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pw)).then(hexOf);
  }
  function hashPw(salt, pw) {
    return crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]).then(function (key) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 310000 }, key, 256);
    }).then(hexOf);
  }
  function hexOf(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  function randomSalt() {
    var a = new Uint8Array(16);
    crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  function openGate(mode) {
    var A = ADMIN[lang];
    document.getElementById("gTitle").textContent = mode === "set" ? A.setTitle : A.inTitle;
    document.getElementById("gNote").textContent = mode === "set" ? A.setNote : A.inNote;
    document.getElementById("gPwl").textContent = A.pw;
    document.getElementById("gPw2l").textContent = A.pw2;
    gPw2wrap.hidden = mode !== "set";
    document.getElementById("gOk").textContent = mode === "set" ? A.okSet : A.ok;
    document.getElementById("gCancel").textContent = A.cancel;
    gPw.value = ""; gPw2.value = ""; gErr.textContent = "";
    gate.dataset.mode = mode;
    gate.hidden = false;
    gPw.focus();
  }
  // Администратор: только работники, их должности и просмотр базы; инструменты склада скрыты
  function setAdminLook(on) {
    document.documentElement.classList.toggle("is-admin", on);
    if (on) { itemForm.hidden = true; }
  }
  function finishLogin() {
    admin = true;
    gate.hidden = true;
    setAdminLook(true);
    setTab(4);
  }
  document.getElementById("formSeg").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    formFilter = b.getAttribute("data-form");
    renderStatic();
    renderGrid();
  });
  document.getElementById("role").addEventListener("click", function (ev) {
    // Старый «режим администратора» в браузере отключён: права даёт только вход в раздел Админ
    if (true) { ev.preventDefault(); return; }
    if (admin) {
      admin = false;
      setAdminLook(false);
      renderStatic();
      if (currentTab) renderView(currentTab);
      return;
    }
    openGate(storedPw() ? "in" : "set");
  });
  document.getElementById("gCancel").addEventListener("click", function () { gate.hidden = true; });
  gPw.addEventListener("keydown", function (e) { if (e.key === "Enter") document.getElementById("gOk").click(); });
  gPw2.addEventListener("keydown", function (e) { if (e.key === "Enter") document.getElementById("gOk").click(); });
  document.getElementById("gOk").addEventListener("click", function () {
    if (!(window.crypto && crypto.subtle)) { gErr.textContent = (ADMIN[lang] || ADMIN.ru).insecure; return; }
    var A = ADMIN[lang];
    var p = gPw.value;
    if (gate.dataset.mode === "set") {
      if (p.length < 8) { gErr.textContent = A.short; return; }
      if (p !== gPw2.value) { gErr.textContent = A.mismatch; return; }
      var salt = randomSalt();
      hashPw(salt, p).then(function (h) {
        try { localStorage.setItem(PW_KEY, JSON.stringify({ v: 2, salt: salt, hash: h })); } catch (e) {}
        finishLogin();
      });
      return;
    }
    var s = storedPw();
    if (!s) { openGate("set"); return; }
    (s.v === 2 ? hashPw(s.salt, p) : hashPwLegacy(s.salt, p)).then(function (h) {
      if (h !== s.hash) { gErr.textContent = A.wrong; gPw.value = ""; gPw.focus(); return; }
      if (s.v === 2) { finishLogin(); return; }
      var ns = randomSalt();
      hashPw(ns, p).then(function (nh) {
        try { localStorage.setItem(PW_KEY, JSON.stringify({ v: 2, salt: ns, hash: nh })); } catch (e) {}
        finishLogin();
      });
    });
  });
  document.getElementById("tabs").addEventListener("click", function (e) {
    var b = e.target.closest(".tab");
    if (!b) return;
    setTab(Array.prototype.indexOf.call(this.children, b));
  });

  /* ---------- Новый кусок (работник принимает плиту или остаток и меряет) ---------- */
  var ITEM_T = {
    ru: { title: "Новый кусок", maker: "Производитель (Silestone, Caesarstone…)", note: "Введите название, ячейку и размеры в дюймах. Тип выберите: целая плита или остаток.", name: "Название", kind: "Материал", cell: "Ячейка", w: "Ширина, дюймы", h: "Высота, дюймы", form: "Тип", slab: "Целая плита", rest: "Остаток", photo: "Сделать фото (необязательно)", err: "Заполните название, ячейку и размеры больше нуля.", known: "Похоже на «{name}». Название подставлено, проверьте.", cancel: "Отмена", ok: "Сохранить", find: "Найти похожие", none: "Похожих кусков в базе нет.", needPhoto: "Сначала сделайте фото.", took: "В распил: {name} ({code}). Записано в журнал.", noCode: "Код «{code}» в базе не найден. Заведите кусок через «+ Добавить».", noQr: "QR не прочитан. Сфотографируйте ближе, чтобы QR был в кадре целиком.", codeL: "Код с этикетки", scanIn: "Код со сканера + Enter", dup: "Такой код уже есть в базе.", newCode: "Новый код. Укажите название, ячейку и размеры, затем сделайте фото.", auto: "Штрих-код прочитан: название и код записаны. Теперь сфотографируйте слаб, он сохранится сам.", added: "Добавлено: {name} ({code}). Размеры и ячейку можно уточнить позже.", trash: "В мусор", confirmTrash: "Выбросить «{name}» и удалить из базы?", jobBtn: "К работе", brakBtn: "Брак", jobTitle: "К какой работе", jobNote: "Введите номер работы. Кусок уйдёт из остатков в эту работу. Если не влез — добавьте ещё кусок с тем же номером.", jobLabel: "Номер работы", jobErr: "Введите номер работы.", brakTitle: "Причина брака", brakNote: "Кусок уйдёт из остатков и попадёт в брак. Запись останется в журнале.", brakLabel: "Причина", r1: "Color match не прошел", r2: "Дефекты", r3: "Не влазит по размеру", jobStatus: "в работе", logCut: "Распил", logJob: "В работу", logBrak: "Брак", logTrash: "В мусор", jobAdd: "Добавить", jobOpen: "Открыта работа", jobPick: "Сканируйте куски — они добавятся к этой работе", jobAdded: "Добавлено к работе", jobNumErr: "Введите номер работы.", jobClose: "Закрыть работу", jobOpenRow: "открыта", jobPickOffice: "Во вкладке «Остатки» нажмите «К работе» на нужном куске — номер подставится сам." },
    fr: { title: "Nouvelle pièce", maker: "Fabricant (Silestone, Caesarstone…)", note: "Saisissez le nom, l’emplacement et les dimensions en pouces. Choisissez le type : plaque entière ou chute.", name: "Nom", kind: "Matériau", cell: "Emplacement", w: "Largeur, pouces", h: "Hauteur, pouces", form: "Type", slab: "Plaque entière", rest: "Chute", photo: "Prendre une photo (facultatif)", err: "Remplissez le nom, l’emplacement et des dimensions supérieures à zéro.", known: "Ressemble à « {name} ». Nom rempli, vérifiez.", cancel: "Annuler", ok: "Enregistrer", find: "Chercher similaires", none: "Aucune pièce semblable dans la base.", needPhoto: "Prenez d’abord une photo.", took: "En découpe : {name} ({code}). Noté dans le journal.", noCode: "Code « {code} » introuvable. Ajoutez la pièce avec « + Ajouter ».", noQr: "QR non lu. Prenez la photo plus près, le QR entier dans le cadre.", codeL: "Code de l’étiquette", scanIn: "Code du scanner + Entrée", dup: "Ce code existe déjà.", newCode: "Nouveau code. Indiquez le nom, l’emplacement et les dimensions, puis prenez la photo.", auto: "Code-barres lu : nom et code enregistrés. Photographiez maintenant la plaque, elle sera enregistrée automatiquement.", added: "Ajouté : {name} ({code}). Dimensions et emplacement à préciser plus tard.", trash: "Jeter", confirmTrash: "Jeter « {name} » et le supprimer de la base ?", jobBtn: "Au travail", brakBtn: "Rebut", jobTitle: "Pour quel travail", jobNote: "Saisissez le numéro du travail. La pièce quittera le stock. Si elle ne rentre pas, ajoutez une autre pièce avec le même numéro.", jobLabel: "Numéro du travail", jobErr: "Saisissez le numéro du travail.", brakTitle: "Motif du rebut", brakNote: "La pièce quittera le stock et ira au rebut. L’entrée reste dans le journal.", brakLabel: "Motif", r1: "Color match non conforme", r2: "Défauts", r3: "Ne rentre pas (dimensions)", jobStatus: "en travail", logCut: "Découpe", logJob: "Au travail", logBrak: "Rebut", logTrash: "Jeté", jobAdd: "Ajouter", jobOpen: "Travail ouvert", jobPick: "Scannez les pièces — elles seront ajoutées à ce travail", jobAdded: "Ajouté au travail", jobNumErr: "Saisissez le numéro du travail.", jobClose: "Fermer le travail", jobOpenRow: "ouvert", jobPickOffice: "Dans « Stock », cliquez « Au travail » sur la pièce — le numéro est rempli automatiquement." },
    en: { title: "New piece", maker: "Manufacturer (Silestone, Caesarstone…)", note: "Enter the name, cell and size in inches. Choose the type: whole slab or remnant.", name: "Name", kind: "Material", cell: "Cell", w: "Width, inches", h: "Height, inches", form: "Type", slab: "Whole slab", rest: "Remnant", photo: "Take a photo (optional)", err: "Fill in the name, cell and sizes above zero.", known: "Looks like “{name}”. Name filled in, please check.", cancel: "Cancel", ok: "Save", find: "Find similar", none: "No similar pieces in the base.", needPhoto: "Take a photo first.", took: "Sent to cutting: {name} ({code}). Logged.", noCode: "Code “{code}” not found. Add the piece with “+ Add”.", noQr: "QR not read. Take the photo closer, with the whole QR in frame.", codeL: "Label code", scanIn: "Scanner code + Enter", dup: "This code is already in the base.", newCode: "New code. Enter the name, cell and size, then take the photo.", auto: "Barcode read: name and code saved. Now photograph the slab, it will be saved automatically.", added: "Added: {name} ({code}). Size and cell can be filled in later.", trash: "Discard", confirmTrash: "Discard “{name}” and delete it from the base?", jobBtn: "To job", brakBtn: "Reject", jobTitle: "Which job", jobNote: "Enter the job number. The piece leaves the stock and goes to this job. If it does not fit, add another piece with the same number.", jobLabel: "Job number", jobErr: "Enter the job number.", brakTitle: "Reason for rejection", brakNote: "The piece leaves the stock and is marked as rejected. The entry stays in the log.", brakLabel: "Reason", r1: "Color match failed", r2: "Defects", r3: "Does not fit (size)", jobStatus: "in job", logCut: "Cutting", logJob: "To job", logBrak: "Rejected", logTrash: "Discarded", jobAdd: "Add", jobOpen: "Job open", jobPick: "Scan pieces — they will be added to this job", jobAdded: "Added to job", jobNumErr: "Enter the job number.", jobClose: "Close job", jobOpenRow: "open", jobPickOffice: "In “Stock”, click “To job” on the piece — the number is filled in for you." },
    es: { title: "Pieza nueva", maker: "Fabricante (Silestone, Caesarstone…)", note: "Introduzca el nombre, la celda y las medidas en pulgadas. Elija el tipo: placa entera o resto.", name: "Nombre", kind: "Material", cell: "Celda", w: "Ancho, pulgadas", h: "Alto, pulgadas", form: "Tipo", slab: "Placa entera", rest: "Resto", photo: "Hacer foto (opcional)", err: "Complete el nombre, la celda y medidas mayores que cero.", known: "Parece «{name}». Nombre rellenado, revise.", cancel: "Cancelar", ok: "Guardar", find: "Buscar similares", none: "No hay piezas parecidas en la base.", needPhoto: "Primero haga una foto.", took: "En corte: {name} ({code}). Anotado en el diario.", noCode: "Código «{code}» no encontrado. Añada la pieza con « + Añadir ».", noQr: "No se leyó el QR. Haga la foto más cerca, con todo el QR en el encuadre.", codeL: "Código de la etiqueta", scanIn: "Código del escáner + Enter", dup: "Este código ya está en la base.", newCode: "Código nuevo. Indique el nombre, la celda y las medidas, y luego haga la foto.", auto: "Código leído: nombre y código guardados. Ahora fotografíe la placa, se guardará sola.", added: "Añadido: {name} ({code}). Las medidas y la celda se pueden completar después.", trash: "Desechar", confirmTrash: "¿Desechar «{name}» y eliminarlo de la base?", jobBtn: "A trabajo", brakBtn: "Desecho", jobTitle: "¿A qué trabajo?", jobNote: "Introduzca el número de trabajo. La pieza sale del stock y va a ese trabajo. Si no cabe, añada otra pieza con el mismo número.", jobLabel: "Número de trabajo", jobErr: "Introduzca el número de trabajo.", brakTitle: "Motivo del desecho", brakNote: "La pieza sale del stock y queda como desecho. El registro se mantiene en el diario.", brakLabel: "Motivo", r1: "No pasó el color match", r2: "Defectos", r3: "No cabe (medidas)", jobStatus: "en trabajo", logCut: "Corte", logJob: "A trabajo", logBrak: "Desecho", logTrash: "Desechado", jobAdd: "Añadir", jobOpen: "Trabajo abierto", jobPick: "Escanee las piezas — se añadirán a este trabajo", jobAdded: "Añadido al trabajo", jobNumErr: "Introduzca el número de trabajo.", jobClose: "Cerrar trabajo", jobOpenRow: "abierto", jobPickOffice: "En «Existencias», pulse «A trabajo» en la pieza — el número se rellena solo." }
  };
  var itemForm = document.getElementById("itemForm");
  var iName = document.getElementById("iName"), iKind = document.getElementById("iKind");
  var iJob = document.getElementById("iJob"), iMaker = document.getElementById("iMaker");
  window.fillMakerList(document.getElementById("makerList"));
  var iCell = document.getElementById("iCell"), iW = document.getElementById("iW"), iH = document.getElementById("iH");
  var iForm = document.getElementById("iForm"), iPh = document.getElementById("iPh"), iErr = document.getElementById("iErr");
  var pendingImg = "";
  var pendingMeas = null;
  var autoMode = false;   // режим «штрих-код → фото слаба»: сохраняем сами

  function itemFormLabels() {
    var L = ITEM_T[lang] || ITEM_T.ru, K = DICT[lang].kind;
    var kv = iKind.value, fv = iForm.value;
    document.getElementById("iTitle").textContent = L.title;
    document.getElementById("iNote").textContent = L.note;
    document.getElementById("iNameL").textContent = L.name;
    document.getElementById("iCodeL").textContent = L.codeL;
    document.getElementById("iKindL").textContent = L.kind;
    document.getElementById("iCellL").textContent = L.cell;
    document.getElementById("iJobL").textContent = L.jobLabel;
    document.getElementById("iMakerL").textContent = L.maker;
    document.getElementById("iBack").textContent = "← " + ({ ru: "Назад", fr: "Retour", en: "Back", es: "Volver" }[lang] || "Назад");
    document.getElementById("iWL").textContent = L.w;
    document.getElementById("iHL").textContent = L.h;
    document.getElementById("iFormL").textContent = L.form;
    document.getElementById("iPhL").textContent = L.photo;
    document.getElementById("iCancel").textContent = L.cancel;
    document.getElementById("iOk").textContent = L.ok;
    iKind.innerHTML = "";
    iForm.innerHTML = "";
    [["granite", K.granite], ["quartz", K.quartz], ["dekton", K.dekton], ["marble", K.marble], ["quartzite", K.quartzite]].forEach(function (o) { iKind.add(new Option(o[1], o[0])); });
    [["slab", L.slab], ["rest", L.rest]].forEach(function (o) { iForm.add(new Option(o[1], o[0])); });
    if (kv) iKind.value = kv;
    if (fv) iForm.value = fv;
    document.getElementById("iFind").textContent = L.find;
    document.getElementById("iScan").textContent = document.getElementById("measureBtn").textContent;
    document.getElementById("iPhBtn").textContent = PH_T[lang] ? PH_T[lang].pick : PH_T.ru.pick;
    if (!(iPh.files && iPh.files[0])) document.getElementById("iPhName").textContent = PH_T[lang] ? PH_T[lang].none : PH_T.ru.none;
    document.getElementById("iMeasure").textContent = (MEAS_BTN[lang] || MEAS_BTN.ru);
    if (window.SlabMeasure) window.SlabMeasure.setLang(lang);
    renderItemHelp();
  }
  var MEAS_BTN = { ru: "📐 Сфотографировать и измерить", fr: "📐 Photographier et mesurer", en: "📐 Take photo and measure", es: "📐 Fotografiar y medir" };
  var MEAS_FROM = { ru: "Фото из измерения", fr: "Photo de la mesure", en: "Photo from measuring", es: "Foto de la medición" };
  var PH_T = {
    ru: { pick: "Выбрать фото", none: "Фото не выбрано" },
    fr: { pick: "Choisir une photo", none: "Aucune photo" },
    en: { pick: "Choose photo", none: "No photo chosen" },
    es: { pick: "Elegir foto", none: "Sin foto" }
  };

  var HELP_T = {
    ru: { t: "Как добавить кусок", s: [
      ["Быстрее всего — через QR-код", ["Нажми <b>«Сканировать QR-код»</b> и наведи камеру на этикетку.", "Код, название, размеры и ячейка заполнятся сами. Целые слэбы заводятся только так: размер уже записан в QR-коде."]],
      ["Если заполняешь вручную", ["<b>Код с этикетки</b> — номер с наклейки, например S-077.", "<b>Название</b> — название камня, например Calacatta Gold.", "<b>Материал</b> — гранит, кварц, Dekton, мрамор или кварцит.", "<b>Ячейка</b> — место на складе, например A-01.", "<b>Ширина и высота</b> — в дюймах, можно с десятыми: 62.5. Ширина — длинная сторона.", "<b>Тип</b> — целая плита или остаток."]],
      ["Фото", ["<b>«Выбрать фото»</b> — сними кусок целиком, при хорошем свете. По фото потом легче найти кусок.", "<b>«Найти похожие»</b> — после фото покажет похожие куски, которые уже есть на складе: так не заведёшь один кусок дважды."]],
      ["Сохранение", ["Проверь размеры и нажми <b>«Сохранить»</b>. Кусок появится во вкладке «Остатки» и в каталоге.", "<b>«Отмена»</b> закрывает форму без сохранения."]]],
      tip: "📐 «Сфотографировать и измерить» — для остатков: повесь маркер на крючке на кусок, сними кусок целиком спереди, проверь контур и нажми «Готово». Ширина и высота впишутся сами, площадь и самый большой прямоугольник внутри сохранятся в карточке." },
    fr: { t: "Comment ajouter une pièce", s: [
      ["Le plus rapide : par le code QR", ["Appuyez sur <b>« Scanner le QR »</b> et visez l’étiquette.", "Le code, le nom, les dimensions et l’emplacement se remplissent tout seuls. Les plaques entières s’ajoutent seulement ainsi : leurs dimensions sont déjà dans le QR."]],
      ["Saisie manuelle", ["<b>Code de l’étiquette</b> — le numéro de l’autocollant, par ex. S-077.", "<b>Nom</b> — le nom de la pierre, par ex. Calacatta Gold.", "<b>Matériau</b> — granit, quartz, Dekton, marbre ou quartzite.", "<b>Emplacement</b> — la place dans l’entrepôt, par ex. A-01.", "<b>Largeur et hauteur</b> — en pouces, décimales permises : 62.5. La largeur est le grand côté.", "<b>Type</b> — plaque entière ou chute."]],
      ["Photo", ["<b>« Choisir une photo »</b> — photographiez toute la pièce, avec une bonne lumière. La photo aide à la retrouver.", "<b>« Chercher similaires »</b> — après la photo, montre les pièces semblables déjà en stock, pour ne pas ajouter la même pièce deux fois."]],
      ["Enregistrer", ["Vérifiez les dimensions et appuyez sur <b>« Enregistrer »</b>. La pièce apparaît dans « Stock » et dans le catalogue.", "<b>« Annuler »</b> ferme le formulaire sans enregistrer."]]],
      tip: "📐 « Photographier et mesurer » — pour les chutes : accrochez le marqueur sur la pièce, photographiez toute la pièce de face, vérifiez le contour et appuyez sur « Terminé ». La largeur et la hauteur se remplissent seules ; la surface et le plus grand rectangle intérieur sont gardés dans la fiche." },
    en: { t: "How to add a piece", s: [
      ["Fastest: scan the QR code", ["Tap <b>“Scan QR code”</b> and point the camera at the label.", "Code, name, size and cell fill in by themselves. Whole slabs are added only this way: their size is already in the QR code."]],
      ["Filling in by hand", ["<b>Label code</b> — the number on the sticker, e.g. S-077.", "<b>Name</b> — the stone name, e.g. Calacatta Gold.", "<b>Material</b> — granite, quartz, Dekton, marble or quartzite.", "<b>Cell</b> — the place in the warehouse, e.g. A-01.", "<b>Width and height</b> — in inches, decimals allowed: 62.5. Width is the long side.", "<b>Type</b> — whole slab or remnant."]],
      ["Photo", ["<b>“Choose photo”</b> — shoot the whole piece in good light. The photo makes the piece easier to find later.", "<b>“Find similar”</b> — after the photo, shows similar pieces already in stock, so you don’t add the same piece twice."]],
      ["Saving", ["Check the sizes and tap <b>“Save”</b>. The piece appears under “Stock” and in the catalog.", "<b>“Cancel”</b> closes the form without saving."]]],
      tip: "📐 “Take photo and measure” — for remnants: hang the marker on the piece, shoot the whole piece from the front, check the outline and tap “Done”. Width and height fill in by themselves; the area and the largest rectangle inside are saved on the card." },
    es: { t: "Cómo añadir una pieza", s: [
      ["Lo más rápido: escanear el código QR", ["Pulse <b>«Escanear QR»</b> y apunte la cámara a la etiqueta.", "El código, el nombre, las medidas y la celda se rellenan solos. Las placas enteras se añaden solo así: sus medidas ya están en el QR."]],
      ["Rellenar a mano", ["<b>Código de la etiqueta</b> — el número de la pegatina, p. ej. S-077.", "<b>Nombre</b> — el nombre de la piedra, p. ej. Calacatta Gold.", "<b>Material</b> — granito, cuarzo, Dekton, mármol o cuarcita.", "<b>Celda</b> — el lugar en el almacén, p. ej. A-01.", "<b>Ancho y alto</b> — en pulgadas, con decimales: 62.5. El ancho es el lado largo.", "<b>Tipo</b> — placa entera o resto."]],
      ["Foto", ["<b>«Elegir foto»</b> — fotografíe la pieza entera con buena luz. La foto ayuda a encontrarla después.", "<b>«Buscar similares»</b> — después de la foto, muestra piezas parecidas que ya están en el almacén, para no añadir la misma pieza dos veces."]],
      ["Guardar", ["Revise las medidas y pulse <b>«Guardar»</b>. La pieza aparece en «Existencias» y en el catálogo.", "<b>«Cancelar»</b> cierra el formulario sin guardar."]]],
      tip: "📐 «Fotografiar y medir» — para restos: cuelgue el marcador en la pieza, fotografíe la pieza entera de frente, revise el contorno y pulse «Listo». El ancho y el alto se rellenan solos; la superficie y el rectángulo más grande dentro se guardan en la ficha." }
  };
  function renderItemHelp() {
    var H = HELP_T[lang] || HELP_T.ru;
    var html = "<h4>" + H.t + "</h4>";
    H.s.forEach(function (sec) {
      html += "<h5>" + sec[0] + "</h5><ul>" + sec[1].map(function (li) { return "<li>" + li + "</li>"; }).join("") + "</ul>";
    });
    html += '<p class="tip">' + H.tip + "</p>";
    document.getElementById("iHelp").innerHTML = html;
  }
  window.__itemFormLabels = function () { itemFormLabels(); };
  function openItemForm() {
    iKind.innerHTML = ""; iForm.innerHTML = "";
    document.getElementById("iCode").value = "";
    iName.value = ""; iMaker.value = ""; iCell.value = ""; iJob.value = ""; iW.value = ""; iH.value = ""; iPh.value = "";
    iErr.textContent = ""; pendingImg = ""; pendingMeas = null; autoMode = false;
    document.getElementById("iCands").innerHTML = "";
    itemFormLabels();
    itemForm.hidden = false;
    // Курсор в «Название», только если в карточке ещё ничего не начали вводить (сканер штрих-кода печатает сразу)
    setTimeout(function () { if (!itemForm.contains(document.activeElement)) iName.focus(); }, 40);
  }

  // Фото сжимаем до 480 px, чтобы уложиться в память браузера
  iPh.addEventListener("change", function () {
    var f = iPh.files && iPh.files[0];
    document.getElementById("iPhName").textContent = f ? f.name : (PH_T[lang] || PH_T.ru).none;
    if (!f) { pendingImg = ""; return; }
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, 480 / Math.max(im.width, im.height));
        var c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        pendingImg = c.toDataURL("image/jpeg", 0.8);
        if (autoMode) { autoSave(); } else { recognize(pendingImg); }
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  });

  // Порог: если фото почти совпадает с сохранённым, название подставляется само
  var RECOG_T = 28;
  function pickCand(x) {
    iName.value = x.name;
    iKind.value = x.kind;
    iForm.value = formOf(x);
    iErr.textContent = "";
  }
  function showCands(res) {
    var box = document.getElementById("iCands");
    box.innerHTML = "";
    res.slice(0, 3).forEach(function (r) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cand";
      var t = document.createElement("i");
      var si = safeImg(r.item.img); if (si) t.style.backgroundImage = 'url("' + si + '")';
      b.appendChild(t);
      b.appendChild(document.createTextNode(displayName(r.item)));
      b.addEventListener("click", function () { pickCand(r.item); });
      box.appendChild(b);
    });
  }
  function recognize(src, manual) {
    var L = ITEM_T[lang] || ITEM_T.ru;
    signature(src).then(function (q) {
      return Promise.all(ITEMS.map(function (x) {
        return signature(x.img).then(function (s) { return { item: x, d: dist(q, s) }; }, function () { return null; });
      }));
    }).then(function (res) {
      res = res.filter(Boolean).sort(function (a, b) { return a.d - b.d; });
      if (!res.length) { if (manual) iErr.textContent = L.none; return; }
      showCands(res);
      if (res[0].d <= RECOG_T && !iName.value.trim()) {
        pickCand(res[0].item);
        iErr.textContent = L.known.replace("{name}", displayName(res[0].item));
      } else if (manual) {
        iErr.textContent = "";
      }
    }).catch(function () { if (manual) iErr.textContent = L.none; });
  }
  document.getElementById("iScan").addEventListener("click", function () { startLiveScan(); });
  // Измерение по фото: маркер на остатке -> габарит в поля, площадь и внутренний прямоугольник в записи
  var iMeasureFile = document.getElementById("iMeasureFile");
  document.getElementById("iMeasure").addEventListener("click", function () { iMeasureFile.value = ""; iMeasureFile.click(); });
  iMeasureFile.addEventListener("change", function () {
    var f = iMeasureFile.files && iMeasureFile.files[0];
    if (!f || !window.SlabMeasure) return;
    window.SlabMeasure.open(f, lang).then(function (res) {
      if (!res) return;
      iW.value = String(res.wIn); iH.value = String(res.hIn);
      iForm.value = "rest"; // по фото меряются только остатки; слэбы заводятся по QR
      pendingImg = res.photo;
      document.getElementById("iPhName").textContent = MEAS_FROM[lang] || MEAS_FROM.ru;
      pendingMeas = { areaFt2: res.areaFt2, innerWIn: res.innerWIn, innerHIn: res.innerHIn, polyIn: res.polyIn, markerMm: res.markerMm, v: 1 };
      if (!iName.value.trim()) recognize(pendingImg);
    });
  });
  document.getElementById("iFind").addEventListener("click", function () {
    var L = ITEM_T[lang] || ITEM_T.ru;
    if (!pendingImg) { iErr.textContent = L.needPhoto; return; }
    recognize(pendingImg, true);
  });

  // Код куска: S-001, S-002, ... Он же зашит в QR-код на карточке
  function nextCode() {
    // Номер из общего счётчика на сервере; без связи — уникальный по времени
    var c = window.SlabCloud && window.SlabCloud.takeCode();
    return c || "S-T" + Date.now().toString(36).toUpperCase();
  }

  // Фото слаба в режиме штрих-кода: сохраняем кусок сразу, размеры и ячейку можно уточнить позже
  function sizeText() {
    var W = parseFloat(iW.value), H = parseFloat(iH.value);
    return (W > 0 && H > 0) ? Math.round(W * 25.4) + " × " + Math.round(H * 25.4) : "— × —";
  }
  function autoSave() {
    var L = ITEM_T[lang] || ITEM_T.ru;
    var code = iCode.value.trim() || nextCode();
    var name = iName.value.trim() || code;
    if (ITEMS.some(function (x) { return x.code === code; })) { iErr.textContent = L.dup; return; }
    var now = new Date();
    var item = {
      name: name, kind: iKind.value, cell: iCell.value.trim() || "—", code: code, st: "ok", form: iForm.value, img: pendingImg,
      size: sizeText(), meas: pendingMeas || undefined, jobRef: iJob.value.trim() || undefined,
      maker: iMaker.value.trim() || undefined, addedAt: new Date().toISOString(), addedBy: whoAmI() || undefined,
      when: String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0")
    };
    ADDED.push(item);
    ITEMS.push(item);
    try { localStorage.setItem(ITEM_KEY, JSON.stringify(ADDED)); } catch (e) {}
    autoMode = false;
    itemForm.hidden = true;
    foundThumb.src = pendingImg;
    foundText.textContent = L.added.replace("{name}", name).replace("{code}", code);
    found.hidden = false;
    renderGrid();
  }

  function saveItem() {
    var L = ITEM_T[lang] || ITEM_T.ru;
    var name = iName.value.trim(), cell = iCell.value.trim();
    var W = parseFloat(iW.value), H = parseFloat(iH.value);
    if (!name || !cell || !(W > 0) || !(H > 0)) { iErr.textContent = L.err; return; }
    var codeNow = iCode.value.trim();
    if (codeNow && ITEMS.some(function (x) { return x.code === codeNow; })) { iErr.textContent = L.dup; return; }
    if (!codeNow) codeNow = nextCode();
    var now = new Date();
    var item = {
      name: name, kind: iKind.value, cell: cell, code: codeNow, st: "ok", form: iForm.value, img: pendingImg,
      size: Math.round(W * 25.4) + " × " + Math.round(H * 25.4), meas: pendingMeas || undefined, jobRef: iJob.value.trim() || undefined,
      maker: iMaker.value.trim() || undefined, addedAt: new Date().toISOString(), addedBy: whoAmI() || undefined,
      when: String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0")
    };
    ADDED.push(item);
    ITEMS.push(item);
    try { localStorage.setItem(ITEM_KEY, JSON.stringify(ADDED)); } catch (e) {}
    itemForm.hidden = true;
    renderGrid();
  }

  document.getElementById("add").addEventListener("click", openItemForm);
  document.getElementById("iCancel").addEventListener("click", function () { itemForm.hidden = true; });
  document.getElementById("iBack").addEventListener("click", function () { itemForm.hidden = true; });
  document.getElementById("iOk").addEventListener("click", saveItem);
  [iName, iCell, iW, iH].forEach(function (inp) {
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") saveItem(); });
  });

  /* Испанские словари объявлены выше основных объектов, поэтому присваиваем их здесь */
  ROLES.es = ES_ROLES;
  ADMIN.es = ES_ADMIN;
  VIEWS.es = ES_VIEWS;

  // Образцы из таблиц убраны: приход и журнал заполняются только работниками
  [1, 2, 3].forEach(function (i) {
    ["ru", "fr", "en", "es"].forEach(function (l) { if (VIEWS[l] && VIEWS[l][i]) VIEWS[l][i].rows = []; });
  });

  /* ---------- Разделы: Офис / Цех / Админ, сотрудники, пробный период (прототип) ---------- */
  var SECT_T = {
    ru: { office: "Офис", shop: "Цех", admin: "Админ", scan: "📷 Сканировать QR", add: "+ Добавить кусок", measure: "📐 Сфотографировать и измерить", work: "✅ Отметка работы",
          staffTitle: "Сотрудники", name: "Имя", email: "Логин", section: "Раздел", position: "Должность", shift: "Смена", tempPw: "Временный пароль (от 8 символов)",
          addBtn: "Добавить сотрудника", del: "Удалить", reset: "Сбросить пароль", resetLabel: "Новый временный пароль для {n} (от 8 символов)", resetMsg: "Новый временный пароль для {n} сохранён. Передайте его сотруднику: при входе он придумает свой.", resetOk: "Сохранить", empty: "Пока никого. Добавьте сотрудника: он войдёт по логину и временному паролю и сразу придумает свой.",
          eEmail: "Логин: латинские буквы, цифры, точка — от 2 символов.", eExists: "Такой логин уже занят. Добавьте цифру, например ivan2.", eShort: "Временный пароль — не меньше 8 символов.", eName: "Введите имя.", added: "Добавлен: {n}. Передайте ему логин и временный пароль.",
          proto: "Сотрудники входят с любого телефона или компьютера: логин и временный пароль, при первом входе они задают свой. Логин подставляется из имени — можно поправить.", eNet: "Нет связи с сервером. Попробуйте ещё раз.",
          trial: "Бесплатно: осталось {d} дн. Затем первый месяц — всего $1, потом $149 USD в месяц (первые 10 клиентов — $99 USD в месяц навсегда)", trialEnd: "14 бесплатных дней закончились", more: "Нужно больше времени", moreTip: "Продление на месяц — после 50 кусков на складе", pay: "Первый месяц за $1",
          payTitle: "14 бесплатных дней закончились", payText: "Все данные сохранены. Продолжайте работать: первый месяц — всего $1, потом $149 USD в месяц (первые 10 клиентов — $99 USD в месяц навсегда).", payNote: "Не получилось открыть оплату. Попробуйте ещё раз или напишите в поддержку.", close: "Закрыть", extended: "Пробный период продлён на месяц.", subTxt: "Подписка активна. Карта, счета и отмена — в кабинете оплаты.", manage: "Управлять подпиской", manageErr: "Не получилось открыть кабинет оплаты. Напишите в поддержку.", endTitle: "Подписка закончилась", endText: "Все данные сохранены. Чтобы продолжить, возобновите подписку: $149 USD в месяц (первые 10 клиентов — $99 USD).", endBtn: "Возобновить подписку", dueTitle: "Не получилось списать оплату", dueText: "Все данные сохранены. Обновите карту в кабинете оплаты — и работа продолжится.", dueBtn: "Обновить карту", delTxt: "Без подписки все данные компании будут удалены навсегда через {d} дн. ({date}). Оплатите подписку, чтобы их сохранить.", payDel: "Без оплаты данные будут удалены навсегда {date}." },
    fr: { office: "Bureau", shop: "Atelier", admin: "Admin", scan: "📷 Scanner le QR", add: "+ Ajouter une pièce", measure: "📐 Photographier et mesurer", work: "✅ Pointage du travail",
          staffTitle: "Employés", name: "Nom", email: "Identifiant", section: "Section", position: "Poste", shift: "Équipe", tempPw: "Mot de passe temporaire (8 car. min.)",
          addBtn: "Ajouter l’employé", del: "Supprimer", reset: "Réinitialiser", resetLabel: "Nouveau mot de passe temporaire pour {n} (8 car. min.)", resetMsg: "Nouveau mot de passe temporaire pour {n} enregistré. Donnez-le à l’employé : il choisira le sien à la connexion.", resetOk: "Enregistrer", empty: "Personne pour l’instant. Ajoutez un employé : il se connecte avec son identifiant et le mot de passe temporaire, puis choisit le sien.",
          eEmail: "Identifiant : lettres latines, chiffres, point — 2 caractères min.", eExists: "Cet identifiant est déjà pris. Ajoutez un chiffre, par ex. ivan2.", eShort: "Mot de passe temporaire : 8 caractères minimum.", eName: "Saisissez le nom.", added: "Ajouté : {n}. Donnez-lui l’identifiant et le mot de passe temporaire.",
          proto: "Les employés se connectent depuis n’importe quel téléphone ou ordinateur : identifiant et mot de passe temporaire, puis le leur à la première connexion. L’identifiant est proposé à partir du nom.", eNet: "Pas de connexion au serveur. Réessayez.",
          trial: "Gratuit : encore {d} j. Ensuite, le premier mois pour seulement 1 $, puis 149 $ US par mois (10 premiers clients : 99 $ US par mois à vie)", trialEnd: "Les 14 jours gratuits sont terminés", more: "Besoin de plus de temps", moreTip: "Prolongation d’un mois après 50 pièces en stock", pay: "Premier mois à 1 $",
          payTitle: "Les 14 jours gratuits sont terminés", payText: "Toutes vos données sont conservées. Continuez : le premier mois coûte seulement 1 $, puis 149 $ US par mois (les 10 premiers clients paient 99 $ US par mois à vie).", payNote: "Impossible d’ouvrir le paiement. Réessayez ou écrivez au soutien.", close: "Fermer", extended: "Période d’essai prolongée d’un mois.", subTxt: "Abonnement actif. Carte, factures et résiliation — dans l’espace de paiement.", manage: "Gérer l’abonnement", manageErr: "Impossible d’ouvrir l’espace de paiement. Écrivez au soutien.", endTitle: "Votre abonnement est terminé", endText: "Toutes vos données sont conservées. Pour continuer, renouvelez l’abonnement : 149 $ US par mois (10 premiers clients : 99 $ US).", endBtn: "Renouveler l’abonnement", dueTitle: "Le paiement n’a pas abouti", dueText: "Toutes vos données sont conservées. Mettez à jour votre carte dans l’espace de paiement pour continuer.", dueBtn: "Mettre à jour la carte", delTxt: "Sans abonnement, toutes les données de l’entreprise seront supprimées définitivement dans {d} jour(s) ({date}). Abonnez-vous pour les conserver.", payDel: "Sans paiement, les données seront supprimées définitivement le {date}." },
    en: { office: "Office", shop: "Shop floor", admin: "Admin", scan: "📷 Scan QR", add: "+ Add piece", measure: "📐 Take photo and measure", work: "✅ Work check-in",
          staffTitle: "Staff", name: "Name", email: "Login", section: "Section", position: "Position", shift: "Shift", tempPw: "Temporary password (8+ characters)",
          addBtn: "Add employee", del: "Delete", reset: "Reset password", resetLabel: "New temporary password for {n} (8+ characters)", resetMsg: "New temporary password for {n} saved. Give it to the employee: they choose their own at sign-in.", resetOk: "Save", empty: "Nobody yet. Add an employee: they sign in with their login and the temporary password, then choose their own.",
          eEmail: "Login: Latin letters, digits, dot — at least 2 characters.", eExists: "This login is taken. Add a digit, e.g. ivan2.", eShort: "Temporary password: at least 8 characters.", eName: "Enter the name.", added: "Added: {n}. Give them the login and temporary password.",
          proto: "Staff sign in from any phone or computer: login and temporary password, then they set their own on first sign-in. The login is suggested from the name.", eNet: "No connection to the server. Try again.",
          trial: "Free: {d} days left. Then your first month is just $1, then $149 USD a month (first 10 clients: $99 USD a month for life)", trialEnd: "Your 14 free days are over", more: "Need more time", moreTip: "One-month extension after 50 pieces in stock", pay: "First month for $1",
          payTitle: "Your 14 free days are over", payText: "All your data is kept. Keep going: your first month is just $1, then $149 USD a month (the first 10 clients pay $99 USD a month for life).", payNote: "Could not open payment. Try again or write to support.", close: "Close", extended: "Free trial extended by one month.", subTxt: "Subscription is active. Card, invoices and cancellation are in the billing portal.", manage: "Manage subscription", manageErr: "Could not open the billing portal. Write to support.", endTitle: "Your subscription has ended", endText: "All your data is kept. To keep working, renew your subscription: $149 USD a month (first 10 clients: $99 USD).", endBtn: "Renew subscription", dueTitle: "Your payment didn’t go through", dueText: "All your data is kept. Update your card in the billing portal and you can keep working.", dueBtn: "Update card", delTxt: "Without a subscription, all company data will be permanently deleted in {d} day(s) ({date}). Subscribe to keep it.", payDel: "Without payment, your data will be permanently deleted on {date}." },
    es: { office: "Oficina", shop: "Taller", admin: "Admin", scan: "📷 Escanear QR", add: "+ Añadir pieza", measure: "📐 Fotografiar y medir", work: "✅ Registro de trabajo",
          staffTitle: "Empleados", name: "Nombre", email: "Usuario", section: "Sección", position: "Puesto", shift: "Turno", tempPw: "Contraseña temporal (mín. 8 caracteres)",
          addBtn: "Añadir empleado", del: "Eliminar", reset: "Restablecer", resetLabel: "Contraseña temporal nueva para {n} (mín. 8 caracteres)", resetMsg: "Contraseña temporal nueva para {n} guardada. Désela al empleado: elegirá la suya al entrar.", resetOk: "Guardar", empty: "Todavía no hay nadie. Añada un empleado: entra con su usuario y la contraseña temporal y luego elige la suya.",
          eEmail: "Usuario: letras latinas, cifras, punto — mín. 2 caracteres.", eExists: "Ese usuario ya existe. Añada una cifra, p. ej. ivan2.", eShort: "Contraseña temporal: mínimo 8 caracteres.", eName: "Introduzca el nombre.", added: "Añadido: {n}. Dele el usuario y la contraseña temporal.",
          proto: "Los empleados entran desde cualquier teléfono u ordenador: usuario y contraseña temporal, y en el primer acceso eligen la suya. El usuario se propone a partir del nombre.", eNet: "Sin conexión con el servidor. Inténtelo de nuevo.",
          trial: "Gratis: quedan {d} días. Después, el primer mes por solo 1 $, luego 149 USD al mes (primeros 10 clientes: 99 USD al mes de por vida)", trialEnd: "Terminaron sus 14 días gratis", more: "Necesito más tiempo", moreTip: "Prórroga de un mes con 50 piezas en el almacén", pay: "Primer mes por 1 $",
          payTitle: "Terminaron sus 14 días gratis", payText: "Todos sus datos se conservan. Siga trabajando: el primer mes cuesta solo 1 $, luego 149 USD al mes (los primeros 10 clientes pagan 99 USD al mes de por vida).", payNote: "No se pudo abrir el pago. Inténtelo de nuevo o escriba a soporte.", close: "Cerrar", extended: "Periodo de prueba prorrogado un mes.", subTxt: "Suscripción activa. Tarjeta, facturas y cancelación están en el portal de pago.", manage: "Gestionar suscripción", manageErr: "No se pudo abrir el portal de pago. Escriba a soporte.", endTitle: "Su suscripción terminó", endText: "Todos sus datos se conservan. Para seguir, renueve la suscripción: 149 USD al mes (primeros 10 clientes: 99 USD).", endBtn: "Renovar suscripción", dueTitle: "No se pudo cobrar el pago", dueText: "Todos sus datos se conservan. Actualice su tarjeta en el portal de pago para seguir trabajando.", dueBtn: "Actualizar tarjeta", delTxt: "Sin suscripción, todos los datos de la empresa se eliminarán de forma permanente en {d} día(s) ({date}). Suscríbase para conservarlos.", payDel: "Sin pago, los datos se eliminarán de forma permanente el {date}." }
  };
  function ST() { return SECT_T[lang] || SECT_T.ru; }
  var staffMsg = null; // {key, n} — переводится при смене языка
  var resetFor = null;

  // Один общий QR: сотрудник наводит камеру телефона и попадает на страницу входа
  var SITE_URL = "https://slabtrail.com/";
  var SITE_QR_T = {
    ru: { title: "QR-код для входа", text: "Покажите сотруднику: он наводит камеру телефона на код и попадает на сайт. Дальше выбирает свой раздел и входит по логину и паролю.", print: "Распечатать", support: "Поддержка SlabTrail", perm: "Добавляет куски", code: "Код компании" },
    fr: { title: "Code QR pour se connecter", text: "Montrez-le à l’employé : il vise le code avec l’appareil photo du téléphone et arrive sur le site. Ensuite il choisit sa section et se connecte avec son identifiant et son mot de passe.", print: "Imprimer", support: "Assistance SlabTrail", perm: "Ajoute des pièces", code: "Code de l’entreprise" },
    en: { title: "Sign-in QR code", text: "Show it to an employee: they point the phone camera at the code and land on the site. Then they pick their section and sign in with their login and password.", print: "Print", support: "SlabTrail support", perm: "Can add pieces", code: "Company code" },
    es: { title: "Código QR para entrar", text: "Muéstrelo al empleado: apunta la cámara del teléfono al código y llega al sitio. Luego elige su sección y entra con su usuario y contraseña.", print: "Imprimir", support: "Soporte de SlabTrail", perm: "Añade piezas", code: "Código de la empresa" }
  };
  function siteQrBlock() {
    var q = SITE_QR_T[lang] || SITE_QR_T.ru;
    // В QR зашит код компании: сотрудник сканирует — телефон запоминает компанию, вводить код не надо
    var code = window.SlabAuth && window.SlabAuth.companyCode ? window.SlabAuth.companyCode() : "";
    var url = code ? SITE_URL.replace(/\/$/, "") + "/?c=" + code : SITE_URL;
    var wrap = document.createElement("div"); wrap.id = "siteQr"; wrap.className = "siteqr"; wrap.setAttribute("data-url", url);
    var img = document.createElement("div"); img.className = "qrimg";
    qrInto(img, url, 160);
    var txt = document.createElement("div"); txt.className = "siteqr-txt";
    var h = document.createElement("strong"); h.textContent = q.title; txt.appendChild(h);
    var p = document.createElement("p"); p.textContent = q.text; txt.appendChild(p);
    var a = document.createElement("p"); a.className = "siteqr-url"; a.textContent = SITE_URL.replace(/^https:\/\//, "").replace(/\/$/, ""); txt.appendChild(a);
    if (code && code !== "main") {
      var cc = document.createElement("p"); cc.className = "siteqr-code"; cc.id = "siteQrCode"; cc.textContent = q.code + ": " + code; txt.appendChild(cc);
    }
    var pr = document.createElement("button"); pr.type = "button"; pr.className = "btn sm"; pr.id = "siteQrPrint"; pr.textContent = q.print;
    pr.addEventListener("click", function () {
      var src = img.querySelector("canvas") ? img.querySelector("canvas").toDataURL() : (img.querySelector("img") || {}).src;
      if (!src) return;
      var w = window.open("", "_blank");
      if (!w) return;
      var d = w.document;
      d.title = "SlabTrail QR";
      var box2 = d.createElement("div"); box2.style.cssText = "font-family:system-ui,sans-serif;text-align:center;margin-top:40px";
      var t1 = d.createElement("h1"); t1.textContent = q.title; box2.appendChild(t1);
      var im = d.createElement("img"); im.src = src; im.style.cssText = "width:320px;height:320px;image-rendering:pixelated"; box2.appendChild(im);
      var t2 = d.createElement("p"); t2.style.fontSize = "22px"; t2.textContent = a.textContent + (code && code !== "main" ? " · " + q.code + ": " + code : ""); box2.appendChild(t2);
      d.body.appendChild(box2);
      im.onload = function () { w.print(); };
    });
    txt.appendChild(pr);
    wrap.appendChild(img); wrap.appendChild(txt);
    return wrap;
  }

  function renderStaffView(box) {
    var t = ST(), A = window.SlabAuth;
    var h = document.createElement("h2"); h.className = "view-title"; h.textContent = t.staffTitle; box.appendChild(h);
    if (window.SlabHelp) box.appendChild(window.SlabHelp.box("staff", lang));
    box.appendChild(siteQrBlock());
    var list = A.staff();
    var tbl = document.createElement("div"); tbl.className = "tbl staff-tbl";
    var cols = [t.name, t.email, t.section, t.position, t.shift];
    var head = document.createElement("div"); head.className = "tbl-row head";
    head.style.gridTemplateColumns = "repeat(5, minmax(0, 1fr)) auto";
    cols.concat([""]).forEach(function (c) { var d = document.createElement("div"); d.textContent = c; head.appendChild(d); });
    tbl.appendChild(head);
    list.forEach(function (p) {
      var r = document.createElement("div"); r.className = "tbl-row"; r.style.gridTemplateColumns = head.style.gridTemplateColumns;
      [p.name, A.displayLogin(p.email), t[p.section], p.position, p.shift].forEach(function (v, ci) {
        var d = document.createElement("div"); d.textContent = v || "—";
        d.setAttribute("data-label", cols[ci]); // на телефоне строка — карточка «подпись: значение»
        if (ci > 2 && !v) d.className = "empty";
        r.appendChild(d);
      });
      var del = document.createElement("button"); del.type = "button"; del.className = "btn sm"; del.textContent = t.del;
      del.setAttribute("data-del", p.email);
      del.addEventListener("click", function () {
        del.disabled = true;
        A.removeStaff(p.email).then(function () { staffMsg = null; resetFor = null; renderView(4); },
          function () { del.disabled = false; staffMsg = { key: "eNet", n: "" }; renderView(4); });
      });
      var rs = document.createElement("button"); rs.type = "button"; rs.className = "btn sm"; rs.textContent = t.reset;
      rs.setAttribute("data-reset", p.email);
      rs.addEventListener("click", function () { resetFor = { email: p.email, name: p.name || A.displayLogin(p.email) }; renderView(4); });
      var acts = document.createElement("div"); acts.className = "actions";
      if (p.section === "shop") {
        var pl = document.createElement("label"); pl.className = "permbox";
        var cb = document.createElement("input"); cb.type = "checkbox"; cb.setAttribute("data-perm", p.email);
        var pv = perms()[p.email]; cb.checked = !!(pv && pv.add);
        cb.addEventListener("change", function () { setPerm(p.email, cb.checked); });
        var ps = document.createElement("span"); ps.textContent = (SITE_QR_T[lang] || SITE_QR_T.ru).perm;
        pl.appendChild(cb); pl.appendChild(ps); acts.appendChild(pl);
      }
      acts.appendChild(rs); acts.appendChild(del);
      r.appendChild(acts); tbl.appendChild(r);
    });
    box.appendChild(tbl);
    if (resetFor) {
      var rf = document.createElement("div"); rf.className = "staffform"; rf.id = "resetBox";
      var rl = document.createElement("label"); var rsp = document.createElement("span"); rsp.textContent = t.resetLabel.replace("{n}", resetFor.name); rl.appendChild(rsp);
      var ri = document.createElement("input"); ri.type = "text"; ri.id = "resetPw"; ri.autocomplete = "off"; rl.appendChild(ri); rf.appendChild(rl);
      var rok = document.createElement("button"); rok.type = "button"; rok.className = "btn gold"; rok.id = "resetOk"; rok.textContent = t.resetOk; rf.appendChild(rok);
      var rmsg = document.createElement("p"); rmsg.className = "mnote"; rf.appendChild(rmsg);
      rok.addEventListener("click", function () {
        rok.disabled = true;
        var who = resetFor;
        A.resetTempPw(who.email, ri.value).then(function () { staffMsg = { key: "resetMsg", n: who.name }; resetFor = null; renderView(4); },
          function (err) { rok.disabled = false; rmsg.textContent = err.message === "short" ? t.eShort : t.eNet; });
      });
      box.appendChild(rf);
    }
    if (!list.length) { var e = document.createElement("p"); e.className = "mnote"; e.textContent = t.empty; box.appendChild(e); }
    var f = document.createElement("form"); f.id = "staffForm"; f.className = "staffform"; f.autocomplete = "off";
    function fld(id, label, el) {
      var l = document.createElement("label"); var sp = document.createElement("span"); sp.textContent = label; l.appendChild(sp);
      el.id = id; l.appendChild(el); f.appendChild(l); return el;
    }
    function inp(type) { var x = document.createElement("input"); x.type = type; return x; }
    var sfName = fld("sfName", t.name, inp("text"));
    var sfLogin = fld("sfEmail", t.email, inp("text"));
    sfLogin.autocapitalize = "none"; sfLogin.spellcheck = false;
    // Логин подставляется из имени, пока админ не поправил его сам
    var loginTouched = false;
    sfLogin.addEventListener("input", function () { loginTouched = !!sfLogin.value; });
    sfName.addEventListener("input", function () { if (!loginTouched) sfLogin.value = A.toLogin(sfName.value); });
    var sel = document.createElement("select");
    [["shop", t.shop], ["office", t.office]].forEach(function (o) { sel.add(new Option(o[1], o[0])); });
    fld("sfSection", t.section, sel);
    fld("sfPosition", t.position, inp("text"));
    fld("sfShift", t.shift, inp("text"));
    var pw = fld("sfPw", t.tempPw, inp("text")); pw.autocomplete = "off";
    var add = document.createElement("button"); add.type = "submit"; add.className = "btn gold"; add.id = "sfAdd"; add.textContent = t.addBtn; f.appendChild(add);
    var msg = document.createElement("p"); msg.className = "mnote"; msg.id = "sfMsg"; msg.textContent = staffMsg ? t[staffMsg.key].replace("{n}", staffMsg.n) : ""; f.appendChild(msg);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = function (id) { return document.getElementById(id).value; };
      if (!v("sfName").trim()) { msg.textContent = t.eName; return; }
      add.disabled = true;
      A.addStaff({ name: v("sfName"), login: v("sfEmail"), section: v("sfSection"), position: v("sfPosition"), shift: v("sfShift"), tempPw: v("sfPw") }).then(function () {
        staffMsg = { key: "added", n: v("sfName").trim() }; renderView(4);
      }, function (err) {
        add.disabled = false;
        msg.textContent = err.message === "exists" ? t.eExists : err.message === "short" ? t.eShort : err.message === "email" ? t.eEmail : t.eNet;
      });
    });
    box.appendChild(f);
    var note = document.createElement("p"); note.className = "sample"; note.textContent = t.proto; box.appendChild(note);
    // Поддержка видна только админу: писать разработчику будет он, а не каждый сотрудник
    var sq = SITE_QR_T[lang] || SITE_QR_T.ru;
    var sup = document.createElement("a"); sup.id = "supportLink"; sup.className = "btn sm supportlink"; sup.href = "mailto:support@slabtrail.com";
    sup.textContent = "✉ " + sq.support + ": support@slabtrail.com"; box.appendChild(sup);
  }

  // Пробный период: 14 дней бесплатно с первого входа, затем первый месяц за $1 (оплата — со Stripe).
  // Тариф компании (trial / free / paid) хранится в таблице companies, менять его может только владелец сервиса;
  // free и paid — без пробного периода и без блокировки.
  var TRIAL_START = "granite.trialStart", TRIAL_EXT = "granite.trialExt", TRIAL_DAYS = 14, DAY = 86400000, payShown = false;
  function companyPlan() { try { return localStorage.getItem("granite.plan") || "trial"; } catch (e) { return "trial"; } }
  // Статус подписки с сервера: canceled — подписка была и закончилась (без «$1» второй раз), past_due — не прошла оплата
  function companyStatus() { try { return localStorage.getItem("granite.coStatus") || "trial"; } catch (e) { return "trial"; } }
  function trialDaysLeft() {
    if (companyPlan() !== "trial") return Infinity;
    // Начало пробного периода — с сервера (companies.trial_start, из браузера не меняется); пока не пришло — старая локальная дата
    var st = 0; try { st = parseInt(localStorage.getItem("granite.trialSrv"), 10) || 0; } catch (e) {}
    if (!st) { try { st = parseInt(localStorage.getItem(TRIAL_START), 10) || 0; } catch (e) {} }
    if (!st) { st = Date.now(); try { localStorage.setItem(TRIAL_START, String(st)); } catch (e) {} }
    return Math.max(0, Math.ceil((st + TRIAL_DAYS * DAY - Date.now()) / DAY));
  }
  function renderTrial() {
    var bar = document.getElementById("trialBar");
    var t = ST(), d = trialDaysLeft(), ext = false;
    // Подписка закончилась или не прошла оплата — запись закрыта сервером, показываем это сразу, даже внутри 14 дней
    var cst = companyStatus(), over = cst === "canceled" ? "end" : cst === "past_due" ? "due" : "";
    if (over && d !== Infinity) d = 0;
    document.documentElement.classList.toggle("trial-over", d <= 0); // «только просмотр» во всех разделах
    // Платящая компания: строка подписки с кнопкой кабинета Stripe (только админ)
    var paid = SECTION === "admin" && companyPlan() === "paid";
    document.getElementById("subBar").hidden = !paid;
    if (paid) { document.getElementById("subTxt").textContent = t.subTxt; document.getElementById("manageSub").textContent = t.manage; }
    // Строка пробного периода и окно оплаты — только у админа; блокировка «только просмотр» остаётся везде
    // Дата автоудаления (companies.delete_after): красная строка у админа, когда работа уже закрыта
    var delAt = 0; try { delAt = parseInt(localStorage.getItem("granite.deleteAt"), 10) || 0; } catch (e) {}
    var delBar = document.getElementById("delBar"), delOn = SECTION === "admin" && d !== Infinity && d <= 0 && delAt > 0;
    var delDate = delAt ? new Date(delAt).toLocaleDateString(lang === "ru" ? "ru-RU" : lang === "fr" ? "fr-CA" : lang === "es" ? "es-ES" : "en-CA", { day: "numeric", month: "long", year: "numeric" }) : "";
    delBar.hidden = !delOn;
    if (delOn) delBar.textContent = t.delTxt.replace("{d}", Math.max(1, Math.ceil((delAt - Date.now()) / DAY))).replace("{date}", delDate);
    if (SECTION !== "admin" || d === Infinity) { bar.hidden = true; if (d === Infinity) document.getElementById("payScreen").hidden = true; return; }
    if (d <= 0 && !payShown) { payShown = true; document.getElementById("payScreen").hidden = false; }
    try { ext = localStorage.getItem(TRIAL_EXT) === "1"; } catch (e) {}
    bar.hidden = false;
    document.getElementById("trialTxt").textContent = over ? t[over + "Title"] : d > 0 ? t.trial.replace("{d}", d) : t.trialEnd;
    var more = document.getElementById("trialMore");
    more.textContent = t.more; more.title = t.moreTip;
    more.hidden = true; // продление «+месяц за 50 кусков» заменено предложением «первый месяц за $1»
    document.getElementById("trialPay").textContent = over ? t[over + "Btn"] : t.pay;
    document.documentElement.classList.toggle("trial-over", d <= 0);
    document.getElementById("payTitle").textContent = over ? t[over + "Title"] : t.payTitle;
    document.getElementById("payText").textContent = (over ? t[over + "Text"] : t.payText) + (delOn ? " " + t.payDel.replace("{date}", delDate) : "");
    document.getElementById("payBtn").textContent = over ? t[over + "Btn"] : t.pay;
    document.getElementById("payClose").textContent = t.close;
    document.getElementById("payNote").textContent = payNoteOn ? t.payNote : "";
  }
  document.getElementById("trialMore").addEventListener("click", function () {
    try { localStorage.setItem(TRIAL_EXT, "1"); } catch (e) {}
    renderTrial();
    document.getElementById("trialTxt").textContent += " · " + ST().extended;
  });
  document.getElementById("trialPay").addEventListener("click", function () {
    payNoteOn = false; document.getElementById("payNote").textContent = ""; document.getElementById("payScreen").hidden = false;
  });
  var payNoteOn = false;
  // Серверные функции Stripe: оплата и кабинет. Ошибка — текст под кнопкой, без перехода.
  function billingCall(name) {
    var b = window.SlabCloud && window.SlabCloud.backend();
    if (!b || !b.callFunction) return Promise.reject(new Error("offline"));
    return b.callFunction(name);
  }
  document.getElementById("payBtn").addEventListener("click", function () {
    var btn = this; btn.disabled = true;
    billingCall("stripe-checkout").then(function (j) { location.href = j.url; }).catch(function (err) {
      // Подписка уже активна — показываем кабинет оплаты вместо новой подписки
      if (err && err.message === "already active") return openPortal(btn);
      btn.disabled = false; payNoteOn = true; document.getElementById("payNote").textContent = ST().payNote;
    });
  });
  function openPortal(btn) {
    billingCall("stripe-portal").then(function (j) { location.href = j.url; }).catch(function () {
      if (btn) btn.disabled = false;
      document.getElementById("subTxt").textContent = ST().manageErr;
      document.getElementById("subBar").hidden = false;
    });
  }
  document.getElementById("manageSub").addEventListener("click", function () {
    var btn = this; btn.disabled = true; openPortal(btn);
  });
  // Возврат со страницы оплаты Stripe: вебхук обновляет тариф в базе с небольшой задержкой — перечитаем данные
  if (/[?&]billing=ok\b/.test(location.search)) {
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    setTimeout(function () { location.reload(); }, 4000);
  }
  document.getElementById("payClose").addEventListener("click", function () { document.getElementById("payScreen").hidden = true; });

  /* ---------- Цех: свои счётчики и список работ; «Добавить кусок» — только с галочкой от админа ---------- */
  var PERMS_KEY = "granite.perms";
  function perms() { try { var v = JSON.parse(localStorage.getItem(PERMS_KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } }
  function setPerm(email, add) {
    var v = perms(); v[email] = Object.assign({}, v[email] || {}, { add: !!add });
    try { localStorage.setItem(PERMS_KEY, JSON.stringify(v)); } catch (e) {}
  }
  function meSes() { return (window.SlabAuth && window.SlabAuth.session()) || {}; }
  function shopWorker() { var s = meSes(); return SECTION === "shop" && !s.admin; }
  function canAddPieces() { if (!shopWorker()) return true; var v = perms()[meSes().email]; return !!(v && v.add); }
  var WK_T = {
    ru: { live: "Сейчас в работе", today: "Закончено сегодня", total: "Всего закончено", list: "Мои работы", none: "Пока нет отметок. Нажмите «✅ Отметка работы».", going: "идёт" },
    fr: { live: "En cours", today: "Terminés aujourd’hui", total: "Terminés au total", list: "Mes travaux", none: "Aucun pointage. Touchez « ✅ Pointage du travail ».", going: "depuis" },
    en: { live: "In progress", today: "Finished today", total: "Finished in total", list: "My jobs", none: "No check-ins yet. Tap “✅ Work check-in”.", going: "for" },
    es: { live: "En curso", today: "Terminados hoy", total: "Terminados en total", list: "Mis trabajos", none: "Todavía no hay registros. Pulse «✅ Registro de trabajo».", going: "desde hace" }
  };
  function renderWorkerHome() {
    var W = WK_T[lang] || WK_T.ru, S = window.SlabStages, me = meSes();
    var log = []; try { log = JSON.parse(localStorage.getItem("granite.log") || "[]"); } catch (e) {}
    var mine = S.spans(log).filter(function (x) { return x.email ? x.email === me.email : x.who === (me.name || me.email); });
    var live = mine.filter(function (x) { return !x.end; }), done = mine.filter(function (x) { return x.end; });
    var today = new Date().toDateString();
    var doneToday = done.filter(function (x) { return new Date(x.end).toDateString() === today; });
    var kpis = document.getElementById("kpis"); kpis.innerHTML = "";
    [[live.length, W.live, "warn"], [doneToday.length, W.today, ""], [done.length, W.total, ""]].forEach(function (k) {
      var d = document.createElement("div"); d.className = "kpi " + k[2];
      var b = document.createElement("b"); b.textContent = k[0]; var sp = document.createElement("span"); sp.textContent = k[1];
      d.appendChild(b); d.appendChild(sp); kpis.appendChild(d);
    });
    var box = document.getElementById("myJobs");
    if (!box) { box = document.createElement("section"); box.id = "myJobs"; box.className = "myjobs"; document.getElementById("shopBar").insertAdjacentElement("afterend", box); }
    box.innerHTML = "";
    var h = document.createElement("h3"); h.textContent = W.list; box.appendChild(h);
    var locale = lang === "ru" ? "ru-RU" : lang === "fr" ? "fr-CA" : lang === "es" ? "es-ES" : "en-CA";
    var rows = live.slice().reverse().concat(done.slice().reverse().slice(0, 30));
    if (!rows.length) { var e = document.createElement("p"); e.className = "mnote"; e.textContent = W.none; box.appendChild(e); }
    var ul = document.createElement("ul"); box.appendChild(ul);
    rows.forEach(function (x) {
      var li = document.createElement("li"); if (!x.end) li.className = "on";
      var a = document.createElement("span"); a.textContent = "№ " + x.job + " · " + S.name(x.stage, lang);
      var b = document.createElement("span");
      b.textContent = x.end ? new Date(x.end).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " · " + S.dur(x.ms, lang)
                            : W.going + " " + S.dur(x.ms, lang);
      li.appendChild(a); li.appendChild(b); ul.appendChild(li);
    });
  }
  function renderHelpBox() {
    var sh = document.getElementById("stockHelp");
    var key = SECTION === "shop" ? (document.documentElement.classList.contains("no-stock") ? "shopwork" : "shop") : "stock";
    if (sh && window.SlabHelp) { var wasOpen = sh.firstChild && sh.firstChild.open; sh.innerHTML = ""; var hb = window.SlabHelp.box(key, lang); if (wasOpen !== undefined && sh.dataset.done) hb.open = wasOpen; sh.dataset.done = "1"; sh.appendChild(hb); }
  }
  function applyShopRights() {
    var ok = canAddPieces();
    // Работнику без галочки склад не нужен: прячем фильтры, поиск и список кусков
    var was = document.documentElement.classList.contains("no-stock");
    document.documentElement.classList.toggle("no-stock", !ok);
    if (was !== !ok) renderHelpBox();
    document.getElementById("shopAdd").hidden = !ok;
    document.getElementById("shopScan").hidden = !ok;
  }

  function sectionLabels() {
    var t = ST(), ses = window.SlabAuth.session() || {};
    document.getElementById("who").textContent = (ses.name ? ses.name + " · " : "") + t[SECTION];
    var nav = document.getElementById("secNav");
    nav.hidden = !ses.admin;
    [["secOffice", "office"], ["secShop", "shop"], ["secAdmin", "admin"]].forEach(function (x) {
      var a = document.getElementById(x[0]); a.textContent = t[x[1]];
      if (x[1] === SECTION) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (ses.admin) document.getElementById("who").textContent = "";
    document.getElementById("shopScan").textContent = t.scan;
    document.getElementById("shopAdd").textContent = t.add;
    document.getElementById("shopMeasure").textContent = t.measure;
    document.getElementById("shopWork").textContent = t.work;
    applyShopRights();
    renderTrial();
  }
  document.getElementById("shopScan").addEventListener("click", function () { startLiveScan(); });
  document.getElementById("shopAdd").addEventListener("click", function () { document.getElementById("add").click(); });
  document.getElementById("shopMeasure").addEventListener("click", function () {
    document.getElementById("add").click();
    document.getElementById("iMeasure").click();
  });
  document.getElementById("logoutBtn").addEventListener("click", function () { window.SlabAuth.logout(); });
  if (SECTION === "admin") { setAdminLook(true); }
  renderStatic();
  renderGrid();
  if (SECTION === "admin") setTab(4);

  // Свежие данные с сервера (свои после входа или чужие изменения): перечитать копию и перерисовать
  window.addEventListener("slab:data", function () {
    try { ADDED = JSON.parse(localStorage.getItem(ITEM_KEY) || "[]"); } catch (e) { ADDED = []; }
    ITEMS = ADDED.slice();
    if (matches) matches = matches.map(function (m) { return ITEMS.filter(function (y) { return y.code && y.code === m.code; })[0]; }).filter(Boolean);
    var ed = loadEdits();
    editState.removed = ed.removed || {};
    editState.extra[4] = loadStaff();
    editState.extra[5] = ed.catalog || [];
    renderGrid();
    if (currentTab > 0) renderView(currentTab);
    renderCompanyBox();
    if (shopWorker()) renderWorkerHome();
    applyShopRights();
    renderTrial();
  });
  if (window.SlabCloud) window.SlabCloud.start().catch(function () {});
})();
