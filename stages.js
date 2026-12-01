/* Этапы производства и подсчёт времени по отметкам «Начать / Закончить» (общий для цеха и админа) */
(function (root) {
  "use strict";
  var STAGES = [
    { id: "prog",   ru: "Программирование",    fr: "Programmation",        en: "Programming",        es: "Programación" },
    { id: "load",   ru: "Подача и осмотр слэба", fr: "Chargement et contrôle", en: "Slab pick and check", es: "Carga y revisión" },
    { id: "cnc1",   ru: "Распил CNC 1",        fr: "Découpe CNC 1",        en: "Cutting CNC 1",      es: "Corte CNC 1" },
    { id: "cnc2",   ru: "Распил CNC 2",        fr: "Découpe CNC 2",        en: "Cutting CNC 2",      es: "Corte CNC 2" },
    { id: "edge",   ru: "Полировка кромки",    fr: "Polissage des chants", en: "Edge polishing",     es: "Pulido de cantos" },
    { id: "sink",   ru: "Вырез под мойку",     fr: "Découpe d’évier",      en: "Sink cut-out",       es: "Corte de fregadero" },
    { id: "finish", ru: "Финишная полировка",  fr: "Finition",             en: "Finishing",          es: "Acabado" },
    { id: "qc",     ru: "Финальный контроль",  fr: "Contrôle final",       en: "Final inspection",   es: "Control final" }
  ];
  function name(id, lang) {
    var s = STAGES.filter(function (x) { return x.id === id; })[0];
    return s ? (s[lang] || s.ru) : String(id || "");
  }
  function t(e) { var v = Date.parse(e && e.time); return isNaN(v) ? 0 : v; }
  // Отметки → отрезки работы: {job, stage, who, email, start, end|null, ms}
  function spans(entries, now) {
    now = now || Date.now();
    var list = (entries || []).filter(function (e) { return e && e.job && e.stage && (e.ev === "start" || e.ev === "finish"); })
      .slice().sort(function (a, b) { return t(a) - t(b); });
    var open = {}, out = [];
    list.forEach(function (e) {
      var key = e.job + "|" + e.stage + "|" + (e.email || e.name || "");
      if (e.ev === "start") {
        if (open[key]) { var o = open[key]; o.end = t(e); o.ms = o.end - o.start; o.auto = true; out.push(o); }
        open[key] = { job: String(e.job), stage: e.stage, who: e.name || e.email || "", email: e.email || "", start: t(e), end: null, ms: 0 };
      } else if (open[key]) {
        var s = open[key]; s.end = t(e); s.ms = Math.max(0, s.end - s.start); out.push(s); delete open[key];
      }
    });
    Object.keys(open).forEach(function (k) { var s = open[k]; s.ms = Math.max(0, now - s.start); out.push(s); });
    return out.sort(function (a, b) { return a.start - b.start; });
  }
  // Сводка по работам: этапы по порядку, текущий этап, общее время работы
  function jobs(entries, now) {
    var by = {};
    spans(entries, now).forEach(function (s) {
      var j = by[s.job] || (by[s.job] = { job: s.job, spans: [], first: s.start, last: s.start, totalMs: 0, live: [] });
      j.spans.push(s); j.totalMs += s.ms;
      j.first = Math.min(j.first, s.start); j.last = Math.max(j.last, s.end || now);
      if (!s.end) j.live.push(s);
    });
    return Object.keys(by).map(function (k) {
      var j = by[k], lastSpan = j.spans[j.spans.length - 1];
      j.current = j.live.length ? j.live[j.live.length - 1].stage : null;
      j.done = !j.live.length && j.spans.some(function (s) { return s.stage === "qc" && s.end; });
      j.lastStage = lastSpan ? lastSpan.stage : null;
      return j;
    }).sort(function (a, b) { return b.last - a.last; });
  }
  function dur(ms, lang) {
    var m = Math.round(ms / 60000), h = Math.floor(m / 60), mm = m % 60;
    var u = { ru: ["ч", "мин"], fr: ["h", "min"], en: ["h", "min"], es: ["h", "min"] }[lang] || ["ч", "мин"];
    return h ? h + " " + u[0] + " " + mm + " " + u[1] : m + " " + u[1];
  }
  var api = { STAGES: STAGES, name: name, spans: spans, jobs: jobs, dur: dur };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SlabStages = api;
})(typeof window !== "undefined" ? window : globalThis);
