import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readLenient,
  renderMermaidSvg,
  routesToBrowser
} from "../chunk-GLJBQBX4.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-MSMYPKLX.mjs";
import "../chunk-H343SDQN.mjs";
import "../chunk-FPAFDKFY.mjs";
import {
  sourceText
} from "../chunk-AX43IZZD.mjs";
import {
  drawMermaidInBrowser
} from "../chunk-US7QPTL4.mjs";
import "../chunk-Z3AOFCQQ.mjs";
import "../chunk-WKEI7PO3.mjs";
import "../chunk-J4WE5VJS.mjs";
import "../chunk-XVKYXYIL.mjs";
import "../chunk-AC2U55W2.mjs";
import "../chunk-XGWTATPC.mjs";
import "../chunk-24YWW4HU.mjs";
import "../chunk-GV4YAMIC.mjs";
import {
  sanitizeSvg
} from "../chunk-5GOVO7M7.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/backend-svg.js
async function render(request) {
  const source = sourceText(request.source);
  if (routesToBrowser(source)) {
    readLenient(request.options, []);
    const out = await drawMermaidInBrowser(source, "svg", request.settings);
    const clean = sanitizeSvg(new TextDecoder().decode(out.bytes));
    return { bytes: new TextEncoder().encode(clean.svg), warnings: [...out.warnings, ...clean.warnings], backend: out.backend };
  }
  const result = await renderMermaidSvg(source, request.options);
  return { bytes: new TextEncoder().encode(result.svg), warnings: result.warnings };
}
export {
  render
};
