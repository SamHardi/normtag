// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// What a label is asked to be. One description for the form, the JSON box and the tests:
//   { type: "screw", thread: "M3", length: 20, head: "button" }, sizes in mm may be added to replace those of the norm.
import { SIZES, HEADS, USES, SHAPES, NAILS, DRIVES, THREADS, nailHead } from "./fasteners.js";
import { HEIGHT, WIDTH, LABEL, CLIP, whole } from "./label.js";
import { GLYPHS } from "./font.js";

export const EXAMPLE = [{ type: "screw", thread: "M3", length: 20, head: "cap" }];
const mm = (min, max, about) => ({ min, max, about });
export const SIDES = { auto: "Automatic", shape: "Full shape", outline: "Head + lines", lines: "Lines", length: "Length only", width: "Width only", none: "None" };
const PICTURES = { side: { about: "seen from the side: auto = the whole part, or lines where it has no room, shape = always the whole part, cut where it has no room, outline = the head as an outline with a line as long as the shank and a stroke as high as it is thick, lines = a thin line as long as the part, that starts with a standing line as high as the shank is thick, length = a thin line as long as the part, width = a line as high as the shank is thick, none = left out. Left out: auto", list: Object.keys(SIDES), also: [true, false] }, front: { about: "the head from the front: true = the head with its tool hole, \"hole\" = only the tool hole, which needs less room, false = left out. Left out: true, and only the tool hole where the head has no room", list: [true, false, "hole"] } };
const TEXT = { show: { about: "what is on the label: both = the text and the drawing, text = the text alone, drawing = the drawing alone. Left out: both", list: ["both", "text", "drawing"] }, text: { about: "what the label says. Left out: written for you, such as M3x20" } };
export const KEYS = {
  screw: { use: { about: "what the screw is for, metal if left out. wood and drywall screws have a pointed tip and go by diameter, not by thread", list: Object.keys(USES) }, thread: { about: "for metal: sets every size from the norm", list: THREADS.map((t) => `M${t}`) }, diameter: mm(1, 8, "for wood and drywall: sets every size"), length: mm(2, 200, "under the head to the tip, for a countersunk or bugle head the whole screw"), head: { about: "shape of the head. Left out: cap for metal, countersunk for wood, bugle for drywall. none = a rod or a screw without a head", list: [...Object.keys(SHAPES), "none"] },
    shank: mm(1, 8, "diameter of the shank"), headWidth: mm(2, 18, "diameter of the head, for a hex head across flats"), headHeight: mm(0.5, 12, "height of the head"), drive: { about: "hole for the tool, none = a head without a hole. Left out: the usual one for this head. With own sizes it is needed as soon as there is a driveWidth", list: Object.keys(DRIVES) }, driveWidth: mm(0.5, 12, "width of that hole, for a slot its thickness"),
    ...PICTURES, ...TEXT },
  nail: { diameter: mm(1, 8, "sets every size from the norm"), length: mm(2, 200, "the whole nail with its head"), head: { about: `kind of nail, flat if left out. ${Object.entries(NAILS).map(([k, n]) => `${k} = ${k === "drywall" ? "" : `${n.name.toLowerCase()} `}${n.note}`).join(". ")}`, list: Object.keys(NAILS) },
    shank: mm(1, 8, "diameter of the nail, when it has its own sizes"), headWidth: mm(1, 18, "diameter of the head"), headHeight: mm(0.5, 12, "height of the head"), ...PICTURES, ...TEXT },
  nut: { thread: { about: "sets every size from the norm", list: THREADS.map((t) => `M${t}`) }, flats: mm(2, 18, "width across flats"), hole: mm(1, 14, "diameter of the hole"), ...TEXT },
  washer: { thread: { about: "sets every size from the norm", list: THREADS.map((t) => `M${t}`) }, outer: mm(2, 18, "outer diameter"), hole: mm(1, 14, "diameter of the hole"), ...TEXT },
  text: { text: { about: "what the label says" } },
};
const HEAD_ONLY = ["headWidth", "headHeight", "drive", "driveWidth"];
const NEEDS = { screw: ["shank", "headWidth", "headHeight"], nail: ["shank", "headWidth", "headHeight"], nut: ["flats", "hole"], washer: ["outer", "hole"], text: [] };
const size = (thread) => String(thread || "").replace(/^M/i, "");

/** Which key names the size: a metal screw goes by thread, a nail or a wood screw by diameter. */
export const by = ({ type, use = "metal" }) => (type === "nail" || (type === "screw" && use !== "metal") ? "diameter" : "thread");
export const usualHead = ({ type, use = "metal" }) => (type === "nail" ? "flat" : Object.keys(USES[use]?.heads || HEADS)[0]);
/** Sizes from the norm for this thread and head, or {} when the norm has none. */
export function standard(spec) {
  const { type, diameter: d, drive } = spec, head = spec.head ?? usualHead(spec), t = by(spec) === "thread" ? size(spec.thread) : String(d), s = by(spec) === "thread" ? SIZES[t] : d && { d }; if (!s) return {};
  if (type === "nail") { const h = nailHead(head, d); return h ? { shank: d, headWidth: h[0], headHeight: h[1] } : {}; }
  if (type === "nut") return { flats: s.flats, hole: s.d };
  if (type === "washer") return { outer: s.outer, hole: s.hole };
  if (type === "screw" && head === "none") return { shank: s.d };
  const table = USES[spec.use ?? "metal"]?.heads[head]; if (type !== "screw" || !table) return {}; const { drives } = table, usual = Object.keys(drives)[0], known = drives[drive] ? drive : Object.keys(drives).find((d) => drives[d].sizes[t]) ?? usual, h = drives[known].sizes[t]; if (!h) return {};
  return { shank: s.d, headWidth: h[0], headHeight: h[1], drive: known, ...(h[2] && (!drive || known === drive) ? { driveWidth: h[2] } : {}) }; // a tool hole the norm does not know: the head is known, its hole is not
}
const pointed = (spec) => spec.type === "screw" || spec.type === "nail"; // seen from the side
export const full = (spec) => ({ ...(pointed(spec) ? { head: usualHead(spec) } : {}), ...standard(spec), ...spec, ...(spec.show === "both" ? { show: undefined } : {}), ...(pointed(spec) ? { side: spec.side === false ? "none" : spec.side === true || spec.side === "auto" ? undefined : spec.side } : {}) });
export const isCustom = (spec) => { const s = standard(spec); return Object.keys(KEYS[spec.type]).some((k) => !["use", "thread", "diameter", "length", "head", "text", "side", "front", "show"].includes(k) && spec[k] !== undefined && spec[k] !== s[k]); };

/** What is wrong with a description: [[key, message], ...]. Empty = fine. */
export function check(spec) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) return [["", "must be an object or a text such as \"M3x20\""]];
  const keys = Object.hasOwn(KEYS, spec.type) && KEYS[spec.type], bad = [], some = (l) => l.join(", "); if (!keys) return [["type", `must be one of ${some(Object.keys(KEYS))}`]];
  for (const [k, v] of Object.entries(spec)) {
    if (k === "type") continue; const rule = Object.hasOwn(keys, k) && keys[k];
    if (!rule) bad.push([k, `is not known for a ${spec.type}. Known: ${some(Object.keys(keys))}`]);
    else if (rule.list) { if (![...rule.list, ...(rule.also || [])].includes(v)) bad.push([k, `must be one of ${some(rule.list)}`]); }
    else if (rule.max) { if (typeof v !== "number" || !(v >= rule.min && v <= rule.max)) bad.push([k, `must be a number from ${rule.min} to ${rule.max}, in mm`]); }
    else if (typeof v !== "string" || !v.trim() || v.length > 60) bad.push([k, "must have 1 to 60 signs"]);
    else if (![...v.normalize("NFC")].some((c) => c.trim() && GLYPHS[c])) bad.push([k, "has no sign that the font of the labels knows"]);
  }
  if (bad.length) return bad;
  const f = full(spec), high = { button: 0.5, pan: 1 }[f.head]; // higher ones are not round on top any more
  if (high && f.headHeight > f.headWidth * high) return [["headHeight", `must be ${Math.floor(f.headWidth * high * 10) / 10} mm at most for a ${f.head} head of ${f.headWidth} mm`]];
  const bare = f.head === "none", miss = NEEDS[spec.type].filter((k) => f[k] === undefined && !(bare && HEAD_ONLY.includes(k)));
  if (bare) for (const k of HEAD_ONLY) if (spec[k] !== undefined) bad.push([k, "is not used without a head"]);
  if (bad.length) return bad;
  if (spec.type === "text") return spec.text === undefined ? [["text", "is missing"]] : [];
  const key = by(spec), other = key === "thread" ? "diameter" : "thread"; if (spec[other] !== undefined) return [[other, key === "thread" ? "is for wood and drywall screws. Give a thread, or say what the screw is for with use" : "is for metal screws. Give a diameter"]];
  if (pointed(spec) && f.length === undefined) return [["length", "is missing"]];
  const otherDrive = spec.type === "screw" && spec.drive && Object.entries(USES[spec.use ?? "metal"]?.heads[f.head]?.drives ?? {}).find(([d, n]) => d !== spec.drive && n.sizes[key === "thread" ? size(spec.thread) : String(spec.diameter)]);
  if (miss.length && otherDrive && USES[spec.use ?? "metal"].heads[f.head].drives[spec.drive]) return [["drive", `${DRIVES[spec.drive]} has no standard size for ${spec.thread ?? `${spec.diameter} mm`}. Use ${otherDrive[0]}, or give ${some(miss)}`]];
  if (miss.length) { const norm = key === "thread" && HEADS[f.head] && Object.values(HEADS[f.head].drives)[0].norm;
    return [spec[key] === undefined ? [key, `is missing. Give a ${key}, or ${some(miss)}`] : ["head", `${norm ? `${norm} has no ${spec.thread}` : `has no standard sizes for ${spec.thread ?? `${spec.diameter} mm`}`}. Choose another ${spec.type === "nail" ? "kind" : "head"} or give ${some(miss)}`]]; }
  if (pointed(spec)) {
    if (f.show === "drawing" && f.side === "none" && (bare || f.front === false)) bad.push(["show", "is only the drawing, and both views are left out"]);
    if (bare) return bad;
    if (f.headWidth < f.shank) bad.push(["headWidth", `must not be smaller than the shank, ${f.shank} mm`]);
    if (whole(f.head) && f.length < f.headHeight + 0.5) bad.push(["length", `is for the whole ${spec.type} and must be longer than the head`]);
    if (spec.driveWidth !== undefined && f.drive === undefined) bad.push(["drive", `is missing: say which hole driveWidth is for, ${some(Object.keys(DRIVES).filter((d) => d !== "none"))}`]);
    const drive = f.drive ?? "none"; if (drive !== "none" && f.front !== false && f.show !== "text") {
      const wide = { hex: 2 / Math.sqrt(3), square: Math.SQRT2 }[drive] || 1, max = Math.floor((drive === "slot" ? Math.min(f.headWidth / 2, f.headWidth - 2) : (f.headWidth - (drive === "cross" ? 1.8 : 2)) / wide) * 10 + 1e-6) / 10; // the outline of 0.6 and 0.4 of white stay all round, 0.3 at the narrow ends of a cross
      if (f.driveWidth === undefined) bad.push(["driveWidth", spec.thread ? `is missing: no standard for this head with ${DRIVES[drive]}` : "is missing"]); else if (f.driveWidth > max) bad.push(["driveWidth", `must be ${max} mm at most in a head of ${f.headWidth} mm`]);
    }
  } else if ((f.flats ?? f.outer) < f.hole + 1.2) bad.push(["hole", "leaves less than 0.6 mm of ring"]);
  return bad;
}
const flat = (spec) => JSON.stringify(Object.entries({ ...(spec.type === "screw" && full(spec).head !== "none" ? { drive: "none" } : {}), ...full(spec) }).filter(([, v]) => v !== undefined).sort(([x], [y]) => (x < y ? -1 : 1)));
export const same = (a, b) => flat(a) === flat(b);
/** One part in several lengths. fit = the lengths it can have, known = those of them that are in the list, add = the labels to add. */
export function inLengths(part, lengths, list) {
  const have = new Set(list.map(flat)), all = [...new Set(lengths)].sort((a, b) => a - b).map((length) => ({ ...part, length })).filter((s) => !check(s).length), known = all.filter((s) => have.has(flat(s)));
  return { fit: all.map((s) => s.length), known: known.map((s) => s.length), add: all.filter((s) => !known.includes(s)) };
}
export function autoText(spec) {
  const f = full(spec), t = size(spec.thread), real = t && (spec.type === "washer" ? true : (f.shank ?? f.hole) === SIZES[t].d), name = real ? `M${t}` : String(f.shank ?? f.hole);
  return pointed(spec) ? `${name}x${f.length}` : spec.type === "text" ? "" : `${name} ${spec.type}`;
}
/** Why a text that looks like a part has no drawing. */
function unread(text) {
  const m = text.match(/^M\s?(\d+(?:\.\d+)?)(?:\s?[x×*]\s?\d+(?:\.\d+)?(?:\s?mm)?\s*(.*)|\s?(?:nut|washer).*)$/i);
  if (m && !SIZES[+m[1]]) return [`No standard sizes for M${m[1]} here, only M2 to M6. Text only, or use custom sizes.`];
  const strange = m?.[2] && plainWords(m[2]).find((w) => !HEAD_WORDS.includes(w) && !DRIVE_WORDS[w] && !["bolt", "hexsocket"].includes(w));
  if (strange) return [`"${strange}" is not a head or tool hole known here. Text only. Known: ${HEAD_WORDS.join(", ")}, ${Object.keys(DRIVE_WORDS).join(", ")}.`];
  if (m) return ["No standard sizes for this part. Text only, or use custom sizes."];
  if (/^M\s?\d+(\.\d+)?(\s+(bolt|screw)s?\b.*)?$/i.test(text)) return ["No length, so only the text. For a drawing write the length too, as in M3x12."];
  if (/^\d+(\.\d+)?\s?[x×*]\s?\d/.test(text)) return ['Text only. For a drawing say what it is: wood, drywall or nail, as in "4x40 wood".'];
  if (new RegExp(`^\\d+(\\.\\d+)?\\s*(mm)?\\s+(${[...HEAD_WORDS, "wood", "drywall", "nail"].join("|")})\\b`, "i").test(text)) return ["The size before it on this line is missing. Text only."];
  return /\d\s?[x×*]\s?\d|\b(DIN|ISO)\b|#\d/i.test(text) ? ["Not read as a part, so only the text. Write it like M3x12 button, 4x40 wood or M4 nut."] : [];
}
/** For drawLabel. */
export function toItem(spec) {
  const f = full(spec), text = spec.text ?? autoText(spec), base = { kind: spec.type, text, size: size(spec.thread), show: f.show ?? "both" }; if (f.show === "text") return { ...base, kind: "text" };
  const tip = by(spec) === "diameter"; Object.assign(base, pointed(spec) ? { kind: "screw", length: f.length, side: f.side ?? "auto" } : {}); // tip: pointed
  if (f.head === "none") return { ...base, front: false, s: { d: f.shank, head: f.shank, height: 0, shape: "none", drive: "none", tip } };
  if (pointed(spec)) return { ...base, front: f.front, s: { d: f.shank, head: f.headWidth, height: f.headHeight, shape: spec.type === "nail" && f.head === "drywall" ? "flat" : f.head, drive: f.drive ?? "none", socket: f.driveWidth, tip } };
  if (spec.type === "text") return { ...base, notes: unread(text) };
  return { ...base, ...(spec.text === undefined && spec.thread ? { short: spec.thread } : {}), s: spec.type === "nut" ? { flats: f.flats, hole: f.hole } : { outer: f.outer, hole: f.hole } };
}
export function describe(spec) {
  const f = full(spec), hole = (f.drive ?? "none") === "none" || f.front === false ? [] : [DRIVES[f.drive].replace("Hex socket", "hex").replace(/^S/, "s")], own = spec.type !== "text" && (isCustom(spec) || !spec[by(spec)]) ? ["custom sizes"] : [];
  if (f.show) own.push(`${f.show} only`);
  if (!pointed(spec)) return [{ nut: "Nut", washer: "Washer", text: "Text" }[spec.type], ...own].join(", ");
  if (!f.show && f.side === "none" && (f.front === false || f.head === "none")) return ["Text only", ...own].join(", ");
  if (spec.type === "nail") return [f.head === "drywall" ? "Drywall nail" : `${NAILS[f.head].name} nail`, ...own].join(", ");
  const head = f.head === "none" ? "No head" : `${SHAPES[f.head]} head`; return [...(tipped(spec) ? [`${USES[spec.use].name} screw`, ...(f.head === usualHead(spec) ? [] : [head.toLowerCase()])] : [head]), ...(f.head === "none" ? [] : hole), ...own].join(", ");
}
const tipped = (spec) => by(spec) === "diameter";

// ---------- short texts: M3x20, M3x20 button, M4 nut, anything else is plain text
const HEAD_WORDS = ["cap", "button", "pan", "countersunk", "cheese", "hex"], DRIVE_WORDS = { torx: "torx", phillips: "cross", slot: "slot" };
const SAME = [ // other names people use, for M screws only: a flat head nail is something else
  [/\b(button|flat|hex|pan) head (?:socket )?cap(?: screws?)?\b/g, "$1 head"], [/\b(hex(?:agon)? (?:socket|drive|key)|socket hex)\b/g, "hexsocket"],
  [/\b(shcs|socket head cap|socket head|socket cap|socket (?:bolt|screw)s?|cap head|allen)\b/g, "cap"], [/\bbhcs\b/g, "button"], [/\b(fhcs|csk|counter ?sunk|flat head|flat)\b/g, "countersunk"],
  [/\bhex(?:agon)? (?:bolts?|head)\b/g, "hex"], [/\bbolts\b/g, "bolt"], [/\b(philips|cross|ph[123]?)\b/g, "phillips"], [/\b(tx\d*|t\d+)\b/g, "torx"], [/\bslotted\b/g, "slot"], [/\b(heads?|screws?|socket|drive)\b/g, " "],
];
/** Standards by number. DIN only where the sizes from M2 to M6 are those of the ISO standard, or close to them. */
const NORMS = {
  ISO4762: "cap hex socket", DIN912: "cap hex socket", ISO14579: "cap torx", ISO7380: "button hex socket", ISO10642: "countersunk hex socket", DIN7991: "countersunk hex socket", ISO14581: "countersunk torx",
  ISO7046: "countersunk phillips", ISO2009: "countersunk slot", ISO7045: "pan phillips", ISO14583: "pan torx", ISO1580: "pan slot", ISO1207: "cheese slot", DIN84: "cheese slot",
  ISO4017: "hex head", ISO4014: "hex head", DIN933: "hex head", DIN931: "hex head", ISO4032: "nut", DIN934: "nut", ISO7089: "washer", DIN125: "washer",
};
const plainWords = (words) => SAME.reduce((w, [from, to]) => w.replace(from, to), words.toLowerCase()).split(/[\s,]+/).filter(Boolean);
/** Head and tool hole from the words after the size, or null when a word is not known. */
function headFrom(words) {
  let head, drive, bolt = false; const hole = (d) => { if (drive && drive !== d) return false; drive = d; return true; };
  for (const w of plainWords(words)) {
    if (w === "bolt") bolt = true; // says nothing beside other words: "torx bolt"
    else if (w === "hex" && head && head !== "hex") { if (!hole("hex")) return null; }
    else if (HEAD_WORDS.includes(w)) { if (head && head !== w) return null; head = w; }
    else if (!(w === "hexsocket" ? hole("hex") : DRIVE_WORDS[w] && hole(DRIVE_WORDS[w]))) return null;
  }
  return { head: head ?? (bolt && !drive ? "hex" : "cap"), ...(drive ? { drive } : {}) };
}
const PIECES = String.raw`(?:pcs|pc|pieces|stk|stück)\.?`;
/** Without the marks of a list, numbers of pieces and the pitch of the thread: they are not part of the name. */
function clean(line) {
  return line.normalize("NFC").trim().replace(/\s+/g, " ").replace(/^(?:[-*•]|\d+[.)]) (?=M?\d)/i, "")
    .replace(new RegExp(String.raw`^\d+ ?(?:x|×|${PIECES}) (?=M ?\d|\d+(?:\.\d+)?\s?[x×*])`, "i"), "")
    .replace(/^M ?(\d+(?:\.\d+)?) ?[-x×*] ?(?:0\.\d+|1(?:\.\d+)?) ?[x×*] ?(?=\d)/i, "M$1x")
    .replace(new RegExp(String.raw`^(.*\d ?[x×*] ?\d.*?)(?: ?[-–(] ?| )(?:(?:qty|quantity)\.?:? ?\d+|\d+ ?${PIECES}|[x×] ?\d+) ?\)?$`, "i"), "$1");
}
/** The size first, then the words: "nut M4", "wood screw 4x40", "DIN 912 M4x20", "M3 20mm". */
function sizeFirst(text) {
  let words = "", t = text.replace(/^\d+ (?=M ?\d)/i, "").replace(/\b((?:DIN|EN|ISO)(?:[ -]*(?:DIN|EN|ISO))*)[ -]*(\d{2,5})(?:-\d)?\b/gi, (all, kind, n) => {
    const known = NORMS[(/ISO/i.test(kind) ? "ISO" : "DIN") + n]; if (!known) return all;
    words = known; return " ";
  }).replace(/\s+/g, " ").trim().replace(/^M ?(\d+(?:\.\d+)?) (\d+(?:\.\d+)?) ?mm\b/i, "M$1x$2");
  const m = t.match(/^(.*?)[ :,-]*(?<![\w.])(M? ?\d+(?:\.\d+)? ?[x×*] ?\d+(?:\.\d+)?(?: ?mm)?|M ?\d+(?:\.\d+)?)(?= |$) ?(.*)$/i); if (!m) return text;
  let rest = `${m[1]} ${m[3]}`; if (/\b(wood|drywall)\b/i.test(rest)) rest = rest.replace(/\bscrews?\b/gi, "");
  return `${m[2].trim()} ${/^(nut|washer)$/.test(words) && new RegExp(`\\b${words}`, "i").test(rest) ? "" : words} ${rest}`.replace(/\s+/g, " ").trim();
}
/** The text as it is, or with its size first when only that can be read as a part. */
const tidy = (line) => { const text = clean(line); if (parse(text).type !== "text") return text; const turned = sizeFirst(text); return parse(turned).type === "text" ? text : turned; };
export const fromText = (line) => parse(tidy(line));
function parse(text) {
  let m = text.match(/^M\s?(\d+(?:\.\d+)?)\s?[x×*]\s?(\d+(?:\.\d+)?)(?: ?mm)?(?: (.+))?$/i);
  if (m) {
    const words = headFrom(m[3] ?? ""), spec = words && { type: "screw", thread: `M${+m[1]}`, length: +m[2], ...words };
    return spec && !check(spec).length ? spec : { type: "text", text: `M${+m[1]}x${+m[2]}${m[3] ? ` ${m[3]}` : ""}` };
  }
  m = text.match(/^(\d+(?:\.\d+)?)\s?[x×*]\s?(\d+(?:\.\d+)?)(?: ?mm)? (?:(wood|drywall)(?: screws?)?(?:,? (torx|phillips))?|(?:(flat head|lost head|finishing|large head|clout|drywall) )?(nail)s?)$/i);
  if (m) {
    const [, d, l, use, drive, kind] = m.map((x) => x?.toLowerCase()), k = { "flat head": "flat", "lost head": "lost", finishing: "lost", "large head": "clout" }[kind] || kind || "flat";
    const spec = use ? { type: "screw", use, diameter: +d, length: +l, ...(drive ? { drive: drive.replace("phillips", "cross") } : {}) } : { type: "nail", diameter: +d, length: +l, head: k };
    return check(spec).length ? { type: "text", text } : spec;
  }
  m = text.match(/^M\s?(\d+(?:\.\d+)?) ?(?:(?:hex|flat|plain) )?(nut|washer)(s?)$/i);
  if (m) { const kind = m[2].toLowerCase(), t = `M${+m[1]}`; return !SIZES[+m[1]] ? { type: "text", text: `${t} ${kind}${m[3].toLowerCase()}` } : { type: kind, thread: t, ...(m[3] ? { text: `${t} ${kind}s` } : {}) }; }
  return { type: "text", text };
}
/** Cells of a pasted spreadsheet: M3 | 12 | button. A number alone in the first or last cell is a number of pieces. */
function cells(line) {
  if (!line.includes("\t")) return line; const c = line.split("\t").map((x) => x.trim()).filter(Boolean), number = (x) => /^\d+(?:[.,]\d+)?(?: ?mm)?$/i.test(x ?? "");
  if (c.length > 1 && number(c[0]) && /^M ?\d/i.test(c[1])) c.shift();
  if (/^M ?\d+(?:[.,]\d+)?$/i.test(c[0] ?? "") && number(c[1])) c.splice(0, 2, `${c[0]}x${c[1]}`);
  if (c.length > 1 && /\d ?[x×*] ?\d|nut|washer/i.test(c.slice(0, -1).join(" ")) && number(c.at(-1))) c.pop(); return c.join(" ");
}
/** Every line is one part and one number: likely a part and how many there are, but the number is read as a length. */
export function looksCounted(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()); return lines.length > 1 && lines.every((l) => /^[^,;]*\d ?[x×*] ?\d[^,;]*[,;]\s*\d+\s*$/.test(l));
}
const NUMBER = String.raw`\d+(?:\.\d+)?`, BARE = new RegExp(String.raw`^(${NUMBER})\s*(?:mm)?$`), LAST = new RegExp(String.raw`^(${NUMBER})\s*(?:mm)?\s+([a-z].*)$`, "i"), SIZE = new RegExp(String.raw`^(M?\s?${NUMBER})\s?[x×*]\s?(${NUMBER})(?:\s?mm)?(?:\s+(.+))?$`, "i");
/** A decimal comma is read as one: 3,5x35 is 3.5x35 and M2,5x10 is M2.5x10. In "6,8,3x20" the 8 is a length. */
const points = (line) => line.replace(/\bM\s?2,5(?=\s?(?:[x×*]|nut|washer))/gi, "M2.5").replace(/(^|[\s;]|[^\d\s.,;],)(\d),(\d)(?=\s?[x×*])/g, "$1$2.$3");
/** One label per comma, semicolon or line.
 *  A number alone, as in "M3x6, 8, 10", is another length of the part before it. Words after the last number, as in "M4x8, 10, 12 countersunk", are for all of them.
 *  What says nothing alone waits for the word: "M2, M3, M4 nut", "3x20, 4x40 wood". */
export function listSpecs(text) {
  const out = [];
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const more = extras(raw); if (more) { out.push(...more); continue; }
    const line = points(raw);
    let run = null, waiting = []; // run = parts of one thickness that follow each other. waiting = [index, text] of what is not a part yet
    for (const t of cells(line).split(/[,;]+/).filter((s) => s.trim()).map(tidy)) {
      if (run && new RegExp(`^\\d+ ?${PIECES}$`, "i").test(t)) continue;
      const bare = t.match(BARE), last = t.match(LAST), part = t.match(SIZE); let spec = null, word = "";
      if (bare && run) { const more = run.spec ? { ...run.spec, length: +bare[1] } : null; spec = more && !check(more).length ? more : null; if (spec || !run.spec) run.items.push([out.length, +bare[1]]); }
      else if (last && run) {
        const of = (length) => fromText(`${run.name}x${length} ${last[2]}`), s = of(+last[1]);
        if (s.type !== "text") { spec = s; word = last[2]; if (!run.word) for (const [i, length] of run.items) out[i] = of(length); run = { ...run, spec: s, word, items: [...run.items, [out.length, +last[1]]] }; }
      } else if (part) { spec = fromText(t); word = part[3] ?? ""; run = { name: part[1], spec: spec.length ? spec : null, word, items: [[out.length, +part[2]]] }; }
      if (!bare && !part && !word) run = null;
      if (!spec) spec = fromText(t);
      const kind = spec.type === "nut" || spec.type === "washer" ? t.match(/(nut|washer)s?$/i)[0] : (spec.use || spec.type === "nail") && (word || part?.[3]);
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
function extras(line) {
  const m = line.match(EXTRA); if (!m) return null;
  const more = Object.fromEntries([...m[2].matchAll(new RegExp(String.raw`([a-z]+)\s+(${VALUE})`, "gi"))].map(([, k, v]) => [k, v[0] === '"' ? JSON.parse(v) : WORDS[v] ?? (/^\d*\.?\d+$/.test(v) ? +v : v)]));
  if (!Object.keys(more).some((k) => NAMES.has(k))) return null; // brackets in an ordinary text
  const kind = m[1].trim().toLowerCase(); return Object.hasOwn(KEYS, kind) ? [{ type: kind, ...more }] : listSpecs(m[1]).map((s) => ({ ...s, ...more }));
}
const bracket = (list) => (list.length ? ` [${list.map(([k, v]) => `${k} ${typeof v === "string" && (!/^[a-z]\w*$/i.test(v) || v in WORDS) ? JSON.stringify(v) : v}`).join(", ")}]` : "");
/** One label as a line that listSpecs reads as the same label. */
export function toLine(spec) {
  const f = full(spec), word = Object.keys(DRIVE_WORDS).find((w) => DRIVE_WORDS[w] === f.drive) ?? (f.drive === "hex" ? "hex socket" : "");
  const start = spec.type === "nut" || spec.type === "washer" ? `${spec.thread} ${spec.type}` : `${spec.thread ?? spec.diameter}x${spec.length}`, nail = { flat: "nail", lost: "lost head nail", clout: "clout nail", drywall: "drywall nail" }[f.head];
  const heads = f.head === "cap" ? "" : ` ${f.head}`, names = { screw: tipped(spec) ? [` ${spec.use}`, ` ${spec.use} ${word}`] : [heads, `${heads} ${word}`], nail: [` ${nail}`], nut: [""], washer: [""] }[spec.type] ?? [];
  const keys = Object.keys(KEYS[spec.type]); let best = null;
  for (const text of [...(spec.text?.trim() ? [spec.text] : []), ...names.map((n) => (start + n).trim())]) {
    const read = listSpecs(text); if (read.length !== 1 || read[0].type !== spec.type) continue;
    const g = full(read[0]), line = text + bracket(keys.filter((k) => f[k] !== undefined && f[k] !== g[k]).map((k) => [k, f[k]])), again = readJson(line);
    if (!again.errors.length && again.labels.length === 1 && same(again.labels[0], spec) && (!best || line.length < best.length)) best = line;
  }
  return best ?? spec.type + bracket(keys.filter((k) => spec[k] !== undefined).map((k) => [k, spec[k]]));
}
/** The whole list, one label per line. JSON where a line would not be read as the same label. */
export function writeList(labels) {
  const text = labels.map(toLine).join("\n"), read = readJson(text); return !read.errors.length && read.labels.length === labels.length && read.labels.every((l, i) => same(l, labels[i])) ? text : writeJson(labels);
}

// ---------- JSON
// The label itself, the same for the whole list: { height, width, clip: { thickness, grooveDepth, grooveHeight, grooveFromBack } }
export const CLIP_KEYS = { thickness: mm(0.8, 4, "of the whole label"), grooveDepth: mm(0, 0.6, "how far the groove goes in, 0 = a smooth edge without a groove"), grooveHeight: mm(0.2, 3, "height of the groove, across the thickness of the label"), grooveFromBack: mm(0.2, 3, "from the back of the label to the groove") };
const within = (v, r) => (typeof v === "number" && v >= r.min - 1e-9 && v <= r.max + 1e-9 ? "" : `must be a number from ${r.min} to ${r.max}, in mm`);
export const usualSize = () => ({ height: 11, width: LABEL.width, clip: { ...CLIP } });
export const usualClip = (clip) => Object.keys(CLIP).every((k) => clip[k] === CLIP[k]);
/** What is wrong with the size of the label: [[key, message], ...]. */
export function checkSize({ height, width, clip }) {
  const bad = [["labelHeight", within(height, HEIGHT)], ["labelWidth", within(width, WIDTH)], ...Object.entries(CLIP_KEYS).map(([k, r]) => [k, within(clip[k], r)])].filter(([, m]) => m); if (bad.length) return bad;
  const least = clip.grooveFromBack + clip.grooveHeight + LABEL.inlay; return clip.grooveDepth && clip.thickness < least - 1e-9 ? [["thickness", `must be ${Math.round(least * 100) / 100} mm or more: the groove needs ${LABEL.inlay} mm in front of it for the writing`]] : [];
}
/** Reads the JSON box: a list of labels, { labelHeight, labelWidth, clip, labels }, or a plain list of texts. */
export function readJson(source) {
  const errors = []; let text = source.trim(), data; text = (text.match(/```\w*\s*([\s\S]*?)```/)?.[1] ?? text).trim(); // an answer of an AI agent often has marks or words around the JSON
  if (!text) return { labels: [], errors };
  if (!/^[[{]/.test(text) && /[[{]\s*["[{]/.test(text)) text = text.slice(text.search(/[[{]\s*["[{]/), Math.max(text.lastIndexOf("}"), text.lastIndexOf("]")) + 1);
  if (!/^[[{]/.test(text)) { const labels = listSpecs(text.replace(/^\s*"(.*)",?\s*$/gm, "$1")); labels.forEach((l) => check(l).forEach(([k, m]) => errors.push(`${l.text === undefined || k !== "text" ? `${l.type[0].toUpperCase()}${l.type.slice(1)}${l.length ? ` of ${l.length} mm` : ""}: ${k}` : `"${String(l.text).slice(0, 24)}…"`} ${m}`))); return { labels, errors }; }
  try { data = JSON.parse(text); } catch (e) { return { labels: [], errors: [`Not valid JSON: ${e.message}`] }; }
  if (data.type && !data.labels) data = [data]; // one label alone
  let size; const list = Array.isArray(data) ? data : data?.labels;
  if (!Array.isArray(data)) {
    for (const k of Object.keys(data)) if (!["labelHeight", "labelWidth", "clip", "labels"].includes(k)) errors.push(`${k}: is not known. Known: labelHeight, labelWidth, clip, labels`);
    const u = usualSize(), { labelHeight = u.height, labelWidth = u.width, clip = {} } = data, plain = clip && typeof clip === "object" && !Array.isArray(clip); if (!plain) errors.push(`clip: must be an object with ${Object.keys(CLIP).join(", ")}`);
    for (const k of plain ? Object.keys(clip) : []) if (!Object.hasOwn(CLIP, k)) errors.push(`clip.${k}: is not known. Known: ${Object.keys(CLIP).join(", ")}`);
    const asked = { height: labelHeight, width: labelWidth, clip: Object.fromEntries(Object.keys(CLIP).map((k) => [k, plain && clip[k] !== undefined ? clip[k] : CLIP[k]])) }, bad = checkSize(asked); for (const [k, m] of bad) errors.push(`${k.startsWith("label") ? k : `clip.${k}`}: ${m}`);
    if (!bad.length && plain && (data.labelHeight ?? data.labelWidth ?? data.clip) !== undefined) size = asked;
  }
  if (!Array.isArray(list)) return { labels: [], errors: [...errors, "labels: must be a list"] };
  const labels = list.map((l, i) => { const spec = typeof l === "string" && l.trim() ? fromText(l) : l; for (const [k, m] of check(spec)) errors.push(`labels[${i}]${k && `.${k}`}: ${m}`); return spec; });
  return { labels, size, errors };
}
const entry = (l) => `{ ${Object.entries(l).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(", ")} }`;
/** Width and clip are written only where they are not the usual ones. */
export const writeJson = (labels, { height, width, clip } = usualSize()) => `{\n  "labelHeight": ${height},${width === LABEL.width ? "" : `\n  "labelWidth": ${width},`}${usualClip(clip) ? "" : `\n  "clip": ${entry(clip)},`}\n  "labels": [${labels.map((l) => `\n    ${entry(l)}`).join(",")}\n  ]\n}`;

/** The same rules as check(), as text for an agent. */
export function agentGuide() {
  const lines = ["Write JSON for a page that makes labels for screws, nails, nuts and washers, drawn at real size.", "Answer with JSON only:", writeJson([...EXAMPLE, { type: "screw", use: "wood", diameter: 4, length: 30, drive: "torx" }, { type: "nail", diameter: 2.5, length: 25, head: "flat", side: "length" }, { type: "nut", thread: "M4" }, { type: "screw", length: 16, head: "pan", shank: 3.5, headWidth: 7, headHeight: 2.6, drive: "torx", driveWidth: 3.35, text: "Hinge" }, { type: "text", text: "Spare parts" }]), "",
    `labelHeight: 11 for bins made for Cullenect labels, ${HEIGHT.min} to ${HEIGHT.max} for others. labelWidth: 36 for a Gridfinity bin of 1 unit, 42 x units - 6 for wider ones (78, 120, 162), ${WIDTH.min} to ${WIDTH.max}. Both are for the whole list. Leave both out to keep the size chosen on the page. If only one is given, the other is 11 or 36. clip: the edge that holds in the bin, leave it out unless the bins are not made for Cullenect labels. Its keys: ${Object.entries(CLIP_KEYS).map(([k, r]) => `${k} (${r.about}, ${r.min} to ${r.max}, usual ${CLIP[k]})`).join(", ")}. One entry in labels per label. All sizes are numbers in mm.`, "A text such as \"M3x20\", \"M3x20 button\", \"M3x20 pan torx\", \"4x40 wood\", \"3.5x35 drywall\", \"2.5x50 nail\", \"2x40 lost head nail\", \"M4 nut\" or \"M5 washer\" may stand for an object. cross is Phillips.",
    "Leave side out unless a certain drawing is asked for: then a part that has no room is drawn as lines, and the page says so.",
    "Give a thread or a diameter for standard parts. Add sizes only for parts that are not standard. Never guess a size: ask for it.", ""];
  for (const [type, keys] of Object.entries(KEYS)) { lines.push(`type "${type}"`); for (const [k, r] of Object.entries(keys)) lines.push(`  ${k}: ${r.about}${r.list ? `. One of ${r.list.join(", ")}` : r.max ? `. ${r.min} to ${r.max}` : ""}`); if (type !== "text") lines.push(`  needed: ${pointed({ type }) ? "length, and " : ""}${{ screw: "thread (metal) or diameter (wood, drywall)", nail: "diameter" }[type] || "thread"} or ${NEEDS[type].join(" + ")}`); }
  const known = (n, m = "") => Object.keys(n).sort((a, b) => a - b).map((t) => m + t).join(", ");
  for (const [use, u] of Object.entries(USES)) for (const [k, h] of Object.entries(u.heads)) for (const [d, n] of Object.entries(h.drives)) lines.push(`${use}, head "${k}" with drive "${d}": ${n.norm}, ${known(n.sizes, use === "metal" ? "M" : "")}`);
  for (const [k, n] of Object.entries(NAILS)) { const l = Object.keys(n.heads).map(Number); lines.push(`nail, head "${k}": ${n.norm}, every diameter from ${Math.min(...l)} to ${Math.max(...l)}`); }
  lines.push('screw, head "none": every thread or diameter, no other size is needed');
  return lines.join("\n");
}
