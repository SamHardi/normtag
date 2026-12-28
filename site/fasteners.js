// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// Real sizes in mm. Every value was read in two sources, listed in SOURCES. Where only one source is listed, only one was found.
/** Nuts: flats = nominal width across flats (ISO 4032, below M1.6 DIN 934). Washers: hole, outer = nominal diameters (ISO 7089, from M1.6). The hole of a nut is drawn as wide as its thread. */
export const SIZES = {
  "1":   { d: 1,   flats: 2.5 },
  "1.2": { d: 1.2, flats: 3 },
  "1.4": { d: 1.4, flats: 3 },
  "1.6": { d: 1.6, flats: 3.2, hole: 1.7, outer: 4 },
  "2":   { d: 2,   flats: 4,   hole: 2.2, outer: 5 },
  "2.5": { d: 2.5, flats: 5,   hole: 2.7, outer: 6 },
  "3":   { d: 3,   flats: 5.5, hole: 3.2, outer: 7 },
  "4":   { d: 4,   flats: 7,   hole: 4.3, outer: 9 },
  "5":   { d: 5,   flats: 8,   hole: 5.3, outer: 10 },
  "6":   { d: 6,   flats: 10,  hole: 6.4, outer: 12 },
  "8":   { d: 8,   flats: 13,  hole: 8.4, outer: 16 },
  "10":  { d: 10,  flats: 16,  hole: 10.5, outer: 20 },
};
/** Heads: shape -> tool hole -> thread -> [head width, head height, width of the tool hole]. The first tool hole is the usual one.
 *  Widths and heights are the nominal or largest ones of the norm, for hex heads across flats. A knurled cap head may be up to 0.22 wider.
 *  ISO 10642 only gives the sharp cone (largest) and the smallest real head: drawn is the middle of the two, 4.7 and 3.7 -> 4.2
 *  Tool hole: hex = across flats, torx = A, cross = m of type H, pozi = m of type Z, square = across flats, slot = middle of the smallest and the largest width, for wood screws its nominal width.
 *  Below M1.6: slots of DIN 84 and DIN 963, there the largest width, as less than 0.45 does not print. M1.4 with a hex socket: DIN 912. M1.6 countersunk with a cross: DIN 965. Pentalobe, Tri-wing and other special holes come after these tables too, see EYE.
 *  What is sold but has no standard comes after these tables, see USUAL */
export const HEADS = {
  cap: { name: "Socket cap", drives: {
    hex:   { norm: "ISO 4762", sizes: { "1.4": [2.6, 1.4, 1.3], "1.6": [3, 1.6, 1.5], "2": [3.8, 2, 1.5], "2.5": [4.5, 2.5, 2], "3": [5.5, 3, 2.5], "4": [7, 4, 3], "5": [8.5, 5, 4], "6": [10, 6, 5], "8": [13, 8, 6], "10": [16, 10, 8] } },
    torx:  { norm: "ISO 14579", sizes: { "2": [3.8, 2, 1.75], "2.5": [4.5, 2.5, 2.4], "3": [5.5, 3, 2.8], "4": [7, 4, 3.95], "5": [8.5, 5, 4.5], "6": [10, 6, 5.6], "8": [13, 8, 7.95], "10": [16, 10, 8.95] } } } },
  button: { name: "Button", drives: {
    hex:   { norm: "ISO 7380-1", sizes: { "3": [5.7, 1.65, 2], "4": [7.6, 2.2, 2.5], "5": [9.5, 2.75, 3], "6": [10.5, 3.3, 4], "8": [14, 4.4, 5], "10": [17.5, 5.5, 6] } } } },
  pan: { name: "Pan", drives: {
    cross: { norm: "ISO 7045", sizes: { "1.6": [3.2, 1.3, 1.7], "2": [4, 1.6, 1.9], "2.5": [5, 2.1, 2.7], "3": [5.6, 2.4, 3], "4": [8, 3.1, 4.4], "5": [9.5, 3.7, 4.9], "6": [12, 4.6, 6.9], "8": [16, 6, 9], "10": [20, 7.5, 10.1] } },
    pozi:  { norm: "ISO 7045", sizes: { "1.6": [3.2, 1.3, 1.6], "2": [4, 1.6, 2.1], "2.5": [5, 2.1, 2.6], "3": [5.6, 2.4, 2.8], "4": [8, 3.1, 4.3], "5": [9.5, 3.7, 4.7], "6": [12, 4.6, 6.7], "8": [16, 6, 8.8], "10": [20, 7.5, 9.9] } },
    torx:  { norm: "ISO 14583", sizes: { "2": [4, 1.6, 1.75], "2.5": [5, 2.1, 2.4], "3": [5.6, 2.4, 2.8], "4": [8, 3.1, 3.95], "5": [9.5, 3.7, 4.5], "6": [12, 4.6, 5.6], "8": [16, 6, 7.95], "10": [20, 7.5, 8.95] } },
    slot:  { norm: "ISO 1580", sizes: { "1.6": [3.2, 1, 0.53], "2": [4, 1.3, 0.63], "2.5": [5, 1.5, 0.73], "3": [5.6, 1.8, 0.93], "4": [8, 2.4, 1.39], "5": [9.5, 3, 1.39], "6": [12, 3.6, 1.79], "8": [16, 4.8, 2.19], "10": [20, 6, 2.69] } } } },
  countersunk: { name: "Countersunk", drives: {
    hex:   { norm: "ISO 10642", sizes: { "2": [4.2, 1.35, 1.3], "2.5": [5.34, 1.69, 1.5], "3": [6.13, 1.86, 2], "4": [8.245, 2.48, 2.5], "5": [10.315, 3.1, 3], "6": [12.39, 3.72, 4], "8": [16.58, 4.96, 5], "10": [20.81, 6.2, 6] } },
    cross: { norm: "ISO 7046-1", sizes: { "1.6": [3, 0.96, 1.7], "2": [3.8, 1.2, 1.9], "2.5": [4.7, 1.5, 2.9], "3": [5.5, 1.65, 3.2], "4": [8.4, 2.7, 4.6], "5": [9.3, 2.7, 5.2], "6": [11.3, 3.3, 6.8], "8": [15.8, 4.65, 8.9], "10": [18.3, 5, 10] } },
    pozi:  { norm: "ISO 7046-1", sizes: { "1.6": [3, 0.96, 1.8], "2": [3.8, 1.2, 1.9], "2.5": [4.7, 1.5, 2.8], "3": [5.5, 1.65, 3], "4": [8.4, 2.7, 4.4], "5": [9.3, 2.7, 4.9], "6": [11.3, 3.3, 6.6], "8": [15.8, 4.65, 8.8], "10": [18.3, 5, 9.8] } },
    torx:  { norm: "ISO 14581", sizes: { "2": [3.8, 1.2, 1.75], "2.5": [4.7, 1.5, 2.4], "3": [5.5, 1.65, 2.8], "4": [8.4, 2.7, 3.95], "5": [9.3, 2.7, 4.5], "6": [11.3, 3.3, 5.6], "8": [15.8, 4.65, 7.95], "10": [18.3, 5, 8.95] } },
    slot:  { norm: "ISO 2009", sizes: { "1": [1.9, 0.6, 0.45], "1.2": [2.3, 0.72, 0.5], "1.4": [2.6, 0.84, 0.5], "1.6": [3, 1, 0.53], "2": [3.8, 1.2, 0.63], "2.5": [4.7, 1.5, 0.73], "3": [5.5, 1.65, 0.93], "4": [8.4, 2.7, 1.39], "5": [9.3, 2.7, 1.39], "6": [11.3, 3.3, 1.79], "8": [15.8, 4.65, 2.19], "10": [18.3, 5, 2.69] } } } },
  cheese: { name: "Cheese", drives: {
    slot:  { norm: "ISO 1207", sizes: { "1": [2, 0.7, 0.45], "1.2": [2.3, 0.8, 0.5], "1.4": [2.6, 0.9, 0.5], "1.6": [3, 1.1, 0.53], "2": [3.8, 1.4, 0.63], "2.5": [4.5, 1.8, 0.73], "3": [5.5, 2, 0.93], "4": [7, 2.6, 1.39], "5": [8.5, 3.3, 1.39], "6": [10, 3.9, 1.79], "8": [13, 5, 2.19], "10": [16, 6, 2.69] } },
    torx:  { norm: "ISO 14580", sizes: { "2": [3.8, 1.55, 1.75], "2.5": [4.5, 1.85, 2.4], "3": [5.5, 2.4, 2.8], "4": [7, 3.1, 3.95], "5": [8.5, 3.65, 4.5], "6": [10, 4.4, 5.6], "8": [13, 5.8, 7.95], "10": [16, 6.9, 8.95] } },
    hex:   { norm: "DIN 7984", sizes: { "3": [5.5, 2, 2], "4": [7, 2.8, 2.5], "5": [8.5, 3.5, 3], "6": [10, 4, 4], "8": [13, 5, 5], "10": [16, 6, 7] } } } },
  hex: { name: "Hex", drives: {
    none:  { norm: "ISO 4017", sizes: { "1.6": [3.2, 1.1], "2": [4, 1.4], "2.5": [5, 1.7], "3": [5.5, 2], "4": [7, 2.8], "5": [8, 3.5], "6": [10, 4], "8": [13, 5.3], "10": [16, 6.4] } } } },
};
/** Screws for wood and drywall go by their diameter. Same order of sizes as in HEADS.
 *  Chipboard screws have no standard: makers sell heads of 2 x the diameter or up to 0.5 less, with a cone of 90 degrees, and a few of them other Torx sizes.
 *  Drywall: head 7.9 to 8.5, from 4.8 mm up to 9.1. The source has no height, 2.5 is drawn by eye. Its 4.5 to 5.0 for the cross has no name there, read as m */
const WOOD = { countersunk: { name: "Countersunk", drives: {
  torx:  { norm: "Chipboard screws", sizes: { "3": [6, 1.5, 2.8], "3.5": [7, 1.75, 3.35], "4": [8, 2, 3.95], "4.5": [9, 2.25, 3.95], "5": [10, 2.5, 4.5], "6": [12, 3, 5.6] } },
  cross: { norm: "DIN 7997", sizes: { "2.5": [4.7, 1.5, 2.7], "3": [5.6, 1.65, 2.9], "3.5": [6.5, 1.93, 3.9], "4": [7.5, 2.2, 4.4], "4.5": [8.3, 2.35, 4.6], "5": [9.2, 2.5, 4.8], "6": [11, 3, 6.6] } },
  pozi:  { norm: "DIN 7997", sizes: { "2.5": [4.7, 1.5, 2.8], "3": [5.6, 1.65, 3], "3.5": [6.5, 1.93, 4], "4": [7.5, 2.2, 4.2], "4.5": [8.3, 2.35, 4.4], "5": [9.2, 2.5, 5], "6": [11, 3, 6.3] } },
  slot:  { norm: "DIN 97", sizes: { "2.5": [4.7, 1.5, 0.6], "3": [5.6, 1.65, 0.8], "3.5": [6.5, 1.93, 0.8], "4": [7.5, 2.2, 1], "4.5": [8.3, 2.35, 1], "5": [9.2, 2.5, 1.2], "6": [11, 3, 1.6] } } } },
  round: { name: "Round", drives: {
  cross: { norm: "DIN 7996", sizes: { "2.5": [5, 1.7, 2.3], "3": [6, 2.1, 2.7], "3.5": [7, 2.4, 3.7], "4": [8, 2.8, 4.1], "4.5": [9, 3.1, 4.4], "5": [10, 3.5, 4.8], "6": [12, 4.2, 6.6] } },
  pozi:  { norm: "DIN 7996", sizes: { "2.5": [5, 1.7, 2.4], "3": [6, 2.1, 2.9], "3.5": [7, 2.4, 3.9], "4": [8, 2.8, 4.1], "4.5": [9, 3.1, 4.3], "5": [10, 3.5, 4.7], "6": [12, 4.2, 6.7] } },
  slot:  { norm: "DIN 96", sizes: { "2.5": [5, 1.7, 0.6], "3": [6, 2.1, 0.8], "3.5": [7, 2.4, 0.8], "4": [8, 2.8, 1], "4.5": [9, 3.1, 1], "5": [10, 3.5, 1.2], "6": [12, 4.2, 1.6] } } } },
  hex: { name: "Hex", drives: {
  none:  { norm: "DIN 571", sizes: { "4": [7, 2.8], "5": [8, 3.5], "6": [10, 4] } } } } };
const DRYWALL = { bugle: { name: "Bugle", drives: {
  cross: { norm: "DIN 18182-2", sizes: { "3.5": [8.5, 2.5, 4.8], "3.9": [8.5, 2.5, 4.8], "4.2": [8.5, 2.5, 4.8], "4.8": [8.5, 2.5, 4.8] } } } } };
/** Heads below this have no room for an edge, white and a hole in it: they are drawn full, with the hole left open. 0.5 and more stays round the hole. */
export const SMALL = 3.7;
/** The largest tool hole for a head: 0.6 of outline and 0.4 of white stay all round, 0.3 at the narrow ends of a cross. A pin needs a hole that leaves enough black around it. */
export const largestHole = (drive, head) => {
  const wide = { hex: 2 / Math.sqrt(3), hexpin: 2 / Math.sqrt(3), square: Math.SQRT2, triangle: 4 / 3 }[drive] || 1, small = head < SMALL && drive !== "combo", rest = small ? 1.09 : ["cross", "pozi", "combo", "spanner", "triwing"].includes(drive) ? 1.8 : 2;
  return Math.floor((drive === "slot" ? (small ? head - 1.3 : Math.min(head / 2, head - 2)) : (head - rest) / wide) * 20 + 1e-6) / 20;
};
export const smallestHole = (drive) => ({ hexpin: 2, torxpin: 2.4, spanner: 2, triwing: 1.4 })[drive] ?? 0;
/** Tool holes that are sold on a head for which no size of a standard was found (for a cross in a cheese head there is ISO 7048, but the one table found contradicts itself). The head is that of the standard one named here. The hole is that of the tool which is usual for this diameter:
 *  Only up to M6: above it no source was looked at, but for the pins, which sit in the hole of the standard. Torx and hex as in the standards above, Phillips and Pozidriv as in ISO 7045, square = the Robertson number of the nearest screw gauge, a pin does not change the width. Phillips with slot: width of the cross. */
export const USUAL = "Usual size";
const square = { "2.5": 1.8, "3": 1.8, "3.5": 2.3, "3.9": 2.3, "4": 2.85, "4.2": 2.85, "4.5": 2.85, "4.8": 2.85, "5": 2.85, "6": 3.35 }, torx = { "2": 1.75, "2.5": 2.4, "3": 2.8, "3.5": 3.35, "3.9": 3.95, "4": 3.95, "4.2": 3.95, "4.5": 3.95, "4.8": 4.5, "5": 4.5, "6": 5.6 };
const flats = { "3": 2, "4": 2.5, "5": 3, "6": 4 }, cut = (sizes) => Object.fromEntries(Object.entries(sizes).map(([t, h]) => [t, h[2]])), cross = cut(HEADS.pan.drives.cross.sizes), pozi = cut(HEADS.pan.drives.pozi.sizes), slot = cut(HEADS.pan.drives.slot.sizes);
function usual({ drives }, like, more, norm = USUAL) {
  const { sizes } = drives[like];
  for (const [d, widths] of Object.entries(more)) { const l = Object.entries(sizes).map(([t, h]) => [t, [h[0], h[1], (widths ?? cut(sizes))[t]]]).filter(([t, [head, , w]]) => w && (t <= 6 || d.endsWith("pin")) && w <= largestHole(d, head) && w >= smallestHole(d)); drives[d] ??= { norm, sizes: Object.fromEntries(l) }; }
}
usual(HEADS.cap, "hex", { hexpin: null }); usual(HEADS.cap, "torx", { torxpin: null });
usual(HEADS.button, "hex", { torx, cross, pozi, hexpin: null, torxpin: torx });
usual(HEADS.pan, "torx", { torxpin: null }); usual(HEADS.pan, "cross", { combo: null, hex: flats, square });
usual(HEADS.countersunk, "cross", { combo: null, square }); usual(HEADS.countersunk, "hex", { hexpin: null }); usual(HEADS.countersunk, "torx", { torxpin: null });
usual(HEADS.cheese, "slot", { cross, pozi, combo: cross }); usual(HEADS.cheese, "torx", { torxpin: null });
const large = (w) => Object.fromEntries(Object.entries(w).filter(([t]) => t >= 4)); // small hexagon heads are sold plain
usual(HEADS.hex, "none", { slot: large(slot), cross: large(cross), combo: large(cross), torx: large(torx) });
usual(WOOD.countersunk, "torx", { square, torxpin: null }); usual(WOOD.round, "cross", { torx, square });
usual(DRYWALL.bugle, "cross", { torx, square });
/** Special tool holes, and tiny heads with more than a slot: no table gives them for a thread. The widths are those of tools that are sold (see BITS) and look right for the head. Two holes: the distance of the holes is close to that of the usual drivers, 2.6 for M3, 4.2 for M4, 5.2 for M5, 6.5 for M6. */
export const EYE = "Size by eye";
const tiny = { cross: { "1.2": 1.2, "1.4": 1.5 }, torx: { "1.2": 1.2, "1.4": 1.5, "1.6": 1.5 }, pentalobe: { "1.2": 0.8, "1.4": 0.8, "1.6": 1.2 } };
const special = { pentalobe: { "1.6": 1.2, "2": 1.2, "2.5": 1.5, "3": 1.5 }, triwing: { "1.6": 2, "2": 2, "2.5": 2.5, "3": 3, "4": 4 }, triangle: { "1.6": 1.4, "2": 1.4, "2.5": 1.8, "3": 2.3, "4": 2.7 }, spanner: { "2.5": 2.6, "3": 3.7, "4": 5.8, "5": 7.4, "6": 9.2 } };
for (const h of ["cheese", "countersunk", "pan"]) for (const [d, w] of Object.entries(tiny)) { if (h === "pan" && d === "pentalobe") continue; const { sizes } = HEADS[h].drives.slot, to = (HEADS[h].drives[d] ??= { norm: EYE, sizes: {} }).sizes; for (const [t, x] of Object.entries(w)) if (!to[t] && sizes[t]) { const [head, high] = HEADS[h].drives.cross.sizes[t] ?? sizes[t]; to[t] = [head, high, x]; HEADS[h].drives[d].other = { ...HEADS[h].drives[d].other, [t]: EYE }; } }
for (const [h, d, norm, ...sizes] of [["cap", "hex", "DIN 912", "1.4"], ["cheese", "slot", "DIN 84", "1", "1.2", "1.4"], ["countersunk", "slot", "DIN 963", "1", "1.2", "1.4"], ["countersunk", "cross", "DIN 965", "1.6"], ["countersunk", "pozi", "DIN 965", "1.6"]]) { const n = HEADS[h].drives[d]; n.other = { ...n.other, ...Object.fromEntries(sizes.map((t) => [t, norm])) }; }
/** Where the sizes of a tool hole come from: the norm of its table, or another one for the smallest threads. */
export const from = (n, t) => n.other?.[t] ?? n.norm;
usual(HEADS.pan, "cross", special, EYE); usual(HEADS.countersunk, "slot", { triwing: special.triwing, triangle: special.triangle, spanner: special.spanner }, EYE); usual(HEADS.button, "hex", { triangle: special.triangle, spanner: special.spanner }, EYE);
/** The tools: name -> width of the hole in mm, as in the tables above. Two holes and Tri-wing go by the width of the tool, as printed on cheap sets. For a cross the number of the tool does not give the width of the hole, and for a slot the width of the blade is not seen. */
export const BITS = {
  torx: { T1: 0.9, T2: 1, T3: 1.2, T4: 1.35, T5: 1.5, T6: 1.75, T7: 2.1, T8: 2.4, T9: 2.6, T10: 2.8, T15: 3.35, T20: 3.95, T25: 4.5, T27: 5.1, T30: 5.6, T40: 6.75, T45: 7.95, T50: 8.95 },
  hex: Object.fromEntries([0.7, 0.9, 1.3, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8].map((w) => [`${w} mm`, w])),
  square: { "#00": 1.3, "#0": 1.8, "#1": 2.3, "#2": 2.85, "#3": 3.35 },
  pentalobe: { P2: 0.8, P5: 1.2, P6: 1.5 },
  triangle: { TA14: 1.4, TA18: 1.8, TA20: 2, TA23: 2.3, TA27: 2.7 },
  triwing: { "2 mm": 2, "2.5 mm": 2.5, "3 mm": 3, "4 mm": 4 },
};
BITS.torxpin = BITS.torx; BITS.hexpin = BITS.hex;
/** The name of the tool for a hole of this width, or nothing. */
export const bitName = (drive, width) => Object.entries(BITS[drive] ?? {}).find(([, w]) => w === width)?.[0];
/** What a screw is for: its heads, the usual one first, and the sizes to choose from. */
export const USES = {
  metal:   { name: "Metal", heads: HEADS },
  wood:    { name: "Wood", heads: WOOD, sizes: [2.5, 3, 3.5, 4, 4.5, 5, 6] },
  drywall: { name: "Drywall", heads: DRYWALL, sizes: [3.5, 3.9, 4.2, 4.8] },
};
export const SHAPES = { ...Object.fromEntries(Object.entries(HEADS).map(([k, h]) => [k, h.name])), round: "Round", bugle: "Bugle" };
/** Nails: heads = diameter of the nail -> diameter of the head. Diameters in between are sold too, such as 1.5 and 3.5: their head lies in between.
 *  The norms do not give the height of the head: high x diameter is measured in the drawings of a maker. common = what is sold */
export const NAILS = {
  flat:    { name: "Flat head", note: "for wood", norm: "EN 10230-1", high: 0.6, common: [1.2, 1.4, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.5, 2.7, 2.8, 3, 3.1, 3.4, 3.5, 3.8, 4, 4.2, 4.5, 4.6, 5, 5.5, 6],
    heads: { "1": 2.8, "1.2": 3.3, "1.4": 3.9, "1.6": 4, "1.8": 4.5, "2": 5, "2.2": 5.5, "2.4": 5.9, "2.7": 6.1, "3": 6.8, "3.4": 7.7, "3.8": 7.6, "4.2": 8.4, "4.6": 9.2, "5": 10, "5.5": 11, "6": 12, "7": 14, "8": 16 } },
  lost:    { name: "Lost head", note: "for wood, finishing", norm: "EN 10230-1", high: 1.2, common: [1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.5, 2.7, 2.8, 3, 3.1, 3.4, 3.8],
    heads: { "1": 1.4, "1.2": 1.7, "1.4": 2, "1.6": 2.2, "1.8": 2.5, "2": 2.8, "2.2": 3.1, "2.4": 3.4, "2.7": 3.8, "3": 4.2, "3.4": 4.8, "3.8": 5.3, "4.2": 5.9, "4.6": 6.4, "5": 7 } },
  clout:   { name: "Large head", note: "for roofing felt", norm: "EN 10230-1, extra large", high: 0.36, common: [2, 2.2, 2.4, 2.5, 2.7, 3], heads: { "2": 7.5, "2.2": 7.7, "2.4": 8.5, "2.7": 9.4, "3": 11 } }, // smallest heads allowed
  drywall: { name: "Drywall", note: "for plasterboard", norm: "DIN 18182-2", high: 0.6, common: [2.2, 2.5, 2.8], heads: { "2.2": 5, "2.5": 5.5, "2.8": 6 } }, // smallest heads allowed
};
/** [head width, head height] of a nail, or nothing when the norm does not reach that far. */
export function nailHead(kind, d) {
  const n = NAILS[kind], l = Object.keys(n?.heads || {}).map(Number).sort((a, b) => a - b), i = l.findIndex((x) => x >= d); if (i < 0 || (i === 0 && l[0] !== d)) return;
  const [a, b] = [l[Math.max(0, i - 1)], l[i]], w = b === d ? n.heads[b] : n.heads[a] + ((n.heads[b] - n.heads[a]) * (d - a)) / (b - a), round = (v, k) => Math.round(v * k) / k; return [round(w, 10), Math.max(0.8, round(n.high * d, 100))];
}
/** Nuts and washers beside the usual ones. nuts: thread -> [across flats, whole height, height of the hexagon]. A square nut has only its side.
 *  Lock nuts: width and height are the largest ones of the norm, the hexagon has its smallest height. M2 and M2.5 are not in DIN 985: sizes of makers. M10 is 17 wide here, 16 in ISO 7040.
 *  COLLAR x across flats = the round collar with the nylon ring. The norm only says that it is not wider than the nut: by eye.
 *  Square nuts: DIN 557, the thick kind, has the same widths. M10 is sold with 16 as well. */
export const NUTS = {
  hex:    { name: "Hex", norm: "ISO 4032", sizes: Object.fromEntries(Object.entries(SIZES).map(([t, s]) => [t, [s.flats]])) },
  lock:   { name: "Lock", norm: "DIN 985", sizes: { "2": [4, 2.8, 1.6], "2.5": [5, 3.8, 2], "3": [5.5, 4, 2.4], "4": [7, 5, 2.9], "5": [8, 5, 3.2], "6": [10, 6, 4], "8": [13, 8, 5.5], "10": [17, 10, 6.5] } },
  square: { name: "Square", norm: "DIN 562", sizes: { "1.6": [3.2], "2": [4], "2.5": [5], "3": [5.5], "4": [7], "5": [8], "6": [10], "8": [13], "10": [17] } },
};
export const COLLAR = 0.88;
/** Washers: thread -> [outer diameter, hole]. Split lock washers: the largest outer and the smallest inner diameter of the norm. It gives no width for the gap. */
export const WASHERS = {
  plain:  { name: "Plain", norm: "ISO 7089", sizes: Object.fromEntries(Object.entries(SIZES).filter(([, s]) => s.outer).map(([t, s]) => [t, [s.outer, s.hole]])) },
  spring: { name: "Spring", norm: "DIN 127 B", sizes: { "2": [4.4, 2.1], "2.5": [5.1, 2.6], "3": [6.2, 3.1], "4": [7.6, 4.1], "5": [9.2, 5.1], "6": [11.8, 6.1], "8": [14.8, 8.1], "10": [18.1, 10.2] } },
};
/** Screws without a head, set screws or grub screws: thread -> width of the tool hole. The hexagon is the same for every kind of point. The slot is the middle of its smallest and largest width, for M2 the largest.
 *  M1.6 has 0.7 and is left out: less than 0.45 of steel stays round it, which does not print. Torx has a standard, DIN 34827, but no table was found. */
export const SET = {
  hex:  { norm: "ISO 4026", sizes: { "2": 0.9, "2.5": 1.3, "3": 1.5, "4": 2, "5": 2.5, "6": 3, "8": 4, "10": 5 } },
  slot: { norm: "ISO 4766", sizes: { "2": 0.45, "2.5": 0.53, "3": 0.53, "4": 0.73, "5": 0.93, "6": 1.13, "8": 1.39, "10": 1.79 } },
};
/** Heat-set inserts have no standard. Sizes of ruthex: thread -> [diameter over the knurls, diameter of the smooth end, lengths, the usual one first]. The shortest one of M2, M2.5 and M3 is from CNC Kitchen, whose other inserts have the same sizes to 0.1 mm. Others sell M3 with 4.2, 4.4 or 5. */
export const INSERTS = { norm: "ruthex, CNC Kitchen", sizes: { "2": [3.6, 3.1, [4, 3]], "2.5": [4.6, 3.9, [5.7, 4]], "3": [4.6, 3.9, [5.7, 4, 3]], "4": [6.3, 5.5, [8.1, 4]], "5": [7.1, 6.3, [9.5, 5.8]], "6": [8.7, 7.9, [12.7, 6.8]], "8": [10.1, 9.5, [12.7]], "10": [12.6, 11.8, [12.7]] } };
/** Names of the kinds of nuts and washers, as they stand on a label and in a list. */
export const RINGS = { nut: NUTS, washer: WASHERS };
export const ringName = (type, kind) => (!kind || kind === "hex" || kind === "plain" ? type : `${RINGS[type][kind].name.toLowerCase()} ${type}`);
export const DRIVES = { hex: "Hex socket", torx: "Torx", cross: "Phillips", pozi: "Pozidriv", slot: "Slot", combo: "Phillips + slot", square: "Square", hexpin: "Security hex", torxpin: "Security Torx", triangle: "Triangle", triwing: "Tri-wing", pentalobe: "Pentalobe", spanner: "Snake eye", none: "Plain" };
/** These stand under a heading of their own in the menu. */
export const SPECIAL = ["hexpin", "torxpin", "triangle", "triwing", "pentalobe", "spanner"];
/** Other names people look for, for tool holes and for heads. */
export const ALSO_HEAD = { cap: "shcs cylinder allen", button: "bhcs dome round", pan: "", countersunk: "flat csk fhcs", cheese: "fillister cylinder", hex: "bolt hexagon", round: "dome pan", bugle: "plasterboard", none: "headless rod grub set screw setscrew stud" };
export const ALSO = { hex: "allen key internal hexagon", torx: "star tx t6 t8 t10 t15 t20 t25 t30 t40 t45 t50", cross: "cross ph ph0 ph1 ph2 ph3 philips", pozi: "cross pz pz0 pz1 pz2 pz3 pozidrive supadriv", slot: "slotted flat blade straight minus", combo: "combination combined cross slotted flat ph", square: "robertson", hexpin: "pin tamper proof resistant allen key", torxpin: "pin tamper proof resistant star tx tr", triangle: "ta ta14 ta18 ta20 ta23 ta27 three sided security", triwing: "y type point three security triangle", pentalobe: "star five 5 lobe p2 p5 p6 security", spanner: "two 2 holes pins fork u u2.6 pig nose spanner security", none: "no hole outside wrench spanner" };
export const THREADS = Object.keys(SIZES).sort((a, b) => a - b);
export const SOURCES = {
  "ISO 4762": ["https://cdn.standards.iteh.ai/samples/24643/ff479778e7af4f3eb742ad5ca38881f2/ISO-4762-1997.pdf", "https://fasten.it/norms/norm/din_en_iso_4762"],
  "ISO 7380-1": ["https://cdn.standards.iteh.ai/samples/78699/a175805085534f98983d6c8aa583a5b0/ISO-7380-1-2022.pdf", "https://fasten.it/norms/norm/din_en_iso_7380-1"],
  "ISO 10642": ["https://westfieldfasteners.co.uk/Standards/ScrewBolt-SHCsk-M.pdf", "https://fasten.it/norms/norm/din_en_iso_10642"],
  "ISO 14579": ["https://cdn.standards.iteh.ai/samples/56455/12ad7960b6da426593b3a6a783c47b84/ISO-14579-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_14579"],
  "ISO 7045": ["https://cdn.standards.iteh.ai/samples/57372/fafe91d8504049fc8953281401736c79/ISO-7045-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_7045", "https://www.westfieldfasteners.co.uk/Standards/ScrewBolt-TXPan14583-M.html"],
  "ISO 14583": ["https://www.westfieldfasteners.co.uk/Standards/ScrewBolt-TXPan14583-M.html", "https://fasten.it/norms/norm/din_en_iso_14583"],
  "ISO 1580": ["https://cdn.standards.iteh.ai/samples/57369/c0b7cfb7fe9947579329bf75d7778d02/ISO-1580-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_1580"],
  "ISO 7046-1": ["https://cdn.standards.iteh.ai/samples/57373/eec1f81ca47845038a18aa4c66b91e22/ISO-7046-1-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_7046"],
  "ISO 14581": ["https://cdn.standards.iteh.ai/samples/56219/1ae60f07e2a24bb691e8e71ff0a064f4/ISO-14581-2013.pdf", "https://cdn.standards.iteh.ai/samples/56455/12ad7960b6da426593b3a6a783c47b84/ISO-14579-2011.pdf"],
  "ISO 2009": ["https://cdn.standards.iteh.ai/samples/6776/26f9488c269d47fe9f4ed4368b8a4501/ISO-2009-1994.pdf", "https://fasten.it/norms/norm/din_en_iso_2009"],
  "ISO 1207": ["https://cdn.standards.iteh.ai/samples/54039/15c540b697434b5d85128ca34672939c/ISO-1207-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_1207"],
  "DIN 84, DIN 963, DIN 965, DIN 912 and DIN 934 for the small threads": ["https://fasten.it/norms/norm/din_84", "https://fasten.it/norms/norm/din_963", "https://fasten.it/norms/norm/din_965", "https://boltsparts.github.io/en/parts/standards/DIN912.html", "https://fasten.it/norms/norm/din_934"],
  "Torx, Pentalobe and triangle tools": ["https://en.wikipedia.org/wiki/Torx", "https://en.wikipedia.org/wiki/Pentalobe_screw", "https://en.wikipedia.org/wiki/List_of_screw_drives"],
  "Drivers for two holes": ["https://www.mcmaster.com/products/drilled-spanner-drivers", "https://www.fastenright.com/security-fasteners/2-hole-countersunk-security-machine-screw/2h02"],
  "ISO 14580": ["https://fasten.it/norms/norm/din_en_iso_14580"],
  "DIN 7984": ["https://fasten.it/norms/norm/din_7984"],
  "ISO 4017": ["https://cdn.standards.iteh.ai/samples/63206/dd63a69c4be3432aac1914bccda73b2c/ISO-4017-2014.pdf", "https://fasten.it/norms/norm/din_en_iso_4017", "https://boltsparts.github.io/en/parts/standards/ISO4017.html"],
  "ISO 4032": ["https://fasten.it/norms/norm/din_en_iso_4032", "https://torqbolt.com/iso-4032-hexagon-nuts-dimensions-standards-specifications"],
  "DIN 985": ["https://westfieldfasteners.co.uk/Standards/Nut-HexNy-M.pdf", "https://extranet.mandieselturbo.com/electronics/datasheets/Bossard/BN161/BN_161.pdf"],
  "DIN 562": ["https://fasten.it/en/norms/norm/din_562", "https://www.globalfastener.com/standards/detail.php?sid=MjQw"],
  "ISO 4026 to ISO 4029": ["https://cdn.standards.iteh.ai/samples/9714/6f55d27205c147f48f9a0369c47679ce/ISO-4026-1993.pdf", "https://westfieldfasteners.co.uk/Standards/ScrewBolt-GrubFlat-M.pdf", "https://cdn.standards.iteh.ai/samples/9720/fc06c682895143f193b9857d02a5cc7d/ISO-4029-1993.pdf"],
  "ISO 4766": ["https://cdn.standards.iteh.ai/samples/80083/164f0386c6f44775a224aea254d03893/ISO-4766-2024.pdf", "https://fasten.it/norms/norm/din_551"],
  "DIN 127 B": ["https://fasten.it/en/norms/norm/din_127", "https://www.westfieldfasteners.co.uk/Standards/Washer-SprgRec-M.pdf"],
  "Heat-set inserts": ["https://cdn.shopify.com/s/files/1/0567/7019/9760/files/1Tabelle.PT05_eb2a30fa-5c34-46f8-b557-a6c432354560.jpg", "https://cdn.shopify.com/s/files/1/0654/4821/4767/files/Poster_Dimensions-Guidlines.pdf?v=1751444185", "https://www.spirol.com/assets/files/SPIROL-Inserts-for-Plastics-us.pdf"],
  "ISO 7089": ["https://fasten.it/norms/norm/din_en_iso_7089", "https://westfieldfasteners.co.uk/Standards/Washer_ISO7089_M.html"],
  "Chipboard screws": ["https://cloud.nextpim.de/Cloud/61192f5e7358552b8de65fc4/a3ba70a2-990d-432c-fb8c-08d79e6bb09c/Product_data_sheet_EcoTec_Spanplattenschraube_EN.pdf", "https://www.obo-bettermann.com/products/chipboard-screw-with-torx-countersunk-head-stainless-steel-8-4-40-3191060.html", "https://westfieldfasteners.co.uk/A2-ChpbdScrew-TXCsk-3.html"],
  "DIN 7997": ["https://fasten.it/norms/norm/din_7997", "https://www.aspenfasteners.com/content/pdf/Metric_DIN_7997_spec.pdf"],
  "DIN 97": ["https://fasten.it/norms/norm/din_97", "https://www.aspenfasteners.com/content/pdf/Metric_DIN_97_spec.pdf"],
  "DIN 7996": ["https://fasten.it/norms/norm/din_7996", "https://www.aspenfasteners.com/content/pdf/Metric_DIN_7996_spec.pdf"],
  "DIN 96": ["https://fasten.it/norms/norm/din_96", "https://www.aspenfasteners.com/content/pdf/Metric_DIN_96_spec.pdf"],
  "DIN 571": ["https://fasten.it/norms/norm/din_571", "https://www.aspenfasteners.com/content/pdf/Metric_DIN_571_spec.pdf"],
  "Square tool holes": ["https://en.wikipedia.org/wiki/Robertson_screw"],
  "DIN 18182-2": ["https://www.fasten.it/norms/norm/din_18182-2", "https://www.fastenerdata.co.uk/fasteners/screws/metric-phillips-bugle-head-dry-wall-screw-coarse-thread-case-hardened-steel-din18182c.html"],
  "EN 10230-1, flat head": ["https://www.fasten.it/en/norms/norm/din_en_10230_1", "https://www.globalfastener.com/standards/detail.php?sid=MjU5MTQ%3D"],
  "EN 10230-1, lost head": ["https://www.fasten.it/en/norms/norm/din_en_10230_1", "https://www.globalfastener.com/standards/detail.php?sid=MjU5MTc"],
  "EN 10230-1, extra large head": ["https://www.fasten.it/en/norms/norm/din_en_10230_1"],
  "DIN 18182-2, nails": ["https://www.fasten.it/norms/norm/din_18182-2"],
  "Height of nail heads": ["https://wiresolutions.arcelormittal.com/repo/fanny/Pointes-Negoce_FR.pdf"],
};
