(function () {
  "use strict";
  var S = window.SlabStages;
  var DICT = {
    ru: { title: "Отметка работы", back: "← В цех", stage: "Ваша работа", noRole: "Работа", job: "Номер работы", scan: "📷 Сканировать QR с бумаги работы",
          start: "▶ Начать", stop: "■ Закончить", needJob: "Введите или отсканируйте номер работы.", started: "Начато", finished: "Закончено",
          notStarted: "Этот этап по этой работе вы ещё не начинали.", already: "Уже идёт: вы начали этот этап по этой работе.",
          noQr: "QR не прочитан. Сфотографируйте ближе или введите номер вручную.", live: "Сейчас в работе", liveNone: "Нет начатых работ",
          mine: "Ваши отметки", none: "Пока нет отметок", for: "идёт",
          helpT: "Как отмечать работу", help: ["Ваша работа уже указана — её вписал администратор. Выбирать ничего не нужно.", "Введите номер работы или сфотографируйте QR на бумаге работы.",
          "Нажмите «Начать», когда берёте работу, и «Закончить», когда отдали дальше.", "Начатые работы видны ниже — их можно закончить одной кнопкой.",
          "Администратор видит, кто и сколько времени делал каждый этап."] },
    fr: { title: "Pointage du travail", back: "← Atelier", stage: "Votre poste", noRole: "Travail", job: "Numéro du travail", scan: "📷 Scanner le QR de la feuille",
          start: "▶ Commencer", stop: "■ Terminer", needJob: "Saisissez ou scannez le numéro du travail.", started: "Commencé", finished: "Terminé",
          notStarted: "Vous n’avez pas commencé cette étape pour ce travail.", already: "Déjà en cours : vous avez commencé cette étape.",
          noQr: "QR non lu. Rapprochez-vous ou saisissez le numéro.", live: "En cours", liveNone: "Aucun travail en cours",
          mine: "Vos pointages", none: "Aucun pointage", for: "depuis",
          helpT: "Comment pointer", help: ["Votre poste est déjà indiqué par l’administrateur. Rien à choisir.", "Saisissez le numéro du travail ou photographiez le QR de la feuille.",
          "« Commencer » quand vous prenez le travail, « Terminer » quand vous le passez.", "Les travaux en cours sont listés plus bas.",
          "L’administrateur voit qui a fait chaque étape et combien de temps."] },
    en: { title: "Work check-in", back: "← Shop floor", stage: "Your job", noRole: "Work", job: "Job number", scan: "📷 Scan the QR on the job sheet",
          start: "▶ Start", stop: "■ Finish", needJob: "Enter or scan the job number.", started: "Started", finished: "Finished",
          notStarted: "You have not started this stage for this job.", already: "Already running: you started this stage for this job.",
          noQr: "QR not read. Move closer or type the number.", live: "In progress", liveNone: "Nothing in progress",
          mine: "Your check-ins", none: "No check-ins yet", for: "for",
          helpT: "How to check in", help: ["Your job is already set by the admin. Nothing to pick.", "Type the job number or photograph the QR on the job sheet.",
          "Press Start when you take the job and Finish when you hand it on.", "Jobs you started are listed below with a Finish button.",
          "The admin sees who did each stage and how long it took."] },
    es: { title: "Registro de trabajo", back: "← Taller", stage: "Su puesto", noRole: "Trabajo", job: "Número de trabajo", scan: "📷 Escanear el QR de la hoja",
          start: "▶ Empezar", stop: "■ Terminar", needJob: "Introduzca o escanee el número de trabajo.", started: "Empezado", finished: "Terminado",
          notStarted: "No ha empezado esta etapa para este trabajo.", already: "Ya en curso: empezó esta etapa para este trabajo.",
          noQr: "No se leyó el QR. Acérquese o escriba el número.", live: "En curso", liveNone: "Nada en curso",
          mine: "Sus registros", none: "Todavía no hay registros", for: "desde hace",
          helpT: "Cómo registrar", help: ["Su puesto ya lo indicó el administrador. No hay que elegir nada.", "Escriba el número de trabajo o fotografíe el QR de la hoja.",
          "Pulse Empezar al tomar el trabajo y Terminar al pasarlo.", "Los trabajos empezados aparecen abajo con un botón Terminar.",
          "El administrador ve quién hizo cada etapa y cuánto tardó."] }
  };
  var LOG_KEY = "granite.log";
  var lang = "ru";
  try { var sl = localStorage.getItem("granite.lang"); if (DICT[sl]) lang = sl; } catch (e) {}
  var ses = window.SlabAuth && window.SlabAuth.session();
  if (!ses) { location.replace("index.html"); return; }
  var me = { name: ses.name || ses.email || "Admin", role: ses.position || "", email: ses.email || "" };
  var $ = function (id) { return document.getElementById(id); };

  function log() { try { return JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); } catch (e) { return []; } }
  function fmt(ms) {
    var locale = lang === "ru" ? "ru-RU" : lang === "fr" ? "fr-CA" : lang === "es" ? "es-ES" : "en-CA";
    return new Date(ms).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }
  function mySpans() { return S.spans(log()).filter(function (s) { return (s.email || s.who) === (me.email || me.name); }); }
  function add(ev, job, stage) {
    var list = log();
    list.push({ time: new Date().toISOString(), name: me.name, role: me.role, email: me.email, job: job, stage: stage, ev: ev });
    try { localStorage.setItem(LOG_KEY, JSON.stringify(list)); } catch (e) { $("err").textContent = "!"; return false; }
    return true;
  }
  function render() {
    var T = DICT[lang];
    document.documentElement.lang = lang;
    $("title").textContent = T.title; $("backBtn").textContent = T.back;
    $("wName").textContent = me.name; $("wRole").textContent = me.role;
    $("stageLbl").textContent = T.stage; $("jobLbl").textContent = T.job; $("scanBtn").textContent = T.scan;
    $("startBtn").textContent = T.start; $("stopBtn").textContent = T.stop;
    $("liveTitle").textContent = T.live; $("mineTitle").textContent = T.mine;
    $("helpTitle").textContent = T.helpT;
    $("helpList").innerHTML = ""; T.help.forEach(function (h) { var li = document.createElement("li"); li.textContent = h; $("helpList").appendChild(li); });
    $("myStage").textContent = myStage();
    Array.prototype.forEach.call(document.querySelectorAll(".lang button"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    var spans = mySpans();
    var live = spans.filter(function (s) { return !s.end; }).reverse();
    $("liveList").innerHTML = "";
    live.forEach(function (s) {
      var li = document.createElement("li");
      var a = document.createElement("span"); a.textContent = "№ " + s.job + " · " + S.name(s.stage, lang) + " · " + T.for + " " + S.dur(s.ms, lang);
      var b = document.createElement("button"); b.type = "button"; b.className = "stopsm"; b.textContent = T.stop;
      b.addEventListener("click", function () { finish(s.job, s.stage); });
      li.appendChild(a); li.appendChild(b); $("liveList").appendChild(li);
    });
    $("liveEmpty").textContent = live.length ? "" : T.liveNone; $("liveEmpty").hidden = !!live.length;
    var done = spans.filter(function (s) { return s.end; }).slice(-8).reverse();
    $("list").innerHTML = "";
    done.forEach(function (s) {
      var li = document.createElement("li");
      var a = document.createElement("span"); a.textContent = "№ " + s.job + " · " + S.name(s.stage, lang) + " · " + S.dur(s.ms, lang);
      var t = document.createElement("span"); t.textContent = fmt(s.end);
      li.appendChild(a); li.appendChild(t); $("list").appendChild(li);
    });
    $("empty").textContent = done.length ? "" : T.none; $("empty").hidden = !!done.length;
  }
  function say(ok, text) { $("err").textContent = ok ? "" : text; $("done").hidden = !ok; if (ok) $("done").textContent = text; }
  // Этап = должность, которую админ вписал сотруднику; выбирать ничего не нужно
  function myStage() { return String(me.role || "").trim() || DICT[lang].noRole; }
  function start() {
    var T = DICT[lang], job = $("job").value.trim(), st = myStage();
    if (!job) return say(false, T.needJob);
    if (mySpans().some(function (s) { return !s.end && s.job === job && s.stage === st; })) return say(false, T.already);
    if (add("start", job, st)) { say(true, T.started + ": № " + job + " · " + S.name(st, lang)); render(); }
  }
  function finish(job, st) {
    var T = DICT[lang];
    if (!mySpans().some(function (s) { return !s.end && s.job === job && s.stage === st; })) return say(false, T.notStarted);
    if (add("finish", job, st)) { say(true, T.finished + ": № " + job + " · " + S.name(st, lang)); render(); }
  }
  $("startBtn").addEventListener("click", start);
  $("stopBtn").addEventListener("click", function () {
    var job = $("job").value.trim();
    if (!job) return say(false, DICT[lang].needJob);
    finish(job, myStage());
  });
  // QR с бумаги работы: в нём номер работы (или наклейка куска «номер|…|…|…|работа»)
  $("scanBtn").addEventListener("click", function () { $("err").textContent = ""; $("photo").click(); });
  $("photo").addEventListener("change", function () {
    var f = $("photo").files && $("photo").files[0]; $("photo").value = "";
    if (!f) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      var k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      var g = c.getContext("2d"); g.drawImage(img, 0, 0, c.width, c.height);
      var r = typeof jsQR === "function" ? jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height) : null;
      URL.revokeObjectURL(url);
      var txt = r && r.data ? String(r.data).trim() : "";
      if (!txt) return say(false, DICT[lang].noQr);
      var parts = txt.split("|");
      $("job").value = parts.length >= 5 && parts[4] ? parts[4].trim() : parts[0].replace(/^(job|работа)[:\s]*/i, "").trim();
    };
    img.onerror = function () { URL.revokeObjectURL(url); say(false, DICT[lang].noQr); };
    img.src = url;
  });
  Array.prototype.forEach.call(document.querySelectorAll(".lang button"), function (b) {
    b.addEventListener("click", function () {
      lang = b.getAttribute("data-lang");
      try { localStorage.setItem("granite.lang", lang); } catch (e) {}
      $("done").hidden = true; render();
    });
  });
  render();
  setInterval(render, 30000);
  window.__workStart = start; // для тестов
  window.addEventListener("slab:data", render);
  if (window.SlabCloud) window.SlabCloud.start().catch(function () {});
})();
