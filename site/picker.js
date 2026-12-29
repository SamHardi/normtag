// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// A drop-down list with a drawing at the right of every choice. A plain <select> cannot show drawings.
// The button behaves like a select: it has a value and sends "input" when the person picks something. A long list has a field to search in.
import { el } from "./draw.js";

const LONG = 8; // more choices than this: with a search field
const words = (s) => s.toLowerCase().split(/[^\p{L}\p{N}.]+/u).filter(Boolean);

/** button: the element to turn into a list. set(choices, value): choices = [{ value, name, note, also, icon() }, ...]. also = other words to find it by. search = false: typing jumps to the choice that starts so. With one choice there is nothing to choose: it is shown, and the button is disabled. */
export function picker(button, { search = true } = {}) {
  const label = button.getAttribute("aria-labelledby").split(" ")[0], list = el("ul", { role: "listbox", id: `${button.id}-list`, "aria-labelledby": label }), none = el("p", { class: "none", role: "status" });
  const find = el("input", { type: "text", class: "find", placeholder: "Search", "aria-label": "Search", role: "combobox", "aria-autocomplete": "list", "aria-expanded": "true", "aria-controls": list.id, autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
  const box = el("div", { class: "options", hidden: "" }, find, list, none); let choices = [], at = -1, typed = "", timer;
  button.type = "button"; button.classList.add("picker"); button.after(box);
  for (const [k, v] of Object.entries({ role: "combobox", "aria-haspopup": "listbox", "aria-expanded": "false", "aria-controls": list.id })) button.setAttribute(k, v);
  document.getElementById(label).addEventListener("click", (e) => { e.preventDefault(); if (!button.disabled) button.focus(); }); // as the name of a select does
  const inside = (c) => [el("span", { class: "name" }, c.name, ...(c.note ? [el("small", {}, c.note)] : [])), ...(c.icon ? [c.icon()] : [])];
  const open = () => !box.hidden, now = () => choices.findIndex((c) => c.value === button.value), seen = () => choices.map((_, i) => i).filter((i) => !list.children[i].hidden);
  function mark(i) {
    at = i; [...list.children].forEach((li, n) => li.classList.toggle("at", n === i));
    for (const e of [button, find]) if (i >= 0) e.setAttribute("aria-activedescendant", `${list.id}-${i}`); else e.removeAttribute("aria-activedescendant");
    const li = list.children[i]; if (!li) return; const a = li.getBoundingClientRect(), b = list.getBoundingClientRect(); if (a.top < b.top) list.scrollTop -= b.top - a.top + 6; else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom + 6; // only the list: the form stays where it is
  }
  /** Every word that was typed must be the start of a word of the choice. */
  function filter() {
    const asked = words(find.value); list.classList.toggle("found", asked.length > 0); choices.forEach((c, i) => { const has = words(`${c.name} ${c.note ?? ""} ${c.also ?? ""}`); list.children[i].hidden = !asked.every((w) => has.some((h) => h.startsWith(w))); });
    const l = seen(); none.textContent = l.length ? "" : "Nothing found. Another head or size may have it."; mark(asked.length || !l.includes(now()) ? l.find((i) => !choices[i].off) ?? -1 : now());
  }
  function toggle(on, text = "") {
    if (on === open()) return; const back = box.contains(document.activeElement); box.hidden = !on; button.setAttribute("aria-expanded", on);
    if (!on) { if (back) button.focus({ preventScroll: true }); return mark(-1); }
    find.hidden = !search || choices.length <= LONG; find.value = ""; filter(); // measured with all its choices
    const p = button.getBoundingClientRect(), all = (button.closest("form") ?? document.body).getBoundingClientRect(), room = button.closest(".fields")?.getBoundingClientRect(), foot = button.closest("form")?.querySelector(".go")?.getBoundingClientRect().top ?? innerHeight, below = Math.min(innerHeight, foot) - p.bottom, above = p.top - Math.max(0, room?.top ?? 0), high = Math.min(360, list.scrollHeight + (find.hidden ? 0 : 52)) + 12, up = below < Math.min(high, 220) && above > below; // the fields scroll between the top of the form and its button
    box.classList.toggle("up", up); box.style.maxHeight = `${Math.min(360, Math.max(140, (up ? above : below) - 12))}px`; box.classList.toggle("right", p.left - all.left > all.width / 3); box.style.minHeight = ""; if (up && !find.hidden) box.style.minHeight = `${box.offsetHeight}px`; /* the field stays where it is while the list gets shorter */ find.value = text; filter(); if (!text && at >= 0) { const li = list.children[at]; list.scrollTop = li.offsetTop - (list.clientHeight - li.offsetHeight) / 2; } // what is chosen stands in the middle: there is more above and below
    if (!find.hidden && (text || matchMedia("(hover: hover)").matches)) find.focus({ preventScroll: true }); // on a phone the keyboard would hide the list: a tap on the field opens it
  }
  function show() { const c = choices[now()]; button.replaceChildren(...(c ? inside(c) : [])); [...list.children].forEach((li, n) => li.setAttribute("aria-selected", choices[n].value === button.value)); }
  function take(i) { const c = choices[i]; if (!c || (c.off && c.value !== button.value)) return; toggle(false); if (c.value === button.value) return; button.value = c.value; show(); button.dispatchEvent(new Event("input", { bubbles: true })); }
  button.addEventListener("click", () => { button.focus(); toggle(!open()); }); // Safari does not focus a clicked button
  for (const e of [button, box]) e.addEventListener("focusout", (f) => { if (open() && f.relatedTarget !== button && !box.contains(f.relatedTarget)) toggle(false); });
  document.addEventListener("pointerdown", (e) => { if (open() && !button.contains(e.target) && !box.contains(e.target)) toggle(false); });
  for (const kind of ["pointerdown", "mousedown"]) box.addEventListener(kind, (e) => { if (e.target !== find) e.preventDefault(); }); // the focus stays where it is
  button.addEventListener("mousedown", (e) => { if (open()) e.preventDefault(); }); // or the list would close here and open again with the click
  for (const kind of ["input", "change"]) find.addEventListener(kind, (e) => { e.stopPropagation(); if (kind === "input") filter(); }); // it is not a field of the form
  list.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) take([...list.children].indexOf(li)); });
  list.addEventListener("pointermove", (e) => { const li = e.target.closest("li"), i = [...list.children].indexOf(li); if (li && i !== at && !choices[i].off) mark(i); });
  function key(e) {
    if (button.disabled) return;
    const inField = e.target === find, l = seen().filter((i) => !choices[i].off), step = { ArrowDown: 1, ArrowUp: -1 }[e.key], one = /^\S$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey;
    if (e.isComposing) return e.stopPropagation();
    if (e.key === "Escape" && open()) { e.stopPropagation(); toggle(false); } else if (e.key === "Tab" && open()) return toggle(false); // the button has the focus again, from there it goes on
    else if (step || (!inField && ["Home", "End"].includes(e.key))) { if (!open()) toggle(true); else mark(step ? l[Math.min(l.length - 1, Math.max(0, l.indexOf(at) + step))] ?? -1 : l[e.key === "Home" ? 0 : l.length - 1]); }
    else if (e.key === "Enter" && open()) take(at); else if (e.key === " " && open() && !inField) take(at);
    else if (inField || !one) return;
    else if (search && choices.length > LONG) { if (open()) { find.value += e.key; find.focus({ preventScroll: true }); filter(); } else toggle(true, e.key); } // typing starts the search
    else { clearTimeout(timer); typed += e.key.toLowerCase(); timer = setTimeout(() => (typed = ""), 700); const i = choices.findIndex((c) => c.name.toLowerCase().startsWith(typed)); if (i < 0) return; toggle(true); mark(i); }
    e.preventDefault();
  }
  button.addEventListener("keydown", key); find.addEventListener("keydown", key);
  return (next, value) => { // off: a choice that is not possible now, it stays in the list
    choices = next; button.value = choices.some((c) => c.value === value) ? value : choices[0].value; button.disabled = choices.length < 2; if (button.disabled) toggle(false);
    list.replaceChildren(...choices.map((c, i) => el("li", { role: "option", id: `${list.id}-${i}`, "aria-label": [c.name, c.note, c.group].filter(Boolean).join(", "), ...(c.off ? { "aria-disabled": "true" } : {}), ...(c.group && c.group !== choices[i - 1]?.group ? { "data-group": c.group } : {}) }, ...inside(c)))); show(); if (open()) filter();
  };
}
