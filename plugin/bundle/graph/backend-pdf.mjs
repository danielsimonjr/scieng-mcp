import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  dotToSvg
} from "../chunk-FPAFDKFY.mjs";
import {
  sourceText
} from "../chunk-AX43IZZD.mjs";
import {
  drawSvgToPdf
} from "../chunk-Y4M5CWZ4.mjs";
import "../chunk-Z3AOFCQQ.mjs";
import "../chunk-WKEI7PO3.mjs";
import "../chunk-SR2U54JD.mjs";
import "../chunk-6EFT5NS7.mjs";
import "../chunk-AR67YSHY.mjs";
import "../chunk-KPDW6C6B.mjs";
import "../chunk-24YWW4HU.mjs";
import "../chunk-GV4YAMIC.mjs";
import "../chunk-5GOVO7M7.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/graph/backend-pdf.js
async function render(request) {
  const names = Object.keys(request.options ?? {});
  if (names.length > 0) {
    throw new RenderError("E_INPUT", `dot to pdf takes no options; got ${names.join(", ")}`);
  }
  const dot = await dotToSvg(sourceText(request.source));
  const draw = await drawSvgToPdf(dot.svg, request.settings);
  return { bytes: draw.bytes, warnings: [...dot.warnings, ...draw.warnings], backend: "graph/viz+browser/chromium" };
}
export {
  render
};
