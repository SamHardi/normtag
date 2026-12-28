// Labels without the side view, without the head from the front, and screws without a head
import test from "node:test"; import assert from "node:assert/strict";
import { HEADS, THREADS } from "../site/fasteners.js"; import { check, readJson } from "../site/spec.js"; import { box, near, make, sound } from "./help.mjs";
const ALL = Object.entries(HEADS).flatMap(([head, { drives }]) => Object.entries(drives).map(([drive, n]) => ({ head, drive, ...n })));
for (const h of [9, 11, 11.15, 16, 30]) test(`pictures left out and no head, label ${h}`, () => {
  for (const thread of THREADS.map((t) => `M${t}`)) for (const length of [6, 16, 30, 50]) {
    const rod = make({ type: "screw", thread, length, head: "none" }, h), d = +thread.slice(1); sound(rod, `rod ${thread}x${length} ${h}`); if (rod.side.length) { const b = box(rod.side[0][0]); near(b[3] - b[2], d); if (!rod.cut) near(b[1] - b[0], length); } else assert.ok(d === 10 && h === 9, `${thread} ${h}`); assert.equal(rod.front.length, 0); assert.ok(!rod.notes.some((n) => /No room for the (whole|head|tool)/.test(n)));
    for (const { head, drive, sizes } of ALL) { if (!sizes[d]) continue; const spec = { type: "screw", thread, length, head, drive }, name = `${JSON.stringify(spec)} ${h}`; if (check(spec).length) { assert.ok(head === "countersunk" && length === 6, name); continue; }
      const bar = make({ ...spec, front: false }, h); sound(bar, name); assert.equal(bar.front.length, 0); assert.ok(!bar.notes.some((n) => /No room for the (whole|head|tool)/.test(n)), name);
      const face = make({ ...spec, side: false }, h); sound(face, name); assert.equal(face.side.length, 0); if (face.front.length && !face.alone) { const o = box(face.front.flatMap((p) => p[0])); near(o[3] - o[2], sizes[d][0], 0.02); } else assert.match(face.notes.join(), /No room for the (whole head|head|tool)/);
      const text = make({ ...spec, side: false, front: false }, h); assert.deepEqual([text.side.length, text.front.length, text.notes.length], [0, 0, 0]); }
  }
});
test("M5 and M6 from the front without the side view, own rod, wrong entries", () => {
  for (const t of ["M5", "M6"]) assert.ok(make({ type: "screw", thread: t, length: 16, side: false }).front.length, t);
  sound(make({ type: "screw", shank: 2.2, length: 14, head: "none", text: "Rod" }), "own rod");
  for (const text of ["My screw", "Big (jig), Q", "Écrou, Ç"]) for (const h of [9, 11, 11.15, 16]) for (const d of [1.6, 2, 3, 4, 6]) for (const length of [8, 25]) for (const head of ["none", "cap"]) for (const front of [true, false])
    sound(make({ type: "screw", shank: d, length, head, front, text, ...(head === "none" ? {} : { headWidth: +(d * 1.8).toFixed(1) < 2 ? 2 : +(d * 1.8).toFixed(1), headHeight: d }) }, h), `${text} ${d}x${length} ${head} ${front} ${h}`);
  for (const [json, says] of [['[{"type":"screw","thread":"M3","length":20,"side":"no"}]', /side: must be one of auto, shape/], ['[{"type":"screw","thread":"M3","length":20,"head":"none","headWidth":4}]', /headWidth: is not used without a head/], ['[{"type":"screw","length":20,"head":"none"}]', /thread: is missing. Give a thread, or shank$/]]) assert.match(readJson(json).errors.join("\n"), says);
});
