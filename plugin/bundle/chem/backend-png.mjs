import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  drawRequest
} from "../chunk-HVJJQM2N.mjs";
import "../chunk-QLBIYINC.mjs";
import {
  readScale,
  svgDocumentToPng
} from "../chunk-VOOB7U4K.mjs";
import "../chunk-5UFIP6ZJ.mjs";
import "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import "../chunk-JOADKYUH.mjs";
import "../chunk-NLA5H3K4.mjs";
import "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-GV4YAMIC.mjs";
import "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/chem/backend-png.js
async function render(request) {
  const scale = readScale(request.options);
  const drawing = await drawRequest(request, ["scale"]);
  const png = await svgDocumentToPng(drawing.svg, request, scale);
  return { bytes: png.bytes, warnings: [...drawing.warnings, ...png.warnings ?? []] };
}
export {
  render
};
