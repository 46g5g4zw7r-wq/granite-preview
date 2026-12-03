(function () {
  "use strict";
  var T = {
    ru: { title: "Новый пароль", note: "Придумайте новый пароль администратора (не меньше 8 символов).", pw: "Новый пароль", pw2: "Повторите пароль", ok: "Сохранить",
          short: "Пароль должен быть не короче 8 символов.", mismatch: "Пароли не совпадают.", expired: "Ссылка устарела или уже использована. На главной нажмите «Админ» → «Забыли пароль?» ещё раз.",
          fail: "Не удалось сохранить. Проверьте интернет и попробуйте ещё раз.", wait: "Проверяю…", home: "← На главную" },
    fr: { title: "Nouveau mot de passe", note: "Choisissez un nouveau mot de passe administrateur (8 caractères minimum).", pw: "Nouveau mot de passe", pw2: "Répétez le mot de passe", ok: "Enregistrer",
          short: "Le mot de passe doit contenir au moins 8 caractères.", mismatch: "Les mots de passe ne correspondent pas.", expired: "Le lien a expiré ou a déjà servi. Sur l’accueil, touchez « Admin » → « Mot de passe oublié ? » à nouveau.",
          fail: "Échec de l’enregistrement. Vérifiez Internet et réessayez.", wait: "Vérification…", home: "← Accueil" },
    en: { title: "New password", note: "Choose a new administrator password (at least 8 characters).", pw: "New password", pw2: "Repeat password", ok: "Save",
          short: "The password must be at least 8 characters.", mismatch: "Passwords do not match.", expired: "The link has expired or was already used. On the home page press “Admin” → “Forgot password?” again.",
          fail: "Could not save. Check the internet and try again.", wait: "Checking…", home: "← Home" },
    es: { title: "Contraseña nueva", note: "Elija una contraseña nueva de administrador (mínimo 8 caracteres).", pw: "Contraseña nueva", pw2: "Repita la contraseña", ok: "Guardar",
          short: "La contraseña debe tener al menos 8 caracteres.", mismatch: "Las contraseñas no coinciden.", expired: "El enlace caducó o ya se usó. En la portada pulse «Admin» → «¿Olvidó la contraseña?» otra vez.",
          fail: "No se pudo guardar. Compruebe Internet e inténtelo de nuevo.", wait: "Comprobando…", home: "← Inicio" }
  };
  var lang = "en"; try { var l = localStorage.getItem("granite.lang"); if (T[l]) lang = l; } catch (e) {}
  var L = T[lang], $ = function (id) { return document.getElementById(id); };
  document.documentElement.lang = lang;
  $("rTitle").textContent = L.title; $("rNote").textContent = L.note; $("rPwL").textContent = L.pw; $("rPw2L").textContent = L.pw2;
  $("rOk").textContent = L.ok; $("rHome").textContent = L.home;
  var b = window.SlabCloud && window.SlabCloud.backend();
  if (!b) { $("rErr").textContent = L.fail; return; }
  // Supabase сам читает токен восстановления из ссылки; ждём, пока появится сессия
  b.user().then(function (u) {
    try { if (location.hash) history.replaceState(null, "", location.pathname); } catch (e) {} // токен не остаётся в адресе
    if (!u) { $("rErr").textContent = L.expired; return; }
    $("rForm").hidden = false; $("rPw").focus();
  }, function () { $("rErr").textContent = L.expired; });
  $("rForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var pw = $("rPw").value, pw2 = $("rPw2").value;
    if (pw.length < ((window.SlabAuth && window.SlabAuth.MIN_PW) || 8)) { $("rErr").textContent = L.short; return; }
    if (pw !== pw2) { $("rErr").textContent = L.mismatch; return; }
    $("rOk").disabled = true; $("rErr").textContent = L.wait;
    b.updatePassword(pw).then(function (ok) {
      if (!ok) { $("rOk").disabled = false; $("rErr").textContent = L.expired; return; }
      return Promise.resolve(b.signOut()).then(function () {
        try { sessionStorage.removeItem("granite.session"); localStorage.removeItem("granite.session"); } catch (e) {}
        location.replace("index.html");
      });
    }, function () { $("rOk").disabled = false; $("rErr").textContent = L.fail; });
  });
})();
