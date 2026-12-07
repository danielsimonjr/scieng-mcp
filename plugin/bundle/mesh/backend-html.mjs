import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  viewerPageHtml
} from "../chunk-FPBOHPQQ.mjs";
import {
  render
} from "../chunk-RFIRDTH4.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-YEIPCACA.mjs";
import "../chunk-WKEI7PO3.mjs";
import "../chunk-24YWW4HU.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/backend-html.js
async function render2(request, deps = {}) {
  const glb = await render(request, deps);
  const html = viewerPageHtml(glb.bytes, { title: `${request.type} model`, controls: true });
  return { bytes: new TextEncoder().encode(html), warnings: glb.warnings };
}
export {
  render2 as render
};
