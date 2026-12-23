import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readProjection
} from "../chunk-ME3YALX3.mjs";
import {
  mapSourceName,
  readMapSource
} from "../chunk-SLTTFOVK.mjs";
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

// node_modules/@danielsimonjr/sciengjs/dist/geojson/backend-json.js
function geoJsonToMap(data, projection, source = "geojson") {
  return {
    schema: "map",
    version: STRUCTURE_VERSION,
    source,
    projection,
    ...data.bounds === void 0 ? {} : { bounds: { ...data.bounds } },
    features: data.features.length,
    positions: data.positions,
    geometries: { ...data.geometries }
  };
}
async function render(request) {
  const projection = readProjection(request.options);
  const data = readMapSource(request.type, sourceText(request.source));
  const out = writeStructure(geoJsonToMap(data, projection, mapSourceName(request.type)), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(data.warnings, out.warnings) };
}
export {
  geoJsonToMap,
  render
};
