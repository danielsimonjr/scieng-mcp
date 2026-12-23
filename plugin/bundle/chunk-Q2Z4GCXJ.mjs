import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  modelicaToGraph,
  readModelicaOptions
} from "./chunk-NHWGJVDI.mjs";
import {
  parseModelica
} from "./chunk-OI3MSMYZ.mjs";
import {
  modelDotToSvg
} from "./chunk-5UFIP6ZJ.mjs";
import {
  escapeDot,
  escapeRecord
} from "./chunk-XZ2F7JX4.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  holdsForbiddenChar
} from "./chunk-RMJ3GGDT.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/modelica/layout.js
var MAX_DRAWING_SIDE = 2e4;
function placementFactor(boxes2) {
  let factor = 0;
  let overlap = false;
  for (let i = 0; i < boxes2.length; i += 1) {
    const a = boxes2[i];
    for (let j = i + 1; j < boxes2.length; j += 1) {
      const b = boxes2[j];
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      const need = Math.min(dx > 0 ? (a.width + b.width) / 2 / dx : Infinity, dy > 0 ? (a.height + b.height) / 2 / dy : Infinity);
      if (need === Infinity)
        overlap = true;
      else
        factor = Math.max(factor, need);
    }
  }
  if (factor === 0)
    factor = 1;
  const xs = boxes2.map((box) => box.x);
  const ys = boxes2.map((box) => box.y);
  const spread = boxes2.length === 0 ? 0 : Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  if (spread * factor > MAX_DRAWING_SIDE)
    return { factor: MAX_DRAWING_SIDE / spread, overlap: true };
  return { factor, overlap };
}

// node_modules/@danielsimonjr/sciengjs/dist/modelica/dot.js
var OVERLAP_WARNING = "the placement layout shows components one on the other, because their positions are equal or too near";
var CHAR_WIDTH = 8;
var NODE_PAD = 48;
var NODE_HEIGHT = 60;
var POINTS_PER_INCH = 72;
var quoted = (text) => `"${escapeDot(text).replace(/&/g, "&amp;")}"`;
var field = (text) => escapeRecord(text).replace(/&/g, "&amp;");
var dashed = (node) => node.kind === "undeclared" || node.kind === "external" ? ", style=dashed" : "";
function recordLabel(node, withPorts) {
  const ports = withPorts ? (node.members ?? []).map((port, index) => `<p${index}> ${field(port)}`) : [];
  return ports.length === 0 ? `"{${field(node.label)}}"` : `"{${field(node.label)}|{${ports.join("|")}}}"`;
}
function estimatedBox(node) {
  return { x: Number(node.attributes.x), y: Number(node.attributes.y), width: NODE_PAD + CHAR_WIDTH * node.label.length, height: NODE_HEIGHT };
}
var inches = (points) => String(Number((points / POINTS_PER_INCH).toFixed(4)));
function connections(graph, placement, out, warnings) {
  const index = new Map(graph.nodes.map((node, i) => [node.id, i]));
  const pad = placement ? "  " : "    ";
  out.push("  node [shape=record];");
  let scale = 1;
  if (placement) {
    const result = placementFactor(graph.nodes.map(estimatedBox));
    scale = result.factor;
    if (result.overlap)
      warnings.push(OVERLAP_WARNING);
    out.push(`  label=${quoted(graph.name)};`, "  labelloc=t;", "  overlap=true;", "  edge [fontsize=10];");
  } else {
    out.push("  subgraph cluster_0 {", `    label=${quoted(graph.name)};`);
  }
  for (const [i, node] of graph.nodes.entries()) {
    const pos = placement ? `, pos="${inches(Number(node.attributes.x) * scale)},${inches(Number(node.attributes.y) * scale)}!"` : "";
    out.push(`${pad}n${i} [label=${recordLabel(node, !placement)}${dashed(node)}${pos}];`);
  }
  if (!placement)
    out.push("  }");
  const end = (id, port) => {
    const node = graph.nodes[index.get(id)];
    return placement || port === void 0 ? `n${index.get(id)}` : `n${index.get(id)}:p${node.members.indexOf(port)}`;
  };
  for (const edge of graph.edges) {
    const attributes = [];
    if (placement && edge.fromPort !== void 0)
      attributes.push(`taillabel=${quoted(edge.fromPort)}`);
    if (placement && edge.toPort !== void 0)
      attributes.push(`headlabel=${quoted(edge.toPort)}`);
    if (edge.attributes?.conditional === "true")
      attributes.push("style=dashed");
    out.push(`  ${end(edge.from, edge.fromPort)} -- ${end(edge.to, edge.toPort)}${attributes.length === 0 ? "" : ` [${attributes.join(", ")}]`};`);
  }
}
function boxes(graph, rankdir, arrow, out) {
  const index = new Map(graph.nodes.map((node, i) => [node.id, i]));
  out.push(`  rankdir=${rankdir};`, "  node [shape=box];");
  for (const [i, node] of graph.nodes.entries()) {
    out.push(`  n${i} [label="${node.kind}\\n${quoted(node.label).slice(1)}${dashed(node)}];`);
  }
  for (const edge of graph.edges)
    out.push(`  n${index.get(edge.from)} -> n${index.get(edge.to)} [${arrow}];`);
}
function modelicaToDot(graph, placement) {
  const warnings = [];
  const out = [];
  if (graph.diagram === "connections")
    connections(graph, placement, out, warnings);
  else if (graph.diagram === "inheritance")
    boxes(graph, "BT", "arrowhead=empty", out);
  else
    boxes(graph, "LR", "dir=both, arrowtail=diamond, arrowhead=none", out);
  const head = graph.diagram === "connections" ? "graph modelica {" : "digraph modelica {";
  return { dot: [head, ...out, "}", ""].join("\n"), engine: placement ? "neato" : "dot", warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/modelica/render.js
async function renderModelicaSvg(source, options = {}) {
  const opts = readModelicaOptions(options);
  const model = parseModelica(source);
  const view = modelicaToGraph(model, opts);
  const text = modelicaToDot(view.graph, opts.layout === "placement");
  const dot = await modelDotToSvg(text.dot, text.engine);
  const chars = holdsForbiddenChar(view.graph) && !dot.warnings.includes(FORBIDDEN_CHAR_WARNING) ? [FORBIDDEN_CHAR_WARNING] : [];
  return { svg: dot.svg, warnings: [...model.warnings, ...view.warnings, ...text.warnings, ...chars, ...dot.warnings] };
}

export {
  renderModelicaSvg
};
