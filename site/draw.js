// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// Everything that is drawn on the page as SVG: the labels, the ruler, the drawings with measuring letters, the little icons of the lists.
import { roundRect, sideView, whole, headFront, frontWidth, nut, washer, LABEL } from "./label.js";
import { toItem } from "./spec.js";

const SVG = "http://www.w3.org/2000/svg";
const fill = (e, attrs, inside) => {
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...inside); return e;
};
export const el = (tag, attrs = {}, ...inside) => fill(document.createElement(tag), attrs, inside);
export const svg = (tag, attrs = {}, ...inside) => fill(document.createElementNS(SVG, tag), attrs, inside);
export const path = (rings) => rings.map((r) => `M${r.map(([x, y]) => `${x.toFixed(3)} ${(-y).toFixed(3)}`).join("L")}Z`).join("");
export const icon = (name) => svg("svg", { "aria-hidden": "true" }, svg("use", { href: `#i-${name}` }));
export const LETTER = "ABCDE";

/** A label, from the same outlines as the files. */
export function picture(l) {
  const { width: w, height: h } = l;
  return svg("svg", { viewBox: `${-w / 2} ${-h / 2} ${w} ${h}`, role: "img", "aria-label": l.label ? `Label ${l.label}` : "Empty label", class: "label" },
    svg("path", { d: path([roundRect(w, h, LABEL.radius)]), fill: "#fff" }),
    svg("path", { d: l.art.map(path).join(""), fill: "#111", "fill-rule": "evenodd" }));
}

/** Millimetres below the label, as wide as the label. part = [from, to, length]: where the length of the part lies, drawn above the marks. */
export function ruler(width, part) {
  const step = width > 100 ? 20 : 10, marks = Array.from({ length: Math.floor(width) + 1 }, (_, i) => i), u = width / 36;
  const line = marks.map((i) => `M${i} 0V${(i % step === 0 ? 2.2 : i % 5 === 0 ? 1.5 : 0.8) * u}`).join("");
  const up = -1.3 * u, size = part ? [svg("path", { class: "size", d: `M${part[0]} ${up}H${part[1]}M${part[0]} ${up - 0.6 * u}v${1.2 * u}M${part[1]} ${up - 0.6 * u}v${1.2 * u}`, "stroke-width": 0.16 * u })] : [];
  return svg("svg", { viewBox: `${-0.1 * u} ${-2.1 * u} ${width + 0.2 * u} ${6.7 * u}`, "aria-hidden": "true", class: "ruler" },
    ...size, svg("path", { d: line, "stroke-width": 0.09 * u }),
    ...marks.filter((i) => i % step === 0 && i).map((i) => svg("text", { x: i, y: 4.2 * u, "font-size": 1.5 * u }, i === step ? `${i} mm` : String(i))));
}

/** Where the length of a part lies on its label, from the left edge, or nothing when it is not drawn whole. */
export function lengthOn(l) {
  if (l.kind !== "screw" || !l.side.length || ["width", "none"].includes(l.mode) || l.losses.some((x) => ["shortened", "too big"].includes(x.word))) return null;
  const to = Math.max(...l.side.flat(2).map((p) => p[0])) + l.width / 2; return [to - l.length, to];
}

/** One small drawing for a choice in a list. */
export function little(shapes, w, h) {
  const m = 0.3;
  return svg("svg", { viewBox: `${-m} ${-h / 2 - m} ${w + 2 * m} ${h + 2 * m}`, "aria-hidden": "true" },
    svg("path", { d: shapes.map(path).join(""), "fill-rule": "evenodd" }));
}

/** Drawing with letters: which size is measured where. */
export function drawing(spec) {
  const s = toItem(spec).s, t = spec.type, lines = [], dim = (a, b, letter, side, far) => lines.push([a, b, letter, side, far]);
  let shapes, box, u;
  if (t === "screw" || t === "nail") {
    const h = s.head / 2, front = spec.front !== false && s.shape !== "none", fw = front ? frontWidth(s) : 0, all = whole(s.shape);
    const under = Math.max(0.5, spec.length - (all ? s.height : 0)), drawn = Math.min(under, Math.max(7, s.head * 1.3, s.tip ? s.d * 1.5 + 7 : 0));
    const e = s.height + drawn, gap = front ? s.head * 0.75 + 1.5 : 2, c = e + gap + fw / 2, mid = s.tip ? Math.max(s.height, e - 1.5 * s.d) : e;
    u = (c + fw / 2) / 21; box = [0, c + fw / 2, h];
    shapes = [...sideView(s, 0, 0, under, drawn).map((p) => [p]), ...(front ? headFront(s, c, 0) : [])];
    if (s.shape !== "none") { dim([0, h], [0, -h], "A", "left"); dim([0, h], [s.height, h], "B", "top"); }
    dim([mid, s.d / 2], [mid, -s.d / 2], "C", "right", e - mid); dim([all ? 0 : s.height, -h], [e, -h], "D", "bottom");
    if (front && s.drive !== "none") {
      const w = s.socket / 2;
      if (s.drive === "slot") dim([c + fw / 2, w], [c + fw / 2, -w], "E", "right"); else dim([c - w, -h], [c + w, -h], "E", "bottom");
    }
  } else {
    const wide = t === "nut" ? (2 * s.flats) / Math.sqrt(3) : s.outer, h = (s.flats ?? s.outer) / 2, r = s.hole / 2;
    u = Math.max(wide / 9, h / 4); shapes = [(t === "nut" ? nut : washer)(s, 0, 0)]; box = [0, wide, h];
    dim([wide / 2, h], [wide / 2, -h], "A", "left", wide / 2); dim([wide / 2 - r, -h], [wide / 2 + r, -h], "B", "bottom");
  }
  return measured(shapes, lines, [box[0], box[1], -box[2], box[2]], u, "Drawing that shows where each size is measured");
}

/** The label cut through, front up: the groove at both edges, the writing in white. */
export function clipDrawing({ thickness: t, grooveDepth: g, grooveHeight: h, grooveFromBack: b }) {
  const w = 3.4, u = Math.max(0.115, t / 14), a = w / 2 - 0.7, z = w / 2 + 0.7;
  const lines = [[[0, t], [0, 0], "A", "left", 5 * u], ...(g ? [[[0, t], [g, t], "B", "top"], [[0, b + h], [0, b], "C", "left"], [[w, b], [w, 0], "D", "right"]] : [])];
  const right = g ? [[w, b], [w - g, b], [w - g, b + h], [w, b + h]] : [], left = g ? [[0, b + h], [g, b + h], [g, b], [0, b]] : [];
  const ring = [[0, 0], [w, 0], ...right, [w, t], [0, t], ...left], ink = [[a, t], [z, t], [z, t - LABEL.inlay], [a, t - LABEL.inlay]];
  const word = (s, y) => svg("text", { x: w / 2, y: -y, "font-size": 1.3 * u, class: "side" }, s);
  return measured([[ring, ink]], lines, [-5 * u, w, 0, t], u, "The label cut through, with its groove", word("Front, with the writing", t + 1.6 * u), word("Back", -1.6 * u));
}

/** Shapes with measuring lines. lines = [from, to, letter, side, how much further out], box = [left, right, bottom, top], u = size of the letters and gaps. */
function measured(shapes, lines, box, u, name, ...more) {
  const g = svg("g", { class: "dims" }), line = (d, width) => g.append(svg("path", { d, "stroke-width": width * u }));
  for (const [a, b, letter, side, far = 0] of lines) {
    const off = 1.5 * u, d = { left: [-off - far, 0], right: [off + far, 0], top: [0, off], bottom: [0, -off] }[side];
    const p = [a[0] + d[0], a[1] + d[1]], q = [b[0] + d[0], b[1] + d[1]], k = [Math.sign(d[0]), Math.sign(d[1])];
    for (const [m, n] of [[a, p], [b, q]]) line(`M${m[0]} ${-m[1]}L${n[0] + k[0] * u * 0.35} ${-(n[1] + k[1] * u * 0.35)}`, 0.05);
    line(`M${p[0]} ${-p[1]}L${q[0]} ${-q[1]}`, 0.09);
    g.append(svg("text", { x: (p[0] + q[0]) / 2 + k[0] * u * 0.95, y: -((p[1] + q[1]) / 2 + k[1] * u * 0.95), "font-size": 1.45 * u }, letter));
  }
  const m = 3.4 * u, view = [box[0] - m, -box[3] - m, box[1] - box[0] + 2 * m, box[3] - box[2] + 2 * m];
  return svg("svg", { viewBox: view.join(" "), role: "img", "aria-label": name }, svg("path", { d: shapes.map(path).join(""), "fill-rule": "evenodd", class: "part" }), g, ...more);
}
