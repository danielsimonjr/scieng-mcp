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
  plotToSvg,
  readPlotOptions
} from "../chunk-JAZ5X7H7.mjs";
import "../chunk-5GOVO7M7.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/backend-png.js
async function render(request) {
  const { lenient } = readPlotOptions(request.options, ["lenient", "scale"]);
  const scale = readScale(request.options);
  const result = plotToSvg(String(request.source), { lenient });
  const png = await svgDocumentToPng(result.svg, request, scale);
  return { bytes: png.bytes, warnings: [...result.warnings, ...png.warnings ?? []] };
}
export {
  render
};
