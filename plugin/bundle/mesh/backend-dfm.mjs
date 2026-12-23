import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  WALL_SECTIONS,
  assertFinite,
  measureCad,
  readCadRequest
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
import "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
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

// node_modules/@danielsimonjr/sciengjs/dist/mesh/dfm.js
var DFM_DEFAULTS = { overhang: 45, minWall: 0.8, minGap: 0.5 };
var LISTED_SECTIONS = 10;
function supportArea(positions, triangles, minZ, overhang) {
  const limit = -Math.sin(overhang * Math.PI / 180);
  const bed = minZ + 1e-6 * Math.max(1, Math.abs(minZ));
  let total = 0;
  for (let t = 0; t < triangles.length; t += 3) {
    const a = triangles[t] * 3;
    const b = triangles[t + 1] * 3;
    const c = triangles[t + 2] * 3;
    if (positions[a + 2] <= bed && positions[b + 2] <= bed && positions[c + 2] <= bed)
      continue;
    const ux = positions[b] - positions[a];
    const uy = positions[b + 1] - positions[a + 1];
    const uz = positions[b + 2] - positions[a + 2];
    const vx = positions[c] - positions[a];
    const vy = positions[c + 1] - positions[a + 1];
    const vz = positions[c + 2] - positions[a + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz);
    if (length > 0 && nz / length < limit - normalTolerance(positions, a, b, c, ux, uy, uz, vx, vy, vz, length))
      total += length / 2;
  }
  return total;
}
var FLOAT32_ROUNDING = 2 ** -24;
function normalTolerance(p, a, b, c, ux, uy, uz, vx, vy, vz, length) {
  let largest = 0;
  for (const i of [a, b, c])
    largest = Math.max(largest, Math.abs(p[i]), Math.abs(p[i + 1]), Math.abs(p[i + 2]));
  return 8 * FLOAT32_ROUNDING * largest * (Math.hypot(ux, uy, uz) + Math.hypot(vx, vy, vz)) / length;
}
function fixed(value) {
  const rounded = Number(value.toFixed(3));
  return String(rounded === 0 ? 0 : rounded);
}
function listSections(lines, heading, sections, word) {
  lines.push("", `## ${heading}`, "");
  for (const axis of ["X", "Y", "Z"]) {
    const onAxis = sections.filter((section) => section.axis === axis);
    for (const s of onAxis.slice(0, LISTED_SECTIONS))
      lines.push(`- ${axis} = ${fixed(s.at)} mm: ${fixed(s.area)} mm\xB2 ${word}`);
    if (onAxis.length > LISTED_SECTIONS)
      lines.push(`- and ${onAxis.length - LISTED_SECTIONS} more sections on ${axis}`);
  }
}
function writeDfmReport(measures, options) {
  const size = measures.max.map((high, i) => fixed(high - measures.min[i])).join(" x ");
  const support = supportArea(measures.positions, measures.triangles, measures.min[2], options.overhang);
  const supportText = fixed(support);
  const sections = 3 * WALL_SECTIONS;
  const lines = [
    "# Design for manufacture",
    "",
    "| Measure | Value |",
    "| --- | --- |",
    `| Size (X x Y x Z) | ${size} mm |`,
    `| Volume | ${fixed(measures.volume)} mm\xB3 |`,
    `| Surface area | ${fixed(measures.area)} mm\xB2 |`,
    "",
    "| Check | Result | Value | Limit |",
    "| --- | --- | --- | --- |",
    `| Overhang | ${support > 0 ? "fail" : "pass"} | ${supportText} mm\xB2 needs support | ${fixed(options.overhang)}\xB0 from the vertical |`,
    `| Minimum wall | ${measures.thin.length === 0 ? "pass" : "fail"} | ${measures.thin.length} of ${sections} sections have a thin region | ${fixed(options.minWall)} mm |`,
    `| Minimum gap | ${measures.narrow.length === 0 ? "pass" : "fail"} | ${measures.narrow.length} of ${sections} sections have a narrow gap | ${fixed(options.minGap)} mm |`
  ];
  if (measures.thin.length > 0)
    listSections(lines, "Thin walls", measures.thin, "thin");
  if (measures.narrow.length > 0)
    listSections(lines, "Narrow gaps", measures.narrow, "narrow");
  return new TextEncoder().encode(lines.join("\n") + "\n");
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/backend-dfm.js
function readDfmOptions(options) {
  for (const key of Object.keys(options)) {
    if (key !== "overhang" && key !== "minWall" && key !== "minGap")
      throw new RenderError("E_INPUT", `cad to md takes no option ${key}`);
  }
  const { overhang = DFM_DEFAULTS.overhang, minWall = DFM_DEFAULTS.minWall, minGap = DFM_DEFAULTS.minGap } = options;
  if (typeof overhang !== "number" || !(overhang > 0 && overhang < 90)) {
    throw new RenderError("E_INPUT", "option overhang must be a number larger than 0 and smaller than 90");
  }
  if (typeof minWall !== "number" || !Number.isFinite(minWall) || minWall <= 0) {
    throw new RenderError("E_INPUT", "option minWall must be a finite number larger than 0");
  }
  if (typeof minGap !== "number" || !Number.isFinite(minGap) || minGap <= 0) {
    throw new RenderError("E_INPUT", "option minGap must be a finite number larger than 0");
  }
  return { overhang, minWall, minGap };
}
function assertMeasuresFinite(measures) {
  assertFinite("md", "the bounding box minimum", measures.min);
  assertFinite("md", "the bounding box maximum", measures.max);
  assertFinite("md", "the volume and the area", [measures.volume, measures.area]);
  assertFinite("md", "the vertex positions", measures.positions, true);
  for (const [name, list] of [["thin sections", measures.thin], ["narrow sections", measures.narrow]]) {
    list.forEach((section, i) => assertFinite("md", `${name}[${i}]`, [section.at, section.area]));
  }
}
async function render(request, deps = {}) {
  const options = readDfmOptions(request.options);
  const measure = deps.measure ?? measureCad;
  const measures = await measure(readCadRequest(request), request.settings.maxCadFacets, options.minWall, options.minGap);
  assertMeasuresFinite(measures);
  return { bytes: writeDfmReport(measures, options) };
}
export {
  assertMeasuresFinite,
  render
};
