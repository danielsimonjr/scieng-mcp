import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  sourceText
} from "./chunk-XZ2F7JX4.mjs";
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
  const { mathToSvg } = await import("./tex-I3VS2KF3.mjs");
  return mathToSvg(source, { display: true, maxChemChars: request.settings.maxChemChars });
}
async function mathmlRequestToSvg(request) {
  const { readMathml } = await import("./mathml-WG4SWY7H.mjs");
  const checked = readMathml(sourceText(request.source), request.settings.maxMathChars);
  const { drawMathml } = await import("./mathml-draw-DASD4VKY.mjs");
  const drawn = drawMathml(checked.text);
  return { svg: drawn.svg, warnings: [...checked.warnings, ...drawn.warnings] };
}

export {
  checkMathChars,
  requestToSvg,
  mathmlRequestToSvg
};
