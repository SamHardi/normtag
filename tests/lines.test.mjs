// The side view as a line: its length or its width
import test from "node:test"; import assert from "node:assert/strict";
import { USES, NAILS, HEADS, SHAPES, THREADS, nailHead } from "../site/fasteners.js"; import { fromText, describe, readJson, check, full, toItem, standard } from "../site/spec.js"; import { drawLabel } from "../site/label.js";
import { box, near, make, sound, gap } from "./help.mjs";
const says = (l, r) => l.notes.some((n) => r.test(n)), all = (l) => box(l.side.flatMap((s) => s[0]));
const apart = (l, name) => { if (l.front.length) for (const s of l.side) assert.ok(gap(l.front[0][0], s[0]) >= 0.45, `${name}: ${gap(l.front[0][0], s[0])}`); if (l.side.length > 1) assert.ok(gap(l.side[0][0], l.side[1][0]) >= 0.45, name); };
/** Every part that has a standard, with a pointed tip. */
const PARTS = [...["wood", "drywall"].flatMap((use) => Object.entries(USES[use].heads).flatMap(([head, h]) => Object.entries(h.drives).flatMap(([drive, n]) => Object.entries(n.sizes).map(([d, z]) => ({ spec: { type: "screw", use, diameter: +d, head, drive }, z }))))),
  ...Object.entries(NAILS).flatMap(([head, n]) => n.common.map((d) => ({ spec: { type: "nail", diameter: d, head }, z: nailHead(head, d) })))];
for (const h of [9, 11, 11.15, 16]) test(`the side view as a line, label ${h}`, () => {
  const screws = Object.entries(HEADS).flatMap(([head, n]) => Object.entries(n.drives).flatMap(([drive, { sizes }]) => THREADS.filter((t) => sizes[t]).map((t) => ({ spec: { type: "screw", thread: `M${t}`, head, drive } }))));
  const parts = PARTS.filter(({ spec: p }) => p.type === "screw" || [1.2, 2.4, 3.5, 6].includes(p.diameter)); // the line depends on the size only: smallest, usual and largest nails
  for (const { spec } of [...screws, ...parts, { spec: { type: "screw", thread: "M4", head: "none" } }]) for (const [length, text] of [[20], [30], [33, "Big (jig), Q"], [60]]) {
    const s = { ...spec, length, ...(text ? { text } : {}) }, name = `${JSON.stringify(s)} ${h}`, d = full(s).shank; if (check(s).length) continue;
    const a = make({ ...s, side: "length" }, h); sound(a, name); apart(a, name); const b = all(a); if (says(a, /Too long/)) assert.ok(a.cut && a.side.length > 1 || b[1] - b[0] < length, name); else near(b[1] - b[0], length); assert.ok([1.2, 1.8].some((k) => Math.abs(b[3] - b[2] - k) < 1e-6), name);
    const w = make({ ...s, side: "width" }, h), c = all(w); if (!w.side.length) { assert.ok(d === 10 && h === 9, name); sound(w, name); continue; } // M10 is wider than this label is high
    sound(w, name); apart(w, name); near(c[3] - c[2], d); assert.ok(!says(w, /broken|left out|Too long/), name);
  }
});
test("with the length as a line the whole head fits for M5, and for M6 up to 20 mm", () => {
  for (const length of [16, 25, 30, 32, 34, 40]) assert.ok(make({ type: "screw", thread: "M5", length, side: "length" }).front.length > 1, `M5x${length}`);
  assert.ok(make({ type: "screw", thread: "M6", length: 20, side: "length" }).front.length > 1); for (const length of [20, 30, 40]) for (const s of [{ use: "wood", diameter: 4 }, { use: "drywall", diameter: 3.5 }]) assert.ok(make({ type: "screw", ...s, length, side: "length" }).front.length > 1);
});
