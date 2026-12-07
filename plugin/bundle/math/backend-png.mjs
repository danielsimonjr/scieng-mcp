import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readScale,
  svgDocumentToPng
} from "../chunk-R2WEC4S4.mjs";
import "../chunk-FPAFDKFY.mjs";
import "../chunk-AX43IZZD.mjs";
import "../chunk-KPDW6C6B.mjs";
import "../chunk-24YWW4HU.mjs";
import "../chunk-GV4YAMIC.mjs";
import {
  requestToSvg
} from "../chunk-6JROKF5M.mjs";
import "../chunk-5GOVO7M7.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/math/backend-png.js
async function render(request) {
  for (const key of Object.keys(request.options)) {
    if (key !== "scale") {
      throw new RenderError("E_INPUT", "math to png takes no option " + key);
    }
  }
  const scale = readScale(request.options);
  const svg = await requestToSvg(request);
  return svgDocumentToPng(svg, request, scale);
}
export {
  render
};
