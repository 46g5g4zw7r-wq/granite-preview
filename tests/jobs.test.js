// Run: node tests/jobs.test.js
var assert = require("assert");
var zlib = require("zlib");
var J = require("../jobs-import.js");
var tests = [];
function test(name, fn) { tests.push([name, fn]); }

// Minimal .xlsx (zip, deflate) built in the test so no binary fixture is needed
function crc32(buf) {
  var c, crc = 0xffffffff;
  for (var n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function zip(files) {
  var parts = [], central = [], off = 0;
  Object.keys(files).forEach(function (name) {
    var raw = Buffer.from(files[name], "utf8"), comp = zlib.deflateRawSync(raw), nm = Buffer.from(name), crc = crc32(raw);
    var lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nm.length, 26);
    parts.push(lh, nm, comp);
    var ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(off, 42);
    central.push(ch, nm);
    off += 30 + nm.length + comp.length;
  });
  var cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  var b = Buffer.concat(parts.concat([cd, end]));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}
var SHEET = '<worksheet><sheetData>' +
  '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>' +
  '<row r="2"><c r="A2"><v>4521</v></c><c r="B2" t="s"><v>3</v></c><c r="C2" t="inlineStr"><is><t>Kitchen</t></is></c></row>' +
  '<row r="3"><c r="A3" t="s"><v>4</v></c><c r="C3"><v>7</v></c></row>' +
  '</sheetData></worksheet>';
var SST = '<sst><si><t>Job #</t></si><si><t>Account</t></si><si><t>Job Name</t></si><si><r><t>Smith </t></r><r><t>&amp; Sons</t></r></si><si><t>J-77</t></si></sst>';
var WB = '<workbook><sheets><sheet name="Open jobs" r:id="rId1"/></sheets></workbook>';
var RELS = '<Relationships><Relationship Id="rId1" Target="worksheets/data.xml"/></Relationships>';

test("parseCSV: quotes, embedded commas and newlines, BOM, CRLF", function () {
  var rows = J.parseCSV('﻿Job #,Account\r\n4521,"Smith, John"\r\n"J-77","Line ""A""\nB"\r\n');
  assert.deepStrictEqual(rows, [["Job #", "Account"], ["4521", "Smith, John"], ["J-77", 'Line "A"\nB']]);
});
test("parseCSV: semicolon and tab files are detected", function () {
  assert.deepStrictEqual(J.parseCSV("Job;Client\n1;A\n"), [["Job", "Client"], ["1", "A"]]);
  assert.deepStrictEqual(J.parseCSV("Job\tClient\n1\tA\n"), [["Job", "Client"], ["1", "A"]]);
});
test("guessColumns: Moraware-style headers pick job number and account", function () {
  assert.deepStrictEqual(J.guessColumns(["Job Name", "Job #", "Account", "Start"]), { job: 1, client: 2 });
  assert.deepStrictEqual(J.guessColumns(["Номер", "Клиент"]), { job: 0, client: 1 });
  assert.deepStrictEqual(J.guessColumns(["Customer", "Work Order"]), { job: 1, client: 0 });
  assert.deepStrictEqual(J.guessColumns(["A", "B"]), { job: -1, client: -1 });
});
test("toJobs: skips empty numbers, de-duplicates, trims and caps length", function () {
  var rows = [["Job #", "Account"], [" 4521 ", "Smith"], ["", "No number"], ["4521", "Dup"], ["j-77", ""], ["x".repeat(80), "y".repeat(200)]];
  var jobs = J.toJobs(rows, { job: 0, client: 1 });
  assert.strictEqual(jobs.length, 3);
  assert.deepStrictEqual(jobs[0], { job: "4521", client: "Smith" });
  assert.deepStrictEqual(jobs[1], { job: "j-77", client: "" });
  assert.strictEqual(jobs[2].job.length, 40); assert.strictEqual(jobs[2].client.length, 60);
});
test("toJobs: a missing job column gives nothing; a missing client column gives empty clients", function () {
  assert.deepStrictEqual(J.toJobs([["a"], ["1"]], { job: -1, client: -1 }), []);
  assert.deepStrictEqual(J.toJobs([["a"], ["1"]], { job: 0, client: -1 }), [{ job: "1", client: "" }]);
});
test("findJob: case-insensitive lookup in the imported list", function () {
  var st = { jobs: [{ job: "J-77", client: "Smith" }] };
  assert.strictEqual(J.findJob(st, " j-77 ").client, "Smith");
  assert.strictEqual(J.findJob(st, "J-78"), null);
  assert.strictEqual(J.findJob(null, "J-77"), null);
});
test("readXlsx: first sheet via workbook rels, shared/inline/rich strings, gaps filled", async function () {
  var buf = zip({ "xl/workbook.xml": WB, "xl/_rels/workbook.xml.rels": RELS, "xl/sharedStrings.xml": SST, "xl/worksheets/data.xml": SHEET });
  var rows = await J.readXlsx(buf);
  assert.deepStrictEqual(rows, [["Job #", "Account", "Job Name"], ["4521", "Smith & Sons", "Kitchen"], ["J-77", "", "7"]]);
});
test("readXlsx: an old .xls or random file is rejected with a clear code", async function () {
  var bad = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 1, 2, 3, 4]).buffer;
  await assert.rejects(J.readXlsx(bad), function (e) { return e.code === "not-xlsx"; });
});
test("readFile: picks the parser by content, xlsx or csv", async function () {
  var buf = zip({ "xl/workbook.xml": WB, "xl/_rels/workbook.xml.rels": RELS, "xl/sharedStrings.xml": SST, "xl/worksheets/data.xml": SHEET });
  assert.strictEqual((await J.readFile(buf))[1][0], "4521");
  var csv = new TextEncoder().encode("Job,Client\n1,A\n").buffer;
  assert.deepStrictEqual(await J.readFile(csv), [["Job", "Client"], ["1", "A"]]);
});

(async function () {
  var fails = 0;
  for (var t of tests) {
    try { await t[1](); console.log("ok  " + t[0]); } catch (e) { fails++; console.log("FAIL " + t[0] + " - " + e.message); }
  }
  console.log(fails ? fails + " failed" : tests.length + "/" + tests.length + " passed");
  process.exit(fails ? 1 : 0);
})();
