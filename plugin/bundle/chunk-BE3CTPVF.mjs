import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readDmn
} from "./chunk-KGVJLVVQ.mjs";
import {
  drawDmnTable
} from "./chunk-DESRC6UN.mjs";
import {
  shownName
} from "./chunk-EFQUZZHH.mjs";
import {
  DECISION_MAX,
  DMN_VIEWS
} from "./chunk-DW5PAEF6.mjs";
import {
  modelDotToSvg
} from "./chunk-5UFIP6ZJ.mjs";
import {
  escapeDot
} from "./chunk-XZ2F7JX4.mjs";
import {
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dmn/dot.js
var SHAPES = {
  decision: "box",
  input: "oval",
  knowledge: "octagon",
  source: "note"
};
var LINES = {
  information: "",
  knowledge: " [style=dashed, arrowhead=open]",
  authority: " [style=dashed, arrowhead=dot]"
};
function quoted(text) {
  return `"${escapeDot(text).replace(/&/g, "&amp;").replace(/\r\n?|\n/g, "\\n").replace(/\t/g, " ")}"`;
}
function dmnToDot(model) {
  const out = ["digraph dmn {", "  rankdir=BT;", "  node [fontsize=11];", "  edge [arrowsize=0.8];"];
  if (model.name !== "")
    out.push(`  label=${quoted(model.name)};`, "  labelloc=t;");
  for (const node of model.nodes)
    out.push(`  n${node.key} [shape=${SHAPES[node.kind]}, label=${quoted(node.name)}];`);
  for (const requirement of model.requirements)
    out.push(`  n${requirement.from} -> n${requirement.to}${LINES[requirement.kind]};`);
  out.push("}");
  return `${out.join("\n")}
`;
}

// node_modules/@danielsimonjr/sciengjs/dist/dmn/render.js
function readDmnOptions(options) {
  const out = { view: "auto" };
  for (const [key, value] of Object.entries(options)) {
    if (value === void 0)
      continue;
    if (key === "view") {
      if (!DMN_VIEWS.includes(value))
        throw new RenderError("E_INPUT", "option view must be auto, diagram or table");
      out.view = value;
    } else if (key === "decision") {
      if (typeof value !== "string" || value.length < 1 || value.length > DECISION_MAX) {
        throw new RenderError("E_INPUT", `option decision must be the id of a decision, as a text of 1 to ${DECISION_MAX} characters`);
      }
      out.decision = value;
    } else {
      throw new RenderError("E_INPUT", `dmn takes no option ${key}`);
    }
  }
  if (out.decision !== void 0 && out.view === "diagram")
    throw new RenderError("E_INPUT", "the option decision is not for the view diagram");
  return out;
}
function readDmnDataOptions(options, format) {
  for (const [key, value] of Object.entries(options)) {
    if (key !== "decision" && value !== void 0)
      throw new RenderError("E_INPUT", `dmn to ${format} takes no option ${key}`);
  }
  return readDmnOptions({ decision: options.decision });
}
function selectDmnDecision(model, options) {
  if (options.decision !== void 0) {
    const node = model.nodes.find((item) => item.kind === "decision" && item.id === options.decision);
    if (node === void 0)
      throw new RenderError("E_INPUT", `the option decision names no decision of the file: "${shownName(options.decision)}"`);
    if (node.table === void 0)
      throw new RenderError("E_INPUT", `the decision "${shownName(options.decision)}" has no decision table`);
    return node;
  }
  if (options.view === "diagram")
    return void 0;
  const tables = model.nodes.filter((item) => item.table !== void 0);
  if (tables.length === 1)
    return tables[0];
  if (options.view === "table") {
    throw new RenderError("E_INPUT", `the view table needs the option decision, because the file holds ${tables.length} decision tables`);
  }
  return void 0;
}
async function renderDmnSvg(source, options = {}) {
  const opts = readDmnOptions(options);
  const model = readDmn(source);
  const decision = selectDmnDecision(model, opts);
  if (decision === void 0) {
    const dot = await modelDotToSvg(dmnToDot(model));
    return { svg: dot.svg, warnings: [...model.warnings, ...dot.warnings], view: "diagram" };
  }
  const drawing = drawDmnTable(decision.name, decision.table);
  const clean = sanitizeSvg(drawing.svg);
  const warnings = [...model.warnings];
  if (drawing.cut > 0)
    warnings.push(`the table cuts the text of ${drawing.cut} ${drawing.cut === 1 ? "cell" : "cells"}; each cut text ends with ...`);
  return { svg: clean.svg, warnings: [...warnings, ...clean.warnings], view: "table", width: drawing.width, height: drawing.height };
}

export {
  readDmnDataOptions,
  selectDmnDecision,
  renderDmnSvg
};
