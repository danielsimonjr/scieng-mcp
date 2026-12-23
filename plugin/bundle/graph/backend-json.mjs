import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  dotToGraph
} from "../chunk-5UFIP6ZJ.mjs";
import "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/graph/backend-json.js
async function render(request) {
  const names = Object.keys(request.options);
  if (names.length > 0) {
    throw new RenderError("E_INPUT", `dot to json takes no options; got ${names.join(", ")}`);
  }
  const result = await dotToGraph(sourceText(request.source));
  const out = writeStructure(result.graph, request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(result.warnings, out.warnings) };
}
export {
  render
};
