import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  xmlSafe
} from "./chunk-5GOVO7M7.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/graph/text.js
function sourceText(source) {
  return typeof source === "string" ? source : new TextDecoder().decode(source);
}
function escapeDot(text) {
  return xmlSafe(text).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
function escapeRecord(text) {
  return xmlSafe(text).replace(/\\/g, "\\\\").replace(/[{}|<>"]/g, "\\$&");
}

export {
  sourceText,
  escapeDot,
  escapeRecord
};
