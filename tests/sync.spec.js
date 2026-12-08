// Run: NODE_PATH=$(npm root -g) node tests/sync.spec.js   — общая база через поддельный сервер (без сети)
var { chromium } = require("playwright");
var { spawn, execSync } = require("child_process");
var assert = require("assert");
var path = require("path");
execSync("rm -rf /tmp/sw-sync && cp -r " + path.resolve(__dirname, "..") + " /tmp/sw-sync && rm -rf /tmp/sw-sync/.git /tmp/sw-sync/.superpowers");
var srv = spawn("python3", ["-m", "http.server", "8771"], { cwd: "/tmp/sw-sync", stdio: "ignore" });
var B = "http://localhost:8771/";
var results = [];
async function step(n, f) { try { await f(); results.push("PASS " + n); } catch (e) { results.push("FAIL " + n + " - " + String(e && e.message || e).split("\n")[0]); } }
var PIX = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";

(async function () {
  await new Promise(function (r) { setTimeout(r, 700); });
  var b = await chromium.launch();
  var ctx = await b.newContext(); await ctx.addInitScript({ content: require("./fake-init.js")({ as: "admin" }) });
  var p = await ctx.newPage();
  var errs = []; p.on("pageerror", function (e) { errs.push(e.message); });
  var warns = []; p.on("console", function (m) { if (/slabwise sync/.test(m.text())) warns.push(m.text()); });
  process.on("exit", function () { if (warns.length) console.log("sync warnings:", warns.slice(0, 5).join(" | ")); });
  function db() { return p.evaluate(function () { return JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); }); }
  async function openApp(s) {
    await p.goto(B + "app.html?s=" + (s || "office"));
    await p.waitForFunction(function () { return !!localStorage.getItem("granite.syncSnap"); }, null, { timeout: 10000 });
    await p.waitForTimeout(300);
  }

  await step("pieces kept in this browser before Supabase are moved to the server on first start", async function () {
    await p.goto(B + "print.html");
    await p.evaluate(function (pix) {
      localStorage.setItem("granite.items", JSON.stringify([{ name: "Старый кусок", kind: "Гранит", cell: "A1", code: "S-007", st: "ok", form: "rect", img: pix, size: "1000 × 500", when: "10:00" }]));
      localStorage.setItem("granite.pieceLog", JSON.stringify([{ time: "2026-11-20T10:00:00.000Z", code: "S-007", name: "Старый кусок", action: "cut" }]));
      localStorage.setItem("granite.company", "Granite Co");
    }, PIX);
    await openApp("office");
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return d.items["S-007"] && d.logs.length >= 1; }, null, { timeout: 10000 });
    var d = await db();
    assert.ok(/^photo:items\/S-007-/.test(d.items["S-007"].data.img), "photo not uploaded: " + String(d.items["S-007"].data.img).slice(0, 40));
    assert.strictEqual(d.kv["granite.company"], "Granite Co");
    assert.ok((await p.textContent("#grid")).indexOf("Старый кусок") >= 0, "piece not shown");
  });

  await step("a new piece gets a code from the shared counter and reaches the server", async function () {
    await p.waitForFunction(function () { return JSON.parse(localStorage.getItem("granite.seqBlock") || "[]").length > 0; }, null, { timeout: 5000 });
    var code = await p.evaluate(function () { return window.SlabCloud.takeCode(); });
    assert.strictEqual(code, "S-008"); // счётчик продолжает после старых номеров (S-007)
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ name: "Новый", kind: "Кварц", cell: "B2", code: "S-002", st: "ok", form: "rect", img: "", size: "900 × 400", when: "11:00" });
      localStorage.setItem("granite.items", JSON.stringify(a));
    });
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return !!d.items["S-002"]; }, null, { timeout: 5000 });
  });

  await step("another device (empty browser cache) sees the same pieces", async function () {
    await p.evaluate(function () {
      ["granite.items", "granite.pieceLog", "granite.syncSnap", "granite.syncDirty", "granite.company"].forEach(function (k) { Storage.prototype.removeItem.call(localStorage, k); });
    });
    await openApp("office");
    var g = await p.textContent("#grid");
    assert.ok(g.indexOf("Старый кусок") >= 0 && g.indexOf("Новый") >= 0, g.slice(0, 120));
    var img = await p.evaluate(function () { return JSON.parse(localStorage.getItem("granite.items")).filter(function (x) { return x.code === "S-007"; })[0].img; });
    assert.ok(/\/storage\/v1\/object\/sign\/photos\//.test(img), "photo link not restored");
  });

  await step("a change made on another phone shows up without reloading", async function () {
    await p.evaluate(function () {
      var raw = Storage.prototype.getItem, set = Storage.prototype.setItem;
      var d = JSON.parse(raw.call(localStorage, "__fakeDB"));
      d.items["S-050"] = { code: "S-050", data: { name: "С другого телефона", kind: "Гранит", cell: "C3", code: "S-050", st: "ok", form: "rect", img: "", size: "700 × 300", when: "12:00" }, deleted: false };
      set.call(localStorage, "__fakeDB", JSON.stringify(d));
      window.SLAB_BACKEND.upsertItems([]); // будит подписку, как живое обновление
    });
    await p.waitForFunction(function () { return document.getElementById("grid").textContent.indexOf("С другого телефона") >= 0; }, null, { timeout: 5000 });
  });

  await step("thrown-away piece is hidden on the server (kept as deleted), not erased", async function () {
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items")).filter(function (x) { return x.code !== "S-002"; });
      localStorage.setItem("granite.items", JSON.stringify(a));
    });
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return d.items["S-002"] && d.items["S-002"].deleted; }, null, { timeout: 5000 });
    var d = await db();
    assert.strictEqual(d.items["S-002"].data.name, "Новый");
  });

  await step("shop worker cannot change company settings on the server", async function () {
    await p.evaluate(function () {
      var raw = Storage.prototype.getItem, set = Storage.prototype.setItem;
      var d = JSON.parse(raw.call(localStorage, "__fakeDB"));
      d.users["w@x.ca"] = { id: "u-w", email: "w@x.ca", pw: "pass12345" };
      d.profiles["u-w"] = { id: "u-w", email: "w@x.ca", name: "W", position: "", shift: "", section: "shop", must_change: false };
      set.call(localStorage, "__fakeDB", JSON.stringify(d));
      set.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-w", email: "w@x.ca" }));
      sessionStorage.setItem("granite.session", JSON.stringify({ section: "shop", admin: false, email: "w@x.ca", name: "W" }));
    });
    await openApp("shop");
    await p.evaluate(function () { localStorage.setItem("granite.company", "Hacked"); });
    await p.waitForTimeout(800);
    var d = await db();
    assert.strictEqual(d.kv["granite.company"], "Granite Co");
  });

  await step("label with a job number: printed on the label, in the QR, kept on the piece and searchable", async function () {
    await p.evaluate(function () {
      Storage.prototype.setItem.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-admin", email: "andrey_sazonov@icloud.com" }));
    });
    await p.goto(B + "labels.html");
    await p.fill("#name", "YESORA"); await p.fill("#size", "126 x 36"); await p.fill("#cell", "A-01"); await p.fill("#job", "4521"); await p.fill("#maker", "Caesarstone");
    assert.ok(await p.$$eval("#makerList option", function (o) { return o.length; }) > 5, "no manufacturer list");
    await p.click("#make");
    await p.waitForSelector("#sheet .label[data-payload]", { timeout: 5000 });
    var lab = await p.$eval("#sheet .label", function (b) { return { text: b.textContent, payload: b.getAttribute("data-payload") }; });
    assert.ok(/4521/.test(lab.text), "job not printed: " + lab.text);
    var parts = lab.payload.split("|");
    assert.strictEqual(parts[4], "4521", lab.payload);
    assert.strictEqual(parts[5], "Caesarstone", lab.payload);
    assert.ok(/Caesarstone/.test(lab.text), "manufacturer not printed: " + lab.text);
    // скан этой наклейки в приложении: номер работы попадает в кусок
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "admin", admin: true, email: "andrey_sazonov@icloud.com", name: "" })); });
    await openApp("shop");
    await p.evaluate(function (pl) { window.__slabScan(pl); }, lab.payload);
    await p.waitForSelector("#itemForm:not([hidden])", { timeout: 5000 });
    assert.strictEqual(await p.inputValue("#iJob"), "4521");
    assert.strictEqual(await p.inputValue("#iMaker"), "Caesarstone");
    await p.click("#iOk");
    var piece = await p.evaluate(function (c) { return JSON.parse(localStorage.getItem("granite.items")).filter(function (x) { return x.code === c; })[0]; }, parts[0]);
    assert.ok(piece && piece.jobRef === "4521" && piece.maker === "Caesarstone", JSON.stringify(piece));
    await openApp("office");
    await p.fill("#search", "4521"); await p.waitForTimeout(300);
    assert.ok((await p.textContent("#grid")).indexOf("YESORA") >= 0, "search by job number failed");
  });

  await step("labels page follows the language: English form, English label text", async function () {
    await p.evaluate(function () { localStorage.setItem("granite.lang", "en"); });
    try {
      await p.goto(B + "labels.html"); await p.waitForSelector("#name");
      var body = await p.evaluate(function () { return document.querySelector(".wrap").innerText + " " + [].map.call(document.querySelectorAll("input,option"), function (e) { return (e.placeholder || "") + " " + (e.textContent || ""); }).join(" "); });
      assert.ok(!/[А-Яа-яЁё]{3,}/.test(body), "Russian text on the English labels page: " + (body.match(/[^\n]{0,40}[А-Яа-яЁё]{3,}[^\n]{0,40}/) || [""])[0]);
      assert.ok(/Print/.test(await p.textContent("#print")) && /Generate/.test(await p.textContent("#make")), "buttons not translated");
      await p.fill("#name", "Calacatta"); await p.fill("#cell", "B-02"); await p.fill("#job", "77"); await p.click("#make");
      await p.waitForSelector("#sheet .label[data-payload]", { timeout: 5000 });
      var t = await p.textContent("#sheet .label");
      assert.ok(/Cell B-02/.test(t) && /Job 77/.test(t), "label text not translated: " + t);
    } finally {
      await p.evaluate(function () { localStorage.setItem("granite.lang", "ru"); });
    }
  });

  await step("office forms: arrow Down/Up moves between fields (labels page and piece card)", async function () {
    await p.goto(B + "labels.html"); await p.waitForSelector("#name");
    async function at() { return p.evaluate(function () { return document.activeElement && document.activeElement.id; }); }
    await p.focus("#name"); await p.keyboard.press("ArrowDown");
    assert.strictEqual(await at(), "maker", "check 1: at=" + (await at()));
    await p.keyboard.press("ArrowDown"); assert.strictEqual(await at(), "size", "empty maker must pass on");
    await p.keyboard.press("ArrowUp"); assert.strictEqual(await at(), "maker", "check 2: at=" + (await at()));
    await p.keyboard.type("Cae"); await p.keyboard.press("ArrowDown");
    assert.strictEqual(await at(), "maker", "half-typed maker: arrows belong to suggestions");
    await p.fill("#maker", "Caesarstone"); await p.keyboard.press("ArrowDown"); assert.strictEqual(await at(), "size", "chosen maker must pass on");
    await p.focus("#job"); await p.keyboard.press("ArrowDown"); assert.strictEqual(await at(), "count", "check 3: at=" + (await at()));
    await p.keyboard.press("ArrowDown"); assert.strictEqual(await at(), "mode", "check 4: at=" + (await at()));
    assert.strictEqual(await p.inputValue("#count"), "1", "arrow changed the count instead of moving");
    await p.keyboard.press("ArrowUp"); assert.strictEqual(await at(), "count", "check 5: at=" + (await at()));
    await openApp("office");
    await p.click("#add"); await p.waitForSelector("#itemForm:not([hidden])");
    await p.focus("#iName"); await p.keyboard.press("ArrowUp"); assert.strictEqual(await at(), "iCode", "up from name");
    await p.keyboard.press("ArrowUp"); assert.strictEqual(await at(), "iCode", "must not leave the card for the search box");
    await p.focus("#iName"); await p.keyboard.press("ArrowDown"); assert.strictEqual(await at(), "iMaker", "check 6: at=" + (await at()));
    await p.keyboard.press("ArrowDown"); assert.notStrictEqual(await at(), "iMaker");
    await p.keyboard.press("ArrowUp"); assert.strictEqual(await at(), "iMaker", "check 7: at=" + (await at()));
    await p.click("#iBack");
  });

  await step("labels and marker pages have a Back button to the app section (hidden when printing)", async function () {
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "office", admin: false, email: "o@x.ca", name: "" })); localStorage.setItem("granite.lang", "en"); });
    for (var pg of ["labels.html", "print.html"]) {
      await p.goto(B + pg);
      await p.waitForSelector("#backBtn", { timeout: 3000 });
      var bt = (await p.textContent("#backBtn")).trim(); assert.ok(bt === "← Back", pg + " text=" + bt);
      assert.ok(/app\.html\?s=office$/.test(await p.getAttribute("#backBtn", "href")), pg + " " + await p.getAttribute("#backBtn", "href"));
      await p.emulateMedia({ media: "print" });
      assert.ok(!(await p.isVisible("#backBtn")), pg + ": back shown in print");
      await p.emulateMedia({ media: "screen" });
    }
    // язык страницы маркера меняется кнопками — подпись следом
    await p.goto(B + "print.html"); await p.waitForSelector("#backBtn");
    await p.click('#langs button[data-lang="ru"]');
    var bt2 = (await p.textContent("#backBtn")).trim(); assert.ok(bt2 === "← Назад", "ru text=" + bt2);
  });

  await step("from the office: Print QR opens in the same tab and Back returns to the office", async function () {
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "admin", admin: true, email: "andrey_sazonov@icloud.com", name: "" })); });
    await openApp("office");
    await p.click("#labelsBtn");
    await p.waitForURL(/labels\.html/, { timeout: 5000 }).catch(function (e) { throw new Error("labels: " + p.url()); });
    await p.click("#backBtn");
    await p.waitForURL(/app\.html\?s=office/, { timeout: 5000 }).catch(function (e) { throw new Error("back: " + p.url()); });
    assert.ok(await p.isVisible("#grid"), "office not shown after back");
  });

  await step("Print QR opened in a NEW tab: Back still returns to the signed-in section, not home", async function () {
    // вход в этой вкладке (как после логина), затем отдельная вкладка без общей sessionStorage
    await p.evaluate(function () { window.SlabAuth && localStorage.removeItem("granite.session"); });
    await p.goto(B + "index.html");
    await p.evaluate(function () { return window.SlabAuth.login("admin", "andrey_sazonov@icloud.com", "adminpass1"); });
    var p2 = await ctx.newPage();
    await p2.addInitScript(function () { sessionStorage.clear(); });
    await p2.goto(B + "labels.html");
    await p2.waitForSelector("#backBtn");
    assert.ok(/app\.html\?s=admin$/.test(await p2.getAttribute("#backBtn", "href")), "href=" + await p2.getAttribute("#backBtn", "href"));
    await p2.click("#backBtn");
    await p2.waitForURL(/app\.html\?s=admin/, { timeout: 5000 });
    await p2.waitForTimeout(800);
    assert.ok(/app\.html\?s=admin/.test(p2.url()), "bounced to " + p2.url());
    await p2.close();
  });

  await step("office reserves a piece for a client, shop cannot take it to another job, office marks it sold", async function () {
    await p.evaluate(function () {
      Storage.prototype.setItem.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-admin", email: "andrey_sazonov@icloud.com" }));
      sessionStorage.setItem("granite.session", JSON.stringify({ section: "office", admin: false, email: "andrey_sazonov@icloud.com", name: "Оля" }));
      localStorage.setItem("granite.lang", "ru");
    });
    await openApp("office");
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ name: "Резервный", kind: "Гранит", cell: "R1", code: "S-900", st: "ok", form: "rect", img: "", size: "900 × 400", when: "10:00" });
      localStorage.setItem("granite.items", JSON.stringify(a));
      window.dispatchEvent(new CustomEvent("slab:data"));
    });
    await p.fill("#search", "S-900"); await p.waitForTimeout(200);
    await p.click("#grid .card .resv");
    await p.waitForSelector("#pickForm:not([hidden])");
    await p.click("#pkOk");
    assert.ok(/клиента или номер работы/i.test(await p.textContent("#pkErr")), "empty reserve accepted");
    await p.fill("#pkClient", "Иванов");
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(await p.inputValue("#pkDate")), "no default date");
    await p.click("#pkOk");
    var badge = await p.textContent("#grid .card .badge");
    assert.ok(/Резерв/.test(badge) && /Иванов/.test(badge), "badge: " + badge);
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return d.items["S-900"] && d.items["S-900"].data.resv && d.items["S-900"].data.resv.client === "Иванов"; }, null, { timeout: 5000 });
    await p.click('#saleSeg button[data-sale="free"]'); await p.waitForTimeout(150);
    assert.ok((await p.textContent("#grid")).indexOf("Резервный") < 0, "reserved piece shown as free");
    await p.click('#saleSeg button[data-sale="resv"]'); await p.waitForTimeout(150);
    assert.ok((await p.textContent("#grid")).indexOf("Резервный") >= 0, "reserved filter empty");
    // цех: «К работе» с другим номером — отказ
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "shop", admin: false, email: "andrey_sazonov@icloud.com", name: "" })); });
    await openApp("shop");
    assert.ok(!(await p.isVisible("#grid .card .resv")), "shop sees Reserve button");
    await p.evaluate(function () { window.__slabScan("S-900"); });
    await p.waitForSelector("#pickForm:not([hidden])");
    await p.fill("#pkText", "777"); await p.click("#pkOk");
    assert.ok(/резерв/i.test(await p.textContent("#pkErr")), "shop took reserved piece: " + await p.textContent("#pkErr"));
    await p.click("#pkCancel");
    // офис: продано
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "office", admin: false, email: "andrey_sazonov@icloud.com", name: "Оля" })); });
    await openApp("office");
    await p.fill("#search", "S-900"); await p.waitForTimeout(200);
    await p.click("#grid .card .sold");
    await p.waitForTimeout(200);
    assert.ok((await p.textContent("#grid")).indexOf("Резервный") < 0, "sold piece still in stock");
    await p.click('#saleSeg button[data-sale="sold"]'); await p.waitForTimeout(150);
    assert.ok(/Продано/.test(await p.textContent("#grid .card .badge")), "sold filter/badge");
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return d.items["S-900"].data.st === "sold" && d.logs.some(function (l) { return l.entry.action === "sold" && l.entry.code === "S-900"; }); }, null, { timeout: 5000 });
    await p.click('#saleSeg button[data-sale="sold"]'); // повторный клик — снова все
    assert.ok(await p.$eval('#saleSeg button[data-sale="sold"]', function (b) { return b.getAttribute("aria-pressed"); }) === "false", "toggle off failed");
    assert.strictEqual(await p.$$eval("#segRow .seg", function (n) { return n.length; }), 2);
    assert.strictEqual(await p.$$eval("#segRow button", function (n) { return n.filter(function (b) { return /^(Все|All) /.test(b.textContent); }).length; }), 1, "two 'All' buttons");
  });

  await step("orders tab: open job is listed with 0 pieces, office adds a piece via 'To job' with the number filled in, close job", async function () {
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "office", admin: false, email: "andrey_sazonov@icloud.com", name: "Оля" })); });
    await openApp("office");
    await p.click("#tabs button:nth-child(4)");
    assert.ok(!(await p.isVisible("#saleSeg")), "sale filter shown on orders tab");
    assert.ok((await p.textContent("#view")).indexOf("Пример данных") < 0, "demo note still shown");
    await p.fill("#jobNum", "J-55"); await p.click("#view .job-bar .btn");
    var v = await p.textContent("#view");
    assert.ok(/J-55/.test(v) && /0/.test(v), "open job not listed: " + v.slice(0, 200));
    assert.ok(/К работе/.test(await p.textContent("#jobNote")), "no hint for office: " + await p.textContent("#jobNote"));
    await p.click("#tabs button:nth-child(1)");
    assert.ok(await p.isVisible("#saleSeg"), "sale filter missing on stock tab");
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ name: "Для J55", kind: "Гранит", cell: "J1", code: "S-955", st: "ok", form: "rect", img: "", size: "900 × 400", when: "10:00" });
      localStorage.setItem("granite.items", JSON.stringify(a)); window.dispatchEvent(new CustomEvent("slab:data"));
    });
    await p.fill("#search", "S-955"); await p.waitForTimeout(200);
    await p.click("#grid .card .mv");
    assert.strictEqual(await p.inputValue("#pkText"), "J-55");
    await p.click("#pkOk");
    await p.fill("#search", "");
    await p.click("#tabs button:nth-child(4)");
    v = await p.textContent("#view");
    assert.ok(/Для J55/.test(v), "piece not in job: " + v.slice(0, 300));
    await p.click("#jobClose");
    assert.strictEqual(await p.inputValue("#jobNum"), "");
  });

  await step("intake: manufacturer chosen from a list (or typed) when adding; Intake tab shows real pieces with manufacturer and who received", async function () {
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "office", admin: false, email: "andrey_sazonov@icloud.com", name: "Оля" })); });
    await openApp("office");
    await p.click("#add");
    await p.waitForSelector("#itemForm:not([hidden])");
    var opts = await p.$$eval("#makerList option", function (o) { return o.map(function (x) { return x.value; }); });
    ["Silestone", "Caesarstone", "Cambria", "HanStone"].forEach(function (m) { assert.ok(opts.indexOf(m) >= 0, "no " + m + " in list"); });
    await p.fill("#iName", "Calacatta Gold"); await p.fill("#iMaker", "Caesarstone");
    await p.fill("#iCell", "K1"); await p.fill("#iW", "120"); await p.fill("#iH", "60");
    await p.click("#iOk");
    var piece = await p.evaluate(function () { return JSON.parse(localStorage.getItem("granite.items")).filter(function (x) { return x.name === "Calacatta Gold"; })[0]; });
    assert.ok(piece && piece.maker === "Caesarstone" && piece.addedBy === "Оля" && piece.addedAt, JSON.stringify(piece) + " err=" + (await p.textContent("#iErr")) + " formVisible=" + (await p.isVisible("#itemForm")) + " vals=" + JSON.stringify(await p.evaluate(function () { return ["iName","iMaker","iCell","iW","iH"].map(function (i) { return i + ":" + document.getElementById(i).value; }); })));
    await p.fill("#search", "caesarstone"); await p.waitForTimeout(200);
    assert.ok((await p.textContent("#grid")).indexOf("Calacatta Gold") >= 0, "search by maker failed");
    assert.ok(/Caesarstone/.test(await p.textContent("#grid .card .meta")), "maker not on card");
    await p.fill("#search", "");
    await p.click("#tabs button:nth-child(2)");
    var v = await p.textContent("#view");
    assert.ok(/Производитель/.test(v) && !/Поставщик/.test(v), "column not renamed");
    assert.ok(v.indexOf("Caesarstone") >= 0 && v.indexOf("Calacatta Gold") >= 0 && v.indexOf("Оля") >= 0, "intake row missing: " + v.slice(0, 300));
    assert.ok(v.indexOf("Поставщик 1") < 0, "demo rows still shown");
  });

  await step("open 'Add piece' form closes when switching tabs and has a Back button at the top", async function () {
    await openApp("office");
    await p.click("#add"); await p.waitForSelector("#itemForm:not([hidden])");
    await p.click("#tabs button:nth-child(2)");
    assert.ok(!(await p.isVisible("#itemForm")), "form still open after tab switch");
    assert.ok(/Приход/.test(await p.textContent("#view h2")), "intake view not shown");
    await p.click("#tabs button:nth-child(1)");
    await p.click("#add"); await p.waitForSelector("#itemForm:not([hidden])");
    var box = await p.$eval("#iBack", function (b) { var r = b.getBoundingClientRect(); return { top: r.top, text: b.textContent }; });
    assert.ok(/Назад/.test(box.text), box.text);
    await p.click("#iBack");
    assert.ok(!(await p.isVisible("#itemForm")), "back did not close the form");
    assert.ok(await p.isVisible("#grid"), "stock not visible after back");
  });

  await step("a piece added while a slow download is running is not lost", async function () {
    await openApp("office");
    await p.evaluate(function () {
      window.__fakePullDelay = 1500;
      window.SLAB_BACKEND.upsertItems([]); // чужое изменение → начнётся скачивание
    });
    await p.waitForTimeout(1000); // скачивание идёт
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ name: "Во время загрузки", kind: "Гранит", cell: "Z9", code: "S-990", st: "ok", form: "rect", img: "", size: "500 × 500", when: "12:00" });
      localStorage.setItem("granite.items", JSON.stringify(a));
    });
    await p.waitForTimeout(2500);
    await p.evaluate(function () { window.__fakePullDelay = 0; });
    var local = await p.evaluate(function () { return JSON.parse(localStorage.getItem("granite.items")).some(function (x) { return x.code === "S-990"; }); });
    assert.ok(local, "piece vanished from this device");
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return !!d.items["S-990"]; }, null, { timeout: 5000 });
  });

  await step("orders: client entered with the job, shown in the Client column for its pieces", async function () {
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "office", admin: false, email: "andrey_sazonov@icloud.com", name: "Оля" })); });
    await openApp("office");
    await p.click("#tabs button:nth-child(4)");
    await p.fill("#jobNum", "J-77"); await p.fill("#jobClient", "Smith Kitchens"); await p.click("#view .job-bar .btn.gold");
    var v = await p.textContent("#view");
    assert.ok(/J-77/.test(v) && /Smith Kitchens/.test(v), "client not on open job row: " + v.slice(0, 300));
    await p.click("#tabs button:nth-child(1)");
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ name: "Для J77", kind: "Кварц", cell: "J7", code: "S-977", st: "ok", form: "rect", img: "", size: "900 × 400", when: "10:00" });
      localStorage.setItem("granite.items", JSON.stringify(a)); window.dispatchEvent(new CustomEvent("slab:data"));
    });
    await p.fill("#search", "S-977"); await p.waitForTimeout(200);
    await p.click("#grid .card .mv"); await p.click("#pkOk");
    await p.fill("#search", "");
    var piece = await p.evaluate(function () { return JSON.parse(localStorage.getItem("granite.items")).filter(function (x) { return x.code === "S-977"; })[0]; });
    assert.strictEqual(piece.jobClient, "Smith Kitchens");
    await p.click("#tabs button:nth-child(4)");
    var rows = await p.$$eval("#view .tbl-row", function (r) { return r.map(function (x) { return x.textContent; }); });
    assert.ok(rows.some(function (t) { return /J-77/.test(t) && /Smith Kitchens/.test(t) && /Для J77/.test(t); }), rows.join(" | "));
    await p.click("#jobClose");
  });

  await step("shop worker: start/finish a job stage; admin Production tab shows live work and finished stages with who and time", async function () {
    await p.evaluate(function () {
      var raw = Storage.prototype.getItem, set = Storage.prototype.setItem;
      var d = JSON.parse(raw.call(localStorage, "__fakeDB"));
      d.users["ivan@staff.slabwise.ca"] = { id: "u-iv", email: "ivan@staff.slabwise.ca", pw: "pass12345" };
      d.profiles["u-iv"] = { id: "u-iv", email: "ivan@staff.slabwise.ca", name: "Иван", position: "Пильщик", shift: "", section: "shop", must_change: false };
      set.call(localStorage, "__fakeDB", JSON.stringify(d));
      set.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-iv", email: "ivan@staff.slabwise.ca" }));
      sessionStorage.setItem("granite.session", JSON.stringify({ section: "shop", admin: false, email: "ivan@staff.slabwise.ca", name: "Иван", position: "Пильщик" }));
      localStorage.setItem("granite.lang", "ru");
    });
    await p.goto(B + "worker.html");
    await p.waitForSelector("#startBtn");
    assert.strictEqual(await p.textContent("#myStage"), "Пильщик"); await p.fill("#job", "J-500"); await p.click("#startBtn");
    assert.ok(/Начато/.test(await p.textContent("#done")), await p.textContent("#err"));
    assert.ok(/J-500/.test(await p.textContent("#liveList")), "not in progress list");
    await p.click("#startBtn");
    assert.ok(/Уже идёт/.test(await p.textContent("#err")), "double start allowed");
    // закрытая работа из прошлого: этап, кто, сколько
    await p.evaluate(function () {
      var l = JSON.parse(localStorage.getItem("granite.log") || "[]");
      var t0 = Date.now() - 3 * 3600000;
      l.push({ time: new Date(t0).toISOString(), name: "Оля", email: "olya", job: "J-400", stage: "edge", ev: "start" });
      l.push({ time: new Date(t0 + 45 * 60000).toISOString(), name: "Оля", email: "olya", job: "J-400", stage: "edge", ev: "finish" });
      localStorage.setItem("granite.log", JSON.stringify(l));
    });
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return d.logs.filter(function (l) { return l.key === "granite.log" && l.entry.job; }).length >= 3; }, null, { timeout: 5000 });
    // админ
    await p.evaluate(function () {
      Storage.prototype.setItem.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-admin", email: "andrey_sazonov@icloud.com" }));
      sessionStorage.setItem("granite.session", JSON.stringify({ section: "admin", admin: true, email: "andrey_sazonov@icloud.com", name: "" }));
    });
    await openApp("admin");
    await p.click("#tabs button:nth-child(7)");
    var v = await p.textContent("#view");
    assert.ok(/Сейчас в работе/.test(v), "no live section");
    var live = await p.textContent("#liveTbl");
    assert.ok(/J-500/.test(live) && /Пильщик/.test(live) && /Иван/.test(live), "live row: " + live);
    var jobsT = await p.textContent("#jobsTbl");
    assert.ok(/J-400/.test(jobsT) && /45 мин/.test(jobsT), "finished job: " + jobsT);
    await p.click('#jobsTbl [data-job="J-400"]');
    var det = await p.textContent("#jobsTbl");
    assert.ok(/Полировка кромки/.test(det) && /Оля/.test(det), "detail: " + det);
    await p.fill("#statusSearch", "J-500"); await p.waitForTimeout(200);
    assert.ok((await p.textContent("#jobsTbl")).indexOf("J-400") < 0, "search filter");
  });

  await step("every tab and page has a 'How it works' help box in the current language", async function () {
    await p.evaluate(function () {
      Storage.prototype.setItem.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-admin", email: "andrey_sazonov@icloud.com" }));
      sessionStorage.setItem("granite.session", JSON.stringify({ section: "admin", admin: true, email: "andrey_sazonov@icloud.com", name: "" }));
      localStorage.setItem("granite.lang", "ru");
    });
    await openApp("office");
    assert.ok(/Как это работает/.test(await p.textContent("#stockHelp")), "stock help");
    for (var i = 2; i <= 7; i++) {
      var btn = await p.$("#tabs button:nth-child(" + i + ")");
      if (!(await btn.isVisible())) continue;
      await btn.click();
      var help = await p.$("#view details.help");
      assert.ok(help, "no help on tab " + i);
      assert.ok((await help.textContent()).length > 60, "empty help on tab " + i);
    }
    await p.click("#tabs button:nth-child(1)");
    await p.click('.lang button[data-lang="en"]');
    assert.ok(/How it works/.test(await p.textContent("#stockHelp")), "help not translated");
    await p.click('.lang button[data-lang="ru"]');
    await openApp("shop");
    assert.ok(/Отметка работы/.test(await p.textContent("#stockHelp")), "shop help should explain check-in");
    for (var pg of ["labels.html", "worker.html"]) {
      await p.goto(B + pg);
      assert.ok(await p.$("details.help"), "no help on " + pg);
    }
  });

  await step("a piece saved right after opening (before sign-in check finishes) is not lost", async function () {
    await p.evaluate(function () { Storage.prototype.setItem.call(localStorage, "__fakeProfileDelay", "1500"); });
    await p.goto(B + "app.html?s=office");
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ name: "Сразу", kind: "Гранит", cell: "Q1", code: "S-991", st: "ok", form: "rect", img: "", size: "500 × 500", when: "12:00" });
      localStorage.setItem("granite.items", JSON.stringify(a));
    });
    await p.waitForTimeout(3500);
    await p.evaluate(function () { Storage.prototype.removeItem.call(localStorage, "__fakeProfileDelay"); });
    var local = await p.evaluate(function () { return JSON.parse(localStorage.getItem("granite.items")).some(function (x) { return x.code === "S-991"; }); });
    assert.ok(local, "piece vanished");
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return !!d.items["S-991"]; }, null, { timeout: 5000 });
  });

  await step("audit: a piece with a malicious photo value cannot run script (stored XSS)", async function () {
    await openApp("office");
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ name: "XSS", kind: "Гранит", cell: "X1", code: "S-666", st: "ok", form: "rect", size: "1 × 1", when: "1",
               img: "x\" onmouseover=\"window.__xss=1\" a=\")\"><img src=x onerror=window.__xss=2>" });
      localStorage.setItem("granite.items", JSON.stringify(a)); window.dispatchEvent(new CustomEvent("slab:data"));
    });
    await p.fill("#search", "S-666"); await p.waitForTimeout(300);
    await p.hover("#grid .card .ph").catch(function () {});
    await p.waitForTimeout(300);
    assert.strictEqual(await p.evaluate(function () { return window.__xss || 0; }), 0, "script ran from img field");
    assert.strictEqual(await p.$$eval('#grid img[src="x"]', function (n) { return n.length; }), 0, "markup injected");
    await p.fill("#search", "");
  });

  await step("audit: stock counters are real (in stock, reserved, intake today)", async function () {
    await openApp("office");
    var real = await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      var today = new Date().toDateString();
      return { stock: a.filter(function (x) { return x.st !== "job" && x.st !== "brak" && x.st !== "sold"; }).length,
               resv: a.filter(function (x) { return x.resv && x.st !== "sold" && x.st !== "job" && x.st !== "brak"; }).length,
               today: a.filter(function (x) { return x.addedAt && new Date(x.addedAt).toDateString() === today; }).length };
    });
    var shown = await p.$$eval("#kpis .kpi b", function (b) { return b.map(function (x) { return +x.textContent; }); });
    assert.deepStrictEqual(shown, [real.stock, real.resv, real.today]);
    var labels = await p.$$eval("#kpis .kpi span", function (b) { return b.map(function (x) { return x.textContent; }); });
    assert.ok(/резерв/i.test(labels[1]), labels.join(","));
  });

  await step("shop worker: own counters and job list instead of stock; Add piece only when the admin ticks it", async function () {
    var POL = "pol@staff.slabwise.ca";
    async function asPol() {
      await p.evaluate(function (em) {
        var raw = Storage.prototype.getItem, set = Storage.prototype.setItem;
        var d = JSON.parse(raw.call(localStorage, "__fakeDB"));
        d.users[em] = { id: "u-pol", email: em, pw: "pass12345" };
        d.profiles["u-pol"] = { id: "u-pol", email: em, name: "Полина", position: "Полировщик", shift: "", section: "shop", must_change: false };
        set.call(localStorage, "__fakeDB", JSON.stringify(d));
        set.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-pol", email: em }));
        sessionStorage.setItem("granite.session", JSON.stringify({ section: "shop", admin: false, email: em, name: "Полина", position: "Полировщик" }));
        localStorage.setItem("granite.session", sessionStorage.getItem("granite.session"));
      }, POL);
    }
    await asPol();
    await p.evaluate(function (em) {
      var l = JSON.parse(localStorage.getItem("granite.log") || "[]"), now = Date.now();
      function e(min, job, ev) { l.push({ time: new Date(now - min * 60000).toISOString(), name: "Полина", email: em, job: job, stage: "Полировщик", ev: ev }); }
      e(30, "W-1", "start");
      e(120, "W-2", "start"); e(60, "W-2", "finish");
      e(3 * 1440 + 90, "W-3", "start"); e(3 * 1440, "W-3", "finish");
      localStorage.setItem("granite.log", JSON.stringify(l));
    }, POL);
    await openApp("shop");
    assert.ok(await p.isHidden("#shopAdd"), "Add piece visible to a worker without permission");
    assert.ok(await p.isHidden("#shopScan"), "Scan visible to a worker without permission");
    assert.ok(await p.isVisible("#shopMeasure") && await p.isVisible("#shopWork"), "measure / check-in missing");
    for (var sid of ["#segRow", "#grid", "#search"]) assert.ok(!(await p.isVisible(sid)), sid + " (stock) visible to a worker");
    assert.ok(!/Добавить кусок/.test(await p.textContent("#stockHelp")) && /Отметка работы/.test(await p.textContent("#stockHelp")), "worker help: " + await p.textContent("#stockHelp"));
    var nums = await p.$$eval("#kpis .kpi b", function (b) { return b.map(function (x) { return +x.textContent; }); });
    var lbls = (await p.$$eval("#kpis .kpi span", function (b) { return b.map(function (x) { return x.textContent; }); })).join("|");
    assert.deepStrictEqual(nums, [1, 1, 2], lbls);
    assert.ok(/в работе/i.test(lbls) && /сегодня/i.test(lbls) && /всего/i.test(lbls), lbls);
    var mine = await p.textContent("#myJobs");
    assert.ok(/W-1/.test(mine) && /W-2/.test(mine) && /W-3/.test(mine), "my jobs list: " + mine);
    // админ ставит галочку
    await p.evaluate(function () {
      Storage.prototype.setItem.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-admin", email: "andrey_sazonov@icloud.com" }));
      var v = JSON.stringify({ section: "admin", admin: true, email: "andrey_sazonov@icloud.com", name: "" });
      sessionStorage.setItem("granite.session", v); localStorage.setItem("granite.session", v);
    });
    await openApp("admin");
    await p.evaluate(function () { return window.SlabAuth.refreshStaff(); });
    await openApp("admin");
    var box = '#view input[data-perm="' + POL + '"]';
    await p.waitForSelector(box, { timeout: 5000 });
    assert.strictEqual(await p.isChecked(box), false);
    await p.check(box);
    await p.waitForFunction(function (em) { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); var v = d.kv["granite.perms"]; return v && JSON.parse(v)[em] && JSON.parse(v)[em].add === true; }, POL, { timeout: 5000 });
    await asPol();
    await openApp("shop");
    assert.ok(await p.isVisible("#shopAdd") && await p.isVisible("#shopScan"), "permission not applied");
    assert.ok(await p.isVisible("#segRow") && await p.isVisible("#search"), "stock hidden from a worker who adds pieces");
  });

  await step("photos: trashing a piece deletes its file; monthly admin cleanup removes old orphans only", async function () {
    function fakeDB() { return p.evaluate(function () { return JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); }); }
    await p.evaluate(function () {
      Storage.prototype.setItem.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-admin", email: "andrey_sazonov@icloud.com" }));
      var v = JSON.stringify({ section: "admin", admin: true, email: "andrey_sazonov@icloud.com", name: "" });
      sessionStorage.setItem("granite.session", v); localStorage.setItem("granite.session", v);
      localStorage.setItem("granite.photoCleanup", String(Date.now())); // чистка не мешает первой части
    });
    await openApp("office");
    var px = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==";
    await p.evaluate(function (img) {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ code: "S-PH1", name: "Photo piece", cell: "P1", st: "ok", img: img, addedAt: new Date().toISOString() });
      localStorage.setItem("granite.items", JSON.stringify(a));
    }, px);
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return Object.keys(d.photos).some(function (k) { return /S-PH1/.test(k); }); }, null, { timeout: 8000 });
    var path = Object.keys((await fakeDB()).photos).filter(function (k) { return /S-PH1/.test(k); })[0];
    // «В мусор»: кусок уходит из базы — его фото тоже
    await p.evaluate(function () {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]").filter(function (x) { return x.code !== "S-PH1"; });
      localStorage.setItem("granite.items", JSON.stringify(a));
    });
    await p.waitForFunction(function (pth) { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return !d.photos[pth]; }, path, { timeout: 8000 });
    // ежемесячная чистка у админа
    await p.evaluate(function () {
      var raw = Storage.prototype.getItem, set = Storage.prototype.setItem, d = JSON.parse(raw.call(localStorage, "__fakeDB")), day = 86400000;
      d.photos["items/orphan-old.jpg"] = { size: 1, created_at: new Date(Date.now() - 40 * day).toISOString() };
      d.photos["items/orphan-fresh.jpg"] = { size: 1, created_at: new Date().toISOString() };
      d.photos["items/kept.jpg"] = { size: 1, created_at: new Date(Date.now() - 40 * day).toISOString() };
      d.items["S-KEPT"] = { code: "S-KEPT", data: { code: "S-KEPT", name: "Kept", cell: "K", st: "ok", img: "photo:items/kept.jpg" }, deleted: false };
      set.call(localStorage, "__fakeDB", JSON.stringify(d));
      localStorage.setItem("granite.photoCleanup", String(Date.now() - 31 * day));
    });
    await openApp("admin");
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return !d.photos["items/orphan-old.jpg"]; }, null, { timeout: 8000 });
    var d1 = await fakeDB();
    assert.ok(d1.photos["items/orphan-fresh.jpg"], "fresh file removed (may still be uploading)");
    assert.ok(d1.photos["items/kept.jpg"], "photo of a live piece removed");
    // повторно в течение месяца не чистит
    await p.evaluate(function () {
      var raw = Storage.prototype.getItem, set = Storage.prototype.setItem, d = JSON.parse(raw.call(localStorage, "__fakeDB"));
      d.photos["items/orphan-old2.jpg"] = { size: 1, created_at: new Date(Date.now() - 40 * 86400000).toISOString() };
      set.call(localStorage, "__fakeDB", JSON.stringify(d));
    });
    await openApp("admin"); await p.waitForTimeout(800);
    assert.ok((await fakeDB()).photos["items/orphan-old2.jpg"], "cleanup ran again within a month");
    // офис/цех не чистят
    await p.evaluate(function () {
      localStorage.setItem("granite.photoCleanup", "0");
      var v = JSON.stringify({ section: "office", admin: false, email: "andrey_sazonov@icloud.com", name: "" });
      sessionStorage.setItem("granite.session", v); localStorage.setItem("granite.session", v);
    });
  });

  await step("companies: every write carries the user's company_id and photos go to the company folder", async function () {
    function fakeDB() { return p.evaluate(function () { return JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); }); }
    await p.evaluate(function () {
      var raw = Storage.prototype.getItem, set = Storage.prototype.setItem, d = JSON.parse(raw.call(localStorage, "__fakeDB"));
      d.profiles["u-admin"].company_id = "co-1"; set.call(localStorage, "__fakeDB", JSON.stringify(d));
      set.call(localStorage, "__fakeUser", JSON.stringify({ id: "u-admin", email: "andrey_sazonov@icloud.com" }));
      var v = JSON.stringify({ section: "admin", admin: true, email: "andrey_sazonov@icloud.com", name: "" });
      sessionStorage.setItem("granite.session", v); localStorage.setItem("granite.session", v);
    });
    await openApp("admin");
    var px = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==";
    await p.evaluate(function (img) {
      var a = JSON.parse(localStorage.getItem("granite.items") || "[]");
      a.push({ code: "S-CO1", name: "Company piece", cell: "C1", st: "ok", img: img, addedAt: new Date().toISOString() });
      localStorage.setItem("granite.items", JSON.stringify(a));
      var l = JSON.parse(localStorage.getItem("granite.pieceLog") || "[]");
      l.unshift({ time: new Date().toISOString(), code: "S-CO1", name: "Company piece", action: "add" });
      localStorage.setItem("granite.pieceLog", JSON.stringify(l));
      localStorage.setItem("granite.company", "Test Co");
    }, px);
    await p.waitForFunction(function () {
      var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB"));
      return d.items["S-CO1"] && (d.kvCompany || {})["granite.company"] && d.logs.some(function (l) { return l.entry && l.entry.code === "S-CO1"; });
    }, null, { timeout: 8000 });
    var d = await fakeDB();
    assert.strictEqual(d.items["S-CO1"].company_id, "co-1", "item without company");
    assert.strictEqual(d.logs.filter(function (l) { return l.entry && l.entry.code === "S-CO1"; })[0].company_id, "co-1", "log without company");
    assert.strictEqual(d.kvCompany["granite.company"], "co-1", "setting without company");
    var photo = Object.keys(d.photos).filter(function (k) { return /S-CO1/.test(k); })[0];
    assert.ok(photo && photo.indexOf("co-1/items/") === 0, "photo not in company folder: " + photo);
  });

  await step("orders: admin imports open jobs from a Moraware export; list is shared, client fills in, office re-imports and clears; journal records who", async function () {
    var fs = require("fs");
    fs.writeFileSync("/tmp/moraware-open-jobs.csv", "﻿Job Name,Job #,Account,Template Date\r\nSmith Kitchen,M-4521,\"Smith, John\",12/03/2026\r\nLee Vanity,M-4522,Lee Design,\r\n,,,\r\n");
    fs.writeFileSync("/tmp/old.xls", Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0]));
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "admin", admin: true, email: "andrey_sazonov@icloud.com", name: "" })); });
    await openApp("admin");
    await p.click("#tabs button:nth-child(4)");
    await p.setInputFiles("#jobFile", "/tmp/old.xls");
    await p.waitForFunction(function () { return /\.xlsx/.test(document.getElementById("jobImportErr").textContent); }, null, { timeout: 3000 });
    await p.setInputFiles("#jobFile", "/tmp/moraware-open-jobs.csv");
    await p.waitForSelector("#jobColJob");
    assert.strictEqual(await p.$eval("#jobColJob", function (s) { return s.options[s.selectedIndex].textContent; }), "Job #");
    assert.strictEqual(await p.$eval("#jobColClient", function (s) { return s.options[s.selectedIndex].textContent; }), "Account");
    assert.ok(/2/.test(await p.textContent("#jobImportCount")), await p.textContent("#jobImportCount"));
    await p.click("#jobImportOk");
    var rows = await p.$$eval("#view .tbl-row", function (r) { return r.map(function (x) { return x.textContent; }); });
    assert.ok(rows.some(function (t) { return /M-4521/.test(t) && /Smith, John/.test(t); }), rows.join(" | "));
    assert.ok(rows.some(function (t) { return /M-4522/.test(t) && /Lee Design/.test(t); }), rows.join(" | "));
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); var v = d.kv["granite.jobs"]; return v && JSON.parse(v).jobs.length === 2; }, null, { timeout: 5000 });
    await p.fill("#jobNum", "m-4522");
    assert.strictEqual(await p.inputValue("#jobClient"), "Lee Design");
    await p.evaluate(function () { sessionStorage.setItem("granite.session", JSON.stringify({ section: "office", admin: false, email: "andrey_sazonov@icloud.com", name: "Оля" })); });
    await openApp("office");
    await p.click("#tabs button:nth-child(4)");
    assert.ok(/M-4521/.test(await p.textContent("#view")), "office does not see imported jobs");
    assert.ok(/andrey_sazonov@icloud\.com/.test(await p.textContent("#jobImportMsg")), "who imported is not shown: " + await p.textContent("#jobImportMsg"));
    // офис со своим логином перезагружает и очищает список — оба действия в журнале с именем
    await p.setInputFiles("#jobFile", "/tmp/moraware-open-jobs.csv");
    await p.waitForSelector("#jobColJob"); await p.click("#jobImportOk");
    assert.ok(/Оля/.test(await p.textContent("#jobImportMsg")), await p.textContent("#jobImportMsg"));
    await p.click("#jobImportClear");
    assert.ok(!/M-4521/.test(await p.textContent("#view .tbl")), "list not cleared");
    await p.waitForFunction(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return d.kv["granite.jobs"] == null; }, null, { timeout: 5000 });
    await p.click("#tabs button:nth-child(3)");
    var log = await p.$$eval("#view .tbl-row", function (r) { return r.map(function (x) { return x.textContent; }); });
    assert.ok(log.some(function (t) { return /Загружен список работ: 2/.test(t) && /moraware-open-jobs\.csv/.test(t) && /Оля/.test(t); }), log.slice(0, 5).join(" | "));
    assert.ok(log.some(function (t) { return /Очищен список работ/.test(t) && /Оля/.test(t); }), log.slice(0, 5).join(" | "));
    assert.ok(log.some(function (t) { return /Загружен список работ: 2/.test(t) && /andrey_sazonov/.test(t); }), "admin import missing from journal");
  });

  await step("no page errors", async function () { assert.deepStrictEqual(errs, []); });
  await b.close(); srv.kill();
  results.forEach(function (r) { console.log(r); });
  var f = results.filter(function (r) { return r.indexOf("FAIL") === 0; }).length;
  console.log(f ? f + " failed" : "all " + results.length + " passed");
  process.exit(f ? 1 : 0);
})();
