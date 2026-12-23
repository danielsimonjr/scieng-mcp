import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  renderWavedromSvg
} from "./chunk-6SAGKRTU.mjs";
import {
  drawSvgToPdf
} from "./chunk-KA4WKWW7.mjs";
import {
  MAX_SIDE
} from "./chunk-PKXHKCPH.mjs";
import {
  sourceText
} from "./chunk-XZ2F7JX4.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/wavedrom/backend-pdf.js
async function timingDiagramToPdf(result, settings) {
  if (result.width > MAX_SIDE || result.height > MAX_SIDE) {
    throw new RenderError("E_LIMIT", `the pdf page of a timing diagram is at most ${MAX_SIDE} CSS pixels on each side; this diagram has width ${result.width} and height ${result.height}`);
  }
  const draw = await drawSvgToPdf(result.svg, settings);
  return { bytes: draw.bytes, warnings: [...result.warnings, ...draw.warnings] };
}
async function render(request) {
  return timingDiagramToPdf(renderWavedromSvg(sourceText(request.source)), request.settings);
}

export {
  timingDiagramToPdf,
  render
};
