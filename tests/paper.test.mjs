// Paper and label makers: every label once, inside the page, at real size
import test from "node:test"; import assert from "node:assert/strict"; import { inflateSync } from "node:zlib";
import { PAGES, dots, makePdf, makePng, png, plainName, sheets } from "../site/paper.js"; import { drawLabel } from "../site/label.js"; import { near, parseItem } from "./help.mjs";
const label = (t, h = 11, w = 36) => drawLabel(parseItem(t), h, w), bytes = async (b) => Buffer.from(await b.arrayBuffer());
test("sheets: every label once, inside the page, none on another", () => {
  for (const page of Object.keys(PAGES)) for (const n of [1, 5, 130, 300]) for (const gap of [0, 1, 10]) {
    const all = Array.from({ length: n }, (_, i) => ({ i, width: [36, 36, 78, 170, 15][n === 130 ? 0 : i % 5], height: [11, 9, 30][n === 130 ? 0 : i % 3] })), out = sheets(all, page, gap), [w, h] = PAGES[page];
    assert.deepEqual(out.flat().map((x) => x.label.i).sort((a, b) => a - b), all.map((l) => l.i)); if (n === 130 && !gap) assert.equal(out.length, 2);
    for (const list of out) list.forEach(({ label: l, at }, k) => { assert.ok(at[0] - l.width / 2 >= 10 - 1e-6 && at[0] + l.width / 2 <= w - 10 + 1e-6 && at[1] + l.height / 2 <= h - 10 + 1e-6 && at[1] - l.height / 2 >= 20 - 1e-6); for (const o of list.slice(k + 1)) assert.ok(Math.abs(o.at[0] - at[0]) >= (l.width + o.label.width) / 2 + gap - 1e-6 || Math.abs(o.at[1] - at[1]) >= (l.height + o.label.height) / 2 + gap - 1e-6); });
  }
});
test("PDF: the places of its objects are right, the page and the drawing are at real size", async () => {
  const b = await bytes(await makePdf([label("M3x20"), label("M4 nut")], "A4")), s = b.toString("latin1"); assert.ok(s.startsWith("%PDF-1.4") && s.endsWith("%%EOF\n") && s.includes("/PrintScaling/None"));
  const table = +s.match(/startxref\n(\d+)/)[1]; assert.equal(s.slice(table, table + 4), "xref"); [...s.slice(table).matchAll(/^(\d{10}) 00000 n $/gm)].forEach((m, i) => assert.ok(s.startsWith(`${i + 1} 0 obj`, +m[1])));
  const [, w, h] = s.match(/MediaBox\[0 0 ([\d.]+) ([\d.]+)\]/); near(+w, 595.276, 0.01); near(+h, 841.89, 0.01);
  const length = +s.match(/Length (\d+)/)[1], from = s.indexOf("stream\n") + 7, art = inflateSync(b.subarray(from, from + length)).toString(); assert.match(art, /^2\.835 0 0 2\.835 0 0 cm/); assert.equal(art.match(/ 36 11 re S/g).length, 2); assert.match(art, /10 9 m 60 9 l/);
});
test("PNG: one bit for each dot, says its size, and the shank is as thick as it is", async () => {
  for (const dpi of [180, 203, 300]) {
    const l = label("M4x20"), b = await bytes(await png(l, dpi)); assert.equal(b.toString("latin1", 1, 4), "PNG"); assert.equal(b.readUInt32BE(16), Math.round(36 / 25.4 * dpi)); assert.equal(b.readUInt32BE(20), Math.round(11 / 25.4 * dpi)); assert.equal(b.readUInt32BE(b.indexOf("pHYs") + 4), Math.round(dpi / 0.0254));
    const at = b.indexOf("IDAT"), raw = inflateSync(b.subarray(at + 4, at + 4 + b.readUInt32BE(at - 4))), { width, height, rows } = dots(l, dpi); assert.equal(raw.length, height * (Math.ceil(width / 8) + 1));
    const size = (r) => Math.abs(r.reduce((u, [x, y], i) => { const [p, q] = r[(i + 1) % r.length]; return u + (x * q - p * y) / 2; }, 0)), area = l.art.reduce((s, rings) => s + rings.reduce((t, r, i) => t + (i ? -size(r) : size(r)), 0), 0); let black = 0; for (const r of rows) for (let x = 0; x < width; x++) black += !(r[x >> 3] & (128 >> (x & 7))); const got = black * (25.4 / dpi) ** 2; assert.ok(Math.abs(got - area) / area < 0.03, `${dpi}: ${got} of ${area} mm2`);
  }
});
test("many pictures come in a zip, with names that every computer takes", async () => {
  const b = await bytes(await makePng([label("M3x20"), label("M3x20"), label("1/4\" screws: Ø 5")], 180)), s = b.toString("utf8"); assert.equal(b.toString("latin1", 0, 2), "PK"); for (const n of ["1-M3x20.png", "2-M3x20.png"]) assert.ok(s.includes(n)); assert.equal(plainName('../a/b:"c"?'), "a-b-c"); assert.equal(plainName("..."), "label");
});
test("the lines to cut along can be left out, and a page can lie on its side", async () => {
  const art = async (...more) => { const b = await bytes(await makePdf([label("M3x20"), label("M4 nut")], ...more)), s = b.toString("latin1"), from = s.indexOf("stream\n") + 7; return [inflateSync(b.subarray(from, from + +s.match(/Length (\d+)/)[1])).toString(), s.match(/MediaBox\[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map(Number)]; };
  const [all, tall] = await art("A4", 0), [bare] = await art("A4", 0, false), [, wide] = await art("A4-landscape", 0); assert.equal(all.match(/ 36 11 re S/g).length, 2); assert.ok(!/ re S/.test(bare)); assert.ok(bare.includes(all.match(/\n[^\n]* h?f\*/)?.[0] ?? "")); assert.deepEqual(wide, [...tall].reverse());
});
