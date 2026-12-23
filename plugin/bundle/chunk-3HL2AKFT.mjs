import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/reader.js
var SHAPES_SPEC = "shapes";
var ENUM_PREFIX = "enum:";
var AXIS_KEY_PATTERN = /^(x|y)axis([2-9]|[1-9]\d+)?$/;
var AXIS_ID_PATTERN = /^[xy]([2-9]|[1-9]\d+)?$/;
var TICKFORMAT_PATTERN = /^\.(\d|1\d|20)f$/;
var TOP_LEVEL_KEYS = ["data", "layout"];
var TRACE_SPECS = /* @__PURE__ */ new Map([
  ["type", "enum:scatter"],
  ["mode", "enum:lines|markers|lines+markers|markers+text|text"],
  ["x", "numberArray"],
  ["y", "numberArray"],
  ["name", "string"],
  ["text", "stringOrStringArray"],
  [
    "textposition",
    "enum:top left|top center|top right|middle left|middle center|middle right|bottom left|bottom center|bottom right"
  ],
  ["line.color", "string"],
  ["line.width", "number"],
  ["line.dash", "enum:solid|dot|dash|longdash|dashdot"],
  ["marker.size", "number"],
  ["marker.color", "string"],
  ["marker.symbol", "enum:circle|square|diamond|cross|x|triangle-up"],
  ["xaxis", "axisId:x"],
  ["yaxis", "axisId:y"],
  ["showlegend", "boolean"]
]);
var LAYOUT_SPECS = /* @__PURE__ */ new Map([
  ["title.text", "string"],
  ["width", "positiveNumber"],
  ["height", "positiveNumber"],
  ["paper_bgcolor", "string"],
  ["plot_bgcolor", "string"],
  ["font.color", "string"],
  ["font.size", "number"],
  ["showlegend", "boolean"],
  ["grid.rows", "int"],
  ["grid.columns", "int"],
  ["grid.pattern", "enum:independent|coupled"],
  ["shapes", SHAPES_SPEC]
]);
var AXIS_SPECS = /* @__PURE__ */ new Map([
  ["type", "enum:linear|log|date"],
  ["title.text", "string"],
  ["range", "pair"],
  ["dtick", "positiveNumber"],
  ["tickformat", "tickformat"],
  ["gridcolor", "string"],
  ["zeroline", "boolean"],
  ["zerolinecolor", "string"],
  ["matches", "axisId"]
]);
var SHAPE_SPECS = /* @__PURE__ */ new Map([
  ["type", "enum:line|rect"],
  ["xref", "string"],
  ["yref", "string"],
  ["x0", "number"],
  ["x1", "number"],
  ["y0", "number"],
  ["y1", "number"],
  ["line.color", "string"],
  ["line.width", "number"],
  ["fillcolor", "string"]
]);
function inputError(message) {
  return new RenderError("E_INPUT", message);
}
function report(ctx, message) {
  if (ctx.faults === void 0)
    throw inputError(message);
  ctx.faults.push(message);
}
function unknownKey(ctx, message) {
  if (ctx.lenient)
    ctx.warnings.push(message);
  else
    report(ctx, message);
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}
function validateValue(value, spec, path) {
  switch (spec) {
    case "string":
      if (typeof value !== "string")
        throw inputError(`${path} must be a string`);
      return;
    case "number":
      if (!isNumber(value))
        throw inputError(`${path} must be a number`);
      return;
    case "positiveNumber":
      if (!isNumber(value) || value <= 0)
        throw inputError(`${path} must be a number above zero`);
      return;
    case "tickformat":
      if (typeof value !== "string" || !TICKFORMAT_PATTERN.test(value)) {
        throw inputError(`${path} must be ".Nf" with N from 0 to 20 (got ${String(value)})`);
      }
      return;
    case "axisId":
      if (typeof value !== "string" || !AXIS_ID_PATTERN.test(value)) {
        throw inputError(`${path} must be an axis id such as x, y or x2 (got ${String(value)})`);
      }
      return;
    case "axisId:x":
    case "axisId:y":
      if (typeof value !== "string" || !AXIS_ID_PATTERN.test(value) || value[0] !== spec.slice(-1)) {
        throw inputError(`${path} must be an axis id such as ${spec.slice(-1)} or ${spec.slice(-1)}2 (got ${String(value)})`);
      }
      return;
    case "boolean":
      if (typeof value !== "boolean")
        throw inputError(`${path} must be a boolean`);
      return;
    case "int":
      if (!isNumber(value) || !Number.isInteger(value) || value <= 0) {
        throw inputError(`${path} must be a positive integer`);
      }
      return;
    case "numberArray":
      if (!Array.isArray(value))
        throw inputError(`${path} must be an array of numbers`);
      for (let index = 0; index < value.length; index += 1) {
        if (!isNumber(value[index]))
          throw inputError(`${path}[${index}] must be a finite number`);
      }
      return;
    case "stringOrStringArray":
      if (typeof value === "string")
        return;
      if (!Array.isArray(value) || !value.every((entry) => typeof entry === "string")) {
        throw inputError(`${path} must be a string or an array of strings`);
      }
      return;
    case "pair":
      if (!Array.isArray(value) || value.length !== 2 || !value.every(isNumber)) {
        throw inputError(`${path} must be an array of exactly two numbers`);
      }
      return;
    default:
      if (spec.startsWith(ENUM_PREFIX)) {
        const allowed = spec.slice(ENUM_PREFIX.length).split("|");
        if (typeof value !== "string" || !allowed.includes(value)) {
          throw inputError(`${path} must be one of ${allowed.join(", ")}`);
        }
        return;
      }
      throw inputError(`${path} has unsupported validation spec`);
  }
}
function readLevel(source, path, specs, ctx) {
  const leafSpecs = /* @__PURE__ */ new Map();
  const childSpecs = /* @__PURE__ */ new Map();
  for (const [dottedKey, spec] of specs) {
    const separator = dottedKey.indexOf(".");
    if (separator >= 0) {
      const head = dottedKey.slice(0, separator);
      let child = childSpecs.get(head);
      if (child === void 0) {
        child = /* @__PURE__ */ new Map();
        childSpecs.set(head, child);
      }
      child.set(dottedKey.slice(separator + 1), spec);
    } else {
      leafSpecs.set(dottedKey, spec);
    }
  }
  const result = {};
  for (const key of Object.keys(source)) {
    const value = source[key];
    const keyPath = `${path}.${key}`;
    const leafSpec = leafSpecs.get(key);
    if (leafSpec !== void 0) {
      if (leafSpec === SHAPES_SPEC) {
        result[key] = readShapes(value, keyPath, ctx);
      } else {
        checkValue(value, leafSpec, keyPath, ctx);
        result[key] = value;
      }
      continue;
    }
    const childSpec = childSpecs.get(key);
    if (childSpec !== void 0) {
      if (!isRecord(value))
        report(ctx, `${keyPath} must be an object`);
      else
        result[key] = readLevel(value, keyPath, childSpec, ctx);
      continue;
    }
    unknownKey(ctx, `unknown plot figure key ${keyPath}`);
  }
  return result;
}
function checkValue(value, spec, path, ctx) {
  try {
    validateValue(value, spec, path);
  } catch (error) {
    if (ctx.faults === void 0 || !(error instanceof RenderError))
      throw error;
    ctx.faults.push(error.message);
  }
}
function readShapes(value, path, ctx) {
  const shapes = [];
  if (!Array.isArray(value)) {
    report(ctx, `${path} must be an array of shape objects`);
    return shapes;
  }
  for (let index = 0; index < value.length; index += 1) {
    const element = value[index];
    const elementPath = `${path}[${index}]`;
    if (!isRecord(element))
      report(ctx, `${elementPath} must be an object`);
    else
      shapes.push(readLevel(element, elementPath, SHAPE_SPECS, ctx));
  }
  return shapes;
}
function buildLayoutSpecs(layout) {
  const specs = new Map(LAYOUT_SPECS);
  for (const key of Object.keys(layout)) {
    if (!AXIS_KEY_PATTERN.test(key))
      continue;
    for (const [subKey, subSpec] of AXIS_SPECS)
      specs.set(`${key}.${subKey}`, subSpec);
  }
  return specs;
}
function readPlotFigure(input, options) {
  const warnings = [];
  const ctx = { lenient: options?.lenient === true, warnings, faults: options?.faults };
  let parsed = input;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw inputError(`plot figure is not valid JSON text: ${detail}`);
    }
  }
  if (!isRecord(parsed))
    throw inputError('plot figure must be an object with "data" and "layout" keys');
  if (!Array.isArray(parsed.data))
    throw inputError('plot figure "data" must be an array of traces');
  for (const key of Object.keys(parsed)) {
    if (TOP_LEVEL_KEYS.includes(key))
      continue;
    unknownKey(ctx, `unknown plot figure key ${key}: a figure holds only data and layout`);
  }
  const layoutSource = parsed.layout;
  if (layoutSource !== void 0 && layoutSource !== null && !isRecord(layoutSource)) {
    throw inputError('plot figure "layout" must be an object');
  }
  const rawTraces = parsed.data;
  const data = [];
  for (let index = 0; index < rawTraces.length; index += 1) {
    const trace = rawTraces[index];
    if (!isRecord(trace))
      report(ctx, `data[${index}] must be an object`);
    else
      data.push(readLevel(trace, `data[${index}]`, TRACE_SPECS, ctx));
  }
  const layoutRoot = isRecord(layoutSource) ? layoutSource : {};
  const layout = readLevel(layoutRoot, "layout", buildLayoutSpecs(layoutRoot), ctx);
  return { figure: { data, layout }, warnings };
}

export {
  readPlotFigure
};
