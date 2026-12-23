import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readDxfPage,
  renderDxfSvg
} from "../chunk-UQQBSJEV.mjs";
import "../chunk-MIDVB72V.mjs";
import "../chunk-DJBWQHFN.mjs";
import "../chunk-Z7EQRFG7.mjs";
import {
  readScale,
  svgDocumentToPng
} from "../chunk-VOOB7U4K.mjs";
import "../chunk-5UFIP6ZJ.mjs";
import "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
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

// node_modules/@danielsimonjr/sciengjs/dist/dxf/backend-png.js
async function render(request) {
  const scale = readScale(request.options);
  const result = renderDxfSvg(sourceText(request.source), readDxfPage(request.options));
  const png = await svgDocumentToPng(result.svg, request, scale);
  return { bytes: png.bytes, warnings: [...result.warnings, ...png.warnings ?? []] };
}
export {
  render
};
