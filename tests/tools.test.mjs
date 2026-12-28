// Tool holes and wood screw heads beyond the first standard ones, and the words people use for them
import { readFileSync } from "node:fs"; import test from "node:test"; import assert from "node:assert/strict";
import { USES, DRIVES, ALSO, ALSO_HEAD, SHAPES, SOURCES, USUAL, EYE, BITS, from, largestHole, smallestHole } from "../site/fasteners.js";
import { agentPage, check, full, isCustom, fromText, listSpecs, readJson, standard, toLine, writeList } from "../site/spec.js"; import { box, make, near, sound } from "./help.mjs";
const ALL = Object.entries(USES).flatMap(([use, u]) => Object.entries(u.heads).flatMap(([head, h]) => Object.entries(h.drives).flatMap(([drive, n]) => Object.entries(n.sizes).map(([t, z]) => ({ z, norm: from(n, t), spec: { type: "screw", ...(use === "metal" ? { thread: `M${t}` } : { use, diameter: +t }), length: 20, head, drive } })))));
test("every size has a source or is called usual, and fits its head", () => {
  assert.ok(ALL.length > 250, String(ALL.length));
  for (const { z: [head, , hole], norm, spec } of ALL) { assert.ok([USUAL, EYE].includes(norm) || SOURCES[norm] || Object.keys(SOURCES).some((k) => k.includes("small threads") && k.includes(norm)), norm); assert.deepEqual(check(spec), [], JSON.stringify(spec)); if (spec.drive !== "none") assert.ok(hole <= largestHole(spec.drive, head) && hole >= smallestHole(spec.drive), JSON.stringify(spec)); }
  for (const u of Object.values(USES)) for (const h of Object.values(u.heads)) for (const n of Object.values(h.drives)) assert.ok(Object.keys(n.sizes).length > 1, `${h.name} ${n.norm}`);
  for (const d of Object.keys(DRIVES)) assert.equal(typeof ALSO[d], "string", d); for (const h of Object.keys(SHAPES)) assert.equal(typeof ALSO_HEAD[h], "string", h);
});
test("every one of them comes back from the text list", () => {
  for (const { spec } of ALL) { const line = toLine(spec); assert.doesNotMatch(line, /\[/, line); assert.deepEqual(toLine(listSpecs(line)[0]), line); assert.equal(listSpecs(line)[0].drive ?? spec.drive, spec.drive, line); }
  const labels = ALL.map((x) => x.spec), back = readJson(writeList(labels)); assert.deepEqual([back.errors, back.labels.length], [[], labels.length]);
});
test("words people use", () => {
  for (const [text, head, drive] of [["M3x10 security torx", "cap", "torxpin"], ["M4x12 button tamper resistant torx", "button", "torxpin"], ["M4x12 pin-in hex button", "button", "hexpin"], ["M4x12 T20 button", "button", "torx"], ["M3x10 pan pz2", "pan", "pozi"], ["M4x10 pan phillips/slot", "pan", "combo"], ["M4x10 pan combo", "pan", "combo"], ["M4x20 countersunk robertson", "countersunk", "square"], ["4x40 wood pozidriv", undefined, "pozi"], ["4x40 slotted round head wood screw", "round", "slot"], ["DIN 96 4x40", "round", "slot"], ["DIN 571 6x50", "hex", undefined], ["6x50 coach screw", "hex", undefined], ["3.5x35 drywall square", undefined, "square"], ["M3x12 ISO 14580", "cheese", "torx"], ["M3x10 button torxpin", "button", "torxpin"], ["M4x10 button hexpin", "button", "hexpin"], ["M3x8 torx T10 security button", "button", "torxpin"], ["M3x10 pan PZ 2", "pan", "pozi"], ["M3x10 pan ph0", "pan", "cross"], ["DIN 7996 4x40 PZ2", "round", "pozi"], ["6x60 lag bolt", "hex", undefined]]) {
    const s = fromText(text); assert.deepEqual([s.type, s.head, s.drive], ["screw", head, drive], text);
  }
  assert.equal(fromText("2.5x35 drywall nail").type, "nail"); assert.equal(fromText("4x40 wood glue").type, "text"); assert.equal(fromText("6x60 coach bolt").type, "text");
});
test("a tool hole of one's own keeps the head of the standard, also where the hole has no size for this thread", () => {
  for (const [spec, head] of [[{ thread: "M3", head: "hex", drive: "slot", driveWidth: 1 }, 5.5], [{ thread: "M2", head: "pan", drive: "hex", driveWidth: 1.5 }, 4]]) { const s = { type: "screw", length: 10, ...spec }; assert.deepEqual(check(s), []); assert.equal(standard(s).headWidth, head); assert.equal(standard(s).driveWidth, undefined); }
});
test("a pin leaves a ring that prints, a cross with a slot is wider than its slot", () => {
  for (const { spec, z: [, , hole] } of ALL.filter((x) => /pin$|combo/.test(x.spec.drive))) {
    const l = make({ ...spec, length: 8, side: "length" }, 16); if (!l.front.length) continue;
    if (spec.drive === "combo") { assert.equal(l.front[0].length, 3); continue; }
    const [key, pin] = l.front.at(-1), p = box(pin), inner = Math.min(...key.map(([x, y]) => Math.hypot(x - (p[0] + p[1]) / 2, y - (p[2] + p[3]) / 2))); assert.ok(inner - (p[1] - p[0]) / 2 >= 0.45 && p[1] - p[0] >= 0.7, `${JSON.stringify(spec)} ${inner} ${p[1] - p[0]}`); if (spec.drive === "torxpin") near(box(key)[1] - box(key)[0], hole, 0.01);
  }
});
test("the guide for agents is up to date, and its examples are read", () => {
  const page = readFileSync(new URL("../site/llms.txt", import.meta.url), "utf8"); assert.equal(page, agentPage(), "run node tools/build_guide.mjs");
  const link = page.match(/#list=(\S+)/)[1], r = readJson(decodeURIComponent(link)); assert.deepEqual([r.errors, r.labels.filter((l) => l.type !== "text").length], [[], 5]);
  const json = page.slice(page.indexOf("\n{\n") + 1, page.indexOf("\n}\n") + 2); assert.deepEqual(readJson(json).errors, []);
});
test("another tool than the usual one", () => {
  for (const [text, width] of [["M3x8 pan torx T8", 2.4], ["M4x10 pan square #1", 2.3], ["M2x4 pan pentalobe P2", 0.8], ["M3x8 pan triangle TA20", 2], ["M3x8 button security torx T9", 2.6], ["4x40 wood torx T25", 4.5]]) { const s = fromText(text); assert.equal(s.driveWidth, width, text); assert.equal(toLine(s), text); assert.equal(isCustom(s), false, text); sound(make(s), text); }
  for (const text of ["M3x8 pan torx T10", "M3x8 cap torx T30", "M4x10 pan square #2"]) assert.equal(fromText(text).driveWidth, undefined, text); // the usual one, and one that has no room
  assert.ok(isCustom({ type: "screw", thread: "M3", length: 8, head: "pan", drive: "torx", driveWidth: 2.45 }));
});
test("tiny screws: the head is full and the hole is open", () => {
  for (const text of ["M1x4 cheese", "M1.2x4 countersunk", "M1.4x5", "M1.6x6 pan", "M1.6x6 countersunk pentalobe", "M1.6x6 pan tri-wing"]) { const s = fromText(text); assert.equal(s.type, "screw", text); const l = make(s); sound(l, text); assert.ok(l.front[0].length > 1 || full(s).drive === "slot", text); }
  assert.equal(fromText("M1.2x4").type, "text"); assert.match(make(fromText("M1.2x4")).notes.join(), /start at M1\.4/); assert.equal(fromText("M1 washer").type, "text"); assert.equal(fromText("M1 nut").type, "nut");
});
