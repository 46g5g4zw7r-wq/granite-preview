(function () {
  var T = {
    ru: { title: "Калибровочный маркер", steps: [
      "Распечатай на A4 в масштабе 100%: в настройках печати выбери «Реальный размер», а не «По размеру страницы».",
      "Измерь линейкой сторону чёрного квадрата и впиши число ниже. Принтер иногда растягивает страницу: тогда квадрат не 100 мм, и это нормально — приложение посчитает по твоему числу.",
      "Наклей маркер на жёсткий картон или пенопласт, чтобы не было складок.",
      "К верхнему краю картонки приделай крючок (проволока или скрепка), чтобы маркер можно было повесить на край куска.",
      "Повесь маркер на верхний или боковой край остатка: картонка должна плотно прилегать к лицевой стороне камня и не закрывать край куска.",
      "Отойди и сними весь кусок целиком спереди, без бликов на маркере. Потом в форме «Новый кусок» нажми «Сфотографировать и измерить»."],
      scale: "Чёрный квадрат печатается стороной 100 мм. Проверь линейкой и впиши, сколько получилось.",
      mmLabel: "Сторона чёрного квадрата по линейке, мм", mmSave: "Сохранить", mmOk: "Сохранено: {mm} мм. Приложение будет считать по этому размеру.", mmBad: "Введи число от 20 до 400.",
      print: "Напечатать", foot: "Печатается только маркер. Кнопки и поле размера на лист не попадут." },
    fr: { title: "Marqueur d’étalonnage", steps: [
      "Imprimez sur A4 à l’échelle 100 % : choisissez « Taille réelle », et non « Ajuster à la page ».",
      "Mesurez à la règle le côté du carré noir et saisissez-le ci-dessous. L’imprimante agrandit parfois la page : le carré ne fait alors pas 100 mm, ce n’est pas grave — l’application utilisera votre mesure.",
      "Collez le marqueur sur un carton rigide ou de la mousse, sans plis.",
      "Fixez un crochet en haut du carton (fil de fer ou trombone) pour pouvoir l’accrocher au bord de la pièce.",
      "Accrochez le marqueur au bord supérieur ou latéral de la chute : le carton doit être bien plaqué contre la face de la pierre, sans cacher le bord de la pièce.",
      "Reculez et photographiez toute la pièce de face, sans reflet sur le marqueur. Puis, dans « Nouvelle pièce », appuyez sur « Photographier et mesurer »."],
      scale: "Le carré noir est imprimé avec un côté de 100 mm. Vérifiez à la règle et saisissez la mesure obtenue.",
      mmLabel: "Côté du carré noir à la règle, mm", mmSave: "Enregistrer", mmOk: "Enregistré : {mm} mm. L’application utilisera cette mesure.", mmBad: "Entrez un nombre entre 20 et 400.",
      print: "Imprimer", foot: "Seul le marqueur est imprimé. Les boutons et le champ ne figurent pas sur la feuille." },
    en: { title: "Calibration marker", steps: [
      "Print on A4 at 100% scale: choose “Actual size”, not “Fit to page”.",
      "Measure the side of the black square with a ruler and enter it below. Printers sometimes stretch the page: then the square is not 100 mm, and that’s fine — the app will use your number.",
      "Glue the marker to stiff cardboard or foam so it has no creases.",
      "Attach a hook to the top of the cardboard (wire or a paper clip) so the marker can hang on the edge of the piece.",
      "Hang the marker on the top or side edge of the remnant: the cardboard must lie flat against the face of the stone and not cover the edge of the piece.",
      "Step back and shoot the whole piece from the front, with no glare on the marker. Then in “New piece” tap “Take photo and measure”."],
      scale: "The black square is printed with a 100 mm side. Check it with a ruler and enter what you get.",
      mmLabel: "Black square side by ruler, mm", mmSave: "Save", mmOk: "Saved: {mm} mm. The app will use this size.", mmBad: "Enter a number from 20 to 400.",
      print: "Print", foot: "Only the marker is printed. The buttons and the size field are not on the sheet." },
    es: { title: "Marcador de calibración", steps: [
      "Imprima en A4 al 100 %: elija «Tamaño real», no «Ajustar a la página».",
      "Mida con una regla el lado del cuadrado negro e introdúzcalo abajo. A veces la impresora estira la página: entonces el cuadrado no mide 100 mm, y no pasa nada — la aplicación usará su medida.",
      "Pegue el marcador en un cartón rígido o espuma, sin arrugas.",
      "Ponga un gancho en la parte superior del cartón (alambre o un clip) para poder colgarlo del borde de la pieza.",
      "Cuelgue el marcador del borde superior o lateral del resto: el cartón debe quedar pegado a la cara de la piedra y sin tapar el borde de la pieza.",
      "Aléjese y fotografíe la pieza entera de frente, sin reflejos en el marcador. Luego, en «Pieza nueva», pulse «Fotografiar y medir»."],
      scale: "El cuadrado negro se imprime con 100 mm de lado. Compruébelo con una regla e introduzca lo que mida.",
      mmLabel: "Lado del cuadrado negro con regla, mm", mmSave: "Guardar", mmOk: "Guardado: {mm} mm. La aplicación usará esta medida.", mmBad: "Introduzca un número de 20 a 400.",
      print: "Imprimir", foot: "Solo se imprime el marcador. Los botones y el campo de medida no salen en la hoja." }
  };
  var lang = "ru";
  try { var s = localStorage.getItem("granite.lang"); if (T[s]) lang = s; } catch (e) {}
  function render() {
    var t = T[lang];
    document.documentElement.lang = lang;
    document.getElementById("title").textContent = t.title;
    var ol = document.getElementById("steps"); ol.innerHTML = "";
    t.steps.forEach(function (s) { var li = document.createElement("li"); li.textContent = s; ol.appendChild(li); });
    document.getElementById("scale").textContent = t.scale;
    document.getElementById("printBtn").textContent = t.print;
    document.getElementById("foot").textContent = t.foot;
    document.getElementById("mmLabel").textContent = t.mmLabel;
    document.getElementById("mmSave").textContent = t.mmSave;
    var cur = null; try { if (localStorage.getItem("granite.markerMmOk") === "1") cur = localStorage.getItem("granite.markerMm"); } catch (e) {}
    var mmInp = document.getElementById("mm");
    if (cur && !mmInp.value) mmInp.value = cur;
    document.getElementById("mmMsg").textContent = cur ? t.mmOk.replace("{mm}", cur) : "";
    Array.prototype.forEach.call(document.querySelectorAll("#langs button"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll("#langs button"), function (b) {
    b.addEventListener("click", function () {
      lang = b.getAttribute("data-lang");
      try { localStorage.setItem("granite.lang", lang); } catch (e) {}
      render();
    });
  });
  document.getElementById("printBtn").addEventListener("click", function () { window.print(); });
  // Размер маркера по линейке: тот же ключ читает экран измерения в приложении
  function saveMm() {
    var t = T[lang], v = parseFloat(String(document.getElementById("mm").value).replace(",", "."));
    var msgEl = document.getElementById("mmMsg");
    if (!(v >= 20 && v <= 400)) { msgEl.textContent = t.mmBad; return; }
    try { localStorage.setItem("granite.markerMm", String(v)); localStorage.setItem("granite.markerMmOk", "1"); } catch (e) {}
    msgEl.textContent = t.mmOk.replace("{mm}", String(v));
  }
  document.getElementById("mmSave").addEventListener("click", saveMm);
  document.getElementById("mm").addEventListener("keydown", function (e) { if (e.key === "Enter") saveMm(); });
  render();
})();
