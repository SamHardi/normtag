import { drawLabel, labelMeshes } from "../site/label.js"; import { check, fromText, listSpecs, toItem } from "../site/spec.js";
import { SMALL } from "../site/fasteners.js"; import assert from "node:assert/strict";
export const box = (pts) => { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)]; };
export const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
export const volume = ({ v, t }) => t.reduce((s, [a, b, c]) => { const [p, q, r] = [v[a], v[b], v[c]]; return s + (p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6; }, 0);
/** Every edge is used once in each direction: the mesh is closed and all faces look outwards. */
export function closed({ v, t }) { const e = new Map(); for (const f of t) for (let i = 0; i < 3; i++) { if (f[i] === f[(i + 1) % 3]) return false; const k = f[i] * v.length + f[(i + 1) % 3]; e.set(k, (e.get(k) || 0) + 1); } for (const [k, n] of e) { const a = Math.floor(k / v.length), b = k % v.length; if (n !== 1 || e.get(b * v.length + a) !== 1) return false; } return true; }
/** Least distance between two outlines, by their points and edges. */
export function gap(a, b) {
  const [p0, p1, p2, p3] = box(a), [q0, q1, q2, q3] = box(b), far = Math.hypot(Math.max(0, q0 - p1, p0 - q1), Math.max(0, q2 - p3, p2 - q3)); if (far > 1) return far; // never more than the real distance, and plenty
  const one = (p, r) => Math.min(...r.map((q, i) => { const n = r[(i + 1) % r.length], dx = n[0] - q[0], dy = n[1] - q[1], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - q[0] - t * dx, p[1] - q[1] - t * dy); }));
  return Math.min(...a.map((p) => one(p, b)), ...b.map((p) => one(p, a)));
}
/** The outlines of the tool hole on a label: alone, open in a small black head, or black in a head with an edge. */
export const holeRings = (l) => (l.alone || l.hole || l.front.length === 0 ? l.front.map((p) => p[0]) : l.front[0].length > 1 && l.s.head < SMALL ? l.front[0].slice(1) : l.front.slice(1).map((p) => p[0]));
/** The width of a tool hole as the tables give it. */
export function holeWidth(drive, rings) { const all = rings.flat(), b = box(all); if (drive === "triangle") return b[3] - b[2]; if (!["triwing", "pentalobe"].includes(drive)) return b[1] - b[0]; const m = [0, 1].map((i) => all.reduce((s, p) => s + p[i], 0) / all.length); return 2 * Math.max(...all.map((p) => Math.hypot(p[0] - m[0], p[1] - m[1]))); }
export const make = (spec, h = 11, w = 36) => { assert.deepEqual(check(spec), [], JSON.stringify(spec)); return drawLabel(toItem(spec), h, w); };
export function sound(l, name) { // closed, right volume, inside the groove, nothing touches
  let ok = true; const { body, inlay } = labelMeshes(l), b = box(l.art.flat(2)), h = l.height, w = l.width / 2 - 0.5; try { ok = closed(body) && closed(inlay) && volume(inlay) > 0; } catch { ok = false; } assert.ok(ok, `${name}: mesh not closed`);
  near(volume(body) + volume(inlay), volume(labelMeshes({ art: [], height: h, width: l.width, clip: l.clip }).body), 1e-3); assert.ok(b[0] >= -w && b[1] <= w && b[2] >= -h / 2 + 0.3 && b[3] <= h / 2 - 0.3, `${name} ${b}`);
  if (l.kind === "text") return; const end = box(l.words.flat(2))[1];
  for (const g of l.words) for (const q of [...l.side, ...l.front.slice(0, 1)]) assert.ok(gap(g[0], q[0]) >= 0.45, `${name}: writing too close, ${gap(g[0], q[0])}`);
  if (l.front.length) { const o = l.front[0]; if (l.side.length) assert.ok(gap(o[0], l.side[0][0]) >= 0.45, name); assert.ok(box(o[0])[0] - end >= 2 - 1e-6, name); if (l.front[1] && o[1]) assert.ok(gap(o[1], l.front[1][0]) >= 0.27, `${name}: tool hole too close, ${gap(o[1], l.front[1][0])}`); }
}

/** A full shape that would be cut is drawn as lines: then the length and the width are whole and real. */
export function asLines(l, length, width, name) {
  if (l.mode !== "lines") return false; const b = box(l.side.flat(2)); near(b[1] - b[0], length); near(b[3] - b[2], width);
  assert.ok(!l.cut && l.notes.some((n) => /No room for the full shape/.test(n)), name); return true;
}
export const parseItem = (text) => toItem(fromText(text)), parseList = (text) => listSpecs(text).map(toItem);
