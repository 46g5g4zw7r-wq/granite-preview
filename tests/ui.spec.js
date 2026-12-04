// Run: python3 tests/make_photo.py /tmp/scene.jpg plain; ... exif6; ... nomarker
//      NODE_PATH=$(npm root -g) node tests/ui.spec.js   (serves a copy of the site on :8766)
var { chromium } = require("playwright");
var { spawn, execSync } = require("child_process");
var assert = require("assert");
var path = require("path");

var ROOT = path.resolve(__dirname, "..");
execSync("rm -rf /tmp/sw-ui && cp -r " + ROOT + " /tmp/sw-ui && rm -rf /tmp/sw-ui/.git /tmp/sw-ui/.superpowers");
var srv = spawn("python3", ["-m", "http.server", "8766"], { cwd: "/tmp/sw-ui", stdio: "ignore" });

var results = [];
async function step(name, fn) {
  try { await fn(); results.push("PASS " + name); } catch (e) { results.push("FAIL " + name + " - " + String(e && e.message || e).split("\n")[0]); }
}
function near(a, b, tol, msg) { assert.ok(Math.abs(a - b) <= tol, (msg || "") + " expected " + b + "±" + tol + " got " + a); }
function dims(text) { var m = /([\d.]+)\s*×\s*([\d.]+)/.exec(text || ""); return m ? [parseFloat(m[1]), parseFloat(m[2])] : null; }

(async function () {
  await new Promise(function (r) { setTimeout(r, 800); });
  var b = await chromium.launch();
  var FAKE = require("./fake-init.js")({ as: "admin" });
  var uctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); await uctx.addInitScript({ content: FAKE });
  var p = await uctx.newPage();
  var errs = []; p.on("pageerror", function (e) { errs.push(e.message); });
  p.on("console", function (m) { if (m.type() === "error" && !/net::ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  // Вход: сессия админа (может открыть цех), затем раздел цеха — там кнопка «Сфотографировать и измерить»
  await p.goto("http://localhost:8766/print.html");
  await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "admin", admin: true, email: "", name: "" })); });
  await p.goto("http://localhost:8766/app.html?s=shop");
  await p.waitForTimeout(500);
  await p.click('.lang button[data-lang="en"]');
  await p.click("#shopAdd");

  async function m() { return (await p.waitForSelector("#msrFrame", { state: "attached" })).contentFrame(); }
  async function measure(file) {
    await p.evaluate(function () { document.getElementById("iMeasureFile").value = ""; });
    await p.setInputFiles("#iMeasureFile", file);
    await (await m()).waitForSelector("#msr:not([hidden])", { timeout: 5000 });
  }

  await step("button is labelled and first run asks for marker size; bad values rejected", async function () {
    assert.ok((await p.textContent("#iMeasure")).indexOf("Take photo and measure") >= 0, "label");
    await measure("/tmp/scene.jpg");
    await (await m()).waitForSelector("#msrMmAsk:not([hidden])", { timeout: 5000 });
    for (var bad of ["abc", "0"]) {
      await (await m()).fill("#msrMm", bad); await (await m()).click("#msrMmOk");
      assert.ok(await (await m()).isVisible("#msrMmAsk"), "accepted " + bad);
    }
    await (await m()).fill("#msrMm", "100"); await (await m()).click("#msrMmOk");
  });

  await step("auto contour: 3..12 handles and size about 59.1 x 35.4 in", async function () {
    await (await m()).waitForFunction(function () { return window.SlabMeasure && window.SlabMeasure._state && window.SlabMeasure._state().points.length >= 3; }, null, { timeout: 60000 });
    var n = await (await m()).evaluate(function () { return window.SlabMeasure._state().points.length; });
    assert.ok(n >= 3 && n <= 12, "points " + n);
    var d = dims(await (await m()).textContent("#msrDim"));
    assert.ok(d, "no dims"); near(d[0], 59.1, 0.7, "W"); near(d[1], 35.4, 0.7, "H");
  });

  await step("edit hint stays visible even when the small-marker warning shows", async function () {
    var hint = await (await m()).evaluate(function () { return window.SlabMeasure._T.en.hint; });
    var all = await (await m()).evaluate(function () { return document.getElementById("msr").textContent; });
    assert.ok(all.indexOf(hint) >= 0, "hint not shown");
  });

  await step("dragging a point changes the numbers; fewer than 3 points disables Done", async function () {
    var before = await (await m()).textContent("#msrArea");
    var h = await (await m()).evaluate(function () { return window.SlabMeasure._state().handleScreen(0); });
    await p.mouse.move(h[0], h[1]); await p.mouse.down(); await p.mouse.move(h[0] + 60, h[1] + 60, { steps: 5 }); await p.mouse.up();
    assert.notStrictEqual(await (await m()).textContent("#msrArea"), before, "area unchanged");
    var n = await (await m()).evaluate(function () { return window.SlabMeasure._state().points.length; });
    for (var i = 0; i < n - 2; i++) { await (await m()).evaluate(function () { window.SlabMeasure._state().select(0); }); await (await m()).click("#msrDel"); }
    assert.ok(await (await m()).isDisabled("#msrDone"), "Done enabled with 2 points");
    await (await m()).click("#msrRetakeSame"); // restore auto contour on the same photo
    await (await m()).waitForFunction(function () { return window.SlabMeasure._state().points.length >= 3; }, null, { timeout: 60000 });
  });

  await step("Reset points shows the 'looking…' message before the heavy work", async function () {
    var shown = await (await m()).evaluate(function () {
      document.getElementById("msrRetakeSame").click();
      return document.getElementById("msrMsg").textContent;
    });
    assert.strictEqual(shown, await (await m()).evaluate(function () { return window.SlabMeasure._T.en.finding; }));
    await (await m()).waitForFunction(function () { return window.SlabMeasure._state().points.length >= 3 && document.getElementById("msrMsg").textContent === window.SlabMeasure._T.en.hint; }, null, { timeout: 60000 });
  });

  await step("crossing outline: warning shown and Done disabled", async function () {
    await (await m()).evaluate(function () { var st = window.SlabMeasure._state(); var q = st.points; st.setPoints([q[0], q[2], q[1], q[3 % q.length]]); });
    var w = await (await m()).textContent("#msrWarn");
    assert.strictEqual(w, await (await m()).evaluate(function () { return window.SlabMeasure._T.en.crossing; }), "warning: " + w);
    assert.ok(await (await m()).isDisabled("#msrDone"), "Done enabled for a crossing outline");
    await (await m()).click("#msrRetakeSame");
    await (await m()).waitForFunction(function () { return window.SlabMeasure._state().points.length >= 3 && !document.getElementById("msrDone").disabled; }, null, { timeout: 60000 });
  });

  await step("changing the marker size keeps edited points and rescales the numbers", async function () {
    var h = await (await m()).evaluate(function () { return window.SlabMeasure._state().handleScreen(0); });
    await p.mouse.move(h[0], h[1]); await p.mouse.down(); await p.mouse.move(h[0] + 30, h[1] + 30, { steps: 4 }); await p.mouse.up();
    var before = await (await m()).evaluate(function () { return JSON.stringify(window.SlabMeasure._state().points); });
    var d0 = dims(await (await m()).textContent("#msrDim"));
    await (await m()).click("#msrMmEdit"); await (await m()).waitForSelector("#msrMmAsk:not([hidden])");
    await (await m()).fill("#msrMm", "127"); await (await m()).click("#msrMmOk"); await p.waitForTimeout(300);
    var after = await (await m()).evaluate(function () { return JSON.stringify(window.SlabMeasure._state().points); });
    assert.strictEqual(after, before, "points changed");
    var d1 = dims(await (await m()).textContent("#msrDim"));
    near(d1[0], d0[0] * 1.27, 0.3, "W rescaled"); near(d1[1], d0[1] * 1.27, 0.3, "H rescaled");
    await (await m()).click("#msrMmEdit"); await (await m()).waitForSelector("#msrMmAsk:not([hidden])");
    await (await m()).fill("#msrMm", "100"); await (await m()).click("#msrMmOk"); await p.waitForTimeout(300);
    await (await m()).click("#msrRetakeSame"); // вернуть автоконтур для следующих шагов
    await (await m()).waitForFunction(function () { return window.SlabMeasure._state().points.length >= 3 && document.getElementById("msrMsg").textContent === window.SlabMeasure._T.en.hint; }, null, { timeout: 60000 });
  });

  await step("language switch while open translates the screen", async function () {
    await (await m()).click('#msr .mlang button[data-lang="es"]');
    assert.ok(await p.evaluate(function () { return document.documentElement.lang === "es"; }), "app language not switched");
    assert.strictEqual((await (await m()).textContent("#msrTitle")).trim(), await (await m()).evaluate(function () { return window.SlabMeasure._T.es.title; }));
    await (await m()).click('#msr .mlang button[data-lang="en"]');
  });

  await step("Done fills width/height and photo; Save stores meas", async function () {
    await (await m()).click("#msrDone");
    await (await m()).waitForSelector("#msr", { state: "hidden" });
    near(parseFloat(await p.inputValue("#iW")), 59.1, 0.7, "iW");
    near(parseFloat(await p.inputValue("#iH")), 35.4, 0.7, "iH");
    await p.fill("#iName", "Test remnant"); await p.fill("#iCell", "Z-09");
    assert.strictEqual(await p.inputValue("#iForm"), "rest", "type not set to remnant");
    await p.click("#iOk");
    var it = await p.evaluate(function () { var a = JSON.parse(localStorage.getItem("granite.items") || "[]"); return a[a.length - 1]; });
    assert.ok(it && it.meas && it.meas.areaFt2 > 0, "no meas"); assert.ok(it.img && it.img.indexOf("data:image") === 0, "no photo");
    assert.ok(Array.isArray(it.meas.polyIn) && it.meas.polyIn.length >= 3, "no poly");
  });

  await step("card shows area", async function () {
    var meta = await p.evaluate(function () { return Array.from(document.querySelectorAll(".meta")).map(function (x) { return x.textContent; }).join("|"); });
    assert.ok(/ft²/.test(meta), meta.slice(0, 200));
  });

  await step("no marker -> message and retake button", async function () {
    await p.click("#shopAdd");
    await measure("/tmp/scene_nomarker.jpg");
    await (await m()).waitForFunction(function () { var e = document.getElementById("msrMsg"); return e && /marker/i.test(e.textContent); }, null, { timeout: 60000 });
    assert.ok(await (await m()).isVisible("#msrRetake"));
    await (await m()).click("#msrCancel");
  });

  await step("EXIF-rotated phone photo is measured upright", async function () {
    await p.click("#shopAdd");
    await measure("/tmp/scene_exif.jpg");
    await (await m()).waitForFunction(function () { return window.SlabMeasure._state().points.length >= 3; }, null, { timeout: 60000 });
    var d = dims(await (await m()).textContent("#msrDim")); near(d[0], 59.1, 0.7, "W"); near(d[1], 35.4, 0.7, "H");
    await (await m()).click("#msrCancel");
  });

  await step("browsers without createImageBitmap: photo still loads and the temporary URL is released", async function () {
    var c2 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c2.addInitScript({ content: FAKE });
    var p2 = await c2.newPage();
    await p2.addInitScript(function () {
      window.__revoked = 0; var r = URL.revokeObjectURL.bind(URL);
      URL.revokeObjectURL = function (u) { window.__revoked++; return r(u); };
      delete window.createImageBitmap;
    });
    await p2.goto("http://localhost:8766/print.html");
    await p2.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "admin", admin: true, email: "", name: "" })); localStorage.setItem("granite.markerMmOk", "1"); });
    await p2.goto("http://localhost:8766/app.html?s=shop"); await p2.waitForTimeout(400);
    await p2.click("#shopAdd");
    await p2.evaluate(function () { document.getElementById("iMeasureFile").value = ""; });
    await p2.setInputFiles("#iMeasureFile", "/tmp/scene.jpg");
    await (await (await p2.$("#msrFrame")).contentFrame()).waitForFunction(function () { return window.SlabMeasure._state().points.length >= 3; }, null, { timeout: 60000 });
    assert.ok(await (await (await p2.$("#msrFrame")).contentFrame()).evaluate(function () { return window.__revoked; }) >= 1, "object URL not revoked");
    await p2.close();
  });

  await step("admin on a phone, EN: section buttons on one line, staff rows do not overlap", async function () {
    for (var vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
      var c4 = await b.newContext({ viewport: vp, isMobile: true, hasTouch: true }); await c4.addInitScript({ content: FAKE });
      var p4 = await c4.newPage();
      await p4.goto("http://localhost:8766/print.html");
      await p4.evaluate(function () {
        sessionStorage.setItem("granite.session", JSON.stringify({ section: "admin", admin: true, email: "", name: "" }));
        localStorage.setItem("granite.lang", "en");
        var d = JSON.parse(localStorage.getItem("__fakeDB"));
        d.profiles["u-1"] = { id: "u-1", email: "andreysazonov@mail.ru", name: "Andrey Sazonov", position: "Cutter", shift: "Day", section: "shop", must_change: false };
        d.profiles["u-2"] = { id: "u-2", email: "ivanpodisher@staff.slabtrail.com", name: "Ivan Podisher", position: "", shift: "", section: "office", must_change: false };
        localStorage.setItem("__fakeDB", JSON.stringify(d));
      });
      await p4.goto("http://localhost:8766/app.html?s=admin"); await p4.waitForTimeout(500);
      await p4.click("#tabs .tab:nth-child(5)"); await p4.waitForTimeout(300);
      var r = await p4.evaluate(function () {
        function boxes(el) { return Array.prototype.filter.call(el.children, function (c) { var b = c.getBoundingClientRect(); return b.width > 0 && b.height > 0; }).map(function (c) { return c.getBoundingClientRect(); }); }
        function hit(a, b2) { return a.left < b2.right - 1 && b2.left < a.right - 1 && a.top < b2.bottom - 1 && b2.top < a.bottom - 1; }
        var bad = [];
        document.querySelectorAll(".staff-tbl .tbl-row").forEach(function (row, ri) {
          var bs = boxes(row);
          for (var i = 0; i < bs.length; i++) for (var j = i + 1; j < bs.length; j++) if (hit(bs[i], bs[j])) bad.push(ri + ":" + i + "x" + j);
        });
        var tall = Array.prototype.map.call(document.querySelectorAll("#secNav a"), function (a) { return a.getClientRects().length; }).filter(function (n) { return n > 1; }).length;
        var navH = Array.prototype.map.call(document.querySelectorAll("#secNav a"), function (a) { return Math.round(a.getBoundingClientRect().height); });
        return { rows: document.querySelectorAll(".staff-tbl .tbl-row").length, bad: bad, navH: navH, wide: document.documentElement.scrollWidth - window.innerWidth };
      });
      await c4.close();
      assert.ok(r.rows >= 2, "no staff rows: " + JSON.stringify(r));
      assert.deepStrictEqual(r.bad, [], vp.width + ": overlapping cells " + JSON.stringify(r));
      assert.ok(Math.max.apply(null, r.navH) < 34, vp.width + ": section button wraps " + JSON.stringify(r.navH));
      assert.ok(r.wide <= 1, vp.width + ": page wider than screen by " + r.wide);
    }
  });

  await step("home on a phone: no Support button (it lives on the admin page), play hint stays on screen", async function () {
    for (var vp of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
      var c3 = await b.newContext({ viewport: vp, isMobile: true, hasTouch: true }); await c3.addInitScript({ content: FAKE });
      var p3 = await c3.newPage();
      await p3.goto("http://localhost:8766/index.html"); await p3.waitForTimeout(3800);
      var r = await p3.evaluate(function () {
        var h = document.getElementById("hint").getBoundingClientRect(), e = document.getElementById("goShop").getBoundingClientRect();
        return { support: document.querySelectorAll("#supportLink, a[href^='mailto:']").length, hintTop: h.top, shopBottom: e.bottom };
      });
      await c3.close();
      assert.strictEqual(r.support, 0, "support still on the home page");
      assert.ok(r.hintTop >= r.shopBottom, vp.width + "x" + vp.height + " hint overlaps buttons: " + JSON.stringify(r));
    }
  });

  await step("open three times in a row without console errors", async function () {
    for (var i = 0; i < 3; i++) {
      await p.click("#shopAdd"); await measure("/tmp/scene.jpg");
      await (await (await p.$("#msrFrame")).contentFrame()).waitForFunction(function () { return window.SlabMeasure._state().points.length >= 3; }, null, { timeout: 60000 });
      await (await (await p.$("#msrFrame")).contentFrame()).click("#msrCancel");
    }
    assert.deepStrictEqual(errs, [], JSON.stringify(errs).slice(0, 400));
  });

  await b.close(); srv.kill();
  results.forEach(function (r) { console.log(r); });
  var f = results.filter(function (r) { return r.indexOf("FAIL") === 0; }).length;
  console.log(f ? f + " failed" : "all " + results.length + " passed");
  process.exit(f ? 1 : 0);
})().catch(function (e) { srv.kill(); console.log("FAIL setup -", e.message); process.exit(1); });
