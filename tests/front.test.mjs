// The tool hole that was chosen is on the label: with the head, or alone where the head has no room. And length and width as lines
import test from "node:test"; import assert from "node:assert/strict";
import { USES, NAILS, THREADS, USUAL, EYE } from "../site/fasteners.js"; import { SIDES, check, full, readJson, same, toItem, writeJson } from "../site/spec.js"; import { drawLabel } from "../site/label.js"; import { box, holeRings, holeWidth, near, make, sound, gap } from "./help.mjs";
const SCREWS = Object.entries(USES).flatMap(([use, u]) => Object.entries(u.heads).flatMap(([head, h]) => Object.entries(h.drives).flatMap(([drive, n]) => Object.keys(n.sizes).map((t) => ({ type: "screw", ...(use === "metal" ? { thread: `M${t}` } : { use, diameter: +t }), head, drive })))));
const isUsual = (s) => [USUAL, EYE].includes(USES[s.use ?? "metal"].heads[s.head].drives[s.drive].norm); // same heads as the standard ones: two lengths are enough
const LENGTHS = [8, 12, 16, 20, 25, 30, 34, 50], says = (l, r) => l.notes.some((n) => r.test(n)), all = (list) => box(list.flatMap((s) => s[0]));
for (const h of [9, 11, 16]) for (const front of [true, "hole"]) test(`every tool hole, label ${h}, front ${front}`, () => {
  let missing = 0, n = 0;
  for (const s of SCREWS) for (const length of isUsual(s) ? [12, 25] : LENGTHS) for (const side of Object.keys(SIDES)) { const spec = { ...s, length, side, front }, name = `${JSON.stringify(spec)} ${h}`; if (check(spec).length) continue;
    const l = make(spec, h), f = full(spec), alone = front === "hole" || l.alone; for (const p of l.front) for (const q of l.side) assert.ok(gap(p[0], q[0]) >= 0.45, `${name} ${gap(p[0], q[0])}`);
    if (length === 20 || (h === 11 && length === 34)) sound(l, name); if (s.drive === "none") continue; const big = /^M(8|10)$/.test(s.thread); /* they need a higher or wider label */ if (!big) n++; const cut = l.losses.map((x) => x.word);
    if (!l.front.length) { if (l.cut || !["shape", "outline"].includes(l.mode)) missing += !big; /* a whole part goes before its tool hole */ if (process.env.SHOW) console.log(name, l.notes.join(" | ")); assert.ok(cut.includes("no tool hole"), name); continue; } assert.ok(!cut.includes("no tool hole"), name);
    if (!["slot", "combo", "hex", "hexpin"].includes(s.drive)) near(holeWidth(s.drive, holeRings({ ...l, alone })), f.driveWidth, 0.06); if (alone && s.drive !== "spanner") assert.equal(l.front.length, 1, name); // at real size, without the head
    if (l.mode === "lines") { const b = all(l.side); near(b[3] - b[2], f.shank); if (!cut.includes("shortened")) near(b[1] - b[0], length); assert.equal(cut.includes("shortened"), length > 34.4, name); }
  }
  assert.ok(missing / n < (h === 9 ? 0.12 : h === 11 ? 0.025 : 0.005), `${missing} of ${n} without the tool hole`);
});
test("length and width of nails and thin parts, words of every kind", () => {
  for (const [head, k] of Object.entries(NAILS)) for (const diameter of k.common) for (const length of [20, 30, 60]) for (const h of [9, 11, 16]) { const l = make({ type: "nail", head, diameter, length, side: "lines" }, h); sound(l, `${head} ${diameter}x${length} ${h}`); if (l.mode === "lines") { const b = all(l.side); near(b[3] - b[2], diameter); } }
  for (const text of ["Big (jig), Q", "\u00c9crou, \u00c7", "Q", "A long text for a hook"]) for (const t of THREADS) for (const length of [6, 33]) for (const side of ["shape", "lines", "length", "none"]) for (const front of [true, "hole"]) for (const h of [9, 11.15]) { const l = make({ type: "screw", thread: `M${t}`, ...(t < 1.4 ? { head: "cheese" } : {}), length, side, front, text }, h); sound(l, `${text} M${t}x${length} ${side} ${front} ${h}`); }
});
test("wrong and old values of front", () => {
  assert.match(readJson('[{"type":"screw","thread":"M3","length":20,"front":"ring"}]').errors.join(), /front: must be one of true, false, hole/);
  const art = (front) => JSON.stringify(drawLabel(toItem({ type: "nail", diameter: 2, length: 20, front }), 11).art); assert.equal(art("hole"), art(true)); // a nail has no hole: its head stays
});
test("length and width cannot be taken for length only", () => {
  for (const [thread, length] of [["M2", 10], ["M2.5", 12], ["M3", 16], ["M4", 25], ["M5", 20], ["M6", 30]]) {
    const at = (side) => make({ type: "screw", thread, length, side }).side[0][0], p = at("lines"), b = box(p), top = p.filter(([, y]) => Math.abs(y - b[3]) < 1e-6).map(([x]) => x), wide = Math.max(...top) - Math.min(...top);
    assert.ok(wide >= 2.2, `${thread} ${wide}`); near(b[1] - b[0], length); near(Math.min(...top), b[0]); // the bars start where the length starts
    const end = p.filter(([x]) => Math.abs(x - b[1]) < 1e-6).map(([, y]) => y); near(Math.max(...end) - Math.min(...end), 1.8); assert.equal(p.filter(([x, y]) => Math.abs(y - b[3]) < 1e-6 && x > b[0] + 1).length, 1); // the last stroke is that of the length alone
    const o = box(at("length")); near(o[3] - o[2], 1.8);
  }
});
test("the head by name: whole where it can be, and the automatic side view gives way to it", () => {
  const at = (spec, front) => make({ type: "screw", head: "cap", drive: "hex", ...spec, ...(front === undefined ? {} : { front }) }, 11), m5 = { thread: "M5", length: 16 };
  assert.ok(at(m5).alone); const l = at(m5, true); assert.ok(!l.alone && l.front.length > 1, l.notes.join()); assert.equal(l.label, "M5x16"); sound(l, "M5x16");
  let gained = 0; for (const s of SCREWS) for (const length of [8, 16, 25]) { const spec = { ...s, length }; if (check(spec).length) continue; const auto = make(spec, 11), own = make({ ...spec, front: true }, 11), name = JSON.stringify(spec);
    if (auto.front.length && !auto.alone) assert.deepEqual(own.art, auto.art, name); // nothing to give up
    else if (own.front.length && !own.alone) { gained++; assert.ok(!own.losses.some((x) => x.word === "text cut"), name); sound(own, name); } else if (own.alone) assert.ok(own.losses.some((x) => x.word === "no head"), name); }
  assert.ok(gained > 50, `${gained}`);
  assert.deepEqual(readJson(writeJson([{ type: "screw", thread: "M5", length: 20, front: true }])).labels[0].front, true); assert.ok(!same({ type: "screw", thread: "M5", length: 20 }, { type: "screw", thread: "M5", length: 20, front: true }));
});
test("the tool hole in the head of the side view: white with black all round, at its real size where that fits", () => {
  const edge = (p, ring) => Math.min(...ring.map((a, i) => { const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }));
  let n = 0, inside = 0, real = 0;
  for (const s of SCREWS) for (const [length, h, side] of [[10, 11, "auto"], [16, 11, "auto"], [16, 9, "auto"], [25, 16, "shape"], [16, 11, "lines"]]) {
    const spec = { ...s, length, side, front: "inside" }; if (s.drive === "none" || check(spec).length) continue; const l = make(spec, h), name = `${s.head} ${s.drive} ${s.thread ?? s.diameter}x${length} ${side} ${h}`; n++;
    if (l.inHead) { inside++; real += l.inHead.size === 1; assert.equal(l.front.length, 0, name); assert.equal(l.mode, "shape", name); const [body, ...holes] = l.side[0]; assert.ok(holes.length >= 1, name); for (const q of holes) for (const p of q) assert.ok(edge(p, body) >= 0.449, `${name} ${edge(p, body)}`); assert.equal(says(l, /% of its size/), l.inHead.size < 1, name); }
    else if (side === "lines") assert.ok(!l.front.length || says(l, /needs the full shape/), name);
    if (side === "auto") sound(l, name);
  }
  assert.ok(inside > n * 0.25 && real > inside * 0.25, `${inside} of ${n}, ${real} at their real size`);
  const m3 = make({ type: "screw", thread: "M3", length: 16, head: "cap", drive: "hex", front: "inside" }, 11); assert.equal(m3.inHead.size, 1); near(Math.max(...m3.side[0][1].map((p) => p[0])) - Math.min(...m3.side[0][1].map((p) => p[0])), 2.5);
  const none = make({ type: "screw", thread: "M3", length: 16, head: "hex", drive: "none", front: "inside" }, 11); assert.ok(none.front.length); // no hole to show: the head from the front, as usual
});
