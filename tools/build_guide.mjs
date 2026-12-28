// Writes site/llms.txt, the guide for agents, from the keys and tables of the page: node tools/build_guide.mjs
import { writeFileSync } from "node:fs"; import { agentPage } from "../site/spec.js";
writeFileSync(new URL("../site/llms.txt", import.meta.url), agentPage());
