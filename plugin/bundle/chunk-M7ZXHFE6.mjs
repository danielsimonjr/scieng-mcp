import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  parseCell
} from "./chunk-HS5GHDOQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/touchstone.js
var MAX_TOUCHSTONE_RECORDS = 1e5;
var MAX_TOUCHSTONE_LINE_CHARS = 4096;
var MAX_TOUCHSTONE_PORTS = 4;
var TOUCHSTONE_PARAMS_MAX = 200;
var TOUCHSTONE_VIEWS = ["db", "phase", "vswr"];
var UNITS = { hz: "Hz", khz: "kHz", mhz: "MHz", ghz: "GHz" };
var FORMATS = { ma: "MA", db: "DB", ri: "RI" };
var PARAMETERS = { s: "S", y: "Y", z: "Z" };
var PARAM_NAME_PATTERN = /^([A-Za-z])([1-9])([1-9])$/;
var TOKEN_START_CHARS = 40;
var AXIS_TITLES = { db: "Magnitude (dB)", phase: "Phase (degrees)", vswr: "VSWR" };
function optionError(message) {
  return new RenderError("E_INPUT", message);
}
function lineError(line, message) {
  return new RenderError("E_INPUT", `line ${line}: ${message}`, { line });
}
function countError(line, message) {
  return new RenderError("E_INPUT", `line ${line} ${message}`, { line });
}
function unsupported(line, message) {
  return new RenderError("E_UNSUPPORTED", `line ${line}: ${message}`, { line });
}
function magnitudeOf(format, a, b) {
  if (format === "MA")
    return a;
  if (format === "DB")
    return Math.pow(10, a / 20);
  return Math.hypot(a, b);
}
function toDb(format, a, b) {
  if (format === "DB")
    return a;
  const value = 20 * Math.log10(magnitudeOf(format, a, b));
  return Number.isFinite(value) ? value : void 0;
}
function toPhase(format, a, b) {
  if (format !== "RI")
    return b;
  return Math.atan2(b, a) * 180 / Math.PI;
}
function toVswr(format, a, b) {
  const m = magnitudeOf(format, a, b);
  if (!(m < 1))
    return void 0;
  return (1 + m) / (1 - m);
}
function checkPorts(ports) {
  if (typeof ports !== "number" || !Number.isInteger(ports) || ports < 1 || ports > MAX_TOUCHSTONE_PORTS) {
    throw optionError(`option ports must be an integer from 1 to ${MAX_TOUCHSTONE_PORTS}`);
  }
}
function readOptionLine(tokens, line) {
  const out = {};
  const twice = (what) => lineError(line, `the option line gives the ${what} two times`);
  for (let k = 0; k < tokens.length; k += 1) {
    const token = tokens[k];
    const key = token.toLowerCase();
    if (Object.hasOwn(UNITS, key)) {
      if (out.unit !== void 0)
        throw twice("frequency unit");
      out.unit = UNITS[key];
    } else if (Object.hasOwn(PARAMETERS, key)) {
      if (out.parameter !== void 0)
        throw twice("parameter kind");
      out.parameter = PARAMETERS[key];
    } else if (key === "g" || key === "h") {
      throw unsupported(line, `the parameter kind ${key.toUpperCase()} is not supported; the kinds are S, Y and Z`);
    } else if (Object.hasOwn(FORMATS, key)) {
      if (out.format !== void 0)
        throw twice("number format");
      out.format = FORMATS[key];
    } else if (key === "r") {
      if (out.resistance !== void 0)
        throw twice("reference resistance");
      k += 1;
      const value = k < tokens.length ? parseCell(tokens[k]) : void 0;
      if (value === void 0 || !(value > 0))
        throw lineError(line, "the option line needs a number greater than 0 after R");
      out.resistance = value;
    } else {
      throw lineError(line, `the option line has the unknown token ${JSON.stringify(token)}`);
    }
  }
  return out;
}
function readTouchstone(text, ports) {
  if (ports !== void 0)
    checkPorts(ports);
  const warnings = [];
  const frequencies = [];
  const lines = [];
  const a = [];
  const b = [];
  let option;
  let count = ports;
  let need = 0;
  let held;
  let record = [];
  let recordLine = 0;
  let last = -1;
  const setPorts = (n) => {
    count = n;
    need = 1 + 2 * n * n;
    for (let k = 0; k < n * n; k += 1) {
      a.push([]);
      b.push([]);
    }
  };
  if (ports !== void 0)
    setPorts(ports);
  const commit = (numbers, line2) => {
    if (frequencies.length === MAX_TOUCHSTONE_RECORDS) {
      throw new RenderError("E_LIMIT", `the file has more than ${MAX_TOUCHSTONE_RECORDS} data records (line ${line2})`, { line: line2 });
    }
    const frequency = numbers[0];
    if (frequency < 0)
      throw lineError(line2, `the frequency ${frequency} is less than 0`);
    if (frequency <= last)
      throw lineError(line2, `the frequency ${frequency} is not larger than the frequency ${last} before it`);
    last = frequency;
    const n = count;
    for (let k = 0; k < n * n; k += 1) {
      const first = numbers[1 + 2 * k];
      if ((option.format ?? "MA") === "MA" && first < 0)
        throw lineError(line2, `the magnitude ${first} is less than 0`);
      const index = n === 2 && (k === 1 || k === 2) ? 3 - k : k;
      a[index].push(first);
      b[index].push(numbers[2 + 2 * k]);
    }
    frequencies.push(frequency);
    lines.push(line2);
  };
  const feed = (numbers, line2) => {
    const n = count;
    if (n <= 2) {
      if (numbers.length !== need) {
        if (n === 2 && numbers.length === 5 && frequencies.length > 0) {
          throw unsupported(line2, "a line of 5 numbers is noise data; the reader does not read noise data");
        }
        throw countError(line2, `has ${numbers.length} number(s); a record of a file with ${n} port(s) has ${need}`);
      }
      commit(numbers, line2);
      return;
    }
    if (record.length === 0)
      recordLine = line2;
    for (const value of numbers)
      record.push(value);
    if (record.length > need) {
      throw countError(line2, `has more numbers than the record that starts on line ${recordLine} needs; a record of ${n} ports has ${need}`);
    }
    if (record.length === need) {
      commit(record, recordLine);
      record = [];
    }
  };
  const dataLine = (numbers, line2) => {
    if (count !== void 0) {
      feed(numbers, line2);
      return;
    }
    if (held !== void 0) {
      setPorts(numbers.length === 8 ? 4 : 2);
      feed(held.numbers, held.line);
      held = void 0;
      feed(numbers, line2);
      return;
    }
    if (numbers.length === 3)
      setPorts(1);
    else if (numbers.length === 7)
      setPorts(3);
    else if (numbers.length === 9) {
      held = { numbers, line: line2 };
      return;
    } else {
      throw countError(line2, `has ${numbers.length} number(s); the first data line has 3, 7 or 9 numbers, or the option ports gives the count`);
    }
    feed(numbers, line2);
  };
  const size = text.length;
  let i = text.charCodeAt(0) === 65279 ? 1 : 0;
  let line = 0;
  while (i < size) {
    line += 1;
    const start = i;
    let comment = -1;
    while (i < size && text[i] !== "\n" && text[i] !== "\r") {
      if (comment < 0 && text[i] === "!")
        comment = i;
      i += 1;
      if (i - start > MAX_TOUCHSTONE_LINE_CHARS) {
        throw new RenderError("E_LIMIT", `line ${line} has more than ${MAX_TOUCHSTONE_LINE_CHARS} characters`, { line });
      }
    }
    const body = text.slice(start, comment < 0 ? i : comment);
    if (i < size)
      i += text[i] === "\r" && text[i + 1] === "\n" ? 2 : 1;
    const tokens = body.split(/[ \t]+/).filter((token) => token !== "");
    if (tokens.length === 0)
      continue;
    const head = tokens[0];
    if (head.startsWith("[")) {
      throw unsupported(line, "a keyword in brackets is a part of Touchstone version 2; the reader reads version 1 only");
    }
    if (head.startsWith("#")) {
      if (option !== void 0) {
        warnings.push(`line ${line}: the reader ignores a second option line`);
        continue;
      }
      const rest = head.slice(1);
      option = readOptionLine(rest === "" ? tokens.slice(1) : [rest, ...tokens.slice(1)], line);
      continue;
    }
    if (option === void 0)
      throw lineError(line, "a data line comes before the option line; the option line starts with #");
    const numbers = [];
    for (const token of tokens) {
      const value = parseCell(token);
      if (value === void 0) {
        const shown = token.length > TOKEN_START_CHARS ? `${token.slice(0, TOKEN_START_CHARS)}...` : token;
        throw lineError(line, `"${shown}" is not a number`);
      }
      numbers.push(value);
    }
    dataLine(numbers, line);
  }
  if (held !== void 0) {
    setPorts(2);
    feed(held.numbers, held.line);
  }
  if (record.length > 0) {
    throw lineError(recordLine, `the file ends in the record that starts on this line; the record has ${record.length} of ${need} numbers`);
  }
  if (option === void 0 || frequencies.length === 0)
    throw optionError("the file has no data record");
  return {
    unit: option.unit ?? "GHz",
    parameter: option.parameter ?? "S",
    format: option.format ?? "MA",
    resistance: option.resistance ?? 50,
    ports: count,
    frequencies,
    lines,
    a,
    b,
    warnings
  };
}
function checkOptions(options) {
  if (options.view !== void 0 && !TOUCHSTONE_VIEWS.includes(options.view)) {
    throw optionError(`option view must be one of ${TOUCHSTONE_VIEWS.join(", ")}`);
  }
  for (const key of ["params", "title"]) {
    if (options[key] !== void 0 && typeof options[key] !== "string")
      throw optionError(`option ${key} must be a string`);
  }
}
function selectParams(params, data, view) {
  const n = data.ports;
  const kind = data.parameter;
  const selected = [];
  if (params === void 0) {
    for (let row = 1; row <= n; row += 1) {
      for (let column = 1; column <= n; column += 1) {
        if (view !== "vswr" || row === column)
          selected.push({ index: (row - 1) * n + (column - 1), name: `${kind}${row}${column}` });
      }
    }
    return selected;
  }
  const seen = /* @__PURE__ */ new Set();
  for (const part of params.split(",")) {
    const name = part.replace(/^[ \t]+/, "").replace(/[ \t]+$/, "");
    const shown = JSON.stringify(name);
    const match = PARAM_NAME_PATTERN.exec(name);
    if (match === null || match[1].toUpperCase() !== kind) {
      throw optionError(`option params: ${shown} is not a parameter name; a name is ${kind}, then the row and the column, such as ${kind}21`);
    }
    const row = Number(match[2]);
    const column = Number(match[3]);
    if (row > n || column > n)
      throw optionError(`option params: ${shown} names a port over the port count of the file, which is ${n}`);
    if (view === "vswr" && row !== column) {
      throw optionError(`option params: the view vswr is for a reflection parameter such as S11; ${shown} is not one`);
    }
    const index = (row - 1) * n + (column - 1);
    if (seen.has(index))
      throw optionError(`option params: ${shown} is in the selection two times`);
    seen.add(index);
    selected.push({ index, name: `${kind}${row}${column}` });
  }
  return selected;
}
function touchstoneToFigure(text, options = {}) {
  checkOptions(options);
  const data = readTouchstone(text, options.ports);
  const view = options.view ?? "db";
  if (view === "vswr" && data.parameter !== "S") {
    throw optionError(`the view vswr needs S-parameters; this file holds ${data.parameter}-parameters`);
  }
  const selected = selectParams(options.params, data, view);
  const convert = view === "db" ? toDb : view === "phase" ? toPhase : toVswr;
  const warnings = [...data.warnings];
  const rows = data.frequencies.length;
  let dropped = 0;
  let firstLine = Infinity;
  const traces = selected.map(({ index, name }) => {
    const first = data.a[index];
    const second = data.b[index];
    const x = [];
    const y = [];
    for (let j = 0; j < rows; j += 1) {
      const value = convert(data.format, first[j], second[j]);
      if (value === void 0) {
        dropped += 1;
        if (data.lines[j] < firstLine)
          firstLine = data.lines[j];
        continue;
      }
      x.push(data.frequencies[j]);
      y.push(value);
    }
    if (y.length === 0)
      throw optionError(`the parameter ${name} has no point with a finite value in the view ${view}`);
    return { type: "scatter", mode: "lines", name, x, y };
  });
  if (dropped > 0) {
    warnings.push(`line ${firstLine}: the view ${view} drops ${dropped} point(s) that have no finite value; the first point is on this line`);
  }
  const layout = {};
  if (options.title !== void 0)
    layout.title = { text: options.title };
  layout.xaxis = { title: { text: `Frequency (${data.unit})` } };
  layout.yaxis = { title: { text: AXIS_TITLES[view] } };
  return { figure: { data: traces, layout }, warnings };
}

export {
  MAX_TOUCHSTONE_RECORDS,
  MAX_TOUCHSTONE_LINE_CHARS,
  MAX_TOUCHSTONE_PORTS,
  TOUCHSTONE_PARAMS_MAX,
  TOUCHSTONE_VIEWS,
  magnitudeOf,
  toDb,
  toPhase,
  toVswr,
  readTouchstone,
  touchstoneToFigure
};
