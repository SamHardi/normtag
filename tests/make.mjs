// make.mjs OUT "list or JSON" [height]: writes OUT.3mf and OUT.zip exactly as the page does
import { writeFileSync } from "node:fs";
import { readJson, toItem } from "../site/spec.js"; import { drawLabel } from "../site/label.js"; import { make3mf, makeStl } from "../site/files.js";
const [out, list, h = "11"] = process.argv.slice(2), { labels: specs, size, errors } = readJson(list);
if (errors.length) throw new Error(errors.join("\n")); const labels = specs.map((s) => ({ ...drawLabel(toItem(s), size?.height ?? +h, size?.width), clip: size?.clip }));
for (const l of labels) console.log(l.kind, l.label, l.notes.join(" | "));
for (const [e, f] of [["3mf", make3mf], ["zip", makeStl]]) writeFileSync(`${out}.${e}`, Buffer.from(await (await f(labels)).arrayBuffer()));
