// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// QR codes (ISO/IEC 18004, model 2, versions 1 to 10) and barcodes (Code 128, ISO/IEC 15417), as outlines in mm like everything else on a label.

const utf8 = new TextEncoder();
// ---------- QR code
const LEVELS = ["L", "M", "Q", "H"], BITS_OF = { L: 1, M: 0, Q: 3, H: 2 };
const TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346]; // bytes in versions 1 to 10
const CHECK = { L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18], M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24], H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28] }; // of them for correction, in each block
const BLOCKS = { L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4], M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5], Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8], H: [1, 1, 2, 4, 4, 4, 5, 6, 8, 8] };
const PLACES = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]]; // middles of the small squares
const room = (v, level) => TOTAL[v - 1] - CHECK[level][v - 1] * BLOCKS[level][v - 1], lead = (v) => (v < 10 ? 2 : 3); // bytes for the text, less those that say how long it is
/** How many bytes of text a QR code holds here. */
export const QR_MOST = room(10, "L") - lead(10);

const times = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = (r << 1) ^ ((r >> 7) * 0x11d); r ^= ((b >> i) & 1) * a; } return r; };
function correction(data, n) { // Reed-Solomon
  const by = Array(n).fill(0); by[n - 1] = 1; let root = 1;
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) by[j] = times(by[j], root) ^ (by[j + 1] ?? 0); root = times(root, 2); }
  const rest = Array(n).fill(0); for (const b of data) { const f = b ^ rest.shift(); rest.push(0); by.forEach((c, i) => { rest[i] ^= times(c, f); }); } return rest;
}
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
/** How badly a pattern reads: long runs, blocks of one colour, what looks like a corner square, too much of one colour. */
function badness(m) {
  const n = m.length, lines = [...m, ...m.map((_, x) => m.map((r) => r[x]))]; let bad = 0;
  for (const l of lines) { let run = 1; for (let i = 1; i <= n; i++) if (i < n && l[i] === l[i - 1]) run++; else { if (run > 4) bad += run - 2; run = 1; } const s = `0000${l.map(Number).join("")}0000`; bad += 40 * [...s.matchAll(/(?=10111010000|00001011101)/g)].length; }
  for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) bad += 3;
  return bad + 10 * Math.floor(Math.abs((20 * m.flat().filter(Boolean).length) / (n * n) - 10));
}
const known = new Map(), kept = (key, make) => { if (!known.has(key)) { if (known.size > 400) known.clear(); known.set(key, make()); } return known.get(key); }; // a label is drawn many times while its size is looked for
/** The squares of a QR code: rows of true (black) and false. The smallest one that holds the text, with as much correction as it has room for. */
export const qr = (text) => kept(text, () => encoded(text));
function encoded(text) {
  const bytes = utf8.encode(text), v = TOTAL.findIndex((_, i) => room(i + 1, "L") - lead(i + 1) >= bytes.length) + 1; if (!v) throw new Error("too long for a QR code");
  const level = LEVELS.findLast((l) => room(v, l) - lead(v) >= bytes.length), n = 17 + 4 * v, most = room(v, level);
  const bits = []; const put = (value, long) => { for (let i = long - 1; i >= 0; i--) bits.push((value >> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); for (const b of bytes) put(b, 8); put(0, 4);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join("").padEnd(8, "0"), 2)); data.length = Math.min(data.length, most); for (let i = 0; data.length < most; i++) data.push(i % 2 ? 0x11 : 0xec);
  const count = BLOCKS[level][v - 1], extra = CHECK[level][v - 1], short = Math.floor(most / count), long = most % count, blocks = []; // the last ones are one byte longer
  for (let i = 0, at = 0; i < count; i++) { const size = short + (i >= count - long); blocks.push(data.slice(at, at + size)); at += size; }
  const ends = blocks.map((b) => correction(b, extra)), stream = []; for (let i = 0; i <= short; i++) for (const b of blocks) if (i < b.length) stream.push(b[i]); for (let i = 0; i < extra; i++) for (const e of ends) stream.push(e[i]);

  const m = Array.from({ length: n }, () => Array(n).fill(null)), set = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) m[y][x] = Boolean(on); };
  for (let i = 8; i < n - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  const p = PLACES[v - 1], last = p.length - 1; p.forEach((cy, j) => p.forEach((cx, i) => { if (![[0, 0], [0, last], [last, 0]].some(([a, b]) => a === i && b === j)) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const word = (v << 12) | r; for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), b = Math.floor(i / 3), on = (word >> i) & 1; set(a, b, on); set(b, a, on); } }
  const signed = (mask) => { // which correction and which mask, twice
    const d = (BITS_OF[level] << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const word = ((d << 10) | r) ^ 0x5412, on = (i) => (word >> i) & 1;
    for (let i = 0; i < 6; i++) set(8, i, on(i)); set(8, 7, on(6)); set(8, 8, on(7)); set(7, 8, on(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, on(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, on(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, on(i)); set(8, n - 8, true);
  };
  signed(0); const free = []; // the places for the text, in pairs of columns from the right, up and down
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) { if (right === 6) right = 5; for (let i = 0; i < n; i++) for (const x of [right, right - 1]) { const y = up ? n - 1 - i : i; if (m[y][x] === null) free.push([x, y]); } }
  let best = null, least = Infinity;
  MASKS.forEach((mask, k) => { free.forEach(([x, y], i) => { m[y][x] = Boolean(((stream[i >> 3] ?? 0) >> (7 - (i & 7))) & 1) !== (mask(x, y) === 0); }); signed(k); const bad = badness(m); if (bad < least) { least = bad; best = m.map((r) => [...r]); } });
  return best;
}
/** The black squares as shapes: what touches along a side is one shape. Where two of them meet only at a corner the corner is cut by a hair, or a solid would have an edge with four faces. x, y = the upper left corner. */
export const squares = (m, unit, x, y) => kept(m, () => outlines(m)).map((rings) => rings.map((r) => r.map(([a, b]) => [x + a * unit, y - b * unit])));
function outlines(m) {
  const n = m.length, black = (i, j) => Boolean(m[j]?.[i]), from = new Map(), loops = [], hair = (a, b) => 0.04 + 0.02 * (((a * 7 + b * 13) % 11) / 11); /* not the same at every corner: many corners on one slanted line spoil the triangles of a solid */ // from: corner -> where its edges go, with the black at their left when y points down
  const add = (a, b, c, d) => { const k = `${a} ${b}`; from.set(k, [...(from.get(k) ?? []), [c, d]]); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (black(i, j)) { if (!black(i, j - 1)) add(i + 1, j, i, j); if (!black(i - 1, j)) add(i, j, i, j + 1); if (!black(i, j + 1)) add(i, j + 1, i + 1, j + 1); if (!black(i + 1, j)) add(i + 1, j + 1, i + 1, j); }
  while (from.size) {
    const [key] = from.keys(), start = key.split(" ").map(Number), loop = []; let at = start, way = null;
    do {
      const k = at.join(" "), all = from.get(k), i = all.length > 1 && way ? all.findIndex(([c, d]) => way[0] * (d - at[1]) - way[1] * (c - at[0]) < 0) : 0, [next] = all.splice(i, 1), now = [next[0] - at[0], next[1] - at[1]]; // at a corner with two ways: stay on the same square
      const twice = black(at[0], at[1]) === black(at[0] - 1, at[1] - 1) && black(at[0] - 1, at[1]) === black(at[0], at[1] - 1) && black(at[0], at[1]) !== black(at[0] - 1, at[1]);
      loop.push({ at, was: way, now, twice }); if (!all.length) from.delete(k); way = now; at = next;
    } while (at[0] !== start[0] || at[1] !== start[1] || (from.get(start.join(" ")) && loop[0].twice && way[0] * loop[0].now[1] - way[1] * loop[0].now[0] >= 0));
    loop[0].was = way; const turns = loop.filter((p) => p.was[0] !== p.now[0] || p.was[1] !== p.now[1]);
    loops.push(turns.flatMap(({ at: [a, b], was, now, twice }) => { const cut = hair(a, b); return twice ? [[a - was[0] * cut, b - was[1] * cut], [a + now[0] * cut, b + now[1] * cut]] : [[a, b]]; }));
  }
  const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, holds = ([a, b], r) => r.reduce((c, [ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; return ay > b !== by > b && a < ax + ((b - ay) * (bx - ax)) / (by - ay) ? !c : c; }, false);
  const all = loops.map((r) => ({ r, a: area(r) })), out = all.filter((l) => l.a < 0).map((l) => ({ ...l, holes: [] })).sort((p, q) => q.a - p.a);
  for (const { r, a } of all) if (a > 0) out.find((o) => -o.a > a && holds(r[0], o.r)).holes.push(r);
  return out.map((o) => [o.r, ...o.holes]);
}

// ---------- barcode
const WIDTHS = "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(" ");
const PAIRS = 99, WORDS = 100, START_WORDS = 104, START_PAIRS = 105, STOP = 106;
/** What a barcode can say. */
export const barcodeKnows = (text) => /^[ -~]+$/.test(text);
/** The bars of a Code 128: { size, bars: [[start, width], ...] } in units of the thinnest bar. Digits go in pairs where that is shorter. */
export function barcode(text) {
  const out = []; let pairs = null;
  for (let i = 0; i < text.length;) {
    const digits = text.slice(i).match(/^\d*/)[0].length, end = digits === text.length - i, worth = digits >= (pairs ? 2 : i === 0 || end ? 4 : 6) || (digits === 2 && text.length === 2);
    if (worth && (pairs || digits % 2 === 0)) { if (!pairs) { out.push(out.length ? PAIRS : START_PAIRS); pairs = true; } out.push(+text.slice(i, i + 2)); i += 2; }
    else { if (pairs !== false) { out.push(out.length ? WORDS : START_WORDS); pairs = false; } out.push(text.charCodeAt(i) - 32); i++; }
  }
  out.push(out.reduce((s, c, i) => s + c * Math.max(1, i), 0) % 103, STOP);
  const bars = []; let at = 0; for (const c of out) [...WIDTHS[c]].forEach((w, i) => { if (i % 2 === 0) bars.push([at, +w]); at += +w; }); return { size: at, bars };
}
