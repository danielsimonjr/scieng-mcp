import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/fits/cards.js
var CARD_CHARS = 80;
var MAX_STRING_CHARS = 65536;
var INTEGER = /^[+-]?\d+$/;
var REAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[EDed][+-]?\d+)?$/;
var COMMENT_KEYWORDS = /* @__PURE__ */ new Set(["COMMENT", "HISTORY", ""]);
function readQuoted(field, start) {
  let text = "";
  let at = start + 1;
  while (at < field.length) {
    const ch = field[at];
    if (ch !== "'") {
      text += ch;
      at += 1;
    } else if (field[at + 1] === "'") {
      text += "'";
      at += 2;
    } else {
      return { text: text.trimEnd(), end: at + 1 };
    }
  }
  return void 0;
}
function skipBlanks(field) {
  let at = 0;
  while (at < field.length && field[at] === " ")
    at += 1;
  return at;
}
function commentAfter(rest) {
  const text = rest.trim();
  return text.startsWith("/") ? text.slice(1).trim() : text;
}
function withComment(target, comment) {
  if (comment !== "")
    target.comment = comment;
  return target;
}
function readCard(text, where) {
  const keyword = text.slice(0, 8).trimEnd();
  if (COMMENT_KEYWORDS.has(keyword) || text[8] !== "=" || text[9] !== " ") {
    return withComment({ keyword }, text.slice(8).trim());
  }
  const field = text.slice(10);
  const start = skipBlanks(field);
  if (field[start] === "'") {
    const quoted = readQuoted(field, start);
    if (quoted === void 0)
      throw new RenderError("E_INPUT", `${where}: the string of ${keyword} has no closing quote`);
    return withComment({ keyword, value: quoted.text, quoted: true }, commentAfter(field.slice(quoted.end)));
  }
  const slash = field.indexOf("/");
  const token = (slash < 0 ? field : field.slice(0, slash)).trim();
  const out = withComment({ keyword }, slash < 0 ? "" : field.slice(slash + 1).trim());
  if (token === "")
    return out;
  if (token === "T" || token === "F")
    return { ...out, value: token === "T" };
  if (INTEGER.test(token)) {
    const value = Number(token);
    return Number.isSafeInteger(value) ? { ...out, value } : { ...out, value: token, unread: true };
  }
  if (REAL.test(token)) {
    const value = Number(token.replace(/[Dd]/, "E"));
    return Number.isFinite(value) ? { ...out, value } : { ...out, value: token, unread: true };
  }
  return { ...out, value: token, unread: true };
}
function continueString(previous, text, where) {
  if (previous === void 0 || previous.quoted !== true || typeof previous.value !== "string" || !previous.value.endsWith("&"))
    return false;
  if (text.slice(0, 8) !== "CONTINUE")
    return false;
  const field = text.slice(8);
  const start = skipBlanks(field);
  if (field[start] !== "'")
    return false;
  const quoted = readQuoted(field, start);
  if (quoted === void 0)
    throw new RenderError("E_INPUT", `${where}: the string of CONTINUE has no closing quote`);
  const joined = previous.value.slice(0, -1) + quoted.text;
  if (joined.length > MAX_STRING_CHARS) {
    throw new RenderError("E_LIMIT", `${where}: the string of ${previous.keyword} has more than ${MAX_STRING_CHARS} characters`);
  }
  previous.value = joined;
  const comment = commentAfter(field.slice(quoted.end));
  if (comment !== "")
    previous.comment = previous.comment === void 0 ? comment : `${previous.comment} ${comment}`;
  return true;
}

// node_modules/@danielsimonjr/sciengjs/dist/fits/reader.js
var BLOCK_BYTES = 2880;
var MAX_UNITS = 1e3;
var MAX_AXES = 999;
var BITPIX_VALUES = [8, 16, 32, 64, -32, -64];
var SIMPLE_START = "SIMPLE  =";
var XTENSION = "XTENSION";
var EXTENSION_KINDS = { IMAGE: "image", TABLE: "table", BINTABLE: "bintable" };
function startsWith(bytes, offset, text) {
  if (offset + text.length > bytes.byteLength)
    return false;
  for (let i = 0; i < text.length; i++) {
    if (bytes[offset + i] !== text.charCodeAt(i))
      return false;
  }
  return true;
}
function shown(card) {
  return card.value === void 0 ? "it has no value" : `it is ${JSON.stringify(card.value)}`;
}
function findCard(cards, keyword) {
  return cards.find((card) => card.keyword === keyword);
}
function isCount(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}
function readHeader(bytes, offset, unit) {
  const cards = [];
  const unread = [];
  let previous;
  for (let at = offset, number = 1; ; at += CARD_CHARS, number++) {
    if (at + CARD_CHARS > bytes.byteLength) {
      throw new RenderError("E_INPUT", `unit ${unit}: the header has no END card before the end of the file`);
    }
    const where = `unit ${unit}, card ${number}`;
    let text = "";
    for (let i = 0; i < CARD_CHARS; i++) {
      const byte = bytes[at + i];
      if (byte < 32 || byte > 126) {
        throw new RenderError("E_INPUT", `${where}: the byte ${byte} at column ${i + 1} is not a printable ASCII character`);
      }
      text += String.fromCharCode(byte);
    }
    if (text.slice(0, 8) === "END     ")
      return { cards, end: at + CARD_CHARS, unread };
    if (continueString(previous, text, where))
      continue;
    previous = readCard(text, where);
    cards.push(previous);
    if (previous.unread === true)
      unread.push(previous);
  }
}
function mandatory(cards, position, keyword, unit) {
  const card = cards[position];
  const where = `unit ${unit}, card ${position + 1}`;
  if (card === void 0)
    throw new RenderError("E_INPUT", `${where}: the card must be ${keyword}; the header ends`);
  if (card.keyword !== keyword)
    throw new RenderError("E_INPUT", `${where}: the card must be ${keyword}; it is ${card.keyword}`);
  return card;
}
function readShape(cards, unit) {
  const bitpixCard = mandatory(cards, 1, "BITPIX", unit);
  if (typeof bitpixCard.value !== "number" || !BITPIX_VALUES.includes(bitpixCard.value)) {
    throw new RenderError("E_INPUT", `unit ${unit}, card 2: BITPIX must be 8, 16, 32, 64, -32 or -64; ${shown(bitpixCard)}`);
  }
  const naxisCard = mandatory(cards, 2, "NAXIS", unit);
  const naxis = naxisCard.value;
  if (!isCount(naxis) || naxis > MAX_AXES) {
    throw new RenderError("E_INPUT", `unit ${unit}, card 3: NAXIS must be an integer from 0 to ${MAX_AXES}; ${shown(naxisCard)}`);
  }
  const axes = [];
  for (let n = 1; n <= naxis; n++) {
    const axisCard = mandatory(cards, 2 + n, `NAXIS${n}`, unit);
    if (!isCount(axisCard.value)) {
      throw new RenderError("E_INPUT", `unit ${unit}, card ${3 + n}: NAXIS${n} must be an integer that is not negative; ${shown(axisCard)}`);
    }
    axes.push(axisCard.value);
  }
  return { bitpix: bitpixCard.value, axes };
}
function readCount(cards, keyword, fallback, unit) {
  const card = findCard(cards, keyword);
  if (card === void 0)
    return fallback;
  if (!isCount(card.value))
    throw new RenderError("E_INPUT", `unit ${unit}: ${keyword} must be an integer that is not negative; ${shown(card)}`);
  return card.value;
}
function safe(value, unit) {
  if (!Number.isSafeInteger(value))
    throw new RenderError("E_INPUT", `unit ${unit}: the byte count of the data is not a safe integer`);
  return value;
}
function dataBytesOf(bitpix, axes, pcount, gcount, groups, unit) {
  if (axes.length === 0)
    return 0;
  let product = 1;
  for (let i = groups ? 1 : 0; i < axes.length; i++)
    product = safe(product * axes[i], unit);
  const group = safe(pcount + product, unit);
  return safe(safe(group * gcount, unit) * (Math.abs(bitpix) / 8), unit);
}
function checkScaling(cards, bitpix, unit) {
  const bscale = findCard(cards, "BSCALE");
  if (bscale !== void 0 && (typeof bscale.value !== "number" || bscale.value === 0)) {
    throw new RenderError("E_INPUT", `unit ${unit}: BSCALE must be a number that is not 0; ${shown(bscale)}`);
  }
  const bzero = findCard(cards, "BZERO");
  if (bzero !== void 0 && typeof bzero.value !== "number") {
    throw new RenderError("E_INPUT", `unit ${unit}: BZERO must be a number; ${shown(bzero)}`);
  }
  const blank = findCard(cards, "BLANK");
  if (blank !== void 0 && bitpix > 0 && !(typeof blank.value === "number" && Number.isInteger(blank.value))) {
    throw new RenderError("E_INPUT", `unit ${unit}: BLANK must be an integer; ${shown(blank)}`);
  }
}
function plain(card) {
  delete card.unread;
  delete card.quoted;
  return card;
}
function readFits(bytes) {
  if (bytes.byteLength < BLOCK_BYTES) {
    throw new RenderError("E_INPUT", `a FITS file has ${BLOCK_BYTES} bytes or more; the source has ${bytes.byteLength}`);
  }
  if (!startsWith(bytes, 0, SIMPLE_START)) {
    throw new RenderError("E_INPUT", `the source is not a FITS file: the first card does not start with ${SIMPLE_START}`);
  }
  const units = [];
  const warnings = [];
  const unread = [];
  let offset = 0;
  for (; ; ) {
    const index = units.length;
    if (index >= MAX_UNITS)
      throw new RenderError("E_LIMIT", `the file has more than ${MAX_UNITS} units`);
    const header = readHeader(bytes, offset, index);
    for (const card of header.unread)
      unread.push({ keyword: card.keyword, unit: index });
    const cards = header.cards.map(plain);
    let kind;
    if (index === 0) {
      const simple = cards[0];
      if (typeof simple.value !== "boolean")
        throw new RenderError("E_INPUT", "unit 0, card 1: SIMPLE must be T or F");
      if (!simple.value)
        throw new RenderError("E_UNSUPPORTED", "unit 0: the file does not conform to the FITS standard (SIMPLE is F)");
      kind = "image";
    } else {
      const xtension = cards[0];
      if (typeof xtension.value !== "string")
        throw new RenderError("E_INPUT", `unit ${index}, card 1: XTENSION must be a string; ${shown(xtension)}`);
      kind = EXTENSION_KINDS[xtension.value] ?? "other";
    }
    const { bitpix, axes } = readShape(cards, index);
    const groups = index === 0 && axes[0] === 0 && findCard(cards, "GROUPS")?.value === true;
    if (groups)
      kind = "groups";
    const counted = index > 0 || groups;
    const pcount = counted ? readCount(cards, "PCOUNT", 0, index) : 0;
    const gcount = counted ? readCount(cards, "GCOUNT", 1, index) : 1;
    const dataBytes = dataBytesOf(bitpix, axes, pcount, gcount, groups, index);
    if (kind === "image")
      checkScaling(cards, bitpix, index);
    const dataOffset = offset + Math.ceil((header.end - offset) / BLOCK_BYTES) * BLOCK_BYTES;
    const left = Math.max(0, bytes.byteLength - dataOffset);
    if (dataBytes > left) {
      throw new RenderError("E_INPUT", `unit ${index}: the data needs ${dataBytes} bytes; the file has ${left} bytes after the header`);
    }
    const name = findCard(cards, "EXTNAME")?.value;
    units.push({ index, kind, ...typeof name === "string" ? { name } : {}, bitpix, axes, pcount, gcount, dataOffset, dataBytes, cards });
    offset = dataOffset + Math.ceil(dataBytes / BLOCK_BYTES) * BLOCK_BYTES;
    if (offset > bytes.byteLength) {
      warnings.push(`the last unit does not fill its last block of ${BLOCK_BYTES} bytes`);
      break;
    }
    if (offset === bytes.byteLength)
      break;
    if (!startsWith(bytes, offset, XTENSION)) {
      warnings.push(`${bytes.byteLength - offset} bytes after unit ${index} do not start with ${XTENSION} and are not read`);
      break;
    }
  }
  if (unread.length > 0) {
    const first = unread[0];
    const count = unread.length === 1 ? "1 card holds" : `${unread.length} cards hold`;
    warnings.push(`${count} a value that the reader does not know; each value stays as text (the first is ${first.keyword} of unit ${first.unit})`);
  }
  return { units, warnings };
}

export {
  BLOCK_BYTES,
  MAX_UNITS,
  MAX_AXES,
  BITPIX_VALUES,
  findCard,
  readFits
};
