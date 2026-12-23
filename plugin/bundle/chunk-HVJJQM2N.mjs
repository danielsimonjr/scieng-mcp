import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_SDF_COLUMNS,
  MAX_SDF_GRID,
  MAX_SDF_NAME_CHARS,
  MAX_SDF_RECORDS,
  checkMolfile,
  checkSdfRecord,
  checkSmiles,
  readSdf,
  selectSdfRecord
} from "./chunk-QLBIYINC.mjs";
import {
  stackOverflowError
} from "./chunk-M6UYHGQQ.mjs";
import {
  describeThrown
} from "./chunk-JOADKYUH.mjs";
import {
  inRange
} from "./chunk-WFPHQFV4.mjs";
import {
  sourceText
} from "./chunk-XZ2F7JX4.mjs";
import {
  escapeXml,
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/chem/draw.js
var CHEM_CANVAS_WIDTH = 800;
var CHEM_CANVAS_HEIGHT = 600;
var CHEM_MARGIN = 10;
var SVG_ID = "chem";
var CANVAS = { width: CHEM_CANVAS_WIDTH, height: CHEM_CANVAS_HEIGHT, id: SVG_ID };
function styleOf(id) {
  return `  <style> #${id} text {font-family: sans-serif;} #${id} line { stroke-linecap:round; } #${id} polygon { stroke-linejoin:round; } </style>`;
}
var DRAW_OPTIONS = { autoCrop: true, autoCropMargin: CHEM_MARGIN, suppressChiralText: true };
var toolkit;
function loadChemToolkit() {
  if (toolkit === void 0) {
    const started = import("./openchemlib-IHJPO4TK.mjs").then((module) => module, (err) => {
      throw new RenderError("E_STAGE_MISSING", "the chemistry toolkit openchemlib cannot load: " + describeThrown(err));
    });
    toolkit = started;
    started.catch(() => {
      if (toolkit === started)
        toolkit = void 0;
    });
  }
  return toolkit;
}
function cleanToolkitSvg(svg, id = SVG_ID) {
  const style = styleOf(id);
  const lines = [];
  for (const line of svg.split("\n")) {
    if (line.includes('class="event"'))
      continue;
    lines.push(line.trimStart().startsWith("<style") ? style : line);
  }
  return lines.join("\n");
}
function drawChecked(molecules, type, text, what, canvas = CANVAS) {
  let raw;
  try {
    const molecule = type === "smiles" ? molecules.fromSmiles(text) : molecules.fromMolfile(text);
    if (molecule.getAllAtoms() === 0)
      throw new Error("the structure has no atom");
    raw = molecule.toSVG(canvas.width, canvas.height, canvas.id, DRAW_OPTIONS);
  } catch (err) {
    const overflow = stackOverflowError(err);
    if (overflow !== void 0)
      throw overflow;
    throw new RenderError("E_INPUT", `the toolkit cannot read the ${what}: ${toolkitMessage(err)}`);
  }
  return cleanToolkitSvg(raw, canvas.id);
}
async function chemToSvg(type, source, load = loadChemToolkit) {
  const checked = type === "smiles" ? checkSmiles(source) : checkMolfile(source);
  const { Molecule } = await load();
  const clean = sanitizeSvg(drawChecked(Molecule, type, checked.text, type === "smiles" ? "SMILES text" : "Molfile"));
  return { svg: clean.svg, warnings: clean.warnings };
}
function toolkitMessage(err) {
  return describeThrown(err).replace(/^Class\$\w+: /, "");
}

// node_modules/@danielsimonjr/sciengjs/dist/chem/sdf-draw.js
var SDF_CELL_WIDTH = 240;
var SDF_CELL_HEIGHT = 180;
var SDF_LABEL_HEIGHT = 24;
var MAX_SDF_LABEL_CHARS = 40;
var LABEL_BASELINE = 16;
var LABEL_FONT_SIZE = 13;
var GRID_ID = "chem";
function readSdfOptions(options) {
  const out = {};
  const { record, columns, label } = options;
  if (record !== void 0) {
    if (!inRange(record, { integer: true, min: 1, max: MAX_SDF_RECORDS })) {
      throw new RenderError("E_INPUT", `the option record must be an integer from 1 to ${MAX_SDF_RECORDS}`);
    }
    out.record = record;
  }
  if (columns !== void 0) {
    if (!inRange(columns, { integer: true, min: 1, max: MAX_SDF_COLUMNS })) {
      throw new RenderError("E_INPUT", `the option columns must be an integer from 1 to ${MAX_SDF_COLUMNS}`);
    }
    out.columns = columns;
  }
  if (label !== void 0) {
    if (typeof label !== "string" || label.length < 1 || label.length > MAX_SDF_NAME_CHARS) {
      throw new RenderError("E_INPUT", `the option label must be a string of 1 to ${MAX_SDF_NAME_CHARS} characters`);
    }
    out.label = label;
  }
  return out;
}
function sdfLabel(value) {
  const end = value.indexOf("\n");
  const characters = Array.from((end < 0 ? value : value.slice(0, end)).trim());
  if (characters.length <= MAX_SDF_LABEL_CHARS)
    return characters.join("");
  return characters.slice(0, MAX_SDF_LABEL_CHARS - 3).join("") + "...";
}
function fmt(value) {
  return String(Math.round(value * 100) / 100);
}
var ROOT_TAG = /^<svg id="[^"]*" xmlns="[^"]*" version="1\.1" width="([0-9.]+)px" height="([0-9.]+)px" viewBox="([^"]*)">\n/;
function gridSvg(cells, columns, labelled) {
  const perRow = Math.min(columns, cells.length);
  const rowHeight = SDF_CELL_HEIGHT + (labelled ? SDF_LABEL_HEIGHT : 0);
  const width = perRow * SDF_CELL_WIDTH;
  const height = Math.ceil(cells.length / perRow) * rowHeight;
  const out = [`<svg id="${GRID_ID}" xmlns="http://www.w3.org/2000/svg" version="1.1" width="${width}px" height="${height}px" viewBox="0 0 ${width} ${height}">`];
  cells.forEach((cell, index) => {
    const root = ROOT_TAG.exec(cell.svg);
    if (root === null)
      throw new RenderError("E_INTERNAL", "the toolkit gave a drawing with no size for a cell of the grid");
    const drawnWidth = Number(root[1]);
    const drawnHeight = Number(root[2]);
    const scale = Math.min(1, SDF_CELL_WIDTH / drawnWidth, SDF_CELL_HEIGHT / drawnHeight);
    const left = index % perRow * SDF_CELL_WIDTH;
    const top = Math.floor(index / perRow) * rowHeight;
    const x = left + (SDF_CELL_WIDTH - drawnWidth * scale) / 2;
    const y = top + (SDF_CELL_HEIGHT - drawnHeight * scale) / 2;
    const id = /^<svg id="([^"]*)"/.exec(cell.svg)?.[1];
    out.push(`<svg id="${id}" x="${fmt(x)}" y="${fmt(y)}" width="${fmt(drawnWidth * scale)}" height="${fmt(drawnHeight * scale)}" viewBox="${root[3]}">`);
    out.push(cell.svg.slice(root[0].length).trimEnd());
    if (cell.label !== void 0 && cell.label !== "") {
      const labelX = left + SDF_CELL_WIDTH / 2;
      const labelY = top + SDF_CELL_HEIGHT + LABEL_BASELINE;
      out.push(`<text x="${fmt(labelX)}" y="${fmt(labelY)}" font-family="sans-serif" font-size="${LABEL_FONT_SIZE}" text-anchor="middle" fill="rgb(0,0,0)" stroke="none">${escapeXml(cell.label)}</text>`);
    }
  });
  out.push("</svg>");
  return out.join("\n");
}
async function sdfToSvg(source, options = {}, load = loadChemToolkit) {
  const { record, columns, label } = options;
  if (columns === void 0 && label !== void 0)
    throw new RenderError("E_INPUT", "the option label needs the option columns");
  if (columns !== void 0 && record !== void 0)
    throw new RenderError("E_INPUT", "the options record and columns cannot be used together");
  const records = readSdf(source);
  if (columns === void 0) {
    const selected = selectSdfRecord(records, record ?? 1);
    const checked2 = checkSdfRecord(selected);
    const { Molecule: Molecule2 } = await load();
    const clean2 = sanitizeSvg(drawChecked(Molecule2, "mol", checked2.text, `Molfile of record ${selected.number}`));
    return { svg: clean2.svg, warnings: clean2.warnings };
  }
  const shown = records.slice(0, MAX_SDF_GRID);
  const warnings = [];
  if (records.length > shown.length)
    warnings.push(`the grid shows the first ${shown.length} of ${records.length} records`);
  const checked = shown.map(checkSdfRecord);
  let labels = [];
  if (label !== void 0) {
    labels = shown.map((item) => {
      const field = item.fields.find((candidate) => candidate.name === label);
      return field === void 0 ? void 0 : sdfLabel(field.value);
    });
    const missing = labels.filter((text) => text === void 0).length;
    if (missing === shown.length)
      throw new RenderError("E_INPUT", `no record of the grid has the data field ${label}`);
    if (missing > 0)
      warnings.push(`${missing} ${missing === 1 ? "record of the grid has" : "records of the grid have"} no data field ${label}`);
  }
  const { Molecule } = await load();
  const canvas = { width: SDF_CELL_WIDTH - 2 * CHEM_MARGIN, height: SDF_CELL_HEIGHT - 2 * CHEM_MARGIN };
  const cells = shown.map((item, index) => {
    const svg = drawChecked(Molecule, "mol", checked[index].text, `Molfile of record ${item.number}`, { ...canvas, id: `${GRID_ID}-${item.number}` });
    const text = labels[index];
    return text === void 0 ? { svg } : { svg, label: text };
  });
  const clean = sanitizeSvg(gridSvg(cells, columns, label !== void 0));
  return { svg: clean.svg, warnings: [...warnings, ...clean.warnings] };
}

// node_modules/@danielsimonjr/sciengjs/dist/chem/backend-svg.js
var SDF_OPTIONS = ["record", "columns", "label"];
function drawRequest(request, allowed = []) {
  const names = request.type === "sdf" ? [...allowed, ...SDF_OPTIONS] : allowed;
  for (const key of Object.keys(request.options)) {
    if (!names.includes(key))
      throw new RenderError("E_INPUT", `${request.type} takes no option ${key}`);
  }
  if (request.type === "sdf")
    return sdfToSvg(sourceText(request.source), readSdfOptions(request.options));
  return chemToSvg(request.type, sourceText(request.source));
}
async function render(request) {
  const drawing = await drawRequest(request);
  return { bytes: new TextEncoder().encode(drawing.svg), warnings: drawing.warnings };
}

export {
  drawRequest,
  render
};
