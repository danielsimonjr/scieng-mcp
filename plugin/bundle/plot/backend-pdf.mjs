import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  drawSvgToPdf
} from "../chunk-Y4M5CWZ4.mjs";
import "../chunk-Z3AOFCQQ.mjs";
import "../chunk-WKEI7PO3.mjs";
import "../chunk-SR2U54JD.mjs";
import "../chunk-6EFT5NS7.mjs";
import "../chunk-AR67YSHY.mjs";
import "../chunk-KPDW6C6B.mjs";
import {
  MAX_SIDE
} from "../chunk-24YWW4HU.mjs";
import "../chunk-GV4YAMIC.mjs";
import {
  plotToSvg,
  readPlotOptions
} from "../chunk-JAZ5X7H7.mjs";
import "../chunk-5GOVO7M7.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/backend-pdf.js
async function render(request) {
  const { lenient } = readPlotOptions(request.options, ["lenient"]);
  const plot = plotToSvg(String(request.source), { lenient });
  if (plot.width > MAX_SIDE || plot.height > MAX_SIDE) {
    throw new RenderError("E_LIMIT", `the pdf page of a figure is at most ${MAX_SIDE} CSS pixels on each side; this figure has width ${plot.width} and height ${plot.height}`);
  }
  const draw = await drawSvgToPdf(plot.svg, request.settings);
  return { bytes: draw.bytes, warnings: [...plot.warnings, ...draw.warnings] };
}
export {
  render
};
