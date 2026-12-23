import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readNewickLayout,
  renderNewickSvg
} from "../chunk-NW3AOUU7.mjs";
import "../chunk-AD7Q4D5A.mjs";
import "../chunk-DW5PAEF6.mjs";
import "../chunk-KHJ5Y226.mjs";
import "../chunk-PAU3QJ4L.mjs";
import "../chunk-I6ZQJZNG.mjs";
import "../chunk-ONTQKR6T.mjs";
import "../chunk-A6TTJBHP.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-M6UYHGQQ.mjs";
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
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/newick/backend-pdf.js
async function render(request) {
  const result = renderNewickSvg(sourceText(request.source), readNewickLayout(request.options));
  if (result.width > MAX_SIDE || result.height > MAX_SIDE) {
    throw new RenderError("E_LIMIT", `the pdf page of a tree is at most ${MAX_SIDE} CSS pixels on each side; this drawing has width ${result.width} and height ${result.height}`);
  }
  const draw = await drawSvgToPdf(result.svg, request.settings);
  return { bytes: draw.bytes, warnings: [...result.warnings, ...draw.warnings] };
}
export {
  render
};
