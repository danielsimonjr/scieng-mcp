import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import {
  cdfBytes
} from "../chunk-XM3NNCXG.mjs";
import {
  readCdf
} from "../chunk-ZUYNBD2C.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cdf/structure.js
function cdfStructure(file) {
  return {
    schema: "cdf",
    version: STRUCTURE_VERSION,
    source: "cdf",
    format: { version: file.version, release: file.release, increment: file.increment },
    encoding: file.littleEndian ? "little-endian" : "big-endian",
    majority: file.rowMajority ? "row" : "column",
    attributes: file.attributes,
    variables: file.variables.map((variable) => ({
      name: variable.name,
      kind: variable.kind,
      number: variable.number,
      type: variable.type.name,
      elements: variable.elements,
      dims: variable.dims,
      dimVarys: variable.dimVarys,
      records: variable.records,
      recordVariance: variable.recordVariance,
      compression: variable.compression,
      sparse: variable.sparse,
      attributes: variable.attributes
    }))
  };
}

// node_modules/@danielsimonjr/sciengjs/dist/cdf/backend-json.js
async function render(request) {
  const names = Object.keys(request.options);
  if (names.length > 0)
    throw new RenderError("E_INPUT", `cdf to json takes no options; got ${names.join(", ")}`);
  const file = readCdf(cdfBytes(request.source));
  const out = writeStructure(cdfStructure(file), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(file.warnings, out.warnings) };
}
export {
  render
};
