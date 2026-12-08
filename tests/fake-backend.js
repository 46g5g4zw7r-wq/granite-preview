/* Поддельный сервер для тестов: та же форма, что у настоящего Supabase в cloud.js.
   Данные лежат в localStorage "__fakeDB", чтобы страницы одного сайта видели одно и то же.
   Подключается в тестах до cloud.js: window.SLAB_BACKEND = FakeBackend(). */
(function (root) {
  "use strict";
  var OWNER = "andrey_sazonov@icloud.com";
  var rawGet = root.Storage.prototype.getItem, rawSet = root.Storage.prototype.setItem;
  function db() {
    var d = null; try { d = JSON.parse(rawGet.call(localStorage, "__fakeDB")); } catch (e) {}
    return d || { users: {}, profiles: {}, items: {}, logs: [], kv: {}, seq: 0, photos: {}, calls: [] };
  }
  function save(d) { rawSet.call(localStorage, "__fakeDB", JSON.stringify(d)); }
  function me() { try { return JSON.parse(rawGet.call(localStorage, "__fakeUser")); } catch (e) { return null; } }
  function section() { var u = me(); if (!u) return null; var p = db().profiles[u.id]; return p ? p.section : null; }
  function denied() { return Promise.reject(new Error("rls")); }
  var subs = [];
  function changed() { subs.forEach(function (f) { setTimeout(f, 0); }); }

  function FakeBackend() {
    return {
      signIn: function (email, pw, captcha) {
        var dc = db(); dc.captchas = dc.captchas || []; dc.captchas.push(captcha || null); save(dc);
        var d = db(), u = d.users[String(email).toLowerCase()];
        if (!u || u.pw !== pw || u.confirmed === false) return Promise.resolve(null); // как Supabase: без подтверждения письма вход закрыт
        rawSet.call(localStorage, "__fakeUser", JSON.stringify({ id: u.id, email: u.email }));
        return Promise.resolve({ id: u.id, email: u.email, user_metadata: u.meta || {} });
      },
      signUp: function (email, pw, meta, redirectTo, captcha) {
        var d = db(), e = String(email).toLowerCase();
        d.signups = d.signups || []; d.signups.push({ email: e, meta: meta, redirectTo: redirectTo, captcha: captcha || null });
        if (!d.users[e]) d.users[e] = { id: "s" + Date.now(), email: e, pw: pw, meta: meta || {}, confirmed: false };
        save(d); return Promise.resolve({ ok: true });
      },
      signOut: function () { localStorage.removeItem("__fakeUser"); return Promise.resolve(); },
      user: function () { return Promise.resolve(me()); },
      sendReset: function (email, redirectTo, captcha) {
        var d = db(); d.resets = d.resets || []; d.resets.push({ email: email, redirectTo: redirectTo, captcha: captcha || null }); save(d); return Promise.resolve(true);
      },
      updatePassword: function (pw) {
        var u = me(); if (!u) return Promise.resolve(false);
        var d = db(); d.users[u.email].pw = pw; save(d); return Promise.resolve(true);
      },
      rpc: function (name, args) {
        var d = db(), u = me();
        if (name === "admin_exists") return Promise.resolve(Object.keys(d.profiles).some(function (k) { return d.profiles[k].section === "admin"; }));
        if (name === "company_name") { var cv = d.kv["granite.company"]; return Promise.resolve(cv == null ? null : String(cv)); }
        if (name === "create_my_company") {
          if (!u || d.profiles[u.id]) return denied();
          var cu = d.users[u.email]; if (!cu || cu.confirmed === false) return denied();
          var nm = String(args.p_name || "").trim(); if (nm.length < 2) return denied();
          var base = nm.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 16) || "co", code = base, n = 0;
          d.companies = d.companies || {};
          while (d.companies[code] || code === "main") { n++; code = base + n; }
          var cid = "co-" + code;
          d.companies[code] = { id: cid, code: code, name: nm, plan: "trial", trial_start: new Date().toISOString() };
          d.profiles[u.id] = { id: u.id, email: u.email, name: "", position: "", shift: "", section: "admin", must_change: false, company_id: cid };
          save(d); return Promise.resolve(code);
        }
        if (!section()) return denied();
        if (name === "reserve_codes") { var r = []; for (var i = 0; i < args.n; i++) r.push(++d.seq); save(d); return Promise.resolve(r); }
        if (name === "bump_codes") { d.seq = Math.max(d.seq, args.n); save(d); return Promise.resolve(null); }
        if (name === "password_changed") { d.profiles[u.id].must_change = false; save(d); return Promise.resolve(null); }
        return denied();
      },
      companyPlan: function () { return Promise.resolve(db().companyPlan || "trial"); },
      companyInfo: function (id) {
        var d = db(), cs = d.companies || {}, hit = null;
        Object.keys(cs).forEach(function (k) { if (cs[k].id === id) hit = cs[k]; });
        return Promise.resolve(hit ? { plan: d.companyPlan || hit.plan, code: hit.code, trial_start: hit.trial_start, status: d.companyStatus || hit.status || "trial", delete_after: d.deleteAfterIso || null }
                                   : { plan: d.companyPlan || "trial", code: "main", trial_start: d.trialStartIso || null, status: d.companyStatus || "trial", delete_after: d.deleteAfterIso || null });
      },
      myProfile: function (id) {
        var u = me(); if (!u || u.id !== id) return Promise.resolve(null);
        var pr = db().profiles[id] || null, ms = 0;
        try { ms = +Storage.prototype.getItem.call(localStorage, "__fakeProfileDelay") || 0; } catch (e) {}
        return ms ? new Promise(function (r) { setTimeout(function () { r(pr); }, ms); }) : Promise.resolve(pr);
      },
      profiles: function () {
        if (section() !== "admin") return Promise.resolve([]);
        var d = db(); return Promise.resolve(Object.keys(d.profiles).map(function (k) { return d.profiles[k]; }));
      },
      pullItems: function () {
        if (!section()) return denied();
        var d = db(), rows = Object.keys(d.items).map(function (k) { return d.items[k]; });
        var ms = window.__fakePullDelay || 0; // тесты: медленная сеть
        return ms ? new Promise(function (r) { setTimeout(function () { r(rows); }, ms); }) : Promise.resolve(rows);
      },
      pullLogs: function (key) {
        if (!section()) return denied();
        return Promise.resolve(db().logs.filter(function (l) { return l.key === key; })
          .sort(function (a, b) { return Date.parse(b.time) - Date.parse(a.time); }));
      },
      pullKv: function () {
        if (!section()) return denied();
        var d = db(); return Promise.resolve(Object.keys(d.kv).map(function (k) { return { key: k, value: d.kv[k] }; }));
      },
      upsertItems: function (rows) {
        if (!section()) return denied();
        var d = db(); rows.forEach(function (r) { d.items[r.code] = { code: r.code, data: r.data, deleted: !!r.deleted, company_id: r.company_id }; }); save(d); changed();
        return Promise.resolve(null);
      },
      insertLogs: function (rows) {
        if (!section()) return denied();
        var d = db();
        rows.forEach(function (r) { if (!d.logs.some(function (l) { return l.key === r.key && l.hash === r.hash; })) d.logs.push(r); });
        save(d); changed(); return Promise.resolve(null);
      },
      upsertKv: function (key, value, companyId) {
        var s = section();
        if (!s) return denied();
        if (s !== "admin" && ["granite.edits", "granite.trialExt"].indexOf(key) < 0) return denied();
        var d = db(); d.kv[key] = value; d.kvCompany = d.kvCompany || {}; d.kvCompany[key] = companyId; save(d); changed(); return Promise.resolve(null);
      },
      uploadPhoto: function (path, blob) {
        if (!section()) return denied();
        var d = db(); d.photos[path] = { size: blob.size || 1, created_at: new Date().toISOString() }; save(d); return Promise.resolve(null);
      },
      listPhotos: function () {
        if (!section()) return denied();
        var d = db(); return Promise.resolve(Object.keys(d.photos).map(function (k) { var v = d.photos[k]; return { name: k, created_at: v && v.created_at }; }));
      },
      removePhotos: function (paths) {
        if (!section()) return denied();
        var d = db(); d.photoRemovals = (d.photoRemovals || 0) + 1; paths.forEach(function (k) { delete d.photos[k]; }); save(d); return Promise.resolve(null);
      },
      signUrls: function (paths) {
        var m = {}; paths.forEach(function (p) {
          m[p] = "data:image/gif;base64,R0lGODlhAQABAAAAACw=#/storage/v1/object/sign/photos/" + encodeURIComponent(p);
        });
        return Promise.resolve(m);
      },
      staff: function (body) {
        var d = db(), u = me();
        d.calls.push(body.action); save(d);
        if (body.action === "bootstrap") {
          var hasAdmin = Object.keys(d.profiles).some(function (k) { return d.profiles[k].section === "admin"; });
          if (hasAdmin) return Promise.resolve({ error: "admin_exists" });
          if (String(body.email).toLowerCase() !== OWNER) return Promise.resolve({ error: "not_owner" });
          if (String(body.password).length < 8) return Promise.resolve({ error: "short" });
          var id = "u" + Date.now();
          d.users[OWNER] = { id: id, email: OWNER, pw: body.password };
          d.profiles[id] = { id: id, email: OWNER, name: "", position: "", shift: "", section: "admin", must_change: false, created_at: new Date().toISOString(), company_id: "co-main" };
          if (d.kv["granite.trialStart"] === undefined) d.kv["granite.trialStart"] = String(Date.now());
          save(d); return Promise.resolve({ ok: true });
        }
        if (section() !== "admin") return Promise.resolve({ error: "not_admin" });
        var email = String(body.email || "").trim().toLowerCase();
        if (body.action === "add") {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Promise.resolve({ error: "email" });
          if (String(body.tempPw || "").length < 8) return Promise.resolve({ error: "short" });
          if (d.users[email]) return Promise.resolve({ error: "exists" });
          // Как функция staff: внутренний адрес сотрудника — только в домене компании админа
          var acid = d.profiles[u.id].company_id, acode = "main";
          Object.keys(d.companies || {}).forEach(function (k) { if (d.companies[k].id === acid) acode = k; });
          var suf = acode === "main" ? "@staff.slabwise.ca" : "@" + acode + ".staff.slabwise.ca";
          if (/staff\.slabwise\.ca$/.test(email) && email.slice(-suf.length) !== suf) return Promise.resolve({ error: "email" });
          var nid = "u" + Date.now() + Math.random().toString(16).slice(2, 6);
          d.users[email] = { id: nid, email: email, pw: body.tempPw };
          d.profiles[nid] = { id: nid, email: email, name: body.name || "", position: body.position || "", shift: body.shift || "",
            section: body.section === "office" ? "office" : "shop", must_change: true, created_at: new Date().toISOString(), company_id: acid };
          save(d); return Promise.resolve({ ok: true });
        }
        var target = d.users[email];
        if (!target) return Promise.resolve({ error: "nouser" });
        if (body.action === "remove") {
          if (target.id === u.id) return Promise.resolve({ error: "self" });
          delete d.users[email]; delete d.profiles[target.id]; save(d); return Promise.resolve({ ok: true });
        }
        if (body.action === "reset") {
          if (String(body.pw || "").length < 8) return Promise.resolve({ error: "short" });
          target.pw = body.pw; d.profiles[target.id].must_change = true; save(d); return Promise.resolve({ ok: true });
        }
        return Promise.resolve({ error: "action" });
      },
      subscribe: function (f) { subs.push(f); return function () {}; }
    };
  }
  FakeBackend.reset = function () { localStorage.removeItem("__fakeDB"); localStorage.removeItem("__fakeUser"); };
  root.FakeBackend = FakeBackend;
  if (!root.SLAB_BACKEND) root.SLAB_BACKEND = FakeBackend();
})(window);
