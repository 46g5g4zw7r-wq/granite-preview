// Раздел из адреса: app.html?s=office|shop|admin. Без входа в этот раздел — на главную.
(function () {
  var s = new URLSearchParams(location.search).get("s") || "";
  if (!window.SlabAuth || !window.SlabAuth.can(s)) { document.documentElement.style.display = "none"; location.replace("index.html"); return; }
  document.documentElement.classList.add("sec-" + s);
  document.documentElement.setAttribute("data-section", s);
})();
