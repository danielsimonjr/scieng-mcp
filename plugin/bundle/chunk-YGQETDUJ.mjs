import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  findCard
} from "./chunk-ONTQKR6T.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/fits/table.js
var MAX_FIELDS = 999;
var ELEMENT_BYTES = { L: 1, X: 1, B: 1, I: 2, J: 4, K: 8, A: 1, E: 4, D: 8, C: 8, M: 16, P: 8, Q: 16 };
var BINARY_NUMBERS = "BIJKED";
var ASCII_NUMBERS = "IFED";
var BINARY_FORMAT = /^(\d{0,9})([LXBIJKAEDCMPQ])(.*)$/;
var ASCII_FORMAT = /^([AIFED])(\d{1,9})(?:\.(\d{1,9}))?$/;
var INTEGER = /^[+-]?\d+$/;
var REAL = /^([+-]?)(\d*)(?:(\.)(\d*))?(?:[EDed]([+-]?\d+))?$/;
function readBinaryFormat(text) {
  const match = BINARY_FORMAT.exec(text.trimEnd());
  if (match === null)
    return void 0;
  const letter = match[2];
  const repeat = match[1] === "" ? 1 : Number(match[1]);
  const descriptor = letter === "P" || letter === "Q";
  if (match[3] !== "" && letter !== "A" && !descriptor)
    return void 0;
  if (descriptor && repeat > 1)
    return void 0;
  const bytes = letter === "X" ? Math.ceil(repeat / 8) : repeat * ELEMENT_BYTES[letter];
  return { repeat, letter, bytes };
}
function readAsciiFormat(text) {
  const match = ASCII_FORMAT.exec(text.trimEnd());
  if (match === null)
    return void 0;
  const letter = match[1];
  const real = letter !== "A" && letter !== "I";
  if (real !== (match[3] !== void 0))
    return void 0;
  const width = Number(match[2]);
  if (width < 1)
    return void 0;
  return { letter, width, decimals: real ? Number(match[3]) : 0 };
}
function readAsciiNumber(field, letter, decimals) {
  let start = 0;
  let end = field.length;
  while (start < end && field[start] === " ")
    start += 1;
  while (end > start && field[end - 1] === " ")
    end -= 1;
  if (start === end)
    return Number.NaN;
  const body = field.slice(start, end);
  if (letter === "I")
    return INTEGER.test(body) ? Number(body) : void 0;
  const match = REAL.exec(body);
  if (match === null)
    return void 0;
  const sign = match[1];
  const whole = match[2];
  const fraction = match[4] ?? "";
  if (whole === "" && fraction === "")
    return void 0;
  const power = Number(match[5] ?? "0") - (match[3] === void 0 ? decimals : 0);
  return Number(`${sign}${whole}.${fraction}e${power}`);
}
function isTileImage(unit) {
  return unit.kind === "bintable" && findCard(unit.cards, "ZIMAGE")?.value === true;
}
function isTableUnit(unit) {
  return (unit.kind === "table" || unit.kind === "bintable") && !isTileImage(unit);
}
function shown(card) {
  if (card === void 0)
    return "the header has no such card";
  return card.value === void 0 ? "it has no value" : `it is ${JSON.stringify(card.value)}`;
}
function stringOf(card, keyword, unit) {
  if (card === void 0)
    return void 0;
  if (typeof card.value !== "string")
    throw new RenderError("E_INPUT", `unit ${unit}: ${keyword} must be a string; ${shown(card)}`);
  return card.value.trimEnd();
}
function describeTable(unit) {
  const at = unit.index;
  if (unit.kind !== "table" && unit.kind !== "bintable")
    throw new RenderError("E_INPUT", `unit ${at} is ${unit.kind === "image" ? "an" : "a"} ${unit.kind} unit, not a table`);
  const ascii = unit.kind === "table";
  if (unit.bitpix !== 8)
    throw new RenderError("E_INPUT", `unit ${at}: BITPIX of a table must be 8; it is ${unit.bitpix}`);
  if (unit.axes.length !== 2)
    throw new RenderError("E_INPUT", `unit ${at}: NAXIS of a table must be 2; it is ${unit.axes.length}`);
  if (unit.gcount !== 1)
    throw new RenderError("E_INPUT", `unit ${at}: GCOUNT of a table must be 1; it is ${unit.gcount}`);
  if (ascii && unit.pcount !== 0)
    throw new RenderError("E_INPUT", `unit ${at}: PCOUNT of an ASCII table must be 0; it is ${unit.pcount}`);
  const [rowBytes, rows] = unit.axes;
  const cards = /* @__PURE__ */ new Map();
  for (const card of unit.cards) {
    if (!cards.has(card.keyword))
      cards.set(card.keyword, card);
  }
  const fields = cards.get("TFIELDS");
  const count = fields?.value;
  if (!(typeof count === "number" && Number.isInteger(count) && count >= 0 && count <= MAX_FIELDS)) {
    throw new RenderError("E_INPUT", `unit ${at}: TFIELDS must be an integer from 0 to ${MAX_FIELDS}; ${shown(fields)}`);
  }
  const columns = [];
  let offset = 0;
  for (let n = 1; n <= count; n++) {
    const formCard = cards.get(`TFORM${n}`);
    const format = stringOf(formCard, `TFORM${n}`, at);
    if (format === void 0)
      throw new RenderError("E_INPUT", `unit ${at}: TFORM${n} must be a string; ${shown(formCard)}`);
    let letter;
    let repeat = 1;
    let width;
    let decimals = 0;
    if (ascii) {
      const read = readAsciiFormat(format);
      if (read === void 0)
        throw new RenderError("E_INPUT", `unit ${at}: TFORM${n} is ${JSON.stringify(format)}; the format of an ASCII table is Aw, Iw, Fw.d, Ew.d or Dw.d`);
      const startCard = cards.get(`TBCOL${n}`);
      const start = startCard?.value;
      if (!(typeof start === "number" && Number.isInteger(start) && start >= 1)) {
        throw new RenderError("E_INPUT", `unit ${at}: TBCOL${n} must be an integer of 1 or more; ${shown(startCard)}`);
      }
      ({ letter, width, decimals } = read);
      offset = start - 1;
      if (offset + width > rowBytes)
        throw new RenderError("E_INPUT", `unit ${at}: the field of column ${n} ends at character ${offset + width}; NAXIS1 is ${rowBytes}`);
    } else {
      const read = readBinaryFormat(format);
      if (read === void 0) {
        throw new RenderError("E_INPUT", `unit ${at}: TFORM${n} is ${JSON.stringify(format)}; the format of a binary table is a repeat count and one of the letters ${Object.keys(ELEMENT_BYTES).join(", ")}`);
      }
      ({ letter, repeat } = read);
      width = read.bytes;
    }
    const name = stringOf(cards.get(`TTYPE${n}`), `TTYPE${n}`, at);
    const unitText = stringOf(cards.get(`TUNIT${n}`), `TUNIT${n}`, at);
    const scaleCard = cards.get(`TSCAL${n}`);
    if (scaleCard !== void 0 && (typeof scaleCard.value !== "number" || scaleCard.value === 0)) {
      throw new RenderError("E_INPUT", `unit ${at}: TSCAL${n} must be a number that is not 0; ${shown(scaleCard)}`);
    }
    const zeroCard = cards.get(`TZERO${n}`);
    if (zeroCard !== void 0 && typeof zeroCard.value !== "number")
      throw new RenderError("E_INPUT", `unit ${at}: TZERO${n} must be a number; ${shown(zeroCard)}`);
    const nullCard = cards.get(`TNULL${n}`);
    const nullValue = nullCard?.value;
    if (nullCard !== void 0) {
      if (ascii && typeof nullValue !== "string")
        throw new RenderError("E_INPUT", `unit ${at}: TNULL${n} of an ASCII table must be a string; ${shown(nullCard)}`);
      const integer = typeof nullValue === "number" ? Number.isInteger(nullValue) : typeof nullValue === "string" && INTEGER.test(nullValue);
      if (!ascii && !integer)
        throw new RenderError("E_INPUT", `unit ${at}: TNULL${n} of a binary table must be an integer; ${shown(nullCard)}`);
    }
    columns.push({
      number: n,
      ...name === void 0 ? {} : { name },
      format,
      ...unitText === void 0 ? {} : { unit: unitText },
      letter,
      repeat,
      offset,
      width,
      decimals,
      scale: scaleCard?.value ?? 1,
      zero: zeroCard?.value ?? 0,
      ...nullValue === void 0 ? {} : { nullValue }
    });
    if (!ascii)
      offset += width;
  }
  if (!ascii && offset !== rowBytes)
    throw new RenderError("E_INPUT", `unit ${at}: NAXIS1 is ${rowBytes}; the fields of the table have ${offset} bytes`);
  return { unit: at, ascii, rowBytes, rows, columns };
}
function columnLabel(column) {
  return column.name === void 0 ? String(column.number) : JSON.stringify(column.name);
}
function isDrawable(table, column) {
  return table.ascii ? ASCII_NUMBERS.includes(column.letter) : column.repeat === 1 && BINARY_NUMBERS.includes(column.letter);
}
function checkDrawable(table, column) {
  const start = `unit ${table.unit}: the column ${columnLabel(column)} has the format ${JSON.stringify(column.format)}`;
  if (table.ascii) {
    if (!isDrawable(table, column))
      throw new RenderError("E_INPUT", `${start}; a figure shows a number column of the type I, F, E or D`);
    return;
  }
  if (column.letter === "P" || column.letter === "Q")
    throw new RenderError("E_UNSUPPORTED", `${start}; the engine does not read a variable-length array`);
  if (!isDrawable(table, column)) {
    throw new RenderError("E_INPUT", `${start}; a figure shows a number column of the type B, I, J, K, E or D with the repeat count 1`);
  }
}
function storedBinary(view, at, column, nullValue, table, row) {
  let stored;
  switch (column.letter) {
    case "E":
      return view.getFloat32(at);
    case "D":
      return view.getFloat64(at);
    case "B":
      stored = view.getUint8(at);
      break;
    case "I":
      stored = view.getInt16(at);
      break;
    case "J":
      stored = view.getInt32(at);
      break;
    default: {
      const big = view.getBigInt64(at);
      if (big === nullValue)
        return Number.NaN;
      stored = Number(big);
      if (!Number.isSafeInteger(stored)) {
        throw new RenderError("E_UNSUPPORTED", `unit ${table.unit}, row ${row + 1}: the column ${columnLabel(column)} holds an integer of 64 bits that is not a safe integer`);
      }
      return stored;
    }
  }
  return stored === nullValue ? Number.NaN : stored;
}
function readColumn(bytes, unit, table, column) {
  checkDrawable(table, column);
  const values = new Float64Array(table.rows);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const { scale, zero } = column;
  const blank = typeof column.nullValue === "string" ? column.nullValue.trim() : void 0;
  let nullValue;
  if (!table.ascii && column.nullValue !== void 0)
    nullValue = column.letter === "K" ? BigInt(column.nullValue) : Number(column.nullValue);
  for (let row = 0; row < table.rows; row++) {
    const at = unit.dataOffset + row * table.rowBytes + column.offset;
    let stored;
    if (table.ascii) {
      let field = "";
      for (let i = 0; i < column.width; i++)
        field += String.fromCharCode(bytes[at + i]);
      const read = field.trim() === blank ? Number.NaN : readAsciiNumber(field, column.letter, column.decimals);
      if (read === void 0) {
        throw new RenderError("E_INPUT", `unit ${table.unit}, row ${row + 1}: the field ${JSON.stringify(field)} of the column ${columnLabel(column)} is not a number of the format ${column.format}`);
      }
      stored = read;
    } else {
      stored = storedBinary(view, at, column, nullValue, table, row);
    }
    const value = zero + scale * stored;
    values[row] = Number.isFinite(value) ? value : Number.NaN;
  }
  return values;
}
function checkTables(file) {
  for (const unit of file.units) {
    if (isTableUnit(unit))
      describeTable(unit);
  }
}

export {
  MAX_FIELDS,
  ELEMENT_BYTES,
  readBinaryFormat,
  readAsciiFormat,
  readAsciiNumber,
  isTileImage,
  isTableUnit,
  describeTable,
  columnLabel,
  isDrawable,
  checkDrawable,
  readColumn,
  checkTables
};
