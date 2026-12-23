import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  checkMathChars
} from "../chunk-KVYQQL2U.mjs";
import "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/math/backend-mathml.js
async function render(request) {
  const names = Object.keys(request.options);
  if (names.length > 0) {
    throw new RenderError("E_INPUT", "math to mathml takes no options; got " + names.join(", "));
  }
  const source = String(request.source);
  checkMathChars(source, request.settings.maxMathChars);
  const { mathToMathml } = await import("../mathml-write-KKCCBUHT.mjs");
  const out = await mathToMathml(source, { display: true, maxChemChars: request.settings.maxChemChars });
  return { bytes: new TextEncoder().encode(out.mathml), warnings: out.warnings };
}
export {
  render
};
