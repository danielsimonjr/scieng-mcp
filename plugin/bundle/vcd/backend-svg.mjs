import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readVcdOptions,
  renderVcdSvg
} from "../chunk-GN7SMXQJ.mjs";
import "../chunk-R5HLRI25.mjs";
import "../chunk-6SAGKRTU.mjs";
import "../chunk-INMI64TA.mjs";
import "../chunk-A6TTJBHP.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/vcd/backend-svg.js
async function render(request) {
  const result = renderVcdSvg(sourceText(request.source), readVcdOptions(request.options));
  return { bytes: new TextEncoder().encode(result.svg), warnings: result.warnings };
}
export {
  render
};
