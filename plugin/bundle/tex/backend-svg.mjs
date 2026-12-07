import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  renderTikzSvg
} from "../chunk-KMOSILIP.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-KZXYK7LB.mjs";
import {
  sourceText
} from "../chunk-AX43IZZD.mjs";
import "../chunk-GV4YAMIC.mjs";
import "../chunk-5GOVO7M7.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/tex/backend-svg.js
async function render(request) {
  const result = await renderTikzSvg(sourceText(request.source), request.options, request.settings);
  return { bytes: new TextEncoder().encode(result.svg), warnings: result.warnings };
}
export {
  render
};
