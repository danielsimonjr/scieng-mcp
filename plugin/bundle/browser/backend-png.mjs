import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  renderHtmlPage
} from "../chunk-SR2U54JD.mjs";
import "../chunk-6EFT5NS7.mjs";
import "../chunk-AR67YSHY.mjs";
import "../chunk-KPDW6C6B.mjs";
import {
  blockedWarnings,
  browserPathOf,
  htmlSource,
  parsePngOptions
} from "../chunk-24YWW4HU.mjs";
import "../chunk-GV4YAMIC.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/browser/backend-png.js
async function render(request) {
  const options = parsePngOptions(request.options);
  const browser = browserPathOf(request.settings.browser);
  const out = await renderHtmlPage({
    html: htmlSource(request.source),
    format: "png",
    width: options.width,
    height: options.height,
    scale: options.scale,
    selector: options.selector,
    browser,
    timeoutMs: request.settings.timeoutMs,
    profileRemoveMs: request.settings.profileRemoveMs
  });
  return { bytes: out.bytes, warnings: [...out.warnings ?? [], ...blockedWarnings(out.blocked, out.blockedCount)] };
}
export {
  render
};
