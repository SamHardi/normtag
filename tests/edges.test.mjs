// Texts, numbers and settings at the edge of what a label takes
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { describe, looksDecimal, readJson, readLink, same, scaled, toItem, usualSize, writeList } from "../site/spec.js"; import { drawLabel } from "../site/label.js"; import { make3mf } from "../site/files.js"; import { box, sound } from "./help.mjs";
const text = (t, h = 11, w = 36, m = 0) => drawLabel(toItem({ type: "text", text: t }), h, w, m), PARTS = [{ type: "text" }, { type: "screw", thread: "M3", length: 12 }, { type: "nut", thread: "M3" }, { type: "nail", diameter: 2, length: 20 }];

test("accents and tails stay on the label, also on narrow tape and with a margin", () => {
  for (const t of ["Åj", "Ägypten", "Éponge", "Égouts gj", "Vis"]) for (const part of PARTS) for (const h of [9, 11, 15]) for (const w of [15, 36]) for (const m of [0, 1, 2, 3]) for (const real of [true, false]) {
    const l = drawLabel(toItem({ ...part, text: t }, real), h, w, m), name = `${t} ${part.type} ${w}x${h} margin ${m} ${real}`; if (!l.art.length) continue; const [x0, x1, y0, y1] = box(l.art.flat(2));
    assert.ok(y1 <= h / 2 - 0.29 && y0 >= -h / 2 + 0.29 && x0 >= -w / 2 + 0.29 && x1 <= w / 2 - 0.29, `${name}: ${[x0, x1, y0, y1]}`);
  }
  sound(text("Ägypten", 9, 36, 2), "Ägypten"); sound(text("Åj", 9), "Åj");
  assert.match(text("Éponge", 9, 36, 1).notes[0], /^No room for a margin of 1 mm above and below: it is 0\.\d mm there\.$/); assert.deepEqual(text("Vis", 11, 36, 1).notes, []);
});
test("a long number is written smaller, never left out", () => {
  for (const [t, w] of [["1234567890123", 36], ["1/4-20", 15], ["50/50", 15], ["100/100", 15]]) { const l = text(t, 11, w); assert.equal(l.label, t); assert.ok(l.letters < 5 && l.letters >= 3, t); assert.ok(l.losses.some((x) => x.word === "smaller letters"), t); }
});
test("pasted text: accents in two signs, spaces of any kind", () => {
  const [l] = readJson(JSON.stringify([{ type: "text", text: "Vis a\u0300 te\u0302te\u00a0M3" }])).labels, o = drawLabel(toItem(l), 11); assert.equal(o.label, "Vis à tête M3"); assert.deepEqual(o.notes, []);
});
test("a decimal comma in a length is told, a list of lengths is not", () => {
  assert.equal(looksDecimal("M4 nut\nM3x12,5 button"), "12,5"); for (const t of ["M3x4,5,6,8", "M3x12, 5", "3,5x35 wood", "M3x12,16", "M3x6,8", "M2,5x10"]) assert.equal(looksDecimal(t), undefined, t);
});
test("a link: only what is wrong is left out, and named", () => {
  const { set } = readLink("M3x12&width=78&height=900&margin=2"); assert.deepEqual([set.size.width, set.size.height, set.size.margin, set.wrong], [78, 11, 2, ["height"]]); assert.equal(readLink("M3x12&width=78").set.wrong, undefined);
  assert.deepEqual(readLink("M3x12&realSize=no&clip=9,9,9,9").set.wrong, ["clip", "realSize"]);
});
test("lines that leave a list of shapes take that with them", () => {
  const size = { ...usualSize(), realSize: false }, list = [{ type: "screw", thread: "M3", length: 12, head: "cap" }, { type: "text", text: "Oil" }, { type: "nut", thread: "M4", realSize: true }], back = readJson(writeList(scaled(list, size), size)).labels;
  assert.deepEqual(back.map((l) => l.realSize), [false, undefined, true]); assert.equal(scaled(list, usualSize()), list);
});
test("the name of a shape only does not speak of views it has not", () => {
  const spec = { type: "screw", thread: "M3", length: 12, side: "none", front: false }; assert.equal(describe(spec), "Text only"); assert.match(describe(spec, false), /^Socket cap head/); assert.ok(same({ type: "screw", use: "metal", thread: "M3", length: 12 }, { type: "screw", thread: "M3", length: 12 }));
});
test("a nail that is too thick says which there are", () => { for (const [t, says] of [["9x100 nail", /from 1 to 8 mm/], ["9x100 lost head nail", /from 1 to 5 mm/]]) assert.match(toItem(readJson(t).labels[0]).notes[0], says); });
test("a sign that XML does not know does not spoil the file", async () => {
  const spec = { type: "text", code: "qr", codeText: "AB\u001d12" }, l = { ...drawLabel(toItem(spec), 24), clip: usualSize().clip }, bytes = Buffer.from(await (await make3mf([l], 3)).arrayBuffer()); assert.ok(!bytes.includes(0x1d) || !/name="[^"]*\u001d/.test(bytes.toString("latin1")));
});
test("every example of the guide is drawn whole", () => {
  const page = readFileSync(new URL("../site/llms.txt", import.meta.url), "utf8"), part = page.slice(page.indexOf("## The list as text"), page.indexOf("- Heads: cap")), lines = part.split("\n").filter((l) => l.startsWith("    ")).map((l) => l.trim().split(/ {2,}/)[0]); assert.ok(lines.length > 20);
  for (const line of lines) { const r = readJson(line); assert.deepEqual(r.errors, [], line); for (const s of r.labels) { const l = drawLabel(toItem(s), 11, s.labelWidth ?? 36); assert.deepEqual(l.losses.filter((x) => /text|line|code|letters/.test(x.word)), [], line); } }
});
test("every file of the page is named for the browser to fetch at once", () => {
  const read = (f) => readFileSync(new URL(`../site/${f}`, import.meta.url), "utf8"), html = read("index.html"), seen = new Set(), go = (f) => { for (const [, x] of read(f).matchAll(/from "\.\/([^"]+\.js)"/g)) if (!seen.has(x)) { seen.add(x); go(x); } }; go("app.js");
  assert.deepEqual([...html.matchAll(/modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort(), [...seen].sort());
});
