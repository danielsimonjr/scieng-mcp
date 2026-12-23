import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  defaultColor
} from "./chunk-BM4YN4FG.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/table.js
var MAX_TABLE_ROWS = 1e5;
var MAX_TABLE_COLUMNS = 256;
var MAX_FIELD_CHARS = 1024;
var MAX_BARS = 5e3;
var TABLE_TYPES = ["line", "scatter", "bar"];
var NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
var DATE_PATTERN = /^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}/;
var COLUMN_NUMBER_PATTERN = /^[1-9]\d{0,3}$/;
var CELL_START_CHARS = 40;
function inputError(message, line) {
  return new RenderError("E_INPUT", message, line === void 0 ? {} : { line });
}
function limitError(message, line) {
  return new RenderError("E_LIMIT", message, { line });
}
function scanTable(text, separator, onRecord) {
  const n = text.length;
  let i = text.charCodeAt(0) === 65279 ? 1 : 0;
  let line = 1;
  const isEnd = (c) => c === "\n" || c === "\r";
  while (i < n) {
    if (isEnd(text[i])) {
      i += text[i] === "\r" && text[i + 1] === "\n" ? 2 : 1;
      line += 1;
      continue;
    }
    const recordLine = line;
    const fields = [];
    for (; ; ) {
      if (fields.length === MAX_TABLE_COLUMNS) {
        throw limitError(`line ${recordLine} has more than ${MAX_TABLE_COLUMNS} fields`, recordLine);
      }
      let value;
      if (text[i] === '"') {
        const quoteLine = line;
        let done = "";
        let start = i + 1;
        let length = 0;
        i = start;
        for (; ; ) {
          if (i >= n)
            throw inputError(`the quote that opens on line ${quoteLine} does not close`, quoteLine);
          const c = text[i];
          if (c === '"') {
            if (text[i + 1] !== '"')
              break;
            done += text.slice(start, i + 1);
            i += 2;
            start = i;
          } else {
            if (c === "\n" || c === "\r" && text[i + 1] !== "\n")
              line += 1;
            i += 1;
          }
          length += 1;
          if (length > MAX_FIELD_CHARS) {
            throw limitError(`a field that starts on line ${quoteLine} has more than ${MAX_FIELD_CHARS} characters`, quoteLine);
          }
        }
        value = done + text.slice(start, i);
        i += 1;
        if (i < n && text[i] !== separator && !isEnd(text[i])) {
          throw inputError(`line ${line} has text after the closing quote of a field`, line);
        }
      } else {
        const start = i;
        while (i < n && text[i] !== separator && !isEnd(text[i])) {
          if (text[i] === '"')
            throw inputError(`line ${line} has a quote in a field with no quotes`, line);
          i += 1;
          if (i - start > MAX_FIELD_CHARS) {
            throw limitError(`a field on line ${line} has more than ${MAX_FIELD_CHARS} characters`, line);
          }
        }
        value = text.slice(start, i);
      }
      fields.push(value);
      if (i >= n || text[i] !== separator)
        break;
      i += 1;
    }
    if (i < n) {
      i += text[i] === "\r" && text[i + 1] === "\n" ? 2 : 1;
      line += 1;
    }
    onRecord(fields, recordLine);
  }
}
function parseCell(cell) {
  let start = 0;
  let end = cell.length;
  while (start < end && (cell[start] === " " || cell[start] === "	"))
    start += 1;
  while (end > start && (cell[end - 1] === " " || cell[end - 1] === "	"))
    end -= 1;
  const body = cell.slice(start, end);
  if (!NUMBER_PATTERN.test(body))
    return void 0;
  const value = Number(body);
  return Number.isFinite(value) ? value : void 0;
}
function columnOf(selector, names, option) {
  let found = -1;
  let count = 0;
  names.forEach((name, index) => {
    if (name !== selector)
      return;
    count += 1;
    if (found < 0)
      found = index;
  });
  if (count > 1)
    throw inputError(`option ${option}: ${JSON.stringify(selector)} names ${count} columns; select the column by its number`);
  if (count === 1)
    return found;
  if (COLUMN_NUMBER_PATTERN.test(selector) && Number(selector) <= names.length)
    return Number(selector) - 1;
  throw inputError(`option ${option}: ${JSON.stringify(selector)} names no column of the table`);
}
function ySelectors(y) {
  const records = [];
  scanTable(y, ",", (fields) => records.push(fields));
  if (records.length === 0)
    throw inputError("option y must name one or more columns");
  if (records.length > 1)
    throw inputError("option y must be one record of column names, with no line end between them");
  return records[0];
}
function checkOptions(options) {
  for (const key of ["x", "y", "title"]) {
    if (options[key] !== void 0 && typeof options[key] !== "string")
      throw inputError(`option ${key} must be a string`);
  }
  if (options.header !== void 0 && typeof options.header !== "boolean")
    throw inputError("option header must be true or false");
  if (options.type !== void 0 && !TABLE_TYPES.includes(options.type)) {
    throw inputError(`option type must be one of ${TABLE_TYPES.join(", ")}`);
  }
}
function cellError(cell, name, line) {
  const shown = cell.length > CELL_START_CHARS ? `${cell.slice(0, CELL_START_CHARS)}...` : cell;
  const date = DATE_PATTERN.test(cell.trim()) ? ". The plot stage has no date axis: convert each date to a number first" : "";
  return inputError(`line ${line}, column ${JSON.stringify(name)}: the cell "${shown}" is not a number${date}`, line);
}
function barFigure(xs, ys, names, layout) {
  const rows = ys[0].length;
  const series = ys.length;
  const x = xs ?? Array.from({ length: rows }, (_unused, j) => j + 1);
  const sorted = [...x].sort((a, b) => a - b);
  let gap = Infinity;
  for (let j = 1; j < sorted.length; j += 1) {
    const step = sorted[j] - sorted[j - 1];
    if (step > 0 && step < gap)
      gap = step;
  }
  if (gap === Infinity)
    gap = 1;
  const width = 0.8 * gap / series;
  const shapes = [];
  const data = [];
  let low = 0;
  let high = 0;
  ys.forEach((values, s) => {
    const color = defaultColor(s);
    const centers = [];
    values.forEach((value, j) => {
      const left = x[j] - 0.4 * gap + s * width;
      shapes.push({ type: "rect", xref: "x", yref: "y", x0: left, x1: left + width, y0: 0, y1: value, fillcolor: color, line: { color, width: 0 } });
      centers.push(left + width / 2);
      if (value < low)
        low = value;
      if (value > high)
        high = value;
    });
    data.push({ type: "scatter", mode: "markers", name: names[s], x: centers, y: values, marker: { symbol: "square", size: 6, color } });
  });
  const pad = (high - low) * 0.05;
  const yRange = high === low ? [0, 1] : [low < 0 ? low - pad : 0, high > 0 ? high + pad : 0];
  const xRange = [sorted[0] - gap / 2, sorted[sorted.length - 1] + gap / 2];
  return {
    data,
    layout: {
      ...layout,
      shapes,
      xaxis: { range: xRange, ...layout.xaxis },
      yaxis: { range: yRange, ...layout.yaxis }
    }
  };
}
function tableToFigure(text, separator, options = {}) {
  checkOptions(options);
  const header = options.header !== false;
  let names;
  let xColumn;
  let yColumns = [];
  let xs;
  const ys = [];
  let rows = 0;
  const select = (first) => {
    const all2 = header ? first : first.map((_unused, index) => `column ${index + 1}`);
    names = all2;
    if (options.x !== void 0) {
      xColumn = columnOf(options.x, all2, "x");
      xs = [];
    }
    yColumns = options.y === void 0 ? all2.map((_unused, index) => index).filter((index) => index !== xColumn) : ySelectors(options.y).map((selector) => columnOf(selector, all2, "y"));
    if (yColumns.length === 0)
      throw inputError("the table has no y column: the x column is its only column");
    const seen = new Set(xColumn === void 0 ? [] : [xColumn]);
    for (const column of yColumns) {
      if (seen.has(column))
        throw inputError(`column ${JSON.stringify(all2[column])} is in the selection two times`);
      seen.add(column);
      ys.push([]);
    }
  };
  scanTable(text, separator, (fields, line) => {
    if (names === void 0) {
      select(fields);
      if (header)
        return;
    }
    if (fields.length !== names.length) {
      throw inputError(`line ${line} has ${fields.length} field(s); the first record has ${names.length}`, line);
    }
    rows += 1;
    if (rows > MAX_TABLE_ROWS)
      throw limitError(`the table has more than ${MAX_TABLE_ROWS} data records (line ${line})`, line);
    if (xColumn !== void 0) {
      const value = parseCell(fields[xColumn]);
      if (value === void 0)
        throw cellError(fields[xColumn], names[xColumn], line);
      xs.push(value);
    }
    yColumns.forEach((column, k) => {
      const value = parseCell(fields[column]);
      if (value === void 0)
        throw cellError(fields[column], names[column], line);
      ys[k].push(value);
    });
  });
  if (names === void 0 || rows === 0)
    throw inputError("the table has no data record");
  const all = names;
  const traceNames = yColumns.map((column) => all[column]);
  const layout = {};
  if (options.title !== void 0)
    layout.title = { text: options.title };
  if (xColumn !== void 0)
    layout.xaxis = { title: { text: all[xColumn] } };
  if (traceNames.length === 1)
    layout.yaxis = { title: { text: traceNames[0] } };
  if (options.type === "bar") {
    if (rows * ys.length > MAX_BARS) {
      throw new RenderError("E_LIMIT", `a bar figure of ${rows * ys.length} bars is over the limit of ${MAX_BARS} bars`);
    }
    return barFigure(xs, ys, traceNames, layout);
  }
  const mode = options.type === "scatter" ? "markers" : "lines";
  const data = ys.map((values, k) => ({ type: "scatter", mode, name: traceNames[k], ...xs === void 0 ? {} : { x: xs }, y: values }));
  return { data, layout };
}

export {
  MAX_TABLE_ROWS,
  MAX_BARS,
  TABLE_TYPES,
  parseCell,
  columnOf,
  ySelectors,
  barFigure,
  tableToFigure
};
