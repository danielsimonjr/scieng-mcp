import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  parseClassDiagram
} from "../chunk-XZWFU2FR.mjs";
import {
  parseStateDiagram
} from "../chunk-DD3WVI3Z.mjs";
import {
  parseSequenceDiagram
} from "../chunk-ORHZX7GY.mjs";
import "../chunk-7MGWSHKP.mjs";
import {
  prepare
} from "../chunk-E45SBBE2.mjs";
import "../chunk-MSMYPKLX.mjs";
import "../chunk-CW455UDL.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/structure.js
var STATE_START = "[*]start";
var STATE_END = "[*]end";
function classToGraph(model) {
  const nodes = model.classes.map((cls) => ({
    id: cls.name,
    ...cls.members.length === 0 ? {} : { members: [...cls.members] },
    ...cls.generic === void 0 ? {} : { attributes: { generic: cls.generic } },
    line: cls.line
  }));
  const edges = model.relations.map((rel) => ({
    from: rel.from,
    to: rel.to,
    ...rel.label === void 0 ? {} : { label: rel.label },
    kind: rel.token,
    ...rel.fromCardinality === void 0 ? {} : { fromLabel: rel.fromCardinality },
    ...rel.toCardinality === void 0 ? {} : { toLabel: rel.toCardinality },
    attributes: { tail: rel.arrow.tail, head: rel.arrow.head, stroke: rel.arrow.dashed ? "dashed" : "solid" },
    line: rel.line
  }));
  return { schema: "graph", version: STRUCTURE_VERSION, source: "mermaid", diagram: "class", direction: model.direction, directed: true, nodes, edges, groups: [] };
}
function stateToGraph(model) {
  const nodes = [];
  if (model.transitions.some((transition) => transition.from === "[*]"))
    nodes.push({ id: STATE_START, kind: "start" });
  if (model.transitions.some((transition) => transition.to === "[*]"))
    nodes.push({ id: STATE_END, kind: "end" });
  for (const state of model.states)
    nodes.push({ id: state.id, label: state.label, line: state.line });
  const edges = model.transitions.map((transition) => ({
    from: transition.from === "[*]" ? STATE_START : transition.from,
    to: transition.to === "[*]" ? STATE_END : transition.to,
    ...transition.label === void 0 ? {} : { label: transition.label },
    line: transition.line
  }));
  return { schema: "graph", version: STRUCTURE_VERSION, source: "mermaid", diagram: "state", direction: model.direction, directed: true, nodes, edges, groups: [] };
}
function sequenceToStructure(model) {
  const messages = [];
  const notes = [];
  const walk = (events, blocks) => {
    for (const event of events) {
      if (event.kind === "message") {
        messages.push({
          from: event.from,
          to: event.to,
          text: event.text,
          token: event.token,
          dashed: event.dashed,
          arrowhead: event.arrowhead,
          line: event.line,
          ...blocks.length === 0 ? {} : { blocks: blocks.map((block) => ({ ...block })) }
        });
      } else if (event.kind === "note") {
        notes.push({ position: event.position, actors: [...event.ids], text: event.text, line: event.line });
      } else if (event.kind === "block") {
        for (const branch of event.branches)
          walk(branch.events, [...blocks, { type: event.type, label: branch.label }]);
      }
    }
  };
  walk(model.events, []);
  return {
    schema: "sequence",
    version: STRUCTURE_VERSION,
    source: "mermaid",
    actors: model.participants.map((participant) => ({ id: participant.id, label: participant.label, line: participant.line })),
    messages,
    notes
  };
}
function mermaidStructure(source, options) {
  let src;
  try {
    src = prepare(source, options);
  } catch (error) {
    if (error instanceof RenderError && error.code === "E_UNSUPPORTED") {
      const message = error.message.replace(/ need the browser stage; .*$/, " have no json output; the json output reads classDiagram, stateDiagram-v2 and sequenceDiagram");
      throw new RenderError("E_UNSUPPORTED", message, error.line === void 0 ? {} : error.column === void 0 ? { line: error.line } : { line: error.line, column: error.column });
    }
    throw error;
  }
  const structure = src.kind === "class" ? classToGraph(parseClassDiagram(src)) : src.kind === "state" ? stateToGraph(parseStateDiagram(src)) : sequenceToStructure(parseSequenceDiagram(src));
  return { structure, warnings: src.warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/backend-json.js
async function render(request) {
  const result = mermaidStructure(sourceText(request.source), request.options);
  const out = writeStructure(result.structure, request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(result.warnings, out.warnings) };
}
export {
  render
};
