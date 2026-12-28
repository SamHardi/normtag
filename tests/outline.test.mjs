// "Head + lines": the head as an outline, the shank as a line with a stroke at its tip
import test from "node:test"; import assert from "node:assert/strict";
import { USES, NAILS } from "../site/fasteners.js"; import { check, full, readJson, writeJson } from "../site/spec.js"; import { headLines } from "../site/label.js"; import { box, gap, make, near, sound } from "./help.mjs";
const PARTS = [...Object.entries(USES).flatMap(([use, u]) => Object.entries(u.heads).flatMap(([head, h]) => [...new Set(Object.values(h.drives).flatMap((n) => Object.keys(n.sizes)))].map((t) => ({ type: "screw", ...(use === "metal" ? { thread: `M${t}` } : { use, diameter: +t }), head })))), ...Object.entries(NAILS).flatMap(([head, n]) => n.common.map((diameter) => ({ type: "nail", diameter, head })))];
const all = (list) => box(list.flatMap((s) => s[0]));
for (const h of [9, 11, 16]) test(`every head as an outline, at real size, label ${h}`, () => {
  let drawn = 0, n = 0;
  for (const s of PARTS) for (const length of [8, 16, 20, 34, 50]) {
    const spec = { ...s, length, side: "outline" }, name = `${JSON.stringify(spec)} ${h}`; if (check(spec).length) continue; n++;
    const l = make(spec, h), f = full(spec), cut = l.losses.map((x) => x.word); sound(l, name); if (l.mode !== "outline") { assert.ok(cut.length, `${name}: changed without a word`); continue; } drawn++;
    const b = all(l.side), old = make({ ...spec, side: "shape" }, h); if (old.mode === "shape" && !old.losses.some((x) => x.word === "head cut")) { const o = all(old.side); near(b[0], o[0]); near(b[2], o[2]); near(b[3], o[3]); } // same place and size as the whole shape
    if (!cut.includes("head cut")) near(b[3] - b[2], Math.max(f.headWidth, f.shank), 0.02);
    const tip = l.side.at(-1)[0].filter(([x]) => Math.abs(x - b[1]) < 1e-6).map((p) => p[1]); near(Math.max(...tip) - Math.min(...tip), f.shank); // the stroke at the tip is as high as the shank is thick
    if (l.side.length > 1) assert.ok(gap(l.side[0][0], l.side[1][0]) >= 0.45, name);
    for (const [p, ...white] of l.side) for (const q of white) { assert.ok(gap(p, q) >= 0.48, `${name}: line of the head ${gap(p, q)}`); const w = box(q); assert.ok(w[1] - w[0] >= 0.45 && w[3] - w[2] >= 0.45, `${name}: white of ${w[1] - w[0]} x ${w[3] - w[2]}`); }
  }
  assert.ok(drawn / n > (h === 9 ? 0.1 : h === 11 ? 0.3 : 0.6), `${drawn} of ${n}`); if (process.env.SHOW) console.log(h, drawn, "of", n);
});
test("heads can be told apart, no head means lines only", () => {
  const at = (head) => JSON.stringify(make({ type: "screw", thread: "M3", length: 16, head, side: "outline" }).side); assert.equal(new Set(["cap", "countersunk", "button", "pan", "hex"].map(at)).size, 5);
  assert.equal(make({ type: "screw", shank: 3, length: 16, head: "none", side: "outline", text: "Rod" }).mode, "lines");
});
test("no room for the whole head: cut at a zigzag as the full shape is, lines only when even that is too big", () => {
  for (const spec of [{ type: "screw", use: "wood", diameter: 4, length: 30, side: "outline" }, { type: "screw", thread: "M5", length: 20, side: "outline" }]) {
    const l = make(spec), o = make({ ...spec, side: "shape" }); sound(l, JSON.stringify(spec)); assert.equal(l.mode, "outline"); assert.deepEqual(l.losses.map((x) => x.word), o.losses.map((x) => x.word)); assert.equal(l.losses[0].word, spec.use ? "head cut" : "shortened");
    const [p, white] = l.side[0]; near(box(p)[2], box(o.side.flat(2))[2]); assert.ok(gap(p, white) >= 0.45, `line along the zigzag ${gap(p, white)}`);
  }
  const l = make({ type: "screw", thread: "M8", length: 20, side: "outline" }); assert.equal(l.mode, "lines"); assert.ok(l.notes.some((n) => /No room for the head from the side/.test(n))); assert.equal(make({ type: "screw", thread: "M5", length: 20, side: "outline" }, 16).losses.length, 0);
});
test("outline in the JSON", () => { const list = [{ type: "screw", thread: "M3", length: 16, side: "outline" }]; assert.deepEqual(readJson(writeJson(list)).labels, list); });
test("a head thinner than its lines is black", () => { const s = { shape: "cylinder", head: 5, height: 1, d: 3 }; assert.equal(headLines(s, 0, 0, 10)[0].length, 1); assert.equal(headLines({ ...s, height: 3 }, 0, 0, 10)[0].length, 2); });
