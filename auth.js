/* SlabTrail — вход по разделам через Supabase (настоящие аккаунты).
   Разделы: office (Офис), shop (Цех), admin (Админ). Админ может войти в любой раздел.
   Сессия раздела дублируется в sessionStorage, чтобы проверка в начале страницы была мгновенной;
   cloud.js на странице раздела ещё раз сверяет её с сервером. */
(function (root) {
  "use strict";
  var STAFF_KEY = "granite.staff", SES_KEY = "granite.session";
  var SECTIONS = ["office", "shop", "admin"], MIN_PW = 8;

  function B() { return root.SlabCloud && root.SlabCloud.backend(); }
  function read(store, k, d) { try { var v = store.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function write(store, k, v) { try { store.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function ls() { return root.localStorage; }
  function ss() { return root.sessionStorage; }
  function normEmail(e) { return String(e || "").trim().toLowerCase(); }

  // Сотрудники входят по логину; Supabase нужен e-mail — логин превращается во внутренний адрес
  var STAFF_DOMAIN = "staff.slabwise.ca";
  var TR = { "а":"a","б":"b","в":"v","г":"g","д":"d","е":"e","ё":"e","ж":"zh","з":"z","и":"i","й":"y","к":"k","л":"l","м":"m","н":"n","о":"o",
    "п":"p","р":"r","с":"s","т":"t","у":"u","ф":"f","х":"kh","ц":"ts","ч":"ch","ш":"sh","щ":"shch","ъ":"","ы":"y","ь":"","э":"e","ю":"yu","я":"ya",
    "é":"e","è":"e","ê":"e","ë":"e","à":"a","â":"a","ç":"c","î":"i","ï":"i","ô":"o","û":"u","ù":"u","ü":"u","ñ":"n","á":"a","í":"i","ó":"o","ú":"u" };
  function toLogin(s) {
    return String(s || "").trim().toLowerCase().split("").map(function (c) { return TR[c] !== undefined ? TR[c] : c; }).join("")
      .replace(/\s+/g, ".").replace(/[^a-z0-9._-]/g, "").replace(/\.{2,}/g, ".").replace(/^[.-]+|[.-]+$/g, "").slice(0, 30);
  }
  function loginOk(l) { return /^[a-z0-9][a-z0-9._-]{1,29}$/.test(l); }
  // Код компании на этом устройстве: приходит из QR-кода входа (?c=код) или из профиля админа.
  // У первой компании (main) логины старые: ivan@staff.slabwise.ca; у остальных — ivan@<код>.staff.slabwise.ca
  var CO_KEY = "granite.co", CODE_RE = /^[a-z0-9][a-z0-9-]{1,30}$/;
  function normCode(c) { c = String(c || "").trim().toLowerCase(); return CODE_RE.test(c) ? c : ""; }
  function companyCode() { try { return normCode(ls().getItem(CO_KEY)); } catch (e) { return ""; } }
  function setCompanyCode(c) {
    c = normCode(c);
    try { if (c) ls().setItem(CO_KEY, c); else ls().removeItem(CO_KEY); } catch (e) {}
    return c;
  }
  function staffSuffix(code) { code = code === undefined ? companyCode() : normCode(code); return "@" + (code && code !== "main" ? code + "." : "") + STAFF_DOMAIN; }
  // Что ввели в поле входа: e-mail (есть @) или логин сотрудника
  function toEmail(input, code) {
    var v = String(input || "").trim();
    return v.indexOf("@") >= 0 ? normEmail(v) : toLogin(v) + staffSuffix(code);
  }
  function isStaffEmail(e) { e = normEmail(e); return e.slice(-STAFF_DOMAIN.length - 1) === "." + STAFF_DOMAIN || e.slice(-STAFF_DOMAIN.length - 1) === "@" + STAFF_DOMAIN; }
  function displayLogin(email) {
    var e = normEmail(email);
    if (!isStaffEmail(e)) return e;
    return e.slice(0, e.indexOf("@"));
  }

  // Строки сотрудников из локальной копии: [имя, должность, e-mail, смена, раздел]
  function staff() {
    var r = read(ls(), STAFF_KEY, []);
    return (Array.isArray(r) ? r : []).map(function (x) {
      return { name: x[0] || "", position: x[1] || "", email: normEmail(x[2]), shift: x[3] || "", section: x[4] === "office" ? "office" : "shop" };
    });
  }
  function refreshStaff() {
    var b = B();
    return b.profiles().then(function (list) {
      var rows = root.SlabCloud.pure.staffRows(list || []);
      write(ls(), STAFF_KEY, rows);
      return rows;
    });
  }
  function staffCall(body) {
    var b = B();
    if (!b) return Promise.reject(new Error("net"));
    return b.staff(body).then(function (r) {
      if (r && r.ok) return refreshStaff().catch(function () {}).then(function () { return true; });
      throw new Error((r && r.error) || "net");
    });
  }
  function addStaff(p) {
    var raw = String(p.login || p.email || "").trim();
    var email = toEmail(raw);
    if (raw.indexOf("@") >= 0 ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) : !loginOk(toLogin(raw))) return Promise.reject(new Error("email"));
    if (staff().some(function (s) { return s.email === email; })) return Promise.reject(new Error("exists"));
    if (String(p.tempPw || "").length < MIN_PW) return Promise.reject(new Error("short"));
    return staffCall({ action: "add", email: email, tempPw: p.tempPw, name: String(p.name || "").trim(),
      position: String(p.position || "").trim(), shift: String(p.shift || "").trim(), section: p.section === "office" ? "office" : "shop" });
  }
  function removeStaff(email) { return staffCall({ action: "remove", email: toEmail(email) }); }
  function resetTempPw(email, pw) {
    if (String(pw || "").length < MIN_PW) return Promise.reject(new Error("short"));
    return staffCall({ action: "reset", email: toEmail(email), pw: pw });
  }

  function adminExists() {
    var b = B(); if (!b) return Promise.resolve(true);
    return b.rpc("admin_exists").then(function (v) { return !!v; }, function () { return true; });
  }
  // Первый вход владельца: создаётся аккаунт администратора (только для e-mail владельца)
  function setAdminPw(email, pw) {
    if (String(pw || "").length < MIN_PW) return Promise.resolve({ ok: false, reason: "short" });
    var b = B();
    if (!b) return Promise.resolve({ ok: false, reason: "net" });
    return b.staff({ action: "bootstrap", email: normEmail(email), password: pw }).then(function (r) {
      if (!r || !r.ok) return { ok: false, reason: (r && r.error) || "net" };
      return login("admin", email, pw);
    });
  }

  // Раздел входа хранится и для вкладки, и для всего браузера: новая вкладка (печать наклеек) не теряет вход.
  // На главной вход сбрасывается, как и раньше.
  function remember(p) {
    var v = { section: p.section, admin: p.section === "admin", email: p.email, name: p.name || "", position: p.position || "" };
    write(ss(), SES_KEY, v); write(ls(), SES_KEY, v);
  }
  // Токен защиты от ботов (если она включена); не прошла — понятная ошибка вместо «нет связи»
  function captcha() {
    var c = root.SlabCaptcha;
    return c && c.enabled() ? c.token().then(function (t) { return { t: t }; }, function () { return { fail: true }; }) : Promise.resolve({ t: undefined });
  }
  function login(section, email, pw) {
    if (SECTIONS.indexOf(section) < 0) return Promise.resolve({ ok: false, reason: "section" });
    var b = B();
    if (!b) return Promise.resolve({ ok: false, reason: "net" });
    return captcha().then(function (c) {
      if (c.fail) return { captchaFail: true };
      return b.signIn(toEmail(email), pw, c.t);
    }).then(function (u) {
      if (u && u.captchaFail) return { ok: false, reason: "captcha" };
      if (!u) return { ok: false, reason: "wrong" };
      return b.myProfile(u.id).then(function (p) {
        // Новый владелец: письмо подтверждено, профиля ещё нет — создаём его компанию (название из регистрации)
        var coName = u.user_metadata && u.user_metadata.company_name;
        if (!p && section === "admin" && coName && !isStaffEmail(u.email)) {
          return b.rpc("create_my_company", { p_name: String(coName) }).then(function (code) {
            setCompanyCode(code);
            return b.myProfile(u.id);
          }, function () { return null; });
        }
        return p;
      }).then(function (p) {
        if (!p) { b.signOut(); return { ok: false, reason: "nouser" }; }
        if (p.section !== "admin" && p.section !== section) { b.signOut(); return { ok: false, reason: "section", section: p.section }; }
        if (p.section === "admin") { remember(p); return { ok: true, section: section }; }
        if (p.must_change) return { ok: false, mustChange: true, section: p.section };
        remember(p);
        return { ok: true, section: p.section };
      });
    }, function () { return { ok: false, reason: "net" }; });
  }
  function changePw(email, oldPw, newPw) {
    if (String(newPw || "").length < MIN_PW) return Promise.resolve({ ok: false, reason: "short" });
    if (newPw === oldPw) return Promise.resolve({ ok: false, reason: "same" }); // временный пароль знает админ
    var b = B();
    if (!b) return Promise.resolve({ ok: false, reason: "net" });
    return b.user().then(function (u) {
      var signed = u && normEmail(u.email) === toEmail(email) ? Promise.resolve(u)
        : captcha().then(function (c) { return c.fail ? null : b.signIn(toEmail(email), oldPw, c.t); });
      return signed.then(function (u2) {
        if (!u2) return { ok: false, reason: "wrong" };
        return b.updatePassword(newPw).then(function (ok) {
          if (!ok) return { ok: false, reason: "wrong" };
          return b.rpc("password_changed").then(function () { return b.myProfile(u2.id); }).then(function (p) {
            remember(p); return { ok: true, section: p.section };
          });
        });
      });
    }, function () { return { ok: false, reason: "net" }; });
  }

  // Регистрация новой компании: аккаунт владельца + письмо с подтверждением; компания создаётся при первом входе
  function signUp(company, email, pw) {
    var b = B(), e = normEmail(email), name = String(company || "").trim();
    if (!b || !b.signUp) return Promise.resolve({ ok: false, reason: "net" });
    if (name.length < 2 || name.length > 80) return Promise.resolve({ ok: false, reason: "name" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || isStaffEmail(e)) return Promise.resolve({ ok: false, reason: "email" });
    if (String(pw || "").length < MIN_PW) return Promise.resolve({ ok: false, reason: "short" });
    var to = new URL("index.html", location.href).href.split("#")[0].split("?")[0] + "?s=admin";
    return captcha().then(function (c) {
      if (c.fail) return { ok: false, reason: "captcha" };
      return b.signUp(e, pw, { company_name: name }, to, c.t).then(function (r) { return r; });
    }).catch(function () { return { ok: false, reason: "net" }; });
  }

  // «Забыли пароль?» у админа: письмо со ссылкой на reset.html
  function requestReset(email) {
    var b = B(), e = normEmail(email);
    if (!b) return Promise.resolve({ ok: false, reason: "net" });
    if (e.indexOf("@") < 1 || isStaffEmail(e)) return Promise.resolve({ ok: false, reason: "email" });
    var to = new URL("reset.html", location.href).href.split("#")[0].split("?")[0];
    return captcha().then(function (c) {
      if (c.fail) return { ok: false, reason: "captcha" };
      return b.sendReset(e, to, c.t).then(function (ok) { return { ok: !!ok, reason: ok ? "" : "net" }; });
    }).catch(function () { return { ok: false, reason: "net" }; });
  }
  function session() {
    var s = read(ss(), SES_KEY, null) || read(ls(), SES_KEY, null);
    return s && SECTIONS.indexOf(s.section) >= 0 ? s : null;
  }
  function logout() {
    try { ss().removeItem(SES_KEY); } catch (e) {}
    try { ls().removeItem(SES_KEY); } catch (e) {}
    var b = B(); return b ? b.signOut() : Promise.resolve();
  }
  function can(section) {
    var s = session(); if (!s) return false;
    return s.admin || s.section === section;
  }

  var api = { requestReset: requestReset, SECTIONS: SECTIONS, MIN_PW: MIN_PW, staff: staff, refreshStaff: refreshStaff, addStaff: addStaff, removeStaff: removeStaff,
    resetTempPw: resetTempPw, login: login, signUp: signUp, companyCode: companyCode, setCompanyCode: setCompanyCode, normCode: normCode, isStaffEmail: isStaffEmail, toLogin: toLogin, toEmail: toEmail, displayLogin: displayLogin, STAFF_DOMAIN: STAFF_DOMAIN, adminExists: adminExists, setAdminPw: setAdminPw, changePw: changePw,
    session: session, logout: logout, can: can };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SlabAuth = api;
})(typeof window !== "undefined" ? window : globalThis);
