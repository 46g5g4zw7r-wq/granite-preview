// Отметка работы — только для цеха (и админа). Вход теперь на главной.
(function () {
  if (!window.SlabAuth || !window.SlabAuth.can("shop")) { document.documentElement.style.display = "none"; location.replace("index.html"); }
})();
