// The list as text: every label is written as a line that is read as the same label.
import test from "node:test"; import assert from "node:assert/strict";
import { check, listSpecs, readJson, same, toLine, writeList } from "../site/spec.js";
import { DRIVES, HEADS, NAILS, SHAPES, THREADS, USES } from "../site/fasteners.js";

test("usual labels are short lines", () => {
  for (const t of ["M3x8", "M3x12 button", "M3x12 pan", "M3x16 countersunk torx", "3x20 wood", "4x40 wood phillips", "3.5x35 drywall", "2.2x25 nail", "2x40 lost head nail", "M3 nut", "M3 washer", "Spare parts", "M2.5x10 hex"]) assert.equal(toLine(listSpecs(t)[0]), t);
  assert.equal(toLine({ type: "screw", thread: "M3", length: 20, head: "button", drive: "hex", side: "lines" }), "M3x20 button [side lines]");
  assert.equal(toLine({ type: "text", text: 'A "b"; c' }), 'text [text "A \\"b\\"; c"]'); assert.equal(toLine({ type: "text", text: "Bolts, nuts and washers" }), "Bolts, nuts and washers");
  assert.equal(toLine({ type: "screw", thread: "M3", length: 20, head: "cap", headWidth: 7 }), "M3x20 [headWidth 7]");
});
test("every kind of label comes back the same", () => {
  const all = [], views = [{}, { side: "none", front: "hole" }, { side: "outline", front: false }, { text: "Hinge, left" }, { text: '12 "x" [a]' }];
  for (const v of views) {
    for (const head of [...Object.keys(SHAPES), "none"]) for (const drive of [undefined, ...Object.keys(DRIVES)]) for (const thread of THREADS) all.push({ type: "screw", thread: `M${thread}`, length: 12, head, ...(drive ? { drive } : {}), ...v });
    for (const use of ["wood", "drywall"]) for (const head of [undefined, ...Object.keys(USES[use].heads)]) for (const drive of [undefined, ...Object.keys(DRIVES)]) for (const d of USES[use].sizes) all.push({ type: "screw", use, diameter: d, length: 40, ...(head ? { head } : {}), ...(drive ? { drive } : {}), ...v });
    for (const head of Object.keys(NAILS)) for (const diameter of [2, 2.5, 3.1]) all.push({ type: "nail", diameter, length: 40, head, ...v });
  }
  for (const v of [{}, { text: "M4 nuts" }, { text: "true" }]) all.push({ type: "nut", thread: "M4", ...v }, { type: "washer", thread: "M4", hole: 4.5, ...v }, { type: "nut", flats: 9, hole: 5, ...v });
  all.push({ type: "screw", length: 16, head: "pan", shank: 3.5, headWidth: 7, headHeight: 2.6, drive: "torx", driveWidth: 3.35, text: "Hinge" });
  for (const text of ["M3 nut", "M3", "M3x8, 10", "a; b", "12", "true", "text", "[A]", "Box [side lines]", 'Box ["a"]', '{"a": 1}', "Box [big]", "3,5x35 wood", "É ü", " x "]) all.push({ type: "text", text });
  const good = all.filter((l) => !check(l).length); assert.ok(good.length > 500, String(good.length));
  for (const l of good) { const r = readJson(writeList([l])); assert.deepEqual(r.errors, [], toLine(l)); assert.equal(r.labels.length, 1, toLine(l)); assert.ok(same(r.labels[0], l), `${JSON.stringify(l)} -> ${toLine(l)}`); }
  const plain = good.filter((l) => !/["{\[]/.test(l.text ?? "")), text = writeList(plain); assert.equal(text.split("\n").length, plain.length); assert.ok(readJson(text).labels.every((l, i) => same(l, plain[i])));
});
test("brackets are for all lengths of the line, and a wrong one is named", () => {
  assert.deepEqual(listSpecs("M3x8, 10 button [side lines]").map((l) => [l.length, l.head, l.side]), [[8, "button", "lines"], [10, "button", "lines"]]);
  assert.match(readJson("M3x8 [side foo]").errors[0], /side must be one of/); assert.equal(listSpecs("Box [big]")[0].text, "Box [big]"); assert.equal(listSpecs("Box [for M3]")[0].text, "Box [for M3]");
});
