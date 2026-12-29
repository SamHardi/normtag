// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
import { SIZES, HEADS, USES, SHAPES, NAILS, RINGS, SET, INSERTS, DRIVES, ALSO, ALSO_HEAD, THREADS, SPECIAL, BITS, EYE, from, bitName, largestHole, smallestHole } from "./fasteners.js";
import {
  KEYS, SIDES, by, standard, threadsOf, largestEnd, full, isCustom, otherBit, check, same, codeSays, inLengths, autoText, toItem, sizeOf, describe,
  listSpecs, sorted, ORDERS, looksCounted, looksDecimal, hasPieces, lookalikes, scaled, partName, readJson, writeJson, writeList, agentGuide, usualSize, usualClip, checkSize, CLIP_KEYS, readLink, writeLink,
} from "./spec.js";
import { picker } from "./picker.js";
import {
  drawLabel, ways, shortest, sideView, whole as headIncluded, sizeLines, headLines, lengthLine, widthLine, headFront, inHead, nut, squareNut, washer, springWasher, lockSide, arrange,
  LABEL, CLIP, HEIGHT, WIDTH, LETTERS, MARGIN, WIDTHS, BINS, TAPES, BED, BEDS, bedSize, UNIT,
} from "./label.js";
import { make3mf, makeStl } from "./files.js";
import { PAGES, RULE, sheets, makePdf, makePng, plainName } from "./paper.js";
import { el, icon, picture, printout, ruler, measures, sheet, little, drawing, clipDrawing, LETTER } from "./draw.js";
import { showTables, showTools } from "./tables.js";

const $ = (id) => document.getElementById(id), STORE = "fastener-labels"; // the first name of this page: another key would lose the lists that people have
let keyed = false; for (const [e, on] of [["keydown", true], ["pointerdown", false]]) addEventListener(e, () => { keyed = on; }, true); // the ring round a title is for the keyboard: after a click it looks like a field
const phone = matchMedia("(max-width: 900px), (max-height: 500px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");

// ---------- the list, how it is kept, and Undo
let labels = listSpecs("M3x8, M3x20, M3x12 button, M3x12 pan phillips, M3x16 countersunk torx, 3x20 wood, 2.2x25 nail, M3 nut, M3 washer, Spare parts");
let size = usualSize(); // of the label itself: height, width, clip
let welcome;            // this visit began with the examples
let sample = true;      // the list is only our examples: they are not kept, and make room for the first own label
let editing = -1, session = 0; // which label is in the form, and a number for each time a label is opened
let drafted = null;     // the new label that was in the form when another one was opened, also a wrong one
let draftedLengths;     // and its lengths, when several were ticked
let before = null;      // for Cancel: the list and the place of the label in it, { at, labels, sample }, when the label was opened
const past = [];        // for Undo: { labels, size, sample, what, key, at }, at = the label that was open
const future = [];      // for Redo: the same, what was taken back. A change empties it

let rows = false; try { rows = localStorage.getItem(`${STORE}-rows`) === "1"; } catch { /* side by side */ } // the labels side by side, or a table
let order = null; // how the list is sorted: "length", "-length" from large to small, null = as the labels were added. It stays so after every change
const inOrder = (list) => (order ? sorted(list, order) : list), sortedBy = () => order?.replace("-", "") ?? "";
const readOrder = () => { try { const o = localStorage.getItem(`${STORE}-order`); order = Object.hasOwn(ORDERS, o?.replace(/^-/, "") ?? "") ? o : null; } catch { order = null; } };

/** Before a change. Changes with the same key that follow each other, such as typing, are one step. */
function remember(what, key) {
  future.length = 0;
  if (lost) { lost = false; try { localStorage.removeItem(`${STORE}-before`); } catch { /* it stays */ } } // from here on the list that was lost is a step of Undo, or not wanted
  const last = past.at(-1);
  if (key && last?.key === key) last.what = what; else { if ($("toast").querySelector(".undo")) say(""); past.push({ ...state(), what, key }); } // an Undo in a message is for the last step only
  if (past.length > 100) past.shift();
}
function change(next, what, message = `${what}.`, speak = say) { remember(what); labels = next; sample = false; render(); speak(message); }
function undo() {
  if (!$("paste").hidden && $("source").getAttribute("aria-invalid") === "true") { // a wrong line was never in the list
    const text = $("source").value, b = el("button", { type: "button", class: "link" }, "Bring my text back"); b.addEventListener("click", () => { say(""); if ($("paste").hidden) { stop(); open("paste"); } $("source").value = text; typed(); $("source").focus(); });
    leaveText(); box(); return say("Back to your list as it was. ", b);
  }
  const last = past.pop(); if (!last) return; const back = lost; lost = false; if (back) try { localStorage.removeItem(`${STORE}-before`); } catch { /* it stays */ }
  future.push({ ...state(), what: last.what, mine: last.mine }); restore(last); if (last.mine?.mine === writeJson(labels, size)) putAside(); say(back ? `Your ${count(labels.length)} are back.` : `Undone: ${last.what}.`);
}
/** A link takes the place of the own list. That one is put aside, also for the next visit, until it is brought back. { mine, link }: both as they were then. */
const aside = () => { try { return JSON.parse(localStorage.getItem(`${STORE}-mine`)); } catch { return null; } };
function putAside(text) { try { if (text) localStorage.setItem(`${STORE}-mine`, JSON.stringify(text)); else localStorage.removeItem(`${STORE}-mine`); } catch { /* only until the page is closed */ } }
/** The list that was put aside is the first step of Undo. */
function offerMine() {
  const a = aside(); if (!a) return false; const r = readJson(a.mine ?? ""); if (r.errors.length || !r.labels.length || (!sample && a.mine === writeJson(labels, size))) { putAside(); return false; }
  past.unshift({ labels: r.labels, size: r.size ?? size, sample: false, what: "the list from the link", at: -1, mine: a }); return !sample && a.link === writeJson(labels, size);
}
const state = () => ({ labels, size, sample, order, at: editing, before, picked: picking && chosenOnes() });
function restore(s) {
  const open = editing >= 0; ({ labels, size, sample } = s); if (s.order !== undefined) order = s.order; if (picking && s.picked) picking = new Set(s.picked); /* the same labels stay selected */ stop(); clipFields(); const again = open && s.at >= 0 && labels[s.at]; if (again) { editing = s.at; before = s.before; } /* its place in the list stays */ render();
  if (again) load(labels[s.at], s.at, true); else preview(); // the label stays open
}
function redo() { const next = future.pop(); if (!next) return; if (next.mine) putAside(next.mine); past.push({ ...state(), what: next.what, mine: next.mine }); restore(next); say(`Redone: ${next.what}.`); }

let saved = 0, wrote = []; // when this tab wrote the list, and what it wrote last
let hearing = false; // the list comes from another tab: saving it again could write an older one over the next change there
let behind = false; // another tab has a newer version of this page: its list must not be written over
let lost = false; // a longer list was found that another tab had cut
let kept = true; // false once the browser refused to keep the list
/** A mark for what was saved: a tab with an older version of this page writes no mark. */
const mark = (text) => { let h = 0; for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0; return `${text.length} ${h}`; };
function keep() {
  if (behind || hearing) return;
  try { if (order !== localStorage.getItem(`${STORE}-order`)) { if (order) localStorage.setItem(`${STORE}-order`, order); else localStorage.removeItem(`${STORE}-order`); } } catch { /* until the page is closed */ }
  try { const text = sample ? null : writeJson(labels, size); if (text === localStorage.getItem(STORE)) return; saved = Date.now(); if (text === null) localStorage.removeItem(STORE); else { localStorage.setItem(`${STORE}-mark`, mark(text)); localStorage.setItem(STORE, text); wrote = [...wrote, text].slice(-50); } } catch {
    if (kept) setTimeout(() => say("This browser does not keep your list. Download it, or copy it as JSON, before you close the page."), 0);
    kept = false;
  }
}
/** What this browser has kept. Returns false when a part of it could not be read. */
function recall() {
  readOrder(); let text; try { text = localStorage.getItem(STORE); } catch { return true; }
  if (text === null) return true; // the first visit. An empty list stays empty
  const read = readJson(text); labels = read.labels.filter((l) => !check(l).length); size = read.size ?? size; sample = false;
  if (read.errors.length) try { localStorage.setItem(`${STORE}-before`, text); } catch { /* full */ }
  return !read.errors.length;
}
const whole = recall();
/** A tab with an older version of this page does not know everything in the list, and saves it without that. The whole list was put aside: Undo brings it back. */
if (whole) try {
  const r = readJson(localStorage.getItem(`${STORE}-before`) ?? ""); lost = !r.errors.length && r.labels.length > labels.length && !sample; if (lost) past.push({ labels: r.labels, size: r.size ?? size, sample: false, what: "the list that was cut", at: -1 });
} catch { /* nothing there */ }

const guest = offerMine(); // the list is still the one of the link

let toastTimer;
const voice = () => $($("export").open ? "told-export" : "told"); // for screen readers: behind an open window nothing is read out
function say(text, ...more) {
  clearTimeout(toastTimer); $("toast").replaceChildren(text, ...more); $("toast").classList.toggle("on", text !== "");
  voice().textContent = text; // the message itself is hidden until it shows, and a hidden region is not read out
  if (text) toastTimer = setTimeout(() => $("toast").classList.remove("on"), 3500 + 60 * text.length);
}

/** Says what was done, with a button that takes it back. */
function offer(text, opened) {
  const b = el("button", { type: "button", class: "link undo" }, "Undo"); b.addEventListener("click", (e) => { while (opened && past.length > 1 && past.at(-1).before?.id === opened.id && past.at(-2).before?.id === opened.id && past.at(-2).at >= 0) past.pop(); const had = labels; undo(); if (editing >= 0 || !$("paste").hidden) return; // the button is gone: the focus goes to what came back
    const i = labels.findIndex((l) => !had.includes(l)), li = $("labels").children[i]; (li && !li.hidden ? li.querySelector(".icon, .tick") : $("count")).focus({ preventScroll: phone.matches, focusVisible: e.detail === 0 }); }); // opened = all that was changed since the label was opened
  say(`${text} `, b); clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.remove("on"), 8000);
}

/** Only for screen readers: what the page shows already. */
const tell = (text) => { say(""); voice().textContent = text; };

// ---------- the labels
const drawings = new WeakMap(); // a label is never changed, only replaced: its drawing holds as long as the size does
const draw = (spec) => {
  const had = drawings.get(spec); if (had?.size === size) return had.l; const { height, width } = sizeOf(spec, size); let l;
  try { l = drawLabel(toItem(spec, size.realSize), height, width, size.margin); } catch (e) { console.error(e); l = drawLabel({ kind: "text", text: String(spec.text ?? autoText(spec)), missing: "This label could not be drawn, so only the text." }, height, width); } // one label must not stop the page
  l = { ...l, clip: size.clip }; drawings.set(spec, { size, l }); return l;
};
const missing = (l) => [...l.losses.map((x) => x.word), ...(l.kind === "text" && l.notes.length > l.losses.length ? ["no drawing"] : [])]; // a word is enough here, the preview says it all
const count = (n, word = "label") => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Diameter and length, for the columns of the list. The name of the label has both. */
const cells = (l) => { const wide = l.type === "text" ? "" : autoText({ ...l, text: undefined }).split(/[x ]/)[0]; return [/^\d/.test(wide) ? `${wide} mm` : wide, full(l).length ? `${full(l).length} mm` : ""]; };
let actsOf; // the button whose menu is open
/** The menu of one label, beside its button. Without a button: closes it. */
function acts(button, all = {}, keys) {
  const box = $("acts"), back = box.contains(document.activeElement); actsOf?.setAttribute("aria-expanded", "false"); if (back) actsOf?.focus({ preventScroll: true }); actsOf = button; box.hidden = !button; if (!button) return;
  box.replaceChildren(...Object.entries(all).map(([k, [name, run, why]]) => { const b = el("button", { type: "button", role: "menuitem", tabindex: "-1", "data-do": k, ...(why ? { "aria-disabled": "true" } : {}) }, icon(k === "down" ? "up" : k), why ? el("span", {}, name, el("small", {}, why)) : name); if (!why) b.addEventListener("click", () => { acts(); run(); }); return b; }));
  button.setAttribute("aria-expanded", "true"); box.setAttribute("aria-label", button.getAttribute("aria-label")); const at = button.getBoundingClientRect(), up = at.bottom + box.offsetHeight + 8 > innerHeight;
  box.style.top = `${up ? at.top - box.offsetHeight - 2 : at.bottom + 2}px`; box.style.left = `${Math.max(8, at.right - box.offsetWidth)}px`; box.firstChild.focus({ preventScroll: true, focusVisible: keys });
}
/** The keys of a menu: arrows, Home and End move, Escape and Tab close it. */
function menuKeys(e, box, close) {
  const all = [...box.children], i = all.indexOf(document.activeElement), to = { ArrowDown: (i + 1) % all.length, ArrowUp: (i - 1 + all.length) % all.length, Home: 0, End: all.length - 1 }[e.key];
  if (to !== undefined) { e.preventDefault(); all[to].focus(); } else if (e.key === "Escape" || e.key === "Tab") { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); } close(); }
}
/** A button with a menu under it. run gets the button that was pressed. */
function dropdown(button, box, run) {
  const show = (on) => { box.hidden = !on; button.setAttribute("aria-expanded", on); };
  button.addEventListener("click", (e) => { show(box.hidden); if (!box.hidden) box.firstElementChild.focus({ focusVisible: e.detail === 0 }); });
  button.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" && box.hidden) { e.preventDefault(); button.click(); } });
  box.addEventListener("keydown", (e) => menuKeys(e, box, () => { show(false); button.focus(); }));
  box.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; show(false); button.focus({ preventScroll: true, focusVisible: e.detail === 0 }); run(b); });
  document.addEventListener("pointerdown", (e) => { if (!box.hidden && !box.parentElement.contains(e.target)) show(false); }); return show;
}
$("acts").addEventListener("keydown", (e) => menuKeys(e, $("acts"), () => acts()));
document.addEventListener("pointerdown", (e) => { if (actsOf && !$("acts").contains(e.target) && !actsOf.contains(e.target)) acts(); });
for (const kind of ["scroll", "resize"]) addEventListener(kind, () => { if (actsOf) acts(); }, true); // it would stay behind
let twins = new Map(); // labels that look the same as the one of another part
function item(spec, i) {
  const { width, height } = sizeOf(spec, size), own = width === size.width && height === size.height ? "" : `${width} x ${height} mm`;
  const odd = spec.type === "text" || isReal(spec.realSize) === isReal(size.realSize) ? "" : isReal(spec.realSize) ? "real size" : "shape only", l = draw(spec), what = describe(spec, size.realSize), pic = picture(l), twin = twins.get(spec), lost = [...(twin ? [`same as ${twin.type !== "text" && autoText(twin) !== autoText(spec) ? autoText(twin) : partName(twin)}`] : []), ...missing(l)];
  const brief = spec.type === "screw" ? what.replace(/(?<!No) head\b/, "") : what; // one line under a small label
  const tick = picking && el("input", { type: "checkbox", class: "tick", "aria-label": `Select ${l.label}, ${what}` }); if (tick) tick.checked = picking.has(spec);
  const more = el("button", { type: "button", class: "icon", title: "Actions", "aria-label": `Actions for ${l.label}, ${what}`, "aria-haspopup": "menu", "aria-expanded": "false" }, icon("more"));
  const edit = () => { if (i === editing) return leave(); const was = changed(), opened = before; if (was && order) { stop(); render(); } load(spec, labels.indexOf(spec)); if (was) offer(`${was} is saved.`, opened); };
  const li = el("li", i === editing ? { class: "at" } : tick?.checked ? { class: "picked" } : {}, pic, el("div", { class: "under" },
    el("span", { title: what }, el("b", {}, l.label), " ", brief, ...(own || odd || spec.copies > 1 ? [el("small", {}, [spec.copies > 1 ? `${spec.copies} copies` : "", own, odd].filter(Boolean).join(", "))] : []), ...(lost.length ? [el("em", { title: [...(twin ? [`Looks the same as ${partName(twin)}.`] : []), ...l.notes].join(" ") }, lost.join(", "))] : [])),
    ...cells(spec).map((c) => el("span", { class: "cell", "aria-hidden": "true" }, c)),
    tick || more));
  more.addEventListener("click", (e) => { if (more === actsOf) acts(); else acts(more, { edit: ["Edit", edit], double: ["Duplicate", () => duplicate(i)], ...(sample || labels.length < 2 ? {} : { up: ["Move up", () => move(i, -1), order ? "The list is sorted" : i === 0 ? "First already" : ""], down: ["Move down", () => move(i, 1), order ? "The list is sorted" : i === labels.length - 1 ? "Last already" : ""] }), remove: ["Remove", () => remove(i)] }, e.detail === 0); });
  li.addEventListener("mousedown", (e) => { if (e.shiftKey) e.preventDefault(); }); // no text is marked
  li.addEventListener("click", (e) => { if (e.target.closest("button")) return; if (!sample && (picking || e.shiftKey || e.metaKey || e.ctrlKey)) pick(spec, e.shiftKey); else if (e.detail < 2) edit(); }); return li; // anywhere on it but on its buttons
}
function duplicate(i) {
  const spec = labels[i]; if (editing >= 0 && order) { stop(); render(); i = labels.indexOf(spec); } const copy = structuredClone(spec), name = draw(copy).label, at = sample ? 0 : i + 1, first = sample, old = { labels, sample, name };
  change(sample ? [copy] : labels.toSpliced(at, 0, copy), `copy of ${name}`, "", tell); load(copy, labels.indexOf(copy)); before.copied = old; offer(`${name} duplicated.${first ? " The examples are gone." : ""}`);
}
/** Puts a label one place further up or down, past those that a search hides. */
function move(i, step) {
  const spec = labels[i], open = labels[editing], old = before && before.labels[before.at]; let to = i + step; while ($("labels").children[to]?.hidden) to += step; if (!labels[to]) return say("There is no other label that way.");
  remember(`move of ${draw(spec).label}`); labels = labels.toSpliced(i, 1).toSpliced(to, 0, spec);
  if (open) { editing = labels.indexOf(open); before = { ...before, labels: labels.with(editing, old), at: editing }; } // the label that is open stays open
  render(); offer(`${draw(spec).label} moved ${step < 0 ? "up" : "down"}.`); const li = $("labels").children[labels.indexOf(spec)]; li.scrollIntoView({ block: "nearest" }); li.querySelector(".icon").focus({ preventScroll: true });
}
/** The label as it was when it was opened, with the copies it has now: those are set in Export, not in the form. */
const begun = () => { const { copies: _, ...l } = before.labels[before.at], { copies } = labels[editing]; return copies ? { ...l, copies } : l; };
/** The name of the label that is open, when it was changed. */
const changed = () => editing >= 0 && !same(begun(), labels[editing]) && draw(labels[editing]).label;
function remove(i) {
  const name = draw(labels[i]).label, was = sample; if (i === editing) stop(); remember(`removal of ${name}`); labels = labels.toSpliced(i, 1);
  if (editing >= 0) { const { labels: old, at } = before; before = { ...before, labels: old.toSpliced(i, 1), at: at - (i < at) }; editing -= i < editing; } // the label that is open stays open
  sample = was && labels.length > 0; render(); preview(); offer(`${name} removed.`); if (!labels.length) $("count").focus();
}


// ---------- several labels at once
let picking = null, anchor; // the labels that are selected, or null while none can be. anchor = the last one that was clicked, for Shift
const seenLabels = () => labels.filter((_, i) => !$("labels").children[i].hidden);
function select(on) {
  const was = on && changed(), first = before; if (on && editing >= 0) { stop(); preview(); } picking = on ? new Set() : null; anchor = undefined; render(); if (was) offer(`${was} is saved.`, first);
}
/** Selects a label or not. range = all from the last one that was clicked. */
function pick(spec, range) {
  if (!picking) select(true); const seen = seenLabels(), from = seen.indexOf(anchor), to = seen.indexOf(spec);
  if (range && from >= 0) for (const l of seen.slice(Math.min(from, to), Math.max(from, to) + 1)) picking.add(l); else if (!picking.delete(spec)) picking.add(spec);
  anchor = spec; picked();
}
/** Shows what is selected, without making the list again: the focus stays. */
function picked() {
  labels.forEach((l, i) => { const li = $("labels").children[i], on = picking.has(l); li.classList.toggle("picked", on); li.querySelector(".tick").checked = on; });
  const seen = seenLabels(), n = picking.size; $("count").textContent = n ? `${n} selected` : "Select labels"; $("pick-all").textContent = seen.length && seen.every((l) => picking.has(l)) ? "Select none" : "Select all"; if (!n) $("pick-own").hidden = true; for (const id of ["size", "copy", "get", "remove"]) $(`pick-${id}`).disabled = !n;
}
const chosenOnes = () => labels.filter((l) => picking.has(l));
$("select").addEventListener("click", (e) => { select(true); $("pick-all").focus({ focusVisible: e.detail === 0 }); }); $("pick-done").addEventListener("click", (e) => { select(false); $("select").focus({ focusVisible: e.detail === 0 }); });
$("pick-all").addEventListener("click", () => { const seen = seenLabels(), none = seen.every((l) => picking.has(l)); for (const l of seen) if (none) picking.delete(l); else picking.add(l); picked(); });
$("pick-copy").addEventListener("click", () => copy(`${writeList(chosenOnes(), size)}\n`, `List of ${count(picking.size)}`));
$("pick-get").addEventListener("click", (e) => { if (ready()) choose(chosenOnes(), e.detail === 0); });
$("pick-remove").addEventListener("click", (e) => { const n = count(picking.size); remember(`removal of ${n}`); labels = labels.filter((l) => !picking.has(l)); picking = null; render(); preview(); offer(`${n} removed.`); (labels.length > 1 ? $("select") : $("count")).focus({ focusVisible: e.detail === 0 }); });
/** What can be changed for the labels that are selected: set gives the label as it will be, or null when it cannot have that. */
const without = (l, ...keys) => Object.fromEntries(Object.entries(l).filter(([k]) => !keys.includes(k))), worded = (l) => l.type === "text" || l.show === "text";
const CHANGES = {
  width: { name: "Width", range: WIDTH, now: () => size.width, all: [...BINS.map((w) => [w, `${w} mm, ${(w + 6) / 42} unit${w > LABEL.width ? "s" : ""}`]), ["", "Other width…"]], set: (l, v) => ({ ...without(l, "labelWidth"), ...(v === size.width ? {} : { labelWidth: v }) }), said: (v) => `${v} mm wide` },
  height: { name: "Height", range: HEIGHT, now: () => size.height, all: [[9, "9 mm, tape of 12 mm"], [11, "11 mm, Gridfinity"], [15, "15 mm, tape of 18 mm"], [18, "18 mm, tape of 24 mm"], ["", "Other height…"]], set: (l, v) => ({ ...without(l, "labelHeight"), ...(v === size.height ? {} : { labelHeight: v }) }), said: (v) => `${v} mm high` },
  letters: { name: "Letters", range: LETTERS, now: () => 5, all: [["auto", "Automatic height"], ...[3, 4, 5, 6, 8, 10].map((h) => [h, `${h} mm high`]), ["", "Other letters…"]], set: (l, v) => (l.show === "drawing" ? null : { ...without(l, "letters"), ...(v === "auto" ? {} : { letters: v }) }), said: (v) => (v === "auto" ? "letters of automatic height" : `letters of ${v} mm`) },
  align: { name: "Align, text only", all: [["left", "Left"], ["center", "Centre"], ["right", "Right"]], set: (l, v) => (worded(l) ? { ...without(l, "align"), ...(v === "center" ? {} : { align: v }) } : null), said: (v) => `text ${{ left: "at the left", center: "in the centre", right: "at the right" }[v]}` },
  vertical: { name: "Position, text only", all: [["top", "Top"], ["middle", "Middle"], ["bottom", "Bottom"]], set: (l, v) => (worded(l) ? { ...without(l, "vertical"), ...(v === "middle" ? {} : { vertical: v }) } : null), said: (v) => `text ${{ top: "at the top", middle: "in the middle", bottom: "at the bottom" }[v]}` },
  code: { name: "Code", all: [["none", "No code"], ["qr", "QR code"], ["barcode", "Barcode"]], set: (l, v) => { const o = v === "none" ? without(l, "code", "codeText") : { ...l, code: v }; return check(o).length ? null : o; }, said: (v) => ({ none: "no code", qr: "with a QR code", barcode: "with a barcode" })[v] },
  scale: { name: "Drawing", all: [["real", "Real size"], ["free", "Shape only"]], set: (l, v) => (worded(l) ? null : atScale(l, v === "real")), said: (v) => (v === "real" ? "at real size" : "shape only") },
  copies: { name: "Copies", range: { min: 1, max: 99 }, whole: true, now: () => 1, all: [["", "Number of copies…"]], set: (l, v) => ({ ...without(l, "copies"), ...(v > 1 ? { copies: v } : {}) }), said: (v) => (v === 1 ? "1 copy" : `${v} copies`) },
};
$("pick-size").append(el("option", { value: "" }, "Change…"), ...Object.entries(CHANGES).map(([k, c]) => el("optgroup", { label: c.name }, ...c.all.map(([v, name]) => el("option", { value: `${k}:${v}` }, name)))));
function changeAll(k, v) {
  const c = CHANGES[k], now = new Map(chosenOnes().map((l) => [l, c.set(l, v)])), n = [...now.values()].filter(Boolean).length, not = now.size - n; if (!n) return say("None of them can have this."); for (const [l, o] of now) if (!o) now.set(l, l);
  const next = labels.map((l) => now.get(l) ?? l), lost = lose(losing(next)); remember(`${c.name.split(",")[0].toLowerCase()} of ${count(n)}`); labels = next; picking = new Set(now.values()); anchor = undefined; render(); preview(); offer(`${count(n)}: ${c.said(v)} now.${not ? ` ${not} cannot have this.` : ""}${lost}`);
}
let changing = "width"; // what the field is for
$("pick-size").addEventListener("change", (e) => {
  const [k, v] = e.target.value.split(":"), c = CHANGES[k]; e.target.value = ""; if (!c) return; $("pick-own").hidden = v !== ""; if (v !== "") return changeAll(k, v !== "" && !Number.isNaN(+v) ? +v : v);
  changing = k; Object.assign($("pick-mm"), { min: c.range.min, max: c.range.max, value: c.now() }); $("pick-mm").removeAttribute("aria-invalid"); $("pick-name").textContent = c.whole ? "" : k === "letters" ? "Letters" : c.name; $("pick-unit").textContent = c.whole ? "copies" : "mm"; $("pick-mm").setAttribute("aria-label", `${c.name} of the selected labels${c.whole ? "" : " in mm"}`); $("pick-mm").focus(); $("pick-mm").select();
});
function setPicked() {
  const { range, name, whole } = CHANGES[changing], v = +$("pick-mm").value, ok = v >= range.min && v <= range.max && (!whole || Number.isInteger(v)); $("pick-mm").setAttribute("aria-invalid", !ok);
  if (!ok) return say(`${name}: ${whole ? "a whole number " : ""}from ${range.min} to ${range.max}${whole ? "" : " mm"}.`); $("pick-own").hidden = true; changeAll(changing, v); $("pick-size").focus({ preventScroll: true });
}
$("pick-set").addEventListener("click", setPicked); $("pick-mm").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); setPicked(); } });

function render() {
  if (actsOf) acts(); if (picking) { if (labels.length) picking = new Set(chosenOnes()); else picking = null; }
  if (editing < 0) { const next = inOrder(labels); if (next.some((l, i) => l !== labels[i])) labels = next; } // not under the hand of the person: a label that is open keeps its place until it is saved
  const had = document.activeElement?.closest("#labels :is(button, input)"), at = had ? [...$("labels").children].indexOf(had.closest("li")) : -1;
  twins = lookalikes(labels, labels.map(draw)); $("labels").replaceChildren(...labels.map(item)); // made again: the focus goes back to where it was
  const widths = labels.map((l) => sizeOf(l, size).width), widest = Math.max(...widths, 0); $("labels").classList.toggle("wide", widest > 60); $("labels").classList.toggle("mixed", widths.some((w) => w !== widest));
  widths.forEach((w, i) => { const li = $("labels").children[i]; li.classList.toggle("big", w > 60); li.classList.toggle("huge", w > 100); }); if (sample || !labels.length) $("find").value = ""; sift(); const rest = [...$("labels").children].filter((li) => !li.hidden);
  if (had) (rest.find((li) => [...$("labels").children].indexOf(li) >= at) ?? rest.at(-1))?.querySelector(".icon, .tick")?.focus({ preventScroll: true });
  const n = labels.length;
  $("find").hidden = !$("find").value && (sample || n <= 8); $("sorting").hidden = (sample && !order) || n < 2; // a short list is seen at once
  $("jump").hidden = !n; $("jump").textContent = count(n, sample ? "example" : "label");
  for (const b of document.querySelectorAll(".bar [data-when]")) b.hidden = b.dataset.when === "pick" ? !picking : Boolean(picking) || (!n && b.id !== "new"); $("select").hidden ||= sample || n < 2; if (!picking) $("pick-own").hidden = true; if ($("share").parentElement.hidden) shareMenu(false); welcome ??= sample; $("intro").hidden = !sample && !(phone.matches && welcome); // on a phone it stands above: the page would jump
  $("get").disabled = !n;
  $("over").hidden = !n;
  $("undo").setAttribute("aria-disabled", !past.length); // not disabled: it would lose the focus
  $("undo").title = past.length ? `Undo: ${past.at(-1).what}` : ""; $("redo").setAttribute("aria-disabled", !future.length); $("redo").title = future.length ? `Redo: ${future.at(-1).what}` : "";
  showSize(); showScale(); tally(); keep(); if (!$("paste").hidden && boxed !== labels) box(); // changed outside the box
}

const ALSO_KIND = { lock: "nyloc nylon locknut self-locking din 985", square: "din 562 557", spring: "split lock grower din 127", insert: "threaded heat set brass" };
/** Hides the labels that do not have every word of the search. The one that is open stays. */
function sift() {
  const asked = $("find").value.toLowerCase().replace(/(\d),(?=\d)/g, "$1.").replace(/(\d)\s*mm\b/g, "$1").split(/\s+/).filter(Boolean); let shown = 0;
  labels.forEach((l, i) => { const li = $("labels").children[i], name = li.querySelector("span"), all = `${l.type} ${l.type === "screw" ? (l.use ?? "machine bolt") : ""} ${full(l).drive === "hex" ? "allen" : ""} ${ALSO_KIND[full(l).kind ?? l.type] ?? ""} ${l.head === "none" ? ALSO_HEAD.none : ""} ${name.title} ${name.textContent}`.toLowerCase(); li.hidden = i !== editing && !asked.every((w) => all.includes(w)); shown += !li.hidden; });
  const n = labels.length; $("count").textContent = !n ? "Your labels" : sample ? count(n, "example") : asked.length ? `${shown} of ${count(n)}` : count(n); $("empty").firstElementChild.textContent = n ? "No label has these words." : "No labels yet."; $("find-clear").hidden = !n; $("empty").hidden = shown > 0; $("clear").textContent = shown < n ? `Clear all ${n}` : "Clear all"; document.querySelector(".list").classList.toggle("sought", asked.length > 0);
  $("heads").hidden = !shown; columns(); showOrder(); if (picking) picked();
  $("plates").textContent = sample ? "Your first label takes their place." : "";
}
$("find").addEventListener("input", () => { sift(); $("labels").scrollTop = 0; tell($("count").textContent); });
function unsift() { $("find").value = ""; sift(); tell($("count").textContent); }
$("find").addEventListener("keydown", (e) => { if (e.key === "Escape" && $("find").value) { e.preventDefault(); e.stopPropagation(); unsift(); } });
$("find-clear").addEventListener("click", () => { unsift(); $("find").focus(); });

function orders(on) { $("orders").hidden = !on; $("sort").setAttribute("aria-expanded", on); }
const act = (b) => b.addEventListener("click", () => sort(b.dataset.by)), way = () => { const svg = icon("up"); svg.classList.add("way"); return svg; };
const orderItems = (run) => [...Object.entries(ORDERS), ["", ""]].map(([k, name]) => { const b = el("button", { type: "button", role: "menuitemradio", tabindex: "-1", "data-by": k }, name ? `By ${name}` : "Not sorted", ...(k ? [way()] : [])); run?.(b); return b; });
$("orders").append(...orderItems(act)); $("export-orders").append(...orderItems());
/** by = what to sort by. The same again turns the order round. */
function sort(by) {
  const next = !by ? null : by !== sortedBy() || order[0] === "-" ? by : `-${by}`, was = changed(); if (!$("orders").hidden) { orders(false); $("sort").focus({ preventScroll: true }); } if (next === order) return;
  stop(); remember(next ? `sorted by ${ORDERS[by]}` : "not sorted", "sort"); order = next; render(); if (!$("paste").hidden && $("source").getAttribute("aria-invalid") !== "true") box(); preview(); $("labels").scrollTop = 0; (was ? offer : next || $("export").open ? tell : say)(`${was ? `${was} is saved. ` : ""}${next ? `Sorted by ${ORDERS[by]}, ${WAYS[by][+(order[0] === "-")]}.` : "Not sorted: new labels go last."}`);
}
const WAYS = { label: ["from A to Z", "from Z to A"], type: ["from screws to text", "from text to screws"], diameter: ["from small to large", "from large to small"], length: ["from short to long", "from long to short"] };
/** Shows the order in the menu and at the top of the columns. */
function showOrder() {
  const by = sortedBy(), down = order?.[0] === "-"; $("heads").classList.toggle("down", down);
  for (const at of ["", "export-"]) { $(`${at}sort-now`).replaceChildren("Sort", ...(by ? [el("span", {}, ": "), el("b", {}, ORDERS[by])] : [])); $(`${at}sorting`).classList.toggle("by", !!by); $(`${at}sorting`).classList.toggle("down", down); $(`${at}sort`).classList.toggle("on", !!by); }
  for (const b of document.querySelectorAll(".orders [data-by]")) b.setAttribute("aria-checked", b.dataset.by === by);
  for (const b of $("heads").querySelectorAll("button")) { const on = b.dataset.by === by; b.classList.toggle("on", on); b.setAttribute("aria-label", `Sort by ${ORDERS[b.dataset.by]}${on ? `. Now ${WAYS[by][+down]}` : ""}`); }
}
/** The list as a table reads down, then goes on in the next column. Every column has its own head. 40 and 28 = the margins and the gap in the style. */
function columns() {
  if (!rows) return; const seen = [...$("labels").children].filter((li) => !li.hidden).length, css = getComputedStyle($("labels")), n = phone.matches ? 1 : Math.max(1, Math.floor(($("labels").clientWidth - 40 + 28) / (parseFloat(css.getPropertyValue("--least")) + 28))), box = $("heads");
  $("labels").style.setProperty("--lines", Math.max(1, Math.ceil(seen / n))); const need = Math.max(1, Math.ceil(seen / Math.max(1, Math.ceil(seen / n)))); if (box.children.length === need) return;
  while (box.children.length > need) box.lastChild.remove();
  while (box.children.length < need) { const more = box.children.length > 0, head = el("div", more ? { "aria-hidden": "true" } : {}); for (const [k, name] of Object.entries(ORDERS)) { const b = el("button", { type: "button", "data-by": k, ...(more ? { tabindex: "-1" } : {}) }, name[0].toUpperCase() + name.slice(1), way()); act(b); head.append(b); } box.append(head); }
  showOrder();
}
new ResizeObserver(columns).observe($("labels"));
$("sort").addEventListener("click", (e) => { orders($("orders").hidden); if (!$("orders").hidden) ($("orders").querySelector("[aria-checked=true]") ?? $("orders").firstChild).focus({ focusVisible: e.detail === 0 }); });
$("sorting").addEventListener("keydown", (e) => {
  if ($("orders").hidden) { if (e.key === "ArrowDown") { e.preventDefault(); $("sort").click(); } return; }
  menuKeys(e, $("orders"), () => { orders(false); $("sort").focus(); });
});
document.addEventListener("pointerdown", (e) => { if (!$("orders").hidden && !e.target.closest("#sorting")) orders(false); });

// ---------- the form
const OWN = { // sizes that can be given, in the order of the letters
  screw: [["headWidth", "Head width"], ["headHeight", "Head height"], ["shank", "Diameter"], ["length", "Length"], ["driveWidth", "Hole width"]],
  nail: [["headWidth", "Head width"], ["headHeight", "Head height"], ["shank", "Diameter"], ["length", "Length"]],
  nut: [["flats", "Across flats"], ["hole", "Diameter"], ["nutHeight", "Height"]],
  washer: [["outer", "Outer diameter"], ["hole", "Hole"]],
  insert: [["outer", "Outer diameter"], ["hole", "Diameter"], ["length", "Length"]],
};
const M = THREADS.map((t) => `M${t}`);
const GROUPS = { // lists that go together, and what was chosen last in each
  metal: { head: "cap", sizes: () => (RINGS[type()] ? threadsOf(type(), kinds[type()]) : type() === "screw" && $("use").value === "set" ? THREADS.filter((t) => SET.hex.sizes[t]) : THREADS).map((t) => `M${t}`), size: "M3", length: 16, lengths: [2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120] },
  wood: { head: "countersunk", sizes: () => USES.wood.sizes, size: 4, length: 30, lengths: [12, 15, 16, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100] },
  drywall: { head: "bugle", sizes: () => USES.drywall.sizes, size: 3.5, length: 25, lengths: [25, 35, 45, 55, 70, 90, 110, 130] },
  nail: {
    head: "flat", sizes: () => NAILS[GROUPS.nail.head].common, size: 2.4, length: 30,
    lengths: [15, 20, 25, 27, 30, 35, 40, 45, 50, 55, 60, 65, 70, 80, 90, 100, 110, 125, 140, 160],
  },
};
const usualLength = (thread) => INSERTS.sizes[thread.slice(1)]?.[2][0] ?? 5;
GROUPS.insert = { sizes: () => threadsOf("insert").map((t) => `M${t}`), size: "M3", length: usualLength("M3"), get lengths() { return (INSERTS.sizes[this.size.slice(1)]?.[2] ?? []).toSorted((a, b) => a - b); } };
const kinds = { nut: "hex", washer: "plain" }; // the kind of nut and of washer in the form
const VIEWS = { screw: { side: "auto", front: "auto" }, nail: { side: "auto", front: "auto" } }; // how screws and nails are shown
let mine = null, usualMine = null; // the width and height of the label in the form, null = those of the whole list. usualMine = what it was before a label was opened
/** The size of the label that is shown. In the box it is the size of the list. */
const chosen = () => (mine && $("paste").hidden ? mine : { width: size.width, height: size.height });
const ownSize = () => { const { width, height } = chosen(), was = labels[editing] ?? {}; return { ...(width !== size.width || was.labelWidth === width ? { labelWidth: width } : {}), ...(height !== size.height || was.labelHeight === height ? { labelHeight: height } : {}) }; };
let style = {}, usualStyle = {}; // letters and align of a label with only text, and the kind of its code. usualStyle = what they were before a label was opened
let scale, usualScale; // whether the label in the form is at its real size (true) or its shape only (false). undefined = as the whole list. usualScale = what it was before a label was opened
const isReal = (...own) => (own.length ? own[0] : scale) ?? size.realSize ?? true; // without a value: the label in the form
let shows = "both", usually = "both"; // what is on the label: both, text or drawing. usually = what it was before a label was opened
let usualCode = ""; // what the code of the new label said before a label was opened
let bit; // the width of the tool the person chose, when it is not the usual one for this part
let tool; // the tool hole the person chose. It stays for every head that has it
const option = (value, text) => el("option", { value }, text);
const num = (id) => ($(id).value === "" ? undefined : +$(id).value);
const type = () => document.querySelector("[name=type]:checked").value, custom = () => $("custom").checked && type() !== "text";
const turned = () => type() === "screw" || type() === "nail"; // seen from the side
const group = () => (type() === "nail" ? "nail" : type() === "screw" ? $("use").value.replace("set", "metal") : type() === "insert" ? "insert" : "metal"), metric = () => ["metal", "insert"].includes(group());

/** Few choices stand side by side instead of in a list. The select stays the place where the value is. */
function chips(select) {
  const box = el("div", { class: "chips", role: "radiogroup", "aria-labelledby": select.getAttribute("aria-labelledby") }); select.after(box);
  box.addEventListener("input", (e) => { e.stopPropagation(); select.value = e.target.value; select.dispatchEvent(new Event("input", { bubbles: true })); });
  return () => {
    const list = [...select.options], few = list.length < 13; box.hidden = !few; select.hidden = few; if (!few) return box.replaceChildren();
    if (box.dataset.of !== list.map((o) => o.value).join() || !box.children.length) {
      box.dataset.of = list.map((o) => o.value).join();
      box.replaceChildren(...list.map((o) => el("label", {}, el("input", { type: "radio", name: `${select.id}-chip`, value: o.value }), o.text.replace(" mm", ""))));
    }
    for (const [n, i] of box.querySelectorAll("input").entries()) { i.checked = i.value === select.value; i.disabled = list[n].disabled; }
  };
}
const showUse = chips($("use")), showThread = chips($("thread"));

/** The kinds of nuts and washers, each with its drawing. */
const KIND_ICONS = { hex: (s) => nut(s, 0, 0), lock: (s) => lockSide(s, 0, 0, true), square: (s) => squareNut(s, 0, 0), plain: (s) => washer(s, 0, 0), spring: (s) => springWasher(s, 0, 0) };
for (const [type, all] of Object.entries(RINGS)) $(`${type}-kinds`).append(...Object.entries(all).map(([k, { name }]) => { const s = toItem({ type, kind: k, thread: "M3" }).s, w = k === "lock" ? s.high : s.flats ?? s.outer; return el("label", {}, el("input", { type: "radio", name: `${type}-kind`, value: k }), little([KIND_ICONS[k](s)], w, 7), name); }));
const setLength = picker($("length"), { search: false }), setBit = picker($("bit"), { search: false }), setHead = picker($("head")), setDrive = picker($("drive")), setSide = picker($("side")), setFront = picker($("front")), setLetters = picker($("letters"), { search: false });
let shown = ""; // the group whose lists are in the form
/** Fills the lists of sizes and lengths. Every group remembers its own choice. A size that is not in the list, from JSON, is added to it. */
function fill(thick, length) {
  const name = group(), g = GROUPS[name], list = [...g.sizes()]; if (thick !== undefined) g.want = thick; g.size = thick ?? g.want ?? g.size; g.length = length ?? g.length; // want: the size that was asked for, for when a kind that has it comes back
  if (!list.includes(g.size)) {
    if (thick !== undefined) list.push(g.size); else { const far = (a) => Math.abs(String(a).replace("M", "") - String(g.size).replace("M", "")); g.size = list.reduce((a, b) => (far(b) < far(a) ? b : a)); }
    if (!metric()) list.sort((a, b) => a - b);
  }
  const every = metric() ? M : list; // the sizes that this kind does not have stay, greyed
  $("thread").replaceChildren(...every.map((s) => { const o = option(s, metric() ? s : `${s} mm`); o.disabled = !list.includes(s); return o; })); $("thread").value = g.size;
  if (name !== shown || length !== undefined) {
    setLength([...g.lengths.map((l) => ({ value: String(l), name: `${l} mm` })), { value: "other", name: "Other…" }], g.lengths.includes(g.length) ? String(g.length) : "other"); $("other").value = g.length;
  }
  shown = name; showUse(); showThread();
}
const sized = () => (metric() ? { thread: $("thread").value } : { diameter: +$("thread").value });
const thick = () => (metric() ? SIZES[$("thread").value.slice(1)].d : +$("thread").value);
const pickedLength = () => ($("length").value === "other" ? num("other") : +$("length").value);
/** Side and front view, only where they are not the usual ones. */
function pictures() {
  const { side, front } = VIEWS[type()], hole = type() === "screw" && $("drive").value !== "none", bare = $("head").value === "none" && !hole;
  if (!isReal() && shows === "drawing" && side === "none" && (bare || front === "none")) return {}; // as its shape only the part is drawn all the same
  return { ...(side === "auto" ? {} : { side }), ...(bare || front === "auto" || (["hole", "inside"].includes(front) && !hole) || (front === "inside" && $("head").value === "none") ? {} : { front: { head: true, hole: "hole", inside: "inside", none: false }[front] }) };
}
const wordy = () => type() === "text" || shows === "text"; // a label with only text
const letterKey = () => (wordy() ? "letters" : "beside"); // the height is kept apart for labels with only text and for those with a drawing: large letters leave no room for a drawing
const lettered = () => {
  const was = labels[editing], high = style[letterKey()], place = wordy() || was?.align || was?.vertical; if (shows === "drawing" && type() !== "text") return was?.letters ? { letters: was.letters } : {};
  return { ...(high ? { letters: high } : {}), ...(place && style.align ? { align: style.align } : {}), ...(place && style.vertical ? { vertical: style.vertical } : {}) };
};
const coded = () => { const says = $("code-text").value.trim(); return style.code ? { code: style.code, ...(says && !many() ? { codeText: says } : {}) } : {}; }; // several lengths have several texts: the code says that of its label
const content = () => ({ ...(scale === undefined || type() === "text" ? {} : { realSize: scale }), ...(shows === "both" || type() === "text" ? {} : { show: shows }), ...lettered(), ...coded() }); // for the label: only where it is not both
/** The part without its length and own sizes. */
function base() {
  if (!turned()) return { type: type(), ...(kinds[type()] && kinds[type()] !== Object.keys(RINGS[type()])[0] ? { kind: kinds[type()] } : {}), ...sized(), ...content() };
  const head = $("head").value, screw = type() === "screw";
  return { type: type(), ...(screw && !metric() ? { use: group() } : {}), ...sized(), head, ...(screw && (head !== "none" || $("drive").value !== "none") ? { drive: $("drive").value, ...(bit && !custom() ? { driveWidth: bit } : {}) } : {}), ...pictures(), ...content() };
}

// ---------- lists with drawings
const face = (s, all) => little(headFront(s, 3.3, 0, all), 6.6, 6.2);
const profile = (s, tool) => { const [body, ...rest] = sideView(s, 0, 0, 9 - s.height), at = tool && inHead({ ...s, drive: tool.drive, socket: tool.socket }, body)?.hole; return little(at ? [[body, ...at.map((h) => h[0])], ...at.flatMap((h) => h.slice(1).map((pin) => [pin])), ...rest.map((p) => [p])] : [body, ...rest].map((p) => [p]), 9, 6.2); }; // tool = its hole in white in the head
/** Three heads are plain blocks from the side. In the list of heads the edges of the hexagon and the slot of the cheese head tell them apart. The label has no such lines: they would not print. */
const CUES = { hex: [[-1.9, 0], [1.4, 0]], cheese: [[-0.55, 1.1]] }; // [where the gap starts, how deep it is: 0 = the whole head]
const headIcon = (s) => {
  const gaps = (CUES[s.shape] ?? []).map(([y, deep]) => { const x = deep || s.height, h = deep ? 1.1 : 0.5; return [[0, y], [x, y], [x, y + h], [0, y + h]]; });
  return little([[...sideView(s, 0, 0, 7 - s.height), ...gaps]], 7, 6.2);
};
/** The heads and tool holes the standards know for this size. With own sizes: all. Returns what is chosen, to draw it in the lists of views. */
function headLists() {
  const g = GROUPS[group()], any = custom();
  if (type() === "nail") {
    const shape = (k) => {
      const [head, height] = { flat: [4.8, 1.3], lost: [2.9, 2.2], clout: [6.2, 0.8], drywall: [4.8, 1.3] }[k];
      return { d: 2, head, height, shape: k === "drywall" ? "flat" : k, tip: true };
    };
    setHead(Object.entries(NAILS).map(([value, n]) => ({ value, name: n.name, note: n.note, icon: () => profile(shape(value)) })), g.head);
    return { part: shape(g.head), front: { head: 5, shape: "flat", drive: "none" }, drive: "none" };
  }
  const pointed = !metric(), known = USES[group()].heads, t = $("thread").value.replace("M", ""), sizes = (h, d) => known[h]?.drives[d]?.sizes[t];
  const heads = Object.keys(any ? SHAPES : known).filter((h) => any || Object.keys(known[h].drives).some((d) => sizes(h, d)));
  const head = g.head === "none" || heads.includes(g.head) ? g.head : heads[0]; // the choice itself is kept for the next size that has it
  const shape = (h) => { // drawn as an M3
    if (h === "none") return { d: 3, head: 3, height: 0, shape: h, tip: pointed };
    if (h === "bugle") return { d: 2.6, head: 6, height: 2, shape: h, tip: true };
    if (h === "round") return { d: 3, head: 6, height: 2.1, shape: h, tip: pointed };
    const [drive, { sizes: { 3: [width, height] } }] = Object.entries(HEADS[h].drives)[0]; return { d: 3, head: width, height, shape: h, drive, tip: pointed };
  };
  setHead([...heads, "none"].map((h) => ({ value: h, name: SHAPES[h] ?? "None", note: h === "none" && !pointed ? "Set screw" : "", also: ALSO_HEAD[h], icon: () => headIcon(shape(h)) })), head);
  const hole = (d) => ({ head: head === "hex" ? 5.5 : 6, shape: head, drive: d, socket: { hex: 2.7, torx: 3.1, cross: 3.4, pozi: 3.8, square: 2.5, slot: 0.95, combo: 3.6, hexpin: 3, torxpin: 3.7, triangle: 2.8, triwing: 4, pentalobe: 3, spanner: 4 }[d] });
  if (head === "none") { // a set screw, or a plain rod
    const has = (d) => d === "none" || any || SET[d].sizes[t], ways = metric() ? [...Object.keys(SET), "none"] : ["none"], drive = ways.includes(tool) && has(tool) ? tool : ways.find(has), end = (d) => ({ ...hole(d), head: 4.6, socket: { hex: 2.3, slot: 0.9 }[d] });
    setDrive(ways.map((d) => ({ value: d, name: DRIVES[d], off: !has(d), note: !has(d) ? "From M2" : d === "none" ? "Rod" : any ? "" : SET[d].norm, also: ALSO[d], icon: () => face(end(d)) })), drive); toolSizes(SET[drive]?.sizes[t] && [thick(), 0, SET[drive].sizes[t]], drive, "", largestEnd);
    return { part: { ...shape(head), drive }, front: end(drive), drive };
  }
  const drives = Object.keys(any ? DRIVES : known[head].drives).filter((d) => any || sizes(head, d)).sort((a, b) => SPECIAL.includes(a) - SPECIAL.includes(b)), usual = standard({ type: "screw", ...(metric() ? {} : { use: group() }), ...sized(), head }).drive;
  const drive = drives.includes(tool) ? tool : drives.includes(usual) ? usual : drives[0], note = (d) => (sizes(head, d) ? from(known[head].drives[d], t).replace("Chipboard screws", "Usual size") : "");
  setDrive(drives.map((d) => ({ value: d, name: DRIVES[d], note: note(d), also: ALSO[d], group: SPECIAL.includes(d) ? "Special and security" : "", icon: () => face(hole(d)) })), drive); toolSizes(sizes(head, drive), drive, note(drive));
  return { part: shape(head), front: hole(drive), drive };
}
/** The tools that fit in this head, with the usual one marked. */
function toolSizes(known, drive, note, largest = largestHole) {
  const fits = Object.entries(BITS[drive] ?? {}).filter(([, w]) => known && w <= largest(drive, known[0]) && w >= smallestHole(drive)), usual = known?.[2];
  if (usual && !fits.some(([, w]) => w === usual)) { fits.push([`${usual} mm`, usual]); fits.sort(([, a], [, b]) => a - b); }
  if (!fits.some(([, w]) => w === bit)) bit = undefined;
  if (fits.length) setBit(fits.map(([name, w]) => ({ value: String(w), name, note: w !== usual ? "" : note === EYE ? "Suggested" : "Usual" })), String(bit ?? usual)); $("bit-field").dataset.none = fits.length ? "" : "1";
}
let frontMenu; // the same for the front views
let sideMenu; // writes the list of side views, with what automatic draws for the part in the form
function lists() {
  if (!turned()) return; // a nut, a washer, an insert and a text have no views to choose
  const { part, front, drive } = headLists(); if (group() === "metal" && type() === "screw") { const now = part.shape === "none" && drive !== "none" ? "set" : "metal"; if (now !== $("use").value) { $("use").value = now; fill(); } } // a machine screw without a head and with a hole is a set screw
  const nail = type() === "nail", view = VIEWS[type()], each = (rings) => rings.map((p) => [p]);
  const sides = {
    outline: () => (part.shape === "none" ? each(sizeLines(4.4, 9, 0, 0)) : headLines(part, 0, 0, 9 - part.height)), lines: () => each(sizeLines(4.4, 9, 0, 0)),
    length: () => [[sideView(lengthLine, 0, 0, 9)[0]]], width: () => [[widthLine(5, 4.5, 0)]], none: () => [],
  };
  const rare = ["length", "width"]; // lines say more: these two are only for labels that have them already
  const only = (set, value) => set([{ value, name: "Shape only" }], value); // one look for all: nothing to choose, the name says why
  sideMenu = (drawn, cut, off = []) => !isReal() ? only(setSide, view.side) : setSide(Object.entries(SIDES).filter(([k]) => !rare.includes(k) || k === view.side).map(([value, name]) => {
    const as = value === "auto" ? drawn : value; // automatic shows what it chose
    return { value, name, off: off.includes(value), note: value !== "auto" ? (!off.includes(value) ? "" : part.shape === "none" ? "No head" : "No room") : drawn === "lines" ? "Lines" : drawn === "none" ? "None" : cut ? "Cut" : "Full shape", icon: () => (as === "shape" ? profile(part) : little(sides[as](), 9, 6.2)) };
  }), view.side);
  sideMenu("shape");
  frontMenu = (drawn, off = []) => {
    if (!isReal()) return only(setFront, view.front);
    const bare = part.shape === "none", ways = { head: [bare ? "End + hole" : drive === "none" ? "Head" : "Head + hole", () => face(front)], hole: ["Hole only", () => face(front, false)], inside: ["In the head", () => profile(part, front)], none: ["None", () => little([], 6.6, 6.2)] }, choices = [{ value: "auto", name: "Automatic", note: ways[drawn][0], icon: ways[drawn][1] }];
    for (const [value, [name, icon]] of Object.entries(ways)) if ((!["hole", "inside"].includes(value) || drive !== "none") && !(bare && value === "inside")) choices.push({ value, name, off: off.includes(value), note: off.includes(value) ? "No room" : value === "inside" ? "Saves room" : "", icon });
    setFront(choices, (["hole", "inside"].includes(view.front) && drive === "none") || (bare && view.front === "inside") ? "auto" : view.front);
  };
  frontMenu("head");
}

// ---------- own sizes
const touched = new Set(); // sizes that were typed. The others follow the standard
let loose = false, opened, away = {}; // loose = the part being edited has no thread, only sizes. opened = the hole of the washer being edited, that goes with its thread. away = own sizes, for when the switch goes off and on again
/** The sizes this part has. */
const owned = () => OWN[type()].filter(([k]) => {
  if (type() !== "screw") return k !== "nutHeight" || kinds.nut === "lock";
  return !($("head").value === "none" && k.startsWith("head")) && !(k === "driveWidth" && $("drive").value === "none");
});
const given = () => ({ ...Object.fromEntries([...document.querySelectorAll("#own input")].map((i) => [i.id.slice(4), i.value === "" ? undefined : +i.value])), text: $("own-text")?.value });
const inLines = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
function ownFields(values = {}) {
  const t = type(); if (t === "text") return; const norm = standard(base()), usual = { ...norm, shank: norm.shank ?? thick(), length: pickedLength() };
  const field = (id, name, input) => el("label", {}, el("span", { class: "name" }, ...name), input), letter = (k) => LETTER[OWN[t].findIndex(([o]) => o === k)];
  const rows = owned().map(([k, name]) => field(k, [el("b", {}, letter(k)), ` ${name}`],
    el("input", { id: `own-${k}`, type: "number", inputmode: "decimal", step: "any", min: KEYS[t][k].min, max: KEYS[t][k].max, value: (touched.has(k) ? values[k] : undefined) ?? usual[k] ?? "", placeholder: norm[k] ?? "", "aria-label": `${name} in mm`, "aria-describedby": "wrong" })));
  const text = field("text", ["Text on the label, optional"], el("textarea", { id: "own-text", class: "words one", rows: 1, maxlength: 120, "aria-label": "Text on the label, optional", "aria-describedby": "wrong" })); text.lastChild.value = values.text ?? "";
  $("own-fields").replaceChildren(...rows); $("own-words").replaceChildren(text);
}

/** What the form says now. Only what differs from the standard is written down. */
const read = () => ({ ...part(), ...(labels[editing]?.copies ? { copies: labels[editing].copies } : {}), ...ownSize() });
function part() {
  const t = type(); if (t === "text") { const text = inLines($("words").value), code = coded(); return { type: t, ...(text || !code.codeText ? { text } : {}), ...lettered(), ...code }; } // a code can stand alone
  const text = many() ? "" : shows === "drawing" ? labels[editing]?.text ?? "" : inLines($("own-text").value), named = (s) => (text ? { ...s, text } : s);
  if (!custom()) return named(turned() ? { ...(many() ? ticked().part : base()), length: many() ? shownLength() : pickedLength() } : t === "insert" ? { ...base(), length: pickedLength() } : base());
  const b = base(), norm = standard(b), key = by(b), own = Object.fromEntries(owned().map(([k]) => [k, num(`own-${k}`)])); if (b.drive) own.drive = b.drive;
  const called = !loose && (t === "washer" ? own.hole === norm.hole || own.hole === opened : (own.shank ?? own.hole ?? thick()) === thick()); // another thickness is another thread: do not call it M3
  const spec = { type: t, ...(b.use ? { use: b.use } : {}), ...(b.kind ? { kind: b.kind } : {}), ...(called ? { [key]: b[key] } : {}) };
  if (turned()) Object.assign(spec, { length: own.length, head: b.head });
  if (t === "insert") spec.length = own.length;
  for (const [k, v] of Object.entries(own)) if (k !== "length" && v !== undefined && (!called || k === "drive" || v !== norm[k])) spec[k] = v;
  if (turned()) Object.assign(spec, pictures()); Object.assign(spec, content()); return named(spec);
}

// ---------- several lengths at once: the same part, one label for each length that is ticked
let letterFault = "", heightWas; // what is wrong with the height of the letters that was typed, and the height before that
let several = false, faulty = false; // faulty = what the form says cannot be a label
const many = () => several && turned() && !custom() && editing < 0;
/** Lengths that are added together look alike: when automatic draws some of them as lines, all are. lined = those that have no room for the full shape. */
function alike(part, lengths) {
  const all = lengths.map((length) => draw({ ...part, length })), lined = lengths.filter((_, i) => all[i].mode === "lines"), lines = { ...part, side: "lines" };
  return VIEWS[type()].side === "auto" && shows !== "text" && lined.length && lined.length < all.length && lengths.every((length, i) => { const l = draw({ ...lines, length }); return l.mode === "lines" && l.losses.length <= all[i].losses.length; }) ? { part: lines, lined } : { part, lined: [] };
}
let tickedFor, tickedNow;
const ticked = () => {
  const g = GROUPS[group()]; g.many ??= [g.length]; const plain = { ...base(), ...ownSize() }, auto = VIEWS[type()].side === "auto", key = JSON.stringify([plain, g.many, size]); if (tickedFor?.[0] === key && tickedFor[1] === labels) return tickedNow;
  const { part, lined } = alike(plain, inLengths(plain, g.many, []).fit); tickedFor = [key, labels]; return tickedNow = { ...inLengths(part, g.many, sample ? [] : labels, auto), part, lined };
};
const shownLength = () => { const { fit } = ticked(), { length } = GROUPS[group()]; return fit.includes(length) ? length : fit.at(-1); }; // the last one ticked is drawn
function setSeveral(on) { several = on; for (const g of Object.values(GROUPS)) { delete g.many; delete g.more; } $("length-more").value = $("length-wrong").textContent = ""; $("length-more").removeAttribute("aria-invalid"); }
/** The boxes with lengths. They are made again only when the lengths are others: the focus stays. */
function lengthBoxes() {
  const g = GROUPS[group()], t = ticked(), all = [...new Set([...g.lengths, ...g.many, ...(g.more ?? [])])].sort((a, b) => a - b), can = inLengths(base(), all, []).fit, box = $("length-boxes");
  if (box.dataset.of !== all.join()) {
    box.dataset.of = all.join();
    box.replaceChildren(...all.map((l) => el("label", {}, el("input", { type: "checkbox", name: "many", value: l, "aria-label": `${l} mm` }), String(l))));
  }
  for (const i of box.querySelectorAll("input")) { i.disabled = !can.includes(+i.value); i.checked = !i.disabled && t.fit.includes(+i.value); }
}

// ---------- the Add button
let answer = 0; // the timer while the button says that a label was added
/** The button says how many labels it adds. Labels that are in the list already are not added twice. */
function tally() {
  const t = editing < 0 && many() && ticked(), n = t ? t.add.length : 1, off = faulty || letterFault !== "" || $("size-wrong").textContent !== "" || (editing < 0 && !n && !answer);
  $("add").setAttribute("aria-disabled", off); // not disabled: it would lose the focus
  $("known").textContent = [t && t.known.length ? `Already in your list: ${t.known.join(", ")} mm.` : "", t && t.lined.length ? `All drawn as lines, so that they look alike: ${t.lined.join(", ")} mm ${t.lined.length > 1 ? "have" : "has"} no room for the full shape.` : ""].filter(Boolean).join(" ");
  const wide = sample || !mine || mine.width === size.width || (t && !n) ? "" : `, ${mine.width} mm wide `; // the width of the last label is still in use: say so
  if (editing >= 0) $("add").replaceChildren("Save"); else if (!answer) $("add").replaceChildren(t && t.fit.length && !n ? "All in your list" : (n > 1 ? `Add ${count(n)}` : (t && t.fit.length > 1) || wide ? "Add 1 label" : "Add") + (wide || " "), ...(t && !n ? [] : [el("b", { "aria-hidden": "true" }, "+")]));
}
function idle() { clearTimeout(answer); answer = 0; tally(); }

const codeless = (l) => l.losses.some((x) => /^no (QR |bar)code$/.test(x.word));
/** Said of labels that are added while their code has no room. */
const unplaced = (specs) => { const n = specs.filter((s) => codeless(draw(s))).length; return !n ? "" : specs.length > 1 ? `, ${n} without the code: no room` : ` without its ${specs[0].code === "qr" ? "QR code" : "barcode"}: no room`; };
/** Adds labels to the list, or puts them in the place of the examples. */
function add(specs, name) {
  const had = sample ? [] : labels, short = unplaced(specs), again = specs.length === 1 && had.some((l) => same(l, specs[0]));
  const first = sample; if (first && mine && !Object.hasOwn(lent, "mine")) { remember(`${name} added`, "first"); size = { ...size, ...mine }; mine = null; specs = specs.map(bare); } $("find").value = ""; /* the new one must be seen */ change([...had, ...specs], `${name} added`, again ? `Your list has ${name} twice now.` : `${name} added${short}. The examples are gone.`, first ? offer : say);
  if (!again && !first) tell(`${name} added${short || `, ${labels.length} in the list`}.`);
  const at = labels.indexOf(specs.at(-1)); if (!phone.matches) { if (order) $("labels").children[at].scrollIntoView({ block: "nearest" }); else $("labels").scrollTop = $("labels").scrollHeight; } return at;
}
/** The label flies from the preview to its place in the list. */
function fly(i) {
  const from = $("live").firstChild?.getBoundingClientRect(), target = $("labels").children[i]?.firstChild; if (calm.matches || phone.matches || !from || !target?.animate) return;
  const to = target.getBoundingClientRect(), ghost = target.cloneNode(true); if (to.top > innerHeight || to.bottom < 0) return;
  ghost.classList.add("ghost"); ghost.setAttribute("aria-hidden", "true"); Object.assign(ghost.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
  document.body.append(ghost); target.style.visibility = "hidden";
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`, done = () => { ghost.remove(); target.style.visibility = ""; };
  ghost.animate([{ transform: start }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3, .7, .1, 1)" }).finished.then(done, done);
}
$("build").addEventListener("submit", (e) => {
  e.preventDefault(); if (many() && $("length-more").value !== "" && !addLength()) return; /* a length that waits in the field comes along */ if ($("add").getAttribute("aria-disabled") === "true") return document.querySelector("#build [aria-invalid=true], #own-size [aria-invalid=true]")?.focus(); if (editing >= 0) return leave();
  const specs = many() ? ticked().add : [read()]; if (!specs.length) return; const name = specs.length > 1 ? count(specs.length) : draw(specs[0]).label;
  fly(add(specs, name)); giveBack();
  clearTimeout(answer); $("add").replaceChildren(`${name} added${unplaced(specs) || `, ${labels.length} in the list`}`); answer = setTimeout(idle, unplaced(specs) ? 4000 : 2000); // on a phone the list is out of sight
  if ($("own-text")) $("own-text").value = ""; if ((type() !== "text" || $("words").value.trim()) && !many() && !codeless(draw(specs[0]))) $("code-text").value = ""; preview(); // words that had no room are still to be placed
});
$("add").addEventListener("click", (e) => { if (e.detail > 1 && editing < 0) e.preventDefault(); }); // a double click is one label

// ---------- the preview
const nameOf = (k) => (OWN[type()]?.find(([o]) => o === k)?.[1]) ?? NAMES[k], NAMES = Object.fromEntries([["head", "Head"], ["text", "The text"], ["thread", "Sizes"], ["diameter", "Sizes"], ["drive", "Tool hole"], ["show", "The label"], ["code", "The code"], ["codeText", "The code"]]);
/** The sizes of a part, with the names and in the order of the form: [name, what was chosen, mm, its line]. seen = the sizes with a line at the label: they get the same line here, in the same colour and direction. */
function facts(spec, seen) {
  const f = full(spec), hole = f.drive && f.drive !== "none", bit = hole ? bitName(f.drive, f.driveWidth) ?? "" : "", turned = (head) => [["Diameter", spec.thread, f.shank, "shank"], ["Length", "", f.length, "length"], ["Head", head, f.headWidth, "head"]];
  const list = { screw: () => [...turned(SHAPES[f.head]), ...(hole ? [["Hole", `${DRIVES[f.drive]}${/mm|^$/.test(bit) ? "" : ` ${bit}`}`, f.driveWidth, "tool"]] : [])], nail: () => turned(NAILS[f.head]?.name), nut: () => [["Diameter", spec.thread, f.hole, "shank"], ["Across flats", "", f.flats, "head"], ...(f.kind === "lock" ? [["Height", "", f.nutHeight, "length"]] : [])], insert: () => [["Diameter", spec.thread, f.hole, "shank"], ["Length", "", f.length, "length"], ["Outer diameter", "", f.outer, "head"]], washer: () => [...(spec.thread ? [["For screw", spec.thread]] : []), ["Hole", "", f.hole, "shank"], ["Outer diameter", "", f.outer, "head"]], text: () => [] }[spec.type]();
  const mark = (size) => { const m = seen.find((x) => x.size === size); return el("i", { class: `dim ${m && ["left", "right"].includes(m.edge) ? "up" : ""} ${m ? "" : "off"}`, "data-size": size ?? "", "aria-hidden": "true" }); };
  return list.filter(([, , v, size]) => v !== undefined || !size).map(([name, kind, v, size]) => el("div", {}, el("dt", {}, ...(seen.length ? [mark(size)] : []), name), el("dd", { class: "kind" }, kind ?? ""), el("dd", {}, v === undefined ? "" : `${v} mm`)));
}
const LENGTHS = Array.from({ length: 31 }, (_, i) => 20 + 5 * i); // tape and paper can be cut anywhere
/** Shows a label big, with a ruler. act: whether its notes offer a way out. */
function show(spec, act = true) {
  const l = spec ? draw(spec) : { ...chosen(), clip: size.clip, art: [], label: "", notes: [], losses: [] };
  const seen = spec ? measures(l) : [];
  document.querySelector(".view").style.setProperty("--ratio", l.width / l.height); $("live").replaceChildren(sheet(l, seen)); const alone = spec && act && spec.type !== "text" && isReal() !== isReal(size.realSize) && el("button", { type: "button", class: "link", id: "as-others" }, isReal() ? "Shape only, like the others" : "Real size, like the others"); if (alone) alone.addEventListener("click", () => { rescale(!isReal()); document.querySelector("[name=own-scale]:checked").focus({ preventScroll: true }); }); // the switch above is for the others
  $("ruler").replaceChildren(...(l.mode === "free" ? [el("p", {}, `${alone ? "This label is not to scale" : "Not to scale"}: ${["screw", "nail"].includes(l.kind) && l.s.shape ? "drawn short, medium or long" : "one look for every size"}.`, ...(alone ? [" ", alone] : []))] : [ruler(l.width), ...(alone ? [el("p", {}, "This label is at real size. ", alone)] : [])]));
  $("what").textContent = spec ? describe(spec, size.realSize) : ""; $("facts").replaceChildren(...(spec ? facts(spec, seen) : []));
  const bin = madeFor() === "grid", widths = !bin ? LENGTHS : [size, ...labels].some((x) => { const w = x.labelWidth ?? x.width; return BINS.includes(w) && !WIDTHS.includes(w); }) || !WIDTHS.includes(l.width) ? BINS : WIDTHS, /* half units only for who has such bins */ out = spec && act ? ways(toItem(spec, size.realSize), l.height, l.width, widths, size.margin) : {}, more = [];
  const clear = spec && act && clearer(spec, l, true);
  const twin = act && spec && !sample && lookalikes([...labels.filter((_, i) => i !== editing), spec], [...labels.filter((_, i) => i !== editing).map(draw), l]).get(spec), told = JSON.stringify([l.notes, out, bin, wordy() && l.smaller, clear, twin && partName(twin)]); if ($("notes").dataset.of === told) return; $("notes").dataset.of = told; // said once, not at every change
  const inside = spec && act && turned() && l.notes.some((n) => n.endsWith(IN_HEAD)); if (inside) { const b = el("button", { type: "button", class: "link" }, "Draw it in the head"); b.addEventListener("click", () => { lend("front"); VIEWS[type()].front = "inside"; lists(); preview(); $("front").focus({ preventScroll: true }); }); more.push(el("span", {}, b, ": in white, at its real size.")); }
  if (out.lines) { const b = el("button", { type: "button", class: "link" }, "Draw it as lines"); b.addEventListener("click", () => { lend("side"); VIEWS[type()].side = "lines"; lists(); preview(); $("side").focus({ preventScroll: true }); }); more.push(el("span", {}, b, ": its length and its width, at real size.")); }
  if (clear) { const b = el("button", { type: "button", class: "link" }, "Draw the shape only"); b.addEventListener("click", () => { lend("scale"); rescale(false); document.querySelector("[name=own-scale]:checked").focus({ preventScroll: true }); }); more.push(el("span", {}, b, ": large and clear, not to scale.")); }
  const unread = ["text cut", "no word", "no drawing", "no QR code", "no barcode"], whole = Boolean(out.width); if (spec && act && !whole && l.losses.some((x) => unread.includes(x.word))) out.width = widths.find((w) => w > l.width && !draw({ ...spec, labelWidth: w }).losses.some((x) => unread.includes(x.word))); // at least the text
  if (out.width) { const b = el("button", { type: "button", class: "link" }, `Use a label of ${out.width} mm`); b.addEventListener("click", (e) => { lend("mine"); if (sample && editing < 0) { mine = { ...chosen(), width: out.width }; typing = ""; showSize(); preview(); } /* this label, not the size of the list */ else setOwn({ width: out.width }); $("add").focus({ preventScroll: true, focusVisible: e.detail === 0 }); }); more.push(el("span", {}, b, `: ${whole ? "it" : l.losses.some((x) => /code$/.test(x.word)) ? "the code" : "the text"} fits whole there.${bin ? ` The bin must be ${(out.width + 6) / 42} ${(out.width + 6) / 42 > 1 ? "units" : "unit"} wide.` : ""}`)); }
  if (spec && act && l.smaller && wordy()) { const b = el("button", { type: "button", class: "link" }, `Use letters of ${l.smaller} mm`); b.addEventListener("click", () => { lend("letters"); style = { ...style, typed: false, letters: l.smaller }; preview(); $("letters").focus({ preventScroll: true }); }); more.push(el("span", {}, b, ": fine on paper and tape, too small for a 3D printer.")); }
  const short = (n) => (inside ? n.replace(IN_HEAD, "") : out.lines ? n.replace(/ There is room when the side view is .*$/, "") : n); // the button says it already
  $("notes").replaceChildren(...l.notes.map((n) => el("p", l.losses.some((x) => x.note === n) ? { class: "cut" } : {}, short(n))), ...(twin ? [el("p", { class: "cut" }, `Looks the same as a label in your list: ${partName(twin)}. A wider label or a text of your own tells them apart.`)] : []), ...(more.length ? [el("p", { class: "ways" }, ...more)] : []));
}

const IN_HEAD = " There is room for it in the head.";
/** What a new label borrows from a link under the preview, with what was there before. After "Add" that comes back: only what was chosen in the form stays for the next label. */
let lent = {};
const LENT = { scale: [() => scale, (v) => { scale = v; }], mine: [() => mine, (v) => { mine = v; }], letters: [() => style.letters, (v) => { style = { ...style, letters: v }; }], ...Object.fromEntries(["side", "front"].map((k) => [k, [() => ({ of: type(), is: VIEWS[type()][k] }), ({ of, is }) => { VIEWS[of][k] = is; }]])) };
function lend(k) { if (editing < 0 && !Object.hasOwn(lent, k)) lent[k] = LENT[k][0](); }
function giveBack() { const all = Object.entries(lent); lent = {}; for (const [k, v] of all) LENT[k][1](v); if (all.length) { lists(); showSize(); showScale(); } }
const upper = (s) => s[0].toUpperCase() + s.slice(1);
/** After every change in the form: which fields are there, what is wrong, the drawing, and the label being edited. */
function preview() {
  if (!$("paste").hidden) return line();
  if (document.activeElement !== $("letters-own")) { letterFault = ""; heightWas = style[letterKey()]; } // any other choice puts the last right height back in the field
  const t = type(), own = custom(), lots = many();
  for (const e of document.querySelectorAll("#build [data-for]")) e.hidden = !e.dataset.for.split(" ").includes(t) || (own && "standard" in e.dataset);
  $("bit-field").hidden ||= $("drive").value === "none" || $("bit-field").dataset.none === "1";
  $("thread-name").textContent = t === "washer" ? (own ? "Closest screw" : "For screw") : own ? "Closest diameter" : "Diameter"; $("thread-help").hidden = own || t === "text"; $("nut-help").hidden = t !== "nut" || kinds.nut !== "lock"; const less = !own && metric() ? [...$("thread").options].findIndex((o) => !o.disabled) : 0;
  $("thread-help").textContent = t === "washer" ? "Not sure? Measure the hole: a little more than 3\u00a0mm is M3." : t === "nut" ? "Not sure? Measure across the flats: 5.5\u00a0mm is M3." : t === "insert" ? "Not sure? Measure the screw that fits in it: a little less than 3\u00a0mm is M3." : metric() ? "Not sure? Measure across the thread: a little less than 3\u00a0mm is M3." : t === "nail" ? "Not sure? Measure how thick the nail is, or read the box." : "Not sure? Measure across the thread, where it is widest, or read the box."; if (less > 0) $("thread-help").textContent += ` From ${$("thread").options[less].value}: no size is known here for smaller ones.`;
  if (t === "screw" && $("head").value === "none") { if ($("drive").value === "none") $("front").parentElement.hidden = true; if (!metric()) $("drive").parentElement.hidden = true; }
  $("length-help").hidden = lots || t === "insert"; $("length-help").textContent = $("head").value !== "none" && (t === "nail" || headIncluded($("head").value)) ? `Not sure? Measure the whole ${t}, with its head.` : $("head").value === "none" ? "Not sure? Measure the whole screw." : "Not sure? Measure from under the head to the tip.";
  $("insert-help").hidden = t !== "insert"; for (const k of Object.keys(kinds)) for (const i of $(`${k}-kinds`).querySelectorAll("input")) i.checked = i.value === kinds[k];
  if (turned() && shows === "text") $("side").parentElement.hidden = $("front").parentElement.hidden = true; $("own-words").hidden = t === "text" || lots || shows === "drawing"; const written = t === "text" || shows !== "drawing"; $("type-setting").hidden = !written; if ($("own-text")) $("own-text").rows = Math.min(6, $("own-text").value.split("\n").length); gear();
  $("scale-field").hidden = t === "text" || shows === "text"; $("own").hidden = !own; $("lengths").hidden = !lots; if (lots) lengthBoxes(); $("length").hidden = lots; $("length-name").textContent = lots ? "Lengths, mm" : "Length"; $("other-row").hidden = lots || $("length").value !== "other";
  $("several").textContent = lots ? "One length only" : "Several lengths at once"; $("several").setAttribute("aria-expanded", lots); $("several").hidden = editing >= 0 || !turned();

  const spec = read(), norm = own ? standard(base()) : {}, gap = own && owned().find(([k]) => $(`own-${k}`).value === "" && (norm[k] === undefined || !spec[by(spec)]));
  const none = lots && !ticked().fit.length, bad = gap ? [[gap[0], ""]] : check(spec); faulty = bad.length > 0; tally();
  const wrong = none ? "Choose at least one length." : gap ? `Enter the ${gap[1].toLowerCase()}.` : !bad.length ? "" : t === "text" && !spec.text && bad[0][0] === "text" ? "Type the text for the label." : `${nameOf(bad[0][0]) ?? upper(bad[0][0])} ${bad[0][1]}.`;
  if ($("wrong").textContent !== wrong) $("wrong").textContent = wrong;
  for (const i of document.querySelectorAll("#own input")) i.setAttribute("aria-invalid", bad.some(([k]) => i.id === `own-${k}`));
  $("other").setAttribute("aria-invalid", !own && !lots && bad.some(([k]) => k === "length")); const codeBad = bad.some(([k]) => k === "codeText" || k === "code"); $("code-text").setAttribute("aria-invalid", codeBad); $("words").setAttribute("aria-invalid", t === "text" && faulty && !codeBad); showCode(faulty ? null : spec); if (t !== "text") $("own-text").placeholder = faulty ? "" : autoText({ ...spec, text: undefined });
  $("alike").hidden = $("letters-all").hidden = $("scale-all").hidden = true; tight(faulty ? null : spec); if (faulty && untouched?.at === editing && typing && !same(untouched.spec, labels[editing])) { remember(`change of ${draw(untouched.spec).label}`, `edit ${session} ${typing}`); labels = labels.with(editing, untouched.spec); render(); $("form-name").textContent = `Edit ${draw(untouched.spec).label}`; }
  if (faulty) { if (written) lettersMenu(null); return show(null); } // no drawing of another part

  if (editing >= 0 && !same(spec, labels[editing])) {
    remember(`change of ${draw(labels[editing]).label}`, typing && `edit ${session} ${typing}`); const name = draw(spec).label;
    if (sample) { labels = [spec]; editing = 0; sample = false; offer("The examples are gone."); } else labels = labels.with(editing, spec);
    render(); $("form-name").textContent = `Edit ${name}`;
  }
  $("alike").hidden = sample || !turned() || shows === "text" || !isReal() || !others().length; if (turned() && shows !== "text") { // what automatic chose, whatever is chosen for the other view
    const auto = (k) => { const { [k]: _, ...rest } = spec; return draw(rest); }, face = auto("front"), side = auto("side"), can = (k, v, ok) => (lots ? ticked().fit : [spec.length]).some((length) => ok(draw({ ...spec, length, [k]: v }))); // can: at least one of the lengths can be drawn this way
    sideMenu(side.mode === "lines" || (lots && ticked().lined.length) ? "lines" : side.mode === "none" ? "none" : "shape", side.cut, ["shape", "outline", "lines"].filter((v) => !can("side", v, (l) => l.mode === v))); frontMenu(!face.front.length ? "none" : face.alone ? "hole" : "head", [...(can("front", true, (l) => l.front.length > 0 && !l.alone) ? [] : ["head"]), ...(can("front", "hole", (l) => l.front.length > 0) ? [] : ["hole"]), ...(can("front", "inside", (l) => l.inHead) ? [] : ["inside"])]);
  }
  $("scale-all").hidden = sample || shows === "text" || !unscaled().length; if (written) lettersMenu(spec); show(spec); if (own) $("drawing").replaceChildren(drawing(spec));
}
/** The code: its kind, what it says, and whether a 3D printer can make it at this size. */
function showCode(spec) {
  $("code-all").hidden = sample || !spec || !uncoded().length;
  for (const i of document.querySelectorAll("[name=code]")) i.checked = i.value === (style.code ?? ""); $("code-more").hidden = !style.code; if (!style.code) return; $("code-text").disabled = many();
  $("code-text").placeholder = many() ? "The text of each label" : type() === "text" ? $("words").value.replace(/\s*\n\s*/g, " ").trim() : spec ? codeSays({ ...spec, codeText: undefined }) : ""; const c = spec && draw(spec).code, thing = style.code === "qr" ? "squares" : "thinnest bars";
  $("code-help").textContent = !c ? "" : c.unit >= UNIT.solid - 1e-6 ? `Its ${thing} are ${tenths(c.unit)} mm: also for a 3D printer.` : `For paper and tape: its ${thing} are about ${tenths(c.unit)} mm. A 3D printer needs ${UNIT.solid} mm: ${style.code !== "qr" ? `this barcode alone would be ${c.solid} mm wide` : madeFor() === "grid" ? `this code would be ${c.solid} mm high, and labels for Gridfinity are ${chosen().height} mm` : c.solid > HEIGHT.max ? "this code would be too high for a label" : `a label ${c.solid} mm high`}.`;
}
const tenths = (v) => Math.round(v * 100) / 100;
/** How high the letters are: as automatic makes them, one of the usual heights, or any other. */
function lettersMenu(spec) {
  const words = wordy(), k = letterKey(), now = style[k], free = spec && draw({ ...spec, letters: undefined }), most = spec && words && !spec.code && draw({ ...spec, letters: LETTERS.max }), room = most ? most.smaller ?? most.letters ?? LETTERS.max : LETTERS.max, tenth = (n) => Math.floor(n * 10 + 1e-6) / 10;
  const costs = (h) => { if (!spec) return ""; if (most) return h > room + 0.05 ? "No room" : String(spec.text ?? "").includes("\n") && draw({ ...spec, letters: h }).losses.some((x) => x.word === "one line only") ? "One line only" : ""; const lost = draw({ ...spec, letters: h }).losses.map((x) => x.word).filter((x) => !free.losses.some((y) => y.word === x)); return lost.some((x) => /letters|text|word|one line/.test(x)) ? "No room" : lost.length ? lost[0][0].toUpperCase() + lost[0].slice(1) : ""; }; // beside a drawing or a code the room depends on both
  let full = ""; const offs = new Map(HIGH.map((h) => [h, full && words ? full : full = costs(h)])); // what is too high for a text is so for every larger height
  const own = style.typed === k || (now && !HIGH.includes(now)); $("letters-row").hidden = !own; if (document.activeElement !== $("letters-own")) $("letters-own").value = now ?? (free?.letters ? tenth(free.letters) : ""); $("letters-own").setAttribute("aria-invalid", letterFault !== ""); $("letters-note").hidden = !(now < 5) || letterFault !== ""; if ($("letters-wrong").textContent !== letterFault) $("letters-wrong").textContent = letterFault;
  setLetters([{ value: "auto", name: "Automatic", note: free?.letters ? `${tenth(free.letters)} mm` : "" }, ...HIGH.map((h) => ({ value: String(h), name: `${h} mm`, off: offs.get(h) === "No room", note: offs.get(h) ? offs.get(h) : h < 5 ? "Paper and tape" : "" })), { value: "other", name: "Other…" }], own ? "other" : String(now ?? "auto"));
  $("places-help").hidden = words; if (!words) $("places-help").textContent = "Align: for labels with only text."; const stuck = [];
  for (const [name, usual] of [["align", "center"], ["vertical", "middle"]]) {
    const all = [...document.querySelectorAll(`[name=${name}]`)], drawn = words && spec ? all.map((i) => draw({ ...spec, [name]: i.value }).words.flat(3)) : [], still = drawn[0]?.length > 0 && drawn.every((d) => d.length === drawn[0].length && d.every((v, n) => Math.abs(v - drawn[0][n]) < 0.2)); // each letter stays where it is
    for (const i of all) { i.checked = i.value === (words ? style[name] ?? usual : usual); i.disabled = Boolean(!words || (still && !i.checked && i.value !== usual)); } if (still) stuck.push(name === "align" ? "width" : "height");
  }
  if (words && stuck.length) { $("places-help").hidden = false; $("places-help").textContent = `The letters fill the ${stuck.join(" and the ")}. Lower letters leave room to move them.`; }
  $("letters-all").hidden = sample || !unlettered().length; $("letters-all").textContent = words ? "Apply to all text labels" : "Apply to all with a drawing";
}
const HIGH = [3, 4, 5, 6, 8, 10, 12, 15, 20], isWordy = (l) => l.type === "text" || l.show === "text", kin = (l) => (wordy() ? isWordy(l) : !isWordy(l) && l.show !== "drawing");
const unlettered = () => labels.filter((l, i) => i !== editing && kin(l) && ((l.letters ?? 0) !== (style[letterKey()] ?? 0) || (wordy() && ((l.align ?? "center") !== (style.align ?? "center") || (l.vertical ?? "middle") !== (style.vertical ?? "middle")))));
$("letters-all").addEventListener("click", () => {
  const n = unlettered().length, words = wordy(), high = style[letterKey()], put = ({ letters, ...l }) => { const { align, vertical, ...rest } = l; return { ...(words ? rest : l), ...(high ? { letters: high } : {}), ...(words && style.align ? { align: style.align } : {}), ...(words && style.vertical ? { vertical: style.vertical } : {}) }; }, next = labels.map((l) => (kin(l) ? put(l) : l));
  change(next, "the same letters for all", `${count(n, "other label")} changed.${lose(losing(next))}`, offer); session++; preview(); $("letters").focus({ preventScroll: true });
});
/** The kind of code for every label. What it says stays with each label, as long as it has one. */
const uncoded = () => labels.filter((l, i) => i !== editing && (l.code ?? "") !== (style.code ?? ""));
$("code-all").addEventListener("click", () => {
  const put = (l) => { const { code, codeText, ...rest } = l, o = style.code ? { ...l, code: style.code } : rest; return check(o).length ? l : o; }, old = uncoded(), next = labels.map((l) => (old.includes(l) ? put(l) : l)), n = next.filter((l, i) => l !== labels[i]).length, not = old.length - n, none = next.filter((l, i) => l !== labels[i] && codeless(draw(l))).length;
  if (!n) return say("No other label can have this code."); change(next, "the same code for all", `${count(n, "other label")} changed.${not ? ` ${not} cannot have this code.` : ""}${none ? ` ${none} of them ${none === 1 ? "has" : "have"} no room for it.` : ""}${lose(losing(next.map((l, i) => (codeless(draw(l)) ? labels[i] : l))))}`, offer); session++; preview(); document.querySelector("[name=code]:checked").focus({ preventScroll: true });
});
/** The gear above the form: text and drawing, or one of them. */
function gear() {
  for (const i of document.querySelectorAll("[name=shows]")) i.checked = i.value === shows; $("gear").classList.toggle("on", shows !== "both"); const off = type() === "text"; $("gear").classList.toggle("off", off || !$("paste").hidden); if (off) pop(false);
  $("shows-all").hidden = sample || !unlike().length;
}
const unlike = () => labels.filter((l, i) => i !== editing && l.type !== "text" && (l.show ?? "both") !== shows);
function pop(on) { $("shows").hidden = !on; $("gear").setAttribute("aria-expanded", on); }
$("gear").addEventListener("click", (e) => { pop($("shows").hidden); if (!$("shows").hidden) $("shows").querySelector(":checked").focus({ focusVisible: e.detail === 0 }); });
for (const i of document.querySelectorAll("[name=shows]")) i.addEventListener("change", () => { shows = i.value; typing = ""; if (answer) idle(); preview(); });
$("shows-all").addEventListener("click", () => {
  const n = unlike().length, put = ({ show, ...l }) => { const o = { ...l, ...(shows === "both" ? {} : { show: shows }) }; if (check(o).length) { delete o.side; delete o.front; } return o; };
  const next = labels.map((l) => (l.type === "text" || (l.show ?? "both") === shows ? l : put(l))); change(next, "the same content for all", `${count(n, "other label")} changed.${lose(losing(next))}`, offer); session++; preview(); $("shows").querySelector(":checked").focus();
});
document.addEventListener("pointerdown", (e) => { if (!$("shows").hidden && !e.target.closest("#shows, #gear")) pop(false); });
$("shows").addEventListener("focusout", (e) => { if (e.relatedTarget && !e.relatedTarget.closest("#shows, #gear")) pop(false); });
for (const id of ["shows", "gear"]) $(id).addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("shows").hidden) { e.stopPropagation(); pop(false); $("gear").focus(); } });
const views = ({ side, front }) => `${side ?? "auto"} ${front ?? "auto"}`, viewed = (l) => { if (l.type !== "screw" && l.type !== "nail") return l; const { side: a, front: b, ...rest } = l, { side, front } = pictures(); return { ...rest, ...(side ? { side } : {}), ...(front === undefined || (l.head === "none" && ((l.drive ?? "none") === "none" || front === "inside")) ? {} : { front }) }; };
const others = () => labels.filter((l, i) => i !== editing && ["screw", "nail"].includes(l.type) && views(viewed(l)) !== views(l)); // a rod without a head has no front view to change
$("alike").addEventListener("click", () => {
  const n = others().length, next = labels.map(viewed); change(next, "the same views for all", `${count(n, "other label")} changed.${lose(losing(next))}`, offer); session++; preview(); $("side").focus({ preventScroll: true });
});

// ---------- editing
/** Puts a label in the fields of the form. */
function fields(spec) {
  loose = spec.type !== "text" && !spec[by(spec)]; opened = spec.type === "washer" ? spec.hole : undefined; document.querySelector(`[name=type][value=${spec.type}]`).checked = true;
  if (spec.type === "text") $("words").value = spec.text ?? "";
  else {
    const f = full(spec), key = by(spec), norm = standard(spec); if (spec.type === "screw") $("use").value = spec.use ?? (f.head === "none" && (f.drive ?? "none") !== "none" ? "set" : "metal");
    $("custom").checked = isCustom(spec) || !spec[key]; bit = otherBit(spec) ? spec.driveWidth : undefined;
    if (kinds[spec.type]) kinds[spec.type] = f.kind ?? Object.keys(RINGS[spec.type])[0];
    if (turned()) { GROUPS[group()].head = f.head; if (spec.type === "screw") tool = f.drive ?? "none"; VIEWS[spec.type] = { side: f.side ?? "auto", front: { true: "head", undefined: "auto", hole: "hole", inside: "inside", false: "none" }[spec.front] }; }
    fill(spec[key] ?? (key === "thread" ? `M${THREADS.find((t) => SIZES[t].d === (f.shank ?? f.hole)) || "3"}` : f.shank), f.length); if (turned()) lists();
    for (const [k] of OWN[spec.type]) if (f[k] !== undefined && f[k] !== norm[k]) touched.add(k); ownFields({ ...f, text: spec.text });
  }
}
function load(spec, i, quiet = false) {
  if (i !== editing) leaveSize(); open("build"); if (editing < 0) { usualCode = $("code-text").value; usually = shows; usualScale = scale; usualStyle = style; usualMine = mine; draftedLengths = many() ? [...ticked().fit] : null; drafted = part(); if (many() && VIEWS[type()].side === "auto") delete drafted.side; /* lines only because of the other lengths */ } setSeveral(false); idle(); shows = full(spec).show ?? "both"; scale = spec.realSize; style = { letters: spec.letters, beside: spec.letters, align: spec.align, vertical: spec.vertical, code: spec.code }; letterFault = ""; $("code-text").value = spec.codeText ?? ""; mine = sizeOf(spec, size); if (!quiet) before = { at: i, labels, sample, id: session + 1 }; editing = i; session++; $("cancel").hidden = false; touched.clear(); away = {};
  fields(spec);
  $("tabs").hidden = true; $("form-name").textContent = `Edit ${draw(spec).label}`; render(); preview();
  if (!phone.matches) $("labels").children[i]?.scrollIntoView({ block: "nearest" });
  if (quiet) return; $("build").querySelector(".fields").scrollTop = 0; if (phone.matches) $("form-name").scrollIntoView({ block: "center" }); $("form-name").focus({ preventScroll: true, focusVisible: keyed });
}
/** A width or height that was typed for one label does not stay in the field for the next one. */
function leaveSize() { for (const k of ["height", "width", "margin"]) { sizeWrong(k, ""); if (document.activeElement === $(`own-${k}`)) document.activeElement.blur(); } }
function stop() { leaveSize(); const held = editing >= 0, back = held && drafted; /* a new label in the form stays there */ if (editing >= 0) { shows = usually; scale = usualScale; style = usualStyle; mine = usualMine; $("code-text").value = usualCode; } editing = -1; $("cancel").hidden = true; loose = false; $("form-name").textContent = $("paste").hidden ? "New label" : "Edit the list"; $("tabs").hidden = false; if (held && $("own-text")) $("own-text").value = ""; if (held && type() === "text") $("words").value = ""; if (back) { touched.clear(); away = {}; fields(back); loose = false; if (draftedLengths?.length > 1) { several = true; GROUPS[group()].many = draftedLengths; fill(undefined, GROUPS[group()].length); } } idle(); }
/** Puts the label back as it was when it was opened, then leaves it. This is one more step for Undo: nothing is lost. */
function cancel() {
  if (before.copied) { // the copy goes
    const { copied } = before, { name } = copied, i = editing; remember("cancel of the copy"); past.at(-1).at = -1; labels = labels.toSpliced(i, 1); if (copied.sample && !labels.length) ({ labels, sample } = copied);
    stop(); render(); preview(); offer(`The copy of ${name} is removed.`); const li = $("labels").children[Math.max(0, i - 1)]; if (phone.matches) li?.scrollIntoView({ block: "center" }); return li?.querySelector(".icon").focus({ preventScroll: true });
  }
  const old = begun(), now = labels[editing], name = draw(old).label; if (same(old, now)) { load(now, editing, true); return leave("Nothing changed."); } // a wrong value in the form goes
  remember(`cancel of the change of ${name}`); past.at(-1).at = -1; let i = editing;
  if (before.sample && labels.length === 1) { ({ labels, sample } = before); i = before.at; } else labels = labels.with(i, old); // the examples come back too
  load(labels[i], i, true); leave(`${name} is back as it was.`);
}
$("cancel").addEventListener("click", cancel);
/** The form for a new label, with what was in it before another label was opened: nothing that was filled in is thrown away. What was changed in the label that is open stays. */
$("new").addEventListener("click", () => {
  const was = changed(), first = before; if (editing >= 0) stop();
  open("build"); render(); preview(); if (was) offer(`${was} is saved.`, first);
  $("build").querySelector(".fields").scrollTop = 0; if (phone.matches) $("form-name").scrollIntoView({ block: "center" }); $("form-name").focus({ preventScroll: true, focusVisible: keyed }); if (!calm.matches) $("form-name").parentElement.animate?.([{ background: "#fbd9c6" }, { background: "#fff" }], 900); // seen: the form may have been there already
});
/** The labels side by side or as a table. */
function lay(on) { rows = on; $("labels").classList.toggle("rows", rows); $("as-grid").setAttribute("aria-pressed", !rows); $("as-rows").setAttribute("aria-pressed", rows); columns(); }
for (const [id, on] of [["as-grid", false], ["as-rows", true]]) $(id).addEventListener("click", () => { lay(on); try { if (on) localStorage.setItem(`${STORE}-rows`, "1"); else localStorage.removeItem(`${STORE}-rows`); } catch { /* until the page is closed */ } });
lay(rows);
/** Back to making new labels. The focus goes back to the label. */
function leave(told) {
  const at = editing, first = before, was = begun(), spec = labels[at], name = draw(spec).label; let news = told ?? (same(was, spec) ? "Nothing changed." : `${name} is saved.`); stop(); render(); preview(); const i = labels.indexOf(spec); $("wrong").textContent = "";
  const li = $("labels").children[i], quiet = news === "Nothing changed."; if (li.hidden) { $("find").value = ""; sift(); if (!quiet) news += " The search is cleared."; } /* what was saved must be seen */ if (quiet && !first.sized) tell(news); else if (quiet) say(`All labels stay ${size.width} x ${size.height} mm.`); else offer(news, told ? null : first); if (phone.matches) li.scrollIntoView({ block: "center" }); li.querySelector(".icon, .tick").focus({ preventScroll: !phone.matches });
  if (i !== at) { li.classList.add("moved"); if (!phone.matches) li.scrollIntoView({ block: "nearest" }); } // it went to its place in the order
}

// ---------- events of the form
let untouched; // the label that is open, as it was before the field was typed in: a number is valid on its way to a wrong one, 25 in 250
$("build").addEventListener("change", () => { untouched = null; });
$("build").addEventListener("focusin", () => { if (phone.matches) $("toast").classList.remove("on"); }); // it would lie over the fields
let typing = ""; // the field that is being typed in: its changes are one step for Undo, every other choice is a step of its own
$("letters-own").addEventListener("change", () => { if (!letterFault) heightWas = style[letterKey()]; });
$("build").addEventListener("input", (e) => {
  const { id, name, value, checked } = e.target, ring = Object.keys(kinds).find((k) => name === `${k}-kind`), kind = name === "type" || id === "use" || Boolean(ring); if (ring) kinds[ring] = value; typing = /^(text|number|textarea)$/.test(e.target.type) ? id : ""; if (editing < 0 || !typing) untouched = null; else if (untouched?.id !== id || untouched.session !== session) untouched = { id, session, at: editing, spec: labels[editing] }; if (id === "letters") { letterFault = ""; style = { ...style, typed: value === "other" && letterKey(), [letterKey()]: value === "auto" ? undefined : value === "other" ? style[letterKey()] : +value }; }
  if (id === "letters-own") { const v = +value, ok = v >= LETTERS.min && v <= LETTERS.max; letterFault = ok ? "" : `The height must be from ${LETTERS.min} to ${LETTERS.max} mm.`; style = { ...style, typed: letterKey(), [letterKey()]: ok ? v : heightWas }; }
  if (name === "align") style = { ...style, align: value === "center" ? undefined : value }; if (name === "vertical") style = { ...style, vertical: value === "middle" ? undefined : value }; if (id === "length-more") { const { min, max } = KEYS[type()].length; if (value === "" || (+value >= min && +value <= max)) { $("length-wrong").textContent = ""; e.target.removeAttribute("aria-invalid"); } return; } if (name === "code") style = { ...style, code: value || undefined }; if (name === "own-scale") { delete lent.scale; return rescale(value === "real"); } delete lent[id.startsWith("letters") ? "letters" : id]; const g = turned() && GROUPS[group()], was = custom(); if (id === "thread" || kind) loose = false; if (answer) idle();
  if (name === "many") { g.many = checked ? [...g.many, +value] : g.many.filter((x) => x !== +value); if (checked) g.length = +value; }
  if (id === "bit") bit = +value === standard({ ...base(), driveWidth: undefined }).driveWidth ? undefined : +value, delete away.driveWidth; if (id === "use") { const g = GROUPS.metal; if (value === "set") { if (g.head !== "none") g.was = g.head; g.head = "none"; if (!SET[tool]) tool = "hex"; } else if (value === "metal" && g.head === "none") g.head = g.was ?? "cap"; } if (["use", "thread", "head", "drive"].includes(id)) { bit = undefined; if (!was) touched.delete("driveWidth"); }
  if (id === "head") g.head = value; if (id === "drive") { tool = value; touched.delete("driveWidth"); } if (id === "side" || id === "front") VIEWS[type()][id] = value;
  if (id === "thread") { const g = GROUPS[group()]; g.want = g.size = metric() ? value : +value; } if (id.startsWith("own-") && id !== "own-text") { const k = id.slice(4); if (value === "") touched.delete(k); else touched.add(k); }
  if (kind) { if (name === "type") { touched.clear(); away = {}; } fill(); if (value === "text" && !$("words").value) setTimeout(() => $("words").focus()); } else if (id === "head" && type() === "nail") fill(); else if (id === "thread") { if (type() === "insert") fill(undefined, usualLength(value)); showThread(); }
  if (id === "length" && value === "other") $("other").value ||= 20; if ((id === "length" || id === "other") && pickedLength()) GROUPS[group()].length = pickedLength();
  if (turned() && (kind || ["thread", "head", "drive", "custom"].includes(id))) lists();
  if (id === "custom") { if (!was && $("own-text")) away = given(); if (was && bit && away.driveWidth === undefined) { away.driveWidth = bit; touched.add("driveWidth"); } if (was) ownFields(away); }
  else if (kind || (was && ["thread", "head", "drive"].includes(id))) { const now = $("own-text") ? given() : {}; ownFields(now); } // what was typed stays, the rest follows the standard
  preview(); if (name === "code" && value) $("code-more").scrollIntoView({ block: "nearest" }); if (id === "custom" && checked && !phone.matches) { const box = $("build").querySelector(".fields"); box.scrollTop += e.target.closest(".switch").getBoundingClientRect().top - box.getBoundingClientRect().top; } // its fields are below it
  for (const [list, field] of [["length", "other"], ["letters", "letters-own"]]) if (id === list && value === "other") { $(field).focus(); $(field).select(); }
});
$("several").addEventListener("click", () => {
  setSeveral(!several); idle(); fill(undefined, GROUPS[group()].length); preview();
  if (several) { $("lengths").scrollIntoView({ block: "nearest" }); ($("length-boxes").querySelector(":checked") ?? $("length-boxes").querySelector("input:enabled"))?.focus({ preventScroll: true }); }
});
/** A length that is not among the boxes: it gets one, with its tick. */
function addLength() {
  const v = +$("length-more").value, { min, max } = KEYS[type()].length, ok = v >= min && v <= max, can = ok && inLengths(base(), [v], []).fit.length; $("length-more").setAttribute("aria-invalid", !can); $("length-wrong").textContent = can ? "" : ok ? "This part cannot have that length." : `The length must be from ${min} to ${max} mm.`; if (!can) return void $("length-more").focus();
  const g = GROUPS[group()]; g.more = [...new Set([...(g.more ?? []), v])]; g.many = [...new Set([...g.many, v])]; g.length = v; $("length-more").value = ""; if (answer) idle(); preview(); return true;
}
const addMore = () => { if (addLength()) $("length-more").focus(); };
$("length-add").addEventListener("click", addMore); $("length-more").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addMore(); } });
$("custom").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); e.target.click(); } });
$("words").addEventListener("focus", () => $("words").select());
$("build").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && ((e.target.id === "words" && (e.metaKey || e.ctrlKey)) || (e.target.id === "own-text" && (shows !== "text" || e.metaKey || e.ctrlKey)))) { e.preventDefault(); $("add").click(); } }); // Enter alone starts a new line where the text has lines
/** The form for a label with only text. */
function plainWords(focus) { if (editing >= 0) { stop(); render(); } open("build"); setSeveral(false); touched.clear(); away = {}; fields({ type: "text", text: "" }); preview(); $("wrong").textContent = ""; $("words").setAttribute("aria-invalid", false); /* nothing was typed yet */ if (focus) $("words").focus({ preventScroll: !phone.matches }); }
$("words-first").addEventListener("click", () => plainWords(true));
$("undo").addEventListener("click", undo); $("redo").addEventListener("click", redo);
/** On the first visit the box holds the examples: a click or the Tab key takes them all, so that what is typed takes their place. */
for (const e of ["focus", "click"]) $("source").addEventListener(e, () => { const t = $("source"); if (sample && !later && asked !== visit && (e === "click" || !t.matches(":active"))) { asked = visit; t.select(); } });
$("clear").addEventListener("click", () => { leaveText(); const all = count(labels.length, sample ? "example" : "label"); stop(); change([], "clear all", `${all} removed.`, offer); preview(); $("count").focus(); });
document.addEventListener("keydown", (e) => {
  const typing = e.target.matches?.("textarea, input[type=text], input[type=number]");
  if (document.querySelector("dialog[open]")) return;
  if (e.key === "Escape" && picking && e.target.closest?.(".list, body") && !e.target.closest("#find, .make, .stage, .top")) { select(false); $("select").focus(); }
  if (e.key === "Escape" && editing >= 0 && !e.target.closest?.("#own-size, #find, .top, .toast")) cancel();
  if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey) && !e.altKey && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
  if (e.key.toLowerCase() === "y" && e.ctrlKey && !e.metaKey && !e.altKey && !typing) { e.preventDefault(); redo(); }
});
/** On a phone the preview and the bar with the button lie over the form: a field with the focus moves out from under them. */
$("build").parentElement.addEventListener("focusin", (e) => { // the head of the form too
  const bar = $("build").querySelector(".go"), b = bar.getBoundingClientRect(), r = (e.target.closest("label") ?? e.target).getBoundingClientRect(), v = document.querySelector(".view"), over = v.getBoundingClientRect().bottom; if (bar.contains(e.target) || !phone.matches) return;
  if (r.bottom > b.top - 8 && b.top > innerHeight / 2) scrollBy(0, r.bottom - b.top + 24); else if (r.top < over + 8 && getComputedStyle(v).position === "sticky") scrollBy(0, r.top - over - 32);
});

// ---------- the tabs, and the list as text
let rough = null; // text with a mistake: { text, labels }, labels = the list when it was written. It stays until it is right or taken back
function leaveText(text) { rough = text ? { text, labels } : null; try { if (text) localStorage.setItem(`${STORE}-text`, text); else localStorage.removeItem(`${STORE}-text`); } catch { /* until the page is closed */ } }
function roughly() {
  const b = el("button", { type: "button", class: "link" }, "Back to the text"); b.addEventListener("click", () => { say(""); if (editing >= 0) stop(); open("paste"); render(); box(); $("source").focus(); });
  setTimeout(() => say("Your text has a mistake, so it is not in the list yet. ", b), 0);
}
function open(name) {
  if (name === "build" && !$("paste").hidden && rough) roughly();
  for (const n of ["build", "paste"]) { const on = n === name; $(n).hidden = !on; $(`tab-${n}`).setAttribute("aria-selected", on); $(`tab-${n}`).tabIndex = on ? 0 : -1; }
  $("form-name").textContent = name === "paste" ? "Edit the list" : "New label"; pop(false); sizes(false); gear(); showSize();
}
for (const n of ["build", "paste"]) {
  const go = (name) => { if (name === "paste") { if (editing >= 0) { stop(); render(); } open(name); box(); } else { open(name); preview(); } };
  $(`tab-${n}`).addEventListener("click", () => { if ($(n).hidden) go(n); });
  $(`tab-${n}`).addEventListener("keydown", (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) { const o = n === "build" ? "paste" : "build"; go(o); $(`tab-${o}`).focus(); } });
}
let boxed = null, visit = 0, asked = -1, later; // the list as it stands in the box, and a number for each time the box is written: what is typed after that is one step for Undo
/** Writes the list in the box. The cursor stands on a new line at its end. */
function box() {
  clearTimeout(later); later = 0; if (rough) { boxed = labels; visit++; if ($("source").value !== rough.text) $("source").value = rough.text; told(readJson(rough.text)); return line(); }
  const text = labels.length ? `${writeList(labels, size)}\n` : ""; boxed = labels; visit++;
  $("source").value = text; $("source").setSelectionRange(text.length, text.length); $("source").scrollTop = $("source").scrollHeight; told(readJson(text)); line();
}
/** The label of the line with the cursor stands in the preview. */
function line() {
  const t = $("source"), all = readJson(t.value).labels, end = t.value.indexOf("\n", t.selectionStart), n = readJson(t.value.slice(0, end < 0 ? undefined : end)).labels.length;
  const s = sample ? labels[(n || labels.length) - 1] : all[(n || all.length) - 1]; show(s && !check(s).length ? s : null, false); // the text can have another order than the list
}
/** Says what is not clear in the box. The labels themselves are in the list. */
function told(r) {
  const bad = r.errors.length > 0, n = r.labels.length, odd = bad ? [] : r.labels.map((s) => ({ s, l: draw(s) })).filter(({ s, l }) => l.losses.length || (s.type === "text" && l.notes.length)), most = 40;
  const pairs = bad ? [] : [...lookalikes(r.labels, r.labels.map(draw))], same = pairs.filter(([s, o], i) => !pairs.slice(0, i).some(([a, b]) => a === o && b === s)).map(([s, o]) => ({ s, o }));
  const status = bad ? `${rough && rough.labels !== labels ? "Your list was changed elsewhere since: this text will take its place." : "Your list has not changed yet."} ${r.errors[0]}` : sample ? "Examples: your own list takes their place." : !n ? "" : `${looksDecimal($("source").value) ? `${looksDecimal($("source").value).replace(",", " and ")} are read as two lengths. For one length write ${looksDecimal($("source").value).replace(",", ".")}.` : looksCounted($("source").value) ? "The numbers after the commas are read as lengths. If they say how many you have, leave them out." : hasPieces($("source").value) ? "Numbers of pieces are left out: a line makes one label." : ""}`;
  $("read-count").classList.toggle("wrong", bad); if ($("read-count").textContent !== status) $("read-count").textContent = status; // said again only when it differs
  const list = bad ? r.errors.slice(1, 7).map((m) => el("li", { class: "odd" }, m)) : odd.slice(0, most).map(({ s, l }) => el("li", { class: "odd" }, el("b", {}, l.label), ` ${describe(s, size.realSize)}. ${(l.losses.find((x) => ["text cut", "no word"].includes(x.word)) ?? { note: l.notes[0] }).note.replace(IN_HEAD, IN_HEAD.replace(/\.$/, ": write [front inside].")) /* here one writes, there is no button */}`)).concat(same.slice(0, 6).map(({ s, o }) => el("li", { class: "odd" }, el("b", {}, draw(s).label), ` ${partName(s)} looks the same as ${partName(o)}.`))), more = bad ? r.errors.length - 7 : Math.max(0, odd.length - most) + Math.max(0, same.length - 6);
  const big = isReal(size.realSize) && odd.filter(({ s, l }) => clearer(s, l)).length, all = big > 1 && el("button", { type: "button", class: "link" }, `Draw these ${big} as their shape only`); if (all) { all.addEventListener("click", () => { const next = labels.map((l) => (clearer(l, draw(l)) ? { ...l, realSize: false } : l)), n = next.filter((l, i) => l !== labels[i]).length; change(next, "shape only", `${count(n)} drawn as ${n === 1 ? "its" : "their"} shape only.`, offer); box(); $("source").focus({ preventScroll: true }); }); list.unshift(el("li", { class: "all" }, all, ": large and clear, not to scale.")); }
  $("read").replaceChildren(...list, ...(more > 0 ? [el("li", {}, `and ${more} more`)] : [])); $("source").setAttribute("aria-invalid", bad);
}
/** The box is the list: what is typed is in the list at once. While a line is wrong the list stays as it was. */
function typed() {
  clearTimeout(later); later = 0; const r = readJson($("source").value), sized = r.size && JSON.stringify(r.size) !== JSON.stringify(size);
  const next = order && !r.errors.length ? sorted(r.labels, order) : r.labels; if (!r.errors.length && (sized || JSON.stringify(next) !== JSON.stringify(labels))) {
    remember("the list changed as text", `text-${visit}`); boxed = labels = next; sample = false; if (sized) { size = r.size; clipFields(); } render();
  }
  if (!r.errors.length) leaveText(); else { const { labels: of } = rough ?? { labels }; leaveText($("source").value); rough.labels = of; }
  told(r); line();
}
$("source").addEventListener("input", (e) => { clearTimeout(later); if (/^(insert(Text|Comp|Line)|delete)/.test(e.inputType ?? "")) later = setTimeout(typed, 200); else typed(); }); // a whole list that is put in at once is read at once
$("source").addEventListener("blur", () => { if (later) typed(); });
for (const e of ["keyup", "click"]) $("source").addEventListener(e, () => { if (!later && !$("paste").hidden) line(); });
/** A pasted list takes the place of the examples. JSON becomes lines, so that it can stand beside the lines that are there. */
$("source").addEventListener("paste", (e) => {
  const t = $("source"), text = e.clipboardData?.getData("text/plain") ?? ""; if (!text.trim()) return; if (sample && !later) t.select();
  const r = /[[{]\s*["[{]/.test(text) ? readJson(text) : null; if (!r || r.errors.length || !r.labels.length) return;
  const lined = () => writeList(t.selectionStart === 0 && t.selectionEnd === t.value.length ? r.labels : scaled(r.labels, r.size ?? size), r.size ?? size); /* beside other lines they keep their scale */ const before = t.value.slice(0, t.selectionStart), lines = (/[^\n]$/.test(before) ? "\n" : "") + lined(), all = t.selectionStart === 0 && t.selectionEnd === t.value.length; if (/^\s*[[{]/.test(lines)) return;
  e.preventDefault(); if (!document.execCommand("insertText", false, `${lines}\n`)) t.setRangeText(`${lines}\n`, t.selectionStart, t.selectionEnd, "end");
  if (all && r.size) { remember("the list changed as text", `text-${visit}`); size = r.size; clipFields(); render(); } typed();
  if (!all && r.size && JSON.stringify(r.size) !== JSON.stringify(size)) say("Added. The size and the clip of your list stay as they were.");
});
$("copy-text").addEventListener("click", () => { const right = $("source").getAttribute("aria-invalid") !== "true", text = right && size.realSize === false && !sample ? `${writeList(scaled(labels, size), size)}\n` : $("source").value; if (text.trim()) copy(text, "List"); else say("Nothing to copy yet."); });
async function copy(text, what, more = "") { try { await navigator.clipboard.writeText(text); say(`${what} copied.${more}`); } catch { say("Your browser did not allow copying."); } }
$("copy-json").addEventListener("click", () => copy(writeJson(labels, size), `${count(labels.length)} as JSON`)); $("copy-guide").addEventListener("click", () => copy(agentGuide(), "Guide"));

const shareMenu = dropdown($("share"), $("share-ways"), ({ dataset: { way } }) => {
  if (way === "text") return copy(`${writeList(scaled(labels, size), size)}\n`, `List of ${count(labels.length)}`);
  const link = `${location.origin}${location.pathname}#list=${writeLink(labels, size, { sort: order, view: rows ? "list" : "grid" })}`;
  copy(link, `Link to ${count(labels.length)}`, link.length > 4000 ? " It is long, and some apps cut long links: try it, or share the text." : " It holds the list as it is now.");
});
/** A link can bring a list, and how it was shown: #list=M3x12%3B%20M4%20nut&width=78&sort=length&view=list. It goes in the box, where it can be read and changed. */
function fromLink() {
  if (!location.hash.startsWith("#list=")) return; const { text, set } = readLink(location.hash.slice(6));
  history.replaceState(null, "", location.pathname + location.search); // a reload must not undo what is changed here after
  if (!text.trim()) return say("The link has no list that can be read. Ask for it again."); const had = !sample && labels.length, old = labels, r = readJson(text), next = set.size ?? r.size ?? size;
  if (picking) select(false); $("find").value = ""; stop(); leaveText(); open("paste"); visit++; if (set.view) lay(set.view === "list"); // only for this visit
  if (r.errors.length) { $("source").value = text; typed(); }
  else {
    const sort = set.sort === undefined ? order : set.sort, list = sort ? sorted(r.labels, sort) : r.labels;
    if (writeJson(list, next) !== writeJson(labels, size) || sort !== order || sample) {
      const now = writeJson(labels, size), a = aside(), mine = had ? { mine: a?.link === now ? a.mine : now, link: writeJson(list, next) } : null; remember("the list from the link"); if (mine) { putAside(mine); past.at(-1).mine = mine; }
      size = next; order = sort; labels = list; sample = false; clipFields(); render(); } box();
  }
  const less = set.wrong ? ` Not possible here, so left out: ${set.wrong.join(", ")}.` : ""; if (less) say(less.trim());
  if (had && labels !== old) say(`${count(labels.length)} from the link${labels.some((s) => s.type === "text") ? `, ${labels.filter((s) => s.type === "text").length} of them only text` : ""}.${less} Undo brings your list back.`);
}
addEventListener("hashchange", fromLink);

// ---------- the size of the label that is shown, and of the whole list
let made = null; // what the label was said to be for: { kind, at }, at = the label it was said of. Else its size tells it
const spot = () => ($("paste").hidden ? editing : "list");
/** What a label of this size is for: grid = a bin, tape = a label maker, free = anything else. */
function madeFor() {
  const { width, height } = chosen(), fits = { grid: BINS.includes(width) && [11, 11.15].includes(height), tape: Object.values(TAPES).includes(height), free: true };
  return made?.at === spot() && (fits[made.kind] || made.kind === "tape") ? made.kind : Object.keys(fits).find((k) => fits[k]);
}
function showSize() {
  const now = chosen(), kind = madeFor();
  for (const b of document.querySelectorAll("[name=made]")) b.checked = b.value === kind; for (const d of document.querySelectorAll("[data-made]")) d.hidden = !d.dataset.made.split(" ").includes(kind);
  if (kind === "grid") $("width").value = now.width; const odd = kind === "tape" && (made?.other || !Object.values(TAPES).includes(now.height)); if (kind === "tape") $("tape").value = odd ? "other" : now.height; $("height-field").hidden = kind !== "free" && !odd; $("own-height-name").textContent = odd ? "Height it prints" : "Height"; for (const k of ["width", "height"]) if (document.activeElement !== $(`own-${k}`)) { $(`own-${k}`).value = now[k]; if (sizeFaults[k]) sizeWrong(k, ""); } if (document.activeElement !== $("own-margin")) { $("own-margin").value = size.margin ?? MARGIN.min; if (sizeFaults.margin) sizeWrong("margin", ""); } if (size.margin) $("margin-field").hidden = false; /* also for a bin, when it was set */ tight();
  $("own-width-name").textContent = kind === "tape" ? "Length" : "Width"; $("made-name").textContent = $("paste").hidden ? "Label size" : "Usual label size"; // the text has one size for all its labels
  $("size-all").hidden = sample || !labels.some((l, i) => { const s = sizeOf(l, size); return i !== editing && (s.width !== now.width || s.height !== now.height); });
  const high = labels.filter((l, i) => i !== editing && sizeOf(l, size).height !== now.height).length, varied = new Set(labels.map((l) => sizeOf(l, size).width)).size > 1; $("size-high").hidden = sample || !high || !varied || kind === "grid"; $("size-high").textContent = `Apply ${now.height} mm high to all`; // each keeps its own length
  $("size-all").textContent = `Apply ${now.width} x ${now.height} mm to all`; const cost = $("size-all").hidden || $("size-panel").hidden ? 0 : losing(labels.map(bare), { ...size, ...now });
  $("size-cost").textContent = cost ? `${cost} of ${count(labels.length)} would lose text or drawing at this size.` : "";
  $("size-now").textContent = `${now.width} x ${now.height} mm`; const units = (now.width + 6) / 42; $("size-for").textContent = [{ grid: `Gridfinity, ${units} ${units > 1 ? "units" : "unit"}`, tape: odd ? "label maker" : `${Object.keys(TAPES).find((t) => TAPES[t] === now.height)} mm tape`, free: "" }[kind], size.margin ? `margin ${size.margin} mm` : ""].filter(Boolean).join(", "); $("size-note").textContent = { grid: "", tape: odd ? `${HEIGHT.min} to ${HEIGHT.max} mm: what your label maker prints, or the height of your stickers.` : "Heights of Brother P-touch. Other label makers may print less: try one label first.", free: `${WIDTH.min} to ${WIDTH.max} mm wide, ${HEIGHT.min} to ${HEIGHT.max} mm high.` }[kind]; showClip();
}
/** Real size or shape only: for the whole list above the preview, for one label in the form. */
function showScale() { for (const [name, real] of [["scale", isReal(size.realSize)], ["own-scale", isReal()]]) for (const i of document.querySelectorAll(`[name=${name}]`)) i.checked = (i.value === "real") === real; }
/** Whether a part that has no room at its real size has room as its shape only. */
const clearer = (spec, l, any) => { if (!(l.losses.length || (any && l.notes.some((n) => n.startsWith("No room")))) || l.mode === "free" || spec.type === "text" || !isReal(spec.realSize)) return false; const o = draw({ ...spec, realSize: false }); return o.mode === "free" && !o.losses.length; };
const atScale = (l, real) => ({ ...without(l, "realSize"), ...(l.type === "text" || real === isReal(size.realSize) ? {} : { realSize: real }) });
const unscaled = () => labels.filter((l, i) => i !== editing && l.type !== "text" && isReal(l.realSize) !== isReal());
function rescale(real) { scale = real === isReal(size.realSize) ? undefined : real; typing = ""; if (answer) idle(); lists(); showScale(); preview(); }
/** The setting of the whole list. all = also for the labels that have their own. */
function scaleAll(real, all) {
  const next = all ? labels.map((l) => without(l, "realSize")) : labels, to = { ...size, realSize: real ? undefined : false }, less = losing(next, to), open = editing >= 0; remember(real ? "real size" : "shape only"); size = to; labels = next; if (all) { scale = usualScale = undefined; }
  if (open && !faulty) scale = labels[editing].realSize; if (before && all) before = { ...before, labels: before.labels.map((l) => without(l, "realSize")) }; session++; lists(); render(); if (!$("paste").hidden) told(readJson($("source").value)); preview();
  const own = labels.filter((l) => l.type !== "text" && l.realSize !== undefined && l.realSize !== real).length; if (!labels.length) return;
  offer(`${real ? "Parts are drawn at their real size." : "Parts are drawn as their shape only, not to scale."}${own ? ` ${count(own)} ${own === 1 ? "keeps its" : "keep their"} own setting.` : ""}${less ? ` ${less} ${less === 1 ? "has" : "have"} no room for that.` : ""}`);
}
for (const i of document.querySelectorAll("[name=scale]")) i.addEventListener("change", () => scaleAll(i.value === "real"));
$("scale-all").addEventListener("click", () => { scaleAll(isReal(), true); document.querySelector("[name=own-scale]:checked").focus({ preventScroll: true }); });
function setSize(next, key) { remember("the label size", key); size = { ...size, ...next }; render(); if (!$("paste").hidden) told(readJson($("source").value)); if (!$("paste").hidden || editing < 0 || !faulty) preview(); }
/** Another width or height: for the label that is shown, or for the list while that is in the box or empty. */
function setOwn(next, key = "") {
  delete lent.mine;
  const now = { ...chosen(), ...next }; if (!$("paste").hidden || !labels.length || sample) return setSize(next, key);
  mine = now.width === size.width && now.height === size.height && editing < 0 ? null : now; typing = key; showSize(); preview(); if (editing >= 0 && !phone.matches) $("labels").children[editing].scrollIntoView({ block: "nearest" });
}
const bare = ({ labelWidth, labelHeight, ...l }) => l;
/** How many labels lose something that they show now: their text, a drawing, a tool hole. next = the same labels after the change, on a label of the size to. */
const losing = (next, to = size) => next.filter((l, i) => { const { width, height } = sizeOf(l, to), was = draw(labels[i]), now = drawLabel(toItem(l, to.realSize), height, width, to.margin), had = was.losses.map((x) => x.word), lost = now.losses.map((x) => x.word).filter((w) => w !== "smaller letters"); return lost.some((w) => !had.includes(w)) || (lost.includes("text cut") && now.words.length < was.words.length); }).length;
const lose = (n) => (n ? ` ${n} of them ${n === 1 ? "has" : "have"} less room now and ${n === 1 ? "loses" : "lose"} text or drawing.` : "");
$("size-all").addEventListener("click", () => {
  const now = chosen();
  const n = losing(labels.map(bare), { ...size, ...now }); remember("the same size for all"); size = { ...size, ...now }; labels = labels.map(bare); if (editing < 0) mine = null; usualMine = null; if (before) before.sized = true; session++; render(); preview(); offer(`All labels are ${now.width} x ${now.height} mm now.${lose(n)}`); document.querySelector("[name=made]:checked").focus({ preventScroll: true });
});
$("size-high").addEventListener("click", () => {
  const { height } = chosen(), next = labels.map(({ labelHeight, ...l }) => l), n = losing(next, { ...size, height }); remember("the same height for all"); size = { ...size, height }; labels = next; if (editing < 0) mine = mine && mine.width !== size.width ? { ...mine, height } : null; usualMine = null; if (before) before.sized = true; session++; render(); preview(); offer(`All labels are ${height} mm high now. Their widths are as before.${lose(n)}`); document.querySelector("[name=made]:checked").focus({ preventScroll: true });
});
function sizes(on) { const was = !$("size-panel").hidden; $("size-panel").hidden = !on; $("size").setAttribute("aria-expanded", on); if (was && !on && $("size-wrong").textContent) leaveSize(); /* nothing wrong stays where it is not seen */ if (on && !was) showSize(); }
$("size").addEventListener("click", (e) => { sizes($("size-panel").hidden); if (!$("size-panel").hidden) document.querySelector("[name=made]:checked").focus({ focusVisible: e.detail === 0 }); });
document.addEventListener("pointerdown", (e) => { if (!wide.matches && !$("size-panel").hidden && !e.target.closest("#own-size")) sizes(false); });
$("own-size").addEventListener("focusout", (e) => { if (!wide.matches && e.relatedTarget && !e.relatedTarget.closest("#own-size")) sizes(false); });
$("own-size").addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("size-panel").hidden) { e.stopPropagation(); sizes(false); $("size").focus(); } });
const sizeFaults = {}, sizeWas = {}; // sizeWas = what stood in the field before it was typed in
for (const k of ["height", "width", "margin"]) { const own = $(`own-${k}`); own.addEventListener("input", () => { if (!(k in sizeWas)) sizeWas[k] = k === "margin" ? size.margin : chosen()[k]; }); own.addEventListener("change", () => { delete sizeWas[k]; }); }
function sizeWrong(k, text) { sizeFaults[k] = text; $(`own-${k}`).setAttribute("aria-invalid", text !== ""); const all = Object.values(sizeFaults).filter(Boolean).join(" "); if ($("size-wrong").textContent !== all) $("size-wrong").textContent = all; tally(); }
for (const [k, r] of [["height", HEIGHT], ["width", WIDTH]]) {
  const own = $(`own-${k}`); own.min = r.min; own.max = r.max;
  own.addEventListener("input", () => { made = { kind: madeFor(), at: spot(), other: made?.at === spot() && made.other, had: made?.at === spot() ? made.had : undefined }; const ok = !checkSize({ ...size, [k]: +own.value }).length; sizeWrong(k, ok ? "" : `The ${k === "width" ? $("own-width-name").textContent.toLowerCase() : k} must be from ${r.min} to ${r.max} mm.`); if (ok) setOwn({ [k]: +own.value }, k); else if (chosen()[k] !== sizeWas[k]) setOwn({ [k]: sizeWas[k] }, k); });
}
$("own-margin").min = MARGIN.min; $("own-margin").max = MARGIN.max;
$("own-margin").addEventListener("input", () => { const v = +$("own-margin").value, ok = !checkSize({ ...size, margin: v }).length; sizeWrong("margin", ok ? "" : `The margin must be from ${MARGIN.min} to ${MARGIN.max} mm.`); if (ok) setSize({ margin: v > MARGIN.min ? v : undefined }, "margin"); else if (size.margin !== sizeWas.margin) setSize({ margin: sizeWas.margin }, "margin"); });
let fitting; // the label in the form, when it can be drawn
/** The buttons that make labels as short as what is on them. In the text of the list there is no single label. */
function tight(spec = fitting) { fitting = spec; const listed = !$("paste").hidden, bin = madeFor() === "grid"; $("fit").hidden = listed || bin; $("fit").disabled = !spec; $("fit-all").hidden = bin || sample || (labels.length < 2 && !listed); }
$("fit").addEventListener("click", () => { const w = shortest(toItem(fitting, size.realSize), chosen().height, size.margin); if (!w) return say("It does not fit whole on any length."); if (w === chosen().width) return say(`${w} mm is the shortest already.`); setOwn({ width: w }); });
$("fit-all").addEventListener("click", () => {
  let n = 0; const next = labels.map((l) => { const w = shortest(toItem(l, size.realSize), sizeOf(l, size).height, size.margin); if (!w || w === sizeOf(l, size).width) return l; n++; const { labelWidth, ...rest } = l; return w === size.width ? rest : { ...rest, labelWidth: w }; });
  if (!n) return say("They are as short as they can be."); if (before) before.sized = true; session++; change(next, "the shortest labels", `${count(n)} changed.`, offer); if (editing >= 0) mine = sizeOf(labels[editing], size); if (!$("paste").hidden) box(); else preview();
});
$("width").addEventListener("change", () => setOwn({ width: +$("width").value })); $("tape").addEventListener("change", () => {
  if ($("tape").value === "other") { made = { kind: "tape", at: spot(), other: true }; showSize(); $("own-height").focus(); return $("own-height").select(); }
  if (made) { delete made.had; delete made.other; } setOwn({ height: +$("tape").value });
});
for (const b of document.querySelectorAll("[name=made]")) b.addEventListener("change", () => { // only what does not go with the new use changes
  const { width, height: high } = chosen(), had = made?.at === spot() ? made.had : undefined, height = had ?? high, kind = b.value, next = kind === "grid" ? { width: BINS.includes(width) ? width : LABEL.width, height: 11 } : kind === "tape" ? { width, height: Object.values(TAPES).includes(height) ? height : TAPES[12] } : { width, height };
  if (kind === "grid" && size.margin && (!$("paste").hidden || !labels.length || sample)) next.margin = undefined; // the bin is the frame
  leaveSize(); made = { kind, at: spot(), ...(kind === "tape" && next.height !== height ? { had: height } : {}) }; /* had: the height before, for who only passes by with the arrow keys */ if (next.width !== width || next.height !== high || "margin" in next) setOwn(next); else { showSize(); preview(); }
});
function showClip() { const usual = usualClip(size.clip); $("clip-now").textContent = usual ? "standard" : "changed"; $("clip-reset").hidden = usual && $("clip-wrong").textContent === ""; }
const CLIP_NAMES = { thickness: "Thickness", grooveDepth: "Groove depth", grooveHeight: "Groove height", grooveFromBack: "Groove to back" };
/** Fields for the edge that clicks into the bin. A wrong set is named, and the last correct one stays in use. */
function clipFields() {
  $("clip-fields").replaceChildren(...Object.entries(CLIP_NAMES).map(([k, name], i) => el("label", {}, el("span", { class: "name" }, el("b", {}, LETTER[i]), ` ${name}`),
    el("input", { id: `clip-${k}`, type: "number", inputmode: "decimal", step: "any", min: CLIP_KEYS[k].min, max: CLIP_KEYS[k].max, value: size.clip[k], "aria-describedby": "clip-wrong" }))));
  $("clip-wrong").textContent = ""; $("clip-drawing").replaceChildren(clipDrawing(size.clip));
}
$("clip-fields").addEventListener("input", () => {
  const clip = Object.fromEntries(Object.keys(CLIP).map((k) => [k, $(`clip-${k}`).value === "" ? NaN : +$(`clip-${k}`).value])), bad = checkSize({ ...size, clip });
  for (const k of Object.keys(CLIP)) $(`clip-${k}`).setAttribute("aria-invalid", bad.some(([b]) => b === k));
  $("clip-wrong").textContent = bad.length ? `${CLIP_NAMES[bad[0][0]]} ${bad[0][1]}. The files keep the last correct clip.` : "";
  if (bad.length) showSize(); else { setSize({ clip }, "clip"); $("clip-drawing").replaceChildren(clipDrawing(clip)); }
});
$("clip-reset").addEventListener("click", () => { setSize({ clip: { ...CLIP } }); clipFields(); showSize(); $("clip-thickness").focus(); });

// ---------- the files
let making = false;
let how = { use: "3d", file: "3mf", firm: false, page: /^America/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) && /-(US|CA|MX)\b/i.test(navigator.language) ? "Letter" : "A4", gap: "0", cuts: true, bed: "180", space: "3", maker: "ptouch", dpi: "300" }; // how the labels were printed the last time
const FREE = { gap: [0, 50, "The space"], space: [0.5, 50, "The space"], bed: [...BED.width, "The plate"], dpi: [100, 1200, "The resolution"] }, inFree = (k, v) => (k === "bed" ? /^[\d.]+(x[\d.]+)?$/.test(v) && bedSize(v).every((n, i) => n >= Object.values(BED)[i][0] && n <= Object.values(BED)[i][1]) : v !== "") && (k === "bed" || (+v >= FREE[k][0] && +v <= FREE[k][1] && (k !== "dpi" || Number.isInteger(+v)))); // settings that take any number
const dpi = () => (how.maker === "other" ? +how.dpi : DPI[how.maker]);
const DPI = { ptouch: 180, ql: 300, manager: 180, writer: 300, niimbot: 203, phomemo: 203, other: 300 }, TAPE = ["ptouch", "manager"]; // these print on tape of 12 mm, and not on its edges
const HOW = { use: ["3d", "paper", "tape"], file: ["3mf", "stl"], firm: [true, false], cuts: [true, false], page: Object.keys(PAGES), gap: [...$("gap").options].map((o) => o.value), bed: Object.keys(BEDS), space: [...$("space").options].map((o) => o.value), maker: Object.keys(DPI) };
try { const kept = JSON.parse(localStorage.getItem(`${STORE}-export`)) ?? {}; for (const [k, list] of Object.entries(HOW)) if (list.includes(kept[k]) && kept[k] !== (k === "maker" ? "" : "other")) how[k] = kept[k]; for (const k of Object.keys(FREE)) if (typeof kept[k] === "string" && inFree(k, kept[k])) how[k] = kept[k]; } catch { /* as it is */ }
const name = (end) => `normtag-${sample ? "examples" : "labels"}${end}`, some = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** The label as it is printed in 3D: with the firmer hold it is a little higher. */
const solid = (spec) => { const s = sizeOf(spec, size), l = draw(spec); return how.firm && s.height === 11 ? { ...drawLabel(toItem(spec, size.realSize), 11.15, s.width, size.margin), clip: size.clip } : l; };
/** The label for a label maker: the squares of a code are whole dots there. */
const dotted = (spec) => { const { width, height } = sizeOf(spec, size); return spec.code ? drawLabel({ ...toItem(spec, size.realSize), dot: 25.4 / dpi() }, height, width, size.margin) : draw(spec); };
/** Where each label lies, page by page or plate by plate: only with the sizes, nothing is drawn yet. */
function laid(list) {
  const all = list.map((spec) => { const { width, height } = sizeOf(spec, size); return { spec, width, height: how.use === "3d" && how.firm && height === 11 ? 11.15 : height }; });
  return how.use === "paper" ? sheets(all, how.page, +how.gap) : how.use === "3d" ? arrange(all, +how.space, how.bed) : [];
}
const plates = (list) => laid(list).length;
/** Every label as often as it is wanted. A label maker asks for that itself. */
const copied = (list) => (how.use === "tape" ? list : list.flatMap((l) => Array(l.copies ?? 1).fill(l)));
/** For each format: its name on the button, how many parts it has, how it is made, how the file is called and what comes next. */
const FORMATS = {
  "3mf": { button: "3MF", parts: (list) => some(plates(list), "plate"), make: (list) => make3mf(list.map(solid), +how.space, how.bed), file: (list) => name(plates(list) > 1 ? `-${plates(list)}-plates.zip` : ".3mf"),
    next: (list) => `${plates(list) > 1 ? "Unzip it, then open each plate" : "Open it"} in Bambu Studio or OrcaSlicer. Filament 1 is the label, filament 2 the writing.${how.bed === "180" ? " On a small printer, press Arrange." : ""}` },
  stl: { button: "STL", parts: (list) => some(plates(list), "plate"), make: (list) => makeStl(list.map(solid), +how.space, how.bed), file: (list) => name(plates(list) > 1 ? `-stl-${plates(list)}-plates.zip` : "-stl.zip"), next: () => "Unzip it and load both files together, as one object with two parts." },
  paper: { button: "PDF", parts: (list) => some(laid(list).length, "page"), make: (list) => makePdf(list.map(draw), how.page, +how.gap, how.cuts), file: () => name(`-${how.page}.pdf`), next: () => 'Print it at 100 %, not "fit to page".' },
  tape: { button: "PNG", parts: () => "", make: (list) => makePng(list.map(dotted), dpi()), file: (list) => (list.length > 1 ? name(`-${dpi()}dpi.zip`) : `${plainName(draw(list[0]).label)}.png`), next: (list) => `${list.length > 1 ? "Unzip it, then open the pictures" : "Open it"} in the program of your label maker.` },
};
const format = () => FORMATS[how.use === "3d" ? how.file : how.use];
/** The list as it stands in the box, unless a line there is wrong. */
function ready() {
  if (later) typed(); const bad = !$("paste").hidden && $("source").getAttribute("aria-invalid") === "true"; if (bad) say("No file was made: your list has a mistake. It is named under the box."); return !bad;
}
async function save(list) {
  if (making) return; making = true; const f = format(), file = f.file(list), next = f.next(list); say("Making the file…"); clearTimeout(toastTimer); // it stays until the file is there. The name is that of now: the settings can change meanwhile
  try {
    await new Promise((next) => setTimeout(next, 40)); // so that the message is seen
    const blob = await f.make(list), a = el("a", { download: file }); a.href = URL.createObjectURL(blob); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    say(`Saved ${a.download}. ${next} `, el("a", { href: "#printing" }, "How to print"));
  } catch (e) { console.error(e); say("The file could not be made. Please try a recent version of your browser."); } finally { making = false; if ($("export").open) counted(); }
}
$("get").addEventListener("click", (e) => { if (ready()) choose(null, e.detail === 0); });

// ---------- the export window: how to print, and which labels
const ticks = () => [...$("export-rows").querySelectorAll("input[type=checkbox]")], chosenRows = () => { const all = ticks(); return labels.filter((_, i) => all[i]?.checked); }, taken = () => copied(chosenRows());
function counted() {
  if (!special) { const all = ticks(); unticked = new Set(labels.filter((l, i) => all[i] && !all[i].checked)); } // kept at once: the browser tells late that a window was closed
  const all = ticks().length, list = taken(), n = chosenRows().length, f = format(), parts = n ? f.parts(list) : ""; $("export-all").checked = n === all; $("export-all").indeterminate = n > 0 && n < all;
  $("export-count").textContent = !n ? "Choose at least one label." : `${n === all ? count(n) : `${n} of ${count(all)}`}${list.length > n ? `, ${list.length} with copies` : ""}${parts ? `, ${parts}` : ""}`; $("export-get").disabled = !n || making; $("export-get").textContent = making ? "Making the file…" : `Download ${f.button}`; const usual = chosenRows().some((l) => sizeOf(l, size).height === 11); $("firm").disabled = n > 0 && !usual; $("firm-note").textContent = $("firm").disabled ? "Only for labels of 11 mm: none is chosen." : "Labels of 11 mm become 11.15 mm high. For labels that sit loose.";
  $("export").classList.toggle("no-copies", how.use === "tape"); const small = how.use === "3d" ? chosenRows().filter((l) => draw(l).letters < 4.95).length : 0; $("small-note").hidden = !small; $("small-note").textContent = `${count(small)} ${small === 1 ? "has" : "have"} letters below 5 mm. A nozzle of 0.4 mm does not print them cleanly.`;
  const fine = how.use === "3d" ? chosenRows().filter((l) => draw(l).code?.unit < UNIT.solid - 1e-6).length : 0; const none = chosenRows().filter((l) => codeless(draw(l))).length; $("code-note").hidden = !fine && !none; $("code-note").textContent = `${none ? `${count(none)} ${none === 1 ? "has" : "have"} no room for the code: it is left out. ` : ""}${!fine ? "" : `${count(fine)} ${fine === 1 ? "has a code" : "have codes"} too fine for a nozzle of 0.4 mm. Print ${fine === 1 ? "it" : "them"} on paper or with a label maker, or make the label larger.`}`;
  const high = list.filter((l) => { const h = sizeOf(l, size).height; return h > 9 && !Object.values(TAPES).includes(h); }).length; /* those for wider tape are meant to be higher */ $("tape-note").hidden = !high || !TAPE.includes(how.maker); $("tape-high").textContent = high === n ? "These labels are higher." : `${high} of these labels ${high === 1 ? "is" : "are"} higher.`; leaves();
}
let leaf = 0; // the page or the plate in the preview
function leaves() {
  const paper = how.use === "paper", all = laid(taken()), word = paper ? "Page" : "Plate"; $("leaf").hidden = how.use === "tape"; if ($("leaf").hidden) return; leaf = Math.max(0, Math.min(leaf, all.length - 1));
  const now = `${word} ${leaf + 1} of ${Math.max(1, all.length)}`, items = (all[leaf] ?? []).map(({ label, at }) => ({ label: paper ? draw(label.spec) : solid(label.spec), at }));
  $("leaf-view").replaceChildren(printout(items, paper ? PAGES[how.page] : bedSize(how.bed), { name: `${now}, ${count(items.length)}`, ...(paper ? { rule: RULE, cuts: how.cuts, number: all.length > 1 ? `${leaf + 1} / ${all.length}` : "" } : {}) }));
  $("leaf-now").textContent = now; $("leaf-note").hidden = paper; $("leaf-note").textContent = `Seen from the front. On the plate the writing lies face down.${how.bed === "180" ? "" : " The back stays free for the purge tower."}`; for (const [id, off] of [["leaf-back", leaf === 0], ["leaf-next", leaf >= all.length - 1]]) { $(id).hidden = all.length < 2; $(id).setAttribute("aria-disabled", off); }
}
for (const [id, step] of [["leaf-back", -1], ["leaf-next", 1]]) $(id).addEventListener("click", () => { leaf += step; leaves(); });
/** Shows what belongs to the way of printing, and keeps it for the next time. */
function showHow() {
  for (const b of document.querySelectorAll("[name=use]")) b.checked = b.value === how.use; for (const d of document.querySelectorAll("[data-use]")) d.hidden = d.dataset.use !== how.use;
  for (const k of ["file", "page", "maker"]) $(k).value = how[k]; for (const k of ["firm", "cuts"]) $(k).checked = how[k];
  for (const k of ["gap", "bed", "space"]) { const own = typed3 === k || ![...$(k).options].some((o) => o.value === how[k]); $(k).value = own ? "other" : how[k]; $(`${k}-own`).parentElement.hidden = !own; } $("dpi-own").parentElement.hidden = how.maker !== "other";
  for (const f of $("export").querySelectorAll(".unit input")) { const k = f.id.slice(0, -4), v = k === "bed-" || k === "bed" ? "bed" : k; if (v !== "bed") [f.min, f.max] = FREE[v]; if (document.activeElement !== f) { f.value = held(f); f.removeAttribute("aria-invalid"); } }
  $("cuts-note").hidden = how.cuts || +how.gap > 0; counted();
}
const freeOf = (id) => (id === "bed-deep" ? "bed" : id.endsWith("-own") && Object.hasOwn(FREE, id.slice(0, -4)) ? id.slice(0, -4) : ""), held = (f) => (freeOf(f.id) === "bed" ? bedSize(how.bed)[+(f.id === "bed-deep")] : how[freeOf(f.id)]);
let typed3 = ""; // the setting whose own value is typed in
const keepHow = () => { try { localStorage.setItem(`${STORE}-export`, JSON.stringify(how)); } catch { /* only for this visit */ } };
$("export").addEventListener("change", (e) => {
  const k = e.target.name || e.target.id, f = freeOf(k); if (f) { if ($("how-wrong").textContent) { for (const i of e.target.parentElement.querySelectorAll("input")) { i.value = held(i); i.removeAttribute("aria-invalid"); } $("how-wrong").textContent += ` It is ${how[f].replace("x", " x ")} again.`; } return; } // a wrong number goes back to the last right one, and that is said
  if (!Object.hasOwn(HOW, k)) return; $("how-wrong").textContent = ""; const own = e.target.value === "other"; typed3 = own ? k : typed3 === k ? "" : typed3;
  if (!own || k === "maker") how = { ...how, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }; if (k === "use") leaf = 0; keepHow(); showHow(); if (own) { const f = $(`${k === "maker" ? "dpi" : k}-own`); f.focus(); f.select(); }
});
$("export").addEventListener("input", (e) => {
  const k = freeOf(e.target.id); if (!k) return; const [min, max, what] = FREE[k], v = k === "bed" ? `${+$("bed-own").value}x${+$("bed-deep").value}`.replace(/^(.+)x\1$/, "$1") : e.target.value, ok = inFree(k, v), [least, most] = k === "bed" ? BED[e.target.id === "bed-deep" ? "depth" : "width"] : [min, max]; e.target.setAttribute("aria-invalid", !(e.target.value !== "" && +e.target.value >= least && +e.target.value <= most) || (k !== "bed" && !ok)); e.target.parentElement.after($("how-wrong"));
  $("how-wrong").textContent = ok ? "" : k === "bed" ? `The plate must be ${BED.width.join(" to ")} mm wide and ${BED.depth.join(" to ")} mm deep.` : `${what} must be ${k === "dpi" ? "a whole number " : ""}from ${min} to ${max}${k === "dpi" ? " dpi" : " mm"}.`; if (ok) { how = { ...how, [k]: k === "bed" ? v : String(+v) }; keepHow(); $("cuts-note").hidden = how.cuts || +how.gap > 0; counted(); }
});
$("copies-all").addEventListener("change", (e) => {
  const v = e.target.value, n = +v; e.target.value = ""; if (v === "") return; if (!(Number.isInteger(n) && n >= 1 && n <= 99)) return void ($("copies-wrong").textContent = "Copies: a whole number from 1 to 99."); $("copies-wrong").textContent = "";
  const on = ticks().map((t) => t.checked); if (!on.includes(true)) return; if (labels.every((l, i) => !on[i] || (l.copies ?? 1) === n)) return tell(`${n} of each ticked label already.`); remember("the number of copies"); labels = labels.map((l, i) => { const { copies, ...rest } = l; return !on[i] || (copies ?? 1) === n ? l : n > 1 ? { ...rest, copies: n } : rest; }); render(); listed((_, i) => on[i]); tell(`${n} of each ticked label.`);
});
$("tape-fit").addEventListener("click", (e) => {
  const on = ticks().map((t) => t.checked); stop(); remember("9 mm high for all"); size = { ...size, height: 9 }; labels = labels.map(({ labelHeight, ...l }) => l); mine = usualMine = null; session++; render(); preview();
  listed((_, i) => on[i]); $("export-get").focus({ focusVisible: e.detail === 0 }); tell("All labels are 9 mm high now.");
});
let unticked = new Set(); // labels without a tick the last time
/** only = these alone are ticked, for this time. */
let special = false;
function choose(only, keys) { // keys = opened with the keyboard: the focus must be seen
  $("copies-wrong").textContent = $("how-wrong").textContent = $("copies-all").value = ""; typed3 = ""; leaf = 0;   special = Boolean(only); const found = only ? labels.map((l) => only.includes(l)) : $("find").value && !sample ? [...$("labels").children].map((li) => !li.hidden) : null;
  listed((spec, i) => (found ? found[i] : !unticked.has(spec))); if (!usualClip(size.clip)) $("clip").open = true; showHow(); $("export").showModal(); document.querySelector(".export-list").scrollTop = 0; $("export-get").focus({ focusVisible: keys });
}
function listed(ticked) {
  $("export-sorting").hidden = $("sorting").hidden; $("export-rows").replaceChildren(...labels.map((spec, i) => {
    const l = draw(spec), what = describe(spec, size.realSize), on = ticked(spec, i), sides = `${l.width}\u00a0x\u00a0${l.height}\u00a0mm`;
    return el("tr", {}, el("td", {}, el("input", { type: "checkbox", ...(on ? { checked: "" } : {}), "aria-label": `${l.label}, ${what}, ${sides}` })), el("td", {}, picture(l)), el("td", {}, el("b", {}, l.label), ` ${what}`, el("span", { class: "comma" }, ", "), el("span", { class: "size" }, sides), ...(missing(l).length ? [el("em", {}, missing(l).join(", "))] : [])), el("td", { class: "copies" }, el("input", { type: "number", inputmode: "numeric", min: 1, max: 99, step: 1, value: spec.copies ?? 1, "data-at": i, "aria-label": `Copies of ${l.label}, ${what}, ${sides}`, "aria-describedby": "copies-wrong" })));
  }));
  counted();
}
/** The same order as the list on the page: it also says where each label lies on the page or the plate. */
dropdown($("export-sort"), $("export-orders"), (b) => { const all = ticks(), off = new Set(labels.filter((_, i) => !all[i].checked)); sort(b.dataset.by); leaf = 0; listed((spec) => !off.has(spec)); document.querySelector(".export-list").scrollTop = 0; });
$("export-all").addEventListener("change", (e) => { for (const t of ticks()) t.checked = e.target.checked; counted(); });
$("export-rows").addEventListener("change", (e) => { if (e.target.type === "number") { const n = labels[e.target.dataset.at].copies ?? 1; if (e.target.getAttribute("aria-invalid") === "true") $("copies-wrong").textContent = `Copies: 1 to 99. It is ${n} again.`; e.target.value = n; e.target.removeAttribute("aria-invalid"); } counted(); }); // a wrong number goes back to the last right one, and that is said
$("export-rows").addEventListener("input", (e) => {
  if (e.target.type !== "number") return; const i = +e.target.dataset.at, n = +e.target.value, ok = Number.isInteger(n) && n >= 1 && n <= 99; e.target.setAttribute("aria-invalid", !ok); $("copies-wrong").textContent = ok ? "" : "Copies: a whole number from 1 to 99."; if (!ok) return;
  remember("the number of copies", `copies ${i}`); const { copies, ...l } = labels[i]; labels = labels.with(i, n > 1 ? { ...l, copies: n } : l); render(); counted();
});
$("export-rows").addEventListener("click", (e) => { if (!e.target.closest("input, .copies")) e.target.closest("tr")?.querySelector("input").click(); }); // anywhere on the row
for (const id of ["export-close", "export-cancel"]) $(id).addEventListener("click", () => $("export").close());
$("export").addEventListener("click", (e) => { if (e.target === $("export")) $("export").close(); }); // beside the window
$("export-get").addEventListener("click", () => { const list = taken(); $("export").close(); save(list); });

// ---------- help: a window with its own address, so that Back closes it
function info() {
  const box = $("info"), at = location.hash; if (at !== "#info" && at !== "#printing") return box.close();
  if (!box.open) box.showModal(); if (at === "#printing") $("printing").scrollIntoView(); else box.scrollTop = 0;
}
addEventListener("hashchange", info); $("info-close").addEventListener("click", () => $("info").close());
$("info").addEventListener("click", (e) => { if (e.target === $("info")) $("info").close(); }); // beside the window
$("info").addEventListener("close", () => { $("more").focus({ preventScroll: true }); if (/^#(info|printing)$/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search); });

// ---------- the lines between the parts of the page. In a narrower window the preview stands above the list, with one line between them
const bench = document.querySelector("main"), stage = document.querySelector(".stage"), SMALL = 340, LEAST = 200, LIST = 190; // px: below SMALL the sizes stand beside the preview, LIST stays for the list
const wide = matchMedia("(min-width: 1241px) and (min-height: 501px)");
let view = 0, own = false; // width of the preview, and whether it was chosen by hand
const foot = () => stage.getBoundingClientRect().bottom;
function setView(w) {
  if (wide.matches) { view = w; bench.style.removeProperty("--view"); return bench.classList.remove("low", "beside"); } // three columns: it has its own
  view = w; bench.style.setProperty("--view", `${w}px`); bench.classList.toggle("low", w < SMALL);
  bench.classList.toggle("beside", stage.clientWidth - w - Math.max(32, Math.min(96, innerWidth * 0.05)) - 56 >= 190); // room for the notes at the right of the preview: under it they would push the list down
  $("split").setAttribute("aria-valuenow", Math.round((100 * stage.offsetHeight) / bench.offsetHeight));
}
/** Makes the preview as big as it takes to bring the line to y. */
function lineTo(y) {
  const box = document.querySelector(".view"), to = Math.min(y, bench.getBoundingClientRect().bottom - LIST);
  for (const [least, most] of [[SMALL - 1, 1600], [LEAST, SMALL - 1]]) {
    if (most < SMALL) setView(most); else if (view < SMALL && view) setView(SMALL);
    for (let i = 0; i < 5; i++) { const w = box.offsetWidth, off = to - foot(); if (Math.abs(off) < 1) break; setView(Math.max(least, Math.min(most, w + (off * w) / ($("live").offsetHeight + $("ruler").offsetHeight)))); }
    setView(Math.min(view || most, box.offsetWidth)); if (view >= SMALL) break;
  }
}
/** The usual size: the preview takes 30 % of the height. The welcome and long notes come on top of that, so that the preview does not move when they go. */
function usualView() {
  own = false; if (phone.matches || wide.matches) return; const at = bench.getBoundingClientRect(), more = $("own-size").offsetHeight + ($("intro").hidden ? 0 : $("intro").offsetHeight + parseFloat(getComputedStyle($("intro")).marginTop));
  const under = $("notes").getBoundingClientRect().top >= $("ruler").getBoundingClientRect().bottom && $("notes").offsetHeight; lineTo(at.top + at.height * 0.3 - 40 + more + (under || 0)); if (view < 300) setView(300); // smaller than that the labels in the list would be bigger
}
function keepView() { try { if (own) localStorage.setItem(`${STORE}-view`, view); else localStorage.removeItem(`${STORE}-view`); } catch { /* the usual size next time */ } }
$("split").addEventListener("pointerdown", (e) => {
  if (e.button) return; e.preventDefault(); const s = $("split"), off = foot() - e.clientY; s.focus({ focusVisible: false }); s.setPointerCapture(e.pointerId); s.classList.add("on");
  const move = (m) => { own = true; lineTo(m.clientY + off); }, end = () => { s.classList.remove("on"); s.removeEventListener("pointermove", move); keepView(); };
  s.addEventListener("pointermove", move); s.addEventListener("lostpointercapture", end, { once: true });
});
$("split").addEventListener("dblclick", () => { usualView(); keepView(); });
$("split").addEventListener("keydown", (e) => {
  const to = { ArrowUp: foot() - 24, ArrowDown: foot() + 24, Home: 0, End: 9999 }[e.key]; if (to === undefined && e.key !== "Enter") return;
  e.preventDefault(); if (to === undefined) usualView(); else { own = true; lineTo(to); } keepView();
});
const roomy = () => { if (!own) usualView(); else if (!phone.matches && foot() > bench.getBoundingClientRect().bottom - LIST) lineTo(Infinity); }; // a smaller window: the list keeps its room
/** Three columns: the lines beside the preview give the list and the form their width. The style keeps each of them readable. */
const COLUMNS = { list: ["split-list", 1], form: ["split-make", -1] }, root = document.documentElement; let asked3 = {};
try { asked3 = JSON.parse(localStorage.getItem(`${STORE}-columns`)) ?? {}; } catch { /* the usual widths */ }
const widthOf = (k) => document.querySelector(k === "list" ? ".list" : ".make").offsetWidth;
function setColumn(k, w) { if (w > 0) { root.style.setProperty(`--${k}`, `${Math.round(w)}px`); asked3[k] = Math.round(w); } else { root.style.removeProperty(`--${k}`); delete asked3[k]; } valued(); }
function valued() { if (wide.matches) for (const [k, [id]] of Object.entries(COLUMNS)) $(id).setAttribute("aria-valuenow", Math.round((100 * widthOf(k)) / bench.offsetWidth)); columns(); }
/** Keeps the width that is seen: a line drawn past the end does not come back late. */
function keepColumn(k) { if (asked3[k]) setColumn(k, widthOf(k)); try { if (Object.keys(asked3).length) localStorage.setItem(`${STORE}-columns`, JSON.stringify(asked3)); else localStorage.removeItem(`${STORE}-columns`); } catch { /* until the page is closed */ } }
for (const [k, [id, way]] of Object.entries(COLUMNS)) {
  const s = $(id);
  s.addEventListener("pointerdown", (e) => {
    if (e.button) return; e.preventDefault(); const from = e.clientX, had = widthOf(k); s.focus({ focusVisible: false }); s.setPointerCapture(e.pointerId); s.classList.add("on");
    const move = (m) => setColumn(k, Math.max(1, had + way * (m.clientX - from))); s.addEventListener("pointermove", move); s.addEventListener("lostpointercapture", () => { s.classList.remove("on"); s.removeEventListener("pointermove", move); keepColumn(k); }, { once: true });
  });
  s.addEventListener("dblclick", () => { setColumn(k); keepColumn(k); });
  s.addEventListener("keydown", (e) => {
    const to = { ArrowLeft: widthOf(k) - 24 * way, ArrowRight: widthOf(k) + 24 * way, Home: way > 0 ? 1 : 9999, End: way > 0 ? 9999 : 1, Enter: 0 }[e.key]; if (to === undefined) return;
    e.preventDefault(); setColumn(k, to); keepColumn(k);
  });
  if (asked3[k] > 0) setColumn(k, asked3[k]);
}
addEventListener("resize", valued); valued();
/** The order in the page follows the order on the screen: for the Tab key and for screen readers. */
function places() { const list = document.querySelector("section.list"), stage = document.querySelector(".stage"); if (wide.matches) stage.before(list); else $("split-make").after(list); if (phone.matches) stage.querySelector(".show").after($("own-size")); else if (wide.matches) $("intro").after($("own-size")); else stage.prepend($("own-size")); if (phone.matches) $("wrong").before($("notes")); else stage.querySelector(".show").append($("notes")); }
places(); phone.addEventListener("change", places);
wide.addEventListener("change", () => { places(); sizes(false); if (view) setView(view); roomy(); }); // from three columns to two and back
addEventListener("resize", roomy); try { view = +localStorage.getItem(`${STORE}-view`) || 0; own = view > 0; } catch { /* the usual size */ }

/** The same page in another tab changed the list: show that one, or the last tab to save would erase it. */
addEventListener("storage", (e) => {
  if (e.key === `${STORE}-order`) { readOrder(); if ($("export").open) $("export").close(); if (editing >= 0) showOrder(); else { hearing = true; try { render(); } finally { hearing = false; } } } // the list follows when it changed
  if (e.key !== STORE || e.newValue === null || behind) return; const now = readJson(e.newValue), n = now.labels.filter((l) => !check(l).length).length;
  if (now.errors.length) { behind = true; return say("Your list was changed by a newer version of this page. Reload this tab to go on."); }
  const text = writeJson(now.labels, now.size ?? size); // written the way this version writes it
  if (Date.now() - saved < 1000 && wrote.includes(text)) { // an older version of the page saves what it hears. If it was slow, that is the list from before the last change here
    if (text !== wrote.at(-1)) try { localStorage.setItem(STORE, wrote.at(-1)); } catch { /* the next change saves it */ } return;
  }
  if (Date.now() - saved < 3000 && n < labels.length && localStorage.getItem(`${STORE}-mark`) !== mark(e.newValue)) { // an answer to what this tab just saved: an older version of the page, in another tab, that does not know all of it
    try { localStorage.setItem(`${STORE}-before`, writeJson(labels, size)); } catch { /* full */ } return say("NormTag is open in another tab with an older version, and that tab cuts your list. Close or reload it, then change something here to save.");
  }
  if ($("export").open) $("export").close(); // its rows are those of the old list
  hearing = true; try { stop(); past.length = future.length = 0; lost = false; /* an older list must not replace the new one */ recall(); offerMine(); clipFields(); render(); preview(); } finally { hearing = false; } say("Your list was changed in another tab. This is the new one.");
});

for (const [spec, text] of [
  [{ type: "screw", thread: "M3", length: 40, head: "cap" }, "Cut at the zigzag: the number gives the real length."],
  [{ type: "nail", diameter: 2.5, length: 60 }, "With a point: a piece in the middle is left out."],
  [{ type: "screw", thread: "M4", length: 12, head: "button" }, "Only the tool hole, where the whole head has no room."],
  [{ type: "screw", thread: "M4", length: 20, head: "cap" }, "Lines, where the whole screw has no room: length and thickness, at real size."],
]) $("samples").append(el("figure", {}, picture({ ...drawLabel(toItem(spec), 11) }), el("figcaption", {}, text)));
showTools($("bits")); showTables($("sizes"), $("sources"));
fill(); lists(); ownFields(); clipFields(); render(); preview(); if (lost) say(`A longer list was found, with ${count(past[0].labels.length)}. Undo brings it back.`); if (!whole) say("A part of your saved list could not be read. This is what was left.");
if (guest) say("This is the list from the link. Undo brings your own list back.");
try { const text = localStorage.getItem(`${STORE}-text`); if (text && readJson(text).errors.length) { rough = { text, labels }; roughly(); } else if (text) leaveText(); } catch { /* nothing there */ } // text with a mistake from the last visit
const direct = location.hash === "#text"; if (direct) history.replaceState(null, "", location.pathname + location.search); if (direct || (!sample && labels.at(-1)?.type === "text")) plainWords(direct); // who comes for words, or made them last, starts with words
if (own) setView(view); roomy(); info(); fromLink();
$("broken").remove();
