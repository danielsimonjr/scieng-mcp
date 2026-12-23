import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readLenient,
  routesToBrowser
} from "../chunk-E45SBBE2.mjs";
import "../chunk-MSMYPKLX.mjs";
import {
  readCappedScale
} from "../chunk-VOOB7U4K.mjs";
import "../chunk-5UFIP6ZJ.mjs";
import "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  MERMAID_NATIVE_PDF_BACKEND,
  drawMermaidInBrowser,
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
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/browser/backend-svg-image.js
var SVG_BACKENDS = {
  dot: () => import("../graph/backend-svg.mjs"),
  mermaid: () => import("../mermaid/backend-svg.mjs"),
  math: () => import("../math/backend-svg.mjs"),
  tikz: () => import("../tex/backend-svg.mjs"),
  plot: () => import("../plot/backend-svg.mjs"),
  csv: () => import("../plot/backend-svg.mjs"),
  tsv: () => import("../plot/backend-svg.mjs"),
  jcamp: () => import("../plot/backend-svg.mjs"),
  smiles: () => import("../chem/backend-svg.mjs"),
  mol: () => import("../chem/backend-svg.mjs"),
  sdf: () => import("../chem/backend-svg.mjs"),
  sysml: () => import("../sysml/backend-svg.mjs"),
  wavedrom: () => import("../wavedrom/backend-svg.mjs"),
  vcd: () => import("../vcd/backend-svg.mjs"),
  bpmn: () => import("../bpmn/backend-svg.mjs"),
  scxml: () => import("../scxml/backend-svg.mjs"),
  cmmn: () => import("../cmmn/backend-svg.mjs"),
  modelica: () => import("../modelica/backend-svg.mjs"),
  touchstone: () => import("../plot/backend-svg.mjs"),
  cdf: () => import("../plot/backend-svg.mjs"),
  newick: () => import("../newick/backend-svg.mjs"),
  dmn: () => import("../dmn/backend-svg.mjs"),
  mathml: () => import("../math/backend-mathml-svg.mjs"),
  graphml: () => import("../network/backend-svg.mjs"),
  gexf: () => import("../network/backend-svg.mjs"),
  geojson: () => import("../geojson/backend-svg.mjs"),
  wkt: () => import("../geojson/backend-svg.mjs"),
  gpx: () => import("../geojson/backend-svg.mjs"),
  dxf: () => import("../dxf/backend-svg.mjs")
};
async function render(request) {
  const format = request.format;
  if (!isImageFormat(format))
    throw new RenderError("E_INTERNAL", `this backend writes webp and jpeg, not ${format}`);
  const load = SVG_BACKENDS[request.type];
  if (load === void 0)
    throw new RenderError("E_INTERNAL", `no SVG backend draws ${request.type} for a ${format}`);
  const { scale: _scale, quality: _quality, ...rest } = request.options;
  const scale = readCappedScale(request.options);
  const quality = readQuality(request.options);
  browserPathOf(request.settings.browser);
  if (request.type === "mermaid" && routesToBrowser(sourceText(request.source))) {
    readLenient(rest, []);
    const out = await drawMermaidInBrowser(sourceText(request.source), format, request.settings, scale, quality);
    return { bytes: out.bytes, warnings: out.warnings, backend: out.backend };
  }
  const drawn = await (await load()).render({ ...request, format: "svg", options: rest });
  const image = await drawSvgToImage(new TextDecoder().decode(drawn.bytes), { format, quality, scale }, request.settings);
  return {
    bytes: image.bytes,
    warnings: [...drawn.warnings ?? [], ...image.warnings],
    ...request.type === "mermaid" ? { backend: MERMAID_NATIVE_PDF_BACKEND } : {}
  };
}
export {
  SVG_BACKENDS,
  render
};
