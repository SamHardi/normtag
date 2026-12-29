// The link with a list and how it is shown, M8 and M10, several lengths at once
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
import { readLink, writeLink, readJson, usualSize, inLengths, fromText, check, full } from "../site/spec.js"; import { make } from "./help.mjs";
const LIST = [{ type: "screw", thread: "M3", length: 12, head: "button" }, { type: "text", text: "Tom & Ann, 50% + more; #1 = é" }, { type: "nut", thread: "M8", labelWidth: 78 }], size = { ...usualSize(), height: 11.15, width: 78 };
test("a link brings back the labels, their size, the order and the view", () => {
  const { text, set } = readLink(writeLink(LIST, size, { sort: "-length", view: "list" })); assert.deepEqual(readJson(text).labels, LIST); assert.deepEqual(set, { size, sort: "-length", view: "list" });
  const own = { ...size, clip: Object.fromEntries(Object.entries(size.clip).map(([k, v]) => [k, +(v + (k === "thickness" ? 0.4 : 0.05)).toFixed(2)])) }; assert.deepEqual(readLink(writeLink(LIST, own)).set, { size: own, sort: null });
});
test("old, hand-made and broken links", () => {
  assert.deepEqual(readLink("M3x12%3B%20M4%20nut"), { text: "M3x12; M4 nut", set: {} }); // it says nothing about the settings: they stay
  assert.deepEqual(readLink("Salt+&+pepper"), { text: "Salt & pepper", set: {} }); assert.deepEqual(readLink("a&sort=no&view=x&width=5"), { text: "a", set: { wrong: ["width"] } });
  assert.deepEqual(readLink("%E0%A4%A&view=list"), { text: "", set: { view: "list" } }); assert.equal(readLink("a&sort=constructor").set.sort, undefined);
});
test("every link in the page for agents can be read", () => {
  const links = [...readFileSync(new URL("../site/llms.txt", import.meta.url), "utf8").matchAll(/#list=(\S+)/g)].map((m) => readLink(m[1])).filter((l) => l.text && !l.text.includes("...")); assert.ok(links.length >= 2);
  for (const l of links) assert.deepEqual(readJson(l.text).errors, [], l.text); assert.ok(links.some((l) => l.set.size?.width === 78));
});
test("M8 and M10: known sizes, whole on a higher label", () => {
  for (const [text, hole, wide] of [["M8x20", 6, 13], ["M10x20", 8, 16], ["M8x20 button", 5, 14], ["M10x20 countersunk", 6, 20]]) { const s = fromText(text), f = full(s); assert.deepEqual(check(s), [], text); assert.equal(f.driveWidth, hole, text); if (text.length < 7) assert.equal(f.headWidth, wide, text); }
  assert.ok(make(fromText("M8 nut"), 20).side.length); assert.equal(fromText("M10 box").type, "text");
});
test("a label that is drawn as lines is the same part as with the automatic view", () => {
  const part = { type: "screw", thread: "M4", head: "cap" }, have = [{ ...part, length: 10, side: "lines" }, { ...part, length: 20 }, { ...part, length: 30, side: "length" }];
  assert.deepEqual(inLengths({ ...part, side: "lines" }, [10, 20, 30], have, true).known, [10, 20]); assert.deepEqual(inLengths(part, [10, 20, 30], have).known, [20]);
});
