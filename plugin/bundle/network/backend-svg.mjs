import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  networkFormat,
  renderNetworkSvg
} from "../chunk-VKRREW3M.mjs";
import "../chunk-2OL5HD5A.mjs";
import "../chunk-EFQUZZHH.mjs";
import "../chunk-PAU3QJ4L.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-5UFIP6ZJ.mjs";
import "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/network/backend-svg.js
async function render(request) {
  const result = await renderNetworkSvg(networkFormat(request.type), sourceText(request.source), request.options);
  return { bytes: new TextEncoder().encode(result.svg), warnings: result.warnings };
}
export {
  render
};
