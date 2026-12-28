// One part in several lengths at once
import test from "node:test"; import assert from "node:assert/strict";
import { check, describe, inLengths, listSpecs, same } from "../site/spec.js"; import { HEADS, NAILS, USES } from "../site/fasteners.js";
const m3 = { type: "screw", thread: "M3", head: "cap", drive: "hex" };
test("one label for each length, short ones first, none twice", () => {
  const r = inLengths(m3, [10, 6, 8, 6], []); assert.deepEqual(r.fit, [6, 8, 10]); assert.deepEqual(r.known, []); assert.deepEqual(r.add, [6, 8, 10].map((length) => ({ ...m3, length })));
  assert.deepEqual(inLengths(m3, [], []), { fit: [], known: [], add: [] });
});
test("what is in the list already is not added again", () => {
  const r = inLengths(m3, [6, 8, 10], listSpecs("M3x8, M3x10 button, M4x6")); assert.deepEqual(r.known, [8]); assert.deepEqual(r.add.map((s) => s.length), [6, 10]); // another head or thread is another label
  assert.deepEqual(inLengths({ ...m3, side: "lines" }, [8], listSpecs("M3x8")).known, []); assert.ok(same({ ...m3, length: 8 }, listSpecs("M3x8")[0]));
});
test("lengths shorter than the head are left out", () => {
  const nail = { type: "nail", diameter: 5, head: "lost" }; assert.deepEqual(inLengths(nail, [2, 100], []).fit, [100]);
});
test("every kind of part gives labels without a mistake", () => {
  const metal = Object.entries(HEADS).flatMap(([head, h]) => Object.keys(h.drives).filter((drive) => h.drives[drive].sizes[4]).map((drive) => ({ type: "screw", thread: "M4", head, drive }))), wood = Object.keys(USES.wood.heads.countersunk.drives).map((drive) => ({ type: "screw", use: "wood", diameter: 4, head: "countersunk", drive })), nails = Object.entries(NAILS).map(([head, n]) => ({ type: "nail", diameter: n.common[0], head }));
  for (const part of [...metal, ...wood, ...nails]) { const { add } = inLengths(part, [20, 30, 40], []); assert.equal(add.length, 3); for (const s of add) assert.deepEqual(check(s), [], describe(s)); }
});
