// Run: NODE_PATH=$(npm root -g) node tests/sections.spec.js [home]   ("home" = only the home-page steps)
var { chromium } = require("playwright");
var { spawn, execSync } = require("child_process");
var assert = require("assert");
var path = require("path");
var ONLY_HOME = process.argv[2] === "home";
execSync("rm -rf /tmp/sw-sec2 && cp -r " + path.resolve(__dirname, "..") + " /tmp/sw-sec2 && rm -rf /tmp/sw-sec2/.git /tmp/sw-sec2/.superpowers");
var srv = spawn("python3", ["-m", "http.server", "8770"], { cwd: "/tmp/sw-sec2", stdio: "ignore" });
var B = "http://localhost:8770/";
var results = [];
async function step(n, f) { try { await f(); results.push("PASS " + n); } catch (e) { results.push("FAIL " + n + " - " + String(e && e.message || e).split("\n")[0]); } }

(async function () {
  await new Promise(function (r) { setTimeout(r, 700); });
  var b = await chromium.launch();
  var ctx = await b.newContext(); await ctx.addInitScript({ content: require("./fake-init.js")({}) }); var p = await ctx.newPage();
  var errs = []; p.on("pageerror", function (e) { errs.push(e.message); });
  async function home(lang) {
    await p.goto(B + "index.html"); await p.waitForTimeout(300);
    await p.click('#langs button[data-lang="' + (lang || "ru") + '"], .lang button[data-lang="' + (lang || "ru") + '"]');
  }
  async function signIn(btn, email, pw) {
    await p.waitForLoadState("load");
    await p.waitForFunction(function () { return !!window.SlabAuth && !!document.getElementById("goShop"); });
    await p.click(btn); await p.waitForSelector("#login.open");
    if (email !== null) await p.fill("#email", email);
    await p.fill("#pw", pw);
    assert.strictEqual(await p.inputValue("#pw"), pw, "password not typed");
    await p.click("#submitBtn");
    await settle();
  }
  // Ждём конца проверки пароля (PBKDF2 занимает до нескольких секунд): ушли со страницы, или кнопка снова активна
  async function settle() {
    await p.waitForFunction(function () {
      if (!/index\.html/.test(location.href)) return true;
      var b = document.getElementById("submitBtn"); return b && !b.disabled;
    }, null, { timeout: 30000 }).catch(function () {});
    await p.waitForTimeout(200);
  }

  await step("home has Office / Admin / Shop floor buttons in 4 languages, no 'view without signing in'", async function () {
    var want = { ru: ["Офис", "Админ", "Цех"], fr: ["Bureau", "Admin", "Atelier"], en: ["Office", "Admin", "Shop floor"], es: ["Oficina", "Admin", "Taller"] };
    for (var l of ["ru", "fr", "en", "es"]) {
      await home(l);
      var got = [await p.textContent("#goOffice"), await p.textContent("#goAdmin"), await p.textContent("#goShop")].map(function (s) { return s.trim(); });
      assert.deepStrictEqual(got, want[l], l);
    }
    assert.ok(!(await p.isVisible("#demoBtn")), "demo button still visible");
  });

  await step("admin first sign-in sets the password and opens the admin section", async function () {
    await home("ru");
    await p.click("#goAdmin"); await p.waitForSelector("#login.open");
    await p.waitForSelector("#pw2", { state: "visible", timeout: 5000 });
    await p.fill("#email", "andrey_sazonov@icloud.com");
    await p.fill("#pw", "adminpass1"); await p.fill("#pw2", "adminpass1"); await p.click("#submitBtn");
    await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }).catch(async function () { throw new Error("stuck at " + p.url() + " err=" + (await p.textContent("#err").catch(function(){return "?";})) + " mode=" + (await p.textContent("#modeNote").catch(function(){return "?";}))); });
  });

  if (!ONLY_HOME) {
    await step("admin adds a shop-floor worker with a temporary password", async function () {
      await p.waitForSelector("#staffForm", { timeout: 5000 });
      await p.fill("#sfName", "Иван"); await p.fill("#sfEmail", "ivan@x.ca");
      await p.selectOption("#sfSection", "shop"); await p.fill("#sfPosition", "Пильщик"); await p.fill("#sfPw", "temp12345");
      await p.click("#sfAdd"); await p.waitForFunction(function () { return /Иван/.test((document.getElementById("sfMsg") || {}).textContent || ""); }, null, { timeout: 30000 });
      assert.ok((await p.textContent("#view")).indexOf("ivan@x.ca") >= 0, "worker not listed");
      await p.fill("#sfName", "Оля"); await p.fill("#sfEmail", "olya@x.ca");
      await p.selectOption("#sfSection", "office"); await p.fill("#sfPw", "temp12345");
      await p.click("#sfAdd"); await p.waitForFunction(function () { return /Оля/.test((document.getElementById("sfMsg") || {}).textContent || ""); }, null, { timeout: 30000 });
      await p.click("#logoutBtn"); await p.waitForURL(/index\.html/);
    });
  }

  await step("worker with right password on the wrong button is refused", async function () {
    if (ONLY_HOME) {
      await home("ru");
      await p.evaluate(function () { return window.SlabAuth.addStaff({ name: "Иван", email: "ivan@x.ca", section: "shop", tempPw: "temp12345" }); });
    }
    await home("ru");
    await signIn("#goOffice", "ivan@x.ca", "temp12345");
    assert.ok(/Цех/.test(await p.textContent("#err")), "message: " + await p.textContent("#err"));
    assert.ok(/index\.html/.test(p.url()), "left the home page");
    assert.strictEqual(await p.evaluate(function () { return window.SlabAuth.session(); }), null);
  });

  await step("temporary password forces a change; then the worker lands in the shop floor", async function () {
    await home("ru");
    await signIn("#goShop", "ivan@x.ca", "temp12345");
    assert.ok(await p.isVisible("#newPw"), "no change-password step");
    await p.fill("#newPw", "mypass999"); await p.fill("#newPw2", "mypass999"); await p.click("#submitBtn");
    await p.waitForURL(/app\.html\?s=shop/, { timeout: 15000 });
  });

  await step("Spanish sign-in form is translated", async function () {
    await home("es"); await p.evaluate(function () { window.SlabAuth.logout(); });
    await p.click("#goShop"); await p.waitForSelector("#login.open");
    assert.ok(/Taller/.test(await p.textContent("#loginTitle")), await p.textContent("#loginTitle"));
    await p.click("#cancelBtn");
  });

  if (!ONLY_HOME) {
    await step("shop floor: worker without the admin's tick sees measure + check-in only, hides office tabs", async function () {
      await home("ru"); await signIn("#goShop", "ivan@x.ca", "mypass999");
      await p.waitForURL(/app\.html\?s=shop/, { timeout: 15000 }); await p.waitForTimeout(400);
      for (var id of ["#shopMeasure", "#shopWork"]) assert.ok(await p.isVisible(id), id + " hidden");
      for (var id2 of ["#shopScan", "#shopAdd"]) assert.ok(!(await p.isVisible(id2)), id2 + " visible without permission");
      assert.ok(!(await p.isVisible("text=Каталог")), "catalog tab visible on shop floor");
      assert.ok(/Иван/.test(await p.textContent("#who")), "name not shown");
    });

    await step("shop-floor session cannot open the office or admin section", async function () {
      for (var s of ["office", "admin"]) {
        await p.goto(B + "app.html?s=" + s); await p.waitForURL(/index\.html/, { timeout: 5000 });
      }
    });

    await step("office sees stock and catalog, no scanner / camera / staff", async function () {
      await p.evaluate(function () { window.SlabAuth.logout(); });
      await home("ru"); await signIn("#goOffice", "olya@x.ca", "temp12345");
      await p.fill("#newPw", "olyapass1"); await p.fill("#newPw2", "olyapass1"); await p.click("#submitBtn");
      await p.waitForURL(/app\.html\?s=office/, { timeout: 15000 }); await p.waitForTimeout(400);
      for (var id of ["#scan", "#camBtn", "#galBtn", "#measureBtn"]) assert.ok(!(await p.isVisible(id)), id + " visible in office");
      assert.ok(await p.isVisible("text=Каталог"), "no catalog tab");
      assert.ok(!(await p.isVisible("text=Персонал")), "staff tab visible in office");
    });

    await step("no session -> back to home", async function () {
      await p.evaluate(function () { window.SlabAuth.logout(); });
      await p.goto(B + "app.html?s=office"); await p.waitForURL(/index\.html/, { timeout: 5000 });
    });

    await step("admin removes a worker -> that worker can no longer sign in", async function () {
      await home("ru"); await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
      await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForTimeout(400);
      await p.click('#view [data-del="ivan@x.ca"]'); await p.waitForTimeout(300);
      await p.click("#logoutBtn"); await p.waitForURL(/index\.html/);
      await signIn("#goShop", "ivan@x.ca", "mypass999");
      assert.ok(/index\.html/.test(p.url()), "removed worker signed in");
    });

    await step("trial bar: 14 free days, then the first month for $1; no 'need more time' extension", async function () {
      await home("ru"); await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
      await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForTimeout(400);
      var tb = await p.textContent("#trialBar");
      assert.ok(/14|13/.test(tb) && /\$1/.test(tb), tb);
      assert.ok(!(await p.isVisible("#trialMore")), "extension button still shown");
    });

    await step("language switch translates the section header", async function () {
      await p.click('.lang button[data-lang="en"]');
      assert.ok(/Sign out/i.test(await p.textContent("#logoutBtn")), await p.textContent("#logoutBtn"));
      assert.ok(/Free: \d+ days left/.test(await p.textContent("#trialBar")), await p.textContent("#trialBar"));
    });
  }

  if (!ONLY_HOME) {
    await step("admin can open the Office and Shop floor sections from the header", async function () {
      await home("ru"); await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
      await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 });
      await p.goto(B + "app.html?s=office"); await p.waitForTimeout(400);
      assert.ok(!(await p.isVisible("#trialBar")), "trial bar shown in office");
      await p.goto(B + "app.html?s=admin");
      await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForTimeout(300);
      await p.click("#secOffice"); await p.waitForURL(/app\.html\?s=office/, { timeout: 5000 }); await p.waitForTimeout(300);
      assert.ok(await p.isVisible("#labelsBtn"), "QR labels not reachable for admin");
      await p.click("#secShop"); await p.waitForURL(/app\.html\?s=shop/, { timeout: 5000 }); await p.waitForTimeout(300);
      assert.ok(await p.isVisible("#shopAdd"), "shop tools not reachable for admin");
    });

    await step("office can record incoming pieces by hand (no camera buttons)", async function () {
      await p.goto(B + "app.html?s=office"); await p.waitForTimeout(300);
      assert.ok(await p.isVisible("#add"), "no + Add in office");
      await p.click("#add"); await p.waitForTimeout(200);
      assert.ok(await p.isVisible("#iName"), "form not open");
      assert.ok(!(await p.isVisible("#iMeasure")) && !(await p.isVisible("#iScan")), "camera actions shown in office");
    });

    await step("after the trial ends: pay screen opens and adding is locked everywhere", async function () {
      await p.evaluate(function () { localStorage.setItem("granite.trialStart", String(Date.now() - 15 * 86400000)); localStorage.removeItem("granite.trialExt"); });
      await p.goto(B + "app.html?s=office"); await p.waitForTimeout(400);
      assert.ok(!(await p.isVisible("#payScreen")) && !(await p.isVisible("#trialBar")), "pay screen / trial bar must be on the admin page only");
      assert.ok(!(await p.isVisible("#add")), "+ Add still available in office");
      await p.goto(B + "app.html?s=admin"); await p.waitForTimeout(400);
      assert.ok(await p.isVisible("#payScreen"), "pay screen not shown on the admin page");
      assert.ok(/\$1/.test(await p.textContent("#payScreen")), "pay screen does not offer the $1 month: " + await p.textContent("#payScreen"));
      assert.ok(await p.isVisible("#trialBar"), "trial bar not on the admin page");
      await p.goto(B + "app.html?s=shop"); await p.waitForTimeout(400);
      assert.ok(!(await p.isVisible("#shopAdd")) && !(await p.isVisible("#shopMeasure")), "shop can still add after trial");
      await p.evaluate(function () { localStorage.setItem("granite.trialStart", String(Date.now())); });
    });

    await step("admin page: About tab with the detailed guide and a feedback/support button; office has no such tab", async function () {
      await p.goto(B + "app.html?s=admin"); await p.waitForTimeout(500);
      await p.click('.lang button[data-lang="en"]');
      await p.click("#tabAbout");
      var txt = await p.textContent("#aboutView");
      assert.ok(/How SlabTrail works/.test(txt) && /14 days/.test(txt) && /\$1/.test(txt) && /Moraware/.test(txt), txt.slice(0, 300));
      assert.ok(/ready to take your wishes into account/.test(txt), "no wishes/feedback paragraph");
      var href = await p.getAttribute("#aboutFeedback", "href");
      assert.ok(/^mailto:support@slabtrail\.com\?subject=/.test(href), href);
      await p.click('.lang button[data-lang="ru"]');
      assert.ok(/Подробное описание работы нашего сайта/.test(await p.textContent("#view")), "About not re-rendered in Russian");
      assert.ok(/Оставить отзыв/.test(await p.textContent("#aboutFeedback")));
      var CUS = { en: /website made just for your company/, fr: /site web conçu rien que pour votre entreprise/, es: /sitio web hecho solo para su empresa/, ru: /сайт, сделанный только для вашей компании/ };
      for (var cl of ["en", "fr", "es", "ru"]) {
        await p.click('.lang button[data-lang="' + cl + '"]');
        assert.ok(CUS[cl].test(await p.textContent("#aboutView")), cl + ": no custom-website paragraph");
        var ch = await p.getAttribute("#aboutCustom", "href");
        assert.ok(/^mailto:support@slabtrail\.com\?subject=/.test(ch), cl + " custom href " + ch);
      }
      await p.goto(B + "app.html?s=office"); await p.waitForTimeout(400);
      assert.strictEqual(await p.$("#tabAbout"), null, "office sees the About tab");
    });

    await step("office home: big Moraware import button; it opens Orders and the file picker", async function () {
      await p.goto(B + "app.html?s=office"); await p.waitForTimeout(500);
      await p.click('.lang button[data-lang="en"]');
      assert.ok(await p.isVisible("#officeImport"), "no import button on the office home");
      assert.ok(/Moraware/.test(await p.textContent("#officeImport")), await p.textContent("#officeImport"));
      var fc = p.waitForEvent("filechooser", { timeout: 5000 });
      await p.click("#officeImport");
      await fc;
      assert.ok(await p.isVisible("#jobImport"), "Orders import panel not shown");
      assert.ok(!(await p.isVisible("#officeImport")), "home button still visible on the Orders tab");
      await p.goto(B + "app.html?s=shop"); await p.waitForTimeout(400);
      assert.ok(!(await p.isVisible("#officeImport")), "shop floor sees the import button");
    });

    await step("company on a free (house) plan: no trial bar, no lock even after the trial dates", async function () {
      await p.evaluate(function () {
        var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); d.companyPlan = "free"; Object.keys(d.profiles).forEach(function (k) { d.profiles[k].company_id = "co-1"; });
        Storage.prototype.setItem.call(localStorage, "__fakeDB", JSON.stringify(d));
        localStorage.setItem("granite.trialStart", String(Date.now() - 400 * 86400000));
      });
      await p.goto(B + "app.html?s=admin"); await p.waitForTimeout(600);
      assert.ok(!(await p.isVisible("#trialBar")), "trial bar shown for a free company");
      assert.ok(!(await p.isVisible("#payScreen")), "pay screen shown for a free company");
      await p.goto(B + "app.html?s=office"); await p.waitForTimeout(600);
      assert.ok(await p.isVisible("#add"), "free company is locked");
      await p.evaluate(function () {
        var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); delete d.companyPlan; Object.keys(d.profiles).forEach(function (k) { delete d.profiles[k].company_id; }); localStorage.removeItem("granite.plan");
        Storage.prototype.setItem.call(localStorage, "__fakeDB", JSON.stringify(d));
        localStorage.setItem("granite.trialStart", String(Date.now()));
      });
    });
  }

    await step("prices say USD; cancelled subscriber is not promised $1 again; failed payment asks to update the card", async function () {
      async function setCo(status, delDays) {
        await p.evaluate(function (a) {
          var st = a[0], d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); d.companyStatus = st;
          if (a[1]) d.deleteAfterIso = new Date(Date.now() + a[1] * 86400000 - 3600000).toISOString(); else delete d.deleteAfterIso; Object.keys(d.profiles).forEach(function (k) { d.profiles[k].company_id = "co-1"; });
          Storage.prototype.setItem.call(localStorage, "__fakeDB", JSON.stringify(d));
          localStorage.setItem("granite.lang", "en"); localStorage.setItem("granite.trialStart", String(Date.now() - 400 * 86400000)); localStorage.removeItem("granite.trialSrv");
        }, [status, delDays || 0]);
        await p.goto(B + "app.html?s=admin"); await p.waitForTimeout(700); await p.goto(B + "app.html?s=admin"); await p.waitForTimeout(700);
      }
      try {
      await setCo("trial");
      assert.ok(/\$149 USD/.test(await p.textContent("#payText")), "trial-over text has no USD: " + await p.textContent("#payText"));
      await setCo("canceled");
      var ct = await p.textContent("#payText") + " " + await p.textContent("#payBtn") + " " + await p.textContent("#payTitle");
      assert.ok(!/\$1\b/.test(ct), "cancelled subscriber is offered $1 again: " + ct);
      assert.ok(/149 USD/.test(ct), "renewal price missing: " + ct);
      assert.ok(await p.isHidden("#delBar"), "no deletion date yet — no red banner");
      await setCo("canceled", 12);
      assert.ok(await p.isVisible("#delBar"), "red deletion banner missing");
      var del = await p.textContent("#delBar");
      assert.ok(/12 day/.test(del) && /deleted/i.test(del), "deletion banner text: " + del);
      assert.ok(/deleted/i.test(await p.textContent("#payText")), "pay screen should warn about deletion: " + await p.textContent("#payText"));
      await setCo("past_due");
      var dt = await p.textContent("#payTitle") + " " + await p.textContent("#payBtn");
      assert.ok(/card/i.test(dt), "failed payment should ask to update the card: " + dt);
      } finally {
      await p.evaluate(function () {
        var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); delete d.companyStatus; delete d.deleteAfterIso; Object.keys(d.profiles).forEach(function (k) { delete d.profiles[k].company_id; });
        Storage.prototype.setItem.call(localStorage, "__fakeDB", JSON.stringify(d));
        localStorage.removeItem("granite.coStatus"); localStorage.removeItem("granite.deleteAt"); localStorage.setItem("granite.trialStart", String(Date.now())); localStorage.setItem("granite.lang", "ru");
      });
      await p.goto(B + "app.html?s=admin"); await p.waitForTimeout(500);
      }
    });

  if (!ONLY_HOME) {
    await step("staff tab and view share one name; messages follow the language", async function () {
      await p.goto(B + "app.html?s=admin"); await p.waitForTimeout(300);
      await p.click('.lang button[data-lang="ru"]');
      var tab = (await p.$$eval("#tabs .tab", function (t) { return t[4].textContent; })).trim();
      var title = (await p.textContent("#view .view-title")).trim();
      assert.strictEqual(tab, title, "tab '" + tab + "' vs title '" + title + "'");
      await p.fill("#sfName", "Петя"); await p.fill("#sfEmail", "petya@x.ca"); await p.fill("#sfPw", "temp12345");
      await p.click("#sfAdd"); await p.waitForFunction(function () { return /Петя/.test(document.getElementById("sfMsg").textContent); }, null, { timeout: 30000 });
      await p.click('.lang button[data-lang="en"]');
      assert.ok(/Added/.test(await p.textContent("#sfMsg")), "staff message not translated: " + await p.textContent("#sfMsg"));
      await p.click('.lang button[data-lang="ru"]');
    });

    await step("admin can reset an employee's temporary password from the staff list", async function () {
      await p.click('#view [data-reset="petya@x.ca"]');
      await p.waitForSelector("#resetPw", { timeout: 3000 });
      await p.fill("#resetPw", "again1234"); await p.click("#resetOk");
      await p.waitForFunction(function () { return /временный пароль для Петя сохранён/.test(document.getElementById("sfMsg").textContent); }, null, { timeout: 30000 });
      var r = await p.evaluate(function () { return window.SlabAuth.login("shop", "petya@x.ca", "again1234"); });
      assert.strictEqual(r.mustChange, true, JSON.stringify(r));
    });

    await step("admin check-in on the worker page uses the translated admin name", async function () {
      await p.click('.lang button[data-lang="en"]');
      await p.goto(B + "worker.html"); await p.waitForTimeout(300);
      var t = await p.evaluate(function () { return document.body.innerText; });
      assert.ok(t.indexOf("Админ") < 0, "untranslated 'Админ' on an English page");
      await p.goto(B + "app.html?s=admin"); await p.click('.lang button[data-lang="ru"]');
    });

    await step("links page uses only own photos", async function () {
      var s = require("fs").readFileSync(path.resolve(__dirname, "../links.html"), "utf8");
      assert.ok(!/unsplash|pexels/.test(s), "external images still referenced");
    });
  }

  await step("company name: admin renames it, home shows the new name on any device; clearing hides it", async function () {
    await home("ru"); await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
    await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForSelector("#companyBox input", { timeout: 5000 });
    await p.fill("#companyBox input", "Rockartz"); await p.click("#companyBox button"); await p.waitForTimeout(800);
    await p.fill("#companyBox input", "Stone Works"); await p.click("#companyBox button"); await p.waitForTimeout(800);
    // другое устройство: пустой кэш браузера, название берётся с сервера
    await p.evaluate(function () { Storage.prototype.removeItem.call(localStorage, "granite.company"); });
    await home("ru"); await p.waitForTimeout(500);
    assert.strictEqual(await p.getAttribute("#companyTitle", "aria-label"), "Stone Works");
    assert.ok(await p.isVisible("#companyTitle"), "title hidden");
    await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
    await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForSelector("#companyBox input", { timeout: 5000 });
    assert.strictEqual(await p.inputValue("#companyBox input"), "Stone Works");
    // чужое устройство без кода компании (не сканировало QR): название фабрики не показываем
    await p.evaluate(function () { Storage.prototype.removeItem.call(localStorage, "granite.company"); localStorage.removeItem("granite.co"); });
    await home("ru"); await p.waitForTimeout(500);
    assert.ok(!(await p.isVisible("#companyTitle")), "company name shown to a stranger without a company code");
    await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
    await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForSelector("#companyBox input", { timeout: 5000 });
    await p.fill("#companyBox input", ""); await p.click("#companyBox button"); await p.waitForTimeout(800);
    await home("ru"); await p.waitForTimeout(500);
    assert.ok(!(await p.isVisible("#companyTitle")), "cleared name still shown");
  });

  await step("worker without e-mail: login filled from the name, then signs in by login only", async function () {
    await home("ru"); await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
    await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForSelector("#staffForm", { timeout: 5000 });
    await p.fill("#sfName", "Пётр Иванов");
    assert.strictEqual(await p.inputValue("#sfEmail"), "petr.ivanov");
    await p.selectOption("#sfSection", "shop"); await p.fill("#sfPw", "temp12345");
    await p.click("#sfAdd"); await p.waitForFunction(function () { return /Пётр/.test((document.getElementById("sfMsg") || {}).textContent || ""); }, null, { timeout: 10000 });
    var view = await p.textContent("#view");
    assert.ok(view.indexOf("petr.ivanov") >= 0 && view.indexOf("staff.slabwise.ca") < 0, "login not shown cleanly");
    await p.fill("#sfName", "Другой"); await p.fill("#sfEmail", "Petr.Ivanov"); await p.fill("#sfPw", "temp12345");
    await p.click("#sfAdd"); await p.waitForFunction(function () { return /занят/.test((document.getElementById("sfMsg") || {}).textContent || ""); }, null, { timeout: 10000 });
    await p.click("#logoutBtn"); await p.waitForURL(/index\.html/);
    await home("ru");
    await p.click("#goShop"); await p.waitForSelector("#login.open");
    assert.strictEqual((await p.textContent("#emailLabel")).trim(), "Логин");
    await p.click("#cancelBtn");
    await signIn("#goShop", "Petr.Ivanov", "temp12345");
    assert.ok(await p.isVisible("#newPw"), "no change-password step");
    await p.fill("#newPw", "petrpass9"); await p.fill("#newPw2", "petrpass9"); await p.click("#submitBtn");
    await p.waitForURL(/app\.html\?s=shop/, { timeout: 15000 });
  });

  await step("admin staff page shows one QR code that opens the site", async function () {
    await home("ru"); await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
    await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForSelector("#staffForm", { timeout: 5000 });
    assert.strictEqual(await p.locator("#siteQr").count(), 1, "no site QR block");
    await p.waitForFunction(function () { return localStorage.getItem("granite.co") === "main"; }, null, { timeout: 5000 }).catch(function () {});
    assert.strictEqual(await p.getAttribute("#siteQr", "data-url"), "https://slabtrail.com/?c=main", await p.evaluate(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return "co=" + localStorage.getItem("granite.co") + " profiles=" + JSON.stringify(Object.keys(d.profiles).map(function (k) { return [d.profiles[k].email, d.profiles[k].company_id]; })); }));
    await p.waitForFunction(function () { var q = document.querySelector("#siteQr .qrimg"); return q && q.querySelector("img[src^='data:'], canvas"); }, null, { timeout: 5000 });
    assert.strictEqual(await p.locator("#view .qrimg").count(), 1, "QR must be one, not per employee");
    assert.ok(/slabtrail\.com/.test(await p.textContent("#siteQr")), "no address under QR");
    assert.strictEqual(await p.getAttribute("#supportLink", "href"), "mailto:support@slabtrail.com", "no support on the admin page");
    async function at() { return p.evaluate(function () { return document.activeElement && document.activeElement.id; }); }
    await p.focus("#sfName"); await p.keyboard.press("ArrowDown"); assert.strictEqual(await at(), "sfEmail", "arrow down in admin staff form");
    await p.keyboard.press("ArrowDown"); assert.strictEqual(await at(), "sfSection");
    await p.keyboard.press("ArrowDown"); assert.strictEqual(await at(), "sfPosition", "arrow down must leave the section list");
    await p.keyboard.press("ArrowUp"); await p.keyboard.press("ArrowUp"); assert.strictEqual(await at(), "sfEmail");
    await p.click("#logoutBtn"); await p.waitForURL(/index\.html/);
  });

  await step("worker page: no stage list, the position the admin typed is the stage", async function () {
    await home("ru"); await signIn("#goAdmin", "andrey_sazonov@icloud.com", "adminpass1");
    await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 }); await p.waitForSelector("#staffForm", { timeout: 5000 });
    await p.fill("#sfName", "Олег"); await p.fill("#sfEmail", "oleg"); await p.fill("#sfPosition", "Полировщик"); await p.fill("#sfPw", "temp12345");
    await p.click("#sfAdd"); await p.waitForFunction(function () { return /Олег/.test((document.getElementById("sfMsg") || {}).textContent || ""); }, null, { timeout: 10000 });
    await p.click("#logoutBtn"); await p.waitForURL(/index\.html/);
    await home("ru"); await signIn("#goShop", "oleg", "temp12345");
    await p.fill("#newPw", "olegpass9"); await p.fill("#newPw2", "olegpass9"); await p.click("#submitBtn");
    await p.waitForURL(/app\.html\?s=shop/, { timeout: 15000 });
    await p.goto(B + "worker.html"); await p.waitForSelector("#startBtn");
    assert.strictEqual(await p.locator("#stage").count(), 0, "stage list still there");
    assert.ok((await p.textContent("#myStage")).indexOf("Полировщик") >= 0, "position not shown as the stage");
    await p.fill("#job", "4512"); await p.click("#startBtn");
    var last = await p.evaluate(function () { var l = JSON.parse(localStorage.getItem("granite.log") || "[]"); return l[l.length - 1]; });
    assert.strictEqual(last.stage, "Полировщик"); assert.strictEqual(last.job, "4512"); assert.strictEqual(last.ev, "start");
    assert.ok((await p.textContent("#liveList")).indexOf("Полировщик") >= 0, "running job does not show the position");
  });

  await step("admin forgot password: reset e-mail requested, link page sets a new password, then sign in with it", async function () {
    await p.evaluate(function () { window.SlabAuth && window.SlabAuth.logout(); });
    await home("ru");
    await p.waitForFunction(function () { return !!window.SlabAuth && !!document.getElementById("goAdmin"); });
    await p.click("#goAdmin"); await p.waitForSelector("#login.open");
    await p.click("#forgotBtn");
    assert.ok(/e-mail/i.test(await p.textContent("#err")), "asks for the e-mail first: " + await p.textContent("#err"));
    await p.fill("#email", "andrey_sazonov@icloud.com"); await p.click("#forgotBtn");
    await p.waitForFunction(function () { return /отправ/i.test(document.getElementById("err").textContent + document.getElementById("modeNote").textContent); }, null, { timeout: 5000 });
    var call = await p.evaluate(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return (d.resets || []).slice(-1)[0]; });
    assert.ok(call && call.email === "andrey_sazonov@icloud.com" && /\/reset\.html$/.test(call.redirectTo), JSON.stringify(call));
    // переход по ссылке из письма: Supabase создаёт сессию восстановления
    await p.evaluate(function () {
      var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB"));
      var u = d.users["andrey_sazonov@icloud.com"];
      Storage.prototype.setItem.call(localStorage, "__fakeUser", JSON.stringify({ id: u.id, email: u.email }));
    });
    await p.goto(B + "reset.html"); await p.waitForSelector("#rPw");
    await p.fill("#rPw", "short"); await p.fill("#rPw2", "short"); await p.click("#rOk");
    assert.ok(/8/.test(await p.textContent("#rErr")), "short password accepted");
    await p.fill("#rPw", "brandnew99"); await p.fill("#rPw2", "brandnew9"); await p.click("#rOk");
    assert.ok(/совпада/i.test(await p.textContent("#rErr")), "mismatch accepted");
    await p.fill("#rPw2", "brandnew99"); await p.click("#rOk");
    await p.waitForURL(/index\.html/, { timeout: 10000 });
    await home("ru"); await signIn("#goAdmin", "andrey_sazonov@icloud.com", "brandnew99");
    await p.waitForURL(/app\.html\?s=admin/, { timeout: 15000 });
    await p.click("#logoutBtn"); await p.waitForURL(/index\.html/);
    // вернуть пароль для следующих шагов
    await p.evaluate(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); d.users["andrey_sazonov@icloud.com"].pw = "adminpass1"; Storage.prototype.setItem.call(localStorage, "__fakeDB", JSON.stringify(d)); });
  });

  await step("reset page without a valid link says the link is expired", async function () {
    await p.evaluate(function () { localStorage.removeItem("__fakeUser"); });
    await p.goto(B + "reset.html"); await p.waitForTimeout(500);
    assert.ok(/ссылк/i.test(await p.textContent("#rErr")) && await p.isHidden("#rForm"), "no expired-link message");
  });

  await step("home: big 'How to get started' button top-left opens the steps (connect, admin sign-in, 14 days free, staff), no way to write to us", async function () {
    var c4 = await b.newContext({ viewport: { width: 1200, height: 800 } }); var g = await c4.newPage();
    await g.goto(B + "index.html"); await g.waitForTimeout(300);
    var box = await g.locator("#guideBtn").boundingBox();
    assert.ok(box && box.x < 60 && box.y < 60 && box.height >= 40, "button not big in the top-left: " + JSON.stringify(box));
    assert.ok(/How to get started/.test(await g.textContent("#guideBtn")));
    await g.click("#guideBtn"); await g.waitForSelector("#guide:not([hidden])");
    var t = await g.textContent("#guide");
    assert.ok(/Connect your company/.test(t) && /Administrator sign-in/.test(t) && /14 days free/.test(t) && /\$1/.test(t) && /Add your team/.test(t), t.slice(0, 300));
    assert.strictEqual(await g.locator("#guide a[href^='mailto:']").count(), 0, "guide must not offer writing to us");
    assert.ok(!/@/.test(t), "guide shows an e-mail address");
    await g.keyboard.press("Escape"); assert.ok(await g.isHidden("#guide"), "Esc does not close");
    await g.click('.lang button[data-lang="ru"]');
    assert.ok(/Как начать/.test(await g.textContent("#guideBtn")), await g.textContent("#guideBtn"));
    await g.click("#guideBtn"); assert.ok(/Подключите компанию/.test(await g.textContent("#guide")));
    await g.click("#guideClose"); assert.ok(await g.isHidden("#guide"));
    // на телефоне кнопка не наезжает на выбор языка
    await g.setViewportSize({ width: 360, height: 740 }); await g.waitForTimeout(200);
    var gb = await g.locator("#guideBtn").boundingBox(), lb = await g.locator(".lang").boundingBox();
    assert.ok(gb.x + gb.width <= lb.x || gb.y + gb.height <= lb.y || gb.y >= lb.y + lb.height, "button overlaps languages on a phone: " + JSON.stringify([gb, lb]));
    await c4.close();
  });

  await step("fresh browser: every page opens in English, languages listed EN FR ES RU", async function () {
    var c3 = await b.newContext(); var r = await c3.newPage();
    for (var pg of ["index.html", "app.html?s=office", "worker.html", "print.html", "links.html"]) {
      await r.goto(B + pg); await r.waitForTimeout(300);
      var order = await r.$$eval("[data-lang]", function (bs) { return bs.filter(function (x) { return x.offsetParent !== null || x.closest(".lang,#langs,.langs"); }).map(function (x) { return x.getAttribute("data-lang"); }); });
      var first4 = order.slice(0, 4).join(",");
      assert.strictEqual(first4, "en,fr,es,ru", pg + " order " + order.join(","));
      var on = await r.$eval('[data-lang="en"]', function (x) { return x.getAttribute("aria-pressed"); });
      assert.strictEqual(on, "true", pg + ": English not selected");
      assert.strictEqual(await r.evaluate(function () { return document.documentElement.lang; }), "en", pg + " html lang");
    }
    await c3.close();
  });

  await step("captcha: with a site key, sign-in and the reset e-mail carry a Turnstile token", async function () {
    var c2 = await b.newContext();
    await c2.addInitScript({ content: require("./fake-init.js")({ as: "admin" }) });
    await c2.addInitScript({ content: "window.__TEST_CAPTCHA_SITEKEY='test-key';var __n=0;window.turnstile={render:function(el,o){window.__tsOpts=o;var d=document.createElement('div');d.className='ts-stub';el.appendChild(d);return 'w1';},execute:function(){__n++;var o=window.__tsOpts;setTimeout(function(){o.callback('tok-'+__n);},10);},reset:function(){},remove:function(){}};" });
    var q = await c2.newPage(); var qerr = []; q.on("pageerror", function (e) { qerr.push(e.message); });
    await q.goto(B + "index.html"); await q.waitForTimeout(300);
    await q.evaluate(function () { sessionStorage.clear(); });
    await q.waitForFunction(function () { return !!window.SlabAuth && !!document.getElementById("goAdmin"); });
    await q.click("#goAdmin"); await q.waitForSelector("#login.open");
    assert.ok(await q.locator("#login .ts-stub").count() === 1, "no captcha widget in the login form");
    await q.fill("#email", "andrey_sazonov@icloud.com"); await q.fill("#pw", "adminpass1"); await q.click("#submitBtn");
    await q.waitForURL(/app\.html\?s=admin/, { timeout: 15000 });
    var caps = await q.evaluate(function () { return JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")).captchas || []; });
    assert.ok(caps.length && /^tok-/.test(caps[caps.length - 1]), "sign-in without captcha token: " + JSON.stringify(caps));
    await q.click("#logoutBtn"); await q.waitForURL(/index\.html/);
    await q.waitForFunction(function () { return !!window.SlabAuth && !!document.getElementById("goAdmin"); });
    await q.click("#goAdmin"); await q.waitForSelector("#login.open");
    await q.fill("#email", "andrey_sazonov@icloud.com"); await q.click("#forgotBtn");
    await q.waitForFunction(function () { return /sent/i.test(document.getElementById("err").textContent); }, null, { timeout: 5000 });
    var reset = await q.evaluate(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); return (d.resets || []).slice(-1)[0]; });
    assert.ok(reset && /^tok-/.test(reset.captcha || ""), "reset without captcha token: " + JSON.stringify(reset));
    assert.deepStrictEqual(qerr, []);
    await c2.close();
  });

  // Новая компания: регистрация -> письмо -> первый вход создаёт компанию; сотрудники в «домене» компании
  var cx = await b.newContext(); await cx.addInitScript({ content: require("./fake-init.js")({ as: "admin" }) }); var q = await cx.newPage();
  q.on("pageerror", function (e) { errs.push("signup: " + e.message); });
  function qdb() { return q.evaluate(function () { return JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); }); }
  async function qSubmitWait() {
    await q.click("#submitBtn");
    await q.waitForFunction(function () { if (!/index\.html/.test(location.href)) return true; var b = document.getElementById("submitBtn"); return b && !b.disabled; }, null, { timeout: 20000 }).catch(function () {});
    await q.waitForTimeout(300);
  }
  await step("new company: sign-up sends a confirmation e-mail; no sign-in until it is confirmed", async function () {
    await q.goto(B + "index.html"); await q.waitForTimeout(300);
    await q.click('#langs button[data-lang="en"], .lang button[data-lang="en"]');
    await q.click("#goAdmin"); await q.waitForSelector("#login.open");
    assert.ok(await q.isVisible("#signupBtn"), "no 'create company' link for the admin");
    await q.click("#goAdmin").catch(function () {});
    await q.click("#signupBtn");
    assert.ok(await q.isVisible("#coName") && await q.isVisible("#pw2"), "sign-up fields missing");
    assert.ok(/Register your company/.test(await q.textContent("#loginTitle")));
    await q.fill("#coName", "Granite Pro"); await q.fill("#email", "owner@granitepro.com");
    await q.fill("#pw", "Secret123"); await q.fill("#pw2", "Secret124"); await q.click("#submitBtn");
    assert.ok(/match|совпад/i.test(await q.textContent("#err")), "mismatch not caught: " + await q.textContent("#err"));
    await q.fill("#pw2", "Secret123"); await qSubmitWait();
    assert.ok(/owner@granitepro\.com/.test(await q.textContent("#err")), "no 'check your e-mail' notice: " + await q.textContent("#err"));
    var d = await qdb();
    assert.strictEqual(d.signups.length, 1); assert.strictEqual(d.signups[0].meta.company_name, "Granite Pro");
    assert.ok(/index\.html\?s=admin$/.test(d.signups[0].redirectTo), d.signups[0].redirectTo);
    await q.fill("#email", "owner@granitepro.com"); await q.fill("#pw", "Secret123"); await qSubmitWait();
    assert.ok(/index\.html/.test(q.url()), "signed in before confirming the e-mail");
  });
  await step("new company: link from the e-mail opens admin sign-in; first sign-in creates the company and the QR carries its code", async function () {
    await q.evaluate(function () { var d = JSON.parse(Storage.prototype.getItem.call(localStorage, "__fakeDB")); d.users["owner@granitepro.com"].confirmed = true; Storage.prototype.setItem.call(localStorage, "__fakeDB", JSON.stringify(d)); });
    await q.goto(B + "index.html?s=admin"); await q.waitForTimeout(400);
    assert.ok(await q.isVisible("#login.open"), "admin sign-in not opened by the e-mail link");
    assert.ok(/confirmed/i.test(await q.textContent("#modeNote")), await q.textContent("#modeNote"));
    await q.fill("#email", "owner@granitepro.com"); await q.fill("#pw", "Secret123"); await qSubmitWait();
    await q.waitForURL(/app\.html\?s=admin/, { timeout: 15000 });
    var d = await qdb(), prof = null;
    Object.keys(d.profiles).forEach(function (k) { if (d.profiles[k].email === "owner@granitepro.com") prof = d.profiles[k]; });
    assert.ok(prof && prof.section === "admin" && prof.company_id === "co-granitepro", JSON.stringify(prof));
    await q.waitForFunction(function () { return localStorage.getItem("granite.co") === "granitepro"; }, null, { timeout: 5000 });
    await q.waitForSelector("#siteQr", { timeout: 5000 });
    await q.goto(B + "app.html?s=admin"); await q.waitForSelector("#siteQr", { timeout: 5000 });
    assert.ok(/\?c=granitepro$/.test(await q.getAttribute("#siteQr", "data-url")), await q.getAttribute("#siteQr", "data-url"));
    assert.ok(/granitepro/.test(await q.textContent("#siteQrCode")));
  });
  await step("new company staff: login lives in the company's domain; the QR link remembers the company for sign-in", async function () {
    await q.fill("#sfName", "Ivan"); await q.selectOption("#sfSection", "shop"); await q.fill("#sfPw", "temp12345");
    await q.click("#sfAdd"); await q.waitForFunction(function () { return /Ivan/.test((document.getElementById("sfMsg") || {}).textContent || ""); }, null, { timeout: 10000 });
    var d = await qdb();
    assert.ok(d.users["ivan@granitepro.staff.slabwise.ca"], "staff e-mail not in company domain: " + Object.keys(d.users).join(","));
    var view = await q.textContent("#view");
    assert.ok(/Ivanivan/.test(view) && view.indexOf("staff.slabwise.ca") < 0, "login not shown cleanly: " + view.slice(Math.max(0, view.indexOf("Ivan") - 60), view.indexOf("Ivan") + 160));
    await q.evaluate(function () { localStorage.removeItem("granite.co"); });
    await q.goto(B + "index.html?c=granitepro"); await q.waitForTimeout(300);
    assert.strictEqual(await q.evaluate(function () { return localStorage.getItem("granite.co"); }), "granitepro");
    await q.click("#goShop"); await q.waitForSelector("#login.open");
    assert.ok(await q.isVisible("#coCode"), "no company code field for staff");
    assert.strictEqual(await q.inputValue("#coCode"), "granitepro");
    assert.ok(!(await q.isVisible("#signupBtn")), "staff sees 'create company'");
    await q.fill("#email", "ivan"); await q.fill("#pw", "temp12345"); await qSubmitWait();
    assert.ok(await q.isVisible("#newPw"), "ivan could not sign in with the company code");
    await q.click("#cancelBtn");
    await q.click("#goShop"); await q.waitForSelector("#login.open");
    await q.fill("#coCode", "Bad Code!"); await q.fill("#email", "ivan"); await q.fill("#pw", "temp12345"); await q.click("#submitBtn");
    assert.ok(/Latin|латин/i.test(await q.textContent("#err")), await q.textContent("#err"));
  });
  await cx.close();

  await step("no page errors", async function () { assert.deepStrictEqual(errs, []); });
  await b.close(); srv.kill();
  results.forEach(function (r) { console.log(r); });
  var f = results.filter(function (r) { return r.indexOf("FAIL") === 0; }).length;
  console.log(f ? f + " failed" : "all " + results.length + " passed");
  process.exit(f ? 1 : 0);
})().catch(function (e) { srv.kill(); console.log("FAIL setup -", e.message); process.exit(1); });
