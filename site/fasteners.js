// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// Real sizes in mm. Every value was read in two sources, listed in SOURCES. Where only one source is listed, only one was found.
/** Nuts: flats = nominal width across flats (ISO 4032). Washers: hole, outer = nominal diameters (ISO 7089). The hole of a nut is drawn as wide as its thread. */
export const SIZES = {
  "2":   { d: 2,   flats: 4,   hole: 2.2, outer: 5 },
  "2.5": { d: 2.5, flats: 5,   hole: 2.7, outer: 6 },
  "3":   { d: 3,   flats: 5.5, hole: 3.2, outer: 7 },
  "4":   { d: 4,   flats: 7,   hole: 4.3, outer: 9 },
  "5":   { d: 5,   flats: 8,   hole: 5.3, outer: 10 },
  "6":   { d: 6,   flats: 10,  hole: 6.4, outer: 12 },
};
/** Heads: shape -> tool hole -> thread -> [head width, head height, width of the tool hole]. The first tool hole is the usual one.
 *  Widths and heights are the nominal or largest ones of the norm, for hex heads across flats. A knurled cap head may be up to 0.22 wider.
 *  ISO 10642 only gives the sharp cone (largest) and the smallest real head: drawn is the middle of the two, 4.7 and 3.7 -> 4.2
 *  Tool hole: hex = across flats, torx = A, cross = m of type H, slot = middle of the smallest and the largest width */
export const HEADS = {
  cap: { name: "Socket cap", drives: {
    hex:   { norm: "ISO 4762", sizes: { "2": [3.8, 2, 1.5], "2.5": [4.5, 2.5, 2], "3": [5.5, 3, 2.5], "4": [7, 4, 3], "5": [8.5, 5, 4], "6": [10, 6, 5] } },
    torx:  { norm: "ISO 14579", sizes: { "2": [3.8, 2, 1.75], "2.5": [4.5, 2.5, 2.4], "3": [5.5, 3, 2.8], "4": [7, 4, 3.95], "5": [8.5, 5, 4.5], "6": [10, 6, 5.6] } } } },
  button: { name: "Button", drives: {
    hex:   { norm: "ISO 7380-1", sizes: { "3": [5.7, 1.65, 2], "4": [7.6, 2.2, 2.5], "5": [9.5, 2.75, 3], "6": [10.5, 3.3, 4] } } } },
  pan: { name: "Pan", drives: {
    cross: { norm: "ISO 7045", sizes: { "2": [4, 1.6, 1.9], "2.5": [5, 2.1, 2.7], "3": [5.6, 2.4, 3], "4": [8, 3.1, 4.4], "5": [9.5, 3.7, 4.9], "6": [12, 4.6, 6.9] } },
    torx:  { norm: "ISO 14583", sizes: { "2": [4, 1.6, 1.75], "2.5": [5, 2.1, 2.4], "3": [5.6, 2.4, 2.8], "4": [8, 3.1, 3.95], "5": [9.5, 3.7, 4.5], "6": [12, 4.6, 5.6] } },
    slot:  { norm: "ISO 1580", sizes: { "2": [4, 1.3, 0.63], "2.5": [5, 1.5, 0.73], "3": [5.6, 1.8, 0.93], "4": [8, 2.4, 1.39], "5": [9.5, 3, 1.39], "6": [12, 3.6, 1.79] } } } },
  countersunk: { name: "Countersunk", drives: {
    hex:   { norm: "ISO 10642", sizes: { "2": [4.2, 1.35, 1.3], "2.5": [5.34, 1.69, 1.5], "3": [6.13, 1.86, 2], "4": [8.245, 2.48, 2.5], "5": [10.315, 3.1, 3], "6": [12.39, 3.72, 4] } },
    cross: { norm: "ISO 7046-1", sizes: { "2": [3.8, 1.2, 1.9], "2.5": [4.7, 1.5, 2.9], "3": [5.5, 1.65, 3.2], "4": [8.4, 2.7, 4.6], "5": [9.3, 2.7, 5.2], "6": [11.3, 3.3, 6.8] } },
    torx:  { norm: "ISO 14581", sizes: { "2": [3.8, 1.2, 1.75], "2.5": [4.7, 1.5, 2.4], "3": [5.5, 1.65, 2.8], "4": [8.4, 2.7, 3.95], "5": [9.3, 2.7, 4.5], "6": [11.3, 3.3, 5.6] } },
    slot:  { norm: "ISO 2009", sizes: { "2": [3.8, 1.2, 0.63], "2.5": [4.7, 1.5, 0.73], "3": [5.5, 1.65, 0.93], "4": [8.4, 2.7, 1.39], "5": [9.3, 2.7, 1.39], "6": [11.3, 3.3, 1.79] } } } },
  cheese: { name: "Cheese", drives: {
    slot:  { norm: "ISO 1207", sizes: { "2": [3.8, 1.4, 0.63], "2.5": [4.5, 1.8, 0.73], "3": [5.5, 2, 0.93], "4": [7, 2.6, 1.39], "5": [8.5, 3.3, 1.39], "6": [10, 3.9, 1.79] } } } },
  hex: { name: "Hex", drives: {
    none:  { norm: "ISO 4017", sizes: { "2": [4, 1.4], "2.5": [5, 1.7], "3": [5.5, 2], "4": [7, 2.8], "5": [8, 3.5], "6": [10, 4] } } } },
};
/** Screws for wood and drywall go by their diameter. Same order of sizes as in HEADS.
 *  Chipboard screws have no standard: makers sell heads of 2 x the diameter or up to 0.5 less, with a cone of 90 degrees, and a few of them other Torx sizes.
 *  DIN 7997 gives m for Phillips. Drywall: head 7.9 to 8.5, from 4.8 mm up to 9.1. The source has no height, 2.5 is drawn by eye. Its 4.5 to 5.0 for the cross has no name there, read as m */
const WOOD = { countersunk: { name: "Countersunk", drives: {
  torx:  { norm: "Chipboard screws", sizes: { "3": [6, 1.5, 2.8], "3.5": [7, 1.75, 3.35], "4": [8, 2, 3.95], "4.5": [9, 2.25, 3.95], "5": [10, 2.5, 4.5], "6": [12, 3, 5.6] } },
  cross: { norm: "DIN 7997", sizes: { "2.5": [4.7, 1.5, 2.7], "3": [5.6, 1.65, 2.9], "3.5": [6.5, 1.93, 3.9], "4": [7.5, 2.2, 4.4], "4.5": [8.3, 2.35, 4.6], "5": [9.2, 2.5, 4.8], "6": [11, 3, 6.6] } } } } };
const DRYWALL = { bugle: { name: "Bugle", drives: {
  cross: { norm: "DIN 18182-2", sizes: { "3.5": [8.5, 2.5, 4.8], "3.9": [8.5, 2.5, 4.8], "4.2": [8.5, 2.5, 4.8], "4.8": [8.5, 2.5, 4.8] } } } } };
/** What a screw is for: its heads, the usual one first, and the sizes to choose from. */
export const USES = {
  metal:   { name: "Metal", heads: HEADS },
  wood:    { name: "Wood", heads: WOOD, sizes: [2.5, 3, 3.5, 4, 4.5, 5, 6] },
  drywall: { name: "Drywall", heads: DRYWALL, sizes: [3.5, 3.9, 4.2, 4.8] },
};
export const SHAPES = { ...Object.fromEntries(Object.entries(HEADS).map(([k, h]) => [k, h.name])), bugle: "Bugle" };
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
export const DRIVES = { hex: "Hex socket", torx: "Torx", cross: "Phillips", square: "Square", slot: "Slot", none: "Plain" };
export const THREADS = Object.keys(SIZES).sort((a, b) => a - b);
export const SOURCES = {
  "ISO 4762": ["https://cdn.standards.iteh.ai/samples/24643/ff479778e7af4f3eb742ad5ca38881f2/ISO-4762-1997.pdf", "https://fasten.it/norms/norm/din_en_iso_4762"],
  "ISO 7380-1": ["https://cdn.standards.iteh.ai/samples/78699/a175805085534f98983d6c8aa583a5b0/ISO-7380-1-2022.pdf", "https://fasten.it/norms/norm/din_en_iso_7380-1"],
  "ISO 10642": ["https://westfieldfasteners.co.uk/Standards/ScrewBolt-SHCsk-M.pdf", "https://fasten.it/norms/norm/din_en_iso_10642"],
  "ISO 14579": ["https://cdn.standards.iteh.ai/samples/56455/12ad7960b6da426593b3a6a783c47b84/ISO-14579-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_14579"],
  "ISO 7045": ["https://cdn.standards.iteh.ai/samples/57372/fafe91d8504049fc8953281401736c79/ISO-7045-2011.pdf", "https://www.westfieldfasteners.co.uk/Standards/ScrewBolt-TXPan14583-M.html"],
  "ISO 14583": ["https://www.westfieldfasteners.co.uk/Standards/ScrewBolt-TXPan14583-M.html", "https://fasten.it/norms/norm/din_en_iso_14583"],
  "ISO 1580": ["https://cdn.standards.iteh.ai/samples/57369/c0b7cfb7fe9947579329bf75d7778d02/ISO-1580-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_1580"],
  "ISO 7046-1": ["https://cdn.standards.iteh.ai/samples/57373/eec1f81ca47845038a18aa4c66b91e22/ISO-7046-1-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_7046"],
  "ISO 14581": ["https://cdn.standards.iteh.ai/samples/56219/1ae60f07e2a24bb691e8e71ff0a064f4/ISO-14581-2013.pdf", "https://cdn.standards.iteh.ai/samples/56455/12ad7960b6da426593b3a6a783c47b84/ISO-14579-2011.pdf"],
  "ISO 2009": ["https://cdn.standards.iteh.ai/samples/6776/26f9488c269d47fe9f4ed4368b8a4501/ISO-2009-1994.pdf", "https://fasten.it/norms/norm/din_en_iso_2009"],
  "ISO 1207": ["https://cdn.standards.iteh.ai/samples/54039/15c540b697434b5d85128ca34672939c/ISO-1207-2011.pdf", "https://fasten.it/norms/norm/din_en_iso_1207"],
  "ISO 4017": ["https://cdn.standards.iteh.ai/samples/63206/dd63a69c4be3432aac1914bccda73b2c/ISO-4017-2014.pdf", "https://fasten.it/norms/norm/din_en_iso_4017"],
  "ISO 4032": ["https://fasten.it/norms/norm/din_en_iso_4032", "https://torqbolt.com/iso-4032-hexagon-nuts-dimensions-standards-specifications"],
  "ISO 7089": ["https://fasten.it/norms/norm/din_en_iso_7089", "https://westfieldfasteners.co.uk/Standards/Washer_ISO7089_M.html"],
  "Chipboard screws": ["https://cloud.nextpim.de/Cloud/61192f5e7358552b8de65fc4/a3ba70a2-990d-432c-fb8c-08d79e6bb09c/Product_data_sheet_EcoTec_Spanplattenschraube_EN.pdf", "https://www.obo-bettermann.com/products/chipboard-screw-with-torx-countersunk-head-stainless-steel-8-4-40-3191060.html", "https://westfieldfasteners.co.uk/A2-ChpbdScrew-TXCsk-3.html"],
  "DIN 7997": ["https://fasten.it/norms/norm/din_7997", "https://www.aspenfasteners.com/content/pdf/Metric_DIN_7997_spec.pdf"],
  "DIN 18182-2": ["https://www.fasten.it/norms/norm/din_18182-2", "https://www.fastenerdata.co.uk/fasteners/screws/metric-phillips-bugle-head-dry-wall-screw-coarse-thread-case-hardened-steel-din18182c.html"],
  "EN 10230-1, flat head": ["https://www.fasten.it/en/norms/norm/din_en_10230_1", "https://www.globalfastener.com/standards/detail.php?sid=MjU5MTQ%3D"],
  "EN 10230-1, lost head": ["https://www.fasten.it/en/norms/norm/din_en_10230_1", "https://www.globalfastener.com/standards/detail.php?sid=MjU5MTc"],
  "EN 10230-1, extra large head": ["https://www.fasten.it/en/norms/norm/din_en_10230_1"],
  "DIN 18182-2, nails": ["https://www.fasten.it/norms/norm/din_18182-2"],
  "Height of nail heads": ["https://wiresolutions.arcelormittal.com/repo/fanny/Pointes-Negoce_FR.pdf"],
};
