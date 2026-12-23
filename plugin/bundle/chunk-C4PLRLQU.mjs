import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_BARS,
  barFigure
} from "./chunk-HS5GHDOQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/jcamp.js
var MAX_JCAMP_POINTS = 1e5;
var MAX_JCAMP_LINE_CHARS = 1024;
var MAX_JCAMP_RECORDS = 1e3;
var MAX_JCAMP_VALUE_CHARS = 4096;
var NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
var COUNT_PATTERN = /^\d+$/;
var SQZ_POSITIVE = "@ABCDEFGHI";
var SQZ_NEGATIVE = "abcdefghi";
var DIF_POSITIVE = "%JKLMNOPQR";
var DIF_NEGATIVE = "jklmnopqr";
var DUP_COUNTS = "STUVWXYZs";
var X_TOLERANCE = 1e-9;
var Y_TOLERANCE = 1e-6;
var SHOWN_CHARS = 40;
function isDigit(c) {
  return c !== void 0 && c >= "0" && c <= "9";
}
function isSign(c) {
  return c === "+" || c === "-";
}
function decodeAsdfLine(text, line, room) {
  const fail = (message, at) => new RenderError("E_INPUT", `line ${line}, column ${at + 1}: ${message}`, { line, column: at + 1 });
  const n = text.length;
  const ys = [];
  let x;
  let step = 0;
  let dif = false;
  let afterDup = false;
  let i = 0;
  while (i < n) {
    const c = text[i];
    if (c === " " || c === "	" || c === ",") {
      i += 1;
      continue;
    }
    const start = i;
    let kind = "value";
    let head = "";
    let k;
    if (isSign(c)) {
      head = c;
      i += 1;
    } else if (isDigit(c) || c === ".") {
      head = "";
    } else if ((k = SQZ_POSITIVE.indexOf(c)) >= 0) {
      head = String(k);
      i += 1;
    } else if ((k = SQZ_NEGATIVE.indexOf(c)) >= 0) {
      head = `-${k + 1}`;
      i += 1;
    } else if ((k = DIF_POSITIVE.indexOf(c)) >= 0) {
      kind = "dif";
      head = String(k);
      i += 1;
    } else if ((k = DIF_NEGATIVE.indexOf(c)) >= 0) {
      kind = "dif";
      head = `-${k + 1}`;
      i += 1;
    } else if ((k = DUP_COUNTS.indexOf(c)) >= 0) {
      kind = "dup";
      head = String(k + 1);
      i += 1;
    } else {
      throw fail(`the character ${JSON.stringify(c)} is not a part of a number`, start);
    }
    let j = i;
    while (j < n && (isDigit(text[j]) || text[j] === "."))
      j += 1;
    if ((text[j] === "E" || text[j] === "e") && isSign(text[j + 1]) && isDigit(text[j + 2])) {
      j += 3;
      while (j < n && isDigit(text[j]))
        j += 1;
    }
    const body = head + text.slice(i, j);
    i = j;
    if (kind === "dup") {
      if (!COUNT_PATTERN.test(body))
        throw fail(`the DUP count "${text.slice(start, j)}" is not an integer`, start);
      if (ys.length === 0)
        throw fail("a DUP count needs a Y value before it on the line", start);
      if (afterDup)
        throw fail("a DUP count cannot follow a DUP count", start);
      const count = Number(body);
      if (count - 1 > room - ys.length)
        throw fail(`the DUP count ${body} gives more values than the file has points`, start);
      for (let r = 1; r < count; r += 1)
        ys.push(ys[ys.length - 1] + (dif ? step : 0));
      afterDup = true;
      continue;
    }
    if (!NUMBER_PATTERN.test(body))
      throw fail(`"${text.slice(start, j)}" is not a number`, start);
    const value = Number(body);
    if (!Number.isFinite(value))
      throw fail(`the number "${text.slice(start, j)}" is not finite`, start);
    afterDup = false;
    if (x === void 0) {
      if (kind === "dif")
        throw fail("a line must start with an X value, not with a DIF form", start);
      x = value;
      continue;
    }
    if (ys.length === room)
      throw fail("the line gives more values than the file has points", start);
    if (kind === "dif") {
      if (ys.length === 0)
        throw fail("a DIF form needs a Y value before it on the line", start);
      step = value;
      dif = true;
      ys.push(ys[ys.length - 1] + value);
    } else {
      dif = false;
      ys.push(value);
    }
  }
  if (x === void 0 || ys.length === 0)
    throw fail("a data line needs an X value and one or more Y values", 0);
  return { x, ys, dif };
}
function inputError(message, line) {
  return new RenderError("E_INPUT", message, line === void 0 ? {} : { line });
}
function limitError(message, line) {
  return new RenderError("E_LIMIT", message, { line });
}
function unsupported(message, line) {
  return new RenderError("E_UNSUPPORTED", `line ${line}: ${message}`, { line });
}
function labelKey(label) {
  return label.replace(/[\s\-/_]/g, "").toUpperCase();
}
function shown(text) {
  return text.length > SHOWN_CHARS ? `${text.slice(0, SHOWN_CHARS)}...` : text;
}
var SINGLE_LABELS = {
  JCAMPDX: "##JCAMP-DX=",
  DATATYPE: "##DATA TYPE=",
  XUNITS: "##XUNITS=",
  YUNITS: "##YUNITS=",
  FIRSTX: "##FIRSTX=",
  LASTX: "##LASTX=",
  XFACTOR: "##XFACTOR=",
  YFACTOR: "##YFACTOR=",
  NPOINTS: "##NPOINTS="
};
var ALWAYS_NECESSARY = ["JCAMPDX", "DATATYPE", "XUNITS", "YUNITS", "NPOINTS"];
var XYDATA_NECESSARY = ["JCAMPDX", "DATATYPE", "XUNITS", "YUNITS", "FIRSTX", "LASTX", "XFACTOR", "YFACTOR", "NPOINTS"];
var TABLE_LABELS = ["XYDATA", "XYPOINTS", "PEAKTABLE"];
function readHeader(single, peaks, line) {
  for (const key of peaks ? ALWAYS_NECESSARY : XYDATA_NECESSARY) {
    if (!single.has(key))
      throw inputError(`line ${line}: the file has no record ${SINGLE_LABELS[key]} before its data table`, line);
  }
  const number = (key, fallback) => {
    const record = single.get(key);
    if (record === void 0)
      return fallback;
    const value = NUMBER_PATTERN.test(record.value) ? Number(record.value) : Number.NaN;
    if (!Number.isFinite(value))
      throw inputError(`line ${record.line}: the value "${shown(record.value)}" of ${SINGLE_LABELS[key]} is not a number`, record.line);
    return value;
  };
  const factor = (key) => {
    const value = number(key, 1);
    if (value === 0)
      throw inputError(`line ${single.get(key).line}: ${SINGLE_LABELS[key]} must not be zero`, single.get(key).line);
    return value;
  };
  const count = single.get("NPOINTS");
  const points = COUNT_PATTERN.test(count.value) ? Number(count.value) : 0;
  if (points < 1)
    throw inputError(`line ${count.line}: the value "${shown(count.value)}" of ##NPOINTS= is not an integer from 1`, count.line);
  const most = peaks ? MAX_BARS : MAX_JCAMP_POINTS;
  if (points > most) {
    throw limitError(`line ${count.line}: ##NPOINTS=${shown(count.value)} is over the limit of ${most} ${peaks ? "peaks" : "points"}`, count.line);
  }
  const xFactor = factor("XFACTOR");
  const yFactor = factor("YFACTOR");
  const firstX = number("FIRSTX", 0);
  const lastX = number("LASTX", 0);
  if (!peaks && points > 1 && firstX === lastX)
    throw inputError(`line ${line}: ##FIRSTX= and ##LASTX= are equal, and the file has ${points} points`, line);
  const step = points > 1 ? (lastX - firstX) / (points - 1) : 0;
  const xTolerance = Math.abs(step) / 2 + X_TOLERANCE * Math.max(Math.abs(firstX), Math.abs(lastX));
  return { firstX, step, xFactor, yFactor, points, xTolerance };
}
function readJcamp(text) {
  const lines = (text.charCodeAt(0) === 65279 ? text.slice(1) : text).split(/\r\n|\n|\r/);
  const records = [];
  const single = /* @__PURE__ */ new Map();
  let state = "header";
  let open;
  let titled = false;
  let header;
  const xs = [];
  const raw = [];
  let check = false;
  const finish = (line) => {
    if (raw.length !== header.points) {
      const what = state === "peaks" ? "peaks" : "points";
      throw inputError(`line ${line}: the data table has ${raw.length} ${what}, and ##NPOINTS= gives ${header.points}`, line);
    }
  };
  const onRecord = (content, line) => {
    const eq = content.indexOf("=");
    if (eq < 0)
      throw inputError(`line ${line}: the record "${shown(content)}" has no = after its label`, line);
    const label = content.slice(2, eq).trim();
    const value = content.slice(eq + 1).trim();
    const key = labelKey(label);
    if (state === "end") {
      if (key === "TITLE")
        throw unsupported("a second ##TITLE= starts a second block; the reader takes one spectrum", line);
      throw inputError(`line ${line}: a record after ##END= is not permitted`, line);
    }
    if (state !== "header") {
      if (key === "END") {
        finish(line);
        state = "end";
        return;
      }
      if (key === "TITLE")
        throw unsupported("a second ##TITLE= starts a second block; the reader takes one spectrum", line);
      if (TABLE_LABELS.includes(key))
        throw unsupported("a second data table is not supported", line);
      throw inputError(`line ${line}: the record ##${shown(label)}= is in the data table; the reader expects ##END=`, line);
    }
    if (key === "") {
      open = { label, value, line };
      return;
    }
    if (!titled && key !== "TITLE")
      throw inputError(`line ${line}: the first record must be ##TITLE=`, line);
    if (key === "END")
      throw inputError(`line ${line}: ##END= comes before a data table`, line);
    if (records.length === MAX_JCAMP_RECORDS)
      throw limitError(`line ${line}: the file has more than ${MAX_JCAMP_RECORDS} labelled data records`, line);
    const record = { label, value, line };
    records.push(record);
    open = record;
    if (key === "TITLE") {
      if (titled)
        throw unsupported("a second ##TITLE= starts a second block; the reader takes one spectrum", line);
      titled = true;
      return;
    }
    if (key === "BLOCKS")
      throw unsupported("##BLOCKS= is a record of a compound file; the reader takes one spectrum", line);
    if (key === "NTUPLES" || key === "DATACLASS" && labelKey(value) === "NTUPLES")
      throw unsupported("NTUPLES data is not supported", line);
    if (key === "DATATYPE" && labelKey(value) === "LINK")
      throw unsupported("##DATA TYPE=LINK is a compound file; the reader takes one spectrum", line);
    if (Object.hasOwn(SINGLE_LABELS, key)) {
      if (single.has(key))
        throw inputError(`line ${line}: the record ${SINGLE_LABELS[key]} occurs two times (the first is on line ${single.get(key).line})`, line);
      single.set(key, record);
      return;
    }
    if (!TABLE_LABELS.includes(key))
      return;
    const list = labelKey(value);
    const peaks = key === "PEAKTABLE";
    if (key === "XYPOINTS" || list !== (peaks ? "(XY..XY)" : "(X++(Y..Y))")) {
      throw unsupported(`the data table ##${shown(label)}=${shown(value)} is not supported; the reader takes ##XYDATA=(X++(Y..Y)) and ##PEAK TABLE=(XY..XY)`, line);
    }
    header = readHeader(single, peaks, line);
    state = peaks ? "peaks" : "xydata";
    open = void 0;
  };
  const onCurveLine = (content, line) => {
    const h2 = header;
    const decoded = decodeAsdfLine(content, line, h2.points - raw.length + 1);
    let ys = decoded.ys;
    let index = raw.length;
    if (check) {
      const last = raw[raw.length - 1];
      if (Math.abs(ys[0] - last) > Y_TOLERANCE * Math.max(1, Math.abs(last))) {
        throw inputError(`line ${line}: the Y check fails: the line starts with ${ys[0]}, and the last value of the line before it is ${last}`, line);
      }
      ys = ys.slice(1);
      index -= 1;
    }
    const expected = h2.firstX + index * h2.step;
    const got = decoded.x * h2.xFactor;
    if (!(Math.abs(got - expected) <= h2.xTolerance)) {
      throw inputError(`line ${line}: the abscissa check fails: the line starts at X ${got}, and point ${index + 1} is at X ${expected}`, line);
    }
    if (raw.length + ys.length > h2.points)
      throw inputError(`line ${line}: the data table has more points than ##NPOINTS=${h2.points}`, line);
    for (const y2 of ys)
      raw.push(y2);
    check = decoded.dif;
  };
  const onPeakLine = (trimmed, line) => {
    const h2 = header;
    const fields = trimmed.split(/[\s,;]+/).filter((field) => field !== "");
    const values = fields.map((field) => {
      const value = NUMBER_PATTERN.test(field) ? Number(field) : Number.NaN;
      if (!Number.isFinite(value))
        throw inputError(`line ${line}: "${shown(field)}" is not a number`, line);
      return value;
    });
    if (values.length % 2 === 1)
      throw inputError(`line ${line}: the line has ${values.length} numbers; a peak needs an X and a Y`, line);
    if (raw.length + values.length / 2 > h2.points)
      throw inputError(`line ${line}: the data table has more peaks than ##NPOINTS=${h2.points}`, line);
    for (let k = 0; k < values.length; k += 2) {
      xs.push(values[k] * h2.xFactor);
      raw.push(values[k + 1]);
    }
  };
  for (let at = 0; at < lines.length; at += 1) {
    const whole = lines[at];
    const line = at + 1;
    if (whole.length > MAX_JCAMP_LINE_CHARS)
      throw limitError(`line ${line} has more than ${MAX_JCAMP_LINE_CHARS} characters`, line);
    const comment = whole.indexOf("$$");
    const content = comment < 0 ? whole : whole.slice(0, comment);
    if (content.startsWith("##")) {
      onRecord(content, line);
      continue;
    }
    const trimmed = content.trim();
    if (trimmed === "")
      continue;
    if (state === "xydata")
      onCurveLine(content, line);
    else if (state === "peaks")
      onPeakLine(trimmed, line);
    else if (state === "end")
      throw inputError(`line ${line}: text after ##END= is not permitted`, line);
    else if (open === void 0)
      throw inputError(`line ${line}: the text is before the first record; the first record must be ##TITLE=`, line);
    else {
      open.value = open.value === "" ? trimmed : `${open.value} ${trimmed}`;
      if (open.value.length > MAX_JCAMP_VALUE_CHARS) {
        throw limitError(`line ${line}: the value of ##${shown(open.label)}= has more than ${MAX_JCAMP_VALUE_CHARS} characters`, line);
      }
    }
  }
  if (state === "header")
    throw inputError("the file has no data table: the reader takes ##XYDATA=(X++(Y..Y)) and ##PEAK TABLE=(XY..XY)");
  if (state !== "end" || header === void 0)
    throw inputError("the file has no ##END= after its data table");
  const h = header;
  const kind = xs.length > 0 ? "peaks" : "xydata";
  const x = kind === "peaks" ? xs : raw.map((_unused, i) => h.firstX + i * h.step);
  const y = raw.map((value) => value * h.yFactor);
  for (const values of [x, y]) {
    if (!values.every(Number.isFinite))
      throw inputError("a value of the data table is not finite after its factor");
  }
  return {
    records,
    kind,
    title: records[0].value,
    xUnits: single.get("XUNITS").value,
    yUnits: single.get("YUNITS").value,
    x,
    y
  };
}
function isWavenumber(units) {
  return units.replace(/\s/g, "").toUpperCase() === "1/CM";
}
function jcampToFigure(text) {
  const spectrum = readJcamp(text);
  const layout = {};
  if (spectrum.title !== "")
    layout.title = { text: spectrum.title };
  if (spectrum.xUnits !== "")
    layout.xaxis = { title: { text: spectrum.xUnits } };
  if (spectrum.yUnits !== "")
    layout.yaxis = { title: { text: spectrum.yUnits } };
  const reversed = isWavenumber(spectrum.xUnits);
  if (spectrum.kind === "peaks") {
    const figure = barFigure(spectrum.x, [spectrum.y], [spectrum.yUnits === "" ? "peaks" : spectrum.yUnits], layout);
    if (reversed) {
      const axis = figure.layout.xaxis;
      axis.range = [axis.range[1], axis.range[0]];
    }
    return { figure, records: spectrum.records };
  }
  if (reversed) {
    let low = Infinity;
    let high = -Infinity;
    for (const value of spectrum.x) {
      if (value < low)
        low = value;
      if (value > high)
        high = value;
    }
    if (high > low)
      layout.xaxis = { ...layout.xaxis, range: [high, low] };
  }
  return { figure: { data: [{ type: "scatter", mode: "lines", x: spectrum.x, y: spectrum.y }], layout }, records: spectrum.records };
}

export {
  MAX_JCAMP_POINTS,
  MAX_JCAMP_LINE_CHARS,
  MAX_JCAMP_RECORDS,
  MAX_JCAMP_VALUE_CHARS,
  decodeAsdfLine,
  readJcamp,
  jcampToFigure
};
