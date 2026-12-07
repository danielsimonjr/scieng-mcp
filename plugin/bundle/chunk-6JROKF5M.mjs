import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/math/source.js
function checkMathChars(source, maxMathChars) {
  if (source.length > maxMathChars) {
    throw new RenderError("E_LIMIT", `the math source holds ${source.length} characters; the limit is ${maxMathChars} (maxMathChars)`);
  }
}
async function requestToSvg(request) {
  const source = String(request.source);
  checkMathChars(source, request.settings.maxMathChars);
  const { mathToSvg } = await import("./tex-HA6NMORZ.mjs");
  return mathToSvg(source, { display: true, maxChemChars: request.settings.maxChemChars });
}

export {
  requestToSvg
};
