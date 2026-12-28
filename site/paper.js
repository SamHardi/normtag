// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// Labels on paper and tape: a PDF with sheets to cut, and black and white pictures for label makers. All at real size, from the same outlines as the 3D files.
import { crc32, zip } from "./files.js";

const deflate = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
const n3 = (v) => String(+v.toFixed(3)), utf8 = new TextEncoder();

// ---------- PDF
export const PAGES = { A4: [210, 297], "A4-landscape": [297, 210], Letter: [215.9, 279.4], "Letter-landscape": [279.4, 215.9] };
const EDGE = 10, FOOT = 20, PT = 72 / 25.4; // mm: printers leave the edge white, the foot holds the line to measure
/** gap = mm between two labels. With 0 one cut parts two of them. One list of { label, at } for each page, at = the middle of the label from the lower left corner of the page. */
export function sheets(labels, page = "A4", gap = 0) {
  const [width, height] = PAGES[page], room = width - 2 * EDGE + gap + 1e-9, tall = height - EDGE - FOOT + gap + 1e-9, pages = [];
  for (const label of labels) {
    const w = label.width + gap, h = label.height + gap;
    const put = (rows) => { let row = rows.find((r) => r.w + w <= room && h <= r.h + 1e-9); if (!row && rows.reduce((s, r) => s + r.h, h) <= tall) rows.push(row = { w: 0, h, all: [] }); if (row) { row.all.push({ label, x: row.w + label.width / 2 }); row.w += w; } return row; };
    if (!pages.some(put)) { pages.push([]); put(pages.at(-1)); }
  }
  return pages.map((rows) => { const left = (width + gap - Math.max(...rows.map((r) => r.w))) / 2; let y = height - EDGE; return rows.flatMap((r) => { const top = y; y -= r.h; return r.all.map(({ label, x }) => ({ label, at: [left + x, top - label.height / 2] })); }); });
}
export const RULE = { long: 50, x: EDGE, y: 9, text: `This line is 50 mm long. If yours is not, print again at 100 %, not "fit to page".` }; // the line to measure, in mm
function content(list, page, i, n, cuts) {
  const [width] = PAGES[page], out = [`${n3(PT)} 0 0 ${n3(PT)} 0 0 cm`, "0.15 w 0.6 G"];
  if (cuts) for (const { label: l, at } of list) out.push(`${n3(at[0] - l.width / 2)} ${n3(at[1] - l.height / 2)} ${n3(l.width)} ${n3(l.height)} re S`); // where to cut
  out.push("0 g");
  for (const { label: l, at } of list) for (const rings of l.art) out.push(`${rings.map((r) => `${r.map(([x, y], k) => `${n3(at[0] + x)} ${n3(at[1] + y)} ${k ? "l" : "m"}`).join(" ")} h`).join(" ")} f*`);
  const text = (x, y, s) => `BT /F 3 Tf ${n3(x)} ${n3(y)} Td (${s.replace(/[\\()]/g, "\\$&")}) Tj ET`;
  out.push("0.3 g 0.3 G 0.2 w", `${EDGE} 9 m ${EDGE + RULE.long} 9 l ${EDGE} 7.5 m ${EDGE} 10.5 l ${EDGE + RULE.long} 7.5 m ${EDGE + RULE.long} 10.5 l S`, text(EDGE + RULE.long + 4, 8, RULE.text));
  if (n > 1) out.push(text(width - EDGE - 9, 8, `${i + 1} / ${n}`));
  return out.join("\n");
}
/** cuts = false: without the lines to cut along. */
export async function makePdf(labels, page = "A4", gap = 0, cuts = true) {
  const pages = sheets(labels, page, gap), [w, h] = PAGES[page].map((v) => n3(v * PT)), parts = [utf8.encode("%PDF-1.4\n")], at = []; let size = parts[0].length;
  const add = (...bits) => { for (const b of bits) { const u = typeof b === "string" ? utf8.encode(b) : b; parts.push(u); size += u.length; } }, object = (...bits) => { at.push(size); add(`${at.length} 0 obj\n`, ...bits, "\nendobj\n"); };
  object("<</Type/Catalog/Pages 2 0 R/ViewerPreferences<</PrintScaling/None>>>>"); // asks the print window for the real size
  object(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${5 + 2 * i} 0 R`).join(" ")}]>>`);
  object("<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>"); object("<</Title(Labels)/Creator(NormTag)>>");
  for (const [i, list] of pages.entries()) {
    const data = await deflate(utf8.encode(content(list, page, i, pages.length, cuts)));
    object(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</Font<</F 3 0 R>>>>/Contents ${6 + 2 * i} 0 R>>`); object(`<</Length ${data.length}/Filter/FlateDecode>>stream\n`, data, "\nendstream");
  }
  const table = size; add(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n${at.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size ${at.length + 1}/Root 1 0 R/Info 4 0 R>>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

// ---------- pictures
/** One label in black and white: { width, height, rows }, a row = bytes with one bit for each dot, 1 = white. A dot is black when its middle lies in the drawing. */
export function dots(l, dpi) {
  const k = dpi / 25.4, width = Math.round(l.width * k), height = Math.round(l.height * k), rows = Array.from({ length: height }, () => new Uint8Array(Math.ceil(width / 8)).fill(255));
  for (const rings of l.art) {
    const ys = rings.flat().map((p) => height / 2 - p[1] * k), to = Math.min(height - 1, Math.floor(Math.max(...ys)));
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= to; y++) {
      const v = (height / 2 - y - 0.5) / k, cuts = [];
      for (const r of rings) r.forEach(([x0, y0], i) => { const [x1, y1] = r[(i + 1) % r.length]; if (y0 > v !== y1 > v) cuts.push(width / 2 + (x0 + ((v - y0) * (x1 - x0)) / (y1 - y0)) * k); });
      cuts.sort((a, b) => a - b); for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.max(0, Math.ceil(cuts[i] - 0.5)); x < Math.min(width, cuts[i + 1] - 0.5); x++) rows[y][x >> 3] &= ~(128 >> (x & 7));
    }
  }
  return { width, height, rows };
}
/** The picture as a PNG that says how large it is, so that programs print it at real size. */
export async function png(l, dpi) {
  const { width, height, rows } = dots(l, dpi), raw = new Uint8Array(rows.reduce((s, r) => s + r.length + 1, 0)); let o = 0; for (const r of rows) { raw.set(r, o + 1); o += r.length + 1; }
  const chunk = (name, data) => { const b = new Uint8Array(12 + data.length), d = new DataView(b.buffer); d.setUint32(0, data.length); b.set(utf8.encode(name), 4); b.set(data, 8); d.setUint32(8 + data.length, crc32(b.subarray(4, 8 + data.length))); return b; };
  const head = new Uint8Array(13), h = new DataView(head.buffer); h.setUint32(0, width); h.setUint32(4, height); head[8] = 1; // one bit, grey
  const real = new Uint8Array(9), r = new DataView(real.buffer), perMetre = Math.round(dpi / 0.0254); r.setUint32(0, perMetre); r.setUint32(4, perMetre); real[8] = 1;
  return new Blob([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk("IHDR", head), chunk("pHYs", real), chunk("IDAT", await deflate(raw)), chunk("IEND", new Uint8Array(0))], { type: "image/png" });
}
export const plainName = (s) => s.replace(/[^\p{L}\p{N}.+-]+/gu, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 40) || "label";
export async function makePng(labels, dpi) {
  if (labels.length === 1) return png(labels[0], dpi); const files = {}, wide = String(labels.length).length;
  for (const [i, l] of labels.entries()) { if (i % 20 === 0) await new Promise((next) => setTimeout(next)); files[`${String(i + 1).padStart(wide, "0")}-${plainName(l.label)}.png`] = await png(l, dpi); } return zip(files);
}
