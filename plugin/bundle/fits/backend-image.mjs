import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readContent,
  renderFitsPng,
  renderTable
} from "../chunk-QVDMSDFA.mjs";
import {
  fitsBytes
} from "../chunk-DDR6TQGL.mjs";
import "../chunk-YGQETDUJ.mjs";
import "../chunk-I6ZQJZNG.mjs";
import "../chunk-ONTQKR6T.mjs";
import {
  drawSvgToImage
} from "../chunk-KA4WKWW7.mjs";
import "../chunk-Z7Y2KJDW.mjs";
import "../chunk-JMDXZXTH.mjs";
import "../chunk-WKEI7PO3.mjs";
import "../chunk-TZ3H5FX7.mjs";
import "../chunk-FVSIYCRW.mjs";
import "../chunk-JOADKYUH.mjs";
import "../chunk-NLA5H3K4.mjs";
import {
  browserPathOf,
  isImageFormat,
  readQuality
} from "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-GV4YAMIC.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import {
  sanitizeSvg
} from "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/fits/backend-image.js
import { Buffer } from "node:buffer";
function pngInSvg(png, width, height) {
  const data = Buffer.from(png.buffer, png.byteOffset, png.byteLength).toString("base64");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image width="${width}" height="${height}" href="data:image/png;base64,${data}"/></svg>`;
}
async function render(request) {
  const format = request.format;
  if (!isImageFormat(format))
    throw new RenderError("E_INTERNAL", `this backend writes webp and jpeg, not ${format}`);
  const { quality: _quality, ...rest } = request.options;
  const quality = readQuality(request.options);
  browserPathOf(request.settings.browser);
  const { file, content } = readContent(request);
  if (content.kind === "table")
    return renderTable(request, file, content.unit);
  const drawn = renderFitsPng(fitsBytes(request.source), rest, request.settings.maxMemoryMb);
  const clean = sanitizeSvg(pngInSvg(drawn.png, drawn.width, drawn.height));
  const image = await drawSvgToImage(clean.svg, { format, quality, scale: 1 }, request.settings);
  return { bytes: image.bytes, warnings: [...drawn.warnings, ...clean.warnings, ...image.warnings] };
}
export {
  pngInSvg,
  render
};
