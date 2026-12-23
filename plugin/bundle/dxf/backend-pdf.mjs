import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readDxfPage,
  renderDxfSvg
} from "../chunk-UQQBSJEV.mjs";
import "../chunk-MIDVB72V.mjs";
import "../chunk-DJBWQHFN.mjs";
import "../chunk-Z7EQRFG7.mjs";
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
import "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-GV4YAMIC.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dxf/backend-pdf.js
async function render(request) {
  const result = renderDxfSvg(sourceText(request.source), readDxfPage(request.options));
  const draw = await drawSvgToPdf(result.svg, request.settings);
  return { bytes: draw.bytes, warnings: [...result.warnings, ...draw.warnings] };
}
export {
  render
};
