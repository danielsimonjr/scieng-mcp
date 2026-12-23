import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readSysmlOptions,
  sysmlToDot
} from "./chunk-4PEX4OJD.mjs";
import {
  parseSysml
} from "./chunk-6SAO4FTH.mjs";
import {
  modelDotToSvg
} from "./chunk-5UFIP6ZJ.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  holdsForbiddenChar
} from "./chunk-RMJ3GGDT.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/sysml/render.js
async function renderSysmlSvg(source, options) {
  const opts = readSysmlOptions(options);
  const model = parseSysml(source, opts.lenient);
  const dot = await modelDotToSvg(sysmlToDot(model, opts));
  const chars = holdsForbiddenChar(source) && !dot.warnings.includes(FORBIDDEN_CHAR_WARNING) ? [FORBIDDEN_CHAR_WARNING] : [];
  return { svg: dot.svg, warnings: [...model.warnings, ...chars, ...dot.warnings] };
}

export {
  renderSysmlSvg
};
