import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  DXF_MAX_SIDE,
  DXF_MIN_SIDE,
  drawDxf
} from "./chunk-MIDVB72V.mjs";
import {
  expandDrawing
} from "./chunk-DJBWQHFN.mjs";
import {
  readDxf
} from "./chunk-Z7EQRFG7.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  holdsForbiddenChar,
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dxf/render.js
function readSide(options, name) {
  const value = options[name];
  if (value === void 0)
    return void 0;
  if (typeof value !== "number" || !Number.isInteger(value) || value < DXF_MIN_SIDE || value > DXF_MAX_SIDE) {
    throw new RenderError("E_INPUT", `option ${name} must be a whole number from ${DXF_MIN_SIDE} to ${DXF_MAX_SIDE}`);
  }
  return value;
}
function readDxfPage(options) {
  const width = readSide(options, "width");
  const height = readSide(options, "height");
  const page = { ...width === void 0 ? {} : { width }, ...height === void 0 ? {} : { height } };
  if (options.layers !== void 0) {
    const names = typeof options.layers === "string" ? options.layers.split(",").map((name) => name.trim()) : [""];
    if (names.includes(""))
      throw new RenderError("E_INPUT", "option layers must be a list of layer names with a comma between the names");
    page.layers = names;
  }
  return page;
}
function renderDxfSvg(source, options) {
  const drawing = readDxf(source);
  for (const name of options.layers ?? []) {
    if (!drawing.layers.has(name))
      throw new RenderError("E_INPUT", `option layers names the layer ${name}, and the drawing has no such layer`);
  }
  const expansion = expandDrawing(drawing, options.layers === void 0 ? void 0 : new Set(options.layers));
  const drawn = drawDxf(expansion.shapes, options);
  const clean = sanitizeSvg(drawn.svg);
  const warnings = [...drawing.warnings, ...expansion.warnings, ...clean.warnings];
  if (holdsForbiddenChar(expansion.shapes.map((shape) => shape.kind === "text" ? shape.text : "")) && !warnings.includes(FORBIDDEN_CHAR_WARNING))
    warnings.push(FORBIDDEN_CHAR_WARNING);
  return { svg: clean.svg, width: drawn.width, height: drawn.height, warnings };
}

export {
  readDxfPage,
  renderDxfSvg
};
