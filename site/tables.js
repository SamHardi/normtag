// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// The tables of all sizes at the bottom of the page, with their sources.
import { SIZES, HEADS, USES, NAILS, DRIVES, THREADS, SOURCES } from "./fasteners.js";
import { el } from "./draw.js";

const row = (name, cells) => el("tr", {}, el("th", { scope: "row" }, name), ...cells.map((c) => el("td", {}, c === undefined ? "–" : String(c))));
/** groups = [[name, [row name, cells], ...], ...] */
function table(columns, groups) {
  const body = el("tbody");
  for (const [name, ...rows] of groups) body.append(el("tr", { class: "group" }, el("th", { colspan: columns.length + 1, scope: "colgroup" }, name)), ...rows.map((r) => row(...r)));
  const top = el("tr", {}, el("th", { scope: "col" }, "mm"), ...columns.map((c) => el("th", { scope: "col" }, String(c))));
  return el("div", { class: "scroll", tabindex: "0", role: "region", "aria-label": "Table of sizes" }, el("table", {}, el("thead", {}, top), body));
}
const headGroups = (heads, list, what = "") => Object.values(heads).flatMap((h) => Object.entries(h.drives).map(([d, n]) => {
  const names = ["Head width", "Head height", ...(d === "none" ? [] : ["Tool hole"])];
  return [`${what}${h.name} head${d === "none" ? "" : `, ${DRIVES[d]}`}, ${n.norm}`, ...names.map((name, i) => [name, list.map((t) => n.sizes[t]?.[i])])];
}));

export function showTables(place, sources) {
  const of = (k) => THREADS.map((t) => SIZES[t][k]), kinds = Object.values(NAILS), nails = [...new Set(kinds.flatMap((n) => Object.keys(n.heads)))].sort((a, b) => a - b);
  place.append(
    table(THREADS.map((t) => `M${t}`), [...headGroups(HEADS, THREADS), ["Nut, ISO 4032", ["Across flats", of("flats")]], ["Washer, ISO 7089", ["Hole", of("hole")], ["Width", of("outer")]]]),
    ...["wood", "drywall"].map((use) => table(USES[use].sizes, headGroups(USES[use].heads, USES[use].sizes, `${USES[use].name} screw, `))),
    table(kinds.map((n) => n.name), [["Nails, width of the head. Flat and lost head, large head: EN 10230-1. Drywall: DIN 18182-2", ...nails.map((d) => [d, kinds.map((n) => n.heads[d])])]]));
  Object.entries(SOURCES).forEach(([norm, urls], i) => {
    const links = urls.flatMap((u, j) => [...(j ? [", "] : []), el("a", { href: u, "aria-label": `${norm}, source ${j + 1}` }, String(j + 1))]);
    sources.append(i ? ". " : "Sources: ", `${norm} (`, ...links, ")");
  });
  sources.append(".");
}
