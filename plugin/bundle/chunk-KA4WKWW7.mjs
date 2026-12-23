import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  renderHtmlPage
} from "./chunk-Z7Y2KJDW.mjs";
import {
  SVG_PAGE_POLICY,
  mermaidPageHtml,
  svgPageHtml
} from "./chunk-JMDXZXTH.mjs";
import {
  MERMAID_CDN_URL,
  MERMAID_FILE,
  MERMAID_SHA256
} from "./chunk-WKEI7PO3.mjs";
import {
  readAsset
} from "./chunk-NLA5H3K4.mjs";
import {
  blockedWarnings,
  browserPathOf
} from "./chunk-PKXHKCPH.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/browser.js
import { createHash } from "node:crypto";
var MERMAID_BROWSER_BACKEND = "mermaid/browser/chromium";
var MERMAID_NATIVE_PDF_BACKEND = "mermaid/native+browser/chromium";
async function drawMermaidInBrowser(source, format, settings, scale = 1, quality) {
  const browser = browserPathOf(settings.browser);
  const base = {
    html: mermaidPageHtml(source, MERMAID_CDN_URL),
    browser,
    timeoutMs: settings.timeoutMs,
    profileRemoveMs: settings.profileRemoveMs,
    pinned: pinnedMermaid(settings.assetsUrl),
    awaitDone: true
  };
  const request = format === "png" || format === "webp" || format === "jpeg" ? { ...base, format, width: 0, height: 0, scale, quality, maxMemoryMb: settings.maxMemoryMb } : format === "pdf" ? { ...base, format: "pdf" } : { ...base, format: "svg" };
  const out = await renderHtmlPage(request);
  return { bytes: out.bytes, warnings: blockedWarnings(out.blocked, out.blockedCount), backend: MERMAID_BROWSER_BACKEND };
}
async function drawSvgToPdf(svg, settings) {
  const browser = browserPathOf(settings.browser);
  const out = await renderHtmlPage({
    html: svgPageHtml(svg),
    policy: SVG_PAGE_POLICY,
    fitToDiagram: true,
    format: "pdf",
    browser,
    timeoutMs: settings.timeoutMs,
    profileRemoveMs: settings.profileRemoveMs
  });
  return { bytes: out.bytes, warnings: blockedWarnings(out.blocked, out.blockedCount) };
}
async function drawSvgToImage(svg, image, settings) {
  const browser = browserPathOf(settings.browser);
  const out = await renderHtmlPage({
    html: svgPageHtml(svg),
    policy: SVG_PAGE_POLICY,
    fitToDiagram: true,
    rasterUnits: true,
    format: image.format,
    width: 0,
    height: 0,
    scale: image.scale,
    quality: image.quality,
    maxMemoryMb: settings.maxMemoryMb,
    browser,
    timeoutMs: settings.timeoutMs,
    profileRemoveMs: settings.profileRemoveMs
  });
  return { bytes: out.bytes, warnings: blockedWarnings(out.blocked, out.blockedCount) };
}
function pinnedMermaid(assetsUrl) {
  const bytes = readAsset(assetsUrl, MERMAID_FILE);
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (hash !== MERMAID_SHA256) {
    throw new RenderError("E_INTEGRITY", `${MERMAID_FILE} has the SHA-256 ${hash}, not the pinned ${MERMAID_SHA256}`);
  }
  return /* @__PURE__ */ new Map([[MERMAID_CDN_URL, { bytes, mime: "application/javascript" }]]);
}

export {
  MERMAID_NATIVE_PDF_BACKEND,
  drawMermaidInBrowser,
  drawSvgToPdf,
  drawSvgToImage
};
