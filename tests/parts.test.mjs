// Set screws, lock and square nuts, spring washers, heat-set inserts
import test from "node:test"; import assert from "node:assert/strict";
import { INSERTS, NUTS, SET, WASHERS } from "../site/fasteners.js"; import { agentPage, autoText, check, describe, fromText, largestEnd, listSpecs, lookalikes, readJson, readLink, same, sorted, threadsOf, toItem, toLine, usualSize, writeJson, writeLink } from "../site/spec.js";
import { drawLabel } from "../site/label.js"; import { box, gap, make, near, sound } from "./help.mjs";
const RINGED = [["nut", "lock"], ["nut", "square"], ["washer", "spring"]].flatMap(([type, kind]) => threadsOf(type, kind).map((t) => ({ type, kind, thread: `M${t}` })));
const INS = Object.entries(INSERTS.sizes).flatMap(([t, n]) => n[2].map((length) => ({ type: "insert", thread: `M${t}`, length })));
const SCREWS = Object.entries(SET).flatMap(([drive, n]) => Object.keys(n.sizes).flatMap((t) => [4, 8, 16, 40].map((length) => ({ type: "screw", thread: `M${t}`, length, head: "none", drive }))));
const wide = (rings) => { const b = box(rings.flat()); return [b[1] - b[0], b[3] - b[2]]; }, says = (l, r) => l.notes.some((n) => r.test(n));

for (const [h, w] of [[9, 36], [11, 36], [11, 57], [11, 78], [24, 60]]) test(`every new part on ${w} x ${h}: whole meshes, nothing touches`, () => {
  for (const spec of [...RINGED, ...INS, ...SCREWS]) {
    const l = make(spec, h, w), name = `${JSON.stringify(spec)} ${h}x${w}`; sound(l, name); assert.ok(l.side.length || l.front.length || says(l, /Text only|too|no room/i), name);
    if (l.kind !== "text" && l.front.length && l.side.length) assert.ok(gap(l.side[0][0], l.front[0][0]) >= 0.45, name);
  }
});
test("real size where there is room", () => {
  for (const spec of RINGED) {
    const l = make(spec, 24, 78), t = spec.thread.slice(1), n = (spec.type === "nut" ? NUTS : WASHERS)[spec.kind].sizes[t]; assert.deepEqual(l.losses ?? [], []);
    if (spec.kind === "lock") { const [high] = wide(l.side[0].slice(0, 1)); near(high, n[1]); const end = wide(l.front[0].slice(0, 1)); near(Math.min(...end), n[0]); } else { const [x, y] = wide([[...l.side, ...l.front][0][0]]); near(x, n[0] ?? n, 0.03); near(y, n[0] ?? n, 0.03); }
  }
  for (const spec of INS) { const l = make(spec, 24, 78), n = INSERTS.sizes[spec.thread.slice(1)], [x, y] = wide([l.side[0][0]]); near(x, spec.length); near(y, n[0]); near(wide([l.front[0][0]])[1], n[0], 0.06); }
  for (const spec of SCREWS) { const l = make({ ...spec, side: "shape" }, 24, 120), [x, y] = wide([l.side[0][0]]); near(x, spec.length); near(y, +spec.thread.slice(1)); if (l.front[0]) near(wide(l.front.map((p) => p[0]))[1], +spec.thread.slice(1), 0.02); }
});
test("a part is told from its ordinary sister", () => {
  for (const [w, h] of [[36, 11], [57, 11], [60, 24]]) for (const spec of RINGED) { const { kind, ...plain } = spec; if (!threadsOf(spec.type, undefined).includes(spec.thread.slice(1))) continue; const both = [spec, plain], labels = both.map((s) => make(s, h, w)); assert.equal([...lookalikes(both, labels)].length, 0, JSON.stringify(spec)); if (labels.every((l) => l.kind !== "text")) assert.notDeepEqual([labels[0].side, labels[0].front], [labels[1].side, labels[1].front]); }
  const cut = make({ type: "washer", kind: "spring", thread: "M4" }); assert.equal([...cut.side, ...cut.front][0].length, 1); // the gap opens the ring: one outline, no hole in it
});
test("a word that has no room is named", () => {
  assert.match(make({ type: "nut", kind: "square", thread: "M4" }).notes[0], /No room for the word "nut" .* says M4 square\./); assert.match(make({ type: "washer", kind: "spring", thread: "M4" }).notes[0], /No room for the word "spring" .* says M4 washer\./); /* M4 spring would be a spring: the drawing shows the gap */ assert.match(make({ type: "washer", kind: "spring", thread: "M8" }).notes[1], /says M8 spring\./); assert.match(make({ type: "insert", thread: "M3" }).notes[0], /says M3x5\.7\./);
  assert.match(make({ type: "nut", kind: "square", thread: "M6" }).notes[0], /words "square nut" .* says M6\./);
});
test("names from shops and numbers of norms", () => {
  const named = { "M4 lock nut": ["nyloc nut", "nylock", "locknut", "nylon insert lock nut", "self-locking nut", "nut, nyloc"], "M4 square nut": ["thin square nut", "nut square"], "M4 spring washer": ["split lock washer", "lock washer", "split washer"], "M4 insert": ["heat set insert", "heat-set insert", "threaded insert", "brass insert"] };
  for (const [want, all] of Object.entries(named)) for (const t of all) assert.ok(same(fromText(want), fromText(`M4 ${t}`)), t);
  for (const [t, want] of Object.entries({ "DIN 985 M4": "M4 lock nut", "M4 DIN 562": "M4 square nut", "DIN 127 M4": "M4 spring washer", "DIN 913 M4x10": "M4x10 set screw", "M4x10 ISO 4026": "M4x10 set screw", "M4x10 grub screw": "M4x10 set screw", "set screw M4x10": "M4x10 set screw" })) assert.ok(same(fromText(t), fromText(want)), t);
  assert.equal(describe(fromText("M4x10 set screw slot")), "Set screw, slot"); assert.deepEqual(listSpecs("M3, M4, M5 lock nut").map((s) => s.kind), ["lock", "lock", "lock"]); assert.equal(listSpecs("M3x4, 5.7 insert").length, 2);
  for (const t of ["M3x5x4 insert", "M12 lock nut", "M3x9 insert mould", "M4x10 torx set screw", "M4 toothed washer"]) assert.equal(fromText(t).type, "text", t);
});
test("a decimal comma, many of them, letters of a norm", () => {
  const is = (t, want) => assert.deepEqual(listSpecs(t).map((s) => describe(s) + " " + autoText(s)), listSpecs(want).map((s) => describe(s) + " " + autoText(s)), t);
  for (const t of ["heat-set insert M3x5,7", "M3\t5,7\tinsert\t100", "M3x5,7 insert", "M3 inserts", "M3 threaded brass insert"]) is(t, "M3x5.7 insert");
  for (const [t, want] of Object.entries({ "M2,5 lock nut": "M2.5 lock nut", "M2,5 square nut": "M2.5 square nut", "M2,5 spring washer": "M2.5 spring washer", "M2,5 insert": "M2.5 insert", "M4 lock nuts": "M4 lock nut", "DIN 127 B M4": "M4 spring washer", "DIN 125 A M4": "M4 washer", "ISO 4766 M3x6": "M3x6 set screw slot", "Hexagon lock nut DIN 985 M4": "M4 lock nut", "M3x4 insert, 20": "M3x4 insert", "M3x4,5.7 insert": "M3x4 insert, 5.7" })) is(t, want);
  assert.equal(listSpecs("M3 inserts")[0].text, undefined); // the text follows when the length is changed
  for (const t of ["DIN 982 M6", "ISO 7040 M10", "M3 nylon nut"]) assert.equal(fromText(t).type, "text", t); // other sizes, or a nut of plastic
});
test("own sizes of every shape give closed drawings", () => {
  for (const hole of [1, 2, 3, 4, 6, 8]) for (const more of [1, 2, 3, 5, 8, 12]) { const s = { type: "washer", kind: "spring", outer: hole + more, hole, text: "A" }; if (!check(s).length) sound(make(s, 24, 78), JSON.stringify(s)); }
  for (const shank of [2, 3, 4, 5.7, 8, 12]) for (const drive of ["hex", "slot"]) for (const length of [5, 19.5]) { const s = { type: "screw", head: "none", shank, length, drive, driveWidth: largestEnd(drive, shank), text: "A" }; assert.deepEqual(check(s), []); for (const [h, w] of [[11, 36], [24, 78]]) sound(make(s, h, w), JSON.stringify(s)); }
});
test("text, JSON and link keep every new part", () => {
  const own = [{ type: "nut", kind: "lock", flats: 9, hole: 5, nutHeight: 7, text: "Mine" }, { type: "insert", outer: 5, hole: 3, length: 4, text: "Voron" }, { type: "insert", thread: "M3", outer: 5, length: 4 }, { type: "screw", head: "none", shank: 4, length: 9, drive: "slot", driveWidth: 0.8, text: "Knob" }], all = [...RINGED, ...INS, ...SCREWS, ...own];
  for (const s of all) { const back = listSpecs(toLine(s)); assert.equal(back.length, 1, toLine(s)); assert.ok(same(back[0], s), toLine(s)); sound(make(s, 24, 78), toLine(s)); }
  const r = readJson(writeJson(all)); assert.deepEqual(r.errors, []); assert.equal(r.labels.length, all.length); assert.ok(r.labels.every((s, i) => same(s, all[i])));
  const some = [...RINGED.slice(0, 5), ...own], got = readJson(readLink(writeLink(some, usualSize())).text).labels; assert.ok(some.every((s, i) => same(s, got[i])));
  for (const by of ["type", "diameter", "length", "label"]) assert.equal(sorted(all, by).length, all.length);
});
test("wrong entries are named", () => {
  for (const [json, wrong] of [['[{"type":"nut","kind":"wing","thread":"M4"}]', /kind: must be one of hex, lock, square/], ['[{"type":"nut","thread":"M4","nutHeight":5}]', /nutHeight/], ['[{"type":"nut","kind":"lock","thread":"M1.6"}]', /no size here for a lock nut/], ['[{"type":"insert","thread":"M12"}]', /thread/], ['[{"type":"insert","outer":5}]', /missing/], ['[{"type":"nut","kind":"lock","flats":8,"hole":5}]', /nutHeight/], ['[{"type":"screw","thread":"M4","length":8,"head":"none","drive":"torx"}]', /drive/], ['[{"type":"screw","shank":4,"length":8,"head":"none","drive":"hex","driveWidth":3.6}]', /driveWidth/]]) assert.match(readJson(json).errors.join("\n"), wrong, json);
});
test("the guide has the sizes, and says that inserts have no standard", () => {
  const g = agentPage(); assert.match(g, /There is no standard for heat-set inserts/); assert.match(g, /nut lock: M2 M2\.5 M3 M4 M5 M6 M8 M10/); assert.match(g, /screw none: hex \(M2 /); assert.doesNotMatch(g, /a threaded insert or a lock nut/);
});
