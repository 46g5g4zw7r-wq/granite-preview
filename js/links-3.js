(function () {
  var T = {
    en: { title: "SlabTrail", sub: "Granite and Quartz Inventory", open: "Open the app", worker: "Worker check-in", print: "Print the marker", foot: "Links open without signing in. Stone photos are not uploaded yet." },
    ru: { title: "Склад камня", sub: "Учёт гранита и кварца", open: "Открыть сайт", worker: "Вход для работника", print: "Распечатать маркер", foot: "Ссылки открываются без входа в аккаунт. Фото плит пока не загружены." },
    fr: { title: "Entrepôt de pierre", sub: "Inventaire granit et quartz", open: "Ouvrir l’application", worker: "Pointage employé", print: "Imprimer le marqueur", foot: "Les liens s’ouvrent sans connexion. Les photos des plaques ne sont pas encore ajoutées." },
    es: { title: "Almacén de piedra", sub: "Inventario de granito y cuarzo", open: "Abrir la aplicación", worker: "Registro de trabajador", print: "Imprimir el marcador", foot: "Los enlaces se abren sin iniciar sesión. Las fotos de las piezas aún no están subidas." }
  };
  var lang = "en";
  function render() {
    var t = T[lang];
    document.documentElement.lang = lang;
    document.getElementById("title").textContent = t.title;
    document.getElementById("sub").textContent = t.sub;
    document.getElementById("openSite").textContent = t.open;
    document.getElementById("worker").textContent = t.worker;
    document.getElementById("print").textContent = t.print;
    document.getElementById("foot").textContent = t.foot;
    Array.prototype.forEach.call(document.querySelectorAll("#langs button"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("#langs button"), function (b) {
    b.addEventListener("click", function () { lang = b.getAttribute("data-lang"); render(); });
  });
  render();
})();
