import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readDxfPage,
  renderDxfSvg
} from "../chunk-UQQBSJEV.mjs";
import "../chunk-MIDVB72V.mjs";
import "../chunk-DJBWQHFN.mjs";
import "../chunk-Z7EQRFG7.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dxf/backend-svg.js
async function render(request) {
  const result = renderDxfSvg(sourceText(request.source), readDxfPage(request.options));
  return { bytes: new TextEncoder().encode(result.svg), warnings: result.warnings };
}
export {
  render
};
