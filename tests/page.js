// The page itself, used as a person does. It empties the list of the browser: run it on a local copy, never on a page with a list you want to keep.
// 1. npx serve site, or python3 -m http.server --directory site 8000   2. open the page, 1300 px wide or more   3. paste this file in the console. It answers with what failed.
(async () => {
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], wait = (ms = 60) => new Promise((r) => setTimeout(r, ms)), failed = [], errors = []; let done = 0;
  addEventListener("error", (e) => errors.push(`${e.message} ${e.filename.split("/").pop()}:${e.lineno}:${e.colno} after check ${done}`)); const ok = (what, is, want = true) => { done++; if (JSON.stringify(is) !== JSON.stringify(want)) failed.push(`${what}: ${JSON.stringify(is)}, not ${JSON.stringify(want)}`); };
  const names = () => all("#labels li b").map((b) => b.textContent), toast = () => ($("#toast").classList.contains("on") ? $("#toast").textContent : ""), title = () => $("#form-name").textContent, press = async (s) => { (typeof s === "string" ? $(s) : s).click(); await wait(); };
  const set = async (s, v) => { const e = $(s); e.value = v; for (const k of ["input", "change"]) e.dispatchEvent(new Event(k, { bubbles: true })); await wait(); }, key = async (k, on = document.activeElement) => { on.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })); await wait(); };
  const menu = async (name, what) => { await press(all("#labels li").find((l) => l.querySelector("b").textContent === name).querySelector(".icon")); await press(`#acts [data-do=${what}]`); }, openLabel = (name) => press(all("#labels li").find((l) => l.querySelector("b").textContent === name));
  const back = () => press("#toast .link"), list = async (text) => { location.hash = `list=${encodeURIComponent(text)}`; await wait(300); if (!$("#tab-build").closest("[hidden]")) await press("#tab-build"); }, thread = (t) => press(`[name=thread-chip][value=${t}]`);

  // a first visit
  if (!/example/.test($("#count").textContent)) { await press("#clear"); localStorage.clear(); return "The list is empty now. Reload the page and run this again."; }
  for (const type of ["screw", "nail", "nut", "washer", "text"]) { await press(`[name=type][value=${type}]`); await press("#add"); ok(`first ${type}`, $("#count").textContent, "1 label"); await press("#undo"); ok(`undo of the first ${type}`, $("#count").textContent, "10 examples"); }
  await press("[name=type][value=screw]"); await menu("M3x8", "double"); ok("a copy of an example", [names().length, /examples are gone/.test(toast())], [1, true]); await press("#cancel"); ok("cancel brings the examples back", $("#count").textContent, "10 examples");
  await menu("M3x8", "remove"); ok("remove says so", toast(), "M3x8 removed. Undo"); await back(); ok("and has a way back", names().length, 10);

  // own list
  await list("M3x8, 12, 16\nM4x20\nM5x10\nM4 nut\nM3 washer\n4x30 wood\nM2x6\nSpare parts"); ok("list", names().length, 10);
  await menu("M4x20", "double"); ok("copy", [names().filter((n) => n === "M4x20").length, title()], [2, "Edit M4x20"]); await press("#cancel"); ok("cancel takes the copy away", names().filter((n) => n === "M4x20").length, 1);
  await press("[name=type][value=nail]"); const nail = $("#what").textContent; await openLabel("M3x12"); await thread("M5"); ok("the list follows", names().includes("M5x12")); await press("#cancel"); ok("cancel", [names().includes("M3x12"), title(), $("#what").textContent], [true, "New label", nail]);
  await openLabel("M3x12"); await thread("M5"); await openLabel("M4x20"); ok("another label opened: the change is saved, and said", toast(), "M5x12 is saved. Undo"); await press("#cancel"); await press("#undo"); await press("#undo");
  await list("M3x8, 12\nM4x20"); await openLabel("M4x20"); await menu("M3x8", "remove"); ok("the open label stays open", [title(), names()], ["Edit M4x20", ["M3x12", "M4x20"]]); await thread("M5"); await press("#cancel"); ok("and Cancel still knows it", names(), ["M3x12", "M4x20"]);

  // search, sort
  await list("M3x8, 12, 16, 20\nM4x20\nM5x10\nM4 nut\nM3 washer\n4x30 wood\nM2x6\nSpare parts"); const find = async (t) => { await set("#find", t); return all("#labels li:not([hidden])").length; };
  ok("search", [await find("machine"), await find("20 mm"), await find("allen"), await find("wood"), await find("zzz")], [7, 2, 7, 1, 0]); await press("#find-clear"); ok("clear the search", all("#labels li:not([hidden])").length, 11);
  await find("M5x10"); ok("Clear all says how many", $("#clear").textContent, "Clear all 11"); await openLabel("M5x10"); await thread("M4"); await press("#add"); ok("a saved label can be seen", all("#labels li:not([hidden]) b").some((b) => b.textContent === "M4x10"));
  await press("#sort"); await press("#orders [data-by=length]"); await openLabel("M2x6"); await set("#length", "50"); $("#length").value = "50"; $("#length").dispatchEvent(new Event("input", { bubbles: true })); await wait(); await press("#add"); const long = names(); ok("sorted again after a change", long.indexOf("M2x50") > long.indexOf("M3x20"));
  await press("#sort"); await press("#orders [data-by=length]"); ok("the same again turns it round", names().indexOf("M2x50") < names().indexOf("M3x20")); await press("#undo"); ok("sorting is one step of Undo", $("#toast").textContent, "Undone: sorted by length.");
  await press("#clear"); ok("clear all", [toast(), $("#count").textContent], ["11 labels removed. Undo", "Your labels"]); await back(); ok("undo of clear all", names().length, 11);

  // sizes, text, what is on the label
  await press("#new"); await press("[name=made][value=free]"); await set("#own-width", "500"); ok("a wrong width cannot be added", $("#add").getAttribute("aria-disabled"), "true"); await press("[name=made][value=grid]"); await set("#width", "78"); ok("a right one can", $("#add").getAttribute("aria-disabled"), "false");
  const made = () => $("[name=made]:checked").value, now = () => $("#size-now").textContent, shown = () => all("#size-panel [data-made]").filter((d) => !d.hidden).length;
  await press("[name=made][value=grid]"); ok("bins in half units", all("#width option").map((o) => (+o.value + 6) / 42), [1, 1.5, 2, 2.5, 3, 3.5, 4]); if ($("#size-panel").hidden) await press("#size"); ok("the size in one line", [$("#size-panel").checkVisibility(), $("#size-for").textContent], [true, "Gridfinity, 2 units"]);
  await press("[name=made][value=tape]"); ok("for a label maker", [now(), shown()], ["78 x 9 mm", 2]); await set("#tape", "18"); await set("#own-width", "50"); ok("wide tape, own length", [now(), made()], ["50 x 18 mm", "tape"]);
  await press("[name=made][value=free]"); ok("other keeps the size", [now(), shown()], ["50 x 18 mm", 2]); await set("#own-height", "11"); await set("#own-width", "36"); ok("typing does not change the use", [now(), made()], ["36 x 11 mm", "free"]);
  await set("#own-width", "50"); await press("[name=made][value=grid]"); ok("back to a bin", [now(), shown()], ["36 x 11 mm", 1]);
  await press("[name=shows][value=text]"); await press("#new"); ok("a new label starts from new", [$("#width").value, $("[name=shows]:checked").value], ["36", "both"]);
  await set("#own-text", "Lid"); await press("#add"); ok("own text", [names().includes("Lid"), $("#own-text").value, $("#custom").checked], [true, "", false]);
  await set("#width", "78"); await press("#size-all"); ok("one size for all", toast(), "All labels are 78 x 11 mm now. Undo"); await back(); await press("#new"); ok("and back", $("#width").value, "36");
  await openLabel("M4x20"); const wider = all("#notes .link").find((b) => /label of/.test(b.textContent)); if (wider) { await press(wider); ok("a wider label in one press", $("#width").value !== "36"); } await press("#cancel");

  // the list as text
  const n = names().length; await press("#tab-paste"); await set("#source", "M3x8\nHere is the rest:\n{\"labels\": ["); await wait(300); ok("JSON without an end keeps the list", [names().length, /not complete/.test($("#read-count").textContent)], [n, true]);
  await press("#tab-build"); await wait(); ok("the text is kept, and said", /mistake/.test(toast())); await back(); ok("back to the text", /Here is the rest/.test($("#source").value)); await set("#source", "M3x8"); await wait(300); ok("mended", names(), ["M3x8"]); await press("#tab-build");

  // text with a mistake is never lost
  await press("#sort"); await press("#orders [data-by='']");
  await press("#tab-paste"); await set("#source", "M3x8\nM4x35\nM4x45 [labelWidth 5]"); await wait(300); ok("the line is named", /Line 3/.test($("#read-count").textContent)); await press("#tab-build"); await press("#add"); await press("#tab-paste"); ok("it stays when the list changes", /M4x35/.test($("#source").value)); await press("#undo"); ok("Undo takes the text back", /M4x35/.test($("#source").value), false); await back(); ok("and that can be undone", /M4x35/.test($("#source").value));
  ok("it is kept for the next visit", /M4x35/.test(localStorage.getItem("fastener-labels-text"))); await set("#source", "M3x8\nNuts, bolts\nM4x35\nM5x10"); await wait(300); ok("a comma in plain text", names(), ["M3x8", "Nuts, bolts", "M4x35", "M5x10"]); await press("#tab-build");
  await openLabel("M4x35"); await thread("M6"); await openLabel("M5x10"); const old = $("#toast .undo"); await thread("M6"); ok("an Undo in a message goes with the next change", document.contains(old), false); await press("#cancel"); await press("#undo"); await press("#undo");

  // the preview has the names of the form
  const rows = () => all("#facts div").map((d) => [...d.children].map((c) => c.textContent)), named = () => all("#build .name").filter((e) => e.checkVisibility()).map((e) => e.textContent.replace("Tool ", "").trim());
  for (const [part, want] of [["screw", ["Diameter", "Length", "Head", "Hole"]], ["nail", ["Diameter", "Length", "Head"]], ["nut", ["Diameter", "Across flats"]], ["washer", ["For screw", "Hole", "Outer diameter"]]]) { await press("#new"); await press(`[name=type][value=${part}]`); ok(`names of a ${part}`, [rows().map((r) => r[0]), want.filter((n) => named().includes(n)).length], [want, part === "nut" || part === "washer" ? 1 : want.length]); }
  await press("[name=type][value=screw]"); ok("what was chosen, and its size", rows().at(-1), ["Hole", "Hex socket", "2.5 mm"]);

  // a choice that cannot be drawn stays in its menu, but cannot be taken
  const greyed = () => all("#side-list [aria-disabled=true]").map((l) => l.getAttribute("aria-label")), sized = async (v) => { const t = document.querySelector("#thread"); t.value = v; t.dispatchEvent(new Event("input", { bubbles: true })); await wait(60); };
  await sized("M8"); ok("no room on this label", greyed(), ["Full shape, No room", "Head + lines, No room"]); const was = document.querySelector("#side").value; document.querySelector("#side-list [aria-disabled=true]").click(); ok("not taken", document.querySelector("#side").value, was); await sized("M3"); ok("room again", greyed(), []);

  // menus and windows
  const use = (v) => press(`[name=use][value="${v}"]`), got = []; const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) got.push(this.download); else click.call(this); }; // no file is saved in this test
  await press("#get"); ok("the export window", [$("#export").open, $("#export-count").textContent, $("#export-get").textContent], [true, "4 labels, 1 plate", "Download 3MF"]); await press("#export-rows input"); await press("#export-close"); await press("#get"); ok("it knows the ticks", $("#export-count").textContent, "3 of 4 labels, 1 plate"); ok("the preview has the ticked ones", document.querySelectorAll("#leaf-view g").length, 3); await press("#export-all"); await press("#export-all"); ok("nothing chosen", $("#export-get").disabled); await press("#export-all");
  await press("#export-rows input"); const lines = () => [...document.querySelectorAll("#export-rows b")].map((b) => b.textContent), off = lines()[0], first = lines(); await press("#export-sort"); await press("#export-orders [data-by=diameter]"); await press("#export-sort"); await press("#export-orders [data-by=diameter]"); ok("sorted in the window, and in the list", [lines().join() !== first.join(), lines().join() === names().join(), document.querySelectorAll("#export-rows input")[lines().indexOf(off)].checked, $("#export-count").textContent], [true, true, false, "3 of 4 labels, 1 plate"]); await press("#export-sort"); await press("#export-orders [data-by='']"); if (!$("#export-all").checked) await press("#export-all");
  const plate = () => $("#leaf-view svg").getAttribute("viewBox"), small = plate(); await set("#bed", "256"); ok("a larger plate", [small, plate()], ["-1 -1 182 182", "-1 -1 258 258"]); await set("#bed", "180");
  await use("paper"); ok("paper", [$("#export-count").textContent, $("#export-get").textContent, $("#clip").checkVisibility()], ["4 labels, 1 page", "Download PDF", false]); await set("#page", "A4"); const place = () => document.querySelectorAll("#leaf-view g")[1].getAttribute("transform"), close = place(); await set("#gap", "5"); ok("the space moves the labels", [place() !== close, $("#leaf-now").textContent, $("#leaf-next").checkVisibility()], [true, "Page 1 of 1", false]); await set("#gap", "0"); ok("and back", place(), close); await press("#export-get"); await wait(300);
  await press("#get"); ok("it knows the way", $("[name=use]:checked").value, "paper"); await use("tape"); ok("tape of 12 mm", [$("#tape-note").checkVisibility(), $("#leaf").checkVisibility()], [true, false]); await set("#maker", "niimbot"); ok("not for the others", $("#tape-note").checkVisibility(), false); await set("#maker", "ptouch"); await press("#tape-fit"); ok("9 mm for all", [$("#tape-note").checkVisibility(), $("#tape").value, $("#export-rows td:last-child").textContent], [false, "9", "36 x 9 mm"]); await press("#export-get"); await wait(300); await press("#undo"); ok("Undo takes that back", /x 11 mm$/.test($("#size-now").textContent), true);
  await press("#get"); await use("3d"); await press("#firm"); await set("#file", "stl"); await press("#export-get"); await wait(300); await press("#get"); await press("#firm"); await set("#file", "3mf"); await press("#export-get"); await wait(300); ok("the files", got, ["normtag-labels-A4.pdf", "normtag-labels-180dpi.zip", "normtag-labels-stl.zip", "normtag-labels.3mf"]); HTMLAnchorElement.prototype.click = click;

  // redo
  await list("M3x8, 12, 16\nM4x20\nM4 nut"); const five = names(); await menu("M4x20", "remove"); await press("#undo"); ok("undo", names(), five); await press("#redo"); ok("redo", [names().length, toast()], [4, "Redone: removal of M4x20."]); await press("#undo"); await menu("M3x8", "remove"); ok("a change ends redo", $("#redo").getAttribute("aria-disabled"), "true"); await press("#undo");
  await openLabel("M4x20"); await thread("M5"); await press("#undo"); ok("undo while a label is open", [title(), names()], ["Edit M4x20", five]); await press("#redo"); ok("redo as well", [title(), names().includes("M5x20")], ["Edit M5x20", true]); await press("#cancel"); await press("#undo"); await press("#undo");

  // several labels at once
  await list("M3x8, 12, 16\nM4x20\nM4 nut"); await press("#select"); ok("nothing is selected", [$("#count").textContent, $("#pick-remove").disabled, $("#clear").hidden, all(".tick").length], ["Select labels", true, true, 5]);
  const li = (i) => all("#labels li")[i], shift = async (i) => { li(i).dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true, detail: 1 })); await wait(); };
  await press(li(0)); await shift(2); ok("a range", $("#count").textContent, "3 selected"); await press(li(1).querySelector(".tick")); ok("the box takes one out", [$("#count").textContent, li(1).querySelector(".tick").checked], ["2 selected", false]);
  await set("#pick-width", "78"); ok("width", [toast(), $("#count").textContent], ["2 labels: 78 mm wide now. Undo", "2 selected"]); await back(); await press("#pick-all"); ok("all", $("#count").textContent, "5 selected"); await press("#pick-all"); ok("none", $("#count").textContent, "Select labels");
  await set("#find", "nut"); await press("#pick-all"); ok("only what the search shows", $("#count").textContent, "1 selected"); await set("#find", "");
  await press("#pick-get"); ok("the window has the selected ones", $("#export-count").textContent, "1 of 5 labels, 1 plate"); await press("#export-close"); await press("#pick-remove"); ok("remove", [names().length, toast(), $("#select").hidden], [4, "1 label removed. Undo", false]); await back(); ok("and back", names().length, 5);
  await shift(1); ok("Shift starts it", $("#count").textContent, "1 selected"); await key("Escape", li(1)); ok("Escape ends it", [$("#count").textContent, $("#pick-done").hidden], ["5 labels", true]);

  // a link with settings
  location.hash = "list=M3x20%0AM3x8%0AM4+nut&width=78&sort=length&view=list"; await wait(300); ok("size, order and view of a link", [names(), $("#labels").classList.contains("rows"), $("#labels").classList.contains("wide"), location.hash], [["M3x8", "M3x20", "M4 nut"], true, true, ""]); await press("#undo"); ok("Undo brings the list back", names().length, 5);
  await press("#tab-build"); await press("#share"); ok("the share menu", !$("#share-ways").hidden); await key("Escape"); ok("closes", [$("#share-ways").hidden, document.activeElement.id], [true, "share"]);
  await press("#clear"); ok("no errors", errors, []); localStorage.clear(); return failed.length ? failed : `${done} checks, all fine`;
})();
