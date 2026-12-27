// NormTag, Copyright (C) 2026 SamHardi. AGPL-3.0-only, see LICENSE and NOTICE.md
// A drop-down list with a drawing at the right of every choice. A plain <select> cannot show drawings.
// The button behaves like a select: it has a value and sends "input" when the person picks something.
import { el } from "./draw.js";

/** button: the element to turn into a list. set(choices, value): choices = [{ value, name, note, icon() }, ...] */
export function picker(button) {
  const list = el("ul", { role: "listbox", id: `${button.id}-list`, class: "options", hidden: "" }); let choices = [], at = -1, typed = "", timer;
  button.type = "button"; button.classList.add("picker"); button.after(list); list.setAttribute("aria-labelledby", button.getAttribute("aria-labelledby").split(" ")[0]);
  for (const [k, v] of Object.entries({ role: "combobox", "aria-haspopup": "listbox", "aria-expanded": "false", "aria-controls": list.id })) button.setAttribute(k, v);
  const inside = (c) => [el("span", { class: "name" }, c.name, ...(c.note ? [el("small", {}, c.note)] : [])), c.icon()];
  const open = () => !list.hidden, now = () => choices.findIndex((c) => c.value === button.value);
  function mark(i) { at = i; [...list.children].forEach((li, n) => li.classList.toggle("at", n === i)); button.setAttribute("aria-activedescendant", `${list.id}-${i}`); list.children[i]?.scrollIntoView({ block: "nearest" }); }
  function toggle(on) { list.hidden = !on; button.setAttribute("aria-expanded", on); if (on) { const p = button.getBoundingClientRect(), all = (button.closest("form") ?? document.body).getBoundingClientRect(); const below = innerHeight - p.bottom, high = Math.min(340, list.scrollHeight) + 12, up = below < high && p.top > below; list.classList.toggle("up", up); list.style.maxHeight = `${Math.min(340, Math.max(140, (up ? p.top : below) - 12))}px`; list.classList.toggle("right", p.left - all.left > all.width / 3); mark(Math.max(0, now())); } else button.removeAttribute("aria-activedescendant"); }
  function show() { const c = choices[now()]; button.replaceChildren(...(c ? inside(c) : [])); [...list.children].forEach((li, n) => li.setAttribute("aria-selected", choices[n].value === button.value)); }
  function take(i) { const c = choices[i]; toggle(false); if (!c || c.value === button.value) return; button.value = c.value; show(); button.dispatchEvent(new Event("input", { bubbles: true })); }
  button.addEventListener("click", () => { button.focus(); toggle(!open()); }); // Safari does not focus a clicked button
  button.addEventListener("blur", () => toggle(false));
  document.addEventListener("pointerdown", (e) => { if (open() && !button.contains(e.target) && !list.contains(e.target)) toggle(false); });
  list.addEventListener("pointerdown", (e) => e.preventDefault()); // the button keeps the focus
  list.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) take([...list.children].indexOf(li)); });
  list.addEventListener("pointermove", (e) => { const li = e.target.closest("li"), i = [...list.children].indexOf(li); if (li && i !== at) mark(i); });
  button.addEventListener("keydown", (e) => {
    const last = choices.length - 1, step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.key === "Escape" && open()) { e.stopPropagation(); toggle(false); } else if (step || ["Home", "End"].includes(e.key)) { if (!open()) toggle(true); else mark(step ? Math.min(last, Math.max(0, at + step)) : e.key === "Home" ? 0 : last); }
    else if ((e.key === "Enter" || e.key === " ") && open()) take(at);
    else if (/^\S$/.test(e.key) && !e.metaKey && !e.ctrlKey) { clearTimeout(timer); typed += e.key.toLowerCase(); timer = setTimeout(() => (typed = ""), 700); const i = choices.findIndex((c) => c.name.toLowerCase().startsWith(typed)); if (i >= 0) { if (!open()) toggle(true); mark(i); } return; } else return;
    e.preventDefault();
  });
  return (next, value) => {
    choices = next; button.value = choices.some((c) => c.value === value) ? value : choices[0].value;
    list.replaceChildren(...choices.map((c, i) => el("li", { role: "option", id: `${list.id}-${i}` }, ...inside(c)))); show(); if (open()) mark(Math.max(0, now()));
  };
}
