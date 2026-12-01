/* Кнопка «← Назад» на служебных страницах (наклейки, маркер): ведёт в свой раздел приложения или на главную */
(function () {
  "use strict";
  var WORD = { ru: "Назад", fr: "Retour", en: "Back", es: "Volver" };
  function lang() { try { return localStorage.getItem("granite.lang") || "ru"; } catch (e) { return "ru"; } }
  function target() {
    // пришли из приложения в этой вкладке — туда же (админ мог открыть Офис или Цех)
    try {
      var r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.origin === location.origin && /\/app\.html$/.test(r.pathname) && /^\?s=(office|shop|admin)$/.test(r.search)) return "app.html" + r.search;
    } catch (e) {}
    try {
      var s = JSON.parse(sessionStorage.getItem("granite.session") || localStorage.getItem("granite.session") || "null");
      if (s && /^(office|shop|admin)$/.test(s.section)) return "app.html?s=" + s.section;
    } catch (e) {}
    return "index.html";
  }
  function add() {
    var a = document.createElement("a");
    a.id = "backBtn"; a.className = "backbtn"; a.href = target();
    a.textContent = "← " + (WORD[lang()] || WORD.ru);
    var st = document.createElement("style");
    st.textContent = ".backbtn{display:inline-block;margin:0 0 12px;padding:8px 14px;border:1px solid #cfc8bb;border-radius:999px;color:#5a4a2a;text-decoration:none;font-weight:600;background:#fff}" +
      ".backbtn:hover{border-color:#a8873e}@media print{.backbtn{display:none!important}}";
    document.head.appendChild(st);
    var wrap = document.querySelector(".wrap") || document.body;
    wrap.insertBefore(a, wrap.firstChild);
    // язык меняется на странице маркера — подпись следом
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-lang]");
      if (b) a.textContent = "← " + (WORD[b.getAttribute("data-lang")] || WORD.ru);
    }, true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
})();
