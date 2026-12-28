// Nails, screws for wood and drywall
import test from "node:test"; import assert from "node:assert/strict";
import { USES, NAILS, HEADS, SHAPES, THREADS, nailHead } from "../site/fasteners.js"; import { fromText, describe, readJson, check, full, toItem, standard } from "../site/spec.js"; import { drawLabel, whole } from "../site/label.js";
import { asLines, box, near, make, sound, gap } from "./help.mjs";
const says = (l, r) => l.notes.some((n) => r.test(n)), all = (l) => box(l.side.flatMap((s) => s[0]));
const apart = (l, name) => { if (l.front.length) for (const s of l.side) assert.ok(gap(l.front[0][0], s[0]) >= 0.45, `${name}: ${gap(l.front[0][0], s[0])}`); if (l.side.length > 1) assert.ok(gap(l.side[0][0], l.side[1][0]) >= 0.45, name); };
/** Every part that has a standard, with a pointed tip. */
const PARTS = [...["wood", "drywall"].flatMap((use) => Object.entries(USES[use].heads).flatMap(([head, h]) => Object.entries(h.drives).flatMap(([drive, n]) => Object.entries(n.sizes).map(([d, z]) => ({ spec: { type: "screw", use, diameter: +d, head, drive }, z }))))),
  ...Object.entries(NAILS).flatMap(([head, n]) => n.common.map((d) => ({ spec: { type: "nail", diameter: d, head }, z: nailHead(head, d) })))];
for (const h of [9, 11, 11.15, 16]) test(`nails, wood and drywall screws at real size, label ${h}`, () => {
  assert.ok(PARTS.length > 60);
  for (const { spec, z: [width, high] } of PARTS) for (const length of [16, 25, 32, 50, 90]) {
    const l = make({ ...spec, length }, h), name = `${JSON.stringify(spec)} x${length} ${h}`; sound(l, name); apart(l, name); if (asLines(l, length, spec.diameter, name)) continue; if (says(l, /Too big/)) { assert.equal(l.side.length, 0); continue; }
    const b = all(l), pts = l.side.at(-1)[0]; if (!says(l, /Too long/)) near(b[1] - b[0], length + (whole(spec.head) ? 0 : high)); // whole length, head included where it sinks in
    if (!says(l, /head is/)) near(b[3] - b[2], width); assert.equal(l.cut, says(l, /Too long|head is/));
    if (l.side.length > 1 || !says(l, /Too long/)) { const end = pts.filter(([x]) => Math.abs(x - b[1]) < 1e-6).map((p) => p[1]); near(Math.max(...end) - Math.min(...end), 0.5); } // the tip is there, 0.5 wide
    if (!says(l, /head is/) && !["countersunk", "round"].includes(spec.head)) { const top = Math.max(...l.side[0][0].map((p) => p[1])), xs = l.side[0][0].filter((p) => p[1] > top - 1e-6 || (p[1] > top - 0.35 && spec.head === "bugle")).map((p) => p[0]); assert.ok(Math.max(...xs) - Math.min(...xs) >= 0.5, `${name}: edge of the head too thin to print`); }
    if (l.front.length && !l.alone) near(box(l.front[0][0])[3] - box(l.front[0][0])[2], width, 0.02);
  }
});
test("own sizes: pointed, every head", () => {
  for (const head of [...Object.keys(SHAPES), "none"]) for (const d of [1, 2.2, 4, 6.5]) for (const wide of [1.5, 2.6]) for (const length of [8, 26, 80]) for (const side of ["shape", "outline", "lines", "length", "width", "none"]) for (const use of head === "bugle" ? ["wood", "metal"] : ["wood"]) { const s = { type: "screw", use, shank: d, length, head, side, text: "Hook, big", ...(head === "none" ? {} : { headWidth: Math.max(2, +(d * wide).toFixed(1)), headHeight: +Math.max(0.5, d * 0.7).toFixed(1), drive: "none" }) }; if (!check(s).length) { const l = make(s); sound(l, JSON.stringify(s)); apart(l, JSON.stringify(s)); } }
  for (const head of Object.keys(NAILS)) for (const d of [1, 3.3, 8]) for (const length of [10, 45]) sound(make({ type: "nail", shank: d, head, headWidth: Math.min(18, d * 2), headHeight: d * 0.5, length }), `nail ${head} ${d}`);
});
test("short texts, names, sizes in between, wrong entries", () => {
  for (const [t, name, label] of [["4x40 wood", "Wood screw, Torx", "4x40"], ["4 x 40 mm wood screw phillips", "Wood screw, Phillips", "4x40"], ["3.5x35 drywall", "Drywall screw, Phillips", "3.5x35"], ["2.5x50 nail", "Flat head nail", "2.5x50"], ["2x40 finishing nails", "Lost head nail", "2x40"], ["2.7x27 clout nail", "Large head nail", "2.7x27"], ["2.5x35 drywall nail", "Drywall nail", "2.5x35"]]) { const s = fromText(t); assert.deepEqual([describe(s), toItem(s).text], [name, label], t); }
  for (const t of ["7x40 wood", "9x90 nail", "4x40", "3.9x40 wood"]) assert.equal(fromText(t).type, "text", t);
  assert.deepEqual([nailHead("flat", 3.5), nailHead("flat", 2.4), nailHead("flat", 0.9), nailHead("clout", 3.5)], [[7.7, 2.1], [5.9, 1.44], undefined, undefined]); assert.equal(standard({ type: "nail", diameter: 1.5 }).headWidth, 4); // half way between 3.9 and 4
  for (const [json, wrong] of [['[{"type":"screw","use":"wood","thread":"M4","length":20}]', /thread: is for metal screws/], ['[{"type":"screw","diameter":4,"length":20}]', /diameter: is for wood/], ['[{"type":"nail","length":20}]', /diameter: is missing/], ['[{"type":"nail","diameter":3.5,"length":20,"head":"clout"}]', /head: has no standard sizes for 3.5 mm. Choose another kind/], ['[{"type":"screw","use":"wood","diameter":4,"length":20,"head":"pan"}]', /head: has no standard sizes for 4 mm/],
    ['[{"type":"screw","use":"stone","diameter":4,"length":20}]', /use: must be one of metal, wood, drywall/], ['[{"type":"nail","diameter":2,"length":20,"side":"thin"}]', /side: must be one of auto, shape, outline, lines, length, width, none/], ['[{"type":"nail","diameter":2,"length":20,"drive":"hex"}]', /drive: is not known for a nail/]]) assert.match(readJson(json).errors.join("\n"), wrong, json);
  const old = (side) => JSON.stringify(drawLabel(toItem({ type: "screw", thread: "M3", length: 20, side }), 11).art); assert.equal(old(true), old(undefined)); assert.equal(old(false), old("none")); // lists saved before
});
