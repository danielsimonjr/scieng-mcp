import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readDmnDataOptions,
  selectDmnDecision
} from "../chunk-BE3CTPVF.mjs";
import {
  readDmn
} from "../chunk-KGVJLVVQ.mjs";
import "../chunk-DESRC6UN.mjs";
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import "../chunk-EFQUZZHH.mjs";
import "../chunk-DW5PAEF6.mjs";
import "../chunk-KHJ5Y226.mjs";
import "../chunk-PAU3QJ4L.mjs";
import "../chunk-I6ZQJZNG.mjs";
import "../chunk-ONTQKR6T.mjs";
import "../chunk-A6TTJBHP.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-5UFIP6ZJ.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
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
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dmn/structure.js
var KIND_NAMES = {
  decision: "decision",
  input: "inputData",
  knowledge: "businessKnowledgeModel",
  source: "knowledgeSource"
};
function given(key, text) {
  return text === void 0 || text === "" ? {} : { [key]: text };
}
function tableOf(node) {
  const table = node.table;
  return {
    node: node.key,
    // The reader accepts only the names of the schema.
    hitPolicy: table.hitPolicy,
    ...table.aggregation === void 0 ? {} : { aggregation: table.aggregation },
    inputs: table.inputs.map((input) => ({ ...given("label", input.label), ...given("expression", input.expression), ...given("typeRef", input.typeRef) })),
    outputs: table.outputs.map((output) => ({ ...given("label", output.label), ...given("name", output.name), ...given("typeRef", output.typeRef) })),
    annotations: [...table.annotations],
    rules: table.rules.map((rule) => ({ inputs: [...rule.inputs], outputs: [...rule.outputs], annotations: [...rule.annotations] }))
  };
}
function dmnToStructure(model, decision) {
  const nodes = model.nodes.map((node) => ({ ...given("id", node.id), name: node.name, kind: KIND_NAMES[node.kind] }));
  const edges = model.requirements.map((requirement) => ({ source: requirement.from, target: requirement.to, kind: requirement.kind }));
  const holders = decision === void 0 ? model.nodes.filter((node) => node.table !== void 0) : [decision];
  return { schema: "decision", version: STRUCTURE_VERSION, source: "dmn", ...given("name", model.name), ...given("decision", decision?.id), nodes, edges, tables: holders.map(tableOf) };
}

// node_modules/@danielsimonjr/sciengjs/dist/dmn/backend-json.js
async function render(request) {
  const options = readDmnDataOptions(request.options, "json");
  const model = readDmn(sourceText(request.source));
  const decision = options.decision === void 0 ? void 0 : selectDmnDecision(model, options);
  const out = writeStructure(dmnToStructure(model, decision), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(model.warnings, out.warnings) };
}
export {
  render
};
