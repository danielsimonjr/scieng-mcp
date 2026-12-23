import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readDmnDataOptions,
  selectDmnDecision
} from "../chunk-BE3CTPVF.mjs";
import {
  readDmn
} from "../chunk-KGVJLVVQ.mjs";
import "../chunk-DESRC6UN.mjs";
import "../chunk-EFQUZZHH.mjs";
import "../chunk-DW5PAEF6.mjs";
import "../chunk-KHJ5Y226.mjs";
import "../chunk-PAU3QJ4L.mjs";
import "../chunk-I6ZQJZNG.mjs";
import "../chunk-ONTQKR6T.mjs";
import "../chunk-A6TTJBHP.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-5UFIP6ZJ.mjs";
import "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  xmlSafe
} from "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dmn/md.js
import { Buffer } from "node:buffer";
var LINE_ENDS = /\r\n|[\n\r\t\u000b\u000c\u0085\u2028\u2029]/g;
var MARKUP = /[\\`*_[\]<|&~#]/g;
var END_SPACES = /^ +| +$/g;
var KIND_WORDS = {
  decision: "decision",
  input: "input data",
  knowledge: "business knowledge model",
  source: "knowledge source"
};
function escapeDmnMarkdown(text) {
  return text.replace(LINE_ENDS, " ").replace(END_SPACES, "").replace(MARKUP, "\\$&");
}
function shown(name) {
  const escaped = escapeDmnMarkdown(name);
  return escaped === "" ? "(no name)" : escaped;
}
function headerCell(prefix, first, second) {
  const main = escapeDmnMarkdown(first);
  const other = escapeDmnMarkdown(second);
  if (main === "")
    return other === "" ? prefix : `${prefix}: ${other}`;
  return other === "" || other === main ? `${prefix}: ${main}` : `${prefix}: ${main} (${other})`;
}
function row(cells) {
  return `| ${cells.join(" | ")} |`;
}
function tableLines(name, table) {
  const header = [
    "#",
    ...table.inputs.map((input) => headerCell("in", input.label, input.expression)),
    ...table.outputs.map((output) => headerCell("out", output.label, output.name)),
    ...table.annotations.map((annotation) => headerCell("note", annotation, ""))
  ];
  const rules = table.rules.map((rule, index) => row([
    String(index + 1),
    ...rule.inputs.map((entry) => escapeDmnMarkdown(entry) || "-"),
    ...rule.outputs.map(escapeDmnMarkdown),
    ...table.annotations.map((_, column) => escapeDmnMarkdown(rule.annotations[column] ?? ""))
  ]));
  const policy = table.aggregation === void 0 ? table.hitPolicy : `${table.hitPolicy} (${table.aggregation})`;
  return [`## ${shown(name)}`, "", `Hit policy: ${policy}`, "", row(header), `|${"---|".repeat(header.length)}`, ...rules];
}
function writeDmnMarkdown(model, decision) {
  const title = escapeDmnMarkdown(model.name);
  const parts = [[`# ${title === "" ? "Decision model" : title}`]];
  const holders = decision === void 0 ? model.nodes.filter((node) => node.table !== void 0) : [decision];
  for (const node of holders)
    parts.push(tableLines(node.name, node.table));
  const requirements = decision === void 0 ? model.requirements : model.requirements.filter((requirement) => requirement.to === decision.key);
  if (requirements.length > 0) {
    const lines = requirements.map((requirement) => {
      const holder = model.nodes[requirement.to];
      const needed = model.nodes[requirement.from];
      return `- ${KIND_WORDS[holder.kind]} ${shown(holder.name)} requires ${KIND_WORDS[needed.kind]} ${shown(needed.name)} (${requirement.kind})`;
    });
    parts.push(["## Requirements", "", ...lines]);
  }
  return parts.map((part) => part.join("\n")).join("\n\n") + "\n";
}
function dmnMarkdownOutput(document, warnings, maxMemoryMb) {
  const text = xmlSafe(document);
  const limitBytes = Math.floor(maxMemoryMb * 1048576);
  const size = Buffer.byteLength(text, "utf8");
  if (size > limitBytes) {
    throw new RenderError("E_LIMIT", `the md output needs ${size} bytes; the limit of maxMemoryMb is ${limitBytes} bytes`);
  }
  return { bytes: new TextEncoder().encode(text), warnings: text === document ? [...warnings] : [...warnings, FORBIDDEN_CHAR_WARNING] };
}

// node_modules/@danielsimonjr/sciengjs/dist/dmn/backend-md.js
async function render(request) {
  const options = readDmnDataOptions(request.options, "md");
  const model = readDmn(sourceText(request.source));
  const decision = options.decision === void 0 ? void 0 : selectDmnDecision(model, options);
  return dmnMarkdownOutput(writeDmnMarkdown(model, decision), model.warnings, request.settings.maxMemoryMb);
}
export {
  render
};
