/* SlabTrail — хост экрана измерения в приложении. Сам экран (measure.html, с OpenCV и своим CSP) открывается во фрейме. */
(function () {
  "use strict";
  var frame = document.getElementById("msrFrame");
  var seq = 0, pending = {}, ready = false, queue = [];
  function send(msg) { if (ready) frame.contentWindow.postMessage(msg, location.origin); else queue.push(msg); }
  window.addEventListener("message", function (e) {
    if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
    var d = e.data || {};
    if (d.type === "ready") { ready = true; queue.splice(0).forEach(send); return; }
    if (d.type === "lang-pick") { var btn = document.querySelector('.lang button[data-lang="' + d.lang + '"]'); if (btn) btn.click(); return; }
    if (d.type === "result" && pending[d.id]) {
      var done = pending[d.id]; delete pending[d.id];
      frame.hidden = true; document.documentElement.style.overflow = "";
      done(d.res || null);
    }
  });
  window.SlabMeasure = {
    open: function (file, lang) {
      var id = ++seq;
      return new Promise(function (resolve) {
        pending[id] = resolve;
        frame.hidden = false; document.documentElement.style.overflow = "hidden";
        send({ type: "open", id: id, file: file, lang: lang });
      });
    },
    setLang: function (lang) { send({ type: "lang", lang: lang }); }
  };
})();
