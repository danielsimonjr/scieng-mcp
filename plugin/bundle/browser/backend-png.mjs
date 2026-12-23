import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  renderHtmlPage
} from "../chunk-Z7Y2KJDW.mjs";
import "../chunk-TZ3H5FX7.mjs";
import "../chunk-FVSIYCRW.mjs";
import "../chunk-JOADKYUH.mjs";
import "../chunk-NLA5H3K4.mjs";
import {
  blockedWarnings,
  browserPathOf,
  htmlSource,
  parseImageOptions,
  rasterFormatOf
} from "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-GV4YAMIC.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/browser/backend-png.js
async function render(request) {
  const format = rasterFormatOf(request.format);
  const options = parseImageOptions(request.options, format, request.settings.maxMemoryMb);
  const browser = browserPathOf(request.settings.browser);
  const out = await renderHtmlPage({
    html: htmlSource(request.source),
    format,
    width: options.width,
    height: options.height,
    scale: options.scale,
    selector: options.selector,
    quality: options.quality,
    maxMemoryMb: request.settings.maxMemoryMb,
    browser,
    timeoutMs: request.settings.timeoutMs,
    profileRemoveMs: request.settings.profileRemoveMs
  });
  return { bytes: out.bytes, warnings: [...out.warnings ?? [], ...blockedWarnings(out.blocked, out.blockedCount)] };
}
export {
  render
};
