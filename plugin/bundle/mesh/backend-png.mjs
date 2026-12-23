import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  viewerPageHtml
} from "../chunk-JBKDIZHK.mjs";
import {
  render
} from "../chunk-YXOQ2FX4.mjs";
import "../chunk-TJJ2QRZS.mjs";
import "../chunk-XXEWVBTQ.mjs";
import "../chunk-DTHFLPJE.mjs";
import "../chunk-GSKMUKQ7.mjs";
import "../chunk-SZK632VU.mjs";
import "../chunk-EFQUZZHH.mjs";
import "../chunk-DW5PAEF6.mjs";
import "../chunk-KHJ5Y226.mjs";
import "../chunk-PAU3QJ4L.mjs";
import "../chunk-I6ZQJZNG.mjs";
import "../chunk-ONTQKR6T.mjs";
import "../chunk-A6TTJBHP.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  renderHtmlPage
} from "../chunk-Z7Y2KJDW.mjs";
import {
  THREE_MODULES
} from "../chunk-WKEI7PO3.mjs";
import "../chunk-TZ3H5FX7.mjs";
import "../chunk-FVSIYCRW.mjs";
import "../chunk-JOADKYUH.mjs";
import {
  readAsset
} from "../chunk-NLA5H3K4.mjs";
import {
  blockedWarnings,
  browserPathOf,
  parseImageOptions,
  rasterFormatOf
} from "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-GV4YAMIC.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/pinned-three.js
import { createHash } from "node:crypto";
function pinnedThree(assetsUrl) {
  const map = /* @__PURE__ */ new Map();
  for (const m of THREE_MODULES) {
    const bytes = readAsset(assetsUrl, m.file);
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (hash !== m.sha256) {
      throw new RenderError("E_INTEGRITY", `${m.file} has the SHA-256 ${hash}, not the pinned ${m.sha256}`);
    }
    map.set(m.url, { bytes, mime: m.mime });
  }
  return map;
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/backend-png.js
var PNG_KEYS = ["width", "height", "scale", "quality"];
async function render2(request, deps = {}) {
  const pngOptions = {};
  const meshOptions = {};
  for (const [key, value] of Object.entries(request.options)) {
    (PNG_KEYS.includes(key) ? pngOptions : meshOptions)[key] = value;
  }
  const format = rasterFormatOf(request.format);
  const size = parseImageOptions(pngOptions, format, request.settings.maxMemoryMb);
  const browser = browserPathOf(request.settings.browser);
  const pinned = pinnedThree(request.settings.assetsUrl);
  const glb = await render({ ...request, options: meshOptions }, deps);
  const out = await renderHtmlPage({
    html: viewerPageHtml(glb.bytes, { title: `${request.type} model`, controls: false }),
    format,
    width: size.width,
    height: size.height,
    scale: size.scale,
    quality: size.quality,
    maxMemoryMb: request.settings.maxMemoryMb,
    browser,
    timeoutMs: request.settings.timeoutMs,
    profileRemoveMs: request.settings.profileRemoveMs,
    pinned,
    awaitReady: true
  });
  return { bytes: out.bytes, warnings: [...glb.warnings ?? [], ...blockedWarnings(out.blocked, out.blockedCount)] };
}
export {
  render2 as render
};
