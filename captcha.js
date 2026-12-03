/* Защита от ботов: Cloudflare Turnstile на входе, «Забыли пароль?» и (потом) регистрации.
   Пока ключ сайта не задан — выключено, вход работает как раньше.
   Ключ сайта публичный (виден всем), секретный ключ хранится только в Supabase. */
(function (root) {
  "use strict";
  var SITEKEY = typeof root.__TEST_CAPTCHA_SITEKEY === "string" ? root.__TEST_CAPTCHA_SITEKEY : "0x4AAAAAAGdYzwQ_rUzR8nVS";
  var widget = null, pending = null, loading = null, holder = null;

  function enabled() { return !!SITEKEY; }
  function loadApi() {
    if (root.turnstile) return Promise.resolve(root.turnstile);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = function () { root.turnstile ? resolve(root.turnstile) : reject(new Error("captcha")); };
      s.onerror = function () { loading = null; reject(new Error("captcha")); };
      document.head.appendChild(s);
    });
    return loading;
  }
  // Виджет внутри формы входа: обычно невидим, показывается только если Cloudflare сомневается
  function mount(el) {
    if (!enabled() || !el) return Promise.resolve();
    holder = el;
    return loadApi().then(function (ts) {
      if (widget !== null) return;
      widget = ts.render(el, {
        sitekey: SITEKEY, execution: "execute", appearance: "interaction-only",
        callback: function (t) { if (pending) { var p = pending; pending = null; p.resolve(t); } },
        "error-callback": function () { if (pending) { var p = pending; pending = null; p.reject(new Error("captcha")); } },
        "expired-callback": function () {}
      });
    });
  }
  // Свежий одноразовый токен для одного запроса в Supabase; без ключа — undefined
  function token() {
    if (!enabled()) return Promise.resolve(undefined);
    return mount(holder || document.body).then(function () {
      return new Promise(function (resolve, reject) {
        pending = { resolve: resolve, reject: reject };
        try { root.turnstile.reset(widget); } catch (e) {}
        root.turnstile.execute(widget);
        setTimeout(function () { if (pending) { pending = null; reject(new Error("captcha")); } }, 30000);
      });
    });
  }
  root.SlabCaptcha = { enabled: enabled, mount: mount, token: token };
})(window);
