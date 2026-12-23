import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  scxmlToDot
} from "./chunk-KTXTOENL.mjs";
import {
  readScxml
} from "./chunk-7X6TIBCF.mjs";
import {
  modelDotToSvg
} from "./chunk-5UFIP6ZJ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/scxml/render.js
async function renderScxmlSvg(source) {
  const model = readScxml(source);
  const dot = await modelDotToSvg(scxmlToDot(model));
  return { svg: dot.svg, warnings: [...model.warnings, ...dot.warnings] };
}

export {
  renderScxmlSvg
};
