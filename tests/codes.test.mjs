// QR codes and barcodes. That they can be read was tried apart with the reader of macOS; here: the patterns, the outlines, the room on the label, the dots and the meshes.
import test from "node:test"; import assert from "node:assert/strict";
import { qr, squares, barcode } from "../site/codes.js"; import { check, codeSays, describe, listSpecs, readJson, toItem, toLine, same } from "../site/spec.js"; import { drawLabel, labelMeshes, shortest, ways, UNIT, BINS } from "../site/label.js"; import { dots } from "../site/paper.js";
const one = (t) => { const r = readJson(t); assert.deepEqual(r.errors, [], t); return r.labels[0]; }, label = (t, h, w, more) => drawLabel({ ...toItem(one(t)), ...more }, h, w), LINK = 'codeText "https://example.com/p/12345"';
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

test("a QR code has its corner squares, its lines of dots and the size of its version", () => {
  for (const [text, n] of [["M3x16", 21], ["https://example.com/p/123", 25], ["A".repeat(100), 37], ["x".repeat(200), 53], ["Ø5 – é", 21]]) {
    const m = qr(text), row = (y, x, w) => m[y].slice(x, x + w).map(Number).join(""); assert.equal(m.length, n, text); assert.ok(m.every((r) => r.length === n && r.every((c) => typeof c === "boolean")));
    for (const [x, y] of [[0, 0], [n - 7, 0], [0, n - 7]]) assert.deepEqual([0, 1, 2, 6].map((i) => row(y + i, x, 7)), ["1111111", "1000001", "1011101", "1111111"]);
    for (let i = 8; i < n - 8; i++) assert.equal(m[6][i], i % 2 === 0); assert.equal(m[n - 8][8], true);
  }
  assert.throws(() => qr("x".repeat(400)));
});
test("a known QR code, square for square", () => { // the same as python-qrcode 8 makes: version 1, level H, mask 7
  assert.equal(qr("M3x16").map((r) => parseInt(r.map(Number).join(""), 2).toString(16)).join(" "), "1fd67f 105341 17455d 17555d 17535d 105a41 1fd57f 100 24f3b 71ac9 7798b 171b89 8795a 1a3c 1fcfae 1041b8 174c79 175563 174b9d 104be8 1fc132");
});
test("a barcode: every sign has six widths of 11 units, and digits go in pairs", () => {
  assert.deepEqual(barcode("1234").bars.length, 3 * 4 + 4); assert.equal(barcode("1234").size, 11 * 4 + 13); assert.equal(barcode("M3x16").size, 11 * 7 + 13);
  for (const t of ["A", "12", "123", "AB12345C", "1234567", "~ !"]) { const { size, bars } = barcode(t); assert.equal((size - 13) % 11, 0); assert.deepEqual(bars.at(-1), [size - 2, 2]); bars.reduce((end, [a, w]) => { assert.ok(a > end || !end); return a + w; }, 0); }
});
test("the outlines have the black of the squares, and no two of them touch", () => {
  for (const text of ["M3x16", "https://example.com/p/123", "x".repeat(120)]) {
    const m = qr(text), all = squares(m, 1, 0, 0), black = m.flat().filter(Boolean).length, sum = all.reduce((s, r) => s + r.reduce((a, l) => a + area(l), 0), 0); assert.ok(sum <= black && sum > black * 0.995, text);
    const seen = new Set(); for (const p of all.flat(2)) { const k = p.map((v) => v.toFixed(4)).join(); assert.ok(!seen.has(k), `${text}: ${k} twice`); seen.add(k); }
  }
});
test("the code stands beside the rest, clear of it and of the edge", () => {
  for (const [t, h, w] of [["M3x16 [code qr]", 11, 36], [`Router [code qr, ${LINK}]`, 9, 50], ["M3x16 [code barcode]", 11, 78], ["M3x16 [code barcode]", 18, 57], [`text [code qr, ${LINK}]`, 11, 15], ["M4 nut [code qr]", 30, 60]]) {
    const l = label(t, h, w), rest = [...l.side, ...l.front, ...l.words].flat(2), code = l.art.slice(l.side.length + l.front.length + l.words.length).flat(2), x = code.map((p) => p[0]), y = code.map((p) => p[1]);
    assert.ok(l.code, t); assert.deepEqual(l.losses, [], t); assert.ok(l.code.unit >= UNIT.min - 1e-9); assert.ok(Math.max(...x) <= w / 2 - 0.5 && Math.min(...x) >= -w / 2 + 0.5 && Math.max(...y) <= h / 2 - 0.5 && Math.min(...y) >= -h / 2 + 0.5, t);
    const quiet = (l.code.kind === "qr" ? 4 : 10) * l.code.unit, beside = Math.min(...x) - Math.max(...rest.map((p) => p[0])), above = Math.min(...rest.map((p) => p[1])) - Math.max(...y); if (rest.length) assert.ok(beside >= quiet - 1e-6 || above > 0.5, t);
  }
});
test("a code without room is left out, and that is said with a way out", () => {
  const small = label(`Router [code qr, codeText "https://www.example.com/shop/category/item/1234567890?x=1"]`, 9, 50); assert.equal(small.code, undefined); assert.match(small.losses[0].note, /10\.5 mm high/); assert.equal(small.label, "Router");
  const cut = label('Resistors [barcode, codeText "1042"]', 11, 36); assert.equal(cut.losses[0].word, "no barcode"); assert.ok(!cut.losses.some((l) => l.word === "text cut")); // the text comes before the code
  for (const n of [8, 10, 12, 16]) assert.equal(label(`M3x${n} [barcode]`, 9, 81).mode, "shape", `M3x${n}`); assert.ok(label("M3x16 [barcode]", 11, 160).code.unit >= UNIT.solid);
  const s = one("M3x16 [code barcode]"), l = drawLabel(toItem(s), 11, 36); assert.equal(l.losses[0].word, "no barcode"); assert.ok(ways(toItem(s), 11, 36, BINS).width > 36);
  assert.equal(shortest(toItem(one("M3x16 [code qr]")), 11), 38); assert.ok(shortest(toItem(one("M3x16 [code barcode]")), 11) < 62);
});
test("what a code says: the text of the label, or its own", () => {
  assert.equal(codeSays(one("M3x16 [code qr]")), "M3x16"); assert.equal(codeSays({ type: "text", text: "a\nb", code: "qr" }), "a b"); assert.equal(codeSays(one(`M3x16 [code qr, ${LINK}]`)), "https://example.com/p/12345");
  assert.match(describe(one("M3x16 [code qr]")), /QR code$/); assert.match(describe(one("M3x16 [Barcode, codeText \"a [qr], b\"]")), /barcode a \[qr\], b$/); assert.deepEqual(one("M3x16 [labelWidth 57, QR]"), one("M3x16 [code qr, labelWidth 57]")); assert.deepEqual(check({ type: "text", codeText: "abc", code: "qr" }), []);
  for (const [s, k] of [[{ type: "text", code: "qr" }, "text"], [{ type: "text", text: "a", codeText: "b" }, "codeText"], [{ type: "text", text: "é", code: "barcode" }, "code"], [{ type: "text", text: "a", code: "barcode", codeText: "x".repeat(41) }, "codeText"], [{ type: "text", text: "a", code: "qr", codeText: "é".repeat(200) }, "codeText"], [{ type: "text", text: "a", code: "ean" }, "code"]]) assert.equal(check(s)[0]?.[0], k, JSON.stringify(s));
  for (const s of [{ type: "screw", thread: "M3", length: 16, code: "qr", codeText: 'https://a.b/?q="1", 2; [3] | x' }, { type: "text", codeText: "WIFI:T:WPA;S:Home;P:a,b;;", code: "qr" }, { type: "nut", thread: "M4", code: "barcode" }]) { const line = toLine(s), back = readJson(line); assert.deepEqual(back.errors, []); assert.ok(same(back.labels[0], s), line); }
});
test("for a label maker every square is a whole number of dots", () => {
  for (const [t, h, w] of [["M3x16 [code qr]", 11, 36], [`Router [code qr, ${LINK}]`, 9, 50], ["M3x16 [code barcode]", 11, 78], ["A1 [code barcode]", 9, 47], ["M3x16 [code barcode]", 18, 57]]) for (const dpi of [180, 203, 300]) {
    const dot = 25.4 / dpi, l = label(t, h, w, { dot }), n = l.code.unit / dot; assert.ok(Math.abs(n - Math.round(n)) < 1e-6 && l.code.unit >= 0.2499, `${t} ${dpi}`);
    const { rows, width } = dots({ ...l, art: l.art.slice(l.side.length + l.front.length + l.words.length) }, dpi), black = (r, x) => !((r[x >> 3] >> (7 - (x & 7))) & 1); let runs = 0;
    for (const r of rows) { let from = -1; for (let x = 0; x <= width; x++) { const on = x < width && black(r, x); if (on && from < 0) from = x; if (!on && from >= 0) { assert.equal((x - from) % Math.round(n), 0, `${t} ${dpi}: ${x - from} dots`); from = -1; runs++; } } } assert.ok(runs > 20);
  }
});
test("solids with a code are closed", () => {
  for (const [t, h, w] of [["M3x16 [code qr]", 30, 78], [`Router [code qr, ${LINK}]`, 30, 78], ["A-1 [code barcode]", 11, 78], [`text [code qr, codeText "${"x1".repeat(60)}"]`, 30, 60], ['A [qr, codeText "https://example.com/1t5zy6f9"]', 30, 78], [`B8 @é % [qr, codeText "${"x".repeat(36)}"]`, 15, 78]]) for (const [name, m] of Object.entries(labelMeshes(label(t, h, w)))) {
    const edges = new Map(); for (const [a, b, c] of m.t) for (const [p, q] of [[a, b], [b, c], [c, a]]) edges.set(`${p} ${q}`, (edges.get(`${p} ${q}`) ?? 0) + 1); for (const [k, n] of edges) { assert.equal(n, 1, `${t} ${name}`); assert.ok(edges.has(k.split(" ").reverse().join(" ")), `${t} ${name}: open`); }
  }
});
test("a margin leaves bars of 4 mm at least, or no barcode", () => {
  for (const h of [11, 15, 18, 30]) for (const margin of [0, 2, 4, 5.5, 6, 8, 10]) { const l = drawLabel(toItem(one("M3x16 [barcode]")), h, 78, margin); if (!l.code) { assert.match(l.losses[0].note, /No room for the barcode/); continue; } const y = l.art.at(-1).flat().map((p) => p[1]); assert.ok(l.art.at(-1)[0][2][1] - l.art.at(-1)[0][0][1] >= 4 && Math.min(...y) >= -h / 2 + margin - 1e-6 && Math.max(...y) <= h / 2 - margin + 1e-6, `${h} ${margin}`); }
  assert.match(drawLabel(toItem(one("M3x16 [barcode]")), 11, 78, 5).losses[0].note, /smaller margin/);
});
test("small things a review found", () => {
  assert.deepEqual(one('Pipe 5" [qr, codeText "x"]'), { type: "text", text: 'Pipe 5"', code: "qr", codeText: "x" }); assert.deepEqual(check({ type: "text", text: "a", code: "qr", codeText: "a\nb" }), [["codeText", "must be one line"]]); assert.equal(listSpecs("M3 nut, 100 pcs").length, 1);
  for (const h of [24, 28]) for (const margin of [0, 4]) { const l = drawLabel(toItem(one("M3x16 [qr]")), h, 78, margin); assert.equal(l.code.unit >= UNIT.solid - 1e-6, h >= l.code.solid, `${h} ${margin}`); }
});
