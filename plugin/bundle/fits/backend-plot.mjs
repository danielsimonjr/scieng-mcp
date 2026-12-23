import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readContent,
  renderTable
} from "../chunk-QVDMSDFA.mjs";
import "../chunk-DDR6TQGL.mjs";
import "../chunk-YGQETDUJ.mjs";
import "../chunk-I6ZQJZNG.mjs";
import "../chunk-ONTQKR6T.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/fits/backend-plot.js
async function render(request) {
  const { file, content } = readContent(request);
  if (content.kind !== "table")
    throw new RenderError("E_INTERNAL", `the content of a fits render to ${request.format} is not a table`);
  return renderTable(request, file, content.unit);
}
export {
  render
};
