import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  transitionLabel
} from "../chunk-KTXTOENL.mjs";
import {
  readScxml
} from "../chunk-7X6TIBCF.mjs";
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

// node_modules/@danielsimonjr/sciengjs/dist/scxml/structure.js
var CHART_INITIAL = "[chart initial]";
function nodeId(state) {
  return state.id === "" ? `[state ${state.key + 1}]` : state.id;
}
function initialId(state) {
  return `[initial] ${nodeId(state)}`;
}
function scxmlToGraph(model) {
  const nodes = [];
  const edges = [];
  const groups = [];
  const byKey = [];
  const index = (states) => {
    for (const state of states) {
      byKey[state.key] = state;
      index(state.children);
    }
  };
  index(model.states);
  const idOf = (key) => nodeId(byKey[key]);
  if (model.initial.length > 0)
    nodes.push({ id: CHART_INITIAL, kind: "initial" });
  for (const to of model.initial)
    edges.push({ from: CHART_INITIAL, to: idOf(to), kind: "initial" });
  const walk = (states, parent) => {
    const added = [];
    for (const state of states) {
      const id = nodeId(state);
      const attributes = {};
      if (state.kind === "history")
        attributes.type = state.deep ? "deep" : "shallow";
      if (state.entry)
        attributes.entry = "true";
      if (state.exit)
        attributes.exit = "true";
      nodes.push({ id, ...state.id === "" ? {} : { label: state.id }, kind: state.kind, ...Object.keys(attributes).length === 0 ? {} : { attributes }, line: state.line });
      added.push(id);
      if (state.children.length === 0)
        continue;
      const group = { id, ...parent === void 0 ? {} : { parent }, nodes: [], attributes: { kind: state.kind } };
      groups.push(group);
      if (state.initial.length > 0) {
        nodes.push({ id: initialId(state), kind: "initial" });
        group.nodes.push(initialId(state));
        for (const to of state.initial)
          edges.push({ from: initialId(state), to: idOf(to), kind: "initial", line: state.line });
      }
      group.nodes.push(...walk(state.children, id));
      added.push(...group.nodes);
    }
    return added;
  };
  walk(model.states, void 0);
  for (const transition of model.transitions) {
    const label = transitionLabel(transition.event, transition.cond);
    const attributes = {};
    if (transition.event !== "")
      attributes.event = transition.event;
    if (transition.cond !== "")
      attributes.cond = transition.cond;
    if (transition.type !== void 0)
      attributes.type = transition.type;
    const targetless = transition.targets.length === 0;
    if (targetless)
      attributes.targetless = "true";
    for (const to of targetless ? [transition.source] : transition.targets) {
      edges.push({
        from: idOf(transition.source),
        to: idOf(to),
        ...label === "" ? {} : { label },
        kind: "transition",
        ...Object.keys(attributes).length === 0 ? {} : { attributes: { ...attributes } },
        line: transition.line
      });
    }
  }
  return { schema: "graph", version: STRUCTURE_VERSION, source: "scxml", ...model.name === "" ? {} : { name: model.name }, diagram: "state", direction: "TB", directed: true, nodes, edges, groups };
}

// node_modules/@danielsimonjr/sciengjs/dist/scxml/backend-json.js
async function render(request) {
  const model = readScxml(sourceText(request.source));
  const out = writeStructure(scxmlToGraph(model), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(model.warnings, out.warnings) };
}
export {
  render
};
