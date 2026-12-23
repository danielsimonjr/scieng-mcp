import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  fitsBytes
} from "../chunk-DDR6TQGL.mjs";
import {
  describeTable,
  isTableUnit
} from "../chunk-YGQETDUJ.mjs";
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  readFits
} from "../chunk-ONTQKR6T.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError,
  isRenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/fits/structure.js
function columnsOf(unit, warnings) {
  if (!isTableUnit(unit))
    return {};
  try {
    return {
      columns: describeTable(unit).columns.map((column) => ({
        ...column.name === void 0 ? {} : { name: column.name },
        format: column.format,
        ...column.unit === void 0 ? {} : { unit: column.unit }
      }))
    };
  } catch (err) {
    if (!isRenderError(err))
      throw err;
    warnings.push(`the output lists no column of a table with a fault: ${err.message}`);
    return {};
  }
}
function fitsStructure(file, warnings = []) {
  return {
    schema: "fits",
    version: STRUCTURE_VERSION,
    source: "fits",
    units: file.units.map((unit) => ({
      index: unit.index,
      kind: unit.kind,
      ...unit.name === void 0 ? {} : { name: unit.name },
      bitpix: unit.bitpix,
      axes: unit.axes,
      dataBytes: unit.dataBytes,
      ...columnsOf(unit, warnings),
      cards: unit.cards
    }))
  };
}

// node_modules/@danielsimonjr/sciengjs/dist/fits/backend-json.js
async function render(request) {
  const names = Object.keys(request.options);
  if (names.length > 0)
    throw new RenderError("E_INPUT", `fits to json takes no options; got ${names.join(", ")}`);
  const file = readFits(fitsBytes(request.source));
  const warnings = [...file.warnings];
  const out = writeStructure(fitsStructure(file, warnings), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(warnings, out.warnings) };
}
export {
  render
};
