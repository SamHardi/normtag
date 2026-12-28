// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// Everything that is drawn on the page as SVG: the labels, the ruler, the drawings with measuring letters, the little icons of the lists.
import { roundRect, sideView, whole, headFront, frontWidth, nut, squareNut, washer, springWasher, lockSide, insertSide, insertFront, LABEL } from "./label.js";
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
  const { width: w, height: h } = l, all = svg("svg", { viewBox: `${-w / 2} ${-h / 2} ${w} ${h}`, role: "img", "aria-label": l.label ? `Label ${l.label}` : "Empty label", class: "label" },
    svg("path", { d: path([roundRect(w, h, LABEL.radius)]), fill: "#fff" }),
    svg("path", { d: l.art.map(path).join(""), fill: "#111", "fill-rule": "evenodd" }));
  all.style.setProperty("--ratio", w / h); all.style.setProperty("--round", `${(100 * LABEL.radius) / w}%`); return all;
}
/** What one page or one plate will look like. all = { label, at } as sheets() and arrange() give them, rule = the line to measure at the foot of a page. */
export function printout(all, [w, h], { name, rule, number, cuts = true } = {}) {
  const line = { fill: "none", "vector-effect": "non-scaling-stroke" }, tens = (n) => Array.from({ length: Math.ceil(n / 10) - 1 }, (_, i) => 10 * i + 10), grid = [...tens(w).map((x) => `M${x} 0V${h}`), ...tens(h).map((y) => `M0 ${y}H${w}`)].join("");
  return svg("svg", { viewBox: `-1 -1 ${w + 2} ${h + 2}`, role: "img", "aria-label": name },
    svg("rect", { width: w, height: h, rx: rule ? 0 : 4, fill: rule ? "#fff" : "#4a4e53" }), ...(rule ? [] : [svg("path", { d: grid, stroke: "#5d6268", ...line })]),
    ...all.map(({ label: l, at: [x, y] }) => svg("g", { transform: `translate(${+(rule ? x : w / 2 + x).toFixed(3)} ${+(rule ? h - y : h / 2 - y).toFixed(3)})` },
      rule ? svg("rect", { x: -l.width / 2, y: -l.height / 2, width: l.width, height: l.height, stroke: cuts ? "#999" : "none", ...line }) : svg("path", { d: path([roundRect(l.width, l.height, LABEL.radius)]), fill: "#fff" }),
      svg("path", { d: l.art.map(path).join(""), fill: "#111", "fill-rule": "evenodd" }))),
    ...(rule ? [svg("path", { d: `M${rule.x} ${h - rule.y}h${rule.long}m0-1.5v3m${-rule.long} 0v-3`, stroke: "#555", ...line }), svg("text", { x: rule.x + rule.long + 4, y: h - rule.y + 1, "font-size": 3, fill: "#444" }, rule.text), ...(number ? [svg("text", { x: w - rule.x - 9, y: h - rule.y + 1, "font-size": 3, fill: "#444" }, number)] : [])] : []));
}

/** Millimetres below the label, as wide as the label. */
export function ruler(width) {
  const step = width > 100 ? 20 : 10, marks = Array.from({ length: Math.floor(width) + 1 }, (_, i) => i), u = width / 36;
  const line = marks.map((i) => `M${i} 0V${(i % step === 0 ? 2.2 : i % 5 === 0 ? 1.5 : 0.8) * u}`).join("");
  return svg("svg", { viewBox: `${-0.1 * u} 0 ${width + 0.2 * u} ${4.6 * u}`, "aria-hidden": "true", class: "ruler" },
    svg("path", { d: line, "stroke-width": 0.09 * u }),
    ...marks.filter((i) => i % step === 0 && i).map((i) => svg("text", { ...(width - i < 2 * u ? { x: width, class: "last" } : { x: i }), y: 4.2 * u, "font-size": 1.5 * u }, i === step ? `${i} mm` : String(i))));
}

/** Where the sizes of a part can be seen on its label: [{ size, edge, from, to }], in mm from the middle, y upwards. edge = the side of the label where the line stands: the bottom for every width, so that the ruler reads it, and the nearest side for a height. A size that is not drawn, or not whole, is left out. */
export function measures(l) {
  if (l.mode === "free") return []; const { s, mode } = l, list = [], lost = (...w) => l.losses.some((x) => w.includes(x.word)), box = (rings) => { const p = rings.flat(), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; };
  const upright = (size, y, d, b) => list.push({ size, edge: b.x0 + l.width / 2 < l.width / 2 - b.x1 ? "left" : "right", from: y - d / 2, to: y + d / 2 });
  const flat = (size, x, d) => list.push({ size, edge: "bottom", from: x - d / 2, to: x + d / 2 });
  if (l.kind === "insert" || (l.kind === "nut" && s.shape === "lock")) { // from the side, and from its end where there was room
    const b = box([l.side[0][0]]), end = l.front[0] && box([l.front[0][0]]); flat("length", (b.x0 + b.x1) / 2, b.x1 - b.x0);
    const d = s.outer ?? s.flats, on = [b, ...(end ? [end] : [])].find((e) => Math.abs(e.y1 - e.y0 - d) < 0.02); if (l.kind === "insert") upright("head", (b.y0 + b.y1) / 2, d, end ?? b); else if (on) upright("head", (on.y0 + on.y1) / 2, d, end ?? b); else if (end) flat("head", (end.x0 + end.x1) / 2, d);
    if (end) flat("shank", (end.x0 + end.x1) / 2, s.hole); return list;
  }
  if (l.kind === "nut" || l.kind === "washer") {
    const b = box([l.side[0][0]]), d = l.kind === "nut" ? s.flats : s.outer, x = (b.x0 + b.x1) / 2; // the hole is in the middle, in a spring washer it is open
    if (Math.abs(b.x1 - b.x0 - d) < 0.02) flat("head", x, d); else if (!l.cut) upright("head", b.y1 - d / 2, d, b); flat("shank", x, s.hole); return list;
  }
  if (l.kind !== "screw") return list;
  const headed = s.shape !== "none", drawn = l.side.length > 0, b = drawn && box(l.side.flat()), whole = ["shape", "outline"].includes(mode);
  if (drawn && !["width", "none"].includes(mode) && !lost("shortened", "too big")) list.push({ size: "length", edge: "bottom", from: b.x1 - l.length, to: b.x1 });
  if (drawn && whole) { const y = b.y1 - (headed ? s.head : s.d) / 2; if (headed && !lost("head cut")) upright("head", y, s.head, b); upright("shank", y, s.d, b); }
  else if (drawn && mode !== "length") upright("shank", (b.y0 + b.y1) / 2, s.d, b);
  if (l.inHead?.size === 1) flat("tool", l.inHead.x, s.socket); // only at its real size
  if (l.front.length) {
    const f = box(l.front.flat()), x = (f.x0 + f.x1) / 2, y = (f.y0 + f.y1) / 2;
    if (!headed) { if (!l.alone && !list.some((m) => m.size === "shank")) flat("shank", x, s.d); } else if (!l.alone && !list.some((m) => m.size === "head")) { if (s.shape === "hex") upright("head", y, s.head, f); else flat("head", x, s.head); }
    if (s.drive === "slot") upright("tool", y, s.socket, f); else if (s.drive !== "none") flat("tool", x, s.socket);
  }
  return list;
}

/** The label with a coloured line for every size, outside of it: on the label they would look printed. The small ones stand next to the label, the others behind them. Below the label the small ones stand on the ruler, and lines that are clear of each other stand side by side. */
export function sheet(l, list) {
  const lanes = [], free = (m) => { const i = lanes.findIndex((r) => r.every((o) => m.from > o.to + 0.8 || m.to < o.from - 0.8)), n = i < 0 ? lanes.push([]) - 1 : i; lanes[n].push(m); return n; };
  const lines = ["left", "right", "bottom"].flatMap((edge) => list.filter((m) => m.edge === edge).sort((a, b) => a.to - a.from - (b.to - b.from)).map((m, i) => {
    const lane = edge === "bottom" ? free(m) : i;
    const up = edge === "left" || edge === "right", full = up ? l.height : l.width, line = el("i", { class: `dim ${up ? "up" : ""} at-${edge} lane-${lane}`, "data-size": m.size, "aria-hidden": "true" });
    line.style[up ? "top" : "left"] = `${(100 * (up ? full / 2 - m.to : full / 2 + m.from)) / full}%`; line.style[up ? "height" : "width"] = `${(100 * (m.to - m.from)) / full}%`; return line;
  }));
  return el("div", { class: "sheet" }, picture(l), ...lines);
}

/** One small drawing for a choice in a list. */
export function little(shapes, w, h) {
  const m = 0.3;
  return svg("svg", { viewBox: `${-m} ${-h / 2 - m} ${w + 2 * m} ${h + 2 * m}`, "aria-hidden": "true" },
    svg("path", { d: shapes.map(path).join(""), "fill-rule": "evenodd" }));
}

/** Drawing with letters: which size is measured where. */
export function drawing(spec) {
  const s = toItem({ ...spec, show: undefined }).s, t = spec.type, lines = [], dim = (a, b, letter, side, far) => lines.push([a, b, letter, side, far]);
  let shapes, box, u;
  if (t === "screw" || t === "nail") {
    const h = s.head / 2, front = spec.front !== false && (s.shape !== "none" || (s.drive ?? "none") !== "none"), fw = front ? frontWidth(s) : 0, all = whole(s.shape);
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
  } else if (t === "insert" || s.shape === "lock") {
    const long = t === "insert" ? spec.length ?? toItem(spec).length : s.high, wide = s.outer ?? s.flats, h = t === "insert" ? wide / 2 : wide / Math.sqrt(3), c = long + wide * 0.35 + wide / 2, r = s.hole / 2;
    u = Math.max((c + wide / 2) / 14, h / 4); shapes = [t === "insert" ? insertSide(s, long, 0, 0) : lockSide(s, 0, 0, true), t === "insert" ? insertFront(s, c, 0) : nut(s, c - wide / 2, 0)]; box = [0, c + wide / 2, h];
    dim([c - wide / 2, h], [c + wide / 2, h], "A", "top"); dim([c - r, -h], [c + r, -h], "B", "bottom"); dim([0, -h], [long, -h], "C", "bottom");
  } else {
    const wide = s.flats ?? s.outer, h = s.shape === "square" ? s.flats / 2 : t === "nut" ? s.flats / Math.sqrt(3) : s.outer / 2, r = s.hole / 2;
    u = Math.max(wide / 9, h / 4); shapes = [{ square: squareNut, spring: springWasher }[s.shape]?.(s, 0, 0) ?? (t === "nut" ? nut : washer)(s, 0, 0)]; box = [0, wide, h];
    dim([0, h], [wide, h], "A", "top"); dim([wide / 2 - r, -h], [wide / 2 + r, -h], "B", "bottom");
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
