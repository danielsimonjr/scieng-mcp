import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  requestToSvg
} from "../chunk-KVYQQL2U.mjs";
import "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/math/backend-svg.js
async function render(request) {
  const names = Object.keys(request.options);
  if (names.length > 0) {
    throw new RenderError("E_INPUT", "math to svg takes no options; got " + names.join(", "));
  }
  const svg = await requestToSvg(request);
  return { bytes: new TextEncoder().encode(svg), warnings: [] };
}
export {
  render
};
