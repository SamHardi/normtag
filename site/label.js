// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// From one line of the list to the flat drawing of a label, and from there to closed meshes.
// Drawing: mm, seen from the front, origin in the middle of the label, y up. A drawing is a list of [outer ring, hole, ...], rings are lists of [x, y].
import earcut from "./vendor/earcut.js";
import { CAP, GLYPHS } from "./font.js";
import { SMALL } from "./fasteners.js";
import { qr, squares, barcode } from "./codes.js";

// Cullenect label v2 (Cullen J Webb, MIT licence): 36 x 11 x 1.2, a groove of 0.2 all round, 0.6 high, 0.2 from the back. A label for n units of Gridfinity is 42 n - 6 wide
export const LABEL = { width: 36, radius: 0.5, inlay: 0.4 };
export const CLIP = { thickness: 1.2, grooveDepth: 0.2, grooveHeight: 0.6, grooveFromBack: 0.2 }; // the edge that clicks into the bin
export const HEIGHTS = [11, 11.15]; // the standard, and one that holds firmer: the ribs of the slot stand 10.9 apart. Any height of HEIGHT works, but bins made for Cullenect hold 11
export const WIDTHS = [36, 78, 120, 162]; // 1 to 4 units of Gridfinity
export const BINS = [15, 36, 57, 78, 99, 120, 141, 162]; // the same with half units, for bins on a grid with half steps
export const TAPES = { 12: 9, 18: 15, 24: 18 }; // height that label makers print on each tape. Brother P-touch: 18.0 on 24 mm, 15.8 on 18 mm
export const HEIGHT = { min: 9, max: 100 }, WIDTH = { min: 15, max: 170 };
export const LETTERS = { min: 2.5, max: 40 }, MARGIN = { min: 0.8, max: 10 }; // height of the capitals, white round the drawing. Below 5 mm letters are for paper and tape only
const MARGIN_X = 0.8, MARGIN_Y = 0.6, MARGIN_TALL = 0.5, GAP_Y = 0.55, GAP_X = 1.1;
const GAP_FRONT = 0.8, GAP_TIGHT = 0.5, MARGIN_TIGHT = 0.37; // a long M3: its shank just fits under the front view of its head
const HEAD_LINE = 0.6; // outline of the head round its black socket, one wide line. 0 = the socket alone. A solid black head reads as a washer
// A thinner white edge would leave notches: a first layer is laid in lines of about 0.5. MARGIN_TALL only for parts that just fit, M5 washer and M6 nut
const USUAL_TEXT = 5, TEXT_MAX = 6; let TEXT = USUAL_TEXT, wished = false;       // height of the capitals: 5 is the smallest a 0.4 nozzle writes cleanly
const CUTS = ["head cut", "shortened", "too big"]; // what is missing of a part seen from the side
const TOOTH = 1.2, TOOTH_DEPTH = 0.6; // zigzag edge: the drawing is cut here

// ---------- writing
const known = (s) => [...s].filter((c) => GLYPHS[c]).join("");
const advance = (s) => [...s].reduce((w, c) => w + GLYPHS[c][0], 0);
const bounds = (shapes) => { const p = shapes.flat(2), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const inkX = (c) => { const x = GLYPHS[c][1].flatMap((g) => g[0].filter((_, i) => i % 2 === 0)); return x.length ? [Math.min(...x), Math.max(...x)] : [0, GLYPHS[c][0]]; };
/** Width of the ink, without the white before the first and after the last letter. */
export function textWidth(s, cap) { const l = [...s]; if (!l.length) return 0; const z = l[l.length - 1]; return ((advance(s) - GLYPHS[z][0] + inkX(z)[1] - inkX(l[0])[0]) * cap) / CAP; }
function write(s, cap, x, y) { // x = left edge of the ink, y = foot of the letters
  const k = cap / CAP, out = []; if (s) x -= inkX([...s][0])[0] * k;
  for (const c of s) {
    for (const rings of GLYPHS[c][1]) out.push(rings.map((r) => { const p = []; for (let i = 0; i < r.length; i += 2) p.push([x + r[i] * k, y + r[i + 1] * k]); return p; }));
    x += GLYPHS[c][0] * k;
  }
  return out;
}

// ---------- pictures
const circle = (x, y, r, n = 72) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * Math.PI * (i + 0.5)) / n), y + r * Math.sin((2 * Math.PI * (i + 0.5)) / n)]);
/** Points of a zigzag from a to b (without a and b), teeth to the left of the way. */
function zigzag([ax, ay], [bx, by]) {
  const l = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(l / TOOTH)), nx = -(by - ay) / l, ny = (bx - ax) / l, out = [];
  for (let i = 1; i < 2 * n; i++) { const t = i / (2 * n), h = i % 2 ? TOOTH_DEPTH : 0; out.push([ax + (bx - ax) * t + nx * h, ay + (by - ay) * t + ny * h]); }
  return out;
}
/** What lies under the line y = floor goes away, the new edge is a zigzag. The outline runs counter-clockwise and dips below the line once. */
function cutBelow(p, floor) {
  const n = p.length, low = (i) => p[i % n][1] < floor - 1e-9, from = p.findIndex((_, i) => !low(i) && low(i + 1));
  if (from < 0) return p;
  const at = (a, b) => { const t = (floor - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, floor]; }; let to = from + 1; while (low(to)) to++;
  const a = at(p[from], p[(from + 1) % n]), b = at(p[(to - 1) % n], p[to % n]), out = [a, ...zigzag(a, b), b];
  for (let i = to; i <= from + n; i++) out.push(p[i % n]);
  return out.filter((q, i) => { const o = out[(i + 1) % out.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-6; });
}
/** A drawing and the white inside of it, cut at floor. The white ends above the zigzag, so that a line closes the head there as well. */
function trim([p, ...white], floor) {
  const out = cutBelow(p, floor), f = floor + TOOTH_DEPTH + 0.5; if (out === p) return [p, ...white];
  return [out, ...white.map((q) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length], here = a[1] >= f; return [...(here ? [a] : []), ...(here !== b[1] >= f ? [[a[0] + ((b[0] - a[0]) * (f - a[1])) / (b[1] - a[1]), f]] : [])]; })).filter((q) => q.length > 2 && Math.max(...q.map((a) => a[1])) - f >= 0.5)];
}
/** Heads that are part of the length: a countersunk screw or a nail is measured over its whole length. */
export const whole = (shape) => ["countersunk", "bugle", "flat", "lost", "clout", "drywall"].includes(shape);
const TIP = 1.5, BLUNT = 0.5; // length of a pointed tip x diameter. A sharp end would not print, so it is 0.5 wide and the length stays real
const CHAMFER = 0.17; // of the diameter, at the end of a set screw: the flat point is 0.6 to 0.7 of the diameter wide
const RIM = 0.55; // edge of a thin head: thinner, the nozzle leaves it out and the head looks smaller than it is
const LINE = 0.6, TICK = 1.8, TICK_MIN = 1.2, WIDE = 4, NARROW = 2.4; // a size shown as a line: thickness, and the strokes at its ends. WIDE for the thickness of a shank: shorter ones make it a letter I. NARROW where a text of a big part leaves no room for that
const GAP_BREAK = 0.6; // where a piece is left out
/** Outline of a screw from the side. x = top of the head, y = axis, under = length below the head, drawn = how much of it. */
export function screw(s, x, y, under, drawn = under) {
  const u = x + s.height, e = u + drawn, r = s.d / 2, h = s.head / 2, half = []; // half = lower half of the head, from the axis or the top edge to the shank
  if (s.shape === "button" || s.shape === "round") { // part of a ball, as high and as wide as the head
    const R = (h * h + s.height * s.height) / (2 * s.height), c = x + R, a = Math.asin(Math.min(1, h / R)), far = s.height > R ? Math.PI - a : a;
    for (let i = 0; i <= 24; i++) half.push([i === 24 ? u : c - R * Math.cos((far * i) / 24), y - (i === 24 ? h : R * Math.sin((far * i) / 24))]);
  } else if (s.shape === "pan") { // flat top with round corners for a slot, else a crown of 0.85 x width that ends in a straight edge
    const flat = s.drive === "slot", R = 0.85 * s.head, k = Math.min(s.height * 0.6, flat ? s.height / 2 : R - Math.sqrt(R * R - h * h)), arc = (h * h + k * k) / (2 * k), a = Math.asin(Math.min(1, h / arc));
    if (flat) for (let i = 0; i <= 8; i++) { const t = (i * Math.PI) / 16; half.push([x + k * (1 - Math.sin(t)), y - h + k * (1 - Math.cos(t))]); } else for (let i = 0; i <= 16; i++) { const t = (a * i) / 16; half.push([x + arc * (1 - Math.cos(t)), y - arc * Math.sin(t)]); }
    if (flat) half.reverse(); half.push([u, y - h]);
  } else if (s.shape === "countersunk") { // cone of 45 degrees up to the shank, what is left of the height is a straight edge
    const edge = s.height - (h - r); half.push([x, y - h]); if (edge > 0.01) half.push([x + edge, y - h]);
  } else if (s.shape === "bugle") { // trumpet: steep at the edge, along the shank at the end
    const edge = Math.min(RIM, s.height / 2); half.push([x, y - h]); for (let i = 0; i <= 12; i++) { const t = (i * Math.PI) / 24; half.push([x + edge + (s.height - edge) * (1 - Math.cos(t)), y - r - (h - r) * (1 - Math.sin(t))]); }
  } else if (s.shape === "flat") half.push([x, y - h], [x + (s.height < 1.1 ? s.height : Math.max(RIM, 0.45 * s.height)), y - h]); // nail: a plate on a flat cone. A small head has no room for the cone, its ends would not print
  else if (s.shape === "none") half.push([x, y - r]); // a rod
  else half.push([x, y - h], [u, y - h]);
  if (half[half.length - 1][1] < y - r - 1e-6) half.push([u, y - r]);
  if (s.half) return half; // the head alone, for headLines
  const up = half.map(([a, b]) => [a, 2 * y - b]).reverse(); if (Math.abs(half[0][1] - y) < 1e-9) up.pop(); // the top of the ball is there once
  if (s.tip && drawn >= under) { const t = e - Math.min(TIP * s.d, under * 0.8), b = Math.min(BLUNT / 2, r); return [...half, [t, y - r], [e, y - b], [e, y + b], [t, y + r], ...up]; }
  if (s.shape === "none" && (s.drive ?? "none") !== "none" && drawn >= under) { const c = Math.min(CHAMFER * s.d, under / 2); return [...half, [e - c, y - r], [e, y - r + c], [e, y + r - c], [e - c, y + r], ...up]; } // a set screw: its end is cut at 45 degrees down to the flat point
  return [...half, [e, y - r], ...(drawn < under ? zigzag([e, y - r], [e, y + r]) : []), [e, y + r], ...up];
}
/** The same as a list of outlines. A pointed screw that is too long is broken in the middle, so its tip stays. shape "line": a thin line with a stroke at both ends. */
export function sideView(s, x, y, under, drawn = under) {
  const e = x + s.height + drawn, cut = drawn < under, r = s.d / 2;
  if (s.shape === "line") {
    const t = s.head / 2, half = (a, k, b) => [[a, y - t], [a + k * LINE, y - t], [a + k * LINE, y - r], [b, y - r], [b, y + r], [a + k * LINE, y + r], [a + k * LINE, y + t], [a, y + t]], m = x + drawn * 0.6;
    return cut ? [half(x, 1, m - 0.5), half(e, -1, m + 0.5).reverse()] : [[[x, y - t], [x + LINE, y - t], [x + LINE, y - r], [e - LINE, y - r], [e - LINE, y - t], [e, y - t], [e, y + t], [e - LINE, y + t], [e - LINE, y + r], [x + LINE, y + r], [x + LINE, y + t], [x, y + t]]];
  }
  const tip = TIP * s.d, end = tip + 2; if (!s.tip || !cut || drawn < end + GAP_BREAK + 2) return [screw(s.tip && cut ? { ...s, tip: false } : s, x, y, under, drawn)];
  const a = e - end, b = Math.min(BLUNT / 2, r); return [screw({ ...s, tip: false }, x, y, under, drawn - end - GAP_BREAK), [[a, y - r], [e - tip, y - r], [e, y - b], [e, y + b], [e - tip, y + r], [a, y + r], ...zigzag([a, y + r], [a, y - r])]];
}
/** The head as an outline in its real shape, the shank as a line along its axis with a stroke as high as it is thick. The head is an outline without chamfers as in ISO 6410-3, the shank is only its axis with a stroke across it as in the symbols of ISO 5845-1. That the stroke is as high as the shank, and one thickness for all lines, is our own choice.
 *  A list of drawings, each one [outline, white inside of the head]. Too long: a gap is left in the line. */
export function headLines(s, x, y, under, drawn = under) {
  const w = 0.5, k = LINE / 2, t = s.d / 2, u = x + s.height, e = u + drawn, m = u + drawn * 0.6, low = screw({ ...s, half: true }, x, y, under), up = (p) => [...p, ...p.map(([a, b]) => [a, 2 * y - b]).reverse()];
  const steps = 48, edge = low.flatMap(([a, b], i) => { const [c, d] = low[i + 1] ?? [u, y - k]; return Array.from({ length: 48 }, (_, n) => [a + ((c - a) * n) / 48, y - b - ((d - b) * n) / 48]); }), line = []; // points along the edge: [x, height above the axis]
  if (Math.abs(low[0][1] - y) > 1e-6) for (let i = 0; i < 48; i++) edge.push([x, ((y - low[0][1]) * i) / 48]); // the flat top
  for (let i = 0; i <= steps; i++) { const a = x + w + ((s.height - 2 * w) * i) / steps; let h = 99; for (const [p, q] of edge) if (Math.abs(p - a) < w - 1e-9) h = Math.min(h, q - Math.sqrt(w * w - (p - a) ** 2)); if (h > 0.2) line.push([a, y - h]); }
  const bend = line.filter(([a, b], i) => { const p = line[i - 1], q = line[i + 1]; return !p || !q || Math.abs((a - p[0]) * (q[1] - p[1]) - (q[0] - p[0]) * (b - p[1])) > 1e-6; }), white = s.height > 2 * w && bend.length > 1 && bend.at(-1)[0] - bend[0][0] >= w - 0.02 && Math.max(...bend.map(([, b]) => y - b)) >= w / 2; // a head too thin for white inside is black
  const flat = low.at(-1)[1] < y - k - 1e-6 ? [[u, y - k]] : [];
  const close = (p) => { const ring = up(p); return Math.abs(p[0][1] - y) < 1e-9 ? ring.slice(0, -1) : ring; }, inside = white ? [up(bend).reverse()] : [], stroke = [[e - LINE, y - k], [e - LINE, y - t], [e, y - t]], head = [...low, ...flat];
  if (drawn < 2 * LINE) return [[close([...low, [u, y - t], [e, y - t]].filter(([a, b], i, l) => !i || a !== l[i - 1][0] || b !== l[i - 1][1])), ...inside]];
  return drawn < under ? [[close([...head, [m - 0.5, y - k]]), ...inside], [up([[m + 0.5, y - k], ...stroke])]] : [[close([...head, ...stroke]), ...inside]];
}
/** Thickness as a standing line, as high as the shank is thick. */
export const widthLine = (d, x, y) => { const t = WIDE / 2, l = LINE / 2, h = d / 2, k = h - LINE; return k < 0.3 ? [[x - t, y - h], [x + t, y - h], [x + t, y + h], [x - t, y + h]] : [[x - t, y - h], [x + t, y - h], [x + t, y - k], [x + l, y - k], [x + l, y + k], [x + t, y + k], [x + t, y + h], [x - t, y + h], [x - t, y + k], [x - l, y + k], [x - l, y - k], [x - t, y - k]]; };
/** Length and width in one: at the head the standing line of widthLine, at the tip the small stroke of lengthLine. x = left end, from there to the last stroke it is as long as the part. Too long: a gap is left in the line. */
export function sizeLines(d, length, x, y, drawn = length, most = WIDE) {
  const t = d / 2, k = LINE / 2, l = LINE, e = x + drawn, w = wideOf(drawn, most), a = x + w / 2 - k, b = a + l, q = Math.min(TICK, d) / 2, m = x + drawn * 0.6, up = (low) => [...low, ...low.map(([p, r]) => [p, 2 * y - r]).reverse()];
  if (d < l + 0.4 || w < 1.8) return (drawn < length ? [[x, m - 0.5], [m + 0.5, e]] : [[x, e]]).map(([p, r]) => up([[p, y - t], [r, y - t]])); // a thin or very short part is a plain bar
  const right = t - l - k < GAP_TIGHT - 1e-6 ? [[b, y - t]] : [[x + w, y - t], [x + w, y - t + l], [b, y - t + l]], left = t - l < 0.3 ? [] : [[a, y - t + l], [x, y - t + l]]; // right of the standing line only where there is white between them and the line. Too thin for any white: solid
  const start = [[x, y - t], ...right, [b, y - k]], tick = [[e - l, y - k], [e - l, y - q], [e, y - q]], close = (p) => [...p, ...left.map(([g, h]) => [g, 2 * y - h]).reverse(), ...left];
  return drawn < length ? [close(up([...start, [m - 0.5, y - k]])), up([[m + 0.5, y - k], ...tick])] : [close(up([...start, ...tick]))];
}
const wideOf = (drawn, most = WIDE) => Math.min(most, drawn - 2 * LINE); // width of the bars at the head in sizeLines
export const lengthLine = { d: LINE, head: TICK, height: 0, shape: "line" };
const ngon = (x, y, r, n, from = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n + from), y + r * Math.sin((i * 2 * Math.PI) / n + from)]);
export const frontWidth = (s) => (s.shape === "hex" ? (2 * s.head) / Math.sqrt(3) : s.head);
const arms = (w) => Math.min(Math.max(0.35, w * 0.13), w * 0.3); // where the arms of a cross meet
/** Phillips and slot in one: m = half the cross, c = half the width of its arms, q = half the slot. The slots of ISO 1580 are about 0.31 of the cross of ISO 7045 for the same thread. */
const combo = (w) => ({ m: w / 2, c: 0.6 * arms(w), q: 0.155 * w });
/** The tool hole alone. A slot alone would read as a dash: it keeps two pieces of the edge of the head, as high as the capitals at most. */
function toolHole(s, x, y) {
  if (s.drive === "combo") { const { m, c, q } = combo(s.socket), e = 1.3 * m; return [[[[e, -q], [e, q], [c, q], [c, m], [-c, m], [-c, q], [-e, q], [-e, -q], [-c, -q], [-c, -m], [c, -m], [c, -q]].map(([a, b]) => [x + a, y + b])]]; }
  if (s.drive !== "slot") { const hole = headFront({ ...s, ...(s.shape === "none" ? { shape: "cap" } : {}), head: Math.max(s.head, SMALL) }, x, y).slice(HEAD_LINE ? 1 : 0); if (!["triangle", "triwing"].includes(s.drive)) return hole;
    const b = bounds(hole), off = y - (b[1] + b[3]) / 2; return hole.map((p) => p.map((r) => r.map(([a, c]) => [a, c + off]))); } // their middle is not half their height
  const R = s.head / 2, r = R - LINE, h = Math.min(r * 0.75, TEXT / 2), a = Math.asin(h / R), i = Math.asin(h / r), b = Math.asin(s.socket / 2 / r), arc = (q, from, to) => Array.from({ length: 13 }, (_, n) => { const t = from + ((to - from) * n) / 12; return [x + q * Math.cos(t), y + q * Math.sin(t)]; });
  return [[[...arc(R, -a, a), ...arc(r, i, b), ...arc(r, Math.PI - b, Math.PI - i), ...arc(R, Math.PI - a, Math.PI + a), ...arc(r, Math.PI + i, Math.PI + b), ...arc(r, -b, -i)]]];
}
/** The tool hole as white in the black head of the side view, at its real size where the head and the start of the shank leave WALL round it, else as large as they allow. part = the outline from screw(). null: too small to tell which tool it is. size = 1 for the real size. */
const WALL = 0.45, LEAST = 1.1; // a nozzle of 0.4 needs that much black round it, and the hole that much white
export function inHead(s, part) {
  const x0 = Math.min(...part.map((p) => p[0])), ys = part.map((p) => p[1]), y = (Math.min(...ys) + Math.max(...ys)) / 2, slot = s.drive === "slot", edges = part.map((p, i) => [p, part[(i + 1) % part.length]]);
  const clear = ([a, b]) => { let inside = false; for (const [[ax, ay], [bx, by]] of edges) {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((a - ax) * dx + (b - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(a - ax - t * dx, b - ay - t * dy) < WALL - 1e-6) return false;
    if (ay > b !== by > b && a < ax + ((b - ay) / (by - ay)) * dx) inside = !inside; } return inside; };
  for (let k = 1; k > 0.3; k -= 0.04) { // a slot keeps its width and gets shorter, the others keep their form
    if ((slot ? 0.75 * s.head * k : s.socket * k) < LEAST) return null; const w = slot ? Math.min(s.socket, s.height - 2 * WALL) : 0, l = 0.375 * s.head * k; if (slot && w < 0.4) return null;
    const hole = slot ? [[[[-w / 2, -l], [w / 2, -l], [w / 2, l], [-w / 2, l]]]] : toolHole({ ...s, socket: s.socket * k }, 0, 0), b = bounds(hole), first = x0 + WALL - b[0], last = x0 + s.height, want = x0 + s.height / 2 - (b[0] + b[2]) / 2;
    for (const c of [want, first, first + 0.15, first + 0.3, first + 0.5, first + 0.8, first + 1.2]) if (c >= first - 1e-6 && c <= Math.max(last, first) && c - x0 <= s.height + s.d / 2 && hole.every((one) => one[0].every(([p, q]) => clear([p + c, q + y])))) return { size: slot ? w / s.socket : k, x: c, hole: hole.map((one) => one.map((ring) => ring.map(([p, q]) => [p + c, q + y]))) };
  }
  return null;
}
/** Two round holes: w = over both of them. */
const spannerHole = (w) => 0.3 * w;
/** Head seen from the front: outline of the head, and the hole for the tool in black. */
export function headFront(s, x, y, whole = true) {
  if (!whole) return toolHole(s, x, y);
  const hex = s.shape === "hex", full = HEAD_LINE && (s.head < SMALL || s.shape === "none"), ring = (inset) => (hex ? ngon(x, y, ((s.head / 2 - inset) * 2) / Math.sqrt(3), 6) : circle(x, y, s.head / 2 - inset)), w = s.socket;
  if (s.drive === "slot") { // runs from edge to edge: two white fields are left, in a small head two black ones
    const ri = s.head / 2 - (full ? 0 : HEAD_LINE), a = Math.asin(w / 2 / ri), field = (k) => Array.from({ length: 33 }, (_, i) => { const t = a + ((Math.PI - 2 * a) * i) / 32; return [x + ri * Math.cos(t), y + k * ri * Math.sin(t)]; });
    return full ? [[field(1)], [field(-1)]] : [[ring(0), field(1), field(-1)]];
  }
  if (s.drive === "combo") { // the same with the other arm of the cross
    const ri = s.head / 2 - HEAD_LINE, { m, c, q } = combo(w), a = Math.asin(q / ri), field = (k) => [...Array.from({ length: 33 }, (_, i) => { const t = a + ((Math.PI - 2 * a) * i) / 32; return [x + ri * Math.cos(t), y + k * ri * Math.sin(t)]; }), ...[[-c, q], [-c, m], [c, m], [c, q]].map(([p, r]) => [x + p, y + k * r])];
    return [[ring(0), field(1), field(-1)]];
  }
  if (s.tip && s.drive === "none" && s.head < 3.2) return [[ring(0)]]; // the small head of a nail: a ring would be a washer
  const key = { hex: () => ngon(x, y, w / Math.sqrt(3), 6, Math.PI / 6), square: () => ngon(x, y, w / Math.SQRT2, 4, Math.PI / 4),
    torx: () => Array.from({ length: 72 }, (_, i) => { const t = (i * Math.PI) / 36, r = w * (0.43 + 0.07 * Math.cos(6 * t)); return [x + r * Math.cos(t), y + r * Math.sin(t)]; }), // inner width 0.72 of the outer one
    cross: () => { const a = w / 2, b = arms(w), c = 0.6 * b; return [[a, -c], [a, c], [b, b], [c, a], [-c, a], [-b, b], [-a, c], [-a, -c], [-b, -b], [-c, -a], [c, -a], [b, -b]].map(([p, q]) => [x + p, y + q]); },
    pozi: () => { // a cross with four short strokes between its arms
      const a = w / 2, c = 0.6 * arms(w), h = 0.2, t = 0.36 * w, v = c + h * Math.SQRT2, p = (t + h) / Math.SQRT2, q = (t - h) / Math.SQRT2, part = [[a, -c], [a, c], ...(p > v + 0.05 ? [[v, c], [p, q], [q, p], [c, v]] : [[c, c]])];
      return [0, 1, 2, 3].flatMap((n) => part.map(([g, k]) => [[g, k], [-k, g], [-g, -k], [k, -g]][n])).map(([g, k]) => [x + g, y + k]);
    },
    pentalobe: () => Array.from({ length: 80 }, (_, i) => { const t = (i * Math.PI) / 40, r = w * (0.42 + 0.08 * Math.cos(5 * t)); return [x - r * Math.sin(t), y + r * Math.cos(t)]; }), // a lobe on top
    triwing: () => { // three arms from the middle, w = the circle round their ends
      const c = Math.max(0.3, 0.085 * w), a = Math.sqrt((w * w) / 4 - c * c), k = c / Math.sin(Math.PI / 3); return [0, 1, 2].flatMap((n) => { const t = (n * 2 * Math.PI) / 3, q = Math.PI / 3; return [[c, a], [-c, a], [-k * Math.sin(q), k * Math.cos(q)]].map(([g, h]) => [x + g * Math.cos(t) - h * Math.sin(t), y + g * Math.sin(t) + h * Math.cos(t)]); });
    },
    triangle: () => ngon(x, y, (2 * w) / 3, 3, Math.PI / 2), // w = from a side to the corner opposite
    }, pin = { hexpin: 0.2, torxpin: 0.16 }[s.drive]; // half the width of the pin, drawn by eye
  if (s.drive === "spanner") { const d = spannerHole(w), c = (w - d) / 2; if (full) return [[ring(0), circle(x - c, y, d / 2), circle(x + c, y, d / 2)]]; return [...(HEAD_LINE ? [[ring(0), ring(HEAD_LINE)]] : []), [circle(x - c, y, d / 2)], [circle(x + c, y, d / 2)]]; }
  const tool = key[pin ? s.drive.slice(0, -3) : s.drive]; if (tool && full) return [[ring(0), tool()], ...(pin ? [[circle(x, y, pin * w)]] : [])];
  return [...(HEAD_LINE ? [[ring(0), ring(HEAD_LINE)]] : []), ...(tool ? [[tool(), ...(pin ? [circle(x, y, pin * w)] : [])]] : [])];
}
/** stands: on a corner, so that it is as wide as its flats and a ruler below it reads that size. */
export const nut = (s, x, y, floor = -99, stands = true) => { const R = s.flats / Math.sqrt(3), c = x + (stands ? s.flats / 2 : R); return [cutBelow(ngon(c, y, R, 6, stands ? Math.PI / 6 : 0), floor), circle(c, y, s.hole / 2)]; };
export const washer = (s, x, y, floor = -99) => [cutBelow(circle(x + s.outer / 2, y, s.outer / 2, 96), floor), circle(x + s.outer / 2, y, s.hole / 2)];
/** A square nut lies on a side, as it is measured. */
export const squareNut = (s, x, y, floor = -99) => { const h = s.flats / 2; return [cutBelow([[x, y - h], [x + s.flats, y - h], [x + s.flats, y + h], [x, y + h]], floor), circle(x + h, y, s.hole / 2)]; };
/** A split washer: the ring is open. The real gap is narrower and closes under the screw: drawn as wide as white needs to be, and slanted as it is cut. */
const SPLIT = 0.6, SLANT = 0.45;
export function springWasher(s, x, y, floor = -99) {
  const R = s.outer / 2, r = s.hole / 2, c = [x + R, y], m = (R + r) / 2, at = 0.32 * Math.PI, dir = at + Math.min(SLANT, Math.asin(Math.max(0, 0.9 * r - SPLIT / 2) / m)), /* less slanted in a wide ring: the gap must reach the hole */ u = [Math.cos(dir), Math.sin(dir)], mid = [m * Math.cos(at), m * Math.sin(at)];
  const hit = (side, q) => { const p = [mid[0] - side * u[1] * SPLIT / 2, mid[1] + side * u[0] * SPLIT / 2], b = p[0] * u[0] + p[1] * u[1], t = -b + Math.sqrt(b * b - (p[0] ** 2 + p[1] ** 2 - q * q)); return Math.atan2(p[1] + t * u[1], p[0] + t * u[0]); }; // where an edge of the gap meets a circle
  const arc = (q, from, to) => Array.from({ length: 97 }, (_, i) => { const t = from + ((to - from) * i) / 96; return [c[0] + q * Math.cos(t), c[1] + q * Math.sin(t)]; }), full = 2 * Math.PI;
  return [cutBelow([...arc(R, hit(1, R), hit(-1, R) + full), ...arc(r, hit(-1, r) + full, hit(1, r))], floor)];
}
/** A nut with a nylon ring from the side: the hexagon with its edges as white lines, and the round collar that holds the ring. x = left end, stands = as in nut(). */
export function lockSide(s, x, y, stands, floor = -99) {
  const T = stands ? s.flats / Math.sqrt(3) : s.flats / 2, u = x + s.body, e = x + s.high, q = s.collar / 2, k = Math.min(0.35 * T * 0.5, 0.5), g = NOTCH / 2, edges = stands ? [-T / 2, T / 2] : [0], round = Math.min(0.7 * (e - u), 1.2);
  const corner = Array.from({ length: 9 }, (_, i) => { const t = (i * Math.PI) / 16; return [e - round + round * Math.sin(t), q - round + round * Math.cos(t)]; }); // upper right corner, from the top to the end
  const left = [...edges].reverse().flatMap((a) => [[x, a + g], [u - g, a + g], [u - g, a - g], [x, a - g]]); // the edges are open at the flat end
  return [cutBelow([[x + k, -T], [u, -T], [u, -q], ...corner.map(([a, b]) => [a, -b]), ...corner.reverse(), [u, q], [u, T], [x + k, T], [x, T - k], ...left, [x, k - T]].map(([a, b]) => [a, y + b]), floor)];
}
const NOTCH = 0.45; // the narrowest white that a nozzle of 0.4 leaves open
/** An insert from the side: knurled bands, a groove between them, a smooth end that goes in first at the right. */
export function insertSide(s, length, x, y, drawn = length) {
  const R = s.outer / 2, low = Math.max(s.pilot / 2, s.hole / 2 + 0.2), lead = Math.max(0.6, 0.2 * length), two = (length - lead - Math.max(0.6, 0.12 * length)) / 2 >= 0.8 + 2 * WALL, groove = two ? Math.max(0.6, 0.12 * length) : 0, band = two ? (length - lead - groove) / 2 : length - lead, // a short one has no room for two bands
     deep = Math.max(low, R - Math.max(0.35, 0.09 * s.outer)), f = drawn / length;
  const xs = two ? [x, x + band * f, x + (band + groove) * f, x + (2 * band + groove) * f, x + drawn] : [x, x + band * f, x + drawn], half = two ? [[xs[0], R], [xs[1], R], [xs[1], deep], [xs[2], deep], [xs[2], R], [xs[3], R], [xs[3], low], [xs[4], low]] : [[xs[0], R], [xs[1], R], [xs[1], low], [xs[2], low]];
  const white = [[xs[0], xs[1], 1], ...(two ? [[xs[2], xs[3], -1]] : [])].flatMap(([a, b, way]) => { // the knurls, slanted the other way in the second band
    const p = a + WALL, q = b - WALL, rise = (q - p) * 0.45 * way; if (q - p < 0.8) return []; const free = 2 * (R - WALL) - Math.abs(rise) - NOTCH * 1.1, n = Math.floor(free / (NOTCH * 1.1 + 0.5)) + 1, step = n > 1 ? free / (n - 1) : 0;
    return Array.from({ length: free < 0 ? 0 : n }, (_, i) => { const m = y - free / 2 + i * step - (n > 1 ? 0 : -free / 2), h = NOTCH * 0.55; return [[p, m - rise / 2 - h], [q, m + rise / 2 - h], [q, m + rise / 2 + h], [p, m - rise / 2 + h]]; });
  });
  return [[...half.map(([a, b]) => [a, y - b]), ...half.map(([a, b]) => [a, y + b]).reverse()], ...white];
}
/** The same from the front: a ring with teeth. */
export function insertFront(s, x, y) {
  const R = s.outer / 2, deep = Math.min(0.3, Math.max(0, R - s.hole / 2 - WALL)), n = Math.max(10, Math.floor((2 * Math.PI * R) / 1.15)), w = (2 * Math.PI) / n;
  return [Array.from({ length: n }, (_, i) => [[0, R], [0.5, R], [0.55, R - deep], [0.95, R - deep]].map(([t, q]) => { const a = (i + t - 0.25) * w; return [x + q * Math.cos(a), y + q * Math.sin(a)]; })).flat(), circle(x, y, s.hole / 2)];
}
/** How a nut, washer or insert can stand on a label, the best way first: { wide, tall, draw(x, y, floor) = the part, end(x, y, floor) = the same part from its end, right of it }. A nut with a nylon ring looks like any other from above, so its side comes first. */
function views({ kind, s, length }, tallest) {
  const one = (wide, tall, draw) => [{ wide, tall, draw }], both = (a, b) => [{ wide: a.wide + GAP_VIEWS + b.wide, tall: Math.max(a.tall, b.tall), draw: a.draw, end: (x, y, floor) => b.draw(x + a.wide + GAP_VIEWS, y, floor) }, a];
  if (kind === "washer") return one(s.outer, s.outer, (x, y, floor) => (s.shape === "spring" ? springWasher : washer)(s, x, y, floor));
  if (kind === "insert") return both({ wide: length, tall: s.outer, draw: (x, y) => insertSide(s, length, x, y) }, { wide: s.outer, tall: s.outer, draw: (x, y) => insertFront(s, x + s.outer / 2, y) });
  if (s.shape === "square") return one(s.flats, s.flats, (x, y, floor) => squareNut(s, x, y, floor));
  const corners = (2 * s.flats) / Math.sqrt(3), stands = corners <= tallest + 1e-6, [wide, tall] = stands ? [s.flats, corners] : [corners, s.flats], top = one(wide, tall, (x, y, floor) => nut(s, x, y, floor, stands)); // a big nut lies on a flat: it is less high that way
  return s.shape === "lock" ? both({ wide: s.high, tall, draw: (x, y, floor) => lockSide(s, x, y, stands, floor) }, top[0]) : top;
}
const GAP_VIEWS = 1.2, SNUG = 0.1; // SNUG: an insert may take this much of the white edge

// ---------- one label
const mm = (n) => String(Math.round(n * 10) / 10);
const largest = (height) => TEXT_MAX + Math.max(0, height - 11.15) * 0.55;
/** Words of any size: as large as the width max and the label allow. x = left edge, left out: in the middle. */
function large(text, height, max, x) {
  const top = height / 2 - MARGIN_Y, ink = write(text, 1, 0, 0).flat(2).map((p) => p[1]); if (!ink.length) return [];
  const cap = wished ? TEXT : Math.max(TEXT, Math.min(largest(height), (TEXT * max) / textWidth(text, TEXT), (2 * top) / (Math.max(...ink) - Math.min(...ink)))); // the last one: a low label
  const words = write(text, cap, x ?? -textWidth(text, cap) / 2, -cap / 2), ys = words.flat(2).map((p) => p[1]), off = Math.min(0, top - Math.max(...ys)) || Math.max(0, -top - Math.min(...ys)); // accents and tails stay on the label
  return Object.assign(off ? words.map((rings) => rings.map((r) => r.map(([a, b]) => [a, b + off]))) : words, { cap });
}
/** Level lines, one below the other, in the middle. wish = height of the capitals that was asked for. The most room between them comes last: letters first. */
function stack(lines, height, max, wish, loose = false) {
  const top = height / 2 - MARGIN_Y, ink = lines.map((t) => bounds(write(t, 1, 0, 0))), step = Math.max(1 + LEAD, ...ink.slice(1).map((b, i) => b[3] - ink[i][1] + LEAD)), over = ink[0][3] - ink.at(-1)[1], n = lines.length - 1;
  const flat = (2 * top) / (over + n * step), cap = Math.min(wish ?? largest(height), n ? flat : Math.max(flat, Math.min(TEXT, wish ?? TEXT, loose ? Infinity : (height - 2 * MARGIN_TIGHT) / over)), ...lines.map((t) => max / textWidth(t, 1))), gap = n && Math.min(Math.max(step, 1.45), ((2 * top) / cap - over) / n), foot = !n && over * cap > 2 * top ? -(ink[0][3] + ink[0][1]) / 2 : Math.max(-top / cap - ink.at(-1)[1] + n * gap, Math.min(top / cap - ink[0][3], (n * gap - 1) / 2)); // the capitals in the middle, accents and tails on the label
  return { cap, words: (align) => lines.flatMap((t, i) => write(t, cap, align === "left" ? -max / 2 : align === "right" ? max / 2 - textWidth(t, cap) : -textWidth(t, cap) / 2, (foot - i * gap) * cap)) };
}
const LEAD = 0.12, LINES = 3; // white between two lines, for capitals of 1
/** The ways to part a text at its spaces into n lines. */
const splits = (words, n) => (n === 1 ? [[words.join(" ")]] : words.slice(0, words.length - n + 1).flatMap((_, i) => splits(words.slice(i + 1), n - 1).map((rest) => [words.slice(0, i + 1).join(" "), ...rest])));
/** Words alone on the label, on the lines that were asked for or on those that give clearly larger letters. */
function lay(lines, height, max, wish, over) {
  if (lines.length > 1) return stack(lines, height, max, wish); let best = stack(lines, height, max, wish, over); const words = lines[0].split(/ +/); if (words.length > 12) return best;
  for (let n = 2; n <= Math.min(LINES, words.length); n++) for (const s of splits(words, n)) { const o = stack(s, height, max, wish); if (o.cap > best.cap * (best.lines === n ? 1 + 1e-9 : 1.15)) best = Object.assign(o, { lines: n }); }
  return best;
}
/** "M6 washer" or "M3x16" in two lines, both at the usual size, parted at a space or before the x of a length, where it takes the least width. Only the letters below the first line need to be low: the h of washer stands to the right of it. After a longer first line, M2.5, the second one starts further right for that. null: no room. */
function twoLines(text, x, max, most) {
  const ways = [...text.matchAll(/ +|(?<=\d)(?=x\d)/g)].map((m) => parted(text.slice(0, m.index), text.slice(m.index + m[0].length), x, max, most)).filter(Boolean), wide = (w) => { const b = bounds(w); return b[2] - b[0]; };
  return ways.length ? ways.reduce((a, b) => (wide(b) < wide(a) - 1e-6 ? b : a)) : null;
}
function parted(one, two, x, max, most) {
  const end = x + textWidth(one, TEXT) + GAP_FRONT, wide = textWidth(two, TEXT); if (!one.trim() || !two.trim() || end - GAP_FRONT > x + max + 1e-6) return null;
  const letters = write(two, TEXT, x, 0).map((g) => bounds([g])), first = bounds(write(one, TEXT, x, 0)), tall = Math.max(...letters.map((b) => b[3])), h = letters.find((b) => b[3] > tall - 0.5);
  for (const shift of [0, Math.max(0, end - h[0])]) {
    const high = Math.max(0, ...letters.filter((b) => b[0] + shift < end - 1e-6).map((b) => b[3])), foot = high + GAP_Y - first[1], top = Math.max(foot + first[3], tall), low = Math.min(...letters.map((b) => b[1])), y = -(top + low) / 2;
    if (top - low <= most + 1e-6 && shift + wide <= max + 1e-6) return [...write(one, TEXT, x, y + foot), ...write(two, TEXT, x + shift, y)];
  }
  return null;
}
/** The start of a text that fits. A number stays whole or goes: M10x16 becomes M10, never M10x1. */
function fitted(text, max, cap = TEXT) {
  let t = text; while (t && textWidth(t.trimEnd(), cap) > max) t = t.slice(0, -1);
  for (const m of text.matchAll(/(?:\bM\s?|[x×*]\s?|[#Øø]\s?)?\d+(?:[.,/-]\d+)*/gi)) if (m.index < t.length && t.length < m.index + m[0].length) { t = text.slice(0, m.index); break; }
  return t.trimEnd();
}
/** The words of a text that its short form lacks. */
const leftOut = (text, short) => { const kept = short.split(" "); return text.split(" ").filter((w) => !kept.includes(w)).join(" "); };
const NO_DRAWING = "No room for a drawing beside the whole text.";
/** item comes from spec.js: kind, text, length and s, the sizes. side = auto (shape, or lines where the shape would be cut), shape, outline, lines, length, width or none. front = left out: the whole head, or its tool hole where that has no room, true: the whole head first, so an automatic side view gives way to it, "hole": the tool hole without the edge of the head, false: none. show = "drawing": without words. Text alone comes here as kind text. The picture always comes after the words, never to the left of them. art = side (side view, nut or washer) + front (head from the front) + words. notes: what is not as asked. alone: the tool hole stands without its head. losses: those of the notes that say something is missing, words: short. cut: the picture is not complete. */
export function drawLabel(item, height, width = LABEL.width, margin = 0) {
  const o = placed(item, height, width, margin), b = !item.over && o.words.length && bounds(o.words), most = height / 2 - 0.3; if (!b || Math.max(b[3], -b[1]) <= most) return o;
  const k = Math.min(1, (height - 2 * MARGIN_TIGHT) / (b[3] - b[1])), words = o.words.map((g) => g.map((r) => r.map(([x, y]) => [b[0] + (x - b[0]) * k, (y - (b[1] + b[3]) / 2) * k]))), note = `No room for letters of ${mm(o.letters)} mm: they are ${mm(Math.floor(o.letters * k * 10) / 10)} mm high.`; // an accent and a tail in one word beside a drawing on a low label
  return { ...o, words, art: [...o.side, ...o.front, ...words, ...o.art.slice(o.side.length + o.front.length + o.words.length)], letters: o.letters * k, ...(k < 1 ? { notes: [...o.notes, note], losses: [...o.losses, { word: "smaller letters", note }] } : {}) };
}
function placed(item, height, width, margin) {
  if (wished || !item.letters || item.kind === "text" || item.show === "drawing") return laidOut(item, height, width, margin);
  const cut = (o) => o.losses.some((l) => l.word === "text cut"), over = (o) => { const b = o.words.length && bounds(o.words); return b && (b[3] > height / 2 - MARGIN_TIGHT + 1e-6 || b[1] < MARGIN_TIGHT - height / 2 - 1e-6); }; let o, cap = item.letters;
  try { // letters beside a drawing: the whole layout with this height in the place of the usual one, or with the largest that leaves the text whole
    for (wished = true; ; cap = Math.max(Math.min(USUAL_TEXT, item.letters), Math.ceil(cap * 2 - 1.001) / 2)) { TEXT = cap; o = laidOut({ ...item, letters: cap }, height, width, margin); if (cap <= Math.min(USUAL_TEXT, item.letters) + 1e-6 || !(cut(o) || over(o))) break; }
  } finally { TEXT = USUAL_TEXT; wished = false; }
  if (cap > item.letters - 0.05 || cut(o) || o.losses.some((l) => l.word === "smaller letters")) return o; const note = `No room for letters of ${mm(item.letters)} mm: they are ${mm(o.letters ?? cap)} mm high.`;
  return { ...o, notes: [note, ...o.notes], losses: [{ word: "smaller letters", note }, ...o.losses] };
}
function laidOut(item, height, width, margin) {
  if (item.code) return withCode(item, height, width, margin);
  if (margin > MARGIN_X) { // more white all round: the drawing of a smaller label, in the middle of this one
    const tenth = (v) => Math.floor(v * 10 + 1e-6) / 10, x = Math.max(MARGIN_X, Math.min(margin, tenth((width - 12) / 2))); let y = Math.max(MARGIN_Y, Math.min(margin, tenth((height - 6.6) / 2))); // 6.6: capitals of 5 with tails
    const inner = () => drawLabel({ ...item, over: y > MARGIN_Y + 1e-6 }, height - 2 * (y - MARGIN_Y), width - 2 * (x - MARGIN_X)), white = (o) => { const b = bounds(o.art); return o.art.length ? height / 2 - Math.max(b[3], -b[1]) : Infinity; };
    let o = inner(); while (white(o) < MARGIN_TIGHT - 1e-6 && y > MARGIN_Y + 1e-6) { y = Math.max(MARGIN_Y, y - 0.1); o = inner(); } // an accent on a capital, higher than what was counted
    const least = Math.min(y, white(o)), less = least < margin - 0.25 || y < margin - 1e-6 ? `above and below: it is ${mm(tenth(least > y - 0.25 ? y : least))} mm there` : x < margin - 1e-6 ? `at the sides: it is ${mm(x)} mm there` : "";
    return { ...o, height, width, notes: [...(less ? [`No room for a margin of ${mm(margin)} mm ${less}.`] : []), ...o.notes] };
  }
  if (item.free && item.kind !== "text") return shapeOnly(item, height, width);
  if (item.front === "inside" && item.kind === "screw") { // the tool hole in the head of the side view: nothing beside the shank, so there is more room for it
    if (item.s.drive === "none" || item.s.shape === "none") return drawLabel({ ...item, front: undefined }, height, width);
    const o = drawLabel({ ...item, front: false }, height, width), at = o.kind === "screw" && o.mode === "shape" && o.side.length && !o.losses.some((l) => l.word === "head cut") && inHead(item.s, o.side[0][0]);
    if (at) {
      const [[body, ...rest], ...more] = o.side, side = [[body, ...rest, ...at.hole.map((h) => h[0])], ...more, ...at.hole.flatMap((h) => h.slice(1).map((pin) => [[...pin]]))]; if (at.size < 1 - 1e-6) o.notes.push(`The tool hole is drawn at ${Math.round(100 * at.size)} % of its size: the head has no room for more.`);
      return { ...o, side, art: [...side, ...o.words], inHead: at };
    }
    if (o.kind === "text" || o.mode === "none") return o; const beside = drawLabel({ ...item, front: "hole", tried: true }, height, width), why = o.mode === "shape" ? "No room for the tool hole in the head" : "The tool hole in the head needs the full shape"; if (beside.front.length) beside.notes.push(`${why}: it stands beside it.`); return beside;
  }
  if (item.front === true && item.kind === "screw") { // the head was asked for by name
    const { front, ...rest } = item, free = (item.side ?? "auto") === "auto" && item.s.shape !== "none", as = (way) => drawLabel({ ...rest, ...way }, height, width), usual = as({}), drawn = (o) => o.front.length > 0 && !o.alone && !o.losses.some((l) => l.word === "text cut");
    if (item.s.shape === "none" || drawn(usual)) return usual; const gave = "No room for the side view beside the head.";
    const o = free && [as({ side: "lines" }), as({ side: "none" })].find(drawn); if (o) { if (o.mode === "none") { o.losses = [{ word: "no side view", note: gave }, ...o.losses]; o.notes = [gave, ...o.notes]; } return o; }
    const small = "No room for the whole head: only the tool hole is drawn."; if (usual.alone) { usual.notes = [small, ...usual.notes.filter((n) => n !== small)]; usual.losses = [{ word: "no head", note: small }, ...usual.losses]; } return usual;
  }
  const notes = [...(item.notes || [])], W = width / 2 - MARGIN_X, top = height / 2 - MARGIN_Y, floor = -top, tallest = height - 2 * MARGIN_TALL, E = 1e-6, room = 2 * W, s = item.s; const auto = (item.side ?? "auto") === "auto"; let mode = auto ? "shape" : item.side; const v = mode === "length" ? lengthLine : s; // v = what is seen from the side, s = the real part
  if (mode === "outline" && s.shape === "none") mode = "lines"; const shaped = mode === "shape" || mode === "outline", view = (...a) => (mode === "outline" ? headLines(...a) : sideView(...a).map((p) => [p])); // outline takes the same room as the whole shape
  const lines = String(item.text).split("\n").map(known).filter((t) => t.trim()); let text = lines.join(" "), kind = item.kind, side = [], seen = [], words = [], cut = false, alone = false, smaller, high; const losses = [], lose = (word, note) => { losses.push({ word, note }); notes.push(note); };
  const lost = [...new Set([...item.text].filter((c) => !GLYPHS[c] && c !== "\n"))].join(" ");
  if (lost && item.show !== "drawing") notes.push(`Not in the font, left out: ${lost}`);
  const shorten = (max) => { const full = text; text = fitted(text, max + E); if (text !== full) { cut = true; lose("text cut", `Too long: "${full.slice(text.length).trim()}" is left out.`); } };
  const keyed = kind === "screw" && s.drive !== "none" && item.front !== false, asked = kind === "screw" && item.front !== false && !(keyed && item.front === "hole"); // asked: the whole head from the front. keyed: there is a tool hole to show, with or without the head
  const size = (whole) => { const b = bounds(headFront(s, 0, 0, whole)); return [b[2] - b[0], b[3] - b[1]]; }, holeGaps = keyed && ["cross", "pozi", "combo", "triwing", "spanner"].includes(s.drive) ? [3, 2] : [2]; // a cross close to a number reads as a plus, two holes as a colon
  /** A place for the front view at the right: beside the words, else in the middle, else high. boxes = what is drawn already, the line of a size first and its end strokes after it. */
  const seat = (whole, boxes, words, right = W) => {
    const [w, h] = size(whole);
    for (const apart of whole ? [2] : holeGaps) for (const [edge, gap] of [[MARGIN_Y, GAP_Y], [MARGIN_TIGHT, GAP_TIGHT]]) { const most = height / 2 - edge - h / 2; if (most < -E) continue;
      for (const at of [right, ...(boxes.length === 3 ? [boxes[2][0] - GAP_FRONT] : [])]) for (const y of [...(h > TEXT + 1.5 ? [0] : []), (words[1] + words[3]) / 2, 0, most]) {
        const x = at - w / 2; if (Math.abs(y) > most + E || at - w - words[2] < apart - E || at - w < -W - E) continue;
        if (boxes.some((b) => { const dx = Math.max(b[0] - at, at - w - b[2]), dy = Math.max(b[1] - y - h / 2, y - h / 2 - b[3]); return dx < GAP_FRONT - E && dy < gap - E; })) continue;
        return headFront(s, x, y, whole);
      } }
    return null;
  };
  const holeOnly = (art) => { if (art) { seen = art; alone = true; if (asked) notes.push(`No room for the whole ${s.shape === "none" ? "end" : "head"}: only the tool hole is drawn.`); } return Boolean(art); };
  const noFront = () => { const inside = keyed && s.shape !== "none" && !item.tried && mode === "shape" && drawLabel({ ...item, side: "shape", front: "inside" }, height, width).inHead; const way = keyed && !inside && [["lines", "Lines"], ["none", "None"]].slice(mode === "none" ? 2 : mode === "lines" || mode === "length" ? 1 : 0).find(([side]) => drawLabel({ ...item, side }, height, width).front.length); if (keyed) lose("no tool hole", `No room for the tool hole.${inside ? " There is room for it in the head." : way ? ` There is room when the side view is "${way[1]}".` : ""}`); else if (asked) notes.push("No room for the head from the front."); };
  const across = kind === "screw" ? (mode === "lines" || mode === "width" ? 2 * s.d : shaped || mode === "length" ? v.head + v.d : 0) : kind === "text" ? 0 : (s.flats ?? s.outer) + s.hole + 1.2, shows = kind === "screw" || kind === "text" ? [] : views(item, tallest);
  if (across > 2 * tallest + E || (kind === "insert" && s.outer > tallest + SNUG) || (shows.length && shows.at(-1).wide > width - 2 * MARGIN_TALL + E)) { lose("too big", `Too big for this label${kind === "insert" ? "" : ", even cut"}.${kind === "screw" ? " No side view." : " Text only."}`); if (kind === "screw") mode = "none"; else kind = "text"; }

  const tooLong = (L, under, drawn) => { cut = true; lose("shortened", view(v, 0, 0, under, drawn).length > 1 || mode === "lines" ? `Too long for the label: a piece is left out. The real length is ${mm(L)} mm.` : `Too long for the label: ${mm(L - under + drawn)} of ${mm(L)} mm drawn, cut at the zigzag.`); };
  const headCut = (off) => { cut = true; lose("head cut", `The head is ${mm(v.head)} mm wide: ${mm(off)} mm is cut off at the zigzag.`); };

  const bare = item.show === "drawing"; // no words: the drawing has the label for itself
  if (bare && kind === "screw") { // side view at the left, front view at the right, both in the middle, or the side view low and the front view high
    const L = item.length, line = mode === "lines", none = mode === "none" || mode === "width", under = shaped && whole(v.shape) ? L - v.height : L, start = shaped || mode === "length" ? v.height : 0, drawn = Math.min(under, room - start), h = line ? s.d / 2 : v.head / 2, over = 2 * h - tallest;
    const at = (y) => (none ? (mode === "width" ? [[widthLine(s.d, -W + WIDE / 2, 0)]] : []) : line ? sizeLines(s.d, L, -W, y, drawn).map((p) => [p]) : view(v, -W, y, under, drawn).map((one) => trim(one, -tallest / 2)));
    const boxes = (y) => { if (mode === "width") return [bounds(at(0))]; if (none) return []; const a = line ? LINE / 2 : v.d / 2, q = line ? Math.min(TICK, s.d) / 2 : h, e = -W + start + drawn; return [[-W, y - a, e, y + a], [-W, y - h, -W + (line ? Math.max(LINE, wideOf(drawn)) : Math.max(start, LINE)), y + h], ...(line || mode === "length" ? [[e - LINE, y - q, e, y + q]] : [])]; };
    const mid = over > E ? tallest / 2 - h : 0, places = none || over > E ? [mid] : [0, h - top, h - tallest / 2]; let y = mid, front = null;
    for (const all of [...(asked ? [true] : []), ...(keyed ? [false] : [])]) for (const p of places) if (!front && (front = seat(all, boxes(p), [0, 0, -99, 0]))) { y = p; if (all) seen = front; else holeOnly(front); }
    side = at(y); if (!front) noFront(); if (!none && over > E) headCut(over); if (!none && drawn < under) tooLong(L, under, drawn);
    if (!side.length && !seen.length) { kind = "text"; notes.push("Nothing to draw here, so the label says what it is."); }
  } else if (kind === "screw" && mode === "lines") { // text, below it the length with the width at the head, front view at the right
    const L = item.length, t = s.d / 2, drawn = Math.min(L, room), k = LINE / 2, q = Math.min(TICK, s.d) / 2, ys = write(text, TEXT, 0, 0).flat(2).map((p) => p[1]), past = (d) => (d > 0.15 ? d : 0), tail = past(-Math.min(0, ...ys)), high = past(Math.max(TEXT, ...ys) - TEXT), w = textWidth(text, TEXT);
    let most = WIDE; const wide = () => Math.max(LINE, wideOf(drawn, most)), boxes = (x, y) => [[x, y - k, x + drawn, y + k], [x, y - t, x + wide(), y + t], [x + drawn - LINE, y - q, x + drawn, y + q]], done = (x, y, wx, foot, front, whole) => { side = sizeLines(s.d, L, x, y, drawn, most).map((p) => [p]); words = write(text, TEXT, wx, foot); if (whole) seen = front; else if (front) holeOnly(front); else noFront(); if (drawn < L) tooLong(L, L, drawn); return true; };
    const round = Math.max(0, -Math.min(0, ...ys)); // round digits reach a little below the line
    const place = (whole, [edge, near]) => { const gap = tail ? near : Math.max(near, 0.46 + round), top = height / 2 - edge, none = whole === null;
      for (const beside of [0, WIDE, NARROW]) { // the width stands below the text, or, for a thick part, beside its feet
        most = beside || WIDE; const lead = beside && wide() + GAP_FRONT, reach = lead ? k : t, total = TEXT + high + tail + gap + reach + t; if (total > 2 * top + E || w > room - lead + E) continue;
        const foot = top - (2 * top - total) / 2 - TEXT - high, y = foot - tail - gap - reach, x = -W + lead; if (lead && drawn - LINE - lead - w < GAP_FRONT) continue;
        for (const [f, a] of none ? [[foot, y]] : [[foot, y], [Math.min(top - TEXT - high, foot), -top + t]]) { const front = none ? [] : seat(whole, boxes(-W, a), [x, f, x + w, f + TEXT]); if (front) return done(-W, a, x, f, none ? null : front, whole); }
      }
      most = WIDE; if (w + GAP_X + L > room + E) return false; // a short thick part: the lines beside the text, the front view above them or between
      const x = W - L, box = [-W, -TEXT / 2, -W + w, TEXT / 2]; if (none) return done(x, 0, -W, -TEXT / 2, null, null);
      const front = seat(whole, boxes(x, -top + t), box); if (front) return done(x, -top + t, -W, -TEXT / 2, front, whole); const between = seat(whole, [], box, x - GAP_X); return between ? done(x, 0, -W, -TEXT / 2, between, whole) : false; };
    const usual = [MARGIN_Y, GAP_Y], tight = [MARGIN_TIGHT, GAP_TIGHT]; if (![...(asked ? [true] : []), ...(keyed ? [false] : []), null].some((whole) => place(whole, usual) || place(whole, tight))) return drawLabel({ ...item, side: "length", notes: [...notes, "No room for the width beside this text. Length only."] }, height, width);
  } else if (kind === "screw" && (mode === "width" || mode === "none")) { // the line stands at the right edge, away from the text: beside a number it would read as a 1
    const bar = mode === "width" ? WIDE : 0, right = W - (bar && bar + GAP_X), box = [-W, -TEXT / 2, -W + textWidth(text, TEXT), TEXT / 2]; if (bar) side = [[widthLine(s.d, W - bar / 2, 0)]];
    const head = asked && s.head <= tallest + E && textWidth(text, TEXT) <= room - (W - right) - frontWidth(s) - 2 + E; if (head) seen = headFront(s, right - frontWidth(s) / 2, 0); else if (!(keyed && holeOnly(seat(false, [], box, right)))) noFront();
    if (!bar && !seen.length) kind = "text"; else { const max = seen.length ? bounds(seen)[0] + W - 2 : room - bar - 2; shorten(max); words = large(text, height, max, -W); high = words.cap; }
  } else if (kind === "screw") {
    const L = item.length, r = v.d / 2, h = v.head / 2, fw = asked ? frontWidth(s) : 0, fh = asked ? s.head : 0, x = -W, u = x + v.height, start = v.height ? u + 0.7 : x, under = whole(v.shape) ? L - v.height : L, e = u + under; // e = tip of the screw when it lies on the left
    const ys = write(text, TEXT, 0, 0).flat(2).map((p) => p[1]), past = (d) => (d > 0.15 ? d : 0), tail = past(-Math.min(0, ...ys)), tall = TEXT + tail + past(Math.max(TEXT, ...ys) - TEXT); // tail: of a y or a comma. tall: with tails and accents, round letters do not count. A tail may come a little closer
    const gapY = tail ? GAP_TIGHT : GAP_Y, rim = tail ? tallest / 2 : top, frontless = (boxes, x, foot) => { if (!(keyed && holeOnly(seat(false, boxes, [x, foot, x + textWidth(text, TEXT), foot + TEXT])))) noFront(); };
    if (mode === "length" && tall + gapY + TICK <= 2 * rim + E) { // text, the line below it with its strokes clear of the text, front view at the right
      shorten(2 * W); const drawn = Math.min(L, 2 * W), foot = (TICK + gapY - tall) / 2 + tail; let end = h; const above = W - fw - GAP_FRONT < x + drawn; let axis = -(tall + gapY + TICK) / 2 + h, face = above || fh <= TEXT + 1.5 ? Math.min(foot + TEXT / 2, top - fh / 2) : 0, front = asked;
      const mid = W - fw / 2, tick = Math.min(Math.max(mid, x + drawn - LINE), x + drawn), clear = () => face - fh / 2 >= axis + r + GAP_TIGHT - E && Math.hypot(mid - tick, face - axis - end) >= fw / 2 + GAP_TIGHT - E; // the line, and the stroke at its end
      if (above && !clear()) { face = height / 2 - MARGIN_TIGHT - fh / 2; const set = (t) => { end = t; axis = Math.min(axis, MARGIN_TIGHT + t - height / 2); }; set(h); if (!clear()) set(TICK_MIN / 2); } // both to the edge
      if (fh > tallest + E || (above && !clear()) || room - fw - textWidth(text, TEXT) < 2 - E) { front = false; end = h; axis = -(tall + gapY + TICK) / 2 + h; }
      side = sideView({ ...v, head: 2 * end }, x, axis, L, drawn).map((p) => [p]); words = write(text, TEXT, x, foot); if (front) seen = headFront(s, W - fw / 2, face); else frontless([[x, axis - r, x + drawn, axis + r], [x, axis - end, x + LINE, axis + end], [x + drawn - LINE, axis - end, x + drawn, axis + end]], x, foot);
      if (drawn < L) tooLong(L, L, drawn);
    } else if (shaped && !item.beside && v.d + gapY + tall <= 2 * rim + E && rim - tall - gapY - r + h <= tallest / 2 + E) { // the shank fits under the text: side view below, front view to the right of the text
      shorten(W - start);
      const drawn = Math.min(under, W - u), above = asked && W - fw - GAP_FRONT < e, w = textWidth(text, TEXT); // above: the shank runs on under the front view
      const free = rim - (h + r + gapY + tall) / 2, slim = (height - h - r - gapY - tall) / 2, tight = (height - h - r - GAP_TIGHT - fh) / 2;
      let foot = rim - Math.max(0, free) - tall + tail, axis = foot - tail - gapY - r, low = -rim;
      if (free < -E && slim >= MARGIN_TIGHT - E) { foot = height / 2 - slim - tall + tail; axis = foot - tail - gapY - r; low = axis - h; } // a slightly smaller white edge saves the head
      let face = Math.min(Math.max(foot + TEXT / 2, above ? axis + r + gapY + fh / 2 : -99), top - fh / 2), front = asked && (!above || fh <= TEXT || top - fh - gapY >= axis + r - E);
      if (above && fh > TEXT && tall === TEXT && tight >= MARGIN_TIGHT - E) { front = true; face = height / 2 - tight - fh / 2; axis = face - fh / 2 - GAP_TIGHT - r; low = axis - h; foot = Math.min(top - TEXT, face - TEXT / 2); }
      if (!above && fh > TEXT + 1.5) face = 0; // a big head stands beside the shank as well
      if (fh > tallest + E || W - fw - (start + w) < 2 - E) front = false; // closer than 2 mm the head reads as one more zero
      const missing = low - (axis - h);
      if (missing > E || drawn < under) { // the part is not whole: beside the text it may be
        const o = drawLabel({ ...item, beside: true }, height, width); if (!o.losses.some((l) => [...CUTS, "text cut"].includes(l.word))) return o;
      }
      side = view(v, x, axis, under, drawn).map((one) => trim(one, low)); words = write(text, TEXT, start, foot);
      if (front) seen = headFront(s, W - fw / 2, face); else frontless([[x, axis - h, u, axis + h], [u, axis - r, u + drawn, axis + r]], start, foot);
      if (missing > E) headCut(missing);
      if (drawn < under) tooLong(L, under, drawn);
    } else { // side view to the right of the text, the head from the front between them, or the tool hole alone
      shorten(room - v.height - GAP_X - 4); const w = textWidth(text, TEXT), left = (apart) => { const free = room - v.height - GAP_X - w - (apart ? size(false)[0] + apart : 0); return under > free && under <= free + 0.1 ? under : free; }; // 0.1 is not worth a cut
      const face = asked && under <= left(0) + E && seat(true, [], [-W, -TEXT / 2, -W + w, TEXT / 2], W - v.height - under - GAP_X), /* the whole part first, then its tool hole */ apart = !face && keyed && holeGaps.find((g) => left(g) >= (under <= left(0) + E ? under : Math.min(under, 4)) - E), hole = apart && seat(false, [], [-W, -TEXT / 2, -W + w, TEXT / 2], W - v.height - Math.min(under, left(apart)) - GAP_X), drawn = Math.min(under, left(hole ? apart : 0)), over = v.head - tallest, axis = over > E ? tallest / 2 - h : 0;
      side = view(v, W - v.height - drawn, axis, under, drawn).map((one) => trim(one, -tallest / 2)); words = write(text, TEXT, x, -TEXT / 2);
      if (face) seen = face; else if (!holeOnly(hole)) noFront();
      if (over > E) headCut(over);
      if (drawn < under) tooLong(L, under, drawn);
    }
  } else if (kind !== "text") {
    const says = [text, ...(!bare && item.brief ? [item.drawn ?? item.brief] : [])], room = (text) => (view) => { const tight = item.short && !bare && textWidth(item.short, TEXT) > 2 * W - view.wide - GAP_X + E, edge = tight ? width / 2 - MARGIN_TALL : W, left = bare ? Infinity : 2 * edge - view.wide - (tight ? GAP_FRONT : GAP_X); return { text, view, tight, edge, left, whole: bare ? view.wide <= width - 2 * MARGIN_TALL + E : textWidth(text, TEXT) <= left + E, lines: !bare && item.short && textWidth(text, TEXT) > left ? twoLines(text, -edge, left, 2 * top) : null }; }; // tight: a small label, a little less white saves the drawing. brief: M4 lock for M4 lock nut. drawn: M4 washer for M4 spring washer, whose drawing shows the gap (M4 spring would be a spring)
    const all = says.flatMap((t) => shows.map(room(t))), best = all.find((o) => o.whole) ?? all.findLast((o) => o.lines) ?? all.find((o) => !o.tight && (item.short || o === all.at(-1))) ?? all.at(-1), { view: { wide, tall, draw, end }, tight, edge, left, lines } = best; // the text on one line first, then both views
    const over = kind === "insert" ? 0 : tall - tallest, y = over > 0 ? tallest / 2 - tall / 2 : 0; // an insert cut in two would be something else
    if (tight && textWidth(item.short, TEXT) > left + E) { return drawLabel({ ...item, kind: "text", missing: NO_DRAWING }, height, width); }
    const less = best.text !== text ? best.text : text, now = !bare && !lines && textWidth(less, TEXT) > left && item.short ? item.short : less; if (now !== text) { const gone = leftOut(text, now); notes.push(`No room for the word${gone.includes(" ") ? "s" : ""} "${gone}" beside the real size, so the label says ${now}.`); text = now; }
    if (!lines && !bare && !item.short && textWidth(text, TEXT) > left + E) { const alone = drawLabel({ ...item, kind: "text", missing: NO_DRAWING }, height, width); if (!alone.losses.some((l) => l.word === "text cut")) return alone; } // own words: whole, without the drawing
    if (!lines) shorten(left);
    if (over > E) { cut = true; lose("cut", `${mm(tall)} mm is taller than the label: ${mm(over)} mm is cut off at the zigzag.`); }
    const x = bare ? -wide / 2 : edge - wide; side = [draw(x, y, -tallest / 2)]; if (end) seen = [end(x, y, -tallest / 2)]; words = bare ? [] : lines ?? write(text, TEXT, -edge, -TEXT / 2);
  }
  if (kind === "text") {
    if (item.missing) lose("no drawing", item.missing);
    const least = Math.min(USUAL_TEXT, item.letters ?? USUAL_TEXT), centred = (w) => { const b = w && bounds(w); return w && w.map((g) => g.map((r) => r.map(([x, y]) => [x - (item.align === "left" ? b[0] + W : item.align === "right" ? b[2] - W : (b[0] + b[2]) / 2), y]))); };
    let o = lines.length ? lay(lines, height, room, item.letters, item.over) : null, split = null; const parts = lines.length;
    if (o && o.cap < least - E) split = lines.length === 2 ? centred(parted(...lines, -W, room, 2 * top)) : lines.length === 1 ? centred(twoLines(text, -W, room, 2 * top)) : null;
    if (split && lines.length === 2) { const b = bounds(split); if (b[2] - b[0] > 0.8 * textWidth(lines.join(" "), least)) split = null; } // the second line would stand beside the first, only a little lower
    if (split) { const k = Math.min(1, (item.letters ?? TEXT) / TEXT); words = k < 1 ? centred(split.map((g) => g.map((q) => q.map(([x, y]) => [x * k, y * k])))) : split; high = TEXT * k; if (item.letters > TEXT + 0.05) lose("smaller letters", `No room for letters of ${mm(item.letters)} mm: they are ${mm(TEXT)} mm high.`); } else if (o) {
      if (o.cap < least - E && Math.floor(o.cap * 10) / 10 >= LETTERS.min) smaller = Math.floor(o.cap * 10) / 10;
      if (o.cap < least - E && lines.length > 1) { const flat = lay([text], height, room, item.letters); if (flat.cap >= least - E || lines.every((t) => textWidth(t, least) <= room + E)) { lose("one line only", `No room for ${parts} lines: ${parts} lines need ${o.cap >= LETTERS.min - E ? "lower letters or " : ""}a higher label.`); o = flat; } }
      const short = [item.brief, item.plain, item.short].find((t) => t && textWidth(t, least) <= room + E); if (o.cap < least - E && short) { const gone = leftOut(text, short); lose("no word", `No room for ${short === item.plain ? "the length" : `the word${gone.includes(" ") ? "s" : ""} "${gone}"`}, so the label says ${short}.`); text = short; o = lay([text], height, room, item.letters); }
      if (o.cap < least - E && Math.floor(o.cap * 10) / 10 >= LETTERS.min && (textWidth(text, least) <= room + E || !fitted(text, room, least))) { smaller = undefined; lose("smaller letters", `No room for letters of ${mm(least)} mm: they are ${mm(Math.floor(o.cap * 10) / 10)} mm high.`); } // accents and tails on a low label, or one long number: whole, or there would be nothing left
      else if (o.cap < least - E) { const full = text; text = fitted(text, room, least); cut = true; lose("text cut", `Too long: capitals would be smaller than ${mm(least)} mm. "${full.slice(text.length).trim()}" is left out.`); o = text ? stack([text], height, room, item.letters) : null; }
      else if (item.letters && o.cap < item.letters - 0.05) lose("smaller letters", `No room for letters of ${mm(item.letters)} mm: they are ${mm(Math.floor(o.cap * 10) / 10)} mm high.`);
      if (o) { words = o.words(item.align); high = o.cap; }
    }
    if (words.length && (["top", "bottom"].includes(item.vertical))) { const b = bounds(words); words = moved(words, 0, item.vertical === "top" ? Math.max(0, top - b[3]) : Math.min(0, -top - b[1])); }
  }
  if (item.kind === "screw" && auto && !item.beside && losses.some((l) => CUTS.includes(l.word))) { // automatic: the lines show the real length where the full shape would be cut
    const note = "No room for the full shape: length and width only, at real size.", o = drawLabel({ ...item, side: "lines", notes: [...(item.notes || []), note] }, height, width);
    if (!o.losses.length && o.mode === "lines") return o;
  }
  if (item.kind === "screw" && auto && !item.beside && !bare && losses.some((l) => l.word === "text cut")) { // a cut size says nothing: the whole text comes first, with the lines or without any drawing
    const o = [{ side: "lines" }, { side: "none", front: false, missing: NO_DRAWING }].map((way) => drawLabel({ ...item, ...way }, height, width)).find((o) => o.mode === (o.missing ? "none" : "lines") && !o.losses.some((l) => ["text cut", ...CUTS].includes(l.word)));
    if (o) return o;
    const alone = drawLabel({ ...item, side: "none", front: false, missing: "No room for a drawing." }, height, width); if (!/\d/.test(text) && /\d/.test(alone.label)) return alone; // at least the diameter
  }
  if (item.side === "outline" && losses.some((l) => l.word === "too big")) { // no room for the head from the side, even cut: the lines alone
    const o = drawLabel({ ...item, side: "lines" }, height, width), note = "No room for the head from the side: length and width only."; const own = (item.notes || []).length; return { ...o, notes: [...o.notes.slice(0, own), note, ...o.notes.slice(own)], losses: [{ word: "no head from the side", note }, ...o.losses] };
  }
  if (lines.length > 1 && kind !== "text" && item.show !== "drawing") notes.push("Beside a drawing the text stands on one line. Text only keeps its lines.");
  const first = losses.map((l) => l.note), rest = notes.filter((n) => !first.includes(n)), given = rest.splice(0, (item.notes || []).length); // what is missing comes first
  if (losses.some((l) => l.word === "head cut") && losses.some((l) => l.word === "shortened")) { first.splice(0, first.length, `Too long for the label, and the head is too wide: ${mm(item.length)} mm long, the head is ${mm(v.head)} mm wide.`, ...losses.filter((l) => !["head cut", "shortened"].includes(l.word)).map((l) => l.note)); rest.length = 0; for (const l of losses) if (["head cut", "shortened"].includes(l.word)) l.note = first[0]; }
  notes.splice(0, notes.length, ...given, ...first, ...rest);
  return { ...item, notes, losses, alone, mode, kind, label: text, side, front: seen, words, art: [...side, ...seen, ...words], cut, smaller, letters: high ?? (words.length ? TEXT : undefined), height, width };
}

// ---------- shape only: one clear drawing for every size of a part, not to scale
/** Up to which length a part is drawn short, and up to which medium, in mm. Our own choice: the lengths in the menus fall into three groups of about the same size. */
export const TYPICAL = { metal: [12, 30], wood: [25, 50], drywall: [35, 55], nail: [35, 70] };
const BARS = [3.6, 5.6, 7.6], FREE_HEIGHT = 11.15, FREE_WIDE = 17, FREE_TALL = 8.8; // what is seen of the shank. The drawings are made for a label of 11 mm: the widest and the highest one
const FREE_HEADS = { cap: [8, 5.2], button: [8.4, 4.2], pan: [8, 5.1], countersunk: [8.4, 3.3], cheese: [8, 4.6], hex: [8, 3.8], round: [8.4, 4.2], bugle: [8.4, 3.6], flat: [6.6, 1.6], lost: [3.8, 1.9], clout: [8.4, 1] }; // width and height: thick enough to hold the tool hole, thicker than real heads
const FREE_FIT = { button: 0.84, round: 0.84, pan: 0.9, countersunk: 0.8, bugle: 0.8 }; // smaller tool holes for heads that are round or pointed: they stay in the head
const FREE_TOOLS = { hex: 4, torx: 4.6, cross: 5, pozi: 5.2, slot: 1.3, square: 3.8, combo: 4, hexpin: 4.4, torxpin: 5, triangle: 3.6, triwing: 5.2, pentalobe: 4.6, spanner: 5 };
const PITCH = 1.2, THREAD_DEEP = 0.5; // deep enough for a nozzle of 0.4
/** The outline of a screw with a thread: teeth along both edges of the shank from x0 on, also along the point. */
function threaded(ring, x0, y = 0) {
  const end = Math.max(...ring.map((p) => p[0])), low = ring.filter((p) => p[1] < y), up = ring.filter((p) => p[1] > y), teeth = [];
  const radius = (x) => { for (let i = 1; i < low.length; i++) { const [a, p] = low[i - 1], [b, q] = low[i]; if (b > a && x >= a - 1e-9 && x <= b + 1e-9) return y - p - ((q - p) * (x - a)) / (b - a); } return 0; };
  for (let x = x0; x + PITCH <= end + 1e-6; x += PITCH) { const deep = radius(x + PITCH / 2) - THREAD_DEEP; if (deep < WALL) break; teeth.push([x + 0.1, radius(x + 0.1)], [x + PITCH / 2, deep], [x + PITCH - 0.15, radius(x + PITCH - 0.15)]); }
  const last = teeth.length ? teeth.at(-1)[0] : x0, before = (p) => p[0] <= x0 + 1e-6, after = (p) => p[0] > last + 1e-6;
  return [...low.filter(before), ...teeth.map(([x, r]) => [x, y - r]), ...low.filter(after), ...up.filter(after), ...teeth.map(([x, r]) => [x, y + r]).reverse(), ...up.filter(before)];
}
/** A hexagon with a tool hole has no room for its edges: its cut corners tell it from a round head. */
const cutCorners = (ring, c) => ring.flatMap(([x, y]) => (x < 1e-6 ? (y < 0 ? [[0, y + c], [c, y]] : [[c, y], [0, y - c]]) : [[x, y]]));
/** The drawing alone: { side, front, wide }, from x = 0 to wide, its middle at y = 0. A screw lies with its head at the right and the tool hole in it. */
function plainShape({ kind, s, free, length }) {
  if (kind !== "screw") {
    if (kind === "washer") { const p = { outer: 7.6, hole: 3.9 }; return { side: [(s.shape === "spring" ? springWasher : washer)(p, 0, 0)], front: [], wide: p.outer }; }
    if (kind === "insert") { const long = 7.4, p = { outer: 9, hole: 5.4, pilot: 7.8 }; return { side: [insertSide(p, long, 0, 0)], front: [], wide: long }; }
    if (s.shape === "square") return { side: [squareNut({ flats: 7.4, hole: 4.2 }, 0, 0)], front: [], wide: 7.4 };
    if (s.shape === "lock") { const p = { flats: 7.4, body: 3.2, high: 5.4, collar: 6.5 }; return { side: [lockSide(p, 0, 0, true)], front: [], wide: p.high }; }
    return { side: [nut({ flats: 7.6, hole: 4.2 }, 0, 0)], front: [], wide: 7.6 };
  }
  const rod = s.shape === "none", nail = free === "nail", tool = s.drive && s.drive !== "none", [head, height] = rod ? [5, 0] : s.shape === "hex" && tool ? [8, 5.2] : FREE_HEADS[s.shape], p = { shape: s.shape, head, height, d: rod ? 5 : nail ? 2.4 : s.tip ? 3.6 : 4.2, drive: s.drive, socket: FREE_TOOLS[s.drive] * (s.drive === "slot" ? 1 : FREE_FIT[s.shape] ?? 1), tip: s.tip };
  const [short, medium] = TYPICAL[free], bar = BARS[length <= short ? 0 : length <= medium ? 1 : 2] + (s.tip ? 1.2 : 0), block = sideView(p, 0, 0, bar)[0], smooth = s.shape === "hex" && tool ? cutCorners(block, 1.1) : block, body = nail ? smooth : threaded(smooth, height + 0.2), hole = !rod && tool ? inHead(p, smooth)?.hole : undefined;
  const wide = height + bar, flip = (r) => r.map(([x, y]) => [wide - x, y]).reverse(), edge = 0.6; // a hexagon from the side shows its edges, else it is the block of a socket cap
  const white = hole ? hole.map((h) => flip(h[0])) : s.shape === "hex" ? [-2, 2].map((y) => [[wide - height + edge, y - 0.3], [wide - edge, y - 0.3], [wide - edge, y + 0.3], [wide - height + edge, y + 0.3]]) : [];
  const side = [[flip(body), ...white], ...(hole || []).flatMap((h) => h.slice(1).map((pin) => [flip(pin)]))];
  if (!rod || s.drive === "none") return { side, front: [], wide };
  const end = 6.4; return { side, front: headFront({ ...p, head: end, tip: false, socket: { hex: 3.4, slot: 1.2 }[s.drive] ?? 0.55 * end }, wide + 1 + end / 2, 0), wide: wide + 1 + end }; // no head to put it in: the end stands beside it
}
/** Text at the left, the drawing at the right. All drawings on labels of one size are equally large, and grow with a higher label. */
function shapeOnly(item, height, width) {
  const W = width / 2 - MARGIN_X, top = height / 2 - MARGIN_Y, bare = item.show === "drawing", notes = [...(item.notes || [])], shape = plainShape(item), full = String(item.text).split("\n").map(known).filter((t) => t.trim()).join(" "), lost = [...new Set([...item.text].filter((c) => !GLYPHS[c] && c !== "\n"))].join(" ");
  const low = Math.min(1, (height - 2 * MARGIN_TALL) / FREE_TALL), grown = Math.max(1, Math.min(height / FREE_HEIGHT, width / LABEL.width)), usual = TEXT;
  const done = (k, text, words, x) => { const put = (all) => all.map((rings) => rings.map((r) => r.map(([a, b]) => [x + a * k, b * k]))), side = put(shape.side), front = put(shape.front);
    if (!bare && lost) notes.push(`Not in the font, left out: ${lost}`); if (!bare && text !== full) { const gone = leftOut(full, text); notes.push(`No room for the word${gone.includes(" ") ? "s" : ""} "${gone}" beside the drawing, so the label says ${text}.`); } if (!bare && String(item.text).trim().includes("\n")) notes.push("Beside a drawing the text stands on one line. Text only keeps its lines.");
    return { ...item, notes, losses: [], alone: false, mode: "free", label: text, side, front, words, art: [...side, ...front, ...words], cut: false, letters: words.length ? TEXT : undefined, height, width }; };
  if (bare) { const k = Math.min(low < 1 ? low : height / FREE_HEIGHT, 2 * W / FREE_WIDE); return done(k, full, [], (-shape.wide * k) / 2); }
  try {
    const sizes = grown > 1 ? [grown, (1 + grown) / 2, 1] : [low], says = [...new Set([full, ...(item.brief ? [item.drawn ?? item.brief] : [])])], letters = (k) => { if (!wished) TEXT = usual * Math.max(1, k); };
    const one = (text, k) => { letters(k); const x = W - shape.wide * k, ys = write(text, TEXT, 0, 0).flat(2).map((p) => p[1]); return textWidth(text, TEXT) <= x + W - GAP_FRONT + 1e-6 && (!ys.length || Math.max(...ys) - Math.min(...ys) <= 2 * (height / 2 - MARGIN_TIGHT)) ? done(k, text, seated(write(text, TEXT, -W, -TEXT / 2), top), x) : null; };
    const two = (text, k) => { letters(k); const x = W - shape.wide * k, words = twoLines(text, -W, x + W - GAP_FRONT, 2 * top); return words && done(k, text, words, x); };
    for (const text of says) for (const k of sizes) { const o = one(text, k); if (o) return o; }
    for (const text of says) for (const k of sizes) { const o = two(text, k); if (o) return o; }
    if (item.short) for (const k of sizes) { const o = one(item.short, k); if (o) return o; }
  } finally { TEXT = usual; }
  return drawLabel({ ...item, kind: "text", missing: NO_DRAWING }, height, width);
}
/** Accents and tails stay on the label. */
const seated = (words, top) => { const ys = words.flat(2).map((p) => p[1]), off = Math.min(0, top - Math.max(...ys)) || Math.max(0, -top - Math.min(...ys)); return words.length && off ? moved(words, 0, off) : words; };

// ---------- a QR code or a barcode beside the rest, or barcode bars below it on a high label
export const UNIT = { min: 0.283, solid: 0.8 }; // the thinnest square or bar: 2 dots of a label maker with 180 dpi, 3 with 300. solid = for a nozzle of 0.4 mm
const QUIET = 4, QUIET_LEAST = 2, QUIET_BARS = 10, BARS_BELOW = 15, BARS_LEAST = 4; // white round a code, in squares: 4 by the standard, 2 at the edge of a label that has no room for more. From BARS_BELOW mm on the bars may stand below the text. Bars lower than BARS_LEAST are hard to hit with a scanner
const CODE_NAMES = { qr: "QR code", barcode: "barcode" };
const moved = (shapes, dx, dy) => shapes.map((rings) => rings.map((r) => r.map(([x, y]) => [x + dx, y + dy])));
/** item.code = { kind, text }, item.dot = mm of one dot of a label maker: then every square is a whole number of dots and lies on them. The code takes the size that leaves the rest whole, and as large as that allows. */
function withCode({ code, dot, ...item }, height, width, margin) {
  const isQr = code.kind === "qr", name = CODE_NAMES[code.kind], m = isQr ? qr(code.text) : barcode(code.text), n = isQr ? m.length : m.size, alone = !String(item.text ?? "").trim(), edge = Math.max(margin, MARGIN_X), white = isQr ? QUIET : QUIET_BARS;
  const whole = (u) => (dot ? Math.max(1, Math.floor(u / dot + 1e-6)) * dot : Math.floor(u * 1000 + 1e-6) / 1000), fine = (u) => u >= UNIT.min - 1e-6;
  const least = Math.ceil(10 * (isQr ? Math.max((n + 2 * QUIET_LEAST) * UNIT.min, n * UNIT.min + 2 * Math.max(margin, 0)) : 0)) / 10, wide = Math.ceil(n * UNIT.min + 2 * Math.max(edge, white * UNIT.min)), without = (note) => { const o = alone ? drawLabel({ kind: "text", text: "" }, height, width) : drawLabel(item, height, width, margin); return { ...o, label: o.label || code.text, notes: [note, ...o.notes], losses: [{ word: isQr ? "no QR code" : "no barcode", note }, ...o.losses] }; };
  const ways = []; // where the code can stand: { u = its unit, x = its left edge, low and high = its lower and upper edge, rest = what is left for the rest }
  if (isQr) {
    let most = Math.min((height - 2 * margin) / n, height / (n + 2 * QUIET)), narrow = false; if (!fine(most)) { most = Math.min((height - 2 * margin) / n, height / (n + 2 * QUIET_LEAST)); narrow = true; } if (alone) most = Math.min(most, (width - 2 * margin) / n, width / (n + 2 * (narrow ? QUIET_LEAST : QUIET)));
    for (const part of [1, 0.85, 0.7, 0.55]) { const u = whole(most * part); if (!fine(most * part)) continue; const side = n * u, out = Math.max(margin, Math.min((height - side) / 2, QUIET * u)); ways.push({ u, x: alone ? -side / 2 : width / 2 - out - side, low: -side / 2, high: side / 2, rest: [width - out - side - QUIET * u, height, 0], narrow }); if (alone) break; }
  } else {
    const put = (u, low, high, rest, right) => { const side = n * u, out = Math.max(edge, QUIET_BARS * u); if (high - low >= BARS_LEAST && fine(u) && side + 2 * out <= width + 1e-6) ways.push({ u: whole(u), x: right ? width / 2 - out - side : -side / 2, low, high, rest: rest ?? [width - out - side - QUIET_BARS * u, height, 0] }); };
    const most = Math.min(UNIT.solid, width / (n + 2 * QUIET_BARS), (width - 2 * edge) / n), y = height / 2 - Math.max(edge, 1);
    if (alone) put(most, -y, y, [0, 0, 0]);
    else { if (height >= BARS_BELOW) { const tall = Math.max(6, Math.min(12, height * 0.38)); put(most, -y, -height / 2 + tall, [width, height - tall, tall / 2]); } for (const u of [UNIT.solid, 0.6, 0.5, 0.4, 0.33, UNIT.min]) put(u, -y, y, null, true); }
  }
  const high = isQr && !ways.length && (height < least || alone); if (high) return without(height < least ? `No room for the QR code: ${n} x ${n} squares are too many for ${mm(height)} mm. Use a shorter text, or a label ${mm(least)} mm high.` : `No room for the QR code on ${mm(width)} mm.`);
  if (!isQr && height - 2 * Math.max(edge, 1) < BARS_LEAST) return without(`No room for the barcode: its bars would be lower than ${BARS_LEAST} mm. Use a smaller margin or a higher label.`);
  if (!ways.length) return without(`No room for the ${name}: it needs ${wide} mm of the width. A shorter text makes it shorter.`);
  const set = alone ? [{ way: ways[0], o: { kind: "text", mode: "none", label: code.text, notes: [], losses: [], side: [], front: [], words: [], art: [], cut: false } }] : ways.filter(({ rest: [w] }) => w >= 9).map((way) => ({ way, o: drawLabel(item, way.rest[1], way.rest[0], margin) }));
  if (!set.length) return without(`No room for the ${name} beside the rest.`);
  const less = ({ o }) => 9 * o.losses.length + (o.mode === "lines" && (item.side ?? "auto") === "auto" ? 2 : 0) + (o.alone ? 1 : 0), worth = set.map(less), best = set[worth.indexOf(Math.min(...worth))], cut = (o) => o.losses.some((l) => l.word === "text cut"); // the largest code that leaves the drawing whole
  if (cut(best.o) && !cut(drawLabel(item, height, width, margin))) return without(`No room for the ${name} beside the text.`);
  const { way, o } = best, { u } = way; let { x, high: up } = way;
  if (dot) { const px = (v, all, way) => (Math.round(Math.round(all / dot) / 2 + (way * v) / dot) - Math.round(all / dot) / 2) * dot * way; x = px(x, width, 1); up = px(up, height, -1); } // on the dots of the picture
  const art = isQr ? squares(m, u, x, up) : m.bars.map(([at, w]) => [[[x + at * u, way.low], [x + (at + w) * u, way.low], [x + (at + w) * u, up], [x + at * u, up]]]);
  const [dx, dy] = alone ? [0, 0] : [(way.rest[0] - width) / 2, way.rest[2]], [side, front, words] = [o.side, o.front, o.words].map((s) => moved(s, dx, dy));
  return { ...item, ...o, ...(o.inHead ? { inHead: { ...o.inHead, x: o.inHead.x + dx } } : {}), height, width, side, front, words, art: [...side, ...front, ...words, ...art], code: { kind: code.kind, unit: u, solid: Math.ceil((isQr ? Math.max((n + 2 * QUIET) * UNIT.solid, n * UNIT.solid + 2 * margin) : n * UNIT.solid + 2 * Math.max(edge, QUIET_BARS * UNIT.solid)) * 10) / 10 }, notes: [...o.notes, ...(way.narrow ? ["The white border of the QR code is narrow here. Try one label first."] : [])] };
}

/** What shows this part whole when its drawing is not: { lines: true } = as length and width on this label, { width } = on a wider label, one of widths, with the head from the front as well if a label has room for it. */
export function ways(item, height, width = LABEL.width, widths = WIDTHS, margin = 0) {
  if (item.free) return {}; const asked = (it) => ((it.side ?? "auto") === "auto" ? "shape" : it.side), whole = (it, w) => { const o = drawLabel(it, height, w, margin); return !o.losses.length && o.mode === asked(it); }; const now = drawLabel(item, height, width, margin), faced = (o) => item.front === "inside" ? Boolean(o.inHead) || o.front.length > 0 : item.front === false || item.front === "hole" || item.s.shape === "none" || (o.front.length > 0 && !o.alone); if (item.kind !== "screw" || (!now.losses.length && now.mode === asked(item) && faced(now))) return {};
  return { ...(now.mode !== "lines" && ["shape", "outline"].includes(asked(item)) && whole({ ...item, side: "lines" }, width) ? { lines: true } : {}), ...(((w) => (w ? { width: w } : {}))(widths.find((w) => w > width && whole(item, w) && faced(drawLabel(item, height, w, margin))) ?? (now.losses.length || now.mode !== asked(item) ? widths.find((w) => w > width && whole(item, w)) : 0))) };
}

/** The shortest label that shows all of it as well as a long one does, in whole mm. Nothing if there is none. */
export function shortest(item, height, margin = 0) {
  const long = drawLabel(item, height, WIDTH.max, margin), side = Math.max(margin, MARGIN_X), same = (o) => !o.losses.length && o.mode === long.mode && o.kind === long.kind && o.alone === long.alone && o.inHead?.size === long.inHead?.size && o.front.length === long.front.length && o.label === long.label && (item.code?.kind !== "qr" || o.code?.unit === long.code?.unit); // a QR code keeps its size, bars may get thinner
  if (long.kind === "text" && !item.code) { const one = drawLabel({ ...item, align: undefined }, height, WIDTH.max, margin), b = bounds(one.art); return one.losses.some((l) => l.word === "text cut") ? undefined : Math.min(WIDTH.max, Math.max(WIDTH.min, Math.ceil(b[2] - b[0] + 2 * side - 0.01))); }
  for (let w = WIDTH.min; w < WIDTH.max; w++) if (same(drawLabel(item, height, w, margin))) return w;
}

// ---------- meshes
export function roundRect(w, h, r, n = 6) {
  const out = [];
  [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { for (let i = 0; i <= n; i++) { const a = ((q + i / n) * Math.PI) / 2; out.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]); } });
  return out;
}
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inside = ([x, y], r) => r.reduce((c, [ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; return ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay) ? !c : c; }, false);
const turn = (r, ccw) => (area(r) > 0 === ccw ? r : [...r].reverse());
const snap = (v) => Math.round(v * 1e4) / 1e4;

class Mesh {
  constructor() { this.v = []; this.t = []; this.at = new Map(); }
  point(x, y, z) { const k = `${snap(x)},${snap(y)},${snap(z)}`; let i = this.at.get(k); if (i === undefined) { i = this.v.length; this.at.set(k, i); this.v.push([snap(x), snap(y), snap(z)]); } return i; }
  /** Side wall. A counter-clockwise ring has its material inside. */
  wall(ring, z0, z1) { ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = this.point(...p, z0), b = this.point(...q, z0), c = this.point(...q, z1), d = this.point(...p, z1); this.t.push([a, b, c], [a, c, d]); }); }
  /** Flat face with holes, seen from above or from below. */
  face(rings, z, up) {
    const pts = rings.flat().map((p) => p.map(snap)), holes = []; // the same points as in the walls: 0.9 and 0.8999999 are one line
    let n = rings[0].length;
    for (const r of rings.slice(1)) { holes.push(n); n += r.length; }
    // earcut turns all triangles the same way: look at the whole face, a flat sliver alone has no clear direction
    let tris; for (const angle of [0, 0.3, 0.7, 1.1, 1.9, 2.6]) { const c = Math.cos(angle), s = Math.sin(angle); tris = closeGaps(pts, rings, triples(earcut(angle ? pts.flatMap(([x, y]) => [x * c - y * s, x * s + y * c]) : pts.flat(), holes))); if (filled(rings, tris)) break; } // with hundreds of holes earcut may leave a triangle out: then it is asked again from another side
    const ccw = tris.reduce((s, t) => s + area(t.map((i) => pts[i])), 0) > 0;
    for (const [a, b, c] of tris) this.t.push((ccw === up ? [a, b, c] : [a, c, b]).map((i) => this.point(...pts[i], z)));
  }
}
/** Whether the triangles fill the face: every edge has a neighbour, those of the rings have none. */
function filled(rings, tris) {
  const edges = new Map(); for (const [a, b, c] of tris) for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = `${p} ${q}`; if (p === q || edges.has(k)) return false; edges.set(k, 1); }
  let open = 0, all = 0; for (const k of edges.keys()) if (!edges.has(k.split(" ").reverse().join(" "))) open++; for (const r of rings) all += r.length; return open === all;
}
const triples = (l) => { const out = []; for (let i = 0; i < l.length; i += 3) out.push([l[i], l[i + 1], l[i + 2]]); return out; };
/** earcut leaves out points that lie on a straight line. The walls do use them, so split the triangles there: no gaps. */
function closeGaps(pts, rings, tris) {
  const key = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`), rim = new Set(); let o = 0;
  for (const r of rings) { r.forEach((_, i) => rim.add(key(o + i, o + ((i + 1) % r.length)))); o += r.length; }
  for (let again = true; again;) {
    again = false; const count = new Map();
    for (const t of tris) for (let i = 0; i < 3; i++) { const k = key(t[i], t[(i + 1) % 3]); count.set(k, (count.get(k) || 0) + 1); }
    for (let n = 0; n < tris.length && !again; n++) for (let i = 0; i < 3 && !again; i++) {
      const a = tris[n][i], b = tris[n][(i + 1) % 3], c = tris[n][(i + 2) % 3], k = key(a, b);
      if (count.get(k) !== 1 || rim.has(k)) continue;
      const [p, q] = [pts[a], pts[b]], l2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
      let best = -1, bt = 2;
      pts.forEach((m, j) => {
        if (j === a || j === b) return;
        const t = ((m[0] - p[0]) * (q[0] - p[0]) + (m[1] - p[1]) * (q[1] - p[1])) / l2, off = Math.abs((m[0] - p[0]) * (q[1] - p[1]) - (m[1] - p[1]) * (q[0] - p[0])) / Math.sqrt(l2);
        if (t > 1e-9 && t < 1 - 1e-9 && off < 1e-6 && t < bt) { best = j; bt = t; }
      });
      if (best >= 0) { tris.splice(n, 1, ...(best === c ? [] : [[a, best, c], [best, b, c]])); again = true; } // all three on one line: nothing to fill
    }
  }
  return tris;
}

/** Meshes of one label as printed: front face down on the bed, so it reads the right way round when it is turned over. */
export function labelMeshes({ art, height, width = LABEL.width, clip = CLIP }) {
  const L = LABEL, { thickness, grooveDepth: g } = clip, to = thickness - clip.grooveFromBack, from = to - clip.grooveHeight, down = (r) => r.map(([x, y]) => [x, -y]);
  const shapes = art.map((rings) => rings.map(down));
  const outer = turn(roundRect(width, height, L.radius), true), inner = turn(roundRect(width - 2 * g, height - 2 * g, L.radius), true);
  const body = new Mesh(), inlay = new Mesh();
  const holesOf = new Map(shapes.map((s) => [s, shapes.flatMap((o) => (o === s ? [] : o.slice(1).filter((h) => inside(s[0][0], h)))).sort((a, b) => Math.abs(area(a)) - Math.abs(area(b)))[0]])); // the smallest hole that a shape lies in
  const within = (hole) => shapes.filter((s) => holesOf.get(s) === hole).map((s) => s[0]); // a shape inside the hole of another one: the socket in the head
  const nested = new Set(shapes.flatMap((s) => s.slice(1).flatMap(within)));
  body.face([outer, ...shapes.map((s) => s[0]).filter((r) => !nested.has(r))], 0, false); // front, open where the writing goes in
  if (g) { body.wall(outer, 0, from); body.face([outer, inner], from, true); body.wall(inner, from, to); body.face([outer, inner], to, false); body.wall(outer, to, thickness); } else body.wall(outer, 0, thickness); // no groove: a smooth edge
  body.face([outer], thickness, true);
  for (const rings of shapes) {
    rings.forEach((r, i) => { body.wall(turn(r, i > 0), 0, L.inlay); inlay.wall(turn(r, i === 0), 0, L.inlay); if (i) body.face([r, ...within(r)], 0, false); });
    body.face(rings, L.inlay, false); inlay.face(rings, 0, false); inlay.face(rings, L.inlay, true);
  }
  return { body: { v: body.v, t: body.t }, inlay: { v: inlay.v, t: inlay.t } };
}

// ---------- plate: fits every bed from 180 x 180 up
export const PLATE = { columns: 4, rows: 10, gap: 3, room: 173 };
const columns = (width) => Math.min(PLATE.columns, Math.floor(PLATE.room / (width + PLATE.gap)));
export const plateMax = (height, width = LABEL.width) => columns(width) * Math.min(PLATE.rows, Math.floor(PLATE.room / (height + PLATE.gap)));
/** Where labels may lie on a plate, in mm from its middle. 180 suits every larger bed too. The others keep 43 mm free at the back for the purge tower of the slicer,
 *  256 also the left edge: a corner of it is closed on a P1 and X1, and the second nozzle of an X2D does not reach it. */
export const BEDS = { 180: { x: [-85, 85], y: [-85, 85], columns: PLATE.columns, rows: PLATE.rows }, 220: { x: [-105, 105], y: [-105, 67] }, 256: { x: [-107, 125], y: [-123, 85] } };
export const BED = { width: [180, 500], depth: [150, 500] }; // any other plate, with the same strip free at the back. The highest and the widest label still have room on the smallest
/** "250x210" or 300: [width, depth] in mm. */
export const bedSize = (bed) => { const [w, d = w] = String(bed).split("x").map(Number); return [w, d]; };
export const bedOf = (bed) => { const [w, d] = bedSize(bed); return BEDS[bed] ?? { x: [5 - w / 2, w / 2 - 5], y: [5 - d / 2, d / 2 - 43] }; };
/** Puts labels of any size on as few plates as it can, each in the first row with room for it: one list of { label, at } for each plate, at = its middle, 0, 0 = the middle of the plate. The first label lies at the back left. gap = mm between two labels. */
export function arrange(labels, gap = PLATE.gap, bed = 180) {
  const plates = [], { x: [left, right], y: [front, back], columns: most = Infinity, rows: high = Infinity } = bedOf(bed), wide = right - left + gap + 1e-9, deep = back - front + gap + 1e-9;
  for (const label of labels) {
    const w = (label.width ?? LABEL.width) + gap, h = label.height + gap;
    const put = (rows) => { let row = rows.find((r) => r.all.length < most && r.w + w <= wide && h <= r.h + 1e-9); if (!row && rows.length < high && rows.reduce((s, r) => s + r.h, h) <= deep) rows.push(row = { w: 0, h, all: [] }); if (row) { row.all.push({ label, x: row.w + (w - gap) / 2 }); row.w += w; } return row; };
    if (!plates.some(put)) { plates.push([]); put(plates.at(-1)); }
  }
  return plates.map((rows) => { // in the middle of the plate, or as near as the free places allow
    const w = (Math.max(...rows.map((r) => r.w)) - gap) / 2, h = (rows.reduce((s, r) => s + r.h, 0) - gap) / 2, near = (from, to, half) => Math.min(Math.max(0, from + half), to - half), start = near(left, right, w) - w; let y = near(front, back, h) + h;
    return rows.flatMap((r) => { const top = y; y -= r.h; return r.all.map(({ label, x }) => ({ label, at: [start + x, top - label.height / 2] })); });
  });
}
