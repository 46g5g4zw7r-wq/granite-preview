(function () {
  var $ = function (id) { return document.getElementById(id); };
  var sheet = $("sheet"), err = $("err");
  var modeSel = $("mode");
  function pageLink(href) { var k = document.createElement("link"); k.rel = "stylesheet"; k.href = href; document.head.appendChild(k); return k; }
  var pageSheet = pageLink("css/page-sheet.css"), pageLabel = pageLink("css/page-label.css");
  function applyMode(m) {
    sheet.className = m;
    pageSheet.media = m === "sheet" ? "all" : "not all"; pageLabel.media = m === "sheet" ? "not all" : "all";
    try { localStorage.setItem("granite.printMode", m); } catch (e) {}
  }
  var savedMode = null;
  try { savedMode = localStorage.getItem("granite.printMode"); } catch (e) {}
  modeSel.value = savedMode === "sheet" ? "sheet" : "roll";
  applyMode(modeSel.value);
  modeSel.addEventListener("change", function () { applyMode(modeSel.value); });

  // Тот же общий счётчик на сервере, что в приложении, чтобы номера не повторялись
  function takeCodes(n) {
    if (!window.SlabCloud || !window.SlabCloud.backend()) return Promise.reject(new Error("net"));
    return window.SlabCloud.reserveCodes(n);
  }

  // Размер "126 × 36" или "126x36" -> "126x36"; в QR нельзя вводить разделитель "|"
  function cleanPart(v) { return String(v || "").replace(/\|/g, " ").replace(/\s+/g, " ").trim(); }
  function sizeForQr(v) {
    var m = String(v || "").match(/(\d+(?:[.,]\d+)?)\s*[x×*Xх]\s*(\d+(?:[.,]\d+)?)/);
    return m ? m[1] + "x" + m[2] : "";
  }
  // Payload: code|name|size|cell. Printed: QR, code, name, size, cell.
  function makeLabel(code, name, size, cell, job, maker, onReady) {
    var box = document.createElement("div");
    box.className = "label";
    var qr = document.createElement("div");
    qr.className = "qr";
    box.appendChild(qr);
    var c = document.createElement("div");
    c.className = "code";
    c.textContent = code;
    box.appendChild(c);
    var t = document.createElement("div");
    t.className = "txt";
    t.textContent = [name, maker, size ? size + " in" : "", cell ? "яч. " + cell : "", job ? "Работа " + job : ""].filter(Boolean).join("\n");
    t.style.whiteSpace = "pre-line";
    box.appendChild(t);
    var payload = [code, cleanPart(name), sizeForQr(size), cleanPart(cell), cleanPart(job), cleanPart(maker)].join("|");
    box.setAttribute("data-payload", payload);
    // 600 px image, 4-module quiet zone, error correction M; shown at 17 mm so it prints sharp
    QRCode.toDataURL(payload, { errorCorrectionLevel: "M", margin: 4, width: 600 }).then(function (url) {
      var img = new Image();
      img.alt = "";
      img.src = url;
      qr.appendChild(img);
      if (onReady) onReady(box);
    });
    return box;
  }

  $("make").addEventListener("click", function () {
    err.textContent = "";
    var n = parseInt($("count").value, 10);
    if (!n || n < 1 || n > 50) { err.textContent = "Введите число от 1 до 50."; return; }
    var name = $("name").value.trim(), size = $("size").value.trim(), cell = $("cell").value.trim(), job = $("job").value.trim(), maker = $("maker").value.trim();
    if (!name) { err.textContent = "Введите название камня: оно печатается на наклейке и попадает в QR."; return; }
    var btn = $("make"); btn.disabled = true;
    takeCodes(n).then(function (codes) {
      btn.disabled = false;
      if (!codes || !codes.length) throw new Error("empty");
      sheet.innerHTML = "";
      codes.forEach(function (c) { sheet.appendChild(makeLabel(c, name, size, cell, job, maker)); });
    }).catch(function () {
      btn.disabled = false;
      err.textContent = "Не удалось получить номера с сервера. Войдите в SlabTrail (Офис или Админ) в этом браузере и проверьте интернет.";
    });
  });

  $("print").addEventListener("click", function () {
    if (!sheet.children.length) { err.textContent = "Сначала сформируйте наклейки."; return; }
    window.print();
  });
})();
