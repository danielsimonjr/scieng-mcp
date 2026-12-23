import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import {
  plotInput
} from "../chunk-C7TASSAH.mjs";
import {
  readJcamp
} from "../chunk-C4PLRLQU.mjs";
import "../chunk-XM3NNCXG.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import {
  plotToSvg
} from "../chunk-BM4YN4FG.mjs";
import {
  readPlotFigure
} from "../chunk-3HL2AKFT.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/structure.js
function rec(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
}
function text(value) {
  return typeof value === "string" && value !== "" ? value : void 0;
}
function axisKey(id) {
  return `${id[0]}axis${id.slice(1)}`;
}
function axisId(key) {
  const match = /^([xy])axis(\d*)$/.exec(key);
  return match === null ? void 0 : `${match[1]}${match[2]}`;
}
function axisOf(id, layout) {
  const config = rec(layout[axisKey(id)]);
  const title = text(rec(config.title).text);
  const range = Array.isArray(config.range) && config.range.length === 2 ? [config.range[0], config.range[1]] : void 0;
  return { id, type: config.type === "log" ? "log" : "linear", ...config.type === "date" ? { type: "date" } : {}, ...title === void 0 ? {} : { title }, ...range === void 0 ? {} : { range } };
}
function plotStructure(figure, source) {
  const ids = [];
  const use = (id) => {
    if (!ids.includes(id))
      ids.push(id);
    return id;
  };
  const traces = figure.data.map((trace) => {
    const name = text(trace.name);
    const mode = text(trace.mode);
    const count = Array.isArray(trace.y) ? trace.y.length : Array.isArray(trace.x) ? trace.x.length : 0;
    const xaxis = use(text(trace.xaxis) ?? "x");
    const yaxis = use(text(trace.yaxis) ?? "y");
    return { type: "scatter", ...name === void 0 ? {} : { name }, ...mode === void 0 ? {} : { mode }, points: count, xaxis, yaxis };
  });
  for (const key of Object.keys(figure.layout)) {
    const id = axisId(key);
    if (id !== void 0)
      use(id);
  }
  const title = text(rec(figure.layout.title).text);
  return {
    schema: "plot",
    version: STRUCTURE_VERSION,
    source,
    ...title === void 0 ? {} : { title },
    traces,
    axes: ids.map((id) => axisOf(id, figure.layout))
  };
}

// node_modules/@danielsimonjr/sciengjs/dist/plot/backend-json.js
async function render(request) {
  const { source, lenient, warnings: first } = plotInput(request, ["lenient"]);
  const { figure, warnings } = readPlotFigure(source, { lenient });
  const drawn = plotToSvg(figure);
  const type = request.type;
  const structure = plotStructure(figure, type === "csv" || type === "tsv" || type === "touchstone" || type === "jcamp" ? type : "plot");
  if (type === "jcamp")
    structure.records = readJcamp(String(request.source)).records;
  const out = writeStructure(structure, request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings([...first, ...warnings, ...drawn.warnings], out.warnings) };
}
export {
  render
};
