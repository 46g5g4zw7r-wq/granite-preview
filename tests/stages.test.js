// Run: node tests/stages.test.js
var assert = require("assert");
var S = require("../stages.js");
var tests = [];
function test(n, f) { tests.push([n, f]); }
function at(min) { return new Date(Date.UTC(2026, 11, 1, 8, min)).toISOString(); }

test("start + finish = one span with its duration and who", function () {
  var sp = S.spans([{ time: at(0), job: "J1", stage: "cnc1", ev: "start", name: "Иван", email: "ivan" },
                    { time: at(42), job: "J1", stage: "cnc1", ev: "finish", name: "Иван", email: "ivan" }]);
  assert.strictEqual(sp.length, 1); assert.strictEqual(sp[0].ms, 42 * 60000); assert.strictEqual(sp[0].who, "Иван");
});
test("started but not finished = live span counted up to now", function () {
  var now = Date.parse(at(30));
  var sp = S.spans([{ time: at(10), job: "J2", stage: "edge", ev: "start", name: "Оля", email: "olya" }], now);
  assert.strictEqual(sp[0].end, null); assert.strictEqual(sp[0].ms, 20 * 60000);
});
test("two people on the same job and stage are tracked separately", function () {
  var sp = S.spans([{ time: at(0), job: "J3", stage: "cnc1", ev: "start", email: "a", name: "A" },
                    { time: at(5), job: "J3", stage: "cnc1", ev: "start", email: "b", name: "B" },
                    { time: at(20), job: "J3", stage: "cnc1", ev: "finish", email: "a", name: "A" },
                    { time: at(30), job: "J3", stage: "cnc1", ev: "finish", email: "b", name: "B" }]);
  assert.deepStrictEqual(sp.map(function (s) { return s.who + ":" + s.ms / 60000; }), ["A:20", "B:25"]);
});
test("finish without start and entries without a job are ignored", function () {
  assert.strictEqual(S.spans([{ time: at(1), job: "J4", stage: "qc", ev: "finish" }, { time: at(2), name: "old check-in" }]).length, 0);
});
test("jobs: current stage, total time, done after final inspection", function () {
  var now = Date.parse(at(200));
  var js = S.jobs([
    { time: at(0), job: "J5", stage: "cnc1", ev: "start", email: "a" }, { time: at(40), job: "J5", stage: "cnc1", ev: "finish", email: "a" },
    { time: at(50), job: "J5", stage: "qc", ev: "start", email: "b" }, { time: at(60), job: "J5", stage: "qc", ev: "finish", email: "b" },
    { time: at(100), job: "J6", stage: "edge", ev: "start", email: "c" }], now);
  var j5 = js.filter(function (j) { return j.job === "J5"; })[0], j6 = js.filter(function (j) { return j.job === "J6"; })[0];
  assert.strictEqual(j5.done, true); assert.strictEqual(j5.current, null); assert.strictEqual(j5.totalMs, 50 * 60000);
  assert.strictEqual(j6.current, "edge"); assert.strictEqual(j6.done, false); assert.strictEqual(j6.totalMs, 100 * 60000);
  assert.strictEqual(js[0].job, "J6"); // активные сверху
});
test("dur formats minutes and hours", function () {
  assert.strictEqual(S.dur(42 * 60000, "ru"), "42 мин"); assert.strictEqual(S.dur(125 * 60000, "en"), "2 h 5 min");
});

var failed = 0;
tests.forEach(function (t) { try { t[1](); console.log("ok  " + t[0]); } catch (e) { failed++; console.log("FAIL " + t[0] + "\n     " + e.message); } });
console.log((tests.length - failed) + "/" + tests.length + " passed");
process.exit(failed ? 1 : 0);
