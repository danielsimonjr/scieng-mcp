import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  renderTikzSvg
} from "../chunk-SK6P2SEE.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-POL4KXZL.mjs";
import {
  renderSvgStageToPng
} from "../chunk-WJZ4BCJV.mjs";
import "../chunk-FPAFDKFY.mjs";
import {
  sourceText
} from "../chunk-AX43IZZD.mjs";
import "../chunk-XGWTATPC.mjs";
import "../chunk-24YWW4HU.mjs";
import "../chunk-GV4YAMIC.mjs";
import "../chunk-5GOVO7M7.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/tex/backend-png.js
async function render(request) {
  return renderSvgStageToPng(request, (options) => renderTikzSvg(sourceText(request.source), options, request.settings));
}
export {
  render
};
