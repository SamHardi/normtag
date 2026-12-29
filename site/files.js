// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// Writes the files in the browser: 3MF (two colours) and STL, packed as zip. Nothing is sent anywhere.
import { arrange, labelMeshes, bedSize } from "./label.js";

const utf8 = new TextEncoder();
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
export const crc32 = (b) => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const deflate = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
/** files: {path: string or bytes} */
export async function zip(files) {
  const parts = [], list = []; let at = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = utf8.encode(path), raw = typeof content === "string" ? utf8.encode(content) : content instanceof Blob ? new Uint8Array(await content.arrayBuffer()) : content, data = await deflate(raw);
    const head = (central) => {
      const d = new DataView(new ArrayBuffer(central ? 46 : 30)); let o = 0; const u2 = (v) => { d.setUint16(o, v, true); o += 2; }, u4 = (v) => { d.setUint32(o, v, true); o += 4; };
      u4(central ? 0x02014b50 : 0x04034b50); if (central) u2(20); u2(20); u2(0x800); u2(8); u2(0); u2(0x21); u4(crc32(raw)); u4(data.length); u4(raw.length); u2(name.length); u2(0);
      if (central) { u2(0); u2(0); u2(0); u4(0); u4(at); } return new Uint8Array(d.buffer);
    };
    list.push(head(true), name); const h = head(false); parts.push(h, name, data); at += h.length + name.length + data.length;
  }
  const size = list.reduce((s, b) => s + b.length, 0), e = new DataView(new ArrayBuffer(22)), n = list.length / 2;
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return new Blob([...parts, ...list, new Uint8Array(e.buffer)]);
}

/** More labels than one plate holds: one file for each plate, together in a zip. */
export const byPlate = (labels, gap, bed) => arrange(labels, gap, bed).map((p) => p.map((x) => x.label));
/** One plate after the other, with a pause between them: the page stays alive. */
async function each(plates, files) {
  const all = {}; for (const [i, l] of plates.entries()) { await new Promise((next) => setTimeout(next)); for (const [name, data] of await files(l, i + 1)) all[name] = data; } return all;
}

const esc = (s) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const NS = 'xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"';
// Settings of the labels only, the rest stays as chosen in the slicer. Arachne walls: they also fill edges thinner than one line
const SETTINGS = Object.entries({ layer_height: "0.2", wall_generator: "arachne" }).map(([k, v]) => `<metadata key="${k}" value="${v}"/>`).join("");
const MIDDLE = { 180: 128, 220: 110, 256: 128 }; // of the plate, in mm. 180 lies in the middle of the usual 256: slicers move the labels to a smaller bed when asked to arrange
/** One object per label, made of two parts: label = filament 1, writing = filament 2.
 *  The part list in model_settings.config is how Bambu Studio and OrcaSlicer store that. No colours on purpose: with colours in a file
 *  that is not its own, Bambu Studio asks to match them and drops the filament numbers. */
export async function make3mf(all, gap, bed = 180) {
  const [mx, my] = MIDDLE[bed] ? [MIDDLE[bed], MIDDLE[bed]] : bedSize(bed).map((n) => n / 2), plates = byPlate(all, gap, bed); if (plates.length > 1) return zip(await each(plates, async (l, n) => [[`plate-${n}.3mf`, await make3mf(l, gap, bed)]]));
  const objects = [], items = [], config = [], plate = [];
  const mesh = (id, m, name) => `<object id="${id}" type="model" name="${esc(name)}"><mesh><vertices>${m.v.map((p) => `<vertex x="${p[0]}" y="${p[1]}" z="${p[2]}"/>`).join("")}</vertices><triangles>${m.t.map((t) => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join("")}</triangles></mesh></object>`;
  arrange(all, gap, bed)[0].forEach(({ label: l, at }, i) => {
    const m = labelMeshes(l), id = 1 + 3 * i, name = l.label || "blank", two = m.inlay.t.length > 0, parts = [[id, "label", 1], ...(two ? [[id + 1, "writing", 2]] : [])];
    objects.push(mesh(id, m.body, "label") + (two ? mesh(id + 1, m.inlay, "writing") : ""), `<object id="${id + 2}" type="model" name="${esc(name)}"><components>${parts.map((p) => `<component objectid="${p[0]}"/>`).join("")}</components></object>`);
    items.push(`<item objectid="${id + 2}" transform="1 0 0 0 1 0 0 0 1 ${mx + at[0]} ${my + at[1]} 0"/>`);
    config.push(`<object id="${id + 2}"><metadata key="name" value="${esc(name)}"/><metadata key="extruder" value="1"/>${SETTINGS}${parts.map((p) => `<part id="${p[0]}" subtype="normal_part"><metadata key="name" value="${p[1]}"/><metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/><metadata key="extruder" value="${p[2]}"/></part>`).join("")}</object>`);
    plate.push(`<model_instance><metadata key="object_id" value="${id + 2}"/><metadata key="instance_id" value="0"/></model_instance>`);
  });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  return zip({
    "[Content_Types].xml": `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="text/xml"/></Types>`,
    "_rels/.rels": `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`,
    "3D/3dmodel.model": `${xml}<model unit="millimeter" xml:lang="en-US" ${NS}><metadata name="Title">Labels for fasteners</metadata><resources>${objects.join("\n")}</resources><build>${items.join("")}</build></model>`,
    "Metadata/model_settings.config": `${xml}<config>${config.join("\n")}<plate><metadata key="plater_id" value="1"/>${plate.join("")}</plate></config>`,
  });
}

/** Binary STL of one colour of the whole plate. Both files share one origin. */
function stl(meshes) {
  const n = meshes.reduce((s, { m }) => s + m.t.length, 0), b = new ArrayBuffer(84 + 50 * n), d = new DataView(b); let o = 84; d.setUint32(80, n, true);
  for (const { m, at } of meshes) for (const t of m.t) {
    const [p, q, r] = t.map((i) => [m.v[i][0] + at[0], m.v[i][1] + at[1], m.v[i][2]]), u = q.map((v, i) => v - p[i]), w = r.map((v, i) => v - p[i]);
    let c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...c) || 1;
    for (const v of [...c.map((x) => x / l), ...p, ...q, ...r]) { d.setFloat32(o, v, true); o += 4; } o += 2;
  }
  return new Uint8Array(b);
}
export async function makeStl(list, gap, bed) {
  const plates = byPlate(list, gap, bed); if (plates.length > 1) return zip(await each(plates, (l, n) => Object.entries(stlFiles(l, gap, bed)).map(([name, bytes]) => [`plate-${n}/${name}`, bytes])));
  return zip(stlFiles(list, gap, bed));
}
function stlFiles(labels, gap, bed) {
  const all = arrange(labels, gap, bed)[0].map(({ label, at }) => ({ ...labelMeshes(label), at }));
  return { "labels.stl": stl(all.map((a) => ({ m: a.body, at: a.at }))), "writing.stl": stl(all.map((a) => ({ m: a.inlay, at: a.at }))) };
}
