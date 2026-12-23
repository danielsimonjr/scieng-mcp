import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  renderScxmlSvg
} from "../chunk-TD4OPLBU.mjs";
import "../chunk-KTXTOENL.mjs";
import "../chunk-7X6TIBCF.mjs";
import "../chunk-EFQUZZHH.mjs";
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

// node_modules/@danielsimonjr/sciengjs/dist/scxml/backend-svg.js
async function render(request) {
  const result = await renderScxmlSvg(sourceText(request.source));
  return { bytes: new TextEncoder().encode(result.svg), warnings: result.warnings };
}
export {
  render
};
