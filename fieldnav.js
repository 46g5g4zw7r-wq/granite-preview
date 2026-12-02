/* Стрелки ↑/↓ переводят между полями формы (удобно печатать с клавиатуры в офисе и у админа).
   Поле с подсказками (datalist): пока там набран неполный текст, стрелки работают по подсказкам. */
(function () {
  "use strict";
  var TEXTY = /^(text|search|number|email|tel|url|password|date|time|datetime-local|month|week)$/;
  function isField(el) {
    if (!el || el.disabled || el.readOnly) return false;
    if (el.tagName === "SELECT") return true;
    return el.tagName === "INPUT" && TEXTY.test(el.type || "text");
  }
  function visible(el) { return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden"; }
  function listBusy(el) {
    var list = el.list; if (!list || !el.value) return false;
    var v = el.value.trim().toLowerCase();
    return !Array.prototype.some.call(list.options, function (o) { return String(o.value).toLowerCase() === v; });
  }
  document.addEventListener("keydown", function (e) {
    if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    var el = e.target;
    if (!isField(el) || listBusy(el)) return;
    // Только поля текущей формы: из карточки куска стрелка не уходит в поиск склада под ней
    var scope = el.closest("form, .iform, [role=dialog], .staffform, .card, section") || document;
    var all = Array.prototype.filter.call(scope.querySelectorAll("input, select"), function (x) { return isField(x) && visible(x); });
    var i = all.indexOf(el); if (i < 0) return;
    var next = all[i + (e.key === "ArrowDown" ? 1 : -1)];
    e.preventDefault(); // и в поле-числе, и в списке стрелка не меняет значение
    if (!next) return;
    next.focus();
    if (next.select && next.tagName === "INPUT" && next.type !== "number") { try { next.select(); } catch (er) {} }
  }, true);
})();
