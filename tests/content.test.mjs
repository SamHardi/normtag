// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// The text alone, or the drawing alone.
import test from "node:test"; import assert from "node:assert/strict"; import { box, make, near, sound } from "./help.mjs"; import { check, describe, readJson, same, toLine, writeJson } from "../site/spec.js"; import { ways } from "../site/label.js"; import { toItem } from "../site/spec.js";

const SCREWS = ["M2", "M3", "M4", "M6"].flatMap((thread) => ["cap", "pan", "countersunk", "hex", "none"].flatMap((head) => [8, 20, 33, 60].map((length) => ({ type: "screw", thread, head, length }))));
const LIST = [...SCREWS, { type: "screw", thread: "M4", length: 12, drive: "slot", head: "cheese" }, ...[20, 30, 50].map((length) => ({ type: "screw", use: "wood", diameter: 4, length, drive: "cross" })), { type: "nail", diameter: 2.5, length: 30 }, ...["M2", "M3", "M5", "M6"].flatMap((thread) => [{ type: "nut", thread }, { type: "washer", thread }])];
const views = (s) => (s.length ? [{}, ...["shape", "outline", "lines", "length", "width", "none"].map((side) => ({ side }))] : [{}]);

test("text alone: the words that the form writes, and no drawing", () => {
  for (const [spec, text] of [[{ type: "washer", thread: "M3" }, "M3 washer"], [{ type: "nut", thread: "M6" }, "M6 nut"], [{ type: "screw", thread: "M4", length: 60, head: "button" }, "M4x60"], [{ type: "nail", diameter: 2.5, length: 30 }, "2.5x30"]]) {
    const l = make({ ...spec, show: "text" }); assert.equal(l.label, text); assert.ok(l.words.length && !l.side.length && !l.front.length); assert.deepEqual([l.losses, l.notes], [[], []]); assert.deepEqual(ways(toItem({ ...spec, show: "text" }), 11), {}); sound(l, text);
  }
});
test("drawing alone: no words, real sizes, inside the label, nothing touches", () => {
  let n = 0; for (const spec of LIST) for (const v of views(spec)) for (const h of [11, 16]) {
    const s = { ...spec, ...v, show: "drawing" }; if (check(s).length) { assert.equal(check(s)[0][0], "show"); continue; } const l = make(s, h), name = JSON.stringify([s, h]);
    if (l.kind === "text") { assert.ok(l.words.length, name); continue; } n++; assert.ok(!l.words.length && l.art.length, name); sound({ ...l, words: [[[[-99, 0], [-98, 0], [-98, 1]]]] }, name);
    if (s.length && !l.cut && ["shape", "outline", "lines", "length"].includes(l.mode)) { const b = box(l.side.flat(2)); assert.ok(b[1] - b[0] >= s.length - 1e-3, name); }
  }
  assert.ok(n > 900, n);
  const w = box(make({ type: "washer", thread: "M3", show: "drawing" }).side.flat(2)); near(w[1] - w[0], 7, 0.01); near(w[0] + w[1], 0); // in the middle
});
test("nothing to draw is refused, and lists keep the choice", () => {
  assert.equal(check({ type: "screw", thread: "M3", length: 20, side: "none", front: false, show: "drawing" })[0][0], "show"); assert.equal(check({ type: "washer", thread: "M3", show: "no" })[0][0], "show"); assert.equal(check({ type: "text", text: "A", show: "text" })[0][0], "show");
  for (const spec of LIST) for (const show of ["text", "drawing"]) { const s = { ...spec, show }, r = readJson(toLine(s)); assert.ok(same(r.labels[0], s), toLine(s)); assert.ok(!same(s, spec)); assert.deepEqual(readJson(writeJson([s])).labels, [s]); }
  assert.ok(same({ type: "nut", thread: "M4" }, { type: "nut", thread: "M4", show: "both" })); assert.equal(toLine({ type: "washer", thread: "M3", show: "text" }), "M3 washer [show text]"); assert.equal(describe({ type: "washer", thread: "M3", show: "text" }), "Washer, text only");
});
