/* SlabTrail — список открытых работ из файла (выгрузка Moraware Systemize в Excel или CSV).
   Только чтение файла: в Moraware ничего не отправляется.
   .xlsx читается своими силами (zip + XML), без сторонних библиотек. */
(function (root) {
  "use strict";
  var MAX_ROWS = 5000, JOB_LEN = 40, CLIENT_LEN = 60;

  /* ---------- CSV ---------- */
  function parseCSV(text) {
    text = String(text || "").replace(/^﻿/, "");
    var first = text.split(/\r?\n/)[0] || "";
    var counts = { ",": first.split(",").length, ";": first.split(";").length, "\t": first.split("\t").length };
    var d = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var rows = [], row = [], cell = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === d) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
        if (rows.length > MAX_ROWS) break;
      } else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  /* ---------- XLSX ---------- */
  function fail(code) { var e = new Error(code); e.code = code; return e; }
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function inflate(data) {
    if (typeof DecompressionStream === "undefined") return Promise.reject(fail("no-inflate"));
    var s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(s).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }
  // Каталог zip-архива: имя -> {method, start, size}
  function zipEntries(b) {
    var end = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (u32(b, i) === 0x06054b50) { end = i; break; }
    if (end < 0) throw fail("not-xlsx");
    var n = u16(b, end + 10), p = u32(b, end + 16), out = {};
    for (var k = 0; k < n && p + 46 <= b.length; k++) {
      if (u32(b, p) !== 0x02014b50) throw fail("not-xlsx");
      var method = u16(b, p + 10), csize = u32(b, p + 20), nl = u16(b, p + 28), el = u16(b, p + 30), cl = u16(b, p + 32), lo = u32(b, p + 42);
      var name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
      var start = lo + 30 + u16(b, lo + 26) + u16(b, lo + 28);
      out[name] = { method: method, start: start, size: csize };
      p += 46 + nl + el + cl;
    }
    return out;
  }
  function readEntry(b, ent) {
    if (!ent) return Promise.resolve(null);
    var data = b.subarray(ent.start, ent.start + ent.size);
    var p = ent.method === 0 ? Promise.resolve(data) : ent.method === 8 ? inflate(data) : Promise.reject(fail("not-xlsx"));
    return p.then(function (u) { return new TextDecoder().decode(u); });
  }
  function unxml(s) {
    return s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, function (m, e) {
      var l = e.toLowerCase();
      if (l === "lt") return "<"; if (l === "gt") return ">"; if (l === "quot") return '"'; if (l === "apos") return "'"; if (l === "amp") return "&";
      return String.fromCodePoint(l[1] === "x" ? parseInt(l.slice(2), 16) : parseInt(l.slice(1), 10));
    });
  }
  function texts(xml) { // склеивает все <t>…</t> внутри куска (обычный и «форматированный» текст)
    var out = "", re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g, m;
    while ((m = re.exec(xml))) out += unxml(m[1]);
    return out;
  }
  function colIndex(ref) {
    var m = /^([A-Z]+)/.exec(ref || ""), n = 0;
    if (!m) return -1;
    for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64);
    return n - 1;
  }
  function firstSheetPath(files, wb, rels) {
    var rid = wb && /<sheet\b[^>]*\br:id="([^"]+)"/.exec(wb);
    if (rid && rels) {
      var re = new RegExp('<Relationship\\b[^>]*\\bId="' + rid[1].replace(/[^\w-]/g, "") + '"[^>]*>'), r = re.exec(rels);
      var t = r && /\bTarget="([^"]+)"/.exec(r[0]);
      if (t) { var path = t[1].charAt(0) === "/" ? t[1].slice(1) : "xl/" + t[1]; if (files[path]) return path; }
    }
    var names = Object.keys(files).filter(function (k) { return /^xl\/worksheets\/[^/]+\.xml$/.test(k); }).sort();
    return names[0] || null;
  }
  function readXlsx(buf) {
    return Promise.resolve().then(function () {
      var b = new Uint8Array(buf);
      if (u32(b, 0) !== 0x04034b50) throw fail("not-xlsx");
      var files = zipEntries(b);
      return Promise.all([readEntry(b, files["xl/workbook.xml"]), readEntry(b, files["xl/_rels/workbook.xml.rels"]), readEntry(b, files["xl/sharedStrings.xml"])])
        .then(function (r) {
          var path = firstSheetPath(files, r[0], r[1]);
          if (!path) throw fail("not-xlsx");
          var sst = [];
          if (r[2]) { var re = /<si>([\s\S]*?)<\/si>/g, m; while ((m = re.exec(r[2]))) sst.push(texts(m[1])); }
          return readEntry(b, files[path]).then(function (xml) {
            var rows = [], rre = /<row\b[^>]*>([\s\S]*?)<\/row>/g, rm;
            while ((rm = rre.exec(xml)) && rows.length <= MAX_ROWS) {
              var row = [], cre = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, cm, next = 0;
              while ((cm = cre.exec(rm[1]))) {
                var attrs = cm[1], body = cm[2] || "";
                var ref = /\br="([A-Z]+\d+)"/.exec(attrs), type = /\bt="([^"]+)"/.exec(attrs);
                var col = ref ? colIndex(ref[1]) : next;
                var v = /<v>([\s\S]*?)<\/v>/.exec(body), val = "";
                if (type && type[1] === "s") val = v ? (sst[parseInt(v[1], 10)] || "") : "";
                else if (type && type[1] === "inlineStr") val = texts(body);
                else val = v ? unxml(v[1]) : "";
                while (row.length < col) row.push("");
                row[col] = val; next = col + 1;
              }
              if (row.some(function (c) { return c !== ""; })) rows.push(row);
            }
            var w = rows.reduce(function (a, r2) { return Math.max(a, r2.length); }, 0);
            return rows.map(function (r2) { while (r2.length < w) r2.push(""); return r2; });
          });
        });
    });
  }
  function readFile(buf) {
    var b = new Uint8Array(buf);
    if (b.length >= 4 && u32(b, 0) === 0x04034b50) return readXlsx(buf);
    if (b.length >= 4 && u32(b, 0) === 0xe011cfd0) return Promise.reject(fail("old-xls"));
    return Promise.resolve(parseCSV(new TextDecoder().decode(b)));
  }

  /* ---------- Колонки и работы ---------- */
  function pick(headers, tests) {
    for (var t = 0; t < tests.length; t++)
      for (var i = 0; i < headers.length; i++) if (tests[t].test(String(headers[i] || "").trim())) return i;
    return -1;
  }
  function guessColumns(headers) {
    var job = pick(headers, [/^(job|work ?order|wo|order)\s*(#|no\.?|num(ber)?|id)$/i, /^(№|номер|numéro|numero|número)/i, /^(job|work ?order)/i, /#$/]);
    var client = pick(headers, [/^(account|customer|client|cliente|клиент|заказчик)/i, /(account|customer|client)/i]);
    if (client === job) client = -1;
    return { job: job, client: client };
  }
  function clip(s, n) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n); }
  function toJobs(rows, map) {
    if (!rows || map.job < 0) return [];
    var seen = {}, out = [];
    for (var i = 1; i < rows.length && out.length < MAX_ROWS; i++) {
      var job = clip(rows[i][map.job], JOB_LEN);
      if (!job) continue;
      var key = job.toLowerCase();
      if (seen[key]) continue;
      seen[key] = 1;
      out.push({ job: job, client: map.client >= 0 ? clip(rows[i][map.client], CLIENT_LEN) : "" });
    }
    return out;
  }
  function findJob(state, job) {
    var k = String(job || "").trim().toLowerCase();
    if (!state || !state.jobs || !k) return null;
    for (var i = 0; i < state.jobs.length; i++) if (state.jobs[i].job.toLowerCase() === k) return state.jobs[i];
    return null;
  }

  var api = { parseCSV: parseCSV, readXlsx: readXlsx, readFile: readFile, guessColumns: guessColumns, toJobs: toJobs, findJob: findJob, KEY: "granite.jobs" };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SlabJobs = api;
})(typeof window !== "undefined" ? window : this);
