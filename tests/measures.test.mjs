// The measuring lines round the big label: as long as the size they stand for, and where that size is drawn
import test from "node:test"; import assert from "node:assert/strict";
import { drawLabel } from "../site/label.js"; import { toItem, full, check, threadsOf, SIDES } from "../site/spec.js"; import { measures } from "../site/draw.js";
const near = (a, b, t) => assert.ok(Math.abs(a - b) < 0.011, `${t}: ${a} is not ${b}`);
const LIST = [...["M2", "M3", "M4", "M6"].flatMap((thread) => ["cap", "button", "pan", "countersunk", "cheese", "hex", "none"].flatMap((head) => (head === "none" ? [undefined] : ["hex", "torx", "cross", "slot"]).map((drive) => ({ type: "screw", thread, head, ...(drive ? { drive } : {}) })))),
  { type: "screw", use: "wood", diameter: 4 }, { type: "screw", use: "drywall", diameter: 3.5 }, { type: "nail", diameter: 2.5 }, { type: "nail", diameter: 1.4 }];
test("lines for screws and nails", () => {
  let n = 0, heads = 0;
  for (const s of LIST) for (const length of [8, 16, 25, 60]) for (const side of Object.keys(SIDES)) for (const front of [undefined, "hole", false]) for (const [h, w] of [[11, 36], [9, 36], [16, 78]]) {
    const spec = { ...s, length, side, ...(front === undefined ? {} : { front }) }; if (check(spec).length) continue; const l = drawLabel(toItem(spec), h, w), f = full(spec), name = JSON.stringify(spec), list = measures(l), want = { head: f.headWidth, shank: f.shank, length: f.length, tool: f.driveWidth }; n++;
    assert.equal(new Set(list.map((m) => m.size)).size, list.length, name); const ink = [...l.side, ...l.front].flat(2);
    for (const m of list) {
      near(m.to - m.from, want[m.size], `${name} ${m.size}`); const up = m.edge === "left" || m.edge === "right", half = (up ? h : w) / 2; assert.ok(m.from >= -half - 1e-6 && m.to <= half + 1e-6, `${name} ${m.size} leaves the label`);
      const at = ink.map((p) => p[up ? 1 : 0]); if (m.size !== "tool" || f.drive !== "torx") for (const end of [m.from, m.to]) assert.ok(at.some((v) => Math.abs(v - end) < 0.02), `${name} ${m.size}: nothing is drawn at ${end}`); if (m.size === "head") heads++;
    }
    if (l.losses.some((x) => x.word === "shortened")) assert.ok(!list.some((m) => m.size === "length"), name);
  }
  assert.ok(n > 2000 && heads > 1000, `${n} ${heads}`);
});
test("lines for nuts and washers, none for a text", () => {
  for (const type of ["nut", "washer"]) for (const thread of ["M2", "M3", "M5", "M6"]) for (const h of [9, 11, 16]) { const spec = { type, thread }, l = drawLabel(toItem(spec), h), f = full(spec), list = measures(l), of = (k) => list.find((m) => m.size === k); if (l.kind === "text") { assert.equal(list.length, 0); continue; } /* too big: words only */ near(of("shank").to - of("shank").from, f.hole, thread); assert.equal(of("shank").edge, "bottom"); if (type === "washer" || (h === 11 && thread !== "M6")) assert.equal(of("head").edge, "bottom", `${type} ${thread} ${h}`); if (l.cut && type === "nut") assert.equal(of("head"), undefined); else near(of("head").to - of("head").from, f.flats ?? f.outer, thread); }
  assert.deepEqual(measures(drawLabel(toItem({ type: "text", text: "Hinges" }), 11)), []);
});
test("lines for lock and square nuts, spring washers, inserts and set screws", () => {
  const parts = [["nut", "lock"], ["nut", "square"], ["washer", "spring"], ["insert"]].flatMap(([type, kind]) => threadsOf(type, kind).map((t) => ({ type, ...(kind ? { kind } : {}), thread: `M${t}` }))); let n = 0;
  for (const spec of [...parts, ...["hex", "slot"].flatMap((drive) => ["M2", "M3", "M6", "M10"].map((thread) => ({ type: "screw", thread, length: 10, head: "none", drive })))]) for (const [h, w] of [[9, 36], [11, 36], [11, 78], [24, 78]]) {
    const l = drawLabel(toItem(spec), h, w), f = full(spec), name = `${JSON.stringify(spec)} ${h}x${w}`, list = measures(l), screw = spec.type === "screw", want = { head: f.flats ?? f.outer, shank: f.hole ?? f.shank, length: f.nutHeight ?? f.length, tool: f.driveWidth }; assert.equal(new Set(list.map((m) => m.size)).size, list.length, name);
    if (l.kind === "text") { assert.equal(list.length, 0, name); continue; } const ink = [...l.side, ...l.front].flat(2); n++;
    for (const m of list) { near(m.to - m.from, want[m.size], `${name} ${m.size}`); const up = m.edge === "left" || m.edge === "right", at = ink.map((p) => p[up ? 1 : 0]); for (const end of [m.from, m.to]) assert.ok(at.some((v) => Math.abs(v - end) < (screw ? 0.02 : 0.05)), `${name} ${m.size}: nothing is drawn at ${end}`); }
    if (h === 24) assert.deepEqual(list.map((m) => m.size).sort(), { nut: spec.kind === "lock" ? ["head", "length", "shank"] : ["head", "shank"], washer: ["head", "shank"], insert: ["head", "length", "shank"], screw: ["length", "shank", "tool"] }[spec.type], name);
  }
  assert.ok(n > 80, `${n}`);
});
