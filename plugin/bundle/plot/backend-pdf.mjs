import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  drawSvgToPdf
} from "../chunk-KA4WKWW7.mjs";
import "../chunk-Z7Y2KJDW.mjs";
import "../chunk-JMDXZXTH.mjs";
import "../chunk-WKEI7PO3.mjs";
import "../chunk-TZ3H5FX7.mjs";
import "../chunk-FVSIYCRW.mjs";
import "../chunk-JOADKYUH.mjs";
import "../chunk-NLA5H3K4.mjs";
import {
  MAX_SIDE
} from "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-GV4YAMIC.mjs";
import {
  plotInput
} from "../chunk-C7TASSAH.mjs";
import "../chunk-C4PLRLQU.mjs";
import "../chunk-XM3NNCXG.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import {
  plotToSvg
} from "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/backend-pdf.js
async function render(request) {
  const { source, lenient, warnings } = plotInput(request, ["lenient"]);
  const plot = plotToSvg(source, { lenient });
  if (plot.width > MAX_SIDE || plot.height > MAX_SIDE) {
    throw new RenderError("E_LIMIT", `the pdf page of a figure is at most ${MAX_SIDE} CSS pixels on each side; this figure has width ${plot.width} and height ${plot.height}`);
  }
  const draw = await drawSvgToPdf(plot.svg, request.settings);
  return { bytes: draw.bytes, warnings: [...warnings, ...plot.warnings, ...draw.warnings] };
}
export {
  render
};
