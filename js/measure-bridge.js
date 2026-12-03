/* SlabTrail — мост внутри measure.html: получает фото и язык от приложения, отдаёт результат обратно.
   Свой CSP у measure.html разрешает eval, нужный OpenCV; приложение его не разрешает. */
(function () {
  "use strict";
  var parentWin = window.parent;
  window.addEventListener("message", function (e) {
    if (e.source !== parentWin || e.origin !== location.origin) return;
    var d = e.data || {};
    if (d.type === "lang") { if (window.SlabMeasure) window.SlabMeasure.setLang(d.lang); return; }
    if (d.type === "open" && window.SlabMeasure) {
      window.SlabMeasure.open(d.file, d.lang).then(function (res) {
        parentWin.postMessage({ type: "result", id: d.id, res: res || null }, location.origin);
      });
    }
  });
  parentWin.postMessage({ type: "ready" }, location.origin);
})();
