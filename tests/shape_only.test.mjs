// Shape only: one clear drawing for every size of a part, not to scale
import test from "node:test"; import assert from "node:assert/strict";
import { INSERTS, NAILS, SET, THREADS, USES } from "../site/fasteners.js"; import { check, listSpecs, lookalikes, readJson, readLink, same, threadsOf, toItem, toLine, usualSize, writeJson, writeLink } from "../site/spec.js";
import { drawLabel, shortest, TYPICAL, ways } from "../site/label.js"; import { box, near, sound } from "./help.mjs";
const free = (spec, h = 11, w = 36, margin) => drawLabel(toItem(spec, false), h, w, margin), tall = (l) => { const b = box(l.side[0][0]); return b[3] - b[2]; };
const HEADED = Object.entries(USES).flatMap(([use, u]) => Object.entries(u.heads).flatMap(([head, h]) => Object.entries(h.drives).map(([drive, d]) => ({ type: "screw", ...(use === "metal" ? { thread: `M${THREADS.find((t) => +t >= 3 && d.sizes[t]) ?? THREADS.find((t) => d.sizes[t])}` } : { use, diameter: +u.sizes.find((t) => d.sizes[t]) }), head, drive }))));
const ALL = [...HEADED.flatMap((s) => [8, 20, 100].map((length) => ({ ...s, length }))), ...Object.keys(SET).flatMap((drive) => [6, 20, 60].map((length) => ({ type: "screw", thread: "M4", head: "none", drive, length }))), ...[8, 100].map((length) => ({ type: "screw", thread: "M8", head: "none", length })), ...Object.keys(NAILS).flatMap((head) => [20, 50, 100].map((length) => ({ type: "nail", diameter: 3, head, length }))),
  ...["hex", "lock", "square"].map((kind) => ({ type: "nut", thread: "M4", ...(kind === "hex" ? {} : { kind }) })), { type: "washer", thread: "M4" }, { type: "washer", thread: "M4", kind: "spring" }, { type: "insert", thread: "M3", length: INSERTS.sizes[3][2][0] }].filter((s) => !check(s).length);

for (const [h, w] of [[9, 36], [11, 36], [11, 57], [15, 57], [24, 78], [40, 60]]) test(`every part on ${w} x ${h}: whole meshes, inside the label, the drawing at the right`, () => {
  assert.ok(ALL.length > 150);
  for (const spec of ALL) for (const show of spec.length === 8 ? ["both", "drawing"] : ["both"]) {
    const l = free({ ...spec, show }, h, w), name = `${JSON.stringify(spec)} ${show} ${h}x${w}`; sound(l, name); assert.equal(l.mode, "free", name); assert.deepEqual(l.losses, [], name);
    const [x0, x1, y0, y1] = box(l.art.flat(2)); assert.ok(x0 >= -w / 2 + 0.75 && x1 <= w / 2 - 0.75 && y0 >= -h / 2 + 0.3 && y1 <= h / 2 - 0.3, `${name} ${[x0, x1, y0, y1]}`);
    if (show === "both") { const text = box(l.words.flat(2)), part = box([...l.side, ...l.front].flat(2)); assert.ok(part[0] - text[1] >= 0.75, `${name}: text and drawing ${part[0] - text[1]} apart`); near(part[1], w / 2 - 0.8, 0.15); }
  }
});
test("the drawing does not depend on the size, only the length has three steps", () => {
  const art = (s) => JSON.stringify(free({ show: "drawing", ...s }).art), cap = (thread, length) => art({ type: "screw", thread, head: "cap", length });
  assert.equal(cap("M3", 8), cap("M10", 8)); assert.equal(art({ type: "nut", thread: "M2" }), art({ type: "nut", thread: "M10" })); assert.equal(art({ type: "washer", thread: "M2" }), art({ type: "washer", thread: "M10" }));
  for (const [use, [short, medium]] of Object.entries(TYPICAL)) { const of = (length) => art(use === "nail" ? { type: "nail", diameter: 3, length } : use === "metal" ? { type: "screw", thread: "M4", length } : { type: "screw", use, diameter: use === "wood" ? 4 : 3.5, length }), steps = [short - 2, short, short + 1, medium, medium + 1, 100].map(of); assert.deepEqual([steps[0] === steps[1], steps[1] === steps[2], steps[2] === steps[3], steps[3] === steps[4], steps[4] === steps[5]], [true, false, true, false, true], use); }
});
test("a thread on screws, none on nails", () => {
  const points = (s) => free({ length: 60, ...s }).side[0][0].length; assert.ok(points({ type: "screw", thread: "M4", head: "hex" }) > 40); assert.ok(points({ type: "screw", use: "wood", diameter: 4 }) > 30); assert.ok(points({ type: "nail", diameter: 3 }) < 15);
  for (const s of HEADED.filter((s) => s.drive !== "none")) assert.ok(free({ ...s, length: 40 }).side[0].length > 1, `${JSON.stringify(s)}: the tool is white in the head`);
});
test("the tool hole stays in the head, at most in the neck of it", () => {
  for (const s of HEADED.filter((s) => s.drive !== "none")) { const l = free({ ...s, length: 20, show: "drawing" }), xs = (r) => r.map((p) => p[0]), deep = Math.max(...xs(l.side[0][0])) - Math.min(...xs(l.side[0].slice(1).flat())), high = { cap: 5.2, button: 4.2, pan: 5.1, countersunk: 3.3, cheese: 4.6, hex: 5.2, round: 4.2, bugle: 3.6 }[s.head]; assert.ok(deep <= high + (s.head === "countersunk" ? 1.35 : 1.1), `${JSON.stringify(s)}: ${(deep - high).toFixed(2)} mm in the shank`); }
  for (const head of ["cap", "button", "countersunk", "hex"]) assert.equal(free({ type: "screw", thread: "M10", length: 100, head }).mode, "free", head);
});
test("big parts have room, with their real sizes as text", () => {
  const spec = { type: "screw", thread: "M10", length: 100, head: "hex" }; assert.equal(free(spec).label, "M10x100"); assert.ok(tall(free(spec)) > 7.5); assert.deepEqual(ways(toItem(spec, false), 11, 36), {});
  assert.equal(free(spec, 11, 20).kind, "text"); assert.deepEqual(free(spec, 11, 20).losses.map((x) => x.word), ["no drawing"]); assert.ok(shortest(toItem(spec, false), 11) <= 36);
  assert.ok(tall(free(spec, 24, 78)) > 1.8 * tall(free(spec))); // a higher label has a larger drawing
});
test("text of its own, letters, code and margin", () => {
  const s = { type: "screw", thread: "M8", length: 40, head: "hex" }; assert.equal(free({ ...s, text: "Desk" }).label, "Desk"); assert.equal(free({ ...s, letters: 3 }).letters, 3); assert.ok(free({ ...s, code: "qr" }, 24, 78).code); assert.equal(free({ ...s, code: "qr" }, 24, 78).mode, "free");
  const b = box(free(s, 15, 57, 3).art.flat(2)); assert.ok(b[0] >= -28.5 + 2.99 && b[1] <= 28.5 - 2.99); assert.equal(free({ ...s, show: "text" }).side.length, 0);
});
test("the side and front view do not matter", () => { const s = { type: "screw", thread: "M3", length: 16 }; for (const side of ["lines", "outline", "none", "length"]) for (const front of [true, "hole", "inside", false]) assert.deepEqual(free({ ...s, side, front }).art, free(s).art); });
test("different heads and tools stay apart", () => {
  const list = HEADED.filter((s) => s.thread).map((s) => ({ ...s, thread: "M4", length: 16 })).filter((s) => !check(s).length); assert.equal(lookalikes(list, list.map((s) => free(s))).size, 0);
});
test("for one label, for the list, in JSON, text and link", () => {
  const list = [{ type: "screw", thread: "M8", length: 40, head: "hex", realSize: false }, { type: "nut", thread: "M3" }], size = { ...usualSize(), realSize: false };
  assert.equal(toItem(list[0]).free, "metal"); assert.equal(toItem(list[1]).free, undefined); assert.equal(toItem(list[1], false).free, "metal"); assert.equal(toItem({ ...list[1], realSize: true }, false).free, undefined); assert.equal(toItem({ type: "text", text: "A" }, false).free, undefined);
  const r = readJson(writeJson(list, size)); assert.deepEqual([r.errors, r.size.realSize], [[], false]); assert.ok(r.labels.every((l, i) => same(l, list[i]))); assert.ok(!writeJson(list, usualSize()).includes('"realSize": true'));
  assert.equal(toLine(list[0]), "M8x40 hex [realSize false]"); assert.ok(same(listSpecs(toLine(list[0]))[0], list[0]));
  const link = writeLink(list, size); assert.match(link, /&realSize=false/); assert.equal(readLink(link).set.size.realSize, false); assert.ok(!/realSize=/.test(writeLink([list[1]], usualSize()))); assert.equal(readLink(writeLink([list[1]], usualSize())).set.size?.realSize, undefined);
  assert.match(readJson('{"realSize": "no", "labels": [{"type": "nut", "thread": "M3"}]}').errors.join(), /realSize/); assert.ok(check({ type: "nut", thread: "M3", realSize: 1 }).length); assert.ok(check({ type: "text", text: "A", realSize: false }).length);
});
