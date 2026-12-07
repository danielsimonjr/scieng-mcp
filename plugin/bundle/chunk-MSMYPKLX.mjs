import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/diagrams.js
var NATIVE_HEADERS = /* @__PURE__ */ new Map([
  ["classDiagram", "class"],
  ["classDiagram-v2", "class"],
  ["stateDiagram-v2", "state"],
  ["sequenceDiagram", "sequence"]
]);
var BROWSER_HEADERS = [
  "flowchart",
  "graph",
  "stateDiagram",
  "erDiagram",
  "gantt",
  "pie",
  "journey",
  "gitGraph",
  "mindmap",
  "timeline",
  "quadrantChart",
  "requirementDiagram",
  "C4Context",
  "C4Container",
  "C4Component",
  "C4Dynamic",
  "C4Deployment",
  "sankey-beta",
  "xychart-beta",
  "block-beta",
  "packet-beta",
  "kanban",
  "architecture-beta",
  "zenuml"
];

export {
  NATIVE_HEADERS,
  BROWSER_HEADERS
};
