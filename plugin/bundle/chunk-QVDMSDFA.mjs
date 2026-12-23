import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  fitsBytes
} from "./chunk-DDR6TQGL.mjs";
import {
  checkDrawable,
  columnLabel,
  describeTable,
  isDrawable,
  isTableUnit,
  isTileImage,
  readColumn
} from "./chunk-YGQETDUJ.mjs";
import {
  DEFAULT_PERCENTILE,
  STRETCHES,
  greyPixels,
  limitsOf
} from "./chunk-I6ZQJZNG.mjs";
import {
  findCard,
  readFits
} from "./chunk-ONTQKR6T.mjs";
import {
  MAX_BARS,
  MAX_TABLE_ROWS,
  TABLE_TYPES,
  barFigure,
  columnOf,
  ySelectors
} from "./chunk-HS5GHDOQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/fits/image.js
var MAX_PIXELS = 67108864;
var MAX_SIDE = 65535;
var WORK_BYTES_PER_PIXEL = 18;
function refusal(unit) {
  if (unit.kind === "bintable" && findCard(unit.cards, "ZIMAGE")?.value === true) {
    return new RenderError("E_UNSUPPORTED", `unit ${unit.index} holds a tile-compressed image; the engine does not read the tile compression convention`);
  }
  if (unit.kind === "groups")
    return new RenderError("E_UNSUPPORTED", `unit ${unit.index} holds random groups; the engine draws no random groups`);
  if (unit.kind !== "image")
    return new RenderError("E_INPUT", `unit ${unit.index} is a ${unit.kind} unit, not an image`);
  if (unit.axes.length !== 2 && unit.axes.length !== 3) {
    return new RenderError("E_INPUT", `unit ${unit.index} has ${unit.axes.length} axes; an image output needs 2 or 3`);
  }
  if (unit.axes.includes(0))
    return new RenderError("E_INPUT", `unit ${unit.index} has an axis of length 0`);
  return void 0;
}
function chooseUnit(file, hdu) {
  if (hdu !== void 0) {
    const unit = file.units[hdu];
    if (unit === void 0)
      throw new RenderError("E_INPUT", `option hdu is ${hdu}; the file has the units 0 to ${file.units.length - 1}`);
    const why = refusal(unit);
    if (why !== void 0)
      throw why;
    return unit;
  }
  let unsupported;
  for (const unit of file.units) {
    const why = refusal(unit);
    if (why === void 0)
      return unit;
    if (unit.kind === "bintable" && why.code === "E_UNSUPPORTED")
      unsupported ??= why;
  }
  throw unsupported ?? new RenderError("E_INPUT", "the file holds no image of two or three axes");
}
function chooseImage(file, options) {
  const unit = chooseUnit(file, options.hdu);
  const [width, height, depth] = unit.axes;
  const planes = depth ?? 1;
  const warnings = [];
  if (options.plane !== void 0) {
    if (depth === void 0)
      throw new RenderError("E_INPUT", `option plane needs a cube; unit ${unit.index} has 2 axes`);
    if (options.plane > planes)
      throw new RenderError("E_INPUT", `option plane is ${options.plane}; unit ${unit.index} has ${planes} planes`);
  } else if (planes > 1) {
    warnings.push(`unit ${unit.index} is a cube of ${planes} planes; the image shows plane 1 (see the option plane)`);
  }
  return { unit, width, height, planes, plane: options.plane ?? 1, warnings };
}
function checkImageMemory(width, height, maxMemoryMb) {
  if (width * height > MAX_PIXELS) {
    throw new RenderError("E_LIMIT", `the image has ${width} by ${height} pixels; the limit is ${MAX_PIXELS} pixels`);
  }
  if (width > MAX_SIDE || height > MAX_SIDE) {
    throw new RenderError("E_LIMIT", `the image has ${width} by ${height} pixels; the limit of a side is ${MAX_SIDE} pixels`);
  }
  const need = width * height * WORK_BYTES_PER_PIXEL;
  const limit = Math.floor(maxMemoryMb * 1048576);
  if (need > limit) {
    throw new RenderError("E_LIMIT", `the image of ${width} by ${height} pixels needs ${need} bytes of work memory; the limit of maxMemoryMb is ${limit} bytes`);
  }
}
function numberOf(unit, keyword, fallback) {
  const value = findCard(unit.cards, keyword)?.value;
  return typeof value === "number" ? value : fallback;
}
var GETTERS = {
  8: (view, at) => view.getUint8(at),
  16: (view, at) => view.getInt16(at),
  32: (view, at) => view.getInt32(at),
  64: (view, at) => Number(view.getBigInt64(at)),
  [-32]: (view, at) => view.getFloat32(at),
  [-64]: (view, at) => view.getFloat64(at)
};
function readPlane(bytes, choice) {
  const { unit, width, height } = choice;
  const size = Math.abs(unit.bitpix) / 8;
  const count = width * height;
  const view = new DataView(bytes.buffer, bytes.byteOffset + unit.dataOffset + (choice.plane - 1) * count * size, count * size);
  const get = GETTERS[unit.bitpix];
  const bscale = numberOf(unit, "BSCALE", 1);
  const bzero = numberOf(unit, "BZERO", 0);
  const blankValue = unit.bitpix > 0 ? numberOf(unit, "BLANK", Number.NaN) : Number.NaN;
  const values = new Float64Array(count);
  let blank = 0;
  for (let i = 0; i < count; i++) {
    const stored = get(view, i * size);
    const value = stored === blankValue ? Number.NaN : bzero + bscale * stored;
    if (Number.isFinite(value))
      values[i] = value;
    else {
      values[i] = Number.NaN;
      blank += 1;
    }
  }
  return { values, blank };
}

// node_modules/@danielsimonjr/sciengjs/dist/fits/png.js
import { deflateSync } from "node:zlib";
var SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
var CHUNK_OVERHEAD = 12;
var IHDR_BYTES = 13;
var CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++)
    c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(bytes) {
  let crc = 4294967295;
  for (let i = 0; i < bytes.byteLength; i++)
    crc = CRC_TABLE[(crc ^ bytes[i]) & 255] ^ crc >>> 8;
  return (crc ^ 4294967295) >>> 0;
}
function writeChunk(out, offset, type, data) {
  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
  view.setUint32(offset, data.byteLength);
  for (let i = 0; i < 4; i++)
    out[offset + 4 + i] = type.charCodeAt(i);
  out.set(data, offset + 8);
  const end = offset + 8 + data.byteLength;
  view.setUint32(end, crc32(out.subarray(offset + 4, end)));
  return end + 4;
}
function writeGreyPng(width, height, pixels) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || pixels.byteLength !== width * height) {
    throw new RenderError("E_INTERNAL", `the PNG writer got ${pixels.byteLength} pixels for an image of ${width} by ${height}`);
  }
  const rows = new Uint8Array(height * (width + 1));
  for (let y = 0; y < height; y++)
    rows.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  const data = deflateSync(rows);
  const header = new Uint8Array(IHDR_BYTES);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header[8] = 8;
  const out = new Uint8Array(SIGNATURE.length + IHDR_BYTES + data.byteLength + 3 * CHUNK_OVERHEAD);
  out.set(SIGNATURE);
  let at = writeChunk(out, SIGNATURE.length, "IHDR", header);
  at = writeChunk(out, at, "IDAT", data);
  writeChunk(out, at, "IEND", new Uint8Array(0));
  return out;
}

// node_modules/@danielsimonjr/sciengjs/dist/fits/render.js
var OPTION_NAMES = ["hdu", "plane", "stretch", "min", "max", "percentile"];
function readInteger(options, name, least, rule) {
  const value = options[name];
  if (value === void 0)
    return void 0;
  if (typeof value === "number" && Number.isInteger(value) && value >= least)
    return value;
  throw new RenderError("E_INPUT", `option ${name} must be ${rule}`);
}
function readNumber(options, name) {
  const value = options[name];
  if (value === void 0)
    return void 0;
  if (typeof value === "number" && Number.isFinite(value))
    return value;
  throw new RenderError("E_INPUT", `option ${name} must be a finite number`);
}
function readImageOptions(options) {
  for (const name of Object.keys(options)) {
    if (!OPTION_NAMES.includes(name))
      throw new RenderError("E_INPUT", `fits to an image takes no option ${name}`);
  }
  const hdu = readInteger(options, "hdu", 0, "an integer that is not negative");
  const plane = readInteger(options, "plane", 1, "an integer of 1 or more");
  const stretch = options.stretch ?? "linear";
  if (!STRETCHES.includes(stretch)) {
    throw new RenderError("E_INPUT", `option stretch must be one of ${STRETCHES.join(", ")}`);
  }
  const min = readNumber(options, "min");
  const max = readNumber(options, "max");
  const percentile = options.percentile ?? DEFAULT_PERCENTILE;
  if (!(typeof percentile === "number" && percentile > 50 && percentile <= 100)) {
    throw new RenderError("E_INPUT", "option percentile must be a number above 50 and not more than 100");
  }
  if (min !== void 0 && max !== void 0)
    checkRange(min, max);
  return { hdu, plane, stretch, min, max, percentile };
}
function checkRange(low, high) {
  if (!(low < high))
    throw new RenderError("E_INPUT", `the lower limit ${low} is not less than the upper limit ${high}`);
}
function blankWarning(count) {
  return count === 1 ? "1 pixel has no value and draws black" : `${count} pixels have no value and draw black`;
}
function renderFitsPng(bytes, rawOptions, maxMemoryMb) {
  const options = readImageOptions(rawOptions);
  const file = readFits(bytes);
  const choice = chooseImage(file, options);
  const { width, height } = choice;
  checkImageMemory(width, height, maxMemoryMb);
  const warnings = [...file.warnings, ...choice.warnings];
  const plane = readPlane(bytes, choice);
  if (plane.blank > 0)
    warnings.push(blankWarning(plane.blank));
  const limits = limitsOf(plane.values, options);
  if (limits !== void 0 && !(limits.low < limits.high)) {
    if (options.min !== void 0 || options.max !== void 0)
      checkRange(limits.low, limits.high);
    warnings.push(`the lower limit and the upper limit are both ${limits.low}, so each pixel draws black (see the options min and max)`);
  }
  const pixels = greyPixels(plane.values, width, height, limits, options.stretch);
  return { png: writeGreyPng(width, height, pixels), width, height, warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/fits/table-figure.js
var MAX_FITS_POINTS = 1e6;
var TABLE_OPTION_NAMES = ["x", "y", "type", "title"];
function readTableOptions(options) {
  const out = {};
  for (const key of ["x", "y", "title"]) {
    const value = options[key];
    if (value === void 0)
      continue;
    if (typeof value !== "string")
      throw new RenderError("E_INPUT", `option ${key} must be a string`);
    out[key] = value;
  }
  const type = options.type;
  if (type !== void 0) {
    if (!TABLE_TYPES.includes(type))
      throw new RenderError("E_INPUT", `option type must be one of ${TABLE_TYPES.join(", ")}`);
    out.type = type;
  }
  return out;
}
function axisTitle(column, name) {
  return { title: { text: column.unit === void 0 || column.unit === "" ? name : `${name} (${column.unit})` } };
}
function missingWarning(count) {
  return count === 1 ? "1 point has no value and is not in the figure" : `${count} points have no value and are not in the figure`;
}
function fitsTableToFigure(bytes, unit, options) {
  const table = describeTable(unit);
  const where = `unit ${table.unit}`;
  const rows = table.rows;
  if (rows > MAX_TABLE_ROWS)
    throw new RenderError("E_LIMIT", `${where}: the table has ${rows} rows; a figure shows ${MAX_TABLE_ROWS} rows at most`);
  if (rows === 0)
    throw new RenderError("E_INPUT", `${where}: the table has no row`);
  const names = table.columns.map((column) => column.name ?? `column ${column.number}`);
  const xIndex = options.x === void 0 ? void 0 : columnOf(options.x, names, "x");
  const yIndexes = options.y === void 0 ? table.columns.map((_unused, index) => index).filter((index) => index !== xIndex && isDrawable(table, table.columns[index])) : ySelectors(options.y).map((selector) => columnOf(selector, names, "y"));
  if (yIndexes.length === 0)
    throw new RenderError("E_INPUT", `${where} has no number column for the vertical axis`);
  const seen = new Set(xIndex === void 0 ? [] : [xIndex]);
  for (const index of yIndexes) {
    if (seen.has(index))
      throw new RenderError("E_INPUT", `column ${JSON.stringify(names[index])} is in the selection two times`);
    seen.add(index);
  }
  for (const index of seen)
    checkDrawable(table, table.columns[index]);
  const points = rows * yIndexes.length;
  if (points > MAX_FITS_POINTS)
    throw new RenderError("E_LIMIT", `${where}: the selected columns hold ${points} points; a figure shows ${MAX_FITS_POINTS} points at most`);
  const bar = options.type === "bar";
  if (bar && points > MAX_BARS)
    throw new RenderError("E_LIMIT", `a bar figure of ${points} bars is over the limit of ${MAX_BARS} bars`);
  const xValues = xIndex === void 0 ? void 0 : readColumn(bytes, unit, table, table.columns[xIndex]);
  const yValues = yIndexes.map((index) => readColumn(bytes, unit, table, table.columns[index]));
  const xAt = (row) => xValues === void 0 ? row + 1 : xValues[row];
  const traceNames = yIndexes.map((index) => names[index]);
  const layout = {};
  if (options.title !== void 0)
    layout.title = { text: options.title };
  if (xIndex !== void 0)
    layout.xaxis = axisTitle(table.columns[xIndex], names[xIndex]);
  if (yIndexes.length === 1)
    layout.yaxis = axisTitle(table.columns[yIndexes[0]], traceNames[0]);
  let dropped = 0;
  if (bar) {
    const xs = [];
    const ys = yValues.map(() => []);
    for (let row = 0; row < rows; row++) {
      if (Number.isNaN(xAt(row)) || yValues.some((values) => Number.isNaN(values[row]))) {
        dropped += yValues.length;
        continue;
      }
      xs.push(xAt(row));
      yValues.forEach((values, k) => ys[k].push(values[row]));
    }
    if (xs.length === 0)
      throw new RenderError("E_INPUT", `${where}: the table has no row with a value in each selected column`);
    return { figure: barFigure(xs, ys, traceNames, layout), warnings: dropped === 0 ? [] : [missingWarning(dropped)] };
  }
  const mode = options.type === "scatter" ? "markers" : "lines";
  const data = yValues.map((values, k) => {
    const x = [];
    const y = [];
    for (let row = 0; row < rows; row++) {
      if (Number.isNaN(xAt(row)) || Number.isNaN(values[row])) {
        dropped += 1;
        continue;
      }
      x.push(xAt(row));
      y.push(values[row]);
    }
    if (y.length === 0)
      throw new RenderError("E_INPUT", `${where}: the column ${columnLabel(table.columns[yIndexes[k]])} has no value for the figure`);
    return { type: "scatter", mode, name: traceNames[k], x, y };
  });
  return { figure: { data, layout }, warnings: dropped === 0 ? [] : [missingWarning(dropped)] };
}

// node_modules/@danielsimonjr/sciengjs/dist/fits/content.js
var FIGURE_FORMATS = ["svg", "pdf", "html"];
var IMAGE_ONLY_OPTIONS = ["plane", "stretch", "min", "max", "percentile"];
function chooseContent(file, hdu, format) {
  const figure = FIGURE_FORMATS.includes(format);
  if (hdu !== void 0) {
    const unit = file.units[hdu];
    if (unit === void 0)
      throw new RenderError("E_INPUT", `option hdu is ${hdu}; the file has the units 0 to ${file.units.length - 1}`);
    if (isTableUnit(unit))
      return { kind: "table", unit };
    if (!figure)
      return { kind: "image" };
    if (isTileImage(unit))
      throw new RenderError("E_UNSUPPORTED", `unit ${hdu} holds a tile-compressed image; the engine does not read the tile compression convention`);
    if (unit.kind === "image")
      throw new RenderError("E_INPUT", `unit ${hdu} is an image; the format ${format} shows a table (the formats png, webp and jpeg show an image)`);
    throw new RenderError("E_INPUT", `unit ${hdu} is a ${unit.kind} unit, not a table`);
  }
  const table = file.units.find(isTableUnit);
  if (figure) {
    if (table === void 0)
      throw new RenderError("E_INPUT", "the file holds no table");
    return { kind: "table", unit: table };
  }
  if (table === void 0)
    return { kind: "image" };
  try {
    chooseImage(file, {});
  } catch {
    return { kind: "table", unit: table };
  }
  return { kind: "image" };
}
function readContent(request) {
  const format = request.format;
  const figure = FIGURE_FORMATS.includes(format);
  const imageOptions = {};
  for (const [name, value] of Object.entries(request.options)) {
    if (name === "hdu" || !figure && IMAGE_ONLY_OPTIONS.includes(name))
      imageOptions[name] = value;
    else if (name === "quality" && (format === "webp" || format === "jpeg"))
      continue;
    else if (!TABLE_OPTION_NAMES.includes(name))
      throw new RenderError("E_INPUT", `fits to ${figure ? "a figure of a table" : "an image"} takes no option ${name}`);
  }
  const { hdu } = readImageOptions(imageOptions);
  readTableOptions(request.options);
  const file = readFits(fitsBytes(request.source));
  const content = chooseContent(file, hdu, format);
  if (content.kind === "table") {
    const other = Object.keys(request.options).find((name) => IMAGE_ONLY_OPTIONS.includes(name));
    if (other !== void 0)
      throw new RenderError("E_INPUT", `unit ${content.unit.index} is a table; a figure of a table takes no option ${other}`);
  }
  return { file, content };
}
var PLOT_BACKENDS = {
  svg: () => import("./plot/backend-svg.mjs"),
  png: () => import("./plot/backend-png.mjs"),
  pdf: () => import("./plot/backend-pdf.mjs"),
  html: () => import("./plot/backend-html.mjs"),
  webp: () => import("./browser/backend-svg-image.mjs"),
  jpeg: () => import("./browser/backend-svg-image.mjs")
};
var TABLE_BACKEND_NAMES = {
  png: "fits/table+plot/svg+raster/resvg",
  webp: "fits/table+plot/svg+browser/chromium",
  jpeg: "fits/table+plot/svg+browser/chromium"
};
async function renderTable(request, file, unit) {
  const load = PLOT_BACKENDS[request.format];
  if (load === void 0)
    throw new RenderError("E_INTERNAL", `no plot backend draws a fits table to ${request.format}`);
  const drawn = fitsTableToFigure(fitsBytes(request.source), unit, readTableOptions(request.options));
  const options = request.options.quality === void 0 ? {} : { quality: request.options.quality };
  const out = await (await load()).render({ ...request, type: "plot", source: JSON.stringify(drawn.figure), options });
  const backend = TABLE_BACKEND_NAMES[request.format];
  return { ...out, warnings: [...file.warnings, ...drawn.warnings, ...out.warnings ?? []], ...backend === void 0 ? {} : { backend } };
}

export {
  renderFitsPng,
  readContent,
  renderTable
};
