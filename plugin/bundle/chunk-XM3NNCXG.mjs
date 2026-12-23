import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cdf/source.js
function cdfBytes(source) {
  if (typeof source === "string")
    throw new RenderError("E_INTERNAL", "the cdf stage got a text source");
  return source;
}

export {
  cdfBytes
};
