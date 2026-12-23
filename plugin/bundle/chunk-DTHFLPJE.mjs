import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  count,
  countCopy,
  countRead
} from "./chunk-CW455UDL.mjs";
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/file-unit.js
var STEP_SI_PREFIXES = ["EXA", "KILO", "HECTO", "DECA", "DECI", "CENTI", "MILLI", "MICRO", "NANO"];
var IGES_UNIT_FLAGS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11];
var IGES_NAMED_FLAG = 3;
var IGES_UNIT_NAMES = ["IN", "INCH", "MM", "FT", "MI", "M", "KM", "MIL", "UM", "CM", "UIN"];
var IGES_DEFAULT_FLAG = 1;
var MAX_TEXT = 60;
var LATIN1 = new TextDecoder("latin1");
var SEMICOLON = 59;
var QUOTE = 39;
var SLASH = 47;
var STAR = 42;
var UNDERSCORE = 95;
var NEWLINE = 10;
var HASH = 35;
var EQUALS = 61;
var LETTER_G = 71;
var IGES_COLUMNS = 72;
function unsupported(format, what) {
  return new RenderError("E_UNSUPPORTED", `the ${format} file has the length unit ${what}, which the reader does not convert`);
}
function shown(text) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > MAX_TEXT ? `${flat.slice(0, MAX_TEXT)}...` : flat;
}
function decode(bytes, from, to) {
  if (to <= from)
    return "";
  countCopy(to - from);
  return LATIN1.decode(bytes.subarray(from, to));
}
function skipString(bytes, open) {
  const size = bytes.length;
  let at = open + 1;
  while (at < size) {
    if (bytes[at] !== QUOTE)
      at += 1;
    else if (bytes[at + 1] === QUOTE)
      at += 2;
    else
      return at + 1;
  }
  return size;
}
function skipComment(bytes, open) {
  const size = bytes.length;
  let at = open + 2;
  while (at < size) {
    if (bytes[at] === STAR && bytes[at + 1] === SLASH)
      return at + 2;
    at += 1;
  }
  return size;
}
function forEachUnitRecord(bytes, visit) {
  const size = bytes.length;
  let start = 0;
  let named = false;
  let at = 0;
  while (at < size) {
    const byte = bytes[at];
    if (byte === SEMICOLON) {
      countRead(start, at + 1);
      if (named)
        visit(start, at);
      named = false;
      start = at + 1;
      at = start;
    } else if (byte === QUOTE) {
      at = skipString(bytes, at);
    } else if (byte === SLASH && bytes[at + 1] === STAR) {
      at = skipComment(bytes, at);
    } else if (byte === UNDERSCORE && bytes[at + 1] === 85 && bytes[at + 2] === 78 && bytes[at + 3] === 73 && bytes[at + 4] === 84) {
      named = true;
      at += 5;
    } else {
      at += 1;
    }
  }
  if (start < size) {
    countRead(start, size);
    if (named)
      visit(start, size);
  }
}
function isBlank(byte) {
  return byte === 32 || byte === 9 || byte === 10 || byte === 13 || byte === 11 || byte === 12;
}
function skipBlank(bytes, from, end) {
  let at = from;
  while (at < end) {
    if (isBlank(bytes[at]))
      at += 1;
    else if (bytes[at] === SLASH && bytes[at + 1] === STAR)
      at = Math.min(skipComment(bytes, at), end);
    else
      break;
  }
  return at;
}
function entityHeader(bytes, start, end) {
  let at = skipBlank(bytes, start, end);
  if (at >= end || bytes[at] !== HASH)
    return void 0;
  at += 1;
  let id = 0;
  const digits = at;
  while (at < end && bytes[at] >= 48 && bytes[at] <= 57) {
    id = id * 10 + (bytes[at] - 48);
    at += 1;
  }
  if (at === digits)
    return void 0;
  at = skipBlank(bytes, at, end);
  if (at >= end || bytes[at] !== EQUALS)
    return void 0;
  countRead(start, at + 1);
  return { id, bodyStart: at + 1 };
}
function plainText(bytes, from, end) {
  const parts = [];
  let piece = from;
  let at = from;
  while (at < end) {
    const byte = bytes[at];
    if (byte === QUOTE) {
      parts.push(decode(bytes, piece, at), "''");
      at = Math.min(skipString(bytes, at), end);
      piece = at;
    } else if (byte === SLASH && bytes[at + 1] === STAR) {
      parts.push(decode(bytes, piece, at), " ");
      at = Math.min(skipComment(bytes, at), end);
      piece = at;
    } else {
      at += 1;
    }
  }
  count(end - from);
  parts.push(decode(bytes, piece, end));
  return parts.join("");
}
var LENGTH_UNIT_WORD = /\bLENGTH_UNIT\b/;
var UNIT_CONTEXT = /GLOBAL_UNIT_ASSIGNED_CONTEXT\s*\(\s*\(([^()]*)\)\s*\)/g;
var REFERENCE = /#(\d+)/g;
var CONVERSION_BASED = /CONVERSION_BASED_UNIT\s*\(/;
var SI_METRE = /SI_UNIT\s*\(\s*(?:\$|\.([A-Z_]+)\.)\s*,\s*\.METRE\.\s*\)/;
function checkStepUnit(entity) {
  if (CONVERSION_BASED.test(entity))
    return;
  const si = SI_METRE.exec(entity);
  if (si !== null) {
    const prefix = si[1];
    if (prefix !== void 0 && !STEP_SI_PREFIXES.includes(prefix))
      throw unsupported("step", `"${prefix}" metre (an SI prefix)`);
    return;
  }
  throw unsupported("step", `"${shown(entity)}"`);
}
function checkStep(bytes) {
  const units = /* @__PURE__ */ new Map();
  const used = /* @__PURE__ */ new Set();
  forEachUnitRecord(bytes, (start, end) => {
    const header = entityHeader(bytes, start, end);
    if (header === void 0)
      return;
    const body = plainText(bytes, header.bodyStart, end);
    count(2 * body.length);
    if (LENGTH_UNIT_WORD.test(body))
      units.set(header.id, body);
    for (const context of body.matchAll(UNIT_CONTEXT)) {
      for (const ref of context[1].matchAll(REFERENCE))
        used.add(Number(ref[1]));
    }
  });
  for (const id of used) {
    const entity = units.get(id);
    if (entity !== void 0)
      checkStepUnit(entity);
  }
}
function igesGlobalSection(bytes) {
  const parts = [];
  for (let position = 0; position < bytes.length; ) {
    const end = bytes.indexOf(NEWLINE, position);
    const stop = end < 0 ? bytes.length : end;
    countRead(position, stop + 1);
    const section = stop - position > IGES_COLUMNS ? bytes[position + IGES_COLUMNS] : void 0;
    if (section === LETTER_G)
      parts.push(decode(bytes, position, position + IGES_COLUMNS));
    else if (parts.length > 0)
      break;
    position = stop + 1;
  }
  return parts.length > 0 ? parts.join("") : void 0;
}
function igesParameters(global) {
  let delimiter = ",";
  let record = ";";
  let i = 0;
  if (global.startsWith("1H")) {
    delimiter = global[2] ?? ",";
    i = 3;
  }
  if (global[i] === delimiter)
    i += 1;
  if (global.startsWith("1H", i)) {
    record = global[i + 2] ?? ";";
    i += 3;
  }
  if (global[i] === delimiter)
    i += 1;
  const out = [];
  const hollerith = /(\d+)H/y;
  while (i < global.length && global[i] !== record) {
    const tokenStart = i;
    hollerith.lastIndex = i;
    const string = hollerith.exec(global);
    if (string !== null) {
      const start = i + string[0].length;
      out.push(global.slice(start, start + Number(string[1])));
      i = start + Number(string[1]);
    } else {
      let j = i;
      while (j < global.length && global[j] !== delimiter && global[j] !== record)
        j += 1;
      out.push(global.slice(i, j).trim());
      i = j;
    }
    countRead(tokenStart, Math.min(i, global.length));
    if (global[i] === delimiter)
      i += 1;
    else
      break;
  }
  return out;
}
var IGES_FLAG_INDEX = 11;
function checkIges(bytes) {
  const global = igesGlobalSection(bytes);
  if (global === void 0)
    return;
  const parameters = igesParameters(global);
  if (parameters.length <= IGES_FLAG_INDEX)
    return;
  const flagText = parameters[IGES_FLAG_INDEX];
  const flag = flagText === "" ? IGES_DEFAULT_FLAG : Number(flagText);
  if (!Number.isInteger(flag))
    throw unsupported("iges", `flag "${shown(flagText)}"`);
  if (flag === IGES_NAMED_FLAG) {
    const name = (parameters[IGES_FLAG_INDEX + 1] ?? "").trim();
    if (!IGES_UNIT_NAMES.includes(name)) {
      throw unsupported("iges", name === "" ? "flag 3 with no unit name" : `"${shown(name)}" (units flag 3)`);
    }
    return;
  }
  if (!IGES_UNIT_FLAGS.includes(flag))
    throw unsupported("iges", `flag ${flag}`);
}
function checkFileUnit(format, bytes) {
  if (format === "step")
    checkStep(bytes);
  else
    checkIges(bytes);
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/read.js
var MESH_NAME_MAX = 256;
var READER = {
  step: "ReadStepFile",
  iges: "ReadIgesFile",
  brep: "ReadBrepFile"
};
var occtPromise;
function loadOcct() {
  if (occtPromise === void 0) {
    const started = import("./occt-import-js-EBKP3I3D.mjs").then((mod) => mod.default({ print: () => {
    }, printErr: () => {
    } }));
    occtPromise = started;
    started.catch(() => {
      if (occtPromise === started)
        occtPromise = void 0;
    });
  }
  return occtPromise;
}
function toCadMesh(mesh) {
  return {
    name: mesh.name,
    positions: Float32Array.from(mesh.attributes.position.array),
    normals: mesh.attributes.normal === void 0 ? void 0 : Float32Array.from(mesh.attributes.normal.array),
    indices: Uint32Array.from(mesh.index.array),
    faces: mesh.brep_faces.map((f) => ({
      first: f.first,
      last: f.last,
      color: f.color === null ? null : [f.color[0], f.color[1], f.color[2]]
    }))
  };
}
async function readCad(format, bytes, linearUnit = "millimeter") {
  if (format !== "brep")
    checkFileUnit(format, bytes);
  const occt = await loadOcct();
  const read = occt[READER[format]];
  const params = format === "brep" ? null : { linearUnit };
  let result;
  try {
    result = read(bytes, params);
  } catch (error) {
    throw new RenderError("E_INPUT", `the ${format} reader failed: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!result.success) {
    throw new RenderError("E_INPUT", `the ${format} reader did not accept the file`);
  }
  return result.meshes.map(toCadMesh);
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/usda-tokens.js
var MAX_USDA_TOKENS = 16e6;
var HEADER = "#usda 1.0";
var TAB = 9;
var LF = 10;
var CR = 13;
var SPACE = 32;
var DOUBLE_QUOTE = 34;
var HASH2 = 35;
var SINGLE_QUOTE = 39;
var PLUS = 43;
var MINUS = 45;
var FULL_STOP = 46;
var COLON = 58;
var LESS = 60;
var GREATER = 62;
var AT = 64;
var BACKSLASH = 92;
var UNDERSCORE2 = 95;
var PUNCTUATION = "()[]{}=,;:";
function isDigit(c) {
  return c >= 48 && c <= 57;
}
function isIdentStart(c) {
  return c >= 65 && c <= 90 || c >= 97 && c <= 122 || c === UNDERSCORE2;
}
function isIdentPart(c) {
  return isIdentStart(c) || isDigit(c);
}
function isLineEnd(c) {
  return c === LF || c === CR;
}
function usdaScanner(text, maxTokens = MAX_USDA_TOKENS) {
  const after = text.charCodeAt(HEADER.length);
  if (!text.startsWith(HEADER) || !(Number.isNaN(after) || after === SPACE || after === TAB || isLineEnd(after))) {
    throw inputError(1, `the file must start with "${HEADER}"`, 1);
  }
  return { text, at: 0, line: 1, lineStart: 0, tokens: 0, maxTokens, assets: 0 };
}
function passLineEnd(scan, at) {
  const next2 = scan.text.charCodeAt(at) === CR && scan.text.charCodeAt(at + 1) === LF ? at + 2 : at + 1;
  scan.line++;
  scan.lineStart = next2;
  return next2;
}
function skipBlanks(scan) {
  const { text } = scan;
  let at = scan.at;
  while (at < text.length) {
    const c = text.charCodeAt(at);
    if (c === SPACE || c === TAB)
      at++;
    else if (isLineEnd(c))
      at = passLineEnd(scan, at);
    else if (c === HASH2) {
      while (at < text.length && !isLineEnd(text.charCodeAt(at)))
        at++;
    } else
      break;
  }
  scan.at = at;
}
function identEnd(text, at) {
  let i = at + 1;
  for (; ; ) {
    const c = text.charCodeAt(i);
    if (isIdentPart(c))
      i++;
    else if ((c === COLON || c === FULL_STOP) && isIdentStart(text.charCodeAt(i + 1)))
      i += 2;
    else
      return i;
  }
}
function digitsEnd(text, at) {
  let i = at;
  while (isDigit(text.charCodeAt(i)))
    i++;
  return i;
}
function startsNumber(text, at) {
  const c = text.charCodeAt(at);
  return isDigit(c) || c === FULL_STOP && isDigit(text.charCodeAt(at + 1));
}
function nextToken(scan) {
  skipBlanks(scan);
  const { text } = scan;
  const at = scan.at;
  const line = scan.line;
  const column = at - scan.lineStart + 1;
  const token = (kind, content, end, value = NaN, integer2 = false) => {
    scan.at = end;
    return { kind, text: content, value, integer: integer2, line, column };
  };
  if (at >= text.length)
    return token("end", "", at);
  if (scan.tokens >= scan.maxTokens) {
    throw new RenderError("E_LIMIT", `line ${line}: the usda file has more than ${scan.maxTokens} tokens`, { line, column });
  }
  scan.tokens++;
  const fail = (message) => inputError(line, message, column);
  const c = text.charCodeAt(at);
  if (c === DOUBLE_QUOTE || c === SINGLE_QUOTE) {
    const triple = text.charCodeAt(at + 1) === c && text.charCodeAt(at + 2) === c;
    const from = triple ? at + 3 : at + 1;
    let i = from;
    for (; ; ) {
      if (i >= text.length)
        throw fail("the string does not end");
      const d = text.charCodeAt(i);
      if (d === BACKSLASH)
        i += 2;
      else if (isLineEnd(d)) {
        if (!triple)
          throw fail("the string does not end on its line");
        i = passLineEnd(scan, i);
      } else if (d === c && (!triple || text.charCodeAt(i + 1) === c && text.charCodeAt(i + 2) === c))
        break;
      else
        i++;
    }
    return token("string", text.slice(from, i), triple ? i + 3 : i + 1);
  }
  if (c === AT) {
    const triple = text.charCodeAt(at + 1) === AT && text.charCodeAt(at + 2) === AT;
    const from = triple ? at + 3 : at + 1;
    let i = from;
    for (; ; ) {
      const d = text.charCodeAt(i);
      if (i >= text.length || isLineEnd(d))
        throw fail("the asset path does not end on its line");
      if (d === AT && (!triple || text.charCodeAt(i + 1) === AT && text.charCodeAt(i + 2) === AT))
        break;
      i++;
    }
    scan.assets++;
    return token("asset", text.slice(from, i), triple ? i + 3 : i + 1);
  }
  if (c === LESS) {
    let i = at + 1;
    for (; ; ) {
      const d = text.charCodeAt(i);
      if (i >= text.length || isLineEnd(d))
        throw fail("the scene path does not end on its line");
      if (d === GREATER)
        break;
      i++;
    }
    return token("path", text.slice(at + 1, i), i + 1);
  }
  if (isIdentStart(c)) {
    const end = identEnd(text, at);
    return token("ident", text.slice(at, end), end);
  }
  const signed = c === PLUS || c === MINUS;
  const first = signed ? at + 1 : at;
  if (startsNumber(text, first)) {
    let i = digitsEnd(text, first);
    let integer2 = true;
    if (text.charCodeAt(i) === FULL_STOP) {
      integer2 = false;
      i = digitsEnd(text, i + 1);
    }
    const e = text.charCodeAt(i);
    if (e === 69 || e === 101) {
      integer2 = false;
      const sign = text.charCodeAt(i + 1);
      const digits = sign === PLUS || sign === MINUS ? i + 2 : i + 1;
      i = digitsEnd(text, digits);
      if (i === digits)
        throw fail("the exponent of a number has no digit");
    }
    const after = text.charCodeAt(i);
    if (isIdentPart(after) || after === FULL_STOP) {
      throw fail(`a letter, a digit, an underscore or a full stop follows the number ${text.slice(at, i)}`);
    }
    const content = text.slice(at, i);
    return token("number", content, i, Number(content), integer2);
  }
  if (signed) {
    const end = isIdentStart(text.charCodeAt(first)) ? identEnd(text, first) : first;
    const word = text.slice(first, end);
    if (word !== "inf" && word !== "nan")
      throw fail("a sign has no number after it");
    return token("ident", text.slice(at, end), end);
  }
  if (PUNCTUATION.includes(text[at]))
    return token("punct", text[at], at + 1);
  throw fail(`the character ${JSON.stringify(String.fromCodePoint(text.codePointAt(at)))} is not in the USD text subset`);
}
function hexValue(c) {
  if (isDigit(c))
    return c - 48;
  const lower = c | 32;
  return lower >= 97 && lower <= 102 ? lower - 87 : -1;
}
function decodeUsdaString(raw) {
  if (!raw.includes("\\"))
    return raw;
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    if (raw.charCodeAt(i) !== BACKSLASH) {
      out += raw[i];
      continue;
    }
    i++;
    if (i >= raw.length)
      break;
    const c = raw[i];
    const high = hexValue(raw.charCodeAt(i + 1));
    const low = hexValue(raw.charCodeAt(i + 2));
    if (c === "n")
      out += "\n";
    else if (c === "r")
      out += "\r";
    else if (c === "t")
      out += "	";
    else if (c === "x" && high >= 0 && low >= 0) {
      out += String.fromCharCode(high * 16 + low);
      i += 2;
    } else
      out += c;
  }
  return out;
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/usda-parse.js
var MAX_USDA_OPS = 64;
var READ_TYPES = ["Xform", "Mesh", "Scope", ""];
var QUIET_TYPES = ["Material", "Shader", "NodeGraph", "GeomSubset"];
var LIST_WORDS = ["add", "prepend", "append", "delete", "reorder"];
var PROPERTY_WORDS = ["custom", "uniform", "varying", "config", ...LIST_WORDS];
var PRIM_WORDS = ["def", "over", "class"];
var PRIM_EXPECTED = '"def", "over" or "class"';
var ARCS = {
  references: "a reference",
  payload: "a payload",
  inherits: "an inherit arc",
  specializes: "a specialize arc",
  variantSets: "a variant set",
  variants: "a variant set"
};
var NO_COMPOSITION = "the reader reads one file with no composition";
var OP_VALUES = {
  translate: 3,
  scale: 3,
  rotateX: 1,
  rotateY: 1,
  rotateZ: 1,
  rotateXYZ: 3,
  rotateXZY: 3,
  rotateYXZ: 3,
  rotateYZX: 3,
  rotateZXY: 3,
  rotateZYX: 3,
  transform: 16
};
var MESH_ATTRIBUTES = [
  "points",
  "faceVertexCounts",
  "faceVertexIndices",
  "holeIndices",
  "orientation",
  "subdivisionScheme",
  "primvars:displayColor",
  "primvars:displayColor:indices"
];
var CLOSER = { "(": ")", "[": "]", "{": "}" };
function fault(code, at, message) {
  return code === "E_INPUT" ? inputError(at.line, message, at.column) : new RenderError(code, `line ${at.line}: ${message}`, { line: at.line, column: at.column });
}
function unexpected(token, expected) {
  if (token.kind === "end")
    return fault("E_INPUT", token, `the usda file ends where ${expected} must be`);
  const found = token.kind === "string" ? "a string" : token.kind === "asset" ? "an asset path" : token.kind === "path" ? "a scene path" : `"${token.text}"`;
  return fault("E_INPUT", token, `the usda file has ${found} where ${expected} must be`);
}
function next(p) {
  const token = p.peeked ?? nextToken(p.scan);
  p.peeked = void 0;
  return token;
}
function peek(p) {
  p.peeked ??= nextToken(p.scan);
  return p.peeked;
}
function isPunct(token, text) {
  return token.kind === "punct" && token.text === text;
}
function isWord(token) {
  return token.kind === "ident" && token.text[0] !== "-" && token.text[0] !== "+";
}
function isOneOf(token, words) {
  return token.kind === "ident" && words.includes(token.text);
}
function expectPunct(p, text) {
  const token = next(p);
  if (!isPunct(token, text))
    throw unexpected(token, `"${text}"`);
  return token;
}
function enter(p, at) {
  if (++p.depth > MAX_NESTING)
    throw nestingError("usda file", at.line, at.column);
}
function finiteNumber(p) {
  const token = next(p);
  if (token.kind !== "number" || !Number.isFinite(token.value))
    throw unexpected(token, "a finite number");
  return token.value;
}
function integer(p) {
  const token = next(p);
  if (token.kind !== "number" || !token.integer || !Number.isSafeInteger(token.value))
    throw unexpected(token, "an integer");
  return token;
}
function stringValue(p) {
  const token = next(p);
  if (token.kind !== "string")
    throw unexpected(token, "a string");
  return decodeUsdaString(token.text);
}
function tuple(p, count2, out) {
  expectPunct(p, "(");
  for (let i = 0; i < count2; i++) {
    if (i > 0)
      expectPunct(p, ",");
    out.push(finiteNumber(p));
  }
  expectPunct(p, ")");
}
function array(p, item) {
  expectPunct(p, "[");
  if (isPunct(peek(p), "]")) {
    next(p);
    return;
  }
  for (; ; ) {
    item();
    const token = next(p);
    if (isPunct(token, "]"))
      return;
    if (!isPunct(token, ","))
      throw unexpected(token, '"," or "]"');
  }
}
function spend(p, kind) {
  const limit = kind === "counts" ? p.maxFacets : 3 * p.maxFacets;
  if (++p.used[kind] <= limit)
    return;
  const what = { points: "points", indices: "indexes", counts: "faces", colours: "colours" }[kind];
  const bound = kind === "counts" ? "the facet limit" : "three times the facet limit";
  throw fault("E_LIMIT", peek(p), `the usda file has more than ${limit} ${what}; the limit is ${bound} of ${p.maxFacets}`);
}
function skipValue(p) {
  const first = next(p);
  if (first.kind !== "punct") {
    if (first.kind === "end")
      throw unexpected(first, "a value");
    return;
  }
  if (!Object.hasOwn(CLOSER, first.text))
    throw unexpected(first, "a value");
  const open = [CLOSER[first.text]];
  enter(p, first);
  while (open.length > 0) {
    const token = next(p);
    const closer = open[open.length - 1];
    if (token.kind === "end")
      throw unexpected(token, `"${closer}"`);
    if (token.kind !== "punct")
      continue;
    if (Object.hasOwn(CLOSER, token.text)) {
      open.push(CLOSER[token.text]);
      enter(p, token);
    } else if (token.text === ")" || token.text === "]" || token.text === "}") {
      if (token.text !== closer)
        throw unexpected(token, `"${closer}"`);
      open.pop();
      p.depth--;
    }
  }
}
function metadata(p, open, entry) {
  enter(p, open);
  for (; ; ) {
    let key = next(p);
    if (isPunct(key, ")"))
      break;
    if (isPunct(key, ";") || key.kind === "string")
      continue;
    if (!isWord(key))
      throw unexpected(key, 'a key or ")"');
    if (LIST_WORDS.includes(key.text) && isWord(peek(p)))
      key = next(p);
    expectPunct(p, "=");
    if (!entry(key))
      skipValue(p);
  }
  p.depth--;
}
function optionalMetadata(p, entry) {
  if (isPunct(peek(p), "("))
    metadata(p, next(p), entry);
}
function choice(p, name, values) {
  const at = peek(p);
  const value = stringValue(p);
  if (value !== values[0] && value !== values[1]) {
    throw fault("E_INPUT", at, `${name} is "${value}"; the value must be "${values[0]}" or "${values[1]}"`);
  }
  return value;
}
function opValue(p, name, at) {
  const type = name.split(":")[1];
  if (!Object.hasOwn(OP_VALUES, type)) {
    skipValue(p);
    return { values: void 0, line: at.line, column: at.column };
  }
  const count2 = OP_VALUES[type];
  const values = [];
  if (count2 === 1)
    values.push(finiteNumber(p));
  else if (count2 === 3)
    tuple(p, 3, values);
  else {
    expectPunct(p, "(");
    for (let row = 0; row < 4; row++) {
      if (row > 0)
        expectPunct(p, ",");
      tuple(p, 4, values);
    }
    expectPunct(p, ")");
    if (values[3] !== 0 || values[7] !== 0 || values[11] !== 0 || values[15] !== 1) {
      throw fault("E_INPUT", at, `the matrix of ${name} is not an affine transform; its last column must be 0, 0, 0 and 1`);
    }
  }
  return { values, line: at.line, column: at.column };
}
function needs(prim2, name) {
  if (name === "visibility")
    return prim2.type !== "";
  if (prim2.type !== "Xform" && prim2.type !== "Mesh")
    return false;
  return name === "xformOpOrder" || name.startsWith("xformOp:") || prim2.mesh !== void 0 && MESH_ATTRIBUTES.includes(name);
}
function readAttribute(p, prim2, name, at) {
  const here = { line: at.line, column: at.column };
  const mesh = prim2.mesh;
  if (name === "visibility") {
    prim2.invisible = choice(p, name, ["inherited", "invisible"]) === "invisible";
  } else if (name === "xformOpOrder") {
    const names = [];
    array(p, () => {
      if (names.length === MAX_USDA_OPS)
        throw fault("E_LIMIT", peek(p), `xformOpOrder has more than ${MAX_USDA_OPS} names`);
      names.push(stringValue(p));
    });
    prim2.opOrder = { names, ...here };
  } else if (mesh === void 0 || name.startsWith("xformOp:")) {
    prim2.ops.set(name, opValue(p, name, here));
  } else if (name === "points" || name === "primvars:displayColor") {
    const kind = name === "points" ? "points" : "colours";
    const values = [];
    array(p, () => {
      spend(p, kind);
      tuple(p, 3, values);
    });
    mesh[kind] = { values, ...here };
  } else if (name === "faceVertexCounts") {
    const values = [];
    array(p, () => {
      spend(p, "counts");
      const token = integer(p);
      if (token.value < 3)
        throw fault("E_INPUT", token, `a face has ${token.value} points; a face has 3 points or more`);
      values.push(token.value);
    });
    mesh.counts = { values, ...here };
  } else if (name === "faceVertexIndices") {
    const values = [];
    array(p, () => {
      spend(p, "indices");
      const token = integer(p);
      if (token.value < 0)
        throw fault("E_INPUT", token, `the index ${token.value} is less than 0`);
      values.push(token.value + 0);
    });
    mesh.indices = { values, ...here };
  } else if (name === "holeIndices") {
    expectPunct(p, "[");
    if (!isPunct(peek(p), "]"))
      throw fault("E_UNSUPPORTED", at, "the mesh has holeIndices; the reader reads no hole of a face");
    next(p);
  } else if (name === "orientation") {
    mesh.leftHanded = choice(p, name, ["rightHanded", "leftHanded"]) === "leftHanded";
  } else if (name === "subdivisionScheme") {
    mesh.subdivided = stringValue(p) !== "none";
  } else {
    skipValue(p);
    mesh.colourIndexed = true;
  }
}
function property(p, first, prim2, seen) {
  let type = first;
  while (PROPERTY_WORDS.includes(type.text)) {
    type = next(p);
    if (!isWord(type))
      throw unexpected(type, "a type");
  }
  if (type.text !== "rel" && isPunct(peek(p), "[")) {
    next(p);
    expectPunct(p, "]");
  }
  const at = next(p);
  if (!isWord(at))
    throw unexpected(at, "the name of a property");
  const dot = at.text.indexOf(".");
  const name = dot < 0 ? at.text : at.text.slice(0, dot);
  const needed = prim2 !== void 0 && needs(prim2, name);
  if (needed && at.text.slice(dot) === ".timeSamples") {
    throw fault("E_UNSUPPORTED", at, `the attribute ${name} has time samples; the reader reads no animation`);
  }
  const read = needed && dot < 0;
  if (read) {
    if (seen.has(name))
      throw fault("E_INPUT", at, `the prim has the attribute ${name} two times`);
    seen.add(name);
  }
  if (isPunct(peek(p), "=")) {
    next(p);
    if (!read)
      skipValue(p);
    else if (isOneOf(peek(p), ["None"]))
      next(p);
    else
      readAttribute(p, prim2, name, at);
  }
  optionalMetadata(p, (key) => {
    if (!read || name !== "primvars:displayColor" || key.text !== "interpolation")
      return false;
    prim2.mesh.interpolation = stringValue(p);
    return true;
  });
}
function bool(p) {
  const token = next(p);
  if (isOneOf(token, ["true", "false"]))
    return token.text === "true";
  if (token.kind === "number" && token.integer && (token.value === 0 || token.value === 1))
    return token.value === 1;
  throw unexpected(token, "true, false, 1 or 0");
}
function prim(p, keyword, skip, out) {
  enter(p, keyword);
  let token = next(p);
  let type = "";
  if (isWord(token)) {
    type = token.text;
    token = next(p);
  }
  if (token.kind !== "string")
    throw unexpected(token, "the name of a prim");
  let active = true;
  let displayName;
  optionalMetadata(p, (key) => {
    if (Object.hasOwn(ARCS, key.text))
      throw fault("E_UNSUPPORTED", key, `the usda file has ${ARCS[key.text]}; ${NO_COMPOSITION}`);
    if (key.text === "active")
      active = bool(p);
    else if (key.text === "displayName")
      displayName = stringValue(p);
    else
      return false;
    return true;
  });
  expectPunct(p, "{");
  const inModel = !skip && keyword.text === "def" && active;
  const read = inModel && READ_TYPES.includes(type);
  if (inModel && !read && !QUIET_TYPES.includes(type))
    p.skippedTypes.add(type);
  const made = !read ? void 0 : {
    type,
    name: decodeUsdaString(token.text),
    displayName,
    invisible: false,
    opOrder: void 0,
    ops: /* @__PURE__ */ new Map(),
    mesh: type !== "Mesh" ? void 0 : { points: void 0, counts: void 0, indices: void 0, colours: void 0, interpolation: "constant", colourIndexed: false, leftHanded: false, subdivided: true },
    children: [],
    line: keyword.line,
    column: keyword.column
  };
  const seen = /* @__PURE__ */ new Set();
  for (; ; ) {
    const word = next(p);
    if (isPunct(word, "}"))
      break;
    if (isPunct(word, ";"))
      continue;
    if (!isWord(word))
      throw unexpected(word, 'a property, a prim or "}"');
    if (PRIM_WORDS.includes(word.text))
      prim(p, word, made === void 0, made === void 0 ? [] : made.children);
    else if (word.text === "variantSet")
      throw fault("E_UNSUPPORTED", word, `the usda file has a variant set; ${NO_COMPOSITION}`);
    else if (word.text === "reorder" && isOneOf(peek(p), ["nameChildren", "properties"])) {
      next(p);
      expectPunct(p, "=");
      skipValue(p);
    } else
      property(p, word, made, seen);
  }
  p.depth--;
  if (made !== void 0)
    out.push(made);
}
function parseUsda(text, maxFacets, maxTokens) {
  const p = {
    scan: usdaScanner(text, maxTokens),
    peeked: void 0,
    depth: 0,
    maxFacets,
    used: { points: 0, indices: 0, counts: 0, colours: 0 },
    skippedTypes: /* @__PURE__ */ new Set()
  };
  const layer = { metersPerUnit: 0.01, upAxis: "Y", prims: [], assets: 0, skippedTypes: [] };
  optionalMetadata(p, (key) => {
    if (key.text === "subLayers")
      throw fault("E_UNSUPPORTED", key, "the usda file has a sublayer; the reader reads one file and opens no other file");
    if (key.text === "metersPerUnit") {
      const at = peek(p);
      layer.metersPerUnit = finiteNumber(p);
      if (!(layer.metersPerUnit > 0))
        throw fault("E_INPUT", at, `metersPerUnit is ${at.text}; the value must be a finite number larger than 0`);
    } else if (key.text === "upAxis")
      layer.upAxis = choice(p, "upAxis", ["Y", "Z"]);
    else
      return false;
    return true;
  });
  for (; ; ) {
    const word = next(p);
    if (word.kind === "end")
      break;
    if (isPunct(word, ";"))
      continue;
    if (isOneOf(word, PRIM_WORDS))
      prim(p, word, false, layer.prims);
    else if (isOneOf(word, ["reorder"]) && isOneOf(peek(p), ["rootPrims"])) {
      next(p);
      expectPunct(p, "=");
      skipValue(p);
    } else
      throw unexpected(word, PRIM_EXPECTED);
  }
  layer.assets = p.scan.assets;
  layer.skippedTypes = [...p.skippedTypes];
  return layer;
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/usda-mesh.js
var IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
var Y_UP_TO_Z_UP = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1];
var MM_PER_METER = 1e3;
var CONVEX_TOLERANCE = 1e-9;
var DEFAULT_NAME = "model";
var QUARTER_SIN = [0, 1, 0, -1];
var QUARTER_COS = [1, 0, -1, 0];
var INVERT = "!invert!";
var RESET = "!resetXformStack!";
function multiply(a, b) {
  const out = new Array(16);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      let sum = 0;
      for (let k = 0; k < 4; k++)
        sum += a[row * 4 + k] * b[k * 4 + column];
      out[row * 4 + column] = sum;
    }
  }
  return out;
}
function rotation(axis, degrees) {
  const quarters = degrees / 90;
  const exact = Number.isInteger(quarters);
  const quarter = (quarters % 4 + 4) % 4;
  const sin = exact ? QUARTER_SIN[quarter] : Math.sin(degrees * Math.PI / 180);
  const cos = exact ? QUARTER_COS[quarter] : Math.cos(degrees * Math.PI / 180);
  const out = IDENTITY.slice();
  const a = (axis + 1) % 3;
  const b = (axis + 2) % 3;
  out[a * 4 + a] = cos;
  out[a * 4 + b] = sin;
  out[b * 4 + a] = -sin;
  out[b * 4 + b] = cos;
  return out;
}
function opMatrix(type, values) {
  if (type === "transform")
    return values;
  const out = IDENTITY.slice();
  if (type === "translate") {
    out[12] = values[0];
    out[13] = values[1];
    out[14] = values[2];
    return out;
  }
  if (type === "scale") {
    out[0] = values[0];
    out[5] = values[1];
    out[10] = values[2];
    return out;
  }
  const letters = type.slice("rotate".length);
  let turn = IDENTITY;
  for (const letter of letters) {
    const axis = "XYZ".indexOf(letter);
    turn = multiply(turn, rotation(axis, letters.length === 1 ? values[0] : values[axis]));
  }
  return turn;
}
function fault2(code, at, message) {
  return code === "E_INPUT" ? inputError(at.line, message, at.column) : new RenderError(code, `line ${at.line}: ${message}`, { line: at.line, column: at.column });
}
function localMatrix(prim2) {
  const order = prim2.opOrder;
  if (order === void 0)
    return void 0;
  let local = IDENTITY;
  for (let i = order.names.length - 1; i >= 0; i--) {
    const name = order.names[i];
    if (name === RESET)
      throw fault2("E_UNSUPPORTED", order, `xformOpOrder names ${RESET}; the reader does not reset the transform of the parents`);
    if (name.startsWith(INVERT))
      throw fault2("E_UNSUPPORTED", order, `xformOpOrder names ${name}; the reader does not invert an op`);
    const op = prim2.ops.get(name);
    if (op === void 0)
      throw fault2("E_INPUT", order, `xformOpOrder names ${name}, and the prim has no value for that attribute`);
    if (op.values === void 0)
      throw fault2("E_UNSUPPORTED", op, `the reader does not read the transform op ${name}`);
    local = multiply(local, opMatrix(name.split(":")[1], op.values));
  }
  return local;
}
function determinant(m) {
  return m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]);
}
function notConvex(points, indices, first, count2) {
  const at = (k, axis) => points[indices[first + k % count2] * 3 + axis];
  const normal = [0, 0, 0];
  for (let k = 0; k < count2; k++) {
    for (let axis = 0; axis < 3; axis++) {
      const b = (axis + 1) % 3;
      const c = (axis + 2) % 3;
      normal[axis] += (at(k, b) - at(k + 1, b)) * (at(k, c) + at(k + 1, c));
    }
  }
  const limit = -CONVEX_TOLERANCE * (normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]);
  for (let k = 0; k < count2; k++) {
    let turn = 0;
    for (let axis = 0; axis < 3; axis++) {
      const b = (axis + 1) % 3;
      const c = (axis + 2) % 3;
      const cross = (at(k + 1, b) - at(k, b)) * (at(k + 2, c) - at(k + 1, c)) - (at(k + 1, c) - at(k, c)) * (at(k + 2, b) - at(k + 1, b));
      turn += cross * normal[axis];
    }
    if (turn < limit)
      return true;
  }
  return false;
}
function clamp(value) {
  return Math.min(1, Math.max(0, value));
}
function faceGroups(mesh, faceCounts, triangles, totals) {
  const none = [{ first: 0, last: triangles - 1, color: null }];
  const colours = mesh.colours;
  if (colours === void 0)
    return none;
  if (mesh.colourIndexed) {
    totals.colourIndexed++;
    return none;
  }
  const uniform = mesh.interpolation === "uniform";
  if (!uniform && mesh.interpolation !== "constant") {
    totals.colourOther++;
    return none;
  }
  const given = colours.values.length / 3;
  const colourOf = (n) => [clamp(colours.values[n * 3]), clamp(colours.values[n * 3 + 1]), clamp(colours.values[n * 3 + 2])];
  if (!uniform) {
    if (given !== 1)
      throw fault2("E_INPUT", colours, `primvars:displayColor has ${given} values; a constant colour has 1 value`);
    return [{ first: 0, last: triangles - 1, color: colourOf(0) }];
  }
  if (given !== faceCounts.length) {
    throw fault2("E_INPUT", colours, `primvars:displayColor has ${given} values; a uniform colour has one value for each of the ${faceCounts.length} faces`);
  }
  const groups = [];
  let triangle = 0;
  for (const [n, count2] of faceCounts.entries()) {
    const color = colourOf(n);
    const last = groups[groups.length - 1];
    const lastColor = last?.color;
    triangle += count2 - 2;
    if (last !== void 0 && lastColor != null && lastColor[0] === color[0] && lastColor[1] === color[1] && lastColor[2] === color[2])
      last.last = triangle - 1;
    else
      groups.push({ first: triangle - (count2 - 2), last: triangle - 1, color });
  }
  return groups;
}
function buildMesh(prim2, mesh, world, parentName, totals) {
  const counts = mesh.counts;
  if (counts === void 0 || counts.values.length === 0)
    return void 0;
  if (mesh.points === void 0)
    throw fault2("E_INPUT", prim2, `the mesh "${prim2.name}" has faces and no points`);
  if (mesh.indices === void 0)
    throw fault2("E_INPUT", prim2, `the mesh "${prim2.name}" has faces and no faceVertexIndices`);
  const points = mesh.points.values;
  const indices = mesh.indices.values;
  let sum = 0;
  for (const count2 of counts.values)
    sum += count2;
  if (indices.length !== sum) {
    throw fault2("E_INPUT", mesh.indices, `faceVertexIndices has ${indices.length} indexes, and the sum of faceVertexCounts is ${sum}`);
  }
  const pointCount = points.length / 3;
  for (let i = 0; i < indices.length; i++) {
    if (indices[i] >= pointCount)
      throw fault2("E_INPUT", mesh.indices, `faceVertexIndices[${i}] is ${indices[i]}; the mesh has ${pointCount} points`);
  }
  const triangles = sum - 2 * counts.values.length;
  totals.triangles += triangles;
  if (totals.triangles > totals.maxFacets)
    throw fault2("E_LIMIT", counts, `the usda file has more than ${totals.maxFacets} triangles`);
  const faces = faceGroups(mesh, counts.values, triangles, totals);
  const positions = new Float32Array(points.length);
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i];
    const y = points[i + 1];
    const z = points[i + 2];
    for (let axis = 0; axis < 3; axis++) {
      const value = Math.fround(x * world[axis] + y * world[4 + axis] + z * world[8 + axis] + world[12 + axis]);
      if (!Number.isFinite(value)) {
        throw fault2("E_INPUT", mesh.points, `point ${i / 3} of the mesh "${prim2.name}" is not a finite single-precision number after the transform`);
      }
      positions[i + axis] = value;
    }
  }
  const turned = determinant(world) < 0 !== mesh.leftHanded;
  const triangleIndices = new Uint32Array(triangles * 3);
  let first = 0;
  let out = 0;
  for (const count2 of counts.values) {
    if (count2 > 3 && notConvex(points, indices, first, count2))
      totals.notConvex++;
    for (let k = 1; k + 1 < count2; k++) {
      triangleIndices[out] = indices[first];
      triangleIndices[out + 1] = indices[first + (turned ? k + 1 : k)];
      triangleIndices[out + 2] = indices[first + (turned ? k : k + 1)];
      out += 3;
    }
    first += count2;
  }
  if (mesh.subdivided)
    totals.subdivided++;
  const name = (prim2.displayName ?? parentName ?? prim2.name).slice(0, MESH_NAME_MAX);
  return { name: name === "" ? DEFAULT_NAME : name, positions, normals: void 0, indices: triangleIndices, faces };
}
function walk(prim2, parent, parentName, totals, out) {
  if (prim2.invisible)
    return;
  const local = localMatrix(prim2);
  const world = local === void 0 ? parent : multiply(local, parent);
  if (prim2.mesh !== void 0) {
    const mesh = buildMesh(prim2, prim2.mesh, world, parentName, totals);
    if (mesh !== void 0)
      out.push(mesh);
  }
  for (const child of prim2.children)
    walk(child, world, prim2.displayName, totals, out);
}
function counted(count2, singular, plural) {
  return count2 === 1 ? `1 ${singular}` : `${count2} ${plural}`;
}
function readUsda(text, maxFacets, maxTokens) {
  const layer = parseUsda(text, maxFacets, maxTokens);
  const unit = layer.metersPerUnit * MM_PER_METER;
  const scale = [unit, 0, 0, 0, 0, unit, 0, 0, 0, 0, unit, 0, 0, 0, 0, 1];
  const stage = layer.upAxis === "Y" ? multiply(scale, Y_UP_TO_Z_UP) : scale;
  const totals = { maxFacets, triangles: 0, notConvex: 0, subdivided: 0, colourIndexed: 0, colourOther: 0 };
  const meshes = [];
  for (const prim2 of layer.prims)
    walk(prim2, stage, void 0, totals, meshes);
  const warnings = [];
  if (layer.assets > 0)
    warnings.push(`the file names ${counted(layer.assets, "asset path", "asset paths")}; the reader opens no file`);
  for (const type of layer.skippedTypes)
    warnings.push(`the reader skips each prim of the type ${type}`);
  if (totals.subdivided > 0)
    warnings.push(`${counted(totals.subdivided, "mesh is a subdivision surface", "meshes are subdivision surfaces")}; the reader draws the control mesh`);
  if (totals.notConvex > 0) {
    warnings.push(`${counted(totals.notConvex, "face is not convex", "faces are not convex")}; the fan of triangles can draw ${totals.notConvex === 1 ? "it" : "them"} wrong`);
  }
  if (totals.colourOther > 0) {
    warnings.push(`${counted(totals.colourOther, "mesh has", "meshes have")} a display colour that is not constant and not uniform; the reader gives ${totals.colourOther === 1 ? "it" : "them"} no colour`);
  }
  if (totals.colourIndexed > 0) {
    warnings.push(`${counted(totals.colourIndexed, "mesh has", "meshes have")} a display colour with indices; the reader gives ${totals.colourIndexed === 1 ? "it" : "them"} no colour`);
  }
  return { meshes, warnings };
}

export {
  MESH_NAME_MAX,
  readCad,
  readUsda
};
