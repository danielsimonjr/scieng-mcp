import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  jcampToFigure
} from "./chunk-C4PLRLQU.mjs";
import {
  cdfBytes
} from "./chunk-XM3NNCXG.mjs";
import {
  cdfToFigure
} from "./chunk-IOXKHPU7.mjs";
import {
  touchstoneToFigure
} from "./chunk-M7ZXHFE6.mjs";
import {
  tableToFigure
} from "./chunk-HS5GHDOQ.mjs";
import {
  plotToSvg
} from "./chunk-BM4YN4FG.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cdf/plot-input.js
var CDF_OPTIONS = ["x", "y", "time", "title"];
function cdfPlotInput(request, extra) {
  const options = {};
  for (const [key, value] of Object.entries(request.options)) {
    if (CDF_OPTIONS.includes(key))
      options[key] = value;
    else if (!extra.includes(key))
      throw new RenderError("E_INPUT", `cdf takes no option ${key}`);
  }
  const read = cdfToFigure(cdfBytes(request.source), options);
  return { source: read.figure, lenient: false, warnings: read.warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/plot/backend-svg.js
function readPlotOptions(options, allowed) {
  for (const key of Object.keys(options)) {
    if (!allowed.includes(key))
      throw new RenderError("E_INPUT", "plot takes no option " + key);
  }
  const lenient = options.lenient;
  if (lenient !== void 0 && typeof lenient !== "boolean") {
    throw new RenderError("E_INPUT", "option lenient must be true or false");
  }
  return { lenient: lenient === true };
}
var TABLE_OPTIONS = ["x", "y", "type", "header", "title"];
var TOUCHSTONE_OPTIONS = ["ports", "view", "params", "title"];
function plotInput(request, allowed, extra = []) {
  const type = request.type;
  if (type === "jcamp") {
    for (const key of Object.keys(request.options)) {
      if (!extra.includes(key))
        throw new RenderError("E_INPUT", `jcamp takes no option ${key}`);
    }
    return { source: jcampToFigure(String(request.source)).figure, lenient: false, warnings: [] };
  }
  if (type === "cdf")
    return cdfPlotInput(request, extra);
  if (type !== "csv" && type !== "tsv" && type !== "touchstone") {
    return { source: String(request.source), lenient: readPlotOptions(request.options, allowed).lenient, warnings: [] };
  }
  const names = type === "touchstone" ? TOUCHSTONE_OPTIONS : TABLE_OPTIONS;
  const options = {};
  for (const [key, value] of Object.entries(request.options)) {
    if (names.includes(key))
      options[key] = value;
    else if (!extra.includes(key))
      throw new RenderError("E_INPUT", `${type} takes no option ${key}`);
  }
  if (type === "touchstone") {
    const read = touchstoneToFigure(String(request.source), options);
    return { source: read.figure, lenient: false, warnings: read.warnings };
  }
  return { source: tableToFigure(String(request.source), type === "tsv" ? "	" : ",", options), lenient: false, warnings: [] };
}
async function render(request) {
  const { source, lenient, warnings } = plotInput(request, ["lenient"]);
  const result = plotToSvg(source, { lenient });
  return { bytes: new TextEncoder().encode(result.svg), warnings: [...warnings, ...result.warnings] };
}

export {
  readPlotOptions,
  plotInput,
  render
};
