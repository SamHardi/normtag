// node --test tests/*.test.mjs
import test from "node:test"; import assert from "node:assert/strict";
import { SIZES as BASE, HEADS } from "../site/fasteners.js";
import { drawLabel, labelMeshes, arrange, textWidth, plateMax, HEIGHTS, LABEL } from "../site/label.js";
import { CAP, GLYPHS } from "../site/font.js";

import { asLines, box, near, sound, volume, closed, gap, parseItem, parseList } from "./help.mjs";
const SIZES = Object.fromEntries(Object.entries(BASE).filter(([k, s]) => s.outer).map(([k, s]) => [k, { ...s, head: HEADS.cap.drives.hex.sizes[k][0], height: HEADS.cap.drives.hex.sizes[k][1], socket: HEADS.cap.drives.hex.sizes[k][2] }]));
const draw = (t, h = 11) => drawLabel(parseItem(t), h);
/** The picture as it is in the mesh: points of the inlay left of x, front face, turned back to reading direction. */
const picture = (l) => l.art[0][0].map(([x, y]) => [x, y]);

test("list", () => {
  assert.deepEqual(parseList("M3x20, M4 nut;M5 washers\n\n m2.5 X 8 mm , M3×6").map((i) => [i.kind, i.text]), [["screw", "M3x20"], ["nut", "M4 nut"], ["washer", "M5 washers"], ["screw", "M2.5x8"], ["screw", "M3x6"]]);
  for (const t of ["M3x20 with nut", "M2x8 button", "M12x20", "nuts", "M3", "M3x0"]) assert.equal(parseItem(t).kind, "text", t);
  assert.match(draw("M12x20").notes[0], /No standard sizes for M12/);
});
const heads = [];
for (const h of HEIGHTS) for (const [m, s] of Object.entries(SIZES)) test(`M${m} at real size, label ${h}`, () => {
  const inMesh = (l) => { const v = labelMeshes(l).inlay.v; return [...l.side, ...l.front].flat(2).every(([x, y]) => v.some((p) => Math.abs(p[0] - x) < 1e-3 && Math.abs(-p[1] - y) < 1e-3)); };
  for (const L of [4, 5, 6, 8, 10, 12, 16, 20, 25, 30, 35, 40, 50]) {
    const l = draw(`M${m}x${L}`, h);
    if (l.mode === "lines") { // the full shape would be cut: length and width as lines, whole
      asLines(l, L, s.d, `M${m}x${L} ${h}`); if (l.front.length > 1) heads.push(`M${m}x${L} ${h}`); assert.ok(inMesh(l)); continue;
    }
    if (!l.side.length) { assert.ok(s.d >= 8 && l.notes.some((n) => /Too big/.test(n)), `M${m}x${L} ${h}`); continue; } // the words and the tool hole say it
    const p = l.side[0][0], b = box(p), under = b[0] + s.height, shank = box(p.filter(([x]) => x > under + 1e-6)), says = (r) => l.notes.some((n) => r.test(n));
    near(p.filter(([x]) => Math.abs(x - under) < 1e-9).length, 4);                      // the four corners under the head: height of the head is real
    near(shank[3] - shank[2], s.d);                                                      // thickness of the shank
    if (says(/Too long/)) assert.ok(shank[1] - under < L); else near(shank[1] - under, L); // length from under the head to the tip
    if (says(/head is/)) assert.ok(b[3] - b[2] < s.head); else near(b[3] - b[2], s.head);
    assert.equal(l.cut, says(/Too long/) || says(/head is/)); assert.equal(l.front.length === 0, says(/No room for the (head|tool)/));
    if (l.front.length > 1) { const o = box(l.front[0][0]), key = box(l.front[1][0]); near(o[1] - o[0], s.head, 0.01); near(o[3] - o[2], s.head, 0.01); near(key[1] - key[0], s.socket); heads.push(`M${m}x${L} ${h}`); }
    assert.ok(inMesh(l));
  }
  for (const t of ["nut", "washer"]) if (!draw(`M${m} ${t}`, h).side.length) assert.ok(s.d >= 8, `${m} ${t} ${h}`); if (s.d >= 8) return; // wider than the label is high
  const n = draw(`M${m} nut`, h), nb = box(n.side[0][0]), hole = box(n.side[0][1]); const corners = (2 * s.flats) / Math.sqrt(3), stands = corners <= h - 1 + 1e-6; near(nb[1] - nb[0], stands ? s.flats : corners); near(nb[3] - nb[2], stands ? corners : s.flats); near(hole[1] - hole[0], s.d, 0.01); assert.ok(!n.cut);
  const w = draw(`M${m} washer`, h), wb = box(w.side[0][0]), wh = box(w.side[0][1]); near(wb[1] - wb[0], s.outer, 0.01); near(wh[1] - wh[0], s.hole, 0.01); assert.equal(w.cut, s.outer > h - 1 + 1e-9); if (!w.cut) near(wb[3] - wb[2], s.outer, 0.01);
});
test("the whole head from the front is there for every M2, M2.5 and M3. For M4 up to 20 as well, unless the room went to the whole screw", () => {
  for (const h of HEIGHTS) for (const [m, max] of [["2", 50], ["2.5", 50], ["3", 50], ["4", 20], ["5", 0], ["6", 0]]) for (const L of [4, 5, 6, 8, 10, 12, 16, 20, 25, 30, 35, 40, 50]) { const there = heads.includes(`M${m}x${L} ${h}`), name = `M${m}x${L} ${h}`; if (m === "4" && !there && L <= max) assert.ok(!draw(`M${m}x${L}`, h).cut, name); else if (m === "4" || m === "5" || m === "6") assert.ok(!there || L <= Math.max(max, 6) || draw(`M${m}x${L}`, h).mode === "lines", name); else assert.ok(there, name); }
});
const LISTS = [...Object.keys(SIZES).flatMap((m) => [`M${m} nut`, `M${m} washer`, ...[3, 8, 12, 16, 20, 30, 60].map((l) => `M${m}x${l}`)]), "Spare parts", "Ø 3.2 & Büro", "ÀÉÎÕÜ ñç", "@%#$€™", "i", ".", "WWWWWWWWWWWWWWWW", "a very long line of text that never fits", ...Object.keys(GLYPHS).filter((c) => c !== " ")];
for (const h of HEIGHTS) test(`closed meshes, writing inside the groove, label ${h}`, () => {
  for (const t of LISTS) {
    const l = drawLabel(parseItem(t), h), { body, inlay } = labelMeshes(l); assert.ok(closed(body), t); assert.ok(closed(inlay), t); assert.ok(volume(inlay) > 0, t);
    near(volume(body) + volume(inlay), volume(labelMeshes({ art: [], height: h }).body), 1e-3);
    const b = box(l.art.flat(2)); assert.ok(b[0] >= -LABEL.width / 2 + 0.5 && b[1] <= LABEL.width / 2 - 0.5 && b[2] >= -h / 2 + 0.3 && b[3] <= h / 2 - 0.3, `${t} ${b}`);
  }
});
test("writing: capitals of 5 mm or more, clear of the pictures, which come after it", () => {
  for (const c of ["M", "x"]) assert.ok(GLYPHS[c]);
  assert.equal(Math.max(...GLYPHS.H[1][0][0].filter((_, i) => i % 2)), CAP);
  for (const h of HEIGHTS) for (const t of LISTS.slice(0, 54)) {
    const l = drawLabel(parseItem(t), h), M = box(l.words[0][0]), end = Math.max(...l.words.flat(2).map((p) => p[0])); near(M[3] - M[2], l.side.length ? 5 : 6);
    for (const g of l.words) for (const q of [...l.side, ...l.front.slice(0, 1)]) assert.ok(gap(g[0], q[0]) >= 0.45, t);
    if (l.front.length) { if (l.side.length) assert.ok(gap(l.front[0][0], l.side[0][0]) >= 0.45, t); assert.ok(box(l.front[0][0])[0] - end >= 2 - 1e-6, `${t}: the head would read as one more zero`); }
    if (l.side.length && (l.kind !== "screw" || (+l.size > 4 && l.mode !== "lines"))) assert.ok(box(l.side[0][0])[0] - end >= 1, t);
  }
});
test("plate fits a bed of 180 mm, labels stay apart", () => {
  for (const h of [9, 11, 11.15, 14, 20, 30]) { const n = plateMax(h), p = arrange(Array(n).fill({ height: h }))[0].map((x) => x.at), b = box(p); assert.ok(n >= 20 && b[1] - b[0] + 36 <= 172 && b[3] - b[2] + h <= 172, `${h}: ${n}`); assert.equal(new Set(p.map(String)).size, n); }
  assert.equal(plateMax(11), 40);
});
test("washers keep their word: on a second line where one line has no room", () => {
  for (const m of ["M2", "M2.5", "M3", "M4", "M5", "M6"]) for (const h of HEIGHTS) {
    const l = draw(`${m} washer`, h), lows = l.words.map((g) => box(g[0])), name = `${m} ${h}`; sound(l, name); assert.equal(l.label, `${m} washer`); assert.ok(!l.notes.some((n) => /No room for the word/.test(n)), name);
    const cap = lows[0][3] - lows[0][2]; assert.ok(cap >= 4.99, `${name}: capital of ${cap}`); // never smaller to make it fit
    const lines = ["M2", "M3"].includes(m) ? 1 : 2, second = l.words.slice(-6); near(Math.max(...lows.map((b) => b[3])) - Math.min(...lows.map((b) => b[2])), lines === 1 ? 5.1 : 9.4, lines === 1 ? 0.2 : 0.4);
    if (lines === 2) for (const a of l.words.slice(0, -6)) for (const b of second) assert.ok(gap(a[0], b[0]) >= 0.5, `${name}: lines too close, ${gap(a[0], b[0])}`);
  }
  assert.equal(draw("M4 washer", 9).label, "M4");
});
test("half a unit: the whole text comes before the drawing", () => {
  const small = (t, h = 11) => drawLabel(parseItem(t), h, 15), says = (l) => l.losses.map((x) => x.word);
  for (const t of ["M3x16", "M4x12", "M5x20", "M8x30", "3.5x16 wood", "2.2x25 nail", "M4 nut", "M5 nut", "M8 nut"]) for (const h of HEIGHTS) {
    const l = small(t, h), lows = l.words.map((g) => box(g[0])), name = `${t} ${h}`; assert.ok(!says(l).includes("text cut"), name); assert.equal(l.side.length + l.front.length, 0, name); assert.ok(says(l).some((w) => /no drawing|too big/.test(w)), name);
    assert.ok(lows[0][3] - lows[0][2] >= 4.99, name); for (const [x0, x1, y0, y1] of lows) assert.ok(x0 >= -7.5 + 0.79 && x1 <= 7.5 - 0.79 && y0 >= -h / 2 + 0.5 && y1 <= h / 2 - 0.5, `${name}: on the label`);
    const second = Math.min(...lows.map((b) => b[2])), low = l.words.filter((g) => box(g[0])[2] < second + 0.3), high = l.words.filter((g) => !low.includes(g)); assert.ok(high.length && low.length, name);
    for (const a of high) for (const b of low) assert.ok(gap(a[0], b[0]) >= 0.5 - 1e-6, `${name}: lines too close, ${gap(a[0], b[0])}`);
  }
  assert.deepEqual([small("M3x8").mode, says(small("M3x8"))], ["lines", ["no tool hole"]]); // the lines still have room
  for (const t of ["M3 nut", "M3 washer", "AA"]) assert.deepEqual(says(small(t)), [], t); assert.equal(small("M3 washer").label, "M3");
  for (const [t, w] of [["M4 washer", "M4"], ["M8 washer", "M8"]]) { const l = small(t); assert.equal(l.label, w); assert.ok(says(l).includes("no word")); }
  assert.deepEqual(says(drawLabel({ ...parseItem("M3x16"), side: "shape" }, 11, 15)).includes("text cut"), true); // asked for the drawing: it stays
});

test("a size is written whole or without its end, never as another size", () => {
  const of = (t, w, h = 11) => drawLabel(parseItem(t), h, w).label;
  assert.deepEqual(["M10x16", "M10x100", "M5x120", "M6x100", "M2.5x10"].map((t) => of(t, 15)), ["M10", "M10", "M5", "M6", "M2.5"]);
  const number = /\d+(?:[.,/-]\d+)*/g;
  for (const t of ["M10x16", "M12x1.75x30 long", "3.5x120 wood", "Box 1/4-20 bolts", "Ø 12.5 dowel 40", "LED 100 mA"]) for (const w of [12, 15, 18, 21, 24, 30, 36]) for (const h of [9, 11]) {
    const full = parseItem(t).text, cut = of(t, w, h); for (const n of cut.match(number) ?? []) assert.ok(full.match(number).includes(n), `${t} on ${w}: ${cut}`);
  }
});
