// What people and AI agents paste into the list
import test from "node:test"; import assert from "node:assert/strict";
import { check, describe, fromText, listSpecs, readJson, toItem, writeJson } from "../site/spec.js"; import { drawLabel } from "../site/label.js";
const texts = (s) => listSpecs(s).map((l) => toItem(l).text);
test("a number alone is another length of the part before it", () => {
  assert.deepEqual(texts("M3x6, 8, 10 mm, M4 nut, 12"), ["M3x6", "M3x8", "M3x10", "M4 nut", "12"]); assert.deepEqual(texts("4x30 wood, 50\n8"), ["4x30", "4x50", "8"]); assert.equal(listSpecs("M3x8 pan torx, 12")[1].drive, "torx");
  assert.deepEqual(texts("3,5x35 drywall, M3x20"), ["3.5x35", "M3x20"]); assert.deepEqual(texts("M3x8, 4x40 wood"), ["M3x8", "4x40"]);
});
test("JSON with marks or words around it", () => {
  const json = writeJson(listSpecs("M3x8, M4 nut")), same = JSON.stringify(listSpecs("M3x8, M4 nut"));
  for (const t of [json, "```json\n" + json + "\n```", "Here is the JSON:\n" + json + "\nDone!", "Sure!\n```\n" + json + "\n```\nAsk me [anything]."]) { const r = readJson(t); assert.deepEqual(r.errors, []); assert.equal(JSON.stringify(r.labels), same); assert.equal(r.size.height, 11); }
  assert.ok(readJson("Here: { \"labels\": [ }").errors.length); assert.equal(readJson("M3x8, Box (big)").labels.length, 2);
});
test("wrong entries are named, not drawn", () => {
  assert.equal(check({ type: "constructor" })[0][0], "type"); assert.equal(check({ type: "screw", length: 20, head: "button", shank: 4, headWidth: 8.4, headHeight: 11.9, drive: "none" })[0][0], "headHeight");
  assert.match(readJson("x".repeat(70)).errors[0], /1 to 60/); assert.equal(fromText("E\u0301crou").text, "\u00c9crou");
  for (const t of ["M2x8 button", "M3x300", "M12x20", "M7 nut"]) assert.equal(toItem(fromText(t)).notes.length, 1, t); assert.deepEqual(toItem(fromText("Spare parts")).notes, []);
});
test("the usual examples are drawn whole", () => { for (const s of listSpecs("M3x8, M3x20, M3x12 button, M3x12 pan phillips, M3x16 countersunk torx, 3x20 wood, 2.2x25 nail, M3 nut, M3 washer, Spare parts")) { const l = drawLabel(toItem(s), 11); assert.deepEqual([l.losses, l.notes], [[], []], describe(s)); } });
