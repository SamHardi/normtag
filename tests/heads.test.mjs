// Heads, own sizes and JSON
import test from "node:test"; import assert from "node:assert/strict";
import { drawLabel, HEIGHTS } from "../site/label.js"; import { HEADS } from "../site/fasteners.js";
import { asLines, holeRings, holeWidth, box, near, make, sound } from "./help.mjs";
import { check, full, standard, toItem, fromText, readJson, writeJson, usualSize, agentGuide, KEYS } from "../site/spec.js"; import { DRIVES, THREADS } from "../site/fasteners.js";
const views = {};
const ALL = Object.entries(HEADS).flatMap(([head, { drives }]) => Object.entries(drives).map(([drive, n]) => ({ head, drive, ...n })));
for (const { head, drive, norm, sizes } of ALL) for (const h of [...HEIGHTS, 9, 16]) test(`${norm}, ${head} ${drive}, at real size, label ${h}`, () => {
  for (const thread of THREADS.map((t) => `M${t}`)) {
    if (!sizes[thread.slice(1)]) { assert.match(check({ type: "screw", thread, length: 10, head, drive })[0][1], /has no/); continue; }
    const [width, high, hole] = sizes[thread.slice(1)];
    for (const L of [6, 12, 20, 25, 30, 40]) { if (check({ type: "screw", thread, length: L, head, drive }).length) { assert.ok(head === "countersunk" && L === 6); continue; }
      const l = make({ type: "screw", thread, length: L, head, drive }, h), p = l.side[0]?.[0], b = p && box(p), whole = head === "countersunk" ? L : L + high, says = (r) => l.notes.some((n) => r.test(n)); sound(l, `${norm} ${thread}x${L} ${h}`); if (asLines(l, L, +thread.slice(1), `${norm} ${thread}x${L} ${h}`)) continue;
      if (says(/Too big/)) { assert.equal(l.side.length, 0); continue; }
      if (!says(/Too long/)) near(b[1] - b[0], whole); if (!says(/head is/)) near(b[3] - b[2], width); assert.equal(l.cut, says(/Too long|head is/));
      if (l.alone) { if (drive !== "spanner") assert.equal(l.front.length, 1); if (!["slot", "combo"].includes(drive)) near(holeWidth(drive, holeRings(l)), hole, 0.02); } else if (l.front.length) { const o = box(l.front.flatMap((p) => p[0])); near(o[3] - o[2], width, 0.02); if (hole && !["slot", "combo"].includes(drive)) near(holeWidth(drive, holeRings(l)), hole, 0.02); (views[`${norm} ${h}`] ||= []).push(`${thread}x${L}`); }
    }
  }
});
test("a higher label has room for the whole head of M5 and M6", () => { for (const [head, drive] of [["cap", "hex"], ["pan", "cross"], ["hex", "none"]]) for (const thread of ["M5", "M6"]) for (const [h, seen] of [[11, false], [16, true]]) { const l = make({ type: "screw", thread, length: 12, head, drive }, h); assert.equal(l.front.length > 0 && !l.alone, seen, `${head} ${thread} ${h}`); } });
test("labels of any height", () => { for (const h of [9, 9.5, 10, 13, 20, 30]) for (const t of ["M2x8", "M3x20", "M3x30 pan", "M4x12", "M5x16 button", "M6x20 countersunk torx", "M3 nut", "M6 nut", "M4 washer", "M6 washer", "Spare parts", "Ø É g"]) sound(drawLabel(toItem(fromText(t)), h), `${t} ${h}`); });
test("own sizes: every shape and tool hole, small and large", () => {
  let drawn = 0, n = 0;
  for (const head of Object.keys(HEADS)) for (const drive of Object.keys(DRIVES)) for (const shank of [1, 2.9, 4, 5.5, 8]) for (const wide of [1.4, 2, 2.6]) for (const length of [6, 14, 45]) for (const h of [n % 2 ? 11 : 11.15]) {
    const headWidth = Math.min(18, Math.max(2, +(shank * wide).toFixed(2))), spec = { type: "screw", shank, length, head, headWidth, headHeight: +(shank * 0.6).toFixed(2), drive, text: n % 3 ? "Wood 4x30" : "A name that is much too long" };
    if (drive !== "none") { spec.driveWidth = 12; const m = check(spec).find(([k]) => k === "driveWidth"); if (m && !m[1].includes("at most")) continue; if (m) { const max = +m[1].match(/be ([\d.-]+)/)[1]; if (max < 0.5) continue; spec.driveWidth = max; } }
    n++; const l = make(spec, h); sound(l, JSON.stringify(spec)); if (l.side.length) drawn++; else assert.match(l.notes.join(), /Too big|No room for a drawing beside the whole text/);
  }
  assert.ok(drawn > 800, `${drawn} of ${n}`);
  for (const [f, hole] of [[3, 1.5], [9, 4], [11, 5], [13, 6], [18, 14]]) for (const h of HEIGHTS) { sound(make({ type: "nut", flats: f, hole, text: "Lock nut" }, h), `nut ${f}`); sound(make({ type: "washer", outer: f, hole }, h), `washer ${f}`); }
});
test("a wrong description says what is wrong and where", () => {
  for (const [json, says] of [['[{"type":"screw","thread":"M3","length":20,"head":"buton"}]', /labels\[0\]\.head: must be one of cap, button/], ['["M3x20",{"type":"bolt"}]', /labels\[1\]\.type/], ['[{"type":"screw","thread":"M3"}]', /length: is missing/], ['[{"type":"screw","thread":"M3","length":"20"}]', /length: must be a number/],
    ['[{"type":"screw","length":20}]', /shank, headWidth, headHeight/], ['[{"type":"screw","thread":"M2","length":8,"head":"button"}]', /ISO 7380-1 has no M2/], ['[{"type":"nut","thread":"M3","size":4}]', /size: is not known/], ['{"labelHeight":7,"labels":[]}', /labelHeight: must be a number from 9 to 100/], ["[3, null]", /must be an object/], ["{]", /Not valid JSON/], ['{"x":1}', /labels: must be a list/],
    ['[{"type":"screw","thread":"M3","length":20,"driveWidth":5}]', /driveWidth: must be .* at most/], ['[{"type":"screw","thread":"M6","length":4,"head":"countersunk"}]', /longer than the head/], ['[{"type":"screw","thread":"M3","length":1e999}]', /length/]]) assert.match(readJson(json).errors.join("\n"), says, json);
});
test("JSON comes back as it went out, short texts work, the guide for agents is right", () => {
  const list = [{ type: "screw", thread: "M3", length: 20, head: "button" }, { type: "text", text: 'Bits, "small": {a}' }], back = readJson(writeJson(list, { ...usualSize(), height: 11.15 })); assert.deepEqual(back, { labels: list, size: { ...usualSize(), height: 11.15 }, errors: [] });
  assert.deepEqual(readJson("M3x8, M3x20 hex head\nM4 nut").labels, [{ type: "screw", thread: "M3", length: 8, head: "cap" }, { type: "screw", thread: "M3", length: 20, head: "hex" }, { type: "nut", thread: "M4" }]);
  const guide = agentGuide(), json = guide.slice(guide.indexOf("{"), guide.indexOf("\n\n")); assert.deepEqual(readJson(json).errors, []); assert.equal(readJson(json).labels.length, 6);
  for (const k of Object.values(KEYS).flatMap(Object.keys)) assert.ok(guide.includes(`  ${k}: `), k);
  assert.deepEqual(readJson("M3x20 pan torx, M3x20 countersunk phillips").labels.map((l) => [l.head, l.drive]), [["pan", "torx"], ["countersunk", "cross"]]);
  assert.equal(full({ type: "screw", thread: "M3", length: 20, head: "pan" }).drive, "cross"); assert.match(check({ type: "screw", thread: "M3", length: 20, head: "button", drive: "slot" })[0][1], /no standard/); assert.deepEqual(check({ type: "screw", thread: "M3", length: 20, head: "button", drive: "torx", driveWidth: 2.8 }), []);
  assert.equal(toItem({ type: "screw", thread: "M3", length: 20, shank: 3.5 }).text, "3.5x20"); assert.equal(toItem(fromText("M3x20")).text, "M3x20");
});
