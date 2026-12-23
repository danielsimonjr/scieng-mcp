import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readCdf
} from "./chunk-ZUYNBD2C.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cdf/time.js
var EPOCH_UNIX_MS = 621672192e5;
var EPOCH_FIRST = 316224e5;
var EPOCH_END = 31556952e7;
var PICO_IN_SECOND = 1e12;
var LEAP_SECONDS = [
  [1972, 1, 10],
  [1972, 7, 11],
  [1973, 1, 12],
  [1974, 1, 13],
  [1975, 1, 14],
  [1976, 1, 15],
  [1977, 1, 16],
  [1978, 1, 17],
  [1979, 1, 18],
  [1980, 1, 19],
  [1981, 7, 20],
  [1982, 7, 21],
  [1983, 7, 22],
  [1985, 7, 23],
  [1988, 1, 24],
  [1990, 1, 25],
  [1991, 1, 26],
  [1992, 7, 27],
  [1993, 7, 28],
  [1994, 7, 29],
  [1996, 1, 30],
  [1997, 7, 31],
  [1999, 1, 32],
  [2006, 1, 33],
  [2009, 1, 34],
  [2012, 7, 35],
  [2015, 7, 36],
  [2017, 1, 37]
].map(([year, month, seconds]) => [Date.UTC(year, month - 1, 1), seconds]);
var LEAP_TABLE_END_MS = Date.UTC(2026, 6, 1);
var TT2000_NO_VALUE = -9223372036854775800n;
var J2000_MS = Date.UTC(2e3, 0, 1, 12);
var TT_MINUS_TAI_MS = 32184;
var NS_IN_MS = 1000000n;
var LEAP_STARTS = LEAP_SECONDS.map(([date, seconds]) => BigInt(date - J2000_MS + TT_MINUS_TAI_MS + seconds * 1e3) * NS_IN_MS);
function hasEpoch(value) {
  return value >= EPOCH_FIRST && value < EPOCH_END;
}
function epochToUnixMs(value) {
  return hasEpoch(value) ? value - EPOCH_UNIX_MS : void 0;
}
function hasEpoch16(seconds, pico) {
  return hasEpoch(seconds * 1e3) && pico >= 0 && pico < PICO_IN_SECOND;
}
function epoch16ToUnixMs(seconds, pico) {
  return hasEpoch16(seconds, pico) ? (seconds - EPOCH_UNIX_MS / 1e3) * 1e3 + pico / 1e9 : void 0;
}
function tt2000ToUnixMs(count) {
  if (count < TT2000_NO_VALUE)
    return { ms: void 0, note: "" };
  let entry = -1;
  while (entry + 1 < LEAP_STARTS.length && count >= LEAP_STARTS[entry + 1])
    entry += 1;
  const seconds = LEAP_SECONDS[Math.max(entry, 0)][1];
  const tt = Number(count / NS_IN_MS) + Number(count % NS_IN_MS) / 1e6;
  let ms = J2000_MS + tt - TT_MINUS_TAI_MS - seconds * 1e3;
  const next = LEAP_SECONDS[entry + 1];
  if (next !== void 0 && ms > next[0] - 1)
    ms = next[0] - 1;
  return { ms, note: entry < 0 ? "before" : ms >= LEAP_TABLE_END_MS ? "after" : "" };
}

// node_modules/@danielsimonjr/sciengjs/dist/cdf/values.js
import { gunzipSync } from "node:zlib";
var MAX_VALUE_BYTES = 16777216;
function valuesInRecord(variable) {
  return variable.dims.reduce((product, size, k) => variable.dimVarys[k] === true ? product * size : product, 1);
}
function rowPositions(sizes) {
  const count = sizes.reduce((product, size) => product * size, 1);
  const map = new Int32Array(count);
  const index = sizes.map(() => 0);
  for (let position = 0; position < count; position++) {
    let row = 0;
    for (let k = 0; k < sizes.length; k++)
      row = row * sizes[k] + index[k];
    map[position] = row;
    for (let k = 0; k < sizes.length; k++) {
      index[k] += 1;
      if (index[k] < sizes[k])
        break;
      index[k] = 0;
    }
  }
  return map;
}
function readValues(bytes, file, variable) {
  const { name, type } = variable;
  if (type.kind === "char")
    throw new RenderError("E_INPUT", `the variable ${name} has the string type ${type.name}; the value reader reads the number types and the time types`);
  if (variable.sparse)
    throw new RenderError("E_UNSUPPORTED", `the variable ${name} has sparse records; the reader does not read them`);
  if (variable.compression !== "none" && variable.compression !== "gzip") {
    throw new RenderError("E_UNSUPPORTED", `the variable ${name} has the compression ${variable.compression}; the reader reads gzip only`);
  }
  const perRecord = valuesInRecord(variable);
  const inRecord = perRecord * variable.elements;
  const recordBytes = inRecord * type.bytes;
  const records = variable.recordVariance ? variable.records : Math.min(variable.records, 1);
  const stored = records * recordBytes;
  if (stored > MAX_VALUE_BYTES)
    throw new RenderError("E_LIMIT", `the variable ${name} stores ${stored} bytes; the limit is ${MAX_VALUE_BYTES}`);
  const segments = [...variable.segments].sort((a, b) => a.first - b.first);
  let next = 0;
  for (const segment of segments) {
    if (segment.last >= records)
      throw new RenderError("E_INPUT", `the index of the variable ${name} gives the record ${segment.last}; a variable with no record variance has one record`);
    if (segment.first < next)
      throw new RenderError("E_INPUT", `the index of the variable ${name} gives the record ${segment.first} two times`);
    next = segment.last + 1;
  }
  const count = records * inRecord;
  const numbers = new Float64Array(count).fill(Number.NaN);
  const wide = type.kind === "int64" || type.kind === "tt2000";
  const exact = wide ? new BigInt64Array(count) : void 0;
  const pico = type.kind === "epoch16" ? new Float64Array(count).fill(Number.NaN) : void 0;
  const sizes = variable.dims.filter((_size, k) => variable.dimVarys[k] === true);
  const map = !file.rowMajority && sizes.length > 1 ? rowPositions(sizes) : void 0;
  const little = file.littleEndian;
  let covered = 0;
  for (const segment of segments) {
    const rows = segment.last - segment.first + 1;
    const need = rows * recordBytes;
    let data;
    if (segment.compressed) {
      if (variable.compression !== "gzip")
        throw new RenderError("E_INPUT", `the variable ${name} has a CVVR and no gzip compression`);
      const fault = new RenderError("E_INPUT", `the gzip stream of the records ${segment.first} to ${segment.last} of the variable ${name} does not expand to the ${need} bytes of its records`);
      try {
        data = gunzipSync(bytes.subarray(segment.offset, segment.offset + segment.bytes), { maxOutputLength: need });
      } catch {
        throw fault;
      }
      if (data.byteLength !== need)
        throw fault;
    } else {
      if (segment.bytes < need) {
        throw new RenderError("E_INPUT", `the VVR of the records ${segment.first} to ${segment.last} of the variable ${name} has ${segment.bytes} bytes; the records need ${need}`);
      }
      data = bytes.subarray(segment.offset, segment.offset + need);
    }
    covered += rows;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    for (let row = 0; row < rows; row++) {
      const from = row * recordBytes;
      const to = (segment.first + row) * inRecord;
      for (let position = 0; position < perRecord; position++) {
        const target = to + (map === void 0 ? position : map[position]) * variable.elements;
        for (let element = 0; element < variable.elements; element++) {
          const p = from + (position * variable.elements + element) * type.bytes;
          const at = target + element;
          if (exact !== void 0) {
            exact[at] = view.getBigInt64(p, little);
            numbers[at] = Number(exact[at]);
          } else if (pico !== void 0) {
            numbers[at] = view.getFloat64(p, little);
            pico[at] = view.getFloat64(p + 8, little);
          } else if (type.kind === "float" || type.kind === "epoch") {
            numbers[at] = type.bytes === 4 ? view.getFloat32(p, little) : view.getFloat64(p, little);
          } else if (type.bytes === 1) {
            numbers[at] = type.kind === "int" ? view.getInt8(p) : view.getUint8(p);
          } else if (type.bytes === 2) {
            numbers[at] = type.kind === "int" ? view.getInt16(p, little) : view.getUint16(p, little);
          } else {
            numbers[at] = type.kind === "int" ? view.getInt32(p, little) : view.getUint32(p, little);
          }
        }
      }
    }
  }
  const missing = records - covered;
  const warnings = missing > 0 ? [`the variable ${name} has no stored value for ${missing} of its ${records} records`] : [];
  return { values: { perRecord, records, numbers, ...exact === void 0 ? {} : { exact }, ...pico === void 0 ? {} : { pico }, missing }, warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/cdf/figure.js
var MAX_CDF_PLOT_RECORDS = 1e5;
var MAX_CDF_TRACES = 16;
var CDF_Y_MAX = 1e3;
var CDF_X_MAX = 256;
var TITLE_MAX = 200;
var CDF_TIMES = ["seconds", "date"];
var NAMES_SHOWN = 10;
function input(message) {
  return new RenderError("E_INPUT", message);
}
function checkText(value, name, max) {
  if (value !== void 0 && (typeof value !== "string" || value.length < 1 || value.length > max))
    throw input(`option ${name} must be a string of 1 to ${max} characters`);
}
function checkOptions(options) {
  checkText(options.y, "y", CDF_Y_MAX);
  checkText(options.x, "x", CDF_X_MAX);
  checkText(options.title, "title", TITLE_MAX);
  if (options.time !== void 0 && !CDF_TIMES.includes(options.time))
    throw input(`option time must be ${CDF_TIMES.join(" or ")}`);
}
function select(file, name, option) {
  const variable = file.variables.find((item) => item.name === name);
  if (variable === void 0)
    throw input(`option ${option}: the file has no variable ${name}`);
  if (variable.type.kind === "char")
    throw input(`option ${option}: the variable ${name} has the string type ${variable.type.name}`);
  if (variable.elements !== 1)
    throw input(`option ${option}: the variable ${name} has ${variable.elements} elements in a value; the figure needs 1`);
  if (variable.records > MAX_CDF_PLOT_RECORDS)
    throw new RenderError("E_LIMIT", `the variable ${name} has ${variable.records} records; the limit of a figure is ${MAX_CDF_PLOT_RECORDS}`);
  return variable;
}
function isTime(variable) {
  return variable.type.kind === "epoch" || variable.type.kind === "epoch16" || variable.type.kind === "tt2000";
}
function fillOf(variable) {
  const entry = variable.attributes.find((item) => item.name === "FILLVAL");
  const first = entry === void 0 || typeof entry.value === "string" ? void 0 : entry.value[0];
  if (first === void 0)
    return { number: void 0, exact: void 0 };
  if (typeof first === "string") {
    return /^-?\d+$/.test(first) ? { number: void 0, exact: BigInt(first) } : { number: void 0, exact: void 0 };
  }
  return { number: variable.type.kind === "float" && variable.type.bytes === 4 ? Math.fround(first) : first, exact: void 0 };
}
function plainValues(variable, values) {
  const fill = fillOf(variable);
  const out = [];
  for (let k = 0; k < values.numbers.length; k++) {
    const value = values.numbers[k];
    const filled = values.exact !== void 0 && fill.exact !== void 0 ? !Number.isNaN(value) && values.exact[k] === fill.exact : value === fill.number;
    out.push(Number.isFinite(value) && !filled ? value : Number.NaN);
  }
  return out;
}
function timeValues(variable, values, asDate, warnings) {
  const { name } = variable;
  const kind = variable.type.kind;
  const count = values.numbers.length;
  const dates = [];
  let before = 0;
  let after = 0;
  for (let k = 0; k < count; k++) {
    if (kind === "epoch")
      dates.push(epochToUnixMs(values.numbers[k]));
    else if (kind === "epoch16")
      dates.push(epoch16ToUnixMs(values.numbers[k], values.pico[k]));
    else if (Number.isNaN(values.numbers[k]))
      dates.push(void 0);
    else {
      const date = tt2000ToUnixMs(values.exact[k]);
      if (date.note === "before")
        before += 1;
      if (date.note === "after")
        after += 1;
      dates.push(date.ms);
    }
  }
  const first = dates.findIndex((date) => date !== void 0);
  if (first < 0)
    throw input(`the x variable ${name} has no time with a value`);
  if (asDate) {
    if (before > 0)
      warnings.push(`the x variable ${name}: ${before} value(s) are before 1972; the engine uses a difference of 10 seconds between TAI and UTC for them`);
    if (after > 0)
      warnings.push(`the x variable ${name}: ${after} value(s) are after 30 June 2026; the table of leap seconds of the engine can be old, and the engine uses 37 seconds for them`);
    return dates.map((date) => date ?? Number.NaN);
  }
  return dates.map((date, k) => {
    if (date === void 0)
      return Number.NaN;
    if (kind === "epoch")
      return (values.numbers[k] - values.numbers[first]) / 1e3;
    if (kind === "epoch16")
      return values.numbers[k] - values.numbers[first] + (values.pico[k] - values.pico[first]) / 1e12;
    return Number(values.exact[k] - values.exact[first]) / 1e9;
  });
}
function indexTexts(variable) {
  const sizes = variable.dims.filter((_size, k) => variable.dimVarys[k] === true);
  let texts = [""];
  for (const size of sizes)
    texts = texts.flatMap((text) => Array.from({ length: size }, (_v, k) => text === "" ? `${k}` : `${text},${k}`));
  return sizes.length === 0 ? [""] : texts.map((text) => `[${text}]`);
}
function cdfToFigure(bytes, options = {}) {
  checkOptions(options);
  const file = readCdf(bytes);
  const warnings = [...file.warnings];
  if (file.variables.length === 0)
    throw input("the file has no variable");
  if (options.y === void 0) {
    const names = file.variables.map((variable) => variable.name);
    const more = names.length > NAMES_SHOWN ? ` and ${names.length - NAMES_SHOWN} more` : "";
    throw input(`the option y is necessary: it names the variables to draw. The file has the variables ${names.slice(0, NAMES_SHOWN).join(", ")}${more}`);
  }
  const selected = [];
  let traces = 0;
  for (const part of options.y.split(",")) {
    const name = part.trim();
    if (name === "")
      throw input("option y: a name between two commas is empty");
    if (selected.some((variable2) => variable2.name === name))
      throw input(`option y: the variable ${name} is in the list two times`);
    const variable = select(file, name, "y");
    if (isTime(variable))
      throw input(`option y: the variable ${name} has the time type ${variable.type.name}; a time variable can be the x variable only`);
    if (variable.records === 0)
      throw input(`option y: the variable ${name} has no record`);
    traces += valuesInRecord(variable);
    selected.push(variable);
  }
  if (traces > MAX_CDF_TRACES)
    throw new RenderError("E_LIMIT", `the figure has ${traces} traces; the limit is ${MAX_CDF_TRACES}`);
  const asDate = options.time === "date";
  let xVariable;
  if (options.x === void 0) {
    if (asDate)
      throw input("option time: the value date needs the option x with a time variable");
  } else {
    xVariable = select(file, options.x, "x");
    const inRecord = valuesInRecord(xVariable);
    if (inRecord !== 1)
      throw input(`option x: the variable ${xVariable.name} has ${inRecord} values in a record; the horizontal axis needs 1`);
    if (asDate && !isTime(xVariable))
      throw input(`option time: the value date needs a time variable as x; the variable ${xVariable.name} has the type ${xVariable.type.name}`);
  }
  const read = selected.map((variable) => {
    const result = readValues(bytes, file, variable);
    warnings.push(...result.warnings);
    return result.values;
  });
  let xs;
  if (xVariable !== void 0) {
    const result = readValues(bytes, file, xVariable);
    warnings.push(...result.warnings);
    for (let k = 0; k < selected.length; k++) {
      if (read[k].records !== result.values.records) {
        throw input(`the variable ${selected[k].name} has ${read[k].records} record(s), and the x variable ${xVariable.name} has ${result.values.records}`);
      }
    }
    xs = isTime(xVariable) ? timeValues(xVariable, result.values, asDate, warnings) : plainValues(xVariable, result.values);
    const none = xs.reduce((sum, value) => Number.isNaN(value) ? sum + 1 : sum, 0);
    if (none > 0)
      warnings.push(`the x variable ${xVariable.name}: ${none} record(s) have no value and give no point`);
  }
  const data = [];
  selected.forEach((variable, k) => {
    const values = read[k];
    const ys = plainValues(variable, values);
    const texts = indexTexts(variable);
    let dropped = 0;
    for (let position = 0; position < values.perRecord; position++) {
      const x = [];
      const y = [];
      for (let record = 0; record < values.records; record++) {
        const horizontal = xs === void 0 ? record : xs[record];
        if (Number.isNaN(horizontal))
          continue;
        const value = ys[record * values.perRecord + position];
        if (Number.isNaN(value)) {
          dropped += 1;
          continue;
        }
        x.push(horizontal);
        y.push(value);
      }
      const name = `${variable.name}${texts[position]}`;
      if (y.length === 0)
        throw input(`the trace ${name} has no point`);
      data.push({ type: "scatter", mode: "lines", name, x, y });
    }
    if (dropped > 0)
      warnings.push(`the variable ${variable.name}: ${dropped} value(s) give no point, because they are not finite or are the fill value`);
  });
  const layout = {};
  if (options.title !== void 0)
    layout.title = { text: options.title };
  if (xVariable !== void 0) {
    const text = !isTime(xVariable) ? xVariable.name : asDate ? `${xVariable.name} (UTC)` : `${xVariable.name}, seconds from the first value`;
    layout.xaxis = { ...asDate ? { type: "date" } : {}, title: { text } };
  }
  if (selected.length === 1)
    layout.yaxis = { title: { text: selected[0].name } };
  return { figure: { data, layout }, warnings };
}

export {
  CDF_Y_MAX,
  CDF_X_MAX,
  CDF_TIMES,
  cdfToFigure
};
