import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  buildDocument,
  readStrict
} from "../chunk-V4RSKZAZ.mjs";
import "../chunk-4RXHFECK.mjs";
import "../chunk-M6UYHGQQ.mjs";
import "../chunk-JMDXZXTH.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/markdown/backend-html.js
async function render(request) {
  const strict = readStrict(request.options, "html");
  const page = await buildDocument(sourceText(request.source), strict, request.settings);
  return { bytes: new TextEncoder().encode(page.html), warnings: page.warnings };
}
export {
  render
};
