// The label itself: its width, and the edge that clicks into the bin
import test from "node:test"; import assert from "node:assert/strict";
import { checkSize, isCustom, listSpecs, readJson, same, sizeOf, toItem, usualSize, writeJson, writeList } from "../site/spec.js"; import { CLIP, LABEL, WIDTHS, drawLabel, labelMeshes, plateMax, arrange, BEDS, bedOf } from "../site/label.js";
import { box, closed, make, near, sound, volume } from "./help.mjs";
const LIST = listSpecs("M2x6, M3x20, M3x60, M4x100, M5x30 button, M6x20, M6x80 countersunk torx, 4x70 wood, 3.5x35 drywall, 2.5x50 nail, M3 nut, M6 nut, M4 washer, Spare parts, A long text for a hook");
test("one to four units of Gridfinity", () => { assert.deepEqual(WIDTHS, [1, 2, 3, 4].map((n) => 42 * n - 6)); assert.equal(LABEL.width, WIDTHS[0]); });
for (const w of [24, 57, ...WIDTHS]) test(`labels ${w} wide`, () => {
  for (const s of LIST) for (const side of s.length ? ["shape", "outline", "lines", "length", "width", "none"] : [undefined]) for (const h of [11, 16]) { const l = make({ ...s, ...(side ? { side } : {}) }, h, w); sound(l, `${JSON.stringify(s)} ${side} ${w} x ${h}`); const b = box(labelMeshes(l).body.v); near(b[1] - b[0], w); near(b[3] - b[2], h); }
});
test("a wider label shows long screws whole", () => { for (const [w, length] of [[36, 30], [78, 70], [120, 110], [162, 150]]) for (const s of [{ thread: "M3" }, { use: "wood", diameter: 4 }]) assert.ok(!make({ type: "screw", ...s, length, head: "countersunk" }, 11, w).losses.some((x) => x.word === "shortened"), `${w} ${length}`); });
test("a very narrow label stays sound", () => { for (const w of [15, 18]) for (const s of LIST) { const l = drawLabel(toItem(s), 11, w), b = l.art.length ? box(l.art.flat(2)) : [0, 0]; assert.ok(b[0] >= -w / 2 + 0.5 && b[1] <= w / 2 - 0.5, `${l.label} ${w} ${b}`); const { body } = labelMeshes(l); assert.ok(closed(body), `${l.label} ${w}`); } });
test("the clip has the sizes that were asked", () => {
  const art = make(LIST[1]).art, solid = (clip) => { const { body, inlay } = labelMeshes({ art, height: 11, width: 36, clip }); assert.ok(closed(body) && closed(inlay), JSON.stringify(clip)); return { v: volume(body) + volume(inlay), z: [...new Set(body.v.map((p) => p[2]))].sort((a, b) => a - b) }; };
  const corner = (4 - Math.PI) * 0.25, plate = (w, h) => w * h - corner; // corners of 0.5
  for (const c of [CLIP, { thickness: 2, grooveDepth: 0.4, grooveHeight: 0.8, grooveFromBack: 0.6 }, { thickness: 0.8, grooveDepth: 0.1, grooveHeight: 0.2, grooveFromBack: 0.2 }, { thickness: 1.6, grooveDepth: 0, grooveHeight: 0.6, grooveFromBack: 0.2 }]) {
    assert.deepEqual(checkSize({ ...usualSize(), clip: c }), []); const { v, z } = solid(c), g = c.grooveDepth; near(v, plate(36, 11) * c.thickness - (plate(36, 11) - plate(36 - 2 * g, 11 - 2 * g)) * c.grooveHeight, 0.05); near(z.at(-1), c.thickness); if (g) assert.ok(z.some((a) => Math.abs(a - (c.thickness - c.grooveFromBack)) < 1e-6));
  }
});
test("sizes that cannot be made are named", () => {
  const bad = (s) => readJson(JSON.stringify({ ...s, labels: ["M3x8"] })).errors.join(" | ");
  assert.equal(bad({ labelWidth: 78, clip: { grooveDepth: 0.3 } }), ""); assert.match(bad({ labelWidth: 200 }), /labelWidth: must be a number from 15 to 170/); assert.match(bad({ clip: { grooveHeight: 1 } }), /clip.thickness: must be 1.6 mm or more/); assert.match(bad({ clip: { depth: 1 } }), /clip.depth: is not known/); assert.match(bad({ clip: 3 }), /clip: must be an object/); assert.match(bad({ clip: null }), /clip: must be an object/); assert.match(bad({ clip: { thickness: "2" } }), /clip.thickness: must be a number/);
});
test("width and clip in the JSON", () => {
  const size = { height: 11, width: 78, clip: { ...CLIP, grooveDepth: 0.3 } }, r = readJson(writeJson(LIST, size)); assert.deepEqual(r, { labels: LIST, size, errors: [] }); assert.ok(!/labelWidth|clip/.test(writeJson(LIST))); assert.equal(readJson('{"labels":["M3x8"]}').size, undefined);
});
test("wide labels stay on the plate", () => { for (const w of [15, 24, ...WIDTHS, 170]) for (const h of [9, 11, 30]) { const n = plateMax(h, w), b = box(arrange(Array(n).fill({ height: h, width: w }))[0].map((x) => x.at)); assert.ok(n >= 5 && b[1] - b[0] + w <= 173 && b[3] - b[2] + h <= 173, `${w} x ${h}: ${n}`); } });
test("a label can have a size of its own", () => {
  const own = [{ type: "screw", thread: "M5", length: 60, head: "cap", labelWidth: 78 }, { type: "text", text: "Spare parts", labelWidth: 120, labelHeight: 14 }, { type: "nut", thread: "M4" }];
  for (const text of [writeList(own, usualSize()), writeJson(own)]) { const r = readJson(text); assert.deepEqual(r.errors, []); assert.ok(r.labels.every((l, i) => same(l, own[i])), text); }
  assert.match(writeList(own, usualSize()), /^M5x60 \[labelWidth 78\]\nSpare parts \[labelWidth 120, labelHeight 14\]\nM4 nut$/);
  assert.deepEqual(own.map((l) => sizeOf(l, usualSize())), [{ width: 78, height: 11 }, { width: 120, height: 14 }, { width: 36, height: 11 }]);
  assert.match(readJson('{"labels":[{"type":"text","text":"A","labelWidth":300}]}').errors[0], /labels\[0\].labelWidth: must be a number from 15 to 170/); assert.ok(!isCustom(own[0]));
});
test("labels of several sizes share the plates and never touch", () => {
  let seed = 7; const pick = (l) => l[(seed = (seed * 1103515245 + 12345) % 2147483648) % l.length];
  for (let run = 0; run < 200; run++) {
    const all = Array.from({ length: 1 + run % 90 }, (_, id) => ({ id, width: pick([15, 36, 36, 78, 120, 162, 170]), height: pick([9, 11, 11, 11.15, 14, 30]) })), plates = arrange(all); assert.deepEqual(plates.flat().map((x) => x.label.id).sort((a, b) => a - b), all.map((l) => l.id));
    for (const p of plates) for (const [i, { label: a, at: [x, y] }] of p.entries()) {
      assert.ok(Math.abs(x) + a.width / 2 <= 86.5 && Math.abs(y) + a.height / 2 <= 86.5, `run ${run}: over the edge`);
      for (const { label: b, at: [u, v] } of p.slice(i + 1)) assert.ok(Math.abs(x - u) >= (a.width + b.width) / 2 + 2.99 || Math.abs(y - v) >= (a.height + b.height) / 2 + 2.99, `run ${run}: too close`);
    }
  }
  assert.equal(arrange([...Array(8).fill({ width: 162, height: 11 }), ...Array(8).fill({ width: 36, height: 11 })]).length, 1);
});
test("the space between labels is kept on the plate, and no plate grows", () => {
  for (const [bed, { x, y }] of [...Object.keys(BEDS), 200, "250x210", "180x150", 500].map((b) => [b, bedOf(b)])) for (const gap of [1, 2.5, 5, 10]) for (const width of [15, 36, 78, 170]) {
    const plates = arrange(Array.from({ length: 120 }, (_, id) => ({ id, width, height: id % 2 ? 11 : 9 })), gap, bed); assert.equal(plates.flat().length, 120);
    for (const p of plates) p.forEach(({ label: l, at }, k) => { assert.ok(at[0] - l.width / 2 >= x[0] - 1e-6 && at[0] + l.width / 2 <= x[1] + 1e-6 && at[1] - l.height / 2 >= y[0] - 1e-6 && at[1] + l.height / 2 <= y[1] + 1e-6); for (const o of p.slice(k + 1)) assert.ok(Math.abs(o.at[0] - at[0]) >= width + gap - 1e-6 || Math.abs(o.at[1] - at[1]) >= (l.height + o.label.height) / 2 + gap - 1e-6); });
  }
});
test("a larger plate holds more, and a few labels lie in its middle", () => {
  for (const [bed, n] of [[180, 40], [220, 60], [256, 90]]) { const all = Array(n + 1).fill({ width: 36, height: 11 }); assert.deepEqual(arrange(all, 3, bed).map((p) => p.length), [n, 1]); assert.deepEqual(arrange(all.slice(0, 1), 3, bed)[0][0].at, [0, 0]); }
});
