import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  arrowLabel
} from "../chunk-47SAKZ7K.mjs";
import {
  readCmmn
} from "../chunk-TUNM7VFQ.mjs";
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import "../chunk-EFQUZZHH.mjs";
import "../chunk-CW455UDL.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cmmn/structure.js
function nodeId(item) {
  return item.id === "" ? `[item ${item.key + 1}]` : item.id;
}
function cmmnToGraph(model) {
  const nodes = [];
  const edges = [];
  const groups = [];
  const ids = [];
  const walk = (item, parent) => {
    const id = nodeId(item);
    ids[item.key] = id;
    const attributes = {};
    if (item.required)
      attributes.required = "true";
    if (item.repetition)
      attributes.repetition = "true";
    if (item.manualActivation)
      attributes.manualActivation = "true";
    if (item.autoComplete)
      attributes.autoComplete = "true";
    if (item.definition !== "")
      attributes.definition = item.definition;
    nodes.push({ id, ...item.name === "" ? {} : { label: item.name }, kind: item.kind, ...Object.keys(attributes).length === 0 ? {} : { attributes }, line: item.line });
    if (item.children.length === 0)
      return [];
    const group = { id, ...parent === void 0 ? {} : { parent }, nodes: [] };
    groups.push(group);
    for (const child of item.children)
      group.nodes.push(nodeId(child), ...walk(child, id));
    return group.nodes;
  };
  walk(model.plan, void 0);
  for (const arrow of model.arrows) {
    const label = arrowLabel(arrow.event, arrow.condition);
    const attributes = {};
    if (arrow.event !== "")
      attributes.event = arrow.event;
    if (arrow.condition !== "")
      attributes.condition = arrow.condition;
    attributes.sentry = arrow.sentry;
    if (arrow.source === void 0)
      attributes.onPart = "none";
    edges.push({
      from: ids[arrow.source ?? arrow.target],
      to: ids[arrow.target],
      ...label === "" ? {} : { label },
      kind: arrow.exit ? "exit" : "entry",
      attributes,
      line: arrow.line
    });
  }
  return { schema: "graph", version: STRUCTURE_VERSION, source: "cmmn", ...model.plan.name === "" ? {} : { name: model.plan.name }, diagram: "case", direction: "TB", directed: true, nodes, edges, groups };
}

// node_modules/@danielsimonjr/sciengjs/dist/cmmn/backend-json.js
async function render(request) {
  const model = readCmmn(sourceText(request.source));
  const out = writeStructure(cmmnToGraph(model), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(model.warnings, out.warnings) };
}
export {
  render
};
