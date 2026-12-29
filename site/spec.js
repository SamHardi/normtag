// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// What a label is asked to be. One description for the form, the JSON box and the tests:
//   { type: "screw", thread: "M3", length: 20, head: "button" }, sizes in mm may be added to replace those of the norm.
import { SIZES, HEADS, USES, SHAPES, NAILS, NUTS, WASHERS, RINGS, COLLAR, SET, INSERTS, ringName, DRIVES, THREADS, BITS, EYE, bitName, from, nailHead, largestHole, smallestHole } from "./fasteners.js";
import { HEIGHT, WIDTH, LABEL, LETTERS, MARGIN, CLIP, whole } from "./label.js";
import { GLYPHS } from "./font.js";
import { QR_MOST, barcodeKnows } from "./codes.js";

export const EXAMPLE = [{ type: "screw", thread: "M3", length: 20, head: "cap" }];
const mm = (min, max, about) => ({ min, max, about });
export const SIDES = { auto: "Automatic", shape: "Full shape", outline: "Head + lines", lines: "Lines", length: "Length only", width: "Width only", none: "None" };
const PICTURES = { side: { about: "seen from the side: auto = the whole part, or lines where it has no room, or only the text where that would be cut, shape = always the whole part, cut where it has no room, outline = the head as an outline with a line as long as the shank and a stroke as high as it is thick, cut where it has no room, lines = a thin line as long as the part, that starts with a standing line as high as the shank is thick, length = a thin line as long as the part, width = a line as high as the shank is thick, none = left out. Left out: auto", list: Object.keys(SIDES), also: [true, false] }, front: { about: "the head from the front: true = the head with its tool hole, and an automatic side view gives way to it, \"hole\" = only the tool hole, which needs less room, \"inside\" = the tool hole in white in the head of the side view, nothing beside it, as large as the head allows, false = left out. Left out: automatic, the head, or only the tool hole where the head has no room", list: [true, false, "hole", "inside"] } };
export const WORDS_MOST = 120, LINES_MOST = 6;
const LETTER = mm(LETTERS.min, LETTERS.max, "height of the capitals. Left out: as large as there is room where the label has only text, 5 at least, and 5 beside a drawing. Below 5 is for paper and tape: a 0.4 nozzle does not print it cleanly"), ALIGN = { about: "where the lines of a label with only text start. Left out: center", list: ["center", "left", "right"] }, VERTICAL = { about: "where the text of a label with only text stands, when its letters are lower than the label. Left out: middle", list: ["middle", "top", "bottom"] }, COPIES = { about: "how many of this label are made in the file for the 3D printer and on paper. Left out: 1", min: 1, max: 99, whole: true };
const CODE = { code: { about: "a code at the right of the label, or a barcode below the rest from 15 mm high on: qr = a QR code, barcode = a Code 128. For paper and tape: a 0.4 nozzle needs squares of 0.8 mm, so a label of 24 mm or more. Left out: none", list: ["qr", "barcode"] }, codeText: { about: "what the code says, such as a link. Up to 200 signs for a QR code, up to 40 plain letters, digits and signs for a barcode. The shorter it is, the easier it reads. Left out: the text of the label", long: 200 } };
const TEXT = { show: { about: "what is on the label: both = the text and the drawing, text = the text alone, drawing = the drawing alone. Left out: both", list: ["both", "text", "drawing"] }, realSize: { about: "true = the part at its real size, false = shape only, not to scale: one large drawing for every size of a part, with the tool hole in the head and a short, medium or long shank. For big parts on small labels. The text keeps the real sizes, side and front are not used. Left out: as the list says, real size if it says nothing", list: [true, false] }, text: { about: "what the label says. Left out: written for you, such as M3x20" }, letters: LETTER, align: ALIGN, vertical: VERTICAL, copies: COPIES, ...CODE };
/** A label of its own size, for a bin that is wider than the others. */
const SIZED = { labelWidth: mm(WIDTH.min, WIDTH.max, "width of this label alone. Left out: the width of the whole list"), labelHeight: mm(HEIGHT.min, HEIGHT.max, "height of this label alone. Left out: the height of the whole list") };
export const sizeOf = (spec, { width, height }) => ({ width: spec.labelWidth ?? width, height: spec.labelHeight ?? height });
export const KEYS = {
  screw: { use: { about: "what the screw is for, metal if left out. wood and drywall screws have a pointed tip and go by diameter, not by thread", list: Object.keys(USES) }, thread: { about: "for metal: sets every size from the norm", list: THREADS.map((t) => `M${t}`) }, diameter: mm(1, 8, "for wood and drywall: sets every size"), length: mm(2, 200, "under the head to the tip, for a countersunk or bugle head the whole screw"), head: { about: "shape of the head. Left out: cap for metal, countersunk for wood, bugle for drywall. none = no head: a set screw (grub screw) with a drive, or a plain rod without one", list: [...Object.keys(SHAPES), "none"] },
    shank: mm(1, 20, "diameter of the shank"), headWidth: mm(1.5, 40, "diameter of the head, for a hex head across flats"), headHeight: mm(0.5, 20, "height of the head"), drive: { about: "hole for the tool, none = a head without a hole. Left out: the usual one for this head. With own sizes it is needed as soon as there is a driveWidth", list: Object.keys(DRIVES) }, driveWidth: mm(0.4, 20, "width of that hole, for a slot its thickness. For another tool than the usual one see the list of tools"),
    ...PICTURES, ...TEXT, ...SIZED },
  nail: { diameter: mm(1, 8, "sets every size from the norm"), length: mm(2, 200, "the whole nail with its head"), head: { about: `kind of nail, flat if left out. ${Object.entries(NAILS).map(([k, n]) => `${k} = ${k === "drywall" ? "" : `${n.name.toLowerCase()} `}${n.note}`).join(". ")}`, list: Object.keys(NAILS) },
    shank: mm(1, 8, "diameter of the nail, when it has its own sizes"), headWidth: mm(1, 18, "diameter of the head"), headHeight: mm(0.5, 12, "height of the head"), ...PICTURES, ...TEXT, ...SIZED },
  nut: { kind: { about: "hex = the usual nut, lock = with a nylon ring, drawn from the side too, square = four sides. Left out: hex", list: Object.keys(NUTS) }, thread: { about: "sets every size from the norm", list: THREADS.map((t) => `M${t}`) }, flats: mm(2, 40, "width across flats, for a square nut its side"), hole: mm(1, 30, "diameter of the hole"), nutHeight: mm(1, 30, "for a lock nut: height of the whole nut with its ring"), ...TEXT, ...SIZED },
  washer: { kind: { about: "plain = a flat ring, spring = a split lock washer, with its gap drawn wider than it is. Left out: plain", list: Object.keys(WASHERS) }, thread: { about: "sets every size from the norm", list: THREADS.filter((t) => SIZES[t].outer).map((t) => `M${t}`) }, outer: mm(2, 60, "outer diameter"), hole: mm(1, 40, "diameter of the hole"), ...TEXT, ...SIZED },
  insert: { thread: { about: "thread in the insert. Sets the sizes, which are those of a maker: there is no norm", list: Object.keys(INSERTS.sizes).sort((a, b) => a - b).map((t) => `M${t}`) }, length: mm(1.5, 40, "length of the insert. Left out: the usual one for this thread"), outer: mm(2, 40, "largest diameter, over the knurls"), hole: mm(1, 30, "diameter of the thread"), ...TEXT, ...SIZED },
  text: { text: { about: "what the label says. \\n starts a new line, 6 lines at most. Left out: as many lines as give the largest letters" }, letters: LETTER, align: ALIGN, vertical: VERTICAL, copies: COPIES, ...CODE, ...SIZED },
};
const HEAD_ONLY = ["headWidth", "headHeight", "drive", "driveWidth"];
const NEEDS = { screw: ["shank", "headWidth", "headHeight"], nail: ["shank", "headWidth", "headHeight"], nut: ["flats", "hole"], washer: ["outer", "hole"], insert: ["length", "outer", "hole"], text: [] };
const HOLES = [...Object.keys(SET), "none"]; // tool holes of a screw without a head
/** What a nut must say: a lock nut is seen from the side as well. */
const needs = (spec) => [...NEEDS[spec.type], ...(spec.type === "nut" && spec.kind === "lock" ? ["nutHeight"] : [])];
/** The threads a kind of nut or washer, or an insert, has sizes for. */
export const threadsOf = (type, kind) => Object.keys(type === "insert" ? INSERTS.sizes : RINGS[type][kind || Object.keys(RINGS[type])[0]].sizes).sort((a, b) => a - b);
const size = (thread) => String(thread || "").replace(/^M/i, "");

/** Which key names the size: a metal screw goes by thread, a nail or a wood screw by diameter. */
export const by = ({ type, use = "metal" }) => (type === "nail" || (type === "screw" && use !== "metal") ? "diameter" : "thread");
export const usualHead = ({ type, use = "metal", thread, drive, driveWidth }) => {
  if (type === "nail") return "flat"; const heads = USES[use]?.heads || HEADS, first = Object.keys(heads)[0], has = (h) => heads[h]?.drives[drive]?.sizes[size(thread)];
  return use === "metal" && drive && drive !== "none" && driveWidth === undefined && !has(first) ? ["pan", "countersunk", "button", "cheese"].find(has) ?? first : first; // a tool hole that no socket cap head has
};
/** Sizes from the norm for this thread and head, or {} when the norm has none. */
export function standard(spec) {
  const { type, diameter: d, drive } = spec, head = spec.head ?? usualHead(spec), t = by(spec) === "thread" ? size(spec.thread) : String(d), s = by(spec) === "thread" ? SIZES[t] : d && { d }; if (!s) return {};
  if (type === "nail") { const h = nailHead(head, d); return h ? { shank: d, headWidth: h[0], headHeight: h[1] } : {}; }
  if (type === "nut") { const n = NUTS[spec.kind ?? "hex"]?.sizes[t]; return n ? { flats: n[0], hole: s.d, ...(n[1] ? { nutHeight: n[1] } : {}) } : {}; }
  if (type === "washer") { const w = WASHERS[spec.kind ?? "plain"]?.sizes[t]; return w ? { outer: w[0], hole: w[1] } : {}; }
  if (type === "insert") { const n = INSERTS.sizes[t]; return n ? { length: n[2][0], outer: n[0], hole: s.d } : {}; }
  if (type === "screw" && head === "none") { const w = by(spec) === "thread" && SET[drive]?.sizes[t]; return { shank: s.d, ...(w ? { drive, driveWidth: w } : {}) }; }
  const table = USES[spec.use ?? "metal"]?.heads[head]; if (type !== "screw" || !table) return {}; const { drives } = table, usual = Object.keys(drives)[0], known = drives[drive]?.sizes[t] ? drive : Object.keys(drives).find((d) => drives[d].sizes[t] && from(drives[d], t) !== EYE) ?? Object.keys(drives).find((d) => drives[d].sizes[t]) ?? usual, h = drives[known].sizes[t]; if (!h) return {};
  return { shank: s.d, headWidth: h[0], headHeight: h[1], drive: known, ...(h[2] && (!drive || known === drive) ? { driveWidth: h[2] } : {}) }; // a tool hole the norm does not know: the head is known, its hole is not
}
const pointed = (spec) => spec.type === "screw" || spec.type === "nail"; // seen from the side
export const full = (spec) => ({ ...(pointed(spec) ? { head: usualHead(spec) } : {}), ...standard(spec), ...spec, ...(spec.show === "both" ? { show: undefined } : {}), ...(spec.use === "metal" ? { use: undefined } : {}), ...(RINGS[spec.type] && ringName(spec.type, spec.kind) === spec.type ? { kind: undefined } : {}), ...(pointed(spec) ? { side: spec.side === false ? "none" : spec.side === true || spec.side === "auto" ? undefined : spec.side } : {}) });
export const isCustom = (spec) => { const s = standard(spec); return Object.keys(KEYS[spec.type]).some((k) => !["use", "kind", "thread", "diameter", "length", "head", "text", "side", "front", "show", "realSize", "letters", "align", "vertical", "copies", "code", "codeText", "labelWidth", "labelHeight"].includes(k) && spec[k] !== undefined && spec[k] !== s[k] && !(k === "driveWidth" && otherBit(spec))); };
/** The name of the tool, when it is not the usual one for this part. */
export const otherBit = (spec) => { const f = full(spec), s = standard(spec); return f.driveWidth !== undefined && s.driveWidth !== undefined && f.driveWidth !== s.driveWidth ? bitName(f.drive, f.driveWidth) : undefined; };

/** The largest tool hole in the end of a screw without a head. */
export const largestEnd = (drive, d) => Math.floor((drive === "slot" ? Math.min(d - 1.2, d / 2) : (d - 0.9) * Math.sqrt(3) / 2) * 20 + 1e-6) / 20;
/** What is wrong with a description: [[key, message], ...]. Empty = fine. */
export function check(spec) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) return [["", "must be an object or a text such as \"M3x20\""]];
  const keys = Object.hasOwn(KEYS, spec.type) && KEYS[spec.type], bad = [], some = (l) => l.join(", "); if (!keys) return [["type", `must be one of ${some(Object.keys(KEYS))}`]];
  for (const [k, v] of Object.entries(spec)) {
    if (k === "type") continue; const rule = Object.hasOwn(keys, k) && keys[k];
    if (!rule) bad.push([k, `is not known for ${spec.type === "insert" ? "an" : "a"} ${spec.type}. Known: ${some(Object.keys(keys))}`]);
    else if (rule.list) { if (![...rule.list, ...(rule.also || [])].includes(v)) bad.push([k, `must be one of ${some(rule.list)}`]); }
    else if (rule.max) { if (typeof v !== "number" || !(v >= rule.min && v <= rule.max) || (rule.whole && v % 1)) bad.push([k, `must be a ${rule.whole ? "whole " : ""}number from ${rule.min} to ${rule.max}${rule.whole ? "" : ", in mm"}`]); }
    else if (rule.long) { if (typeof v !== "string" || !v.trim() || v.length > rule.long) bad.push([k, `must have 1 to ${rule.long} signs`]); }
    else if (typeof v !== "string" || !v.trim() || v.length > WORDS_MOST) bad.push([k, `must have 1 to ${WORDS_MOST} signs`]);
    else if (v.split("\n").filter((l) => l.trim()).length > LINES_MOST) bad.push([k, `must have ${LINES_MOST} lines at most`]);
    else if (![...v.normalize("NFC")].some((c) => c.trim() && GLYPHS[c])) bad.push([k, "has no sign that the font of the labels knows"]);
  }
  if (bad.length) return bad;
  if (spec.codeText !== undefined && !spec.code) return [["codeText", "is not used without a code"]];
  if (/[\r\n]/.test(spec.codeText ?? "")) return [["codeText", "must be one line"]];
  if (spec.code) { const says = codeSays(spec), key = spec.codeText === undefined ? "code" : "codeText"; if (says && spec.code === "barcode" && !barcodeKnows(says)) return [[key, "can only have plain letters, digits and signs in a barcode, no accents. A QR code takes all"]]; if (says && spec.code === "barcode" && says.length > 40) return [[key, "must have 40 signs at most in a barcode"]]; if (says && new TextEncoder().encode(says).length > QR_MOST) return [[key, "is too long for a QR code"]]; }
  const f = full(spec), high = { button: 0.5, round: 0.5, pan: 1 }[f.head]; // higher ones are not round on top any more
  if (high && f.headHeight > f.headWidth * high) return [["headHeight", `must be ${Math.floor(f.headWidth * high * 10) / 10} mm at most for a ${f.head} head of ${f.headWidth} mm`]];
  const bare = f.head === "none", hole = bare && (f.drive ?? "none") !== "none", miss = needs(spec).filter((k) => f[k] === undefined && !(bare && HEAD_ONLY.includes(k)));
  if (bare) for (const k of HEAD_ONLY) if (spec[k] !== undefined && !(k === "drive" ? by(spec) === "thread" || !hole : k === "driveWidth" && hole)) bad.push([k, "is not used without a head"]);
  if (hole && !HOLES.includes(f.drive)) bad.push(["drive", `must be one of ${HOLES.join(", ")} without a head`]);
  if (spec.type === "nut" && spec.nutHeight !== undefined && spec.kind !== "lock") bad.push(["nutHeight", "is only used for a lock nut"]);
  if (bad.length) return bad;
  if (spec.type === "text") return spec.text === undefined && !spec.codeText ? [["text", "is missing"]] : [];
  const key = by(spec), other = key === "thread" ? "diameter" : "thread"; if (spec[other] !== undefined) return [[other, key === "thread" ? "is for wood and drywall screws. Give a thread, or say what the screw is for with use" : "is for metal screws. Give a diameter"]];
  if (pointed(spec) && f.length === undefined) return [["length", "is missing"]];
  const otherDrive = spec.type === "screw" && spec.drive && Object.entries(USES[spec.use ?? "metal"]?.heads[f.head]?.drives ?? {}).find(([d, n]) => d !== spec.drive && n.sizes[key === "thread" ? size(spec.thread) : String(spec.diameter)]);
  const unsized = otherDrive && f.driveWidth === undefined && spec.drive !== "none" && USES[spec.use ?? "metal"].heads[f.head].drives[spec.drive]; if (unsized) miss.push("driveWidth");
  if (unsized) return [["drive", `${DRIVES[spec.drive]} has no size here for ${spec.thread ?? `${spec.diameter} mm`}. Use ${otherDrive[0]}, or give ${some(miss)}`]];
  if (miss.length && !pointed(spec)) return spec[key] === undefined ? [[key, `is missing. Give a ${key}, or ${some(miss)}`]] : [[key, `has no size here for a ${ringName(spec.type, spec.kind)}: ${some(threadsOf(spec.type, spec.kind).map((t) => `M${t}`))}. Or give ${some(miss)}`]];
  if (miss.length) { const norm = key === "thread" && HEADS[f.head] && Object.values(HEADS[f.head].drives)[0].norm;
    return [spec[key] === undefined ? [key, `is missing. Give a ${key}, or ${some(miss)}`] : ["head", `${norm ? `${norm} has no ${spec.thread}` : `has no standard sizes for ${spec.thread ?? `${spec.diameter} mm`}`}. Choose another ${spec.type === "nail" ? "kind" : "head"} or give ${some(miss)}`]]; }
  if (pointed(spec)) {
    if (f.show === "drawing" && f.side === "none" && (bare || f.front === false)) bad.push(["show", "is only the drawing, and both views are left out"]);
    if (hole && f.show !== "text" && f.front !== false) { // 0.45 of steel stays round the corners
      const max = largestEnd(f.drive, f.shank);
      if (f.driveWidth === undefined) bad.push(["driveWidth", `is missing: no size here for a set screw of ${spec.thread ?? `${f.shank} mm`}`]); else if (f.driveWidth > max) bad.push(["driveWidth", `must be ${max} mm at most in a screw of ${f.shank} mm`]);
    }
    if (bare) return bad;
    if (f.headWidth < f.shank) bad.push(["headWidth", `must not be smaller than the shank, ${f.shank} mm`]);
    if (whole(f.head) && f.length < f.headHeight + 0.5) bad.push(["length", `is for the whole ${spec.type} and must be longer than the head`]);
    if (spec.driveWidth !== undefined && f.drive === undefined) bad.push(["drive", `is missing: say which hole driveWidth is for, ${some(Object.keys(DRIVES).filter((d) => d !== "none"))}`]);
    const drive = f.drive ?? "none"; if (drive !== "none" && f.front !== false && f.show !== "text") {
      const max = largestHole(drive, f.headWidth), min = smallestHole(drive);
      if (f.driveWidth === undefined) bad.push(["driveWidth", spec.thread ? `is missing: no standard for this head with ${DRIVES[drive]}` : "is missing"]); else if (f.driveWidth > max) bad.push(["driveWidth", max < min ? `needs a head of at least ${Math.ceil((f.headWidth + (min - max) * 1.2) * 10) / 10} mm for ${DRIVES[drive]}` : `must be ${max} mm at most in a head of ${f.headWidth} mm`]); else if (f.driveWidth < min) bad.push(["driveWidth", `must be ${min} mm at least, or the pin in ${DRIVES[drive]} would not print`]);
    }
  } else if ((f.flats ?? f.outer) < f.hole + 1.2) bad.push(["hole", "leaves less than 0.6 mm of ring"]);
  return bad;
}
/** A label by its part and size, also where the label itself has no room for them: M10x16, button head, hex. */
export function partName(spec) {
  if (spec.type === "text") return `"${codeSays(spec)}"`; const what = describe(spec); return `${autoText(spec)}, ${what[0].toLowerCase()}${what.slice(1)}`;
}
/** Labels of different parts that look the same: Map of label -> another one. drawn = their drawings, in the same order. What is there twice on purpose is no mistake. */
export function lookalikes(labels, drawn) {
  const alike = new Map(), out = new Map();
  labels.forEach((spec, i) => { const l = drawn[i], key = JSON.stringify([l.width, l.height, l.art]); if (alike.has(key)) alike.get(key).push(spec); else alike.set(key, [spec]); });
  for (const group of alike.values()) if (group.length > 1) { const names = group.map(partName), other = names.findIndex((n) => n !== names[0]); if (other > 0) group.forEach((spec, i) => out.set(spec, group[names[i] === names[0] ? other : 0])); }
  return out;
}
const flatOf = (spec) => JSON.stringify(Object.entries({ ...(spec.type === "screw" ? { drive: "none" } : {}), ...full(spec) }).filter(([, v]) => v !== undefined).sort(([x], [y]) => (x < y ? -1 : 1)));
/** What the code on a label says. */
export const codeSays = (spec) => (spec.codeText ?? spec.text ?? autoText(spec)).replace(/\s*\n\s*/g, " ").trim();
export const same = (a, b) => flatOf(a) === flatOf(b);
/** One part in several lengths. fit = the lengths it can have, known = those of them that are in the list, add = the labels to add. anyLines: a label that is drawn as lines counts as the same one as with the automatic view. */
export function inLengths(part, lengths, list, anyLines = false) {
  const flat = (l) => flatOf({ ...l, copies: undefined, ...(anyLines && l.side === "lines" ? { side: undefined } : {}) }), have = new Set(list.map(flat)), all = [...new Set(lengths)].sort((a, b) => a - b).map((length) => ({ ...part, length })).filter((s) => !check(s).length), known = all.filter((s) => have.has(flat(s)));
  return { fit: all.map((s) => s.length), known: known.map((s) => s.length), add: all.filter((s) => !known.includes(s)) };
}
export function autoText(spec) {
  const f = full(spec), t = size(spec.thread), real = t && (spec.type === "washer" ? true : (f.shank ?? f.hole) === SIZES[t].d), name = real ? `M${t}` : String(f.shank ?? f.hole);
  return pointed(spec) ? `${name}x${f.length}` : spec.type === "text" ? "" : spec.type === "insert" ? `${name}x${f.length} insert` : `${name} ${ringName(spec.type, spec.kind)}`;
}
const TYPES = ["screw", "nail", "nut", "washer", "insert", "text"], KINDS = Object.keys(USES), SHOWN = [...Object.keys(HEADS), ...KINDS.flatMap((k) => Object.keys(USES[k].heads ?? {})), ...Object.keys(NAILS)], RINGED = Object.values(RINGS).flatMap(Object.keys);
/** What the list can be sorted by. */
export const ORDERS = { label: "label", type: "type", diameter: "diameter", length: "length" };
/** The same labels in order: "length" from small to large, "-length" from large to small. What is equal stays as it was, what has no size comes last. */
export function sorted(labels, order) {
  const down = order[0] === "-" ? -1 : 1, by = order.slice(down < 0 ? 1 : 0);
  const said = (l) => (l.text ?? (l.type === "text" ? l.codeText : autoText(l))).replace(/\s+/g, " "); if (by === "label") return [...labels].sort((a, b) => said(a).localeCompare(said(b), "en", { numeric: true }) * down);
  const keys = (l) => {
    const f = full(l), words = l.type === "text", wide = words ? Infinity : pointed(l) ? f.shank : SIZES[size(l.thread)]?.d ?? f.hole, long = f.length ?? Infinity, kind = [TYPES.indexOf(l.type), l.type === "screw" ? KINDS.indexOf(l.use ?? "metal") : 0, pointed(l) ? SHOWN.indexOf(f.head) : RINGED.indexOf(f.kind)], tool = Object.keys(DRIVES).indexOf(f.drive);
    return { type: [...kind, wide, tool, long], diameter: [wide, ...kind, tool, long], length: [long, wide, ...kind, tool] }[by];
  };
  return labels.map((l) => [l, keys(l)]).sort(([a, x], [b, y]) => { const i = x.findIndex((v, n) => v !== y[n]); return i >= 0 ? (x[i] < y[i] ? -1 : 1) * (x[i] === Infinity || y[i] === Infinity ? 1 : down) : a.type === "text" ? (a.text ?? a.codeText).localeCompare(b.text ?? b.codeText, "en", { numeric: true }) * down : 0; }).map(([l]) => l);
}
/** Why a text that looks like a part has no drawing. */
function unread(text) {
  const r = text.match(RING), ring = r && ringFrom(r[4]);
  if (ring) { const { type, kind } = ring, name = ringName(type, kind), all = threadsOf(type, kind); return [r[3] ? "Text only: shops write three numbers in different orders. Say which is which, as in insert [thread M3, length 4, outer 5]." : !all.includes(String(+r[1])) ? `No size here for M${+r[1]} ${name}, only for ${all.map((t) => `M${t}`).join(", ")}. Text only, or use custom sizes.` : `Text only. Write it like M${+r[1]} ${name}.`]; }
  if (SET_WORDS.test(text) && /^M\s?\d/i.test(text)) return [/[x×*]\s?\d/.test(text) ? `Set screws are drawn from M2 to M10, with a hex socket or a slot. Text only.` : "No length, so only the text. For a drawing write the length too, as in M3x6 set screw."];
  const m = text.match(/^M\s?(\d+(?:\.\d+)?)(?:\s?[x×*]\s?\d+(?:\.\d+)?(?:\s?mm)?\s*(.*)|\s?(?:nut|washer).*)$/i);
  if (m && !SIZES[+m[1]]) return [`No standard sizes for M${m[1]} here, only for ${THREADS.map((t) => `M${t}`).join(", ")}. Text only, or use custom sizes.`];
  const strange = m?.[2] && plainWords(m[2]).find((w) => !HEAD_WORDS.includes(w) && !DRIVE_WORDS[w] && !["bolt", "hexsocket"].includes(w));
  if (strange) return [`"${strange}" is not a head or tool hole known here. Text only. Known: ${HEAD_WORDS.join(", ")}, ${Object.keys(DRIVE_WORDS).map(spoken).join(", ")}.`];
  const long = text.match(/^M?\s?\d+(?:\.\d+)?\s?[x×*]\s?(\d+(?:\.\d+)?)/i)?.[1]; if (long && (+long < 2 || +long > 200)) return ["Lengths go from 2 to 200 mm here. Text only."];
  if (m && m[2] === "") return [`Socket cap heads start at M1.4. Write the head too, as in ${text.trim()} countersunk.`];
  const din = text.match(/\b(DIN|ISO)[ -]*(\d{2,5})/i); if (m && din) return [`${din[1].toUpperCase()} ${din[2]} is not known here. Write the head, as in ${text.match(/^\S+/)[0]} pan.`];
  const asked = m?.[2] && headFrom(m[2]), /* no m[2]: words after nut or washer */ hole = asked?.drive, fit = asked?.head && Object.keys(HEADS).filter((h) => (hole ? HEADS[h].drives[hole]?.sizes[+m[1]] : Object.values(HEADS[h].drives).some((n) => n.sizes[+m[1]]))); if (fit && !fit.includes(asked.head)) return [fit.length ? `No size here for this head. M${m[1]}${hole ? ` with ${DRIVES[hole]}` : ""}: ${fit.join(", ")}. Text only, or use custom sizes.` : `No size here for M${m[1]} with ${DRIVES[hole]}. Text only, or use custom sizes.`];
  if (m?.[2] && /\b(?:tx? ?\d+|ta ?\d\d|p\d|(?:square|robertson) #?\d+)\b/i.test(m[2])) return ["This tool does not fit this head, or is not known here. Text only. Leave its size out for the usual tool."];
  if (m && !m[2] && !/(?:nut|washer)s?$/i.test(text)) return [`Only the text: there is no drawing for this part. For the plain one write ${text.match(/^M\s?\d+(?:\.\d+)?\s?(?:nut|washer)/i)[0]}.`];
  if (m) return ["No standard sizes for this part. Text only, or use custom sizes."];
  if (/^M\s?\d+(\.\d+)?(\s*[x×*])?(\s+(bolt|screw)s?\b.*)?$/i.test(text)) return ["No length, so only the text. For a drawing write the length too, as in M3x12."];
  const use = text.match(/^\d+(?:\.\d+)?\s?[x×*]\s?\d.*\b(wood|drywall)\b/i)?.[1].toLowerCase();
  if (use) { const odd = plainWords(text.replace(/^\S+(?:\s?[x×*]\s?\S+)?(?:\s?mm\b)?/i, "")).find((w) => w !== use && !USES[use].heads[w] && !DRIVE_WORDS[w]);
    return [odd ? `"${odd}" is not a head or tool hole known here for ${use} screws. Text only.` : "No standard sizes for this part. Text only, or use custom sizes."]; }
  const nail = /^\d+(?:\.\d+)?\s?[x×*]\s?\d.*\bnails?\b/i.test(text) && (/\b(?:drywall|plasterboard)\b/i.test(text) ? "drywall" : /\b(?:clout|roofing|large)\b/i.test(text) ? "clout" : /\blost\b/i.test(text) ? "lost" : "flat");
  if (nail) { const d = Object.keys(NAILS[nail].heads).map(Number); return [`No size here for this nail: ${NAILS[nail].name.toLowerCase()} nails go from ${Math.min(...d)} to ${Math.max(...d)} mm in diameter. Text only, or use custom sizes.`]; }
  if (/^\d+(\.\d+)?\s?[x×*]\s?\d/.test(text)) return ['Text only. For a drawing say what it is: wood, drywall or nail, as in "4x40 wood".'];
  if (new RegExp(`^\\d+(\\.\\d+)?\\s*(mm)?\\s+(${[...HEAD_WORDS, "wood", "drywall", "nail"].join("|")})\\b`, "i").test(text)) return ["The size before it on this line is missing. Text only."];
  if (plainWords(text).length && plainWords(text).every((w) => HEAD_WORDS.includes(w) || DRIVE_WORDS[w])) return ["A head or a tool hole alone, so only the text. Write it with the size, as in M3x12 button."];
  if (/\d.*[ -](nut|insert|washer|bolt|screw|standoff)s?$/i.test(text)) return ["Only the text: there is no drawing for this part."];
  return /\d\s?[x×*]\s?\d|\b(DIN|ISO)\b|#\d|^M ?\d+(\.\d+)? .*(\d|\b(cap|button|pan|countersunk|cheese|hex)\b)/i.test(text) ? ["Not read as a part, so only the text. Write it like M3x12 button, 4x40 wood or M4 nut."] : [];
}
/** What a lock nut looks like from the side: the hexagon is as high as in the norm, or the same part of another height. */
const lockParts = (f, t) => { const n = NUTS.lock.sizes[t], part = n ? n[2] / n[1] : 0.6; return { high: f.nutHeight, body: part * f.nutHeight, collar: Math.max(f.hole + 1, COLLAR * f.flats) }; };
/** The smooth end of an insert, that goes in first. */
const pilotOf = (f, t) => { const n = INSERTS.sizes[t]; return n && n[0] === f.outer ? n[1] : f.outer - 0.6; };
/** Pasted text: accents in one sign with their letter, every kind of space as the usual one. */
const written = (text) => text.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[^\S\n]/g, " ");
/** For drawLabel. realSize = what the list says, for a label that says nothing. */
export function toItem(spec, realSize = true) {
  const item = itemOf(spec); return (spec.realSize ?? realSize) || spec.type === "text" ? item : { ...item, free: spec.type === "nail" ? "nail" : spec.use ?? "metal" };
}
function itemOf(spec) {
  const f = full(spec), text = spec.text === undefined ? autoText(spec) : written(spec.text), base = { kind: spec.type, text, size: size(spec.thread), show: f.show ?? "both", ...(spec.letters ? { letters: spec.letters } : {}), ...(spec.align ? { align: spec.align } : {}), ...(spec.vertical ? { vertical: spec.vertical } : {}), ...(spec.code ? { code: { kind: spec.code, text: codeSays(spec) } } : {}) }; if (f.show === "text") return { ...base, kind: "text" };
  const tip = by(spec) === "diameter"; Object.assign(base, pointed(spec) ? { kind: "screw", length: f.length, side: f.side ?? "auto" } : {}); // tip: pointed
  if (f.head === "none" && (f.drive ?? "none") !== "none") return { ...base, front: f.front, s: { d: f.shank, head: f.shank, height: 0, shape: "none", drive: f.drive, socket: f.driveWidth, tip: false } };
  if (f.head === "none") return { ...base, front: false, s: { d: f.shank, head: f.shank, height: 0, shape: "none", drive: "none", tip } };
  if (pointed(spec)) return { ...base, front: f.front, s: { d: f.shank, head: f.headWidth, height: f.headHeight, shape: spec.type === "nail" && f.head === "drywall" ? "flat" : f.head, drive: f.drive ?? "none", socket: f.driveWidth, tip } };
  if (spec.type === "text") return { ...base, notes: text.includes("\n") ? [] : unread(text) }; // who chose the lines meant a text
  return { ...base, ...(spec.text === undefined && spec.thread ? { short: autoText(spec).split(" ")[0], ...(f.kind ? { brief: autoText(spec).replace(/ \w+$/, ""), ...(f.kind === "spring" ? { drawn: `${spec.thread} washer` } : {}) } : spec.type === "insert" ? { plain: `${spec.thread} insert` } : {}) } : {}), s: { shape: f.kind, hole: f.hole, ...(spec.type === "nut" ? { flats: f.flats } : { outer: f.outer }), ...(f.kind === "lock" ? lockParts(f, size(spec.thread)) : {}), ...(spec.type === "insert" ? { pilot: pilotOf(f, size(spec.thread)) } : {}) }, ...(spec.type === "insert" ? { length: f.length } : {}) };
}
/** realSize = what the list says, for a label that says nothing: a shape only has its own picture, without the views. */
export function describe(spec, realSize = true) {
  if (!(spec.realSize ?? realSize) && spec.type !== "text") { const { side, front, ...rest } = spec; spec = rest; }
  const f = full(spec), hole = (f.drive ?? "none") === "none" || f.front === false ? [] : [`${DRIVES[f.drive].replace("Hex socket", "hex").replace(/^(S|Tria)/, (w) => w.toLowerCase())}${otherBit(spec) ? ` ${otherBit(spec)}` : ""}`], own = spec.type !== "text" && (isCustom(spec) || !spec[by(spec)]) ? ["custom sizes"] : [];
  if (f.show) own.push(`${f.show} only`); if (spec.code) own.push(`${spec.code === "qr" ? "QR code" : "barcode"}${spec.codeText ? ` ${spec.codeText.length > 40 ? `${spec.codeText.slice(0, 39)}…` : spec.codeText}` : ""}`);
  if (!pointed(spec)) return [{ insert: "Heat-set insert", text: "Text" }[spec.type] ?? capital(ringName(spec.type, f.kind)), ...own].join(", ");
  if (!f.show && f.side === "none" && (f.front === false || f.head === "none")) return ["Text only", ...own].join(", ");
  if (spec.type === "nail") return [f.head === "drywall" ? "Drywall nail" : `${NAILS[f.head].name} nail`, ...own].join(", ");
  const set = f.head === "none" && (f.drive ?? "none") !== "none", head = set ? "Set screw" : f.head === "none" ? "No head" : `${SHAPES[f.head]} head`; return [...(tipped(spec) ? [`${USES[spec.use].name} screw`, ...(f.head === usualHead(spec) ? [] : [head.toLowerCase()])] : [head]), ...(f.head === "none" && !set ? [] : hole), ...own].join(", ");
}
const capital = (s) => s[0].toUpperCase() + s.slice(1);
const tipped = (spec) => by(spec) === "diameter";

// ---------- short texts: M3x20, M3x20 button, M4 nut, anything else is plain text
const HEAD_WORDS = ["cap", "button", "pan", "countersunk", "cheese", "hex"], DRIVE_WORDS = { torx: "torx", phillips: "cross", pozidriv: "pozi", slot: "slot", square: "square", combo: "combo", securitytorx: "torxpin", securityhex: "hexpin", triangle: "triangle", triwing: "triwing", pentalobe: "pentalobe", snakeeye: "spanner" };
const spoken = (word) => word.replace("security", "security ").replace("snakeeye", "snake eye").replace("triwing", "tri-wing"); // as it is written in a list
const POINTS = /\b(?:(?:knurled )?cup|flat|cone|dog|oval|half[- ]dog)[- ](?:point|end)(?:ed)?\b/g; // the end of a set screw: one drawing for all
const SAME = [ // other names people use, not for nails: a flat head nail is something else
  ...[["torx", String.raw`(?:torx(?: tx?\d+)?|tx\d*|t\d+)`], ["hex", String.raw`(?:hex(?:agon)?|allen)(?: socket)?`]].map(([to, from]) => [new RegExp(String.raw`\b(?:security|tamper(?:[- ]?(?:proof|resistant))?|pin(?:[- ]in)?)[ -]${from}\b|\b${from}[ -](?:pin|security|tamper(?:[- ]?(?:proof|resistant))?)\b(?: tx?\d+\b)?`, "g"), `security${to}`]), [/\b(hex|torx)pin\b/g, "security$1"],
  [/\b(?:security )?(?:tri[- ]?(?:wing|point)|y[- ]type|y(?:0{1,3}|[1-4]))\b/g, "triwing"], [/\b(?:security )?(?:snake[- ]?eyes?|spanner|pig[- ]?nose|two[- ]?holes?)\b/g, "snakeeye"], [/\b(?:(?:security )?triang(?:le|ular)(?: ta ?\d\d)?|ta ?\d\d)\b/g, "triangle"], [/\b(?:pentalobe?(?: p[256])?|p[256])\b/g, "pentalobe"],
  [/\b(?:ph\d?|phillips|philips|cross) ?[-+\/&]? ?slot(?:ted)?\b|\bslot(?:ted)? ?[-+\/&]? ?(?:ph\d?|phillips|philips|cross)\b|\bcombi(?:nation|ned)?\b/g, "combo"], [/\b(?:pozidrive?|pozi|pz(?: ?\d)?)\b/g, "pozidriv"], [/\b(?:robertson|square)(?: #?[0-3])?(?= |$)/g, "square"],
  [/\bhex(?:agon)? head set ?screws?\b/g, "hex"], [/\b(?:(?:socket|hex|allen) (?:socket )?)?(?:set ?screws?|grub(?: ?screws?)?|headless(?: (?:set )?screws?)?)\b/g, "setscrew"],
  [/\b(button|flat|hex|pan) head (?:socket )?cap(?: screws?)?\b/g, "$1 head"], [/\b(hex(?:agon)? (?:socket|drive|key)|socket hex)\b/g, "hexsocket"],
  [/\b(shcs|socket head cap|socket head|socket cap|socket (?:bolt|screw)s?|cap head|allen)\b/g, "cap"], [/\bbhcs\b/g, "button"], [/\b(fhcs|csk|counter ?sunk|flat head|flat)\b/g, "countersunk"],
  [/\bhex(?:agon)? (?:bolts?|head)\b/g, "hex"], [/\bbolts\b/g, "bolt"], [/\b(philips|cross|ph(?: ?\d{1,3})?)\b/g, "phillips"], [/\b(tx\d*|t\d+)\b/g, "torx"], [/\bslotted\b/g, "slot"], [/\b(heads?|screws?|socket|drive)\b/g, " "],
];
/** Standards by number. DIN only where the sizes are those of the ISO standard, or close to them. */
const NORMS = {
  ISO4762: "cap hex socket", DIN912: "cap hex socket", ISO14579: "cap torx", ISO7380: "button hex socket", ISO10642: "countersunk hex socket", DIN7991: "countersunk hex socket", ISO14581: "countersunk torx",
  ISO7046: "countersunk phillips", ISO2009: "countersunk slot", ISO7045: "pan phillips", ISO14583: "pan torx", ISO1580: "pan slot", ISO1207: "cheese slot", DIN84: "cheese slot", ISO14580: "cheese torx", DIN7984: "cheese hex socket",
  ISO4026: "setscrew", ISO4027: "setscrew", ISO4028: "setscrew", ISO4029: "setscrew", ISO4766: "setscrew slot", DIN551: "setscrew slot", DIN553: "setscrew slot", DIN913: "setscrew", DIN914: "setscrew", DIN915: "setscrew", DIN916: "setscrew",
  DIN97: "wood slot", DIN96: "wood round slot", DIN7996: "wood round phillips", DIN7997: "wood phillips", DIN571: "wood hex",
  ISO4017: "hex head", ISO4014: "hex head", DIN933: "hex head", DIN931: "hex head", ISO4032: "nut", DIN934: "nut", ISO7089: "washer", DIN125: "washer",
  DIN985: "lock nut", /* DIN 982 and ISO 7040 are higher, ISO 10511 is narrower at M10: not these sizes, so they stay text */ DIN562: "square nut", DIN557: "square nut", DIN127: "spring washer",
};
const SET_WORDS = /\b(?:set ?screw|setscrew|grub|headless)/i;
const plainWords = (words) => SAME.reduce((w, [from, to]) => w.replace(from, to), SET_WORDS.test(words) ? words.toLowerCase().replace(POINTS, " ") : words.toLowerCase()).split(/[\s,]+/).filter(Boolean);
/** Head and tool hole from the words after the size, or null when a word is not known. */
function headFrom(words) {
  let head, drive, bolt = false, set = false; const hole = (d) => { if (drive && drive !== d) return false; drive = d; return true; };
  for (const w of plainWords(words)) {
    if (w === "setscrew") set = true; else if (set && w === "hex") { if (!hole("hex")) return null; }
    else if (w === "bolt") bolt = true; // says nothing beside other words: "torx bolt"
    else if (w === "hex" && head && head !== "hex") { if (!hole("hex")) return null; }
    else if (HEAD_WORDS.includes(w)) { if (head && head !== w) return null; head = w; }
    else if (!(w === "hexsocket" ? hole("hex") : DRIVE_WORDS[w] && hole(DRIVE_WORDS[w]))) return null;
  }
  if (set) return head ? null : { head: "none", drive: drive ?? "hex" };
  return { ...(head || (bolt && !drive) ? { head: head ?? "hex" } : {}), ...(drive ? { drive } : {}) };
}
/** The kinds of nuts, washers and inserts by the names people use. The ordinary ones are read further down. */
const RING_WORDS = [
  [/^(?:hex(?:agon)? )?(?:(?:self[- ]?)?lock(?:ing)?[- ]?nut|nyl[oa][ck]k?(?: (?:lock ?)?nut)?|nylon[- ]insert(?:ed)?(?: (?:hex )?(?:self[- ]?)?(?:lock|locking|stop))? ?nut|nylon (?:hex )?(?:self[- ]?)?(?:lock|locking|stop) ?nut|(?:elastic )?stop ?nut|nylstop(?: nut)?)$/, { type: "nut", kind: "lock" }],
  [/^(?:thin |flat )?square ?nut$/, { type: "nut", kind: "square" }],
  [/^(?:spring(?: lock)?|(?:split|helical)(?: (?:spring|lock))*|lock) ?washer$/, { type: "washer", kind: "spring" }],
  [/^(?:brass )?(?:heat[- ]?(?:set|stake|staked|staking)?|hot[- ]?melt|melt[- ]?in|heated)?(?: ?brass)?(?: ?thread(?:ed)?)?(?: brass)? ?insert(?: ?nut)?$/, { type: "insert" }],
];
/** One nut or many: the label says it with the name of the part, so that it follows when the size is changed. */
function ringFrom(words) {
  const w = words.toLowerCase().trim().replace(/\s+/g, " ").replace(/^(nut|washer),? (nyl\S+|lock|square|spring|split)$/, "$2 $1"), one = w.replace(/s$/, ""), found = RING_WORDS.find(([as]) => as.test(w) || as.test(one)); return found && { ...found[1] };
}
/** The same for wood and drywall screws, where hex is the head. */
function pointedFrom(use, words) {
  const out = {}; for (const w of plainWords(words)) { const k = Object.hasOwn(USES[use].heads, w) ? "head" : "drive", v = k === "head" ? w : DRIVE_WORDS[w]; if (w === use) continue; if (!v || (out[k] && out[k] !== v)) return null; out[k] = v; }
  return out;
}
/** The tool that is named by its size, "T8" or "square #1": its width goes to the part where it is not the usual one. Nothing when it is not known or does not fit. */
function withBit(spec, words) {
  const drive = full(spec).drive, m = { torx: /\bt[x]? ?(\d+)\b/i, square: /\b(?:square|robertson) #?(00?|[1-3])(?= |$)/i, pentalobe: /\bp([256])\b/i, triangle: /\bta ?(\d\d)\b/i }[drive?.replace("pin", "")]?.exec(words), width = m && BITS[drive][{ torx: "T", square: "#", pentalobe: "P", triangle: "TA" }[drive.replace("pin", "")] + m[1]];
  if (!m) return spec; const wide = { ...spec, driveWidth: width }; return !width || check(wide).length ? null : otherBit(wide) ? wide : spec;
}
const PIECES = String.raw`(?:pcs|pc|pieces|stk|stück)\.?`, BEFORE = new RegExp(String.raw`^\d+ ?(?:x|×|${PIECES}) (?=M ?\d|\d+(?:\.\d+)?\s?[x×*])`, "i");
const AFTER = new RegExp(String.raw`^(.*(?:\d ?[x×*] ?\d|M ?\d.*(?:nut|washer|insert)s?\b).*?)(?: ?[-–(] ?| )(?:(?:qty|quantity)\.?:? ?\d+|\d+ ?${PIECES}|[x×] ?\d+|\(\d+) ?\)?$`, "i");
/** Whether a line says how many there are. That number is left out. */
export const hasPieces = (text) => text.split(/\r?\n/).some((l) => { const t = l.trim().replace(/\s+/g, " "); return BEFORE.test(t) || AFTER.test(t); }) || leftIn(text) > 0;
let leftOut = 0; // numbers that listSpecs took for how many there are: a nut has no length, and "M3x8, button, 50" are three columns
const leftIn = (text) => { leftOut = 0; listSpecs(text); return leftOut; };
/** Without the marks of a list, numbers of pieces and the pitch of the thread: they are not part of the name. */
function clean(line) {
  return line.normalize("NFC").trim().replace(/\s+/g, " ").replace(/^(?:[-*•]|\d+[.)]) (?=M?\d)/i, "")
    .replace(BEFORE, "").replace(/(\d) ?mm ?([x×*]) ?(?=\d)/i, "$1$2")
    .replace(/^M ?(\d+(?:\.\d+)?) ?[-x×*] ?(?:0\.\d+|1(?:\.\d+)?) ?[x×*] ?(?=\d)/i, "M$1x")
    .replace(AFTER, "$1");
}
/** The size first, then the words: "nut M4", "wood screw 4x40", "DIN 912 M4x20", "M3 20mm". */
function sizeFirst(text) {
  let words = "", t = text.replace(/^\d+ (?=M ?\d)/i, "").replace(/\b((?:DIN|EN|ISO)(?:[ -]*(?:DIN|EN|ISO))*)[ -]*(\d{2,5})(?:-\d)?(?: ?[AB](?= ?M? ?\d| |$))?\b/gi, (all, kind, n) => {
    const known = NORMS[(/ISO/i.test(kind) ? "ISO" : "DIN") + n]; if (!known) return all;
    words = /\b(?:pozi|pz)/i.test(text) ? known.replace("phillips", "pozi") : known; return " "; // these standards give both
  }).replace(/\s+/g, " ").trim().replace(/^M ?(\d+(?:\.\d+)?) (\d+(?:\.\d+)?) ?mm\b/i, "M$1x$2");
  const m = t.match(/^(.*?)[ :,-]*(?<![\w.])(M? ?\d+(?:\.\d+)? ?[x×*] ?\d+(?:\.\d+)?(?: ?mm)?|M ?\d+(?:\.\d+)?)(?= |$) ?(.*)$/i); if (!m) return text;
  let rest = `${m[1]} ${m[3]}`; if (/\b(wood|drywall)\b/i.test(rest)) rest = rest.replace(/\bscrews?\b/gi, "");
  if (/ (nut|washer)$/.test(words)) rest = rest.replace(/\b(?:self|nylon|insert|lock(?:ing)?|nylo[ck]k?|square|spring|split|thin|hex(?:agon)?|nuts?|washers?)\b/gi, ""); // the standard says it all
  return `${m[2].trim()} ${/^(nut|washer)$/.test(words) && new RegExp(`\\b${words}`, "i").test(rest) ? "" : words} ${rest}`.replace(/\s+/g, " ").trim();
}
/** The text as it is, or with its size first when only that can be read as a part. */
const tidy = (line) => { const text = clean(line); if (parse(text).type !== "text") return text; const turned = sizeFirst(text); return parse(turned).type === "text" ? text : turned; };
/** A | in a text starts a new line on the label. */
export const fromText = (line) => { const s = parse(tidy(line)); return s.type === "text" && /[^\s|]\s*\|\s*[^\s|]/.test(s.text) ? { ...s, text: s.text.split("|").map((t) => t.trim()).filter(Boolean).join("\n") } : s; };
const RING = /^M\s?(\d+(?:\.\d+)?)(?:\s?[x×*]\s?(\d+(?:\.\d+)?)(?:\s?mm)?)?(\s?[x×*]\s?\d+(?:\.\d+)?(?:\s?mm)?)?[ -]?([a-z].*)$/i; // M4 lock nut, M3x5.7 insert. Three numbers, M3x5x4 insert, stay text: shops write them in different orders
function parse(text) {
  const r = text.match(RING), ring = r && ringFrom(r[4]);
  if (ring) { const spec = { ...ring, thread: `M${+r[1]}`, ...(r[2] ? { length: +r[2] } : {}) }; return r[3] || check(spec).length ? { type: "text", text } : spec; }
  let m = text.match(/^M\s?(\d+(?:\.\d+)?)\s?[x×*]\s?(\d+(?:\.\d+)?)(?: ?mm)?(?: (.+))?$/i); const plain = text.replace(/\b(?:coach screw|lag (?:screw|bolt))s?\b/i, "wood hex");
  if (m) {
    const words = headFrom(m[3] ?? ""), spec = words && { type: "screw", thread: `M${+m[1]}`, length: +m[2], head: usualHead({ type: "screw", thread: `M${+m[1]}`, ...words }), ...words }, exact = spec && !check(spec).length && withBit(spec, m[3] ?? "");
    return exact || { type: "text", text: `M${+m[1]}x${+m[2]}${m[3] ? ` ${m[3]}` : ""}` };
  }
  m = plain.match(/^(\d+(?:\.\d+)?)\s?[x×*]\s?(\d+(?:\.\d+)?)(?: ?mm)? (?:((?:[^\s,]+,? )*?)(wood|drywall)(?! nail)(?: screws?)?((?:,? [^\s,]+)*)|(?:(flat head|lost head|finishing|large head|clout|drywall) )?(nail)s?)$/i);
  if (m) {
    const [, d, l, first, use, more, kind] = m.map((x) => x?.toLowerCase()), k = { "flat head": "flat", "lost head": "lost", finishing: "lost", "large head": "clout" }[kind] || kind || "flat";
    const words = use && pointedFrom(use, `${first} ${more}`); if (use && !words) return { type: "text", text };
    const spec = use ? { type: "screw", use, diameter: +d, length: +l, ...words } : { type: "nail", diameter: +d, length: +l, head: k };
    return (!check(spec).length && (use ? withBit(spec, `${first} ${more}`) : spec)) || { type: "text", text };
  }
  m = text.match(/^M\s?(\d+(?:\.\d+)?) ?(?:(?:hex|flat|plain) )?(nut|washer)(s?)$/i);
  if (m) { const kind = m[2].toLowerCase(), t = `M${+m[1]}`; return !SIZES[+m[1]]?.[kind === "nut" ? "flats" : "outer"] ? { type: "text", text: `${t} ${kind}${m[3].toLowerCase()}` } : { type: kind, thread: t, ...(m[3] ? { text: `${t} ${kind}s` } : {}) }; }
  return { type: "text", text };
}
/** Cells of a pasted spreadsheet: M3 | 12 | button. A number alone in the first or last cell is a number of pieces. */
function cells(line) {
  if (!line.includes("\t")) return line; const c = line.split("\t").map((x) => x.trim()).filter(Boolean), number = (x) => /^\d+(?:[.,]\d+)?(?: ?mm)?$/i.test(x ?? "");
  if (c.length > 1 && number(c[0]) && /^M ?\d/i.test(c[1])) c.shift();
  if (/^M ?\d+(?:[.,]\d+)?$/i.test(c[0] ?? "") && number(c[1])) c.splice(0, 2, `${c[0]}x${c[1]}`);
  if (c.length > 1 && /\d ?[x×*] ?\d|nut|washer|insert/i.test(c.slice(0, -1).join(" ")) && number(c.at(-1))) c.pop(); return c.join(" ");
}
/** "M3x12,5": read as two lengths, 12 and 5. Whoever writes a comma in 12.5 means one. Gives "12,5", or nothing. */
export const looksDecimal = (text) => text.split(/\r?\n/).map((l) => l.match(/^[^,;]*\d ?[x×*] ?(\d+),(\d)(?![\d,])(?! ?[,x×*])/)).find((m) => m && +m[2] < +m[1])?.slice(1).join(",");
/** Two lines or more with one part and one number, "M3x8, 50", or a number that no length has: likely how many there are, but it is read as a length. A line with more numbers, "M3x8, 10, 12", shows that lengths are meant. */
export function looksCounted(text) {
  const lines = text.split(/\r?\n/), all = lines.map((l) => l.match(/^[^,;]*\d ?[x×*] ?\d[^,;]*[,;]\s*(\d+)[\s,;]*$/)).filter(Boolean), lengths = lines.some((l) => /^[^,;]*\d ?[x×*] ?\d[^,;]*(?:[,;]\s*\d+\s*){2,}/.test(l));
  return all.some((m) => +m[1] > 200 || +m[1] < 2) || (!lengths && all.length > 0 && (all.length > 1 || leftIn(text) > 0));
}
const headOnly = (t) => { const w = plainWords(t); return w.length > 0 && w.every((x) => HEAD_WORDS.includes(x) || DRIVE_WORDS[x] || x === "hexsocket"); };
const NUMBER = String.raw`\d+(?:\.\d+)?`, BARE = new RegExp(String.raw`^(${NUMBER})\s*(?:mm)?$`), LAST = new RegExp(String.raw`^(${NUMBER})\s*(?:mm)?\s+([a-z].*)$`, "i"), SIZE = new RegExp(String.raw`^(M?\s?${NUMBER})\s?[x×*]\s?(${NUMBER})(?:\s?mm)?(?:\s+(.+))?$`, "i");
/** A decimal comma is read as one: 3,5x35 is 3.5x35 and M2,5x10 is M2.5x10. In "6,8,3x20" the 8 is a length. */
const points = (line) => line.replace(/(\bM\s?\d+(?:[.,]\d)?(?:\s?[x×*]\s?|\t))(\d+),(\d)(?![\d,])/gi, (all, before, a, b, at) => ((/^(?:\s?mm)?\s[^,;]*\binserts?\b/i.test(line.slice(at + all.length)) || /\binserts?\b[^,;]*$/i.test(line.slice(0, at))) && Object.values(INSERTS.sizes).some((n) => n[2].includes(+`${a}.${b}`)) ? `${before}${a}.${b}` : all)).replace(/\bM\s?2,5(?=\s?(?:[x×*]|(?:[a-z-]+ ){0,4}(?:lock)?(?:nut|washer|insert|nylo[ck]k?)))/gi, "M2.5").replace(/(^|[\s;]|[^\d\s.,;],)(\d),(\d)(?=\s?[x×*])/g, "$1$2.$3");
const rows = (text) => text.replace(/\r\n?/g, "\n").split("\n");
/** Commas in a line without any part belong to its text: "Bolts, nuts and washers" is one label. */
const plainText = (line) => { const bits = cells(line).split(/[,;]+/).filter((s) => s.trim()).map(tidy); return bits.length > 1 && bits.every((t) => !/^M\s?\d/i.test(t) && !SIZE.test(t) && fromText(t).type === "text"); };
/** One label per comma, semicolon or line.
 *  A number alone, as in "M3x6, 8, 10", is another length of the part before it. Words after the last number, as in "M4x8, 10, 12 countersunk", are for all of them.
 *  What says nothing alone waits for the word: "M2, M3, M4 nut", "3x20, 4x40 wood". */
export function listSpecs(text) {
  const out = [];
  for (const raw of rows(text).flatMap(entries)) {
    const more = extras(raw); if (more) { out.push(...more); continue; }
    const line = points(raw);
    let run = null, waiting = [], ring = false; // ring = the part before is a nut or a washer: a number behind it is no length
    // run = parts of one thickness that follow each other. waiting = [index, text] of what is not a part yet
    const bits = cells(line).split(plainText(line) ? /;+/ : /[,;]+/).filter((s) => s.trim()).map(tidy);
    for (const [n, t] of bits.entries()) {
      if (run && new RegExp(`^\\d+ ?${PIECES}$`, "i").test(t)) continue;
      if (ring && new RegExp(`^\\d+ ?${PIECES}$`, "i").test(t)) continue;
      if (/^\d+$/.test(t) && (ring || (run?.column && n === bits.length - 1) || (run?.spec?.type === "insert" && !INSERTS.sizes[run.spec.thread.slice(1)][2].includes(+t)))) { leftOut++; continue; }
      if (run?.spec && headOnly(t) && (!run.word || headOnly(run.word))) { const word = `${run.word} ${t}`.trim(), now = run.items.map(([, length]) => fromText(`${run.name}x${length} ${word}`)); if (now.every((s) => s.type !== "text")) { run.items.forEach(([i], k) => { out[i] = now[k]; }); run = { ...run, spec: now.at(-1), word, column: true }; continue; } } // "M3x8, button, torx": the words belong to the part
      const bare = t.match(BARE), last = t.match(LAST), part = t.match(SIZE); let spec = null, word = "";
      if (bare && run) { const more = run.spec ? { ...run.spec, length: +bare[1] } : null; spec = more && !check(more).length ? more : null; if (spec || !run.spec) run.items.push([out.length, +bare[1]]); }
      else if (last && run) {
        const of = (length) => fromText(`${run.name}x${length} ${last[2]}`), s = of(+last[1]);
        if (s.type !== "text") { spec = s; word = last[2]; if (!run.word) for (const [i, length] of run.items) out[i] = of(length); run = { ...run, spec: s, word, items: [...run.items, [out.length, +last[1]]] }; }
      } else if (part) { spec = fromText(t); word = part[3] ?? ""; run = { name: part[1], spec: spec.length ? spec : null, word, items: [[out.length, +part[2]]] }; }
      if (!bare && !part && !word) run = null;
      if (!spec) spec = fromText(t);
      ring = spec.type === "nut" || spec.type === "washer" || (spec.type === "insert" && !part) || /^M\s?\d.*\b(?:nut|washer)s?$/i.test(t); const kind = spec.kind || (spec.type === "insert" && !part) ? t.replace(/^M\s?\d+(?:\.\d+)?[ -]?/i, "") : spec.type === "nut" || spec.type === "washer" ? t.match(/(nut|washer)s?$/i)[0] : (spec.use || spec.type === "nail") && (word || part?.[3]);
      if (kind) { for (const [i, name] of waiting) { const s = fromText(`${name} ${kind}`); if (s.type !== "text") out[i] = s; } waiting = []; }
      else if (spec.type === "text" && (/^M\s?\d+(\.\d+)?$/i.test(t) || (part && !part[3]))) waiting.push([out.length, t]);
      else if (spec.type !== "text" && !(bare || last)) waiting = [];
      out.push(spec);
    }
  }
  return out;
}

// ---------- the list as text, to change it by hand
// What words cannot say stands in brackets, with the names of the JSON: M3x20 button [side lines, headWidth 7]. A part without a standard size starts with its type: screw [shank 3.5, ...]
const VALUE = String.raw`"(?:[^"\\]|\\.)*"|[^\s",\[\]]+`, PAIR = String.raw`[a-z]+\s+(?:${VALUE})`, EXTRA = new RegExp(String.raw`^(.*?)\s*\[\s*(${PAIR}(?:\s*,\s*${PAIR})*)\s*\]\s*$`, "i");
const NAMES = new Set(Object.values(KEYS).flatMap(Object.keys)), WORDS = { true: true, false: false };
/** Brackets belong to the entry before them, back to the semicolon: "M8x30 hex; M4 nut [labelWidth 15]" is two lines. In "M3x8; 12 [labelWidth 15]" the 12 is a length and stays with its part. */
function entries(line) {
  const held = [], marks = line.replace(/\[(?:"(?:\\.|[^"\\])*"|[^"\]])*\]/g, (b) => `\u0000${held.push(b) - 1}\u0000`); if (!held.length || !marks.includes(";")) return [line];
  const out = []; let open = false; // open: the entry before has no brackets, so the next one may go on with it
  for (const bit of marks.split(";")) { const own = /\u0000/.test(bit); if (open && (!own || /^\s*\d+(?:\.\d+)?\s*(?:mm)?\s*\u0000/.test(bit))) out[out.length - 1] += `;${bit}`; else out.push(bit); open = !own; }
  return out.map((bit) => bit.replace(/\u0000(\d+)\u0000/g, (_, i) => held[i]));
}
function extras(line) {
  const at = line.search(/\[(?:"(?:\\.|[^"\\])*"|[^"\]])*\]\s*$/); if (at >= 0) line = line.slice(0, at) + line.slice(at).replace(/"(?:\\.|[^"\\])*"|([[,])\s*(?:code\s+)?(qr|barcode)\s*(?=[,\]])/gi, (all, before, kind) => (kind ? `${before}code ${kind.toLowerCase()}` : all)); // [qr] is enough
  const m = line.match(EXTRA); if (!m) return null;
  let more; try { more = Object.fromEntries([...m[2].matchAll(new RegExp(String.raw`([a-z]+)\s+(${VALUE})`, "gi"))].map(([, k, v]) => [k, v[0] === '"' ? JSON.parse(v) : WORDS[v] ?? (/^\d*\.?\d+$/.test(v) ? +v : v)])); } catch { return null; } // a lone \ between quotes
  if (!Object.keys(more).some((k) => NAMES.has(k))) return null; // brackets in an ordinary text
  const kind = m[1].trim().toLowerCase(); return Object.hasOwn(KEYS, kind) ? [{ type: kind, ...more }] : listSpecs(m[1]).map((s) => ({ ...s, ...more }));
}
const bracket = (list) => (list.length ? ` [${list.map(([k, v]) => `${k} ${typeof v === "string" && (!/^[a-z]\w*$/i.test(v) || v in WORDS) ? JSON.stringify(v) : v}`).join(", ")}]` : "");
/** One label as a line that listSpecs reads as the same label. */
export function toLine(spec) {
  const f = full(spec), word = spoken(Object.keys(DRIVE_WORDS).find((w) => DRIVE_WORDS[w] === f.drive) ?? "") || (f.drive === "hex" ? "hex socket" : "");
  const bit = otherBit(spec), exact = bit && !bit.endsWith("mm") ? [`${word} ${bit}`] : [];
  const start = spec.type === "nut" || spec.type === "washer" ? `${spec.thread} ${ringName(spec.type, spec.kind)}` : spec.type === "insert" ? `${spec.thread}x${f.length} insert` : `${spec.thread ?? spec.diameter}x${spec.length}`, nail = { flat: "nail", lost: "lost head nail", clout: "clout nail", drywall: "drywall nail" }[f.head];
  const heads = f.head === "cap" ? "" : ` ${f.head}`, names = { screw: tipped(spec) ? ["", ` ${f.head}`].flatMap((h) => [` ${spec.use}${h}`, ` ${spec.use}${h} ${word}`, ...exact.map((w) => ` ${spec.use}${h} ${w}`)]) : f.head === "none" && word ? [" set screw", ` set screw ${word}`] : [heads, `${heads} ${word}`, ...exact.map((w) => `${heads} ${w}`)], nail: [` ${nail}`], nut: [""], washer: [""], insert: [""] }[spec.type] ?? [];
  const keys = Object.keys(KEYS[spec.type]); let best = null;
  for (const text of [...(spec.text?.trim() ? [spec.text.replaceAll("\n", " | ")] : []), ...names.map((n) => (start + n).trim())]) {
    const read = listSpecs(text); if (read.length !== 1 || read[0].type !== spec.type) continue;
    const g = full(read[0]), line = text + bracket(keys.filter((k) => f[k] !== undefined && f[k] !== g[k]).map((k) => [k, f[k]])), again = readJson(line);
    if (!again.errors.length && again.labels.length === 1 && same(again.labels[0], spec) && (!best || line.length < best.length)) best = line;
  }
  return best ?? spec.type + bracket(keys.filter((k) => spec[k] !== undefined).map((k) => [k, spec[k]]));
}
/** Labels that take the scale of their list with them, for lines that leave it. */
export const scaled = (labels, size) => (size.realSize === false ? labels.map((l) => (l.type === "text" || l.realSize !== undefined ? l : { ...l, realSize: false })) : labels);
/** The whole list, one label per line. JSON where a line would not be read as the same label. */
export function writeList(labels, size) {
  const text = labels.map(toLine).join("\n"), read = readJson(text); return !read.errors.length && read.labels.length === labels.length && read.labels.every((l, i) => same(l, labels[i])) ? text : writeJson(labels, size);
}

// ---------- JSON
// The label itself, for every label without a size of its own: { height, width, clip: { thickness, grooveDepth, grooveHeight, grooveFromBack } }
export const CLIP_KEYS = { thickness: mm(0.8, 4, "of the whole label"), grooveDepth: mm(0, 0.6, "how far the groove goes in, 0 = a smooth edge without a groove"), grooveHeight: mm(0.2, 3, "height of the groove, across the thickness of the label"), grooveFromBack: mm(0.2, 3, "from the back of the label to the groove") };
const within = (v, r) => (typeof v === "number" && v >= r.min - 1e-9 && v <= r.max + 1e-9 ? "" : `must be a number from ${r.min} to ${r.max}, in mm`);
export const usualSize = () => ({ height: 11, width: LABEL.width, clip: { ...CLIP } });
export const usualClip = (clip) => Object.keys(CLIP).every((k) => clip[k] === CLIP[k]);
/** What is wrong with the size of the label: [[key, message], ...]. */
export function checkSize({ height, width, clip, margin, realSize }) {
  const bad = [["labelHeight", within(height, HEIGHT)], ["labelWidth", within(width, WIDTH)], ["margin", margin === undefined ? "" : within(margin, MARGIN)], ["realSize", [undefined, true, false].includes(realSize) ? "" : "must be true or false"], ...Object.entries(CLIP_KEYS).map(([k, r]) => [k, within(clip[k], r)])].filter(([, m]) => m); if (bad.length) return bad;
  const least = clip.grooveFromBack + clip.grooveHeight + LABEL.inlay; return clip.grooveDepth && clip.thickness < least - 1e-9 ? [["thickness", `must be ${Math.round(least * 100) / 100} mm or more: the groove needs ${LABEL.inlay} mm in front of it for the writing`]] : [];
}
/** Reads the JSON box: a list of labels, { labelHeight, labelWidth, realSize, clip, labels }, or a plain list of texts. */
export function readJson(source) {
  const errors = []; let text = source.trim(), data; if (!/^[[{]/.test(text)) text = (text.match(/^[ \t]*```\w*\s*([\s\S]*?)```/m)?.[1] ?? text).trim(); // an answer of an AI agent often has marks or words around the JSON
  if (!text) return { labels: [], errors };
  const start = text.search(/^[ \t]*[[{]\s*["[{]|[[{]\s*\{?\s*"(?:labels|type|label(?:Height|Width)|margin|realSize|clip)"/m); // brackets inside an ordinary line are text
  if (!/^[[{]/.test(text) && start >= 0) { const end = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]")); if (end < start) return { labels: [], errors: ["The JSON is not complete: its end is missing."] }; text = text.slice(start, end + 1).trim(); }
  if (!/^[[{]/.test(text)) { const lines = rows(text.replace(/^\s*"(.*)",?\s*$/gm, "$1")), labels = lines.flatMap((row, i) => listSpecs(row).map((l) => { check(l).forEach(([k, m]) => errors.push(`${lines.length > 1 ? `Line ${i + 1}: ` : ""}${l.text === undefined || k !== "text" ? `${l.type[0].toUpperCase()}${l.type.slice(1)}${l.length ? ` of ${l.length} mm` : ""}: ${k}` : `"${String(l.text).slice(0, 24)}…"`} ${m}`)); return l; })); return { labels, errors }; }
  try { data = JSON.parse(text); } catch (e) { return { labels: [], errors: [`Not valid JSON, or its end is missing: ${e.message}`] }; }
  if (data.type && !data.labels) data = [data]; // one label alone
  let size; const list = Array.isArray(data) ? data : data?.labels;
  if (!Array.isArray(data)) {
    for (const k of Object.keys(data)) if (!["labelHeight", "labelWidth", "margin", "realSize", "clip", "labels"].includes(k)) errors.push(`${k}: is not known. Known: labelHeight, labelWidth, margin, realSize, clip, labels`);
    const u = usualSize(), { labelHeight = u.height, labelWidth = u.width, clip = {} } = data, plain = clip && typeof clip === "object" && !Array.isArray(clip); if (!plain) errors.push(`clip: must be an object with ${Object.keys(CLIP).join(", ")}`);
    for (const k of plain ? Object.keys(clip) : []) if (!Object.hasOwn(CLIP, k)) errors.push(`clip.${k}: is not known. Known: ${Object.keys(CLIP).join(", ")}`);
    const asked = { height: labelHeight, width: labelWidth, clip: Object.fromEntries(Object.keys(CLIP).map((k) => [k, plain && clip[k] !== undefined ? clip[k] : CLIP[k]])), ...(data.margin === undefined ? {} : { margin: data.margin }), ...(data.realSize === undefined || data.realSize === true ? {} : { realSize: data.realSize }) }, bad = checkSize(asked); for (const [k, m] of bad) errors.push(`${k.startsWith("label") || k === "margin" || k === "realSize" ? k : `clip.${k}`}: ${m}`);
    if (!bad.length && plain && (data.labelHeight ?? data.labelWidth ?? data.margin ?? data.realSize ?? data.clip) !== undefined) size = asked;
  }
  if (!Array.isArray(list)) return { labels: [], errors: [...errors, "labels: must be a list"] };
  const labels = list.map((l, i) => { const spec = typeof l === "string" && l.trim() ? fromText(l) : l; for (const [k, m] of check(spec)) errors.push(`labels[${i}]${k && `.${k}`}: ${m}`); return spec; });
  return { labels, size, errors };
}
// ---------- a link with a list: #list=M3x12%0AM4+nut&width=78&sort=-length&view=list. Everything behind the list may be left out
const SETTING = /(?:&(?:width|height|margin|realSize|clip|sort|view)=[^&]*)+$/;
export function writeLink(labels, size, { sort, view } = {}) {
  const text = writeList(labels, size), clip = Object.keys(CLIP).map((k) => size.clip[k]), set = [["width", size.width], ...(size.height === 11 ? [] : [["height", size.height]]), ...(size.margin ? [["margin", size.margin]] : []), ...(size.realSize === false ? [["realSize", false]] : []), ...(usualClip(size.clip) ? [] : [["clip", clip.join()]]), ...(sort ? [["sort", sort]] : []), ...(view ? [["view", view]] : [])];
  return encodeURIComponent(text).replace(/%20/g, "+").replace(/%2C/g, ",") + set.map(([k, v]) => `&${k}=${v}`).join("");
}
/** { text, set }: set.size, set.sort (null = not sorted) and set.view, only what the link says. A wrong setting is left out and named in set.wrong. A link that gives a width comes with all of its settings: without sort it is not sorted. */
export function readLink(hash) {
  const tail = hash.match(SETTING)?.[0] ?? "", get = new URLSearchParams(tail), set = {}; let text = ""; try { text = decodeURIComponent(hash.slice(0, hash.length - tail.length).replace(/\+/g, " ")); } catch { /* cut or broken */ }
  if (get.has("width") || get.has("height") || get.has("margin") || get.has("realSize") || get.has("clip")) {
    const u = usualSize(), n = (get.get("clip") ?? "").split(",").map(Number), size = { height: +(get.get("height") ?? u.height), width: +(get.get("width") ?? u.width), clip: get.has("clip") ? Object.fromEntries(Object.keys(CLIP).map((k, i) => [k, n[i]])) : u.clip, ...(get.has("margin") ? { margin: +get.get("margin") } : {}), ...(get.get("realSize") === "false" ? { realSize: false } : {}) };
    const wrong = [...new Set([...checkSize(size).map(([k]) => ({ labelHeight: "height", labelWidth: "width", margin: "margin" })[k] ?? "clip"), ...(["true", "false", null].includes(get.get("realSize")) ? [] : ["realSize"])])]; // only what is wrong is left out
    for (const k of wrong) if (k === "margin") delete size.margin; else if (k !== "realSize") size[k] = u[k]; if (wrong.length) set.wrong = wrong; if (["width", "height", "margin", "realSize", "clip"].some((k) => get.has(k) && !wrong.includes(k))) set.size = size;
    if (set.size && !get.has("sort")) set.sort = null;
  }
  const sort = get.get("sort"), view = get.get("view"); if (sort !== null && Object.hasOwn(ORDERS, sort.replace(/^-/, ""))) set.sort = sort; if (["grid", "list"].includes(view)) set.view = view; return { text, set };
}

const entry = (l) => `{ ${Object.entries(l).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(", ")} }`;
/** Width, real size and clip are written only where they are not the usual ones. */
export const writeJson = (labels, { height, width, clip, margin, realSize } = usualSize()) => `{\n  "labelHeight": ${height},${width === LABEL.width ? "" : `\n  "labelWidth": ${width},`}${margin ? `\n  "margin": ${margin},` : ""}${realSize === false ? `\n  "realSize": false,` : ""}${usualClip(clip) ? "" : `\n  "clip": ${entry(clip)},`}\n  "labels": [${labels.map((l) => `\n    ${entry(l)}`).join(",")}\n  ]\n}`;

/** The same rules as check(), as text for an agent. */
export function agentGuide() { return ["Write JSON for a page that makes labels for screws, nails, nuts, washers and heat-set inserts, drawn at real size.", "Answer with JSON only:", ...format()].join("\n"); }
const PAGE = "https://samhardi.github.io/normtag/";
/** The guide as a page of its own, site/llms.txt, for an agent that opens the site itself. Written by tools/build_guide.mjs. */
export function agentPage() {
  const link = (list) => `${PAGE}#list=${encodeURIComponent(list)}`;
  return `# NormTag

> Makes labels for screws, nails, nuts, washers, heat-set inserts or plain text, with the part drawn at its real size. They can be printed in 3D for Gridfinity bins (3MF in two colours, or STL), on paper (PDF, A4 or Letter) or with a label maker (PNG). Everything happens in the browser: there is no server, no account and no API to call.

## Give a person their labels: a link

Put the list behind #list= and give the person the link. The page opens with the labels made, the person looks at them and presses "Export". This needs no browser on your side.

${link("M3x12 button; M4x16, 20 countersunk; M4 nut; 4x40 wood; Spare parts")}

- The list is encoded as in encodeURIComponent. Between labels: a semicolon or a new line (%0A).
- For bins that are 2 units wide put &width=78 behind the list (3 units 120, 4 units 162):

${link("M3x12 button; 4x40 wood pozidriv; M4 nut; Zip ties")}&width=78&sort=type&view=list

- Settings behind the list, each may be left out: width, height and margin of the labels in mm, realSize=false for shape only (see below), sort (${Object.keys(ORDERS).join(", ")}, with - in front of it for the other way round), view (grid or list). The person can change them.
- The list may be JSON as well, see below.

- The list of the link takes the place of the list that the person had on the page. Undo brings it back.
- What stands behind # is not sent to any server.

## In a browser

1. Open ${PAGE} and press the tab "Edit as a list".
2. Fill the box "Your labels, one per line", with lines or with JSON. It takes the place of what was there. The labels are made at once.
3. Read the text under the box: what was not understood and what had no room. The number of labels is the heading of the list. A front view that shows only the tool hole, or is left out, is not named there: the pictures show it, and the command below prints it. With a mistake in JSON the list does not change.
4. Press "Export" at the top. Choose 3D printer (3MF or STL), Paper (PDF) or Label maker (PNG), and which labels. Then press "Download". The message at the bottom names the file.

## In a program

Node 20 or later, nothing to install:

    git clone https://github.com/SamHardi/normtag && cd normtag
    node tests/make.mjs labels "M3x12 button; M4 nut"

This writes labels.3mf, and labels.zip with the STL files. PDF and PNG come from the page only. It prints how each entry was read, and what had no room: a way to check a list before you hand it over. The second argument may be JSON.

## The list as text

    M3x12                       socket cap head, hex socket
    M3x6, 8, 10 button          three labels
    M4x16 countersunk torx
    M3x10 button security torx
    M4x12 pan pozidriv
    M3x8 security hex           also slot, square, combo (Phillips + slot)
    4x40 wood                   countersunk, Torx
    4x40 wood round slot        also phillips, pozidriv, square
    6x60 coach screw            also lag screw, lag bolt
    3.5x35 drywall
    2.5x50 nail
    M3x6 set screw              no head, hex socket. Also grub screw, set screw slot
    M4 nut
    M4 lock nut                 with a nylon ring. Also nyloc nut
    M3 square nut
    M5 washer
    M4 spring washer            split. Also split lock washer
    M3 insert                   heat-set, the usual length, or M3x4 insert
    Spare parts                 anything else is written as it is
    Salt | fine [letters 3]     a | starts a new line, 6 lines at most. On a label of 11 mm two lines need low letters
    Router [letters 4]          capitals of 4 mm, for paper and tape
    M3x12 [copies 4]            four times in the file
    M8x40 hex [realSize false]  shape only, not to scale
    M3x12 [qr]                  with a QR code that says M3x12
    M3x12 [barcode, codeText "WS-10416", labelWidth 78]
    Router [qr, codeText "https://example.com/r"]

- Heads: cap (socket head, used when no head is named), button, pan, countersunk, cheese, hex, or set screw for none. Threads M1 to M10.
- Tool holes by name: torx, phillips, pozidriv, slot, square, combo, security hex, security torx, tri-wing, triangle, pentalobe, snake eye. By eye are the sizes of the last four, of Phillips below M1.6 and of Torx up to M1.6.
- If no head is named, a machine screw gets a socket cap head, or a pan head for a tool hole that no socket cap head has. If the person did not say which head, ask, or tell them what you chose. In "M3x8, M3x12 button" the first one is a socket cap: write the head with every full size.
- Another tool than the usual one: M3x8 pan torx T8, M4x10 pan square #1, M2x4 pan pentalobe P2, M3x8 pan triangle TA20. For hex: M3x8 pan hex socket [driveWidth 1.5]. A tool that does not fit the head gives only text. The number of a PH or PZ tool changes nothing: it fits holes of several widths.
- A part that is not known here, such as a carriage bolt, an M12 or #8 screw, a wing nut or a toothed washer, becomes a label with only its text. Tell the person. If they can measure it, give its sizes in JSON.
- There is no standard for heat-set inserts: a thread gives the sizes of ruthex and CNC Kitchen. Lengths: ${Object.entries(INSERTS.sizes).map(([t, n]) => `M${t} ${n[2].join(", ")}`).join("; ")}, the first one if none is named. For another make ask for the outer diameter and the length, and give them in JSON.
- What words cannot say stands in brackets, with the keys of the JSON: M3x20 button [side lines], screw [length 14, shank 3.5, headWidth 7, headHeight 2.5, head pan, text "Hinge"]. The page writes such lines itself.
- How many screws there are says nothing about the labels: one entry is one label. For the same label several times: [copies 4].
- Shape only: a big screw has no room on a label of 11 mm at its real size. &realSize=false in the link draws every part large and clear, not to scale, with the tool hole in its head. [realSize false] does it for one label. The default is real size: a part can be laid on its label to compare. Tell the person when you choose shape only.
- For bins wider than one unit: &width=78 in the link, or M3x12 [labelWidth 78] for one label.

## The list as JSON

${format().join("\n")}

## Print

- 3D printer: Bambu Studio or OrcaSlicer, filament 1 is the label, filament 2 the writing. Front face down, no supports. The bins need a slot for Cullenect labels.
- Paper: print the PDF at 100 %, not "fit to page". The line at its foot must be 50 mm long.
- Label maker: tape of 12 mm prints about 9 mm of its height, so put &height=9 behind the list (tape of 18 mm: 15, 24 mm: 18). &width= is then the length, from 15 to 170.
`;
}
function format() {
  const lines = [writeJson([...EXAMPLE, { type: "screw", use: "wood", diameter: 4, length: 30, drive: "torx" }, { type: "nail", diameter: 2.5, length: 25, head: "flat", side: "length" }, { type: "nut", thread: "M4" }, { type: "screw", length: 16, head: "pan", shank: 3.5, headWidth: 7, headHeight: 2.6, drive: "torx", driveWidth: 3.35, text: "Hinge" }, { type: "text", text: "Spare parts" }]), "",
    `labelHeight: 11 for bins made for Cullenect labels, 9, 15 or 18 for tape of 12, 18 or 24 mm in a label maker, ${HEIGHT.min} to ${HEIGHT.max} for others. labelWidth: 36 for a Gridfinity bin of 1 unit, 42 x units - 6 for others (15 for half a unit, 57 for 1.5 units, 78, 99, 120, 141, 162), ${WIDTH.min} to ${WIDTH.max}. Both are for the whole list; a label for another bin can have its own labelWidth and labelHeight. Leave both out to keep the size chosen on the page. If only one is given, the other is 11 or 36. margin: white all round the drawing, ${MARGIN.min} to ${MARGIN.max}, for the whole list. Leave it out for bins: their labels need every bit of room. realSize: false draws every part as its shape only, not to scale; a label can have its own realSize. Leave it out for real size. clip: the edge that holds in the bin, leave it out unless the bins are not made for Cullenect labels. Its keys: ${Object.entries(CLIP_KEYS).map(([k, r]) => `${k} (${r.about}, ${r.min} to ${r.max}, usual ${CLIP[k]})`).join(", ")}. One entry in labels per label. All sizes are numbers in mm.`, "A text such as \"M3x20\", \"M3x20 button\", \"M3x20 pan torx\", \"4x40 wood\", \"3.5x35 drywall\", \"2.5x50 nail\", \"2x40 lost head nail\", \"M4 nut\", \"M4 lock nut\", \"M3x6 set screw\", \"M3 insert\" or \"M5 washer\" may stand for an object. cross is Phillips, pozi Pozidriv, combo a cross and a slot in one, square Robertson. hexpin and torxpin have a pin in the middle, against theft.",
    "Leave side out unless a certain drawing is asked for: then a part that has no room is drawn as lines, and the page says so.",
    "Give a thread or a diameter for standard parts. Add sizes only for parts that are not standard. Never guess a size: ask for it.", ""];
  const key = (k, r) => `  ${k}: ${r.about}${r.list ? `. One of ${r.list.join(", ")}` : r.max ? `. ${r.min} to ${r.max}` : ""}`, shared = { ...PICTURES, ...TEXT };
  for (const [type, keys] of Object.entries(KEYS)) { lines.push(`type "${type}"`, ...Object.entries(keys).filter(([k]) => !SIZED[k] && (type === "text" || !shared[k])).map(([k, r]) => key(k, r))); if (type !== "text") lines.push(`  needed: ${pointed({ type }) ? "length, and " : ""}${{ screw: "thread (metal) or diameter (wood, drywall)", nail: "diameter" }[type] || "thread"} or ${NEEDS[type].join(" + ")}${type === "nut" ? ", for a lock nut nutHeight too" : ""}`); }
  lines.push("also for screw and nail", ...Object.entries(PICTURES).map(([k, r]) => key(k, r)), "also for every type but text", ...Object.entries(TEXT).map(([k, r]) => key(k, r)), "also for every type", ...Object.entries(SIZED).map(([k, r]) => key(k, r)), "", "Heads, the tool holes (drive) that each can have, and the sizes. The first one is used when drive is left out:");
  for (const [use, u] of Object.entries(USES)) for (const [k, h] of Object.entries(u.heads)) {
    const by = {}; for (const [d, n] of Object.entries(h.drives)) { const l = Object.keys(n.sizes).sort((a, b) => a - b).map((t) => (use === "metal" ? `M${t}` : t)); (by[l.join(" ")] ??= []).push(d); }
    lines.push(`  ${use} ${k}: ${Object.entries(by).map(([l, d]) => `${d.join(", ")} (${l})`).join("; ")}`);
  }
  for (const [k, n] of Object.entries(NAILS)) { const l = Object.keys(n.heads).map(Number); lines.push(`  nail ${k}: no tool hole, every diameter from ${Math.min(...l)} to ${Math.max(...l)}`); }
  lines.push(`  screw none: ${Object.entries(SET).map(([d, n]) => `${d} (${Object.keys(n.sizes).sort((a, b) => a - b).map((t) => `M${t}`).join(" ")})`).join("; ")}; none, a plain rod: every thread or diameter. With own sizes only shank is needed, and driveWidth for a drive`);
  lines.push("Kinds of nuts and washers (kind), and the sizes:", ...Object.entries(RINGS).flatMap(([type, all]) => Object.keys(all).map((k) => `  ${type} ${k}: ${threadsOf(type, k).map((t) => `M${t}`).join(" ")}`)));
  lines.push("Tools and the driveWidth of their holes, for another tool than the usual one:", ...Object.entries(BITS).filter(([d]) => !d.endsWith("pin")).map(([d, b]) => `  ${d}${BITS[`${d}pin`] ? `, ${d}pin` : ""}: ${Object.entries(b).map(([n, w]) => (n.endsWith("mm") ? w : `${n} ${w}`)).join(", ")}`));
  return lines;
}
