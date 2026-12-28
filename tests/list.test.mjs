// What people paste: lists with words at the end, commas in numbers, other names. And parts that stand whole beside the text.
import test from "node:test"; import assert from "node:assert/strict";
import { check, describe, fromText, listSpecs, hasPieces, lookalikes, looksCounted, readJson, sorted, standard, toItem, toLine, writeJson, ORDERS } from "../site/spec.js"; import { drawLabel, plateMax, ways } from "../site/label.js"; import { byPlate, make3mf, makeStl } from "../site/files.js";
import { USES } from "../site/fasteners.js"; import { box, near } from "./help.mjs";
const says = (text) => listSpecs(text).map((s) => (s.type === "text" ? `"${s.text}"` : [toItem(s).text, ...(s.type === "screw" || s.type === "nail" ? [s.use ?? s.head] : []), ...(s.drive ? [s.drive] : [])].join(" "))).join(", ");
const loose = (text) => toItem(fromText(text)).notes.length > 0;

test("a word after the last length is for all lengths before it", () => {
  assert.equal(says("M4x8, 10, 12, 16, 20 countersunk"), "M4x8 countersunk, M4x10 countersunk, M4x12 countersunk, M4x16 countersunk, M4x20 countersunk");
  assert.equal(says("M3x6, M4x8, 10 pan torx"), "M3x6 cap, M4x8 pan torx, M4x10 pan torx"); // another thread is another part
  assert.equal(says("M4x8 button, 10, 12 countersunk"), "M4x8 button, M4x10 button, M4x12 countersunk"); // what was said stays
  assert.equal(says("M4x8, 10 countersunk, 12"), "M4x8 countersunk, M4x10 countersunk, M4x12 countersunk");
  assert.equal(says("4x30, 40, 50 wood"), "4x30 wood, 4x40 wood, 4x50 wood"); assert.equal(says("2.5x50, 60 lost head nail"), "2.5x50 lost, 2.5x60 lost");
  assert.equal(says("M3x8, M3x20, M3x12 button"), "M3x8 cap, M3x20 cap, M3x12 button");
});
test("what says nothing alone waits for the word", () => {
  assert.equal(says("M2, M2.5, M3 nut"), "M2 nut, M2.5 nut, M3 nut"); assert.equal(says("3x20, 4x40 wood"), "3x20 wood, 4x40 wood"); assert.equal(says("M3, M4\nM5 washer"), '"M3", "M4", M5 washer');
});
test("a decimal comma is not a new label", () => {
  assert.equal(says("M2,5x10"), "M2.5x10 cap"); assert.equal(says("M2,5x10, 12, 16 pan"), "M2.5x10 pan, M2.5x12 pan, M2.5x16 pan"); assert.equal(says("M2,5 nut"), "M2.5 nut");
  assert.equal(says("M3x4,5,6,8,3x20 wood"), "M3x4 cap, M3x5 cap, M3x6 cap, M3x8 cap, 3x20 wood"); assert.equal(says("4x40 wood,3,5x35 drywall"), "4x40 wood, 3.5x35 drywall");
});
test("other names for heads and tool holes, marks of a list", () => {
  for (const [t, want] of Object.entries({ "M3x6 SHCS": "M3x6 cap", "M3x8 socket head cap screw": "M3x8 cap", "M3x8 BHCS": "M3x8 button", "M3x8 FHCS": "M3x8 countersunk", "M3x8 csk": "M3x8 countersunk", "M3x8 flat head": "M3x8 countersunk", "M3 x 10 mm hex bolt": "M3x10 hex", "M3x20 torx cap": "M3x20 cap torx", "M3x12 pan ph2": "M3x12 pan cross", "M3x20 hex socket": "M3x20 cap hex", "- M3x6": "M3x6 cap", "2. M3x6": "M3x6 cap", "10x M3x20": "M3x20 cap" })) assert.equal(says(t), want, t);
  assert.equal(says("2x40 flat head nail"), "2x40 flat");
});
test("a text that looks like a part says why it has no drawing", () => {
  for (const t of ["M3", "4x40", "M3x6 foo", "M12x30", "M3x20 button slot", "20 countersunk", "M3 wing nut", "M4 t-slot nut", "M4 toothed washer", "M12 insert", "M1.6 lock nut", "M3x8 pan torx T30", "M4x10 DIN 965"]) assert.ok(loose(t), t); for (const t of ["Spare parts", "M3 tools", "12", "Nuts"]) assert.ok(!loose(t), t);
  assert.match(toItem(fromText("M3x6 foo")).notes[0], /"foo"/);
});
test("every M4 on a wide label and the short ones on the usual label are whole", () => {
  for (const head of Object.keys(USES.metal.heads)) for (const length of [6, 8, 10, 12, 16, 20, 30, 50]) {
    const spec = { type: "screw", thread: "M4", length, head }; if (!standard(spec).shank || check(spec).length) continue; const name = `${head} ${length}`, wide = drawLabel(toItem(spec), 11, 78); assert.ok(!wide.cut, name);
    const l = drawLabel(toItem(spec), 11), b = l.side.length && box(l.side.flat(2)); if (length <= 12) { assert.ok(!l.cut, name); near(b[3] - b[2], standard(spec).headWidth); }
  }
});
test("what shows a part whole when its drawing is not", () => {
  const of = (s, w = 36) => ways(toItem(s), 11, w); assert.deepEqual(of({ type: "screw", thread: "M4", length: 25 }), { width: 78 }); assert.deepEqual(of({ type: "screw", thread: "M4", length: 12 }), { lines: true, width: 78 }); assert.deepEqual(of({ type: "screw", thread: "M3", length: 12 }), {});
  assert.deepEqual(of({ type: "nut", thread: "M6" }), {}); assert.equal(of({ type: "screw", thread: "M4", length: 25, side: "lines" }).lines, undefined);
});
test("the tool hole follows the size, a hole width needs its tool", () => {
  assert.equal(standard({ type: "screw", use: "wood", diameter: 2.5 }).drive, "cross"); assert.match(check({ type: "screw", use: "wood", diameter: 2.5, length: 20, drive: "torx" })[0][1], /Use cross/);
  assert.equal(check({ type: "screw", length: 12, head: "pan", shank: 3, headWidth: 6, headHeight: 2.4, driveWidth: 2 })[0][0], "drive");
});
test("more than one plate: one file each, nothing lost", async () => {
  const list = listSpecs(Array.from({ length: 47 }, (_, i) => `M3x${4 + i}`).join("\n")).map((s) => drawLabel(toItem(s), 11)), max = plateMax(11); assert.deepEqual(byPlate(list).map((p) => p.length), [max, 47 - max]);
  const names = async (blob) => { const b = new Uint8Array(await blob.arrayBuffer()), d = new DataView(b.buffer), out = []; for (let at = d.getUint32(b.length - 6, true), n = d.getUint16(b.length - 12, true); n--; ) { const l = d.getUint16(at + 28, true); out.push(new TextDecoder().decode(b.subarray(at + 46, at + 46 + l))); at += 46 + l; } return out; };
  assert.deepEqual(await names(await make3mf(list)), ["plate-1.3mf", "plate-2.3mf"]); assert.deepEqual(await names(await makeStl(list)), ["plate-1/labels.stl", "plate-1/writing.stl", "plate-2/labels.stl", "plate-2/writing.stl"]);
  assert.ok((await names(await make3mf(list.slice(0, 3)))).includes("3D/3dmodel.model"));
});

test("a bolt without a length says why there is no drawing", () => {
  for (const t of ["M6", "M6 bolt", "M4 screws"]) assert.match(toItem(listSpecs(t)[0]).notes[0], /length/, t);
  assert.equal(toItem(listSpecs("Spare parts")[0]).notes.length, 0);
});

const reads = (text) => listSpecs(text).map((l) => `${toItem(l).text} ${describe(l)}`).join(" / ");
test("the size may stand after the words, and standards have a number", () => {
  for (const [t, want] of [
    ["DIN 912 M4x20", "M4x20 Socket cap head, hex"], ["M4x20 DIN 7991", "M4x20 Countersunk head, hex"], ["DIN EN ISO 7380-1 M3x10", "M3x10 Button head, hex"], ["DIN 934 M4", "M4 nut Nut"], ["nut M4", "M4 nut Nut"],
    ["wood screw 4x40", "4x40 Wood screw, Torx"], ["button head M3x8", "M3x8 Button head, hex"], ["nail 2.5x50", "2.5x50 Flat head nail"], ["M3 20mm", "M3x20 Socket cap head, hex"], ["M3-0.5x12 BHCS", "M3x12 Button head, hex"],
    ["M4x20 hex drive", "M4x20 Socket cap head, hex"], ["M4x20 bolts", "M4x20 Hex head"], ["M4x20 torx bolt", "M4x20 Socket cap head, Torx"], ["M5x25 button head cap screw", "M5x25 Button head, hex"], ["M5x25 hex head cap screw", "M5x25 Hex head"],
  ]) assert.equal(reads(t), want, t);
  for (const t of ["DIN 7985 M4x20", "Hinge M3x10", "2 M3 screws left"]) assert.equal(listSpecs(t)[0].text, t);
});
test("numbers of pieces are no lengths", () => {
  for (const t of ["M3x10 (50 pcs)", "M3x10 - 50 pcs", "M3x10 x50", "1 M3x10", "M3x10, 50 pcs", "M3x10\t100", "20\tM3x10", "M3\t10\t100"]) assert.equal(reads(t), "M3x10 Socket cap head, hex", t);
  assert.equal(reads("M3 x 50"), "M3x50 Socket cap head, hex"); assert.ok(looksCounted("M3x8,20\nM3x12;50")); assert.ok(!looksCounted("M3x8, 10\nM4x12"));
});
test("JSON that people paste", () => {
  assert.equal(readJson('"M3x8"\n"M4 nut"').labels.length, 2); assert.deepEqual(readJson('{"type":"nut","thread":"M4"}').errors, []);
  for (const j of ['[null]', '["日本語"]', '[{"type":"screw","thread":"M12","length":20}]', '[{"type":"screw","thread":"M3","length":8,"constructor":1}]']) assert.equal(readJson(j).errors.length, 1, j);
});

test("a full shape that would be cut is drawn as lines when these are whole", () => {
  for (const thread of ["M3", "M4", "M5", "M6"]) for (const length of [8, 16, 20, 25, 30, 40]) for (const width of [36, 78]) {
    const spec = { type: "screw", thread, length }, l = drawLabel(toItem(spec), 11, width), lines = drawLabel(toItem({ ...spec, side: "lines" }), 11, width), name = `${thread}x${length} ${width}`;
    if (l.mode === "lines") { assert.ok(!l.cut && !l.losses.length, name); assert.match(l.notes[0], /full shape/); assert.deepEqual(l.art, lines.art, name); }
    else assert.ok(!l.losses.some((x) => ["head cut", "shortened", "too big"].includes(x.word)) || lines.losses.length, name);
  }
});
test("automatic draws lines where the full shape has no room, full shape stays the full shape", () => {
  for (const spec of [{ type: "screw", use: "drywall", diameter: 3.5, length: 25 }, { type: "screw", thread: "M5", length: 25 }]) {
    const of = (side) => drawLabel(toItem({ ...spec, ...(side ? { side } : {}) }), 11); assert.equal(of().mode, "lines"); assert.equal(of("auto").mode, "lines"); assert.equal(of("shape").mode, "shape"); assert.ok(of("shape").cut);
  }
  assert.equal(drawLabel(toItem({ type: "screw", thread: "M3", length: 16 }), 11).mode, "shape"); assert.doesNotMatch(drawLabel(toItem(fromText("M4x12 pan phillips")), 11).notes.join(), /Length only/);
});
test("a head without room from the front: the hole alone, and the width that shows it whole", () => {
  const spec = { type: "screw", use: "wood", diameter: 4, length: 30, head: "countersunk", drive: "cross" }, at = (side, w) => drawLabel(toItem({ ...spec, side }), 11, w);
  for (const side of ["auto", "shape", "lines"]) { assert.ok(at(side, 36).alone); assert.equal(ways(toItem({ ...spec, side }), 11).width, 78); const wide = at(side, 78); assert.ok(!wide.alone && wide.front.length > 1); }
  assert.deepEqual(ways(toItem({ ...spec, length: 12 }), 11), {}); assert.equal(ways(toItem({ ...spec, side: "lines", front: "hole" }), 11).width, undefined);
});

test("brackets and marks of JSON in an ordinary line do not take the place of the list", () => {
  for (const line of ['Box ["A"]', "Box {{", 'Bin [text "C:\\Parts"]', "a ```b``` c"]) {
    const { labels, errors } = readJson(`M3x12\nM4 nut\n${line}`); assert.deepEqual(errors, []); assert.deepEqual(labels.map((l) => l.text ?? l.type), ["screw", "nut", line]);
    assert.deepEqual(readJson(writeJson(labels)).labels, labels);
  }
  assert.equal(readJson('Here it is: {"labels": ["M3x12"]} Enjoy').labels.length, 1); assert.equal(readJson('Sure:\n["M3x12", "M4 nut"]\nbye').labels.length, 2);
});

test("numbers of pieces are left out, and the page can say so", () => {
  for (const [line, part] of [["M3 nut x10", "nut"], ["M3 nut (10)", "nut"], ["M4 washer x 20", "washer"], ["M4x16 (10 pcs)", "screw"], ["3 x M4x12", "screw"]]) { const { labels } = readJson(line); assert.deepEqual(labels.map((l) => l.type), [part], line); assert.ok(hasPieces(line), line); }
  for (const line of ["M3x12", "M3x6, 8, 10", "M3 nut", "Drawer (3)", "M3x8 pan TA20", "4x40 wood"]) assert.ok(!hasPieces(line), line);
});

test("a length that is too long or too short is named as such", () => {
  for (const t of ["M3x250", "M3x1"]) assert.match(toItem(readJson(t).labels[0]).notes[0], /^Lengths go from 2/);
});

test("the list can be sorted by type, diameter or length, and equal labels keep their order", () => {
  const list = readJson("Spare 10\nM4 washer\nM4x8 button\nM3x20\n3x40 wood\nM4 nut\nM3x8\nM1.6x5 pan\nM10 box\nM3x8 torx\n2.4x30 nail\nSpare 2").labels, says = (order) => sorted(list, order).map(toLine), before = structuredClone(list);
  assert.deepEqual(says("type"), ["M3x8", "M3x20", "M3x8 torx", "M4x8 button", "M1.6x5 pan", "3x40 wood", "2.4x30 nail", "M4 nut", "M4 washer", "M10 box", "Spare 2", "Spare 10"]);
  assert.deepEqual(says("label"), ["2.4x30 nail", "3x40 wood", "M1.6x5 pan", "M3x8", "M3x8 torx", "M3x20", "M4 nut", "M4 washer", "M4x8 button", "M10 box", "Spare 2", "Spare 10"]); // 2 stands before 10
  assert.deepEqual(says("diameter").slice(0, 9), ["M1.6x5 pan", "2.4x30 nail", "M3x8", "M3x20", "M3x8 torx", "3x40 wood", "M4x8 button", "M4 nut", "M4 washer"]);
  assert.deepEqual(says("length").slice(0, 7), ["M1.6x5 pan", "M3x8", "M3x8 torx", "M4x8 button", "M3x20", "2.4x30 nail", "3x40 wood"]);
  assert.deepEqual(list, before); for (const o of Object.keys(ORDERS)) { const once = sorted(list, o); assert.equal(once.length, list.length); assert.deepEqual(sorted(once, o), once); }
  assert.deepEqual(says("-length").slice(0, 3), ["3x40 wood", "2.4x30 nail", "M3x20"]); assert.deepEqual(says("-length").slice(-5).sort(), says("length").slice(-5).sort()); // what has no length stays last
  assert.equal(says("-diameter")[0].slice(0, 2), "M4"); assert.equal(says("-type").at(-1), "M3x8");
  const twins = [{ type: "nut", thread: "M4", text: "B" }, { type: "nut", thread: "M4", text: "A" }]; assert.deepEqual(sorted(twins, "type"), twins);
});
test("what stands behind a comma: a quantity is no label, a head belongs to its part", () => {
  const lines = (t) => listSpecs(t).map(toLine);
  assert.deepEqual(lines("M3x8, 50\nM3x10, 20\nM3 nut, 100"), ["M3x8", "M3x50", "M3x10", "M3x20", "M3 nut"]); assert.ok(looksCounted("M3x8, 50\nM3x10, 20\nM3 nut, 100")); assert.ok(looksCounted("M3x8, 250")); assert.ok(!looksCounted("M3x8, 12"));
  assert.ok(hasPieces("M3 nut, 100")); assert.deepEqual(lines("M3x8, button"), ["M3x8 button"]); assert.deepEqual(lines("M4x8, 10, countersunk torx"), ["M4x8 countersunk torx", "M4x10 countersunk torx"]); assert.deepEqual(lines("M3 nut, M4 washer"), ["M3 nut", "M4 washer"]);
});
test("labels of different parts that look the same are named, copies are not", () => {
  const find = (t, w) => { const all = listSpecs(t); return [...lookalikes(all, all.map((s) => drawLabel(toItem(s), 11, w))).keys()].map((s) => all.indexOf(s)).sort(); };
  assert.deepEqual(find("M3x8 button; M4 nut; M3x8 pan torx", 15), [0, 2]); assert.deepEqual(find("M3x8 button; M3x8 pan torx", 78), []); assert.deepEqual(find("M3x8; M3x8; M4 nut", 36), []);
});
test("columns between commas: head and hole belong to the part, the last number says how many there are", () => {
  const names = (t) => listSpecs(t).map((s) => [s.thread, s.length, s.head, s.drive].filter(Boolean).join(" "));
  assert.deepEqual(names("M3x8, button, 50\nM3x12; pan; 30"), ["M3 8 button hex", "M3 12 pan cross"].map((n, i) => names(["M3x8 button", "M3x12 pan"][i])[0])); assert.deepEqual(names("M3x8, button, torx"), names("M3x8 button torx")); assert.equal(listSpecs("M3x8, button, 12, 16").length, 2); assert.equal(listSpecs("M3.5 nut, 100").length, 1);
  for (const [t, counted, left] of [["M3x8, button, 50", false, true], ["M3x8;50;\nM3x10;20;", true, false], ["M3x8, 50\nM4 nut, 100", true, true], ["M3 nut, 4, 5", false, true], ["Nut M3, 100", false, true], ["M2x6, 8, 10\nM3x8, 12\nM4x20, 25", false, false], ["M3x8, 12\nM4 nut", false, false]]) assert.deepEqual([looksCounted(t), hasPieces(t)], [counted, left], t);
});
