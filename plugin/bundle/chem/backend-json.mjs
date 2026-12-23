import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  checkSdfRecord,
  readSdf
} from "../chunk-QLBIYINC.mjs";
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

// node_modules/@danielsimonjr/sciengjs/dist/chem/backend-json.js
async function render(request) {
  for (const key of Object.keys(request.options))
    throw new RenderError("E_INPUT", `sdf to json takes no option ${key}`);
  const structure = {
    schema: "records",
    version: STRUCTURE_VERSION,
    source: "sdf",
    records: readSdf(sourceText(request.source)).map((record) => {
      const checked = checkSdfRecord(record);
      return {
        number: record.number,
        line: record.line,
        ...record.name === void 0 ? {} : { name: record.name },
        atoms: checked.atoms,
        bonds: checked.bonds,
        fields: record.fields
      };
    })
  };
  const out = writeStructure(structure, request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: out.warnings };
}
export {
  render
};
