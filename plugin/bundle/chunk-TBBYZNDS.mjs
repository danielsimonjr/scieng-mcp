import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  cmmnToDot
} from "./chunk-47SAKZ7K.mjs";
import {
  readCmmn
} from "./chunk-TUNM7VFQ.mjs";
import {
  modelDotToSvg
} from "./chunk-5UFIP6ZJ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cmmn/render.js
async function renderCmmnSvg(source) {
  const model = readCmmn(source);
  const dot = await modelDotToSvg(cmmnToDot(model));
  return { svg: dot.svg, warnings: [...model.warnings, ...dot.warnings] };
}

export {
  renderCmmnSvg
};
