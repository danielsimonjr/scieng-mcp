import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  viewerPageHtml
} from "../chunk-JBKDIZHK.mjs";
import {
  render
} from "../chunk-YXOQ2FX4.mjs";
import "../chunk-TJJ2QRZS.mjs";
import "../chunk-XXEWVBTQ.mjs";
import "../chunk-DTHFLPJE.mjs";
import "../chunk-GSKMUKQ7.mjs";
import "../chunk-SZK632VU.mjs";
import "../chunk-EFQUZZHH.mjs";
import "../chunk-DW5PAEF6.mjs";
import "../chunk-KHJ5Y226.mjs";
import "../chunk-PAU3QJ4L.mjs";
import "../chunk-I6ZQJZNG.mjs";
import "../chunk-ONTQKR6T.mjs";
import "../chunk-A6TTJBHP.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-M6UYHGQQ.mjs";
import "../chunk-WKEI7PO3.mjs";
import "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import "../chunk-RMJ3GGDT.mjs";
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
