// Labels with only text: lines, letters, side, margin, copies and the shortest label
import test from "node:test"; import assert from "node:assert/strict";
import { drawLabel, shortest, LETTERS, MARGIN } from "../site/label.js"; import { toItem, readJson, writeJson, readLink, writeLink, writeList, listSpecs, usualSize, checkSize, check } from "../site/spec.js";
const words = (text, more = {}) => ({ type: "text", text, ...more }), draw = (spec, h = 11, w = 36, margin) => drawLabel(toItem(spec), h, w, margin);
const edges = (l) => { let [a, b, c, d] = [1e9, 1e9, -1e9, -1e9]; const walk = (p) => { if (typeof p[0] === "number") { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } else p.forEach(walk); }; walk(l.art); return [a, b, c, d]; };
test("chosen lines are kept, a long text finds its own", () => {
  const [, low, , high] = edges(draw(words("Kitchen salt\nfine"), 30, 60)); assert.ok(high - low > 15); assert.deepEqual(draw(words("Kitchen salt\nfine"), 30, 60).losses, []);
  assert.ok(draw(words("Raspberry Pi power supplies"), 30, 60).letters > 6); assert.ok(check(words("a\nb\nc\nd\ne\nf\ng")).length);
});
test("the chosen height of the letters is the height that is drawn", () => {
  for (const n of [3, 4, 5]) assert.ok(Math.abs(draw(words("Router", { letters: n })).letters - n) < 0.05, `${n}`); assert.match(draw(words("Router", { letters: 12 }), 9).notes.join(), /No room for letters of 12 mm/);
  assert.ok(check(words("a", { letters: LETTERS.min - 1 })).length && check(words("a", { letters: LETTERS.max + 1 })).length);
});
test("lines chosen by hand are a text, not a part that was not understood", () => assert.deepEqual(toItem(words("M4\nwashers")).notes, []));
test("left is left", () => { const l = edges(draw(words("Salt", { align: "left", letters: 4 }))), c = edges(draw(words("Salt", { letters: 4 }))); assert.ok(l[0] < -16.5 && Math.abs(c[0] + c[2]) < 0.6); });
test("nothing is drawn in the margin, for every kind of label", () => {
  for (const spec of [words("Kitchen salt"), words("Kitchen salt\nfine"), { type: "screw", thread: "M3", length: 12, head: "cap" }, { type: "nut", thread: "M4" }]) for (const m of [1, 2, 3, 5]) { const [a, b, c, d] = edges(draw(spec, 20, 60, m)); assert.ok(a >= m - 30 - 0.02 && c <= 30 - m + 0.02 && b >= m - 10 - 0.02 && d <= 10 - m + 0.02, `${JSON.stringify(spec)} ${m}: ${[a, b, c, d]}`); }
  assert.match(draw(words("Flour"), 9, 36, 8).notes[0], /No room for a margin of 8 mm/); for (const margin of [MARGIN.min - 0.1, MARGIN.max + 1]) assert.ok(checkSize({ ...usualSize(), margin }).length);
});
test("the shortest label shows everything, and one mm less does not", () => {
  for (const spec of [words("Flour"), words("Router: do not\nunplug", { letters: 3 }), { type: "screw", thread: "M3", length: 8, head: "cap" }]) { const w = shortest(toItem(spec), 11), seen = (x) => { const l = draw(spec, 11, x); return JSON.stringify([l.losses, l.notes, l.front.length, l.letters]); }; assert.deepEqual(draw(spec, 11, w).losses, []); if (w > 15) assert.notEqual(seen(w - 1), seen(w)); }
});
test("file, link and list keep all of it", () => {
  const list = [words("Kitchen salt\nfine", { letters: 6.5, align: "right", vertical: "bottom", copies: 4 }), { type: "screw", thread: "M3", length: 12, head: "cap", copies: 2 }], size = { ...usualSize(), margin: 2 };
  const json = readJson(writeJson(list, size)); assert.deepEqual(json.labels, list); assert.equal(json.size.margin, 2); const link = readLink(writeLink(list, size)); assert.deepEqual(readJson(link.text).labels, list); assert.equal(link.set.size.margin, 2);
  assert.deepEqual(listSpecs(writeList(list)).labels ?? readJson(writeList(list)).labels, list); for (const copies of [0, 1.5, 100]) assert.ok(check(words("a", { copies })).length);
});
test("right is right, top is top, bottom is bottom, with one line or with several", () => {
  for (const text of ["Salt", "Salt\nfine"]) for (const [h, w] of [[11, 36], [30, 60], [60, 100]]) {
    const at = (more) => edges(draw(words(text, { letters: text.includes("\n") ? 3 : 4, ...more }), h, w)), usual = at({}), right = at({ align: "right" }), top = at({ vertical: "top" }), bottom = at({ vertical: "bottom" });
    assert.ok(right[2] > w / 2 - 1.5 && right[2] <= w / 2 && right[0] > usual[0] + 3, `${right}`); assert.ok(top[3] > usual[3] + 0.3 && top[3] <= h / 2 - 0.3, `${top}`); assert.ok(bottom[1] < usual[1] - 0.3 && bottom[1] >= -h / 2 + 0.3, `${bottom}`);
    const both = at({ align: "right", vertical: "bottom" }); assert.ok(Math.abs(both[2] - right[2]) < 1e-6 && Math.abs(both[1] - bottom[1]) < 1e-6);
  }
  assert.ok(check(words("a", { align: "middle" })).length && check(words("a", { vertical: "center" })).length);
});
test("every line of a text at the right ends at the same place", () => {
  const l = draw(words("Hinges\nleft door", { letters: 3, align: "right" }), 30, 60), ys = l.words.map((p) => Math.max(...p.flat().map((q) => q[1]))), mid = (Math.max(...ys) + Math.min(...ys)) / 2, end = (upper) => Math.max(...l.words.filter((_, i) => ys[i] > mid === upper).flat(2).map((q) => q[0])); assert.ok(Math.abs(end(true) - end(false)) < 0.5);
});
test("letters beside a drawing have the height that was asked, or say why not", () => {
  const screw = { type: "screw", thread: "M3", length: 12, head: "cap" }, tall = (l) => { const y = l.words.flat(2).map((q) => q[1]); return Math.max(...y) - Math.min(...y); };
  for (const letters of [3, 4, 7.5]) { const l = draw({ ...screw, letters }, 24, 60); assert.ok(Math.abs(l.letters - letters) < 0.05 && Math.abs(tall(l) - letters) < 0.4, `${letters}: ${l.letters}, ${tall(l)}`); assert.deepEqual(l.losses, []); }
  const l = draw({ ...screw, letters: 20 }, 11, 36); assert.ok(l.words.length && l.losses.length, "told"); assert.deepEqual(draw({ ...screw, letters: 5 }, 11, 36).art, draw(screw, 11, 36).art, "5 mm is the usual height");
});
test("six lines are drawn, and a high label stays sound", () => {
  const l = draw(words("a\nb\nc\nd\ne\nf"), 60, 40); assert.deepEqual(l.losses, []); assert.equal(l.words.length, 6);
  for (const spec of [words("Hinges"), { type: "screw", thread: "M6", length: 40, head: "hex" }, { type: "nut", thread: "M8" }]) for (const h of [38, 100]) { const [a, b, c, d] = edges(draw(spec, h, 90)); assert.ok(a >= -45 && c <= 45 && b >= -h / 2 && d <= h / 2); }
});

test("letters that part a text by themselves keep to the height that was asked, or say so", () => {
  const at = (letters) => drawLabel(toItem({ type: "text", text: "Kitchen salt fine", ...(letters ? { letters } : {}) }), 11, 36), high = (l) => l.letters;
  assert.equal(high(at()), 5); assert.equal(high(at(4)), 4); assert.deepEqual(at(4).losses, []);
  for (const h of [8, 12]) assert.deepEqual(at(h).losses.map((x) => x.word), ["smaller letters"], `${h}`);
});
