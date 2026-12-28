// make.mjs OUT "list or JSON" [height]: writes OUT.3mf and OUT.zip exactly as the page does
import { writeFileSync } from "node:fs";
import { describe, lookalikes, readJson, toItem } from "../site/spec.js"; import { drawLabel } from "../site/label.js"; import { make3mf, makeStl } from "../site/files.js";
const [out, list, h = "11"] = process.argv.slice(2), { labels: specs, size, errors } = readJson(list);
if (errors.length) throw new Error(errors.join("\n")); const labels = specs.map((s) => ({ ...drawLabel(toItem(s, size?.realSize), s.labelHeight ?? size?.height ?? +h, s.labelWidth ?? size?.width, size?.margin), clip: size?.clip }));
labels.forEach((l, i) => console.log(`${l.label}: ${describe(specs[i])}${l.notes.length ? `. ${l.notes.join(" ")}` : ""}`)); // how each entry was read, what had no room
for (const [s, o] of lookalikes(specs, labels)) console.log(`${labels[specs.indexOf(s)].label}, ${describe(s)}: looks the same as ${describe(o)}`);
for (const [e, f] of [["3mf", make3mf], ["zip", makeStl]]) writeFileSync(`${out}.${e}`, Buffer.from(await (await f(labels)).arrayBuffer()));
