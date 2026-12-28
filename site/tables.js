// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// The tables of all sizes at the bottom of the page, with their sources.
import { SIZES, HEADS, USES, NAILS, NUTS, WASHERS, SET, INSERTS, DRIVES, THREADS, SOURCES, USUAL, EYE, BITS } from "./fasteners.js";
import { el, little } from "./draw.js";
import { headFront } from "./label.js";

const row = (name, cells) => el("tr", {}, el("th", { scope: "row" }, name), ...cells.map((c) => el("td", {}, c === undefined ? "–" : String(c))));
/** groups = [[name, [row name, cells], ...], ...] */
function table(columns, groups) {
  const body = el("tbody");
  for (const [name, ...rows] of groups) body.append(el("tr", { class: "group" }, el("th", { colspan: columns.length + 1, scope: "colgroup" }, name)), ...rows.map((r) => row(...r)));
  const top = el("tr", {}, el("th", { scope: "col" }, "mm"), ...columns.map((c) => el("th", { scope: "col" }, String(c))));
  return el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": "Table of sizes" }, el("table", {}, el("thead", {}, top), body));
}
const others = (n) => { const by = {}; for (const [t, norm] of Object.entries(n.other ?? {}).sort(([a], [b]) => a - b)) (by[norm] ??= []).push(`M${t}`); return by; }; // the sizes that come from another place than the norm of the table
const headGroups = (heads, list, what = "") => [...Object.values(heads).flatMap((h) => Object.entries(h.drives).filter(([, n]) => ![USUAL, EYE].includes(n.norm)).map(([d, n]) => {
  const names = ["Head width", "Head height", ...(d === "none" ? [] : ["Tool hole"])];
  return [`${what}${h.name} head${d === "none" ? "" : `, ${DRIVES[d]}`}, ${n.norm}${Object.entries(others(n)).map(([norm, l]) => `. ${l.join(", ")}: ${norm === EYE ? "tool hole by eye" : norm}`).join("")}`, ...names.map((name, i) => [name, list.map((t) => n.sizes[t]?.[i])])];
})), ...[[USUAL, "tool holes of the usual size, not from a standard for this head"], [EYE, "special tool holes, sizes by eye"]].map(([norm, title]) => [`${what}${title}`, ...Object.values(heads).flatMap((h) => Object.entries(h.drives).filter(([, n]) => n.norm === norm).map(([d, n]) => [`${h.name}, ${DRIVES[d]}`, list.map((t) => n.sizes[t]?.[2])]))]).filter((g) => g.length > 1)].map(([name, ...rows]) => [name[0].toUpperCase() + name.slice(1), ...rows]);

/** Every kind of tool with its hole, all of one kind at the same scale, and the width in mm of each size. */
const MEASURED = { torx: "Torx and security Torx, from point to point", hex: "Hex and security hex, across flats", square: "Square (Robertson), across flats", pentalobe: "Pentalobe, across the lobes", triangle: "Triangle, from a side to the corner", triwing: "Tri-wing, over the arms, by eye", spanner: "Snake eye, over both holes, by eye" };
export function showTools(place) {
  const snake = HEADS.pan.drives.spanner.sizes, all = { ...BITS, spanner: Object.fromEntries(Object.keys(snake).sort((a, b) => a - b).map((t) => [`M${t}`, snake[t][2]])) };
  for (const [drive, title] of Object.entries(MEASURED)) { const most = 1.25 * Math.max(...Object.values(all[drive])); place.append(el("section", {}, el("h3", {}, title), el("ul", { class: "tools" }, ...Object.entries(all[drive]).map(([name, w]) => el("li", {}, little(headFront({ head: 20, shape: "pan", drive, socket: w }, most / 2, 0, false), most, most), el("b", {}, name), ...(name === `${w} mm` ? [] : [el("span", {}, `${w} mm`)])))))); }
}

export function showTables(place, sources) {
  const of = (k) => THREADS.map((t) => SIZES[t][k]), part = (n, i) => THREADS.map((t) => [n.sizes[t]].flat(1)[i]), kinds = Object.values(NAILS), nails = [...new Set(kinds.flatMap((n) => Object.keys(n.heads)))].sort((a, b) => a - b);
  place.append(
    table(THREADS.map((t) => `M${t}`), [...headGroups(HEADS, THREADS), ...Object.entries(SET).map(([d, n]) => [`Set screw, no head, ${DRIVES[d]}, ${n.norm}`, ["Tool hole", THREADS.map((t) => n.sizes[t])]]),
      ["Nut, ISO 4032", ["Across flats", of("flats")]], [`Lock nut, ${NUTS.lock.norm}. M2, M2.5: sizes of makers. Width of its ring by eye`, ["Across flats", part(NUTS.lock, 0)], ["Height", part(NUTS.lock, 1)]], [`Square nut, ${NUTS.square.norm}`, ["Across flats", part(NUTS.square, 0)]],
      ["Washer, ISO 7089", ["Hole", of("hole")], ["Outer diameter", of("outer")]], [`Spring washer, ${WASHERS.spring.norm}. Width of its gap by eye`, ["Hole", part(WASHERS.spring, 1)], ["Outer diameter", part(WASHERS.spring, 0)]],
      [`Heat-set insert. No standard, sizes of ${INSERTS.norm.replace(",", " and")}`, ["Outer diameter", part(INSERTS, 0)], ["Lengths", part(INSERTS, 2).map((l) => l?.toSorted((a, b) => a - b).join(", "))]]]),
    ...["wood", "drywall"].map((use) => table(USES[use].sizes, headGroups(USES[use].heads, USES[use].sizes, `${USES[use].name} screw, `))),
    table(kinds.map((n) => n.name), [["Nails, width of the head. Flat and lost head, large head: EN 10230-1. Drywall: DIN 18182-2", ...nails.map((d) => [d, kinds.map((n) => n.heads[d])])]]));
  Object.entries(SOURCES).forEach(([norm, urls], i) => {
    const links = urls.flatMap((u, j) => [...(j ? [", "] : []), el("a", { href: u, "aria-label": `${norm}, source ${j + 1}` }, String(j + 1))]);
    sources.append(i ? ". " : "Sources: ", `${norm} (`, ...links, ")");
  });
  sources.append(".");
}
