import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);

// vendor/model-files.mjs
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
var RenderError = class extends Error {
  code;
  /** The one-based source line of the failure, or undefined. */
  line;
  /** The one-based column on `line`, in UTF-16 code units, or undefined. */
  column;
  /** The failed bound of an E_LIMIT error. */
  limit;
  constructor(code, message, position2 = {}) {
    super(message);
    this.name = "RenderError";
    this.code = code;
    this.line = position2.line;
    this.column = position2.column;
    if (code === "E_LIMIT") this.limit = position2.limit ?? "unregistered";
  }
};
function limitError(limit, message, position2 = {}) {
  return new RenderError("E_LIMIT", message, { ...position2, limit });
}
function inputError(line, message, column) {
  return new RenderError("E_INPUT", `line ${line}: ${message}`, column === void 0 ? { line } : { line, column });
}
var MIB = 2 ** 20;
var SAFE = Number.MAX_SAFE_INTEGER;
function bound(stage, key, value, maximum = SAFE, minimum = 1) {
  return { stage, key, default: value, minimum, maximum };
}
var model = {
  maxModelBytes: bound("model", "maxModelBytes", 64 * MIB),
  maxJsonValues: bound("model", "maxJsonValues", 8e6),
  maxModelDepth: bound("model", "maxModelDepth", 288, 1024),
  maxModelElements: bound("model", "maxModelElements", 1e6),
  maxStringBytes: bound("model", "maxStringBytes", 10 * MIB),
  maxEnds: bound("model", "maxEnds", 1024),
  maxVocabularies: bound("model", "maxVocabularies", 64),
  maxAxes: bound("model", "maxAxes", 1024),
  maxArrayDim: bound("model", "maxArrayDim", 2 ** 31 - 1),
  maxArrayElements: bound("model", "maxArrayElements", 2 ** 31 - 1),
  maxArrayBytes: bound("model", "maxArrayBytes", 512 * MIB, SAFE, MIB),
  maxChunks: bound("model", "maxChunks", 65536, 2 ** 24),
  maxInlineBytes: bound("model", "maxInlineBytes", MIB),
  maxUseDepth: bound("model", "maxUseDepth", 16),
  maxExpansion: bound("model", "maxExpansion", 5e5),
  maxEmbeds: bound("model", "maxEmbeds", 64),
  maxEmbedDepth: bound("model", "maxEmbedDepth", 4),
  maxSourceBytes: bound("source", "maxSourceBytes", 10 * MIB),
  maxReportErrors: bound("model", "maxReportErrors", 100),
  maxWarnings: bound("model", "maxWarnings", 100)
};
var LIMITS = {
  ...model,
  maxJsonDepth: bound("model", null, 32768),
  maxArrayRank: bound("model", null, 32),
  maxFromLinks: bound("model", null, 16),
  maxMemoryMb: bound("worker", "maxMemoryMb", 2048, SAFE, 16),
  maxBatchRequests: bound("batch", "maxBatchRequests", 100, 1e4),
  maxMathChars: bound("math", "maxMathChars", 8e3),
  maxChemChars: bound("math", "maxChemChars", 1e3),
  maxCadFacets: bound("mesh", "maxCadFacets", 2e6),
  maxDrawingFacets: bound("mesh", "maxDrawingFacets", 1e5),
  maxCadNodes: bound("mesh", "maxCadNodes", 1e4),
  maxCheckErrors: bound("check", null, 100),
  maxNesting: bound("source", null, 256),
  maxImageSide: bound("image", null, 8192),
  maxImagePixels: bound("image", null, 16777216),
  maxEmbeddedImageBytes: bound("image", null, 4 * MIB),
  maxEmbeddedImages: bound("image", null, 256),
  maxTotalImageBytes: bound("image", null, 16 * MIB)
};
function check(id, value) {
  const { minimum, maximum } = LIMITS[id];
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RenderError("E_CONFIG", `${id} must be an integer from ${minimum} to ${maximum}`);
  }
}
function reserve(maxMemoryMb, requested) {
  check("maxMemoryMb", maxMemoryMb);
  if (requested !== void 0) {
    check("maxArrayBytes", requested);
    if (Math.ceil(requested / MIB) > maxMemoryMb - LIMITS.maxMemoryMb.minimum) {
      throw new RenderError("E_CONFIG", "maxArrayBytes must leave at least 16 MiB for the heap");
    }
    return requested;
  }
  const mb = Math.floor(maxMemoryMb / 4);
  if (maxMemoryMb - mb < LIMITS.maxMemoryMb.minimum) {
    throw limitError("maxMemoryMb", "the model array reserve leaves less than 16 MiB for the worker heap");
  }
  return Math.min(SAFE, mb * MIB);
}
function modelLimits(overrides = {}, maxMemoryMb = LIMITS.maxMemoryMb.default) {
  const limits = {};
  for (const id of Object.keys(model)) limits[id] = model[id].default;
  for (const [key, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(model, key)) throw new RenderError("E_CONFIG", `unknown model limit ${key}`);
    const id = key;
    check(id, value);
    limits[id] = value;
  }
  limits.maxArrayBytes = reserve(maxMemoryMb, Object.hasOwn(overrides, "maxArrayBytes") ? limits.maxArrayBytes : void 0);
  return limits;
}
function checkKeys(keys2) {
  let i = 1;
  while (i < keys2.length && keys2[i - 1].name < keys2[i].name) i++;
  if (i >= keys2.length) return;
  keys2.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : a.line - b.line);
  let duplicate = Infinity;
  for (let j = 1; j < keys2.length; j++) {
    if (keys2[j].name === keys2[j - 1].name) duplicate = Math.min(duplicate, keys2[j].line);
  }
  if (duplicate !== Infinity) throw inputError(duplicate, "duplicate JSON key");
}
var ESCAPES = '"\\/bfnrt';
var DECODED = '"\\/\b\f\n\r	';
var LONE = /[\uD800-\uDFFF]/u;
function scan(text2, limits, orders) {
  const indices = [];
  const number = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  const stack = [];
  let i = 0;
  let line = 1;
  let count3 = 0;
  function bad() {
    throw inputError(line, "invalid model JSON");
  }
  function space() {
    while (i < text2.length) {
      const c = text2.charCodeAt(i);
      if (c === 10) line++;
      else if (c !== 32 && c !== 9 && c !== 13) break;
      i++;
    }
  }
  function string() {
    if (text2[i++] !== '"') bad();
    let start = i;
    let result = "";
    let ascii = true;
    while (i < text2.length) {
      const c = text2.charCodeAt(i++);
      if (c < 32) bad();
      if (c >= 128) ascii = false;
      if (c === 34) {
        result += text2.slice(start, i - 1);
        if (!ascii && LONE.test(result)) bad();
        if (result.length * 3 > limits.maxStringBytes && Buffer.byteLength(result) > limits.maxStringBytes) {
          throw limitError("maxStringBytes", "JSON string too long", { line });
        }
        return result;
      }
      if (c !== 92) continue;
      result += text2.slice(start, i - 1);
      const escape = text2[i++];
      if (escape === "u") {
        ascii = false;
        const hex = text2.slice(i, i + 4);
        if (!/^[\da-fA-F]{4}$/.test(hex)) bad();
        result += String.fromCharCode(parseInt(hex, 16));
        i += 4;
      } else {
        const index = ESCAPES.indexOf(escape);
        if (index < 0) bad();
        result += DECODED[index];
      }
      start = i;
    }
    return bad();
  }
  function key(keys2) {
    keys2.push({ name: string(), line });
    space();
    if (text2[i++] !== ":") bad();
    space();
  }
  function literal() {
    if (text2[i] === '"') {
      string();
      return;
    }
    const first = text2.charCodeAt(i);
    if (first >= 48 && first <= 57) {
      const after = text2[i + 1];
      if (after === "," || after === "]" || after === "}") {
        i++;
        return;
      }
    }
    for (const word of ["true", "false", "null"]) {
      if (text2.startsWith(word, i)) {
        i += word.length;
        return;
      }
    }
    number.lastIndex = i;
    const token = number.exec(text2)?.[0];
    if (!token) bad();
    const value = Number(token);
    if (!Number.isFinite(value) || Object.is(value, -0) || value === 0 && /[1-9]/.test(token.split(/[eE]/, 1)[0])) bad();
    i += token.length;
  }
  space();
  for (; ; ) {
    if (++count3 > limits.maxJsonValues) throw limitError("maxJsonValues", "too many JSON values", { line });
    const open = text2[i];
    if (open === "{" || open === "[") {
      if (stack.length >= LIMITS.maxJsonDepth.default) throw limitError("maxJsonDepth", "too many JSON levels", { line });
      i++;
      space();
      if (text2[i] === (open === "{" ? "}" : "]")) i++;
      else {
        const keys2 = open === "{" ? [] : null;
        if (orders && !keys2) indices[stack.length] = 0;
        stack.push(keys2);
        if (keys2) key(keys2);
        continue;
      }
    } else literal();
    for (; ; ) {
      space();
      if (!stack.length) {
        if (i !== text2.length) bad();
        return;
      }
      const keys2 = stack[stack.length - 1];
      const next = text2[i++];
      if (next === ",") {
        space();
        if (keys2) key(keys2);
        else if (orders) indices[stack.length - 1]++;
        break;
      }
      if (next !== (keys2 ? "}" : "]")) bad();
      if (keys2) {
        checkKeys(keys2);
        if (orders && keys2.length >= 65536) {
          const path = stack.slice(0, -1).map((parent, i2) => parent ? parent[parent.length - 1].name : indices[i2]);
          orders.push({ path, keys: keys2.map((k) => k.name) });
        }
      }
      stack.pop();
    }
  }
}
function parseModelJson(source, overrides, index) {
  const limits = modelLimits(overrides);
  const bytes = typeof source === "string" ? Buffer.byteLength(source) : source.byteLength;
  if (bytes > limits.maxModelBytes) throw limitError("maxModelBytes", "model JSON too large");
  let text2;
  try {
    text2 = typeof source === "string" ? source : new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(source);
  } catch {
    throw new RenderError("E_INPUT", "invalid model UTF-8");
  }
  const orders = index ? [] : void 0;
  scan(text2, limits, orders);
  try {
    const parsed = JSON.parse(text2);
    if (orders && index) for (const { path, keys: keys2 } of orders) {
      let item = parsed;
      for (const name of path) item = item[name];
      index.set(item, keys2);
    }
    return parsed;
  } catch {
    throw new RenderError("E_INPUT", "invalid model JSON");
  }
}
function quote(text2) {
  if (!/["\\\u0000-\u001f\uD800-\uDFFF]/.test(text2)) return '"' + text2 + '"';
  if (LONE.test(text2)) throw new RenderError("E_INPUT", "lone surrogate in model text");
  return JSON.stringify(text2);
}
function writeModelJson(value, pretty = false) {
  const out = [];
  streamModelJson(value, (chunk) => out.push(chunk), pretty);
  return out.join("");
}
function streamModelJson(value, emit, pretty = false, project, index) {
  const stack = [];
  const active = /* @__PURE__ */ new Set();
  for (; ; ) {
    if (project && value && typeof value === "object") value = project(value);
    if (value === null || typeof value === "boolean") emit(String(value));
    else if (typeof value === "string") emit(quote(value));
    else if (typeof value === "number" && Number.isFinite(value) && !Object.is(value, -0)) emit(String(value));
    else if (value && typeof value === "object" && !active.has(value)) {
      active.add(value);
      const keys2 = Array.isArray(value) ? null : index?.get(value) ?? Object.keys(value).sort();
      const length = keys2 ? keys2.length : value.length;
      stack.push({ value, keys: keys2, length, next: 0 });
      emit(keys2 ? "{" : "[");
    } else throw new RenderError("E_INPUT", "invalid model wire value");
    while (stack.length) {
      const frame = stack[stack.length - 1];
      if (frame.next < frame.length) {
        if (frame.next > 0) emit(pretty ? ", " : ",");
        if (frame.keys) {
          const key = frame.keys[frame.next++];
          const n = key.length <= 10 && key >= "0" && key < ":" ? Number(key) : -1;
          if (n >= 0 && n < 4294967295 && Number.isInteger(n) && String(n) === key) {
            emit('"' + key + (pretty ? '": ' : '":'));
            value = frame.value[n];
          } else {
            emit(quote(key) + (pretty ? ": " : ":"));
            value = frame.value[key];
          }
        } else {
          value = frame.value[frame.next++];
          if (pretty && typeof value === "object") emit("\n");
        }
        break;
      }
      emit(frame.keys ? "}" : "]");
      active.delete(frame.value);
      stack.pop();
    }
    if (!stack.length) return;
  }
}
function invalid(message, rule) {
  throw Object.assign(new RenderError("E_INPUT", "model: " + message), { rule });
}
function unsupported(message, rule) {
  throw Object.assign(new RenderError("E_UNSUPPORTED", "model: " + message), { rule });
}
function object(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function fields(value, allowed) {
  if (!object(value)) invalid("expected an object");
  if (allowed) {
    for (const key of Object.keys(value)) if (!allowed.includes(key)) invalid("unknown field", "closed-object");
  }
  return value;
}
function count(value, minimum = 0) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum) invalid("invalid count");
  return value;
}
function list(value, optional = false) {
  if (optional && value === void 0) return [];
  if (!Array.isArray(value)) invalid("expected a list");
  return value;
}
function text(value) {
  if (typeof value !== "string") invalid("expected a string");
  return value;
}
function own(table, key) {
  return table && Object.hasOwn(table, key) ? table[key] : void 0;
}
var RESERVED = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
function validFixedName(name) {
  return typeof name === "string" && name.length > 0 && !RESERVED.has(name);
}
function validPrefix(name) {
  return validFixedName(name) && /^[a-z][a-z0-9]{0,31}$/.test(name);
}
function validVersion(name) {
  return typeof name === "string" && /^(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})$/.test(name);
}
function validId(name) {
  return validFixedName(name) && /^[A-Za-z0-9_.:#%~/-]{1,1024}$/.test(name);
}
function validOpenName(name) {
  return typeof name === "string" && name.length > 0 && name.length <= 512 && !/[\p{Cc}\p{Cs}\p{Bidi_Control}]/u.test(name) && [...name].length <= 256;
}
var RANGES = {
  int8: [-128, 127],
  uint8: [0, 255],
  int16: [-32768, 32767],
  uint16: [0, 65535],
  int32: [-2147483648, 2147483647],
  uint32: [0, 4294967295]
};
function invalid2() {
  throw Object.assign(new RenderError("E_INPUT", "invalid typed number"), { rule: "array-range" });
}
function float32(value) {
  const rounded = Math.fround(value);
  if (!Number.isFinite(rounded) || value !== 0 && rounded === 0) invalid2();
  return rounded;
}
function readNumber(dtype, value) {
  if (dtype === "int64" || dtype === "uint64") {
    const signed = dtype === "int64";
    const grammar = signed ? /^(?:0|-?[1-9]\d{0,18})$/ : /^(?:0|[1-9]\d{0,19})$/;
    if (typeof value !== "string" || !grammar.test(value)) invalid2();
    const integer = BigInt(value);
    if (signed ? BigInt.asIntN(64, integer) !== integer : BigInt.asUintN(64, integer) !== integer) invalid2();
    return integer;
  }
  if (dtype === "float32" || dtype === "float64") {
    if (value === "NaN" || value === "-0" || value === "Infinity" || value === "-Infinity") return Number(value);
    if (typeof value !== "number" || !Number.isFinite(value) || Object.is(value, -0)) invalid2();
    return dtype === "float32" ? float32(value) : value;
  }
  if (!Object.hasOwn(RANGES, dtype)) throw new RenderError("E_UNSUPPORTED", "unknown numeric type");
  const [low, high] = RANGES[dtype];
  if (typeof value !== "number" || !Number.isInteger(value) || Object.is(value, -0) || value < low || value > high) invalid2();
  return value;
}
var UNITS = /* @__PURE__ */ new Set(["1", "m", "cm", "mm", "km", "um", "nm", "mm2", "mm3", "angstrom", "rad", "deg", "s", "ms", "us", "ns", "ps", "fs", "Hz", "kHz", "MHz", "GHz", "dB", "V", "A", "K", "px", "pt", "in", "ft", "kg", "g", "mol", "%"]);
var LEN = "quantity:mm|array:float64";
var CSG_STYLE = { name: "text", color: "array:float64" };
var SOLID_KINDS = ["geom:cube", "geom:cylinder", "geom:sphere", "geom:polyhedron", "geom:rectangle", "geom:circle", "geom:polygon", "geom:extrude", "geom:revolve", "geom:union", "geom:difference", "geom:intersection", "geom:translate", "geom:rotate", "geom:scale", "geom:mirror"];
var PROFILES = ["geom:rectangle", "geom:circle", "geom:polygon"];
var BASE = {
  data: {
    name: "data",
    kinds: {
      axis: { props: { name: "text", length: "int", symbol: "text", coordinates: "array", start: "number", step: "number", unit: "text", epoch: "text", calendar: "text" } },
      table: { props: { rowAxis: "text" }, children: ["data:axis", "data:column"] },
      column: { props: { name: "text", label: "text", role: "text", unit: "text", expression: "opaque", values: "array" } },
      field: { props: { name: "text", value: "text|number|bool", comment: "text" } },
      records: { props: {}, children: ["data:record"] },
      record: { props: { number: "int", name: "text" }, children: ["data:field"] },
      attribute: { props: { name: "text", value: "text|array" }, children: ["data:value"] },
      value: { props: { index: "int", value: "text|array" } },
      variable: { props: { name: "text" }, children: ["data:axis", "data:attribute"] }
    }
  },
  graph: {
    name: "graph",
    kinds: {
      graph: { props: { name: "text", directed: "bool", diagram: "text" }, children: ["graph:node", "graph:edge", "graph:group", "graph:membership"] },
      node: { portNames: true, props: { key: "text", label: "text", kind: "text", members: "array:string", name: "text", length: "number" }, children: ["graph:node", "data:table"] },
      edge: { props: { label: "text", kind: "text", tailLabel: "text", headLabel: "text" }, relation: { roles: ["tail", "head"] } },
      group: { props: { key: "text", label: "text" } },
      membership: { props: {}, relation: { roles: ["group", "parent", "member"] } },
      tree: { props: {}, children: ["graph:node"] }
    }
  },
  geom: {
    name: "geom",
    request: { projection: "text" },
    kinds: {
      solid: { props: { bounds: "array:float64", volume: "quantity:mm3", area: "quantity:mm2" }, children: SOLID_KINDS },
      geography: { props: { bounds: "array:float64", features: "int", positions: "int", geometryCounts: "array:int32" }, children: ["data:axis"] },
      cube: { props: { ...CSG_STYLE, size: LEN, center: "bool" } },
      cylinder: { props: { ...CSG_STYLE, height: "quantity:mm", radius: "quantity:mm", radius1: "quantity:mm", radius2: "quantity:mm", center: "bool", segments: "int" } },
      sphere: { props: { ...CSG_STYLE, radius: "quantity:mm", segments: "int" } },
      polyhedron: { props: { ...CSG_STYLE, points: "int", faces: "int" } },
      rectangle: { props: { ...CSG_STYLE, size: LEN, center: "bool" } },
      circle: { props: { ...CSG_STYLE, radius: "quantity:mm", segments: "int" } },
      polygon: { props: { ...CSG_STYLE, points: "int" } },
      extrude: { props: { ...CSG_STYLE, height: "quantity:mm", twist: "quantity:deg", scale: "number|array:float64", divisions: "int", center: "bool" }, children: PROFILES },
      revolve: { props: { ...CSG_STYLE, degrees: "quantity:deg", segments: "int" }, children: PROFILES },
      union: { props: CSG_STYLE, children: SOLID_KINDS },
      difference: { props: CSG_STYLE, children: SOLID_KINDS },
      intersection: { props: CSG_STYLE, children: SOLID_KINDS },
      translate: { props: { ...CSG_STYLE, offset: "array:float64" }, children: SOLID_KINDS },
      rotate: { props: { ...CSG_STYLE, angles: "array:float64" }, children: SOLID_KINDS },
      scale: { props: { ...CSG_STYLE, factor: "number|array:float64" }, children: SOLID_KINDS },
      mirror: { props: { ...CSG_STYLE, normal: "array:float64" }, children: SOLID_KINDS }
    }
  },
  draw: {
    name: "draw",
    data: { direction: "text" },
    kinds: {
      drawing: { props: { unit: "text", extents: "array:float64", bounds: "array:float64", entityCounts: "array:int32", skippedCounts: "array:int32" }, children: ["data:axis", "draw:layer", "draw:block", "draw:group", "draw:line", "core:use"] },
      layer: { props: { name: "text", visible: "bool", entityCount: "int" } },
      block: { props: { name: "text", entityCount: "int" }, definition: true, children: ["draw:line", "draw:block", "draw:group", "core:use"] },
      group: { props: {}, definition: true, children: ["draw:line", "draw:group", "core:use"] },
      line: { byUse: ["color"], props: { x1: "number", y1: "number", x2: "number", y2: "number", color: "text" } }
    }
  },
  chart: {
    name: "chart",
    kinds: {
      figure: { props: { title: "text" }, children: ["chart:axis", "chart:trace", "data:field"] },
      axis: { props: { scale: "text", title: "text", range: "array:float64" } },
      trace: { props: { kind: "text", name: "text", mode: "text", points: "int" }, relation: { roles: ["x", "y"] } }
    }
  },
  doc: {
    name: "doc",
    kinds: {
      document: { props: { title: "text" }, children: ["doc:paragraph", "doc:heading", "doc:code", "core:embed", "core:error"] },
      paragraph: { props: { text: "text" }, children: ["doc:text", "core:embed"] },
      text: { props: { text: "text" } },
      heading: { props: { depth: "int", text: "text" } },
      code: { props: { text: "text", language: "text" } }
    }
  },
  unit: { name: "unit", kinds: { frame: { props: { length: "text", angle: "text", time: "text" } } } }
};
var CORE = {
  name: "core",
  kinds: {
    comment: { props: { text: "text" } },
    axis: { props: { name: "text", length: "int|text", symbol: "text", coordinates: "array", start: "number", step: "number", unit: "text", epoch: "text", calendar: "text", tick: "tick", units: "texts", scale: "text", timescale: "text" } },
    table: { props: { rowAxis: "text" }, children: ["core:axis", "data:column"] },
    embed: { props: {} },
    error: { props: { code: "text", message: "text" } },
    unlowered: { props: {} },
    view: { props: { name: "text", target: "ref" } },
    opaque: { props: { mediaType: "text", inputType: "text", text: "text", chunk: "chunk" } },
    use: { props: { color: "text" }, relation: { roles: ["definition"] } }
  }
};
function axis(scope, name) {
  for (let p = scope; p; p = p.parent) {
    const size = p.sizes.get(name);
    if (size !== void 0) return size;
  }
  return void 0;
}
function axisLength(props, limits) {
  if (!validId(props.name)) invalid("invalid axis name", "invalid-axis");
  if (props.length === void 0 === (props.symbol === void 0)) invalid("expected one axis length or symbol", "axis-conflict");
  const length = props.length ?? props.symbol;
  if (typeof length === "number" && length < 0) invalid("negative axis length", "negative-length");
  if (typeof length === "string") {
    if (!validId(length)) invalid("invalid axis symbol", "invalid-axis");
  } else if (count(length) > limits.maxArrayDim) throw limitError("maxArrayDim", "axis too long");
  if (props.start === void 0 !== (props.step === void 0) || props.coordinates !== void 0 && props.start !== void 0) invalid("inconsistent axis coordinates");
  if (props.coordinates !== void 0) {
    const coords = fields(props.coordinates);
    const shape = list(coords.shape);
    const pair = shape.length === 2 && shape[1] === 2 && list(coords.dims)[1] === "_part" && coords.dtype === "int64" && props.tick === void 0;
    if (!pair && shape.length !== 1 || typeof length === "number" && shape[0] !== length) invalid("axis coordinate shape");
    if (props.tick !== void 0 && coords.dtype !== "float64" && coords.dtype !== "int64") invalid("invalid time coordinates");
  }
  return length;
}
function checkAxis(props, limits, units) {
  const length = axisLength(props, limits);
  if (props.units !== void 0) {
    const codes = list(props.units);
    if (props.name !== "_part" || codes.length !== length) invalid("wrong count of part units", "part-count");
    if (codes.some((code) => !units?.has(text(code)))) invalid("unknown part unit", "part-unit");
  }
  if (props.unit !== void 0 && !units?.has(text(props.unit))) invalid("unknown axis unit");
  if (props.tick !== void 0 && !units) invalid("a tick requires a unit vocabulary");
  if (props.timescale !== void 0 && !["utc", "tai", "tt", "gps", "none"].includes(text(props.timescale))) invalid("unknown time scale", "invalid-timescale");
  if (props.epoch !== void 0 && !/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d:(?:[0-5]\d|60)(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(text(props.epoch))) {
    invalid("an epoch needs an explicit offset", "missing-offset");
  }
}
function checkTable(props, children2) {
  let row = props?.rowAxis;
  if (row !== void 0 && !validId(row)) invalid("invalid row axis", "invalid-axis");
  let rows;
  for (const child of children2) {
    if (!object(child) || !object(child.props) || !object(child.props.values)) continue;
    const values = child.props.values;
    const dim = list(values.dims)[0];
    const size = count(list(values.shape)[0]);
    if (!validId(dim) || row !== void 0 && row !== dim || rows !== void 0 && rows !== size) invalid("inconsistent table row axis");
    row = dim;
    rows = size;
  }
}
function axisScope(children2, parent, limits) {
  const scope = { parent, sizes: /* @__PURE__ */ new Map(), symbols: parent?.symbols ?? /* @__PURE__ */ new Map(), count: parent?.count ?? 0 };
  for (const child of children2) {
    if (!object(child) || child.type !== "core:axis") continue;
    const props = fields(child.props);
    if (!validId(props.name) || axis(scope, props.name) !== void 0) invalid("duplicate or invalid axis", "invalid-axis");
    if (scope.count >= limits.maxAxes) throw limitError("maxAxes", "too many axes");
    scope.sizes.set(props.name, axisLength(props, limits));
    scope.count++;
  }
  return scope;
}
function checkTick(value, units = UNITS) {
  const tick = fields(value, ["unit", "ratio"]);
  if (!units.has(text(tick.unit))) invalid("unknown tick unit");
  const pair = list(tick.ratio);
  let a = count(pair[0], 1), b = count(pair[1], 1);
  if (pair.length !== 2 || Math.max(a, b) > 4294967295) invalid("tick range");
  while (b) [a, b] = [b, a % b];
  if (a !== 1) invalid("tick is not reduced", "tick-unreduced");
}
var types = /* @__PURE__ */ new Set(["int8", "int16", "int32", "int64", "uint8", "uint16", "uint32", "uint64", "float32", "float64", "string", "bool"]);
var localNames = /* @__PURE__ */ new Set(["xyz", "rgb", "corner"]);
var keys = ["dtype", "shape", "dims", "unit", "unitText", "scale", "offset", "fill", "mask", "layout", "values", "chunks"];
function scalar(dtype, value) {
  if (dtype === "string") text(value);
  else if (dtype === "bool") {
    if (typeof value !== "boolean") invalid("expected a boolean");
  } else readNumber(dtype, value);
}
function checkArray(value, axes, limits, binary, units = UNITS) {
  if (value.layout !== void 0 && value.layout !== "dense") unsupported("array layout");
  fields(value, keys);
  const dtype = text(value.dtype);
  if (!types.has(dtype)) unsupported("array type");
  const shape = list(value.shape), dims = list(value.dims);
  if (shape.length !== dims.length) invalid("dimension count differs from rank");
  if (shape.length > 32) throw Object.assign(limitError("maxArrayRank", "array rank exceeds 32"), { rule: "rank" });
  let product = 1n;
  for (let i = 0; i < shape.length; i++) {
    const size = count(shape[i]);
    if (size > limits.maxArrayDim) throw limitError("maxArrayDim", "dimension too long");
    product *= BigInt(size);
    const dim = text(dims[i]);
    if (!validId(dim)) invalid("invalid dimension name", "invalid-dim");
    const declared = axis(axes, dim);
    if (declared === void 0) {
      if (!localNames.has(dim) && !/^_.+/.test(dim)) invalid("unknown dimension", "axis-resolution");
    } else if (typeof declared === "number") {
      if (size !== declared) invalid("axis length mismatch");
    } else {
      const previous = axes.symbols.get(declared);
      if (previous !== void 0 && previous !== size) invalid("symbol length mismatch");
      axes.symbols.set(declared, size);
    }
  }
  if (product > BigInt(limits.maxArrayElements)) throw limitError("maxArrayElements", "array has too many elements");
  const length = Number(product);
  if (value.unit !== void 0 && (!units.has(text(value.unit)) || value.unitText !== void 0)) invalid("invalid array unit", "unit-override");
  if (value.unitText !== void 0) text(value.unitText);
  if (value.scale !== void 0 || value.offset !== void 0) {
    if (dtype === "bool" || dtype === "string") invalid("invalid array scale or offset");
    if (value.scale !== void 0 && (!Number.isFinite(value.scale) || value.scale === 0)) invalid("invalid scale");
    if (value.offset !== void 0) {
      if (dtype === "int64" || dtype === "uint64") {
        const offset = text(value.offset);
        if (/^(0|-?[1-9][0-9]{0,19})$/.test(offset)) {
          const whole = BigInt(offset);
          if (whole < -(1n << 64n) || whole > 1n << 64n) invalid("integer offset out of range");
        } else {
          const n = Number(offset);
          if (!Number.isFinite(n) || Number.isInteger(n) || String(n) !== offset) invalid("invalid fractional offset");
        }
      } else if (!Number.isFinite(value.offset)) invalid("invalid offset");
    }
  }
  if (value.fill !== void 0) scalar(dtype, value.fill);
  if (value.chunks !== void 0 && (!binary || value.values !== void 0 || length === 0)) invalid("invalid chunk storage");
  if (value.values !== void 0) {
    const values = list(value.values);
    if (values.length !== length) invalid("array shape mismatch", "array-size");
    for (const item of values) scalar(dtype, item);
    if (Buffer.byteLength(writeModelJson(value)) > limits.maxInlineBytes) throw limitError("maxInlineBytes", "inline array too large");
  } else if (!length) invalid("an empty array needs an empty values list");
  if (value.mask !== void 0) {
    if (binary && object(value.mask) && value.mask.chunks !== void 0) return;
    const mask = list(value.mask);
    if (mask.length !== length || mask.some((b) => typeof b !== "boolean")) invalid("invalid mask", "mask-size");
  }
}
var magic = [137, 83, 67, 78, 71, 13, 10, 26];
var align = (n) => Math.ceil(n / 64) * 64;
var checksum = (bytes) => "sha256:" + createHash("sha256").update(bytes).digest("hex");
var view = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
var widths = new Map(Object.entries({
  bool: 1,
  int8: 1,
  uint8: 1,
  int16: 2,
  uint16: 2,
  int32: 4,
  uint32: 4,
  float32: 4,
  int64: 8,
  uint64: 8,
  float64: 8
}));
function check2(valid, message) {
  if (!valid) throw new RenderError("E_INPUT", "SCNG: " + message);
}
function memory() {
  throw limitError("maxArrayBytes", "SCNG exceeds maxArrayBytes");
}
function reference(value) {
  return object(value) && ["offset", "length", "decodedLength"].every((key) => Object.hasOwn(value, key));
}
function walk(model2, visit) {
  const stack = [model2];
  while (stack.length) {
    const node = stack.pop();
    if (Array.isArray(node)) {
      for (const item of node) if (item && typeof item === "object") stack.push(item);
    } else if (object(node) && visit(node)) {
      for (const key of Object.keys(node)) {
        const item = node[key];
        if (item && typeof item === "object") stack.push(item);
      }
    }
  }
}
function count2(shape, limits) {
  check2(Array.isArray(shape), "missing shape");
  if (shape.length > 32) throw limitError("maxArrayRank", "SCNG rank exceeds 32");
  let product = 1n;
  for (const dim of shape) {
    if (count(dim) > limits.maxArrayDim) throw limitError("maxArrayDim", "SCNG dimension exceeds maxArrayDim");
    product *= BigInt(dim);
  }
  if (product > BigInt(limits.maxArrayElements)) throw limitError("maxArrayElements", "SCNG exceeds maxArrayElements");
  check2(product > 0n, "empty arrays use inline values");
  return Number(product);
}
function single(value) {
  check2(Array.isArray(value) && value.length === 1, "expected a single run");
  return value[0];
}
function collectChunkUses(model2, limits, skip) {
  const uses = /* @__PURE__ */ new Map();
  const columns = /* @__PURE__ */ new Set();
  const dropped = /* @__PURE__ */ new Set();
  function add(ref, use) {
    check2(reference(ref) && !uses.has(ref), "invalid or repeated reference");
    if (uses.size >= limits.maxChunks) throw limitError("maxChunks", "SCNG exceeds maxChunks");
    uses.set(ref, use);
  }
  walk(model2, (node) => {
    if (dropped.has(node) || skip?.(node)) return false;
    if (node.type === "core:opaque" && object(node.props) && Object.hasOwn(node.props, "chunk")) {
      const chunk = node.props.chunk;
      check2(reference(chunk), "invalid opaque chunk reference");
      add(chunk, { length: count(chunk.decodedLength, 1), width: 1 });
    }
    if (node.type === "core:embed" && object(node.source) && object(node.root) && (Object.hasOwn(node.source, "text") || Object.hasOwn(node.source, "range"))) {
      dropped.add(node.root);
      walk(node.root, (child) => {
        check2(!reference(child), "chunk in a source-backed embed");
        return true;
      });
    }
    if (Object.hasOwn(node, "recordChunks")) {
      const entries = node.type === "core:table" ? node.children : node.columns;
      check2(Array.isArray(node.recordChunks) && Array.isArray(entries), "invalid record table");
      const records = /* @__PURE__ */ new Map();
      for (const item of entries) {
        const col = object(item) && item.type === "data:column" && object(item.props) ? item.props.values : item;
        if (!object(col) || !object(col.chunks) || !Object.hasOwn(col.chunks, "record")) continue;
        const index = count(col.chunks.record);
        const stride = count(col.chunks.byteStride, 1);
        const offset = count(col.chunks.byteOffset);
        const width = typeof col.dtype === "string" && widths.get(col.dtype);
        check2(width && offset <= stride - width && index < node.recordChunks.length, "invalid record field");
        const length = count2(col.shape, limits) * stride;
        let use = records.get(index);
        if (!use) {
          use = { length, width: 1, record: { stride, fields: [] } };
          records.set(index, use);
          add(node.recordChunks[index], use);
        }
        check2(use.record?.stride === stride && use.length === length, "inconsistent record layout");
        use.width = Math.max(use.width, width);
        use.record.fields.push({ offset, width, bool: col.dtype === "bool" });
        columns.add(col);
      }
      check2(records.size === node.recordChunks.length, "unused record");
      for (const use of records.values()) {
        let end = 0;
        for (const field of use.record.fields.sort((a, b) => a.offset - b.offset)) {
          check2(field.offset >= end, "overlapping record fields");
          end = field.offset + field.width;
        }
      }
    }
    if (!Object.hasOwn(node, "dtype") || !Object.hasOwn(node, "shape")) return true;
    if (Object.hasOwn(node, "grid")) throw new RenderError("E_UNSUPPORTED", "SCNG grid");
    if (object(node.mask)) {
      const n2 = count2(node.shape, limits);
      add(single(node.mask.chunks), { width: 1, length: Math.ceil(n2 / 8), maskBits: n2 });
    }
    if (!Object.hasOwn(node, "chunks")) return true;
    check2(!Object.hasOwn(node, "values"), "both chunks and values");
    if (columns.has(node)) return true;
    const n = count2(node.shape, limits);
    if (node.dtype === "string") {
      check2(object(node.chunks), "invalid string layout");
      const { offsets, bytes } = node.chunks;
      const use = { length: (n + 1) * 4, width: 4, strings: n };
      if (bytes !== void 0) {
        check2(reference(bytes), "invalid string bytes");
        const length = count(bytes.decodedLength, 1);
        if (length > 4294967295) memory();
        add(bytes, { length, width: 1 });
        use.bytes = bytes;
      }
      add(offsets, use);
    } else {
      const width = typeof node.dtype === "string" && widths.get(node.dtype);
      if (!width) throw new RenderError("E_UNSUPPORTED", "SCNG array type");
      add(single(node.chunks), { width, length: n * width, bool: node.dtype === "bool" });
    }
    return true;
  });
  return uses;
}
function decodeText(bytes) {
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  try {
    return decoder.decode(bytes);
  } catch {
    const probe = new TextDecoder("utf-8", { fatal: true });
    let i = 0;
    try {
      const block = 16384;
      for (; i + block <= bytes.length; i += block) {
        try {
          probe.decode(bytes.subarray(i, i + block), { stream: true });
        } catch {
          i = Math.max(0, i - 4);
          while (i && (bytes[i] & 192) === 128) i--;
          break;
        }
      }
      for (; i < bytes.length; i++) probe.decode(bytes.subarray(i, i + 1), { stream: true });
      probe.decode();
    } catch {
    }
    throw new RenderError("E_INPUT", "SCNG invalid UTF-8 at offset " + (64 + i));
  }
}
function header(input, limits) {
  if (input.length > limits.maxArrayBytes) memory();
  check2(input.length >= 64 && magic.every((b, i) => input[i] === b), "bad signature or short header");
  const h = view(input);
  if (h.getUint16(8, true) !== 0 || h.getUint16(10, true) !== 1) {
    const version2 = h.getUint16(8, true) + "." + h.getUint16(10, true);
    throw Object.assign(new RenderError("E_UNSUPPORTED", "SCNG container version " + version2 + ", expected 0.1"), { rule: "version" });
  }
  check2(h.getUint32(12, true) === 0, "unexpected flag");
  const u64 = (i) => h.getBigUint64(i, true);
  const start = u64(32);
  check2(u64(16) === 64n && 64n + u64(24) === start && start % 64n === 0n, "invalid JSON region");
  check2(start + u64(40) === BigInt(input.length) && !u64(48) && !u64(56), "invalid binary or trailer region");
  if (u64(24) > BigInt(limits.maxModelBytes)) throw limitError("maxModelBytes", "SCNG exceeds maxModelBytes");
  let end = Number(start);
  while (end > 64 && input[end - 1] === 32) end--;
  check2(Number(start) - end < 64 && end > 64 && input[end - 1] === 125, "bad JSON padding");
  const text2 = decodeText(input.subarray(64, end));
  check2(!text2.startsWith("\uFEFF"), "unexpected BOM");
  return { start: Number(start), text: text2 };
}
function encoding(input, part, use) {
  const { ref, length, offset } = part;
  check2(ref.decodedLength === use.length, "decoded length disagrees with array");
  check2(ref.endian === void 0 || ref.endian === "big" || ref.endian === "little", "invalid endian");
  check2(typeof ref.checksum === "string" && /^sha256:[0-9a-f]{64}$/.test(ref.checksum), "invalid checksum");
  check2(Array.isArray(ref.codecs), "missing codecs");
  if (ref.codecs.length) {
    const codec = ref.codecs[0];
    if (ref.codecs.length !== 1 || !object(codec) || codec.name !== "deflate" || Object.keys(codec).length !== 1) {
      throw new RenderError("E_UNSUPPORTED", "SCNG codec");
    }
    part.compressed = true;
  } else {
    check2(length === use.length, "uncompressed length mismatch");
    part.copy = use.width > 1 && (ref.endian === "big" || (input.byteOffset + offset) % use.width !== 0);
  }
}
function segments(model2, input, start, uses, limits) {
  const parts = [];
  walk(model2, (ref) => {
    if (!reference(ref)) return true;
    if (parts.length >= limits.maxChunks) throw limitError("maxChunks", "SCNG exceeds maxChunks");
    if (Object.hasOwn(ref, "grid")) throw new RenderError("E_UNSUPPORTED", "SCNG grid");
    const offset = count(ref.offset);
    const length = count(ref.length, 1);
    count(ref.decodedLength, 1);
    check2(offset % 64 === 0 && offset <= input.length - length, "chunk outside region or unaligned");
    parts.push({ ref, offset, length, use: uses.get(ref) });
    return true;
  });
  let end = start;
  let chargedBytes = input.length;
  let known = 0;
  for (const part of parts.sort((a, b) => a.offset - b.offset)) {
    const { offset, length, use } = part;
    check2(offset === end, "gap or overlap at offset " + end);
    end = align(offset + length);
    for (let i = offset + length; i < end; i++) check2(input[i] === 0, "invalid padding at offset " + i);
    if (!use) continue;
    known++;
    encoding(input, part, use);
    if (part.compressed || part.copy) chargedBytes += use.length;
    chargedBytes += (use.strings ?? 0) * 96;
    if (chargedBytes > limits.maxArrayBytes) memory();
  }
  check2(end === input.length && known === uses.size, "incomplete chunk coverage");
  return { parts, chargedBytes };
}
function inflate(stored, length) {
  try {
    const result = inflateSync(stored, { info: true, maxOutputLength: length });
    check2(result.engine.bytesWritten === stored.length && result.buffer.length === length, "deflate length mismatch");
    return result.buffer;
  } catch (error) {
    if (error instanceof RangeError) memory();
    throw new RenderError("E_INPUT", "SCNG invalid deflate stream");
  }
}
function swap(data, offset, width) {
  for (let i = offset, j = offset + width - 1; i < j; i++, j--) {
    const byte = data[i];
    data[i] = data[j];
    data[j] = byte;
  }
}
function decode(input, part, use) {
  const stored = input.subarray(part.offset, part.offset + part.length);
  let bytes = part.compressed ? inflate(stored, use.length) : stored;
  check2(part.ref.checksum === checksum(bytes), "checksum mismatch");
  const big = part.ref.endian === "big";
  if (part.copy) bytes = new Uint8Array(bytes);
  if (use.record) {
    for (let i = 0; i < bytes.length; i += use.record.stride) {
      for (const field of use.record.fields) {
        if (field.bool) check2(bytes[i + field.offset] <= 1, "invalid record boolean");
        if (big && field.width > 1) swap(bytes, i + field.offset, field.width);
      }
    }
  } else if (big && use.width > 1) {
    for (let i = 0; i < bytes.length; i += use.width) swap(bytes, i, use.width);
  }
  if (use.bool) check2(bytes.every((v) => v <= 1), "invalid boolean");
  if (use.maskBits && use.maskBits % 8) check2(bytes[bytes.length - 1] < 2 ** (use.maskBits % 8), "invalid mask tail");
  return bytes;
}
function checkStrings(bytes, data) {
  const offsets = view(bytes);
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let start = 0;
  check2(offsets.getUint32(0, true) === 0, "string offsets must start at zero");
  for (let i = 4; i < bytes.length; i += 4) {
    const end = offsets.getUint32(i, true);
    check2(start <= end && end <= data.length, "invalid string offset");
    try {
      decoder.decode(data.subarray(start, end));
    } catch {
      throw new RenderError("E_INPUT", "SCNG invalid string bytes");
    }
    start = end;
  }
  check2(start === data.length, "unused string bytes");
}
function readContainer(input, limits, scan2) {
  const { start, text: text2 } = header(input, limits);
  const { model: model2, uses } = scan2(text2);
  check2(object(model2), "expected a JSON object");
  const { parts, chargedBytes } = segments(model2, input, start, uses, limits);
  const chunks = /* @__PURE__ */ new Map();
  try {
    for (const part of parts) {
      if (part.use) chunks.set(part.ref, decode(input, part, part.use));
    }
    for (const [ref, use] of uses) {
      if (use.strings) checkStrings(chunks.get(ref), use.bytes ? chunks.get(use.bytes) : new Uint8Array());
    }
  } catch (error) {
    if (error instanceof RangeError) memory();
    throw error;
  }
  const deferred = /* @__PURE__ */ new Map();
  for (const part of parts) if (!part.use) deferred.set(part.ref, part);
  function digestChunk(ref, width, length) {
    const extent = deferred.get(ref);
    if (!extent || ![1, 2, 4, 8].includes(width) || length > limits.maxArrayBytes - chargedBytes || length % width !== 0) return void 0;
    const part = { ...extent };
    const use = { length, width };
    encoding(input, part, use);
    return decode(input, part, use);
  }
  return { model: model2, chunks, chargedBytes, digestChunk, binaryBytes: input.length - start };
}
function writeContainer(model2, chunks, limits, scan2) {
  if (chunks.size > limits.maxChunks) throw limitError("maxChunks", "SCNG exceeds maxChunks");
  let size = 0;
  for (const [ref, bytes] of chunks) {
    check2(object(ref) && bytes.length > 0, "empty chunk");
    size += align(bytes.length);
    if (size > limits.maxArrayBytes) memory();
    ref.offset = 0;
    ref.length = ref.decodedLength = bytes.length;
    ref.codecs = [];
    ref.checksum = checksum(bytes);
  }
  let start = 0;
  let text2;
  for (; ; ) {
    text2 = writeModelJson(model2);
    const padded = align(Buffer.byteLength(text2));
    if (padded > limits.maxModelBytes) throw limitError("maxModelBytes", "SCNG exceeds maxModelBytes");
    if (64 + padded === start) break;
    start = 64 + padded;
    if (start + size > limits.maxArrayBytes) memory();
    let offset = start;
    for (const [ref, bytes] of chunks) {
      ref.offset = offset;
      offset += align(bytes.length);
    }
  }
  let output;
  try {
    output = new Uint8Array(start + size);
  } catch (error) {
    if (error instanceof RangeError) memory();
    throw error;
  }
  output.set(magic);
  const h = view(output);
  h.setUint16(10, 1, true);
  h.setBigUint64(16, 64n, true);
  h.setBigUint64(24, BigInt(start - 64), true);
  h.setBigUint64(32, BigInt(start), true);
  h.setBigUint64(40, BigInt(size), true);
  output.fill(32, 64, start);
  new TextEncoder().encodeInto(text2, output.subarray(64, start));
  for (const [ref, bytes] of chunks) output.set(bytes, ref.offset);
  readContainer(output, limits, scan2);
  return output;
}
var identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const result = new Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 4; i++) result[col * 4 + row] += a[i * 4 + row] * b[col * 4 + i];
    if (!Number.isFinite(result[col * 4 + row])) invalid("non-finite placement");
  }
  return result;
}
function vector(value, fallback) {
  const values = list(value);
  if (values.length !== 2 && values.length !== 3 || !values.every(Number.isFinite)) invalid("invalid vector");
  return [Number(values[0]), Number(values[1]), Number(values[2] ?? fallback)];
}
function placement(use, definition, index) {
  const result = identity.slice();
  const point = vector(definition.basePoint ?? [0, 0], 0);
  for (let i = 0; i < 3; i++) result[i + 12] = -point[i];
  let matrix = result;
  for (const raw of list(use.transform, true)) {
    const step = fields(raw, ["type", "value"]);
    const m = identity.slice();
    if (step.type === "translate" || step.type === "scale") {
      const scale = step.type === "scale";
      const values = vector(step.value, scale ? 1 : 0);
      values.forEach((v, i) => {
        m[scale ? i * 5 : 12 + i] = v;
      });
    } else if (step.type === "rotate") {
      if (!Number.isFinite(step.value)) invalid("invalid angle");
      const angle = Number(step.value) % 360 * Math.PI / 180;
      m[0] = m[5] = Math.cos(angle);
      m[1] = Math.sin(angle);
      m[4] = -m[1];
    } else if (step.type === "matrix") {
      const entries = list(step.value);
      if (entries.length !== 16 || !entries.every(Number.isFinite)) invalid("invalid matrix");
      matrix = multiply(entries, matrix);
      continue;
    } else invalid("invalid transform");
    matrix = multiply(m, matrix);
  }
  for (const raw of list(use.repeat, true)) {
    const repeat = fields(raw, ["count", "step", "frame"]);
    const n = count(repeat.count, 1);
    const axis2 = ["x", "y", "z"].indexOf(text(repeat.frame));
    if (axis2 < 0 || !Number.isFinite(repeat.step)) invalid("invalid repeat step");
    matrix[12 + axis2] += index % n * Number(repeat.step);
    if (!Number.isFinite(matrix[12 + axis2])) invalid("non-finite repeat");
    index = Math.floor(index / n);
  }
  return matrix;
}
function repeats(use, cap) {
  let product = 1;
  for (const raw of list(use.repeat, true)) {
    const n = count(fields(raw).count, 1);
    if (n > cap / product) throw limitError("maxExpansion", "too many repeated placements");
    product *= n;
  }
  return product;
}
function children(node) {
  const result = (node.children ?? []).slice();
  for (const level of node.levels ?? []) result.push(level.node);
  if (node.type === "core:embed" && object(node.root)) result.push(node.root);
  return result;
}
function copyCost(definition, cap) {
  let bytes = 0;
  const inherited = /* @__PURE__ */ new Map();
  streamModelJson(definition, (token) => {
    bytes = Math.min(cap, bytes + Buffer.byteLength(token));
  }, false, (value) => {
    if (object(value)) {
      if (Object.hasOwn(value, "offset") && Object.hasOwn(value, "length") && Number.isSafeInteger(value.decodedLength)) {
        bytes = Math.min(cap, bytes + count(value.decodedLength));
      }
      if (typeof value.type === "string" && object(value.props)) for (const [name, prop] of Object.entries(value.props)) {
        if (object(prop) && prop.byUse === true) inherited.set(name, (inherited.get(name) ?? 0) + 1);
      }
    }
    return value;
  });
  return { bytes, inherited };
}
function checkExpansion(checked, flatten = false) {
  const { model: model2, definitions, limits } = checked;
  if (!definitions.size) return 0;
  const costs = /* @__PURE__ */ new Map();
  const copies = /* @__PURE__ */ new Map();
  const cap = limits.maxSourceBytes + 1;
  let remaining = limits.maxSourceBytes - (checked.contentBytes ?? 0);
  const active = /* @__PURE__ */ new Set();
  const stack = [{ node: model2.root, leave: false }];
  while (stack.length) {
    const { node, leave } = stack.pop();
    if (costs.has(node)) continue;
    const target = definitions.get(node);
    const nested = children(node);
    if (!leave) {
      if (active.has(node)) invalid("cyclic use");
      active.add(node);
      stack.push({ node, leave: true });
      if (target) stack.push({ node: target, leave: false });
      for (const child of nested) {
        if (flatten && checked.kinds?.get(child)?.definition) continue;
        stack.push({ node: child, leave: false });
      }
      continue;
    }
    active.delete(node);
    const cost = { count: 0, depth: 0, flat: 1, bytes: 0, embeds: node.type === "core:embed" ? 1 : 0 };
    for (const child of nested) {
      if (checked.kinds?.get(child)?.definition) continue;
      const sub = costs.get(child);
      cost.count = Math.min(limits.maxExpansion + 1, cost.count + sub.count);
      cost.depth = Math.max(cost.depth, sub.depth);
      cost.bytes = Math.min(cap, cost.bytes + sub.bytes);
      cost.embeds = Math.min(limits.maxEmbeds + 1, cost.embeds + sub.embeds);
      cost.flat = Math.min(limits.maxModelElements + 1, cost.flat + sub.flat);
    }
    if (target) {
      const sub = costs.get(target);
      const n = repeats(node, limits.maxExpansion);
      placement(node, target, n - 1);
      cost.count = Math.min(limits.maxExpansion + 1, n * (sub.count + 1));
      cost.depth = sub.depth + 1;
      cost.flat = Math.min(limits.maxModelElements + 1, n * sub.flat);
      cost.embeds = Math.min(limits.maxEmbeds + 1, n * sub.embeds);
      if (flatten) {
        let copy = copies.get(target);
        if (!copy) {
          copy = copyCost(target, cap);
          remaining -= copy.bytes;
          if (remaining < 0) throw limitError("maxSourceBytes", "placed content too large");
          copies.set(target, copy);
        }
        let bytes = copy.bytes + sub.bytes;
        for (const [key, times] of copy.inherited) {
          const value = node.props?.[key];
          if (value !== void 0) streamModelJson(value, (token) => {
            bytes += times * Buffer.byteLength(token);
          });
        }
        cost.bytes = Math.min(cap, n * bytes);
      }
    }
    if (cost.depth > limits.maxUseDepth) throw limitError("maxUseDepth", "placement depth exceeded");
    costs.set(node, cost);
  }
  const root = costs.get(model2.root);
  if (root.count > limits.maxExpansion) throw limitError("maxExpansion", "too many placements");
  if (flatten && root.bytes + (checked.contentBytes ?? 0) > limits.maxSourceBytes) throw limitError("maxSourceBytes", "placed content too large");
  if (flatten && root.embeds > limits.maxEmbeds) throw limitError("maxEmbeds", "too many placed embeds");
  return root.flat;
}
var header2 = ["scieng", "vocabularies", "source", "positionEncoding", "root", "request", "losses"];
var common = ["type", "id", "key", "props", "children", "ends", "levels", "from", "data", "derived", "position"];
var extras = {
  "core:embed": header2,
  "core:use": ["transform", "repeat"],
  "core:table": ["recordChunks"]
};
function version(v, item, current = "0.1") {
  if (!validVersion(v.version) || !validVersion(v.minVersion)) invalid("invalid version", "version");
  const [a, b] = v.version.split(".").map(Number);
  const [c, d] = v.minVersion.split(".").map(Number);
  if (c > a || c === a && d > b) invalid("minimum version exceeds version", "period");
  if (a === 0 && v.minVersion !== v.version) invalid("first-period minimum differs from version", "period");
  if (v.version !== current) unsupported(item + " version " + v.version + ", expected " + current, "version");
  for (const feature of list(v.mustUnderstand, true)) {
    if (text(feature) !== "core:tick.unit") unsupported("unknown required feature", "feature");
  }
}
function binding(name, scope) {
  const colon = name.indexOf(":");
  const prefix = name.slice(0, colon);
  if (colon < 1 || !scope.bindings.has(prefix)) invalid("undeclared vocabulary prefix");
  return [scope.bindings.get(prefix), name.slice(colon + 1)];
}
function makeScope(doc, registry, limits, parent) {
  const scieng = fields(doc.scieng);
  version(scieng, "core");
  const entries = doc.vocabularies === void 0 ? [] : Object.entries(fields(doc.vocabularies));
  if (entries.length > limits.maxVocabularies) throw limitError("maxVocabularies", "too many vocabularies");
  const bindings = /* @__PURE__ */ new Map([["core", CORE]]);
  let units;
  for (const [prefix, raw] of entries) {
    if (!validPrefix(prefix) || prefix === "core") invalid("invalid vocabulary prefix", "invalid-prefix");
    const v = fields(raw);
    const id = text(v.id);
    if (!/^[!-~]{1,256}$/.test(id) || id === "core" || own(BASE, prefix) && prefix !== id || typeof v.required !== "boolean" || !validVersion(v.version) || !validVersion(v.minVersion)) invalid("invalid vocabulary binding");
    const def = own(BASE, id) ?? own(registry, id);
    if (!def && v.required) unsupported("unknown required vocabulary");
    if (def) version(v, def.name, def.version);
    const table = def === BASE.unit ? UNITS : def?.units;
    if (table) {
      if (units && units !== table) invalid("ambiguous unit table");
      units = table;
    }
    bindings.set(prefix, def);
  }
  if (!parent) fields(doc, header2);
  fields(scieng, ["version", "minVersion", "mustUnderstand"]);
  for (const [, raw] of entries) fields(raw, ["id", "version", "minVersion", "required", "mustUnderstand"]);
  if (doc.positionEncoding !== void 0 && !["utf8", "utf16", "bytes"].includes(text(doc.positionEncoding))) invalid("position encoding");
  if (doc.source !== void 0 || parent) {
    const src = fields(doc.source, parent ? ["type", "bytes", "text", "range"] : ["type", "bytes"]);
    text(src.type);
    const length = count(src.bytes);
    if (src.text !== void 0 && (src.range !== void 0 || Buffer.byteLength(text(src.text)) !== length)) invalid("embedded source size");
    if (src.range !== void 0) {
      const range = list(src.range);
      if (!parent || range.length !== 2 || count(range[1]) - count(range[0]) !== length || count(range[1]) > count(fields(parent.doc.source).bytes)) invalid("invalid source range");
    }
  }
  if (fields(doc.root).type === "core:embed") invalid("root embed");
  return { doc, parent, ids: /* @__PURE__ */ new Map(), views: /* @__PURE__ */ new Set(), bindings, units };
}
function position(value) {
  const p = fields(value, ["start", "end"]);
  for (const point of p.end === void 0 ? [p.start] : [p.start, p.end]) {
    const part = fields(point, ["line", "column", "offset"]);
    count(part.line, 1);
    if (part.column !== void 0) count(part.column, 1);
    if (part.offset !== void 0) count(part.offset);
  }
}
function resolve(entry, ref) {
  let scope = entry.scope;
  let id = ref;
  if (object(ref)) {
    fields(ref, ["up", "id"]);
    for (let steps = count(ref.up, 1); steps; steps--) scope = scope.parent ?? invalid("reference leaves the document");
    id = ref.id;
  }
  if (!validId(id)) invalid("invalid reference", "invalid-ref");
  const target = scope.ids.get(id);
  if (!target || (scope === entry.scope ? target.level !== entry.level : target.level !== scope.doc)) invalid("missing or cross-level target", "missing-reference");
  return target;
}
function checkValue(value, spec, axes, limits, binary, scope) {
  if (!spec) invalid("undeclared property", "closed-property");
  for (const branch of spec.split("|")) {
    const [type, tag] = branch.split(":");
    if (type === "text" && typeof value === "string" || type === "number" && Number.isFinite(value) || type === "int" && Number.isSafeInteger(value) || type === "bool" && typeof value === "boolean") return;
    if (type === "texts" && Array.isArray(value) && value.every((v) => typeof v === "string")) return;
    if (type === "ref" && (typeof value === "string" || object(value))) return;
    if (!object(value)) continue;
    if (type === "chunk" && binary) return;
    if (type === "tick") return checkTick(value, scope.units);
    if (type === "opaque" && typeof value.language === "string" && typeof value.text === "string") {
      fields(value, ["language", "text"]);
      return;
    }
    if (type === "quantity" && typeof value.unit === "string" && Number.isFinite(value.value)) {
      fields(value, ["value", "unit"]);
      if (!scope.units?.has(value.unit) || tag && value.unit !== tag) invalid("unexpected unit", "unit-override");
      return;
    }
    if (type === "array" && value.dtype !== void 0 && (!tag || value.dtype === tag)) {
      if (value.unit !== void 0 && !scope.units) invalid("missing unit vocabulary");
      return checkArray(value, axes, limits, binary, scope.units);
    }
  }
  invalid("property type mismatch", "property-type");
}
function checkLinks(entry, checked, warn) {
  const { node, kind, type, scope } = entry;
  for (const level of node.levels ?? []) {
    if (level.view !== void 0 && !scope.views.has(level.view)) {
      const target = scope.ids.get(level.view);
      if (!target) invalid("missing root view", "missing-view");
      if (target.type !== "core:view") invalid("target is not a view", "non-view-target");
      invalid("view is not a direct child of the root", "nested-view");
    }
  }
  const roles = kind?.relation?.roles;
  if (roles && node.ends === void 0) invalid("missing ends", "missing-ends");
  if (!roles && node.ends !== void 0) invalid("unexpected ends");
  const counts = /* @__PURE__ */ new Map();
  const ends = list(node.ends, true);
  if (ends.length > checked.limits.maxEnds) throw limitError("maxEnds", "too many relation ends");
  for (const raw of ends) {
    const end = fields(raw, ["ref", "role", "port", "props", "path"]);
    if (!validFixedName(end.role) || !roles?.includes(end.role)) invalid("unknown end role", "invalid-role");
    counts.set(end.role, (counts.get(end.role) ?? 0) + 1);
    const target = resolve(entry, end.ref);
    if (end.port !== void 0) {
      text(end.port);
      if (!target.kind?.portNames) invalid("port names not declared");
    }
    if (end.props !== void 0) fields(end.props);
    const path = list(end.path, true);
    if (path.length > checked.limits.maxUseDepth) throw limitError("maxUseDepth", "end path too long");
    let next = target;
    for (let i = path.length - 1; i >= 0; --i) {
      if (!validId(path[i])) invalid("invalid path id", "invalid-id");
      const hop = resolve(entry, path[i]);
      const destination = hop.type === "core:use" ? hop.node.ends?.[0]?.ref : ["typing", "inherits"].filter((key) => hop.kind?.props[key] === "ref").map((key) => hop.node.props?.[key]).find((value) => value !== void 0 && resolve(hop, value).node === next.owner);
      if (!next.owner || resolve(hop, destination).node !== next.owner) invalid("path does not enter the target definition");
      next = hop;
    }
    if (target.opaque) {
      if (type === "core:use") invalid("opaque definition");
      warn("a relation ends in opaque data");
    } else if (type === "core:use") {
      if (!target.kind?.definition) invalid("target is not a definition");
      checked.definitions.set(node, target.node);
    } else if (type === "graph:edge" && target.type !== "graph:node") invalid("edge target is not a node");
    else if (type === "chem:bond" && target.type !== "chem:atom") invalid("bond target is not an atom");
  }
  if (type === "core:use" && ends.length !== 1) invalid("one definition is required");
  if (type === "graph:edge" && (counts.get("tail") !== 1 || counts.get("head") !== 1)) invalid("invalid edge roles");
  if (type === "chem:bond" && ends.length !== 2) invalid("invalid bond arity");
  for (const [key, prop] of Object.entries(node.props ?? {})) {
    if (own(kind?.props, key) === "ref" && resolve(entry, prop).opaque) invalid("reference into opaque data");
  }
  if (node.from !== void 0) {
    const links = list(node.from);
    if (entry.level === scope.doc || !links.length) invalid("invalid lowering link");
    if (links.length > 16) throw limitError("maxFromLinks", "too many source links");
    for (const link of links) {
      const source = fields(link, ["id", "position"]);
      if (!validId(source.id)) invalid("invalid source link", "invalid-id");
      if (source.position !== void 0) position(source.position);
      const higher = scope.ids.get(source.id);
      if (!higher) warn("unresolved source link");
      else if (higher.level === entry.level) invalid("source link on the same level");
    }
  }
}
function losses(scope, warn) {
  for (const item of list(scope.doc.losses, true)) {
    const loss = fields(item, ["code", "kind", "stage", "level", "detail", "count", "path", "position"]);
    if (!["loss", "refusal", "approximation"].includes(text(loss.kind)) || !["read", "lower"].includes(text(loss.stage))) invalid("invalid loss");
    binding(text(loss.code), scope);
    count(loss.count, 1);
    if (loss.detail === void 0 || loss.stage === "lower" !== (loss.level !== void 0)) invalid("incomplete loss");
    if (loss.level !== void 0) {
      if (!validId(loss.level)) invalid("invalid loss level id", "invalid-id");
      const target = scope.ids.get(loss.level);
      if (!target) invalid("missing loss level", "missing-loss-level");
      if (target.level.node !== target.node) invalid("loss target is not a level", "non-level-target");
    }
    if (loss.position !== void 0) position(loss.position);
    if (loss.path !== void 0) {
      const path = fields(loss.path, ["id", "pointer"]);
      if (Object.keys(path).length !== 1) invalid("ambiguous loss target");
      if (path.id !== void 0) {
        if (!validId(path.id)) invalid("invalid loss path id", "invalid-id");
        if (!scope.ids.has(path.id)) warn("unresolved loss id");
      } else {
        const pointer = text(path.pointer);
        if (pointer === "") continue;
        if (!pointer.startsWith("/") || /~(?![01])/.test(pointer)) invalid("invalid loss pointer");
        let current = scope.doc;
        for (const segment of pointer.slice(1).split("/")) {
          const key = segment.replace(/~1/g, "/").replace(/~0/g, "~");
          if (!object(current) && !Array.isArray(current) || !Object.hasOwn(current, key)) {
            warn("unresolved loss pointer");
            break;
          }
          current = current[key];
        }
      }
    }
  }
}
function contentBytes(value) {
  if (typeof value === "string") return Buffer.byteLength(value);
  if (!object(value)) return 0;
  let bytes = typeof value.unitText === "string" ? Buffer.byteLength(value.unitText) : 0;
  if (typeof value.text === "string") bytes += Buffer.byteLength(value.text);
  if (value.dtype === "string") {
    if (Array.isArray(value.values)) for (const s of value.values) bytes += Buffer.byteLength(text(s));
    if (object(value.chunks) && object(value.chunks.bytes)) bytes += count(value.chunks.bytes.decodedLength);
  }
  return bytes;
}
function validate(raw, limits, registry, binary) {
  const doc = fields(raw);
  const root = makeScope(doc, registry, limits);
  const checked = { registry, model: doc, definitions: /* @__PURE__ */ new Map(), kinds: /* @__PURE__ */ new Map(), warnings: [], limits };
  const scopes = [root];
  const opaque = /* @__PURE__ */ new WeakSet();
  const entries = [];
  const visits = [{ value: doc.root, scope: root, depth: 1, level: doc, embeds: 0 }];
  let embeds = 0, sourceBytes = 0, omitted = 0;
  const warn = (message) => {
    if (checked.warnings.length < limits.maxWarnings) checked.warnings.push(message);
    else omitted++;
  };
  while (visits.length) {
    const visit = visits.pop();
    const { scope, level, depth } = visit;
    if (entries.length >= limits.maxModelElements) throw limitError("maxModelElements", "too many elements");
    if (depth > limits.maxModelDepth) throw limitError("maxModelDepth", "model too deep");
    const node = fields(visit.value);
    const [vocab, local] = binding(text(node.type), scope);
    if (!validFixedName(local)) invalid("invalid kind name", "invalid-kind");
    const kind = own(vocab?.kinds, local);
    const type = vocab ? vocab.name + ":" + local : node.type;
    const isOpaque = !!visit.opaque || !vocab;
    const entry = { scope, level, node, kind, type, owner: visit.owner, opaque: isOpaque };
    entries.push(entry);
    if (node.id !== void 0) {
      if (!validId(node.id)) invalid("invalid id", validFixedName(node.id) ? "id-grammar" : "invalid-id");
      if (node.id === "#root" && node !== scope.doc.root) invalid("root id on a child", "root-only");
      if (scope.ids.has(node.id)) invalid("duplicate or invalid id", "duplicate-id");
      scope.ids.set(node.id, entry);
      if (type === "core:view" && visit.parent?.node === scope.doc.root) scope.views.add(node.id);
    }
    const children2 = list(node.children, true);
    const axes = axisScope(children2, visit.axes, limits);
    if (node.key !== void 0) sourceBytes += Buffer.byteLength(text(node.key));
    if (isOpaque) opaque.add(node);
    else {
      if (!kind) invalid("unknown kind");
      checked.kinds.set(node, kind);
      fields(node, [...common, ...own(extras, type) ?? [], ...kind.definition ? ["basePoint"] : []]);
      if (visit.parent && !visit.parent.kind?.children?.includes(type) && !["core:axis", "core:view", "core:comment", "core:error", "core:unlowered", "core:opaque"].includes(type)) invalid("child kind not permitted");
      if (type === "core:opaque") {
        const props = fields(node.props);
        if (props.mediaType === void 0 === (props.inputType === void 0) || props.chunk === void 0 === (props.text === void 0)) invalid("ambiguous opaque content");
      }
      if (node.position !== void 0) position(node.position);
      if (type === "core:axis") checkAxis(fields(node.props), limits, scope.units);
      if (!binary && type === "core:table" && node.recordChunks !== void 0) invalid("record chunks need a container");
      if (type === "core:table" || type === "data:table") checkTable(node.props, children2);
      if (node.props !== void 0) for (const [key, value] of Object.entries(fields(node.props))) {
        if (!validFixedName(key)) invalid("invalid property name", "invalid-property");
        const spec = own(kind.props, key);
        if (visit.owner && kind.byUse?.includes(key) && object(value) && value.byUse === true) {
          fields(value, ["byUse"]);
        } else checkValue(value, spec, axes, limits, binary, scope);
        if (type === "unit:frame" && !scope.units?.has(text(value))) invalid("unknown frame unit");
        if (spec !== "ref" && !(type === "core:opaque" && key !== "text")) sourceBytes += contentBytes(value);
      }
      if (node.data !== void 0) for (const [key, value] of Object.entries(fields(node.data))) {
        const [def, name] = binding(key, scope);
        if (!(def?.open ? validOpenName(name) : validFixedName(name))) invalid("invalid data name", def?.open ? "open-key" : "invalid-data");
        if (def) checkValue(value, own(def.data, name) ?? def.open, axes, limits, binary, scope);
        if (def?.open) sourceBytes += Buffer.byteLength(name);
        sourceBytes += contentBytes(value);
      }
      if (node.derived !== void 0 && node.derived !== true) {
        for (const name of list(node.derived)) if (!Object.hasOwn(node.props ?? {}, text(name))) invalid("unknown derived field");
      }
      if (type === "core:embed") {
        if (++embeds > limits.maxEmbeds) throw limitError("maxEmbeds", "too many embeds");
        if (visit.embeds >= limits.maxEmbedDepth) throw limitError("maxEmbedDepth", "embedded document too deep");
        const nested = makeScope(node, registry, limits, scope);
        if (object(node.source) && typeof node.source.text === "string") sourceBytes += Buffer.byteLength(node.source.text);
        scopes.push(nested);
        visits.push({ value: node.root, level: node, scope: nested, depth: 1, embeds: visit.embeds + 1 });
      }
    }
    if (sourceBytes > limits.maxSourceBytes) throw limitError("maxSourceBytes", "model source too large");
    for (const child of children2) visits.push({ value: child, scope, level, depth: depth + 1, parent: entry, owner: kind?.definition ? node : visit.owner, axes, embeds: visit.embeds, opaque: isOpaque });
    let previous = -1;
    const earlier = /* @__PURE__ */ new Set();
    for (const rawLevel of list(node.levels, true)) {
      if (level !== scope.doc) invalid("nested levels");
      const l = fields(rawLevel, ["name", "node", "origin", "digest", "options", "view", "input"]);
      const name = text(l.name);
      const rank = ["meaning", "layout", "drawing"].indexOf(name);
      if (rank < 0 || rank < previous || rank === 2 && (node !== scope.doc.root || rank === previous)) invalid("level name or placement", "invalid-level");
      previous = rank;
      if (l.view !== void 0 && !validId(l.view)) invalid("invalid level view id", "invalid-id");
      if (l.input !== void 0) {
        if (!validId(l.input)) invalid("invalid lowering input id", "invalid-id");
        if (l.origin !== "lowering" || !earlier.has(l.input)) invalid("invalid lowering input");
      }
      if (l.origin === "lowering" && object(l.node) && validId(l.node.id)) earlier.add(l.node.id);
      if (l.origin === "source") {
        if (!kind?.sourceLevels?.includes(name)) invalid("undeclared source level");
      } else if (l.origin !== "lowering") invalid("unknown level origin", "level-origin");
      else if (typeof l.digest !== "string" || !/^sha256:[a-f0-9]{64}$/.test(l.digest)) invalid("invalid lowering digest");
      visits.push({ value: l.node, level: l, scope, depth: depth + 1, embeds: visit.embeds, opaque: isOpaque });
    }
  }
  for (const entry of entries) if (!entry.opaque) checkLinks(entry, checked, warn);
  for (const scope of scopes) {
    if (scope.doc.request !== void 0) for (const [key, value] of Object.entries(fields(scope.doc.request))) {
      const [def, name] = binding(key, scope);
      if (!validFixedName(name) || /^(?:max[A-Z]|allowNetwork|timeoutMs|browser|assetsUrl|cacheDir)/.test(name)) invalid("unsafe request key", "invalid-request");
      const axes = axisScope([], void 0, limits);
      checkValue(value, own(def?.request, name), axes, limits, binary, scope);
    }
    losses(scope, warn);
  }
  if (omitted) checked.warnings.push("and " + omitted + " more");
  checked.contentBytes = sourceBytes;
  checkExpansion(checked);
  return { checked, opaque };
}
function readModel(input, overrides, registry = {}) {
  const limits = modelLimits(overrides);
  return validate(parseModelJson(input, limits), limits, registry, false).checked;
}
function scanContainer(text2, limits, registry) {
  const { checked, opaque } = validate(parseModelJson(text2, limits), limits, registry, true);
  const uses = collectChunkUses(checked.model, limits, (value) => opaque.has(value));
  return { model: checked.model, uses, checked };
}
function packInlineModel(model2) {
  const limits = modelLimits();
  return writeContainer(model2, /* @__PURE__ */ new Map(), limits, (text2) => scanContainer(text2, limits, {}));
}
function readModelContainer(input, overrides, registry = {}) {
  const limits = modelLimits(overrides);
  let result;
  const decoded = readContainer(input, limits, (text2) => {
    const scanned = scanContainer(text2, limits, registry);
    result = scanned.checked;
    return scanned;
  });
  return { ...result, ...decoded };
}
var MODEL_FILE_FORMATS = Object.freeze({
  scng: Object.freeze({ extension: ".scng", mime: "application/vnd.scieng.model", binary: true }),
  model: Object.freeze({ extension: ".scng.json", mime: "application/vnd.scieng.model+json", binary: false })
});
function descriptor(format) {
  if (format !== "model" && format !== "scng") throw new RenderError("E_UNSUPPORTED", "unknown model file format");
  return MODEL_FILE_FORMATS[format];
}
function basename(path) {
  return path.slice(Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1);
}
function modelFormatFromPath(path) {
  const name = basename(path).toLowerCase();
  for (const format of ["model", "scng"]) {
    const { extension } = MODEL_FILE_FORMATS[format];
    if (name.length > extension.length && name.endsWith(extension)) return format;
  }
  return void 0;
}
function modelFileName(path, format = "scng") {
  if (!basename(path)) throw new RenderError("E_INPUT", "expected a file name");
  const current = modelFormatFromPath(path);
  const stem = current ? path.slice(0, -MODEL_FILE_FORMATS[current].extension.length) : path;
  return stem + descriptor(format).extension;
}
function readModelFile(path, source) {
  const format = modelFormatFromPath(path);
  if (!format) throw new RenderError("E_UNSUPPORTED", "expected a .scng or .scng.json file");
  if (format === "scng") {
    if (!(source instanceof Uint8Array)) throw new RenderError("E_INPUT", ".scng requires binary input");
    const { model: model3, warnings: warnings2, chunks, binaryBytes } = readModelContainer(source);
    return { format, model: model3, warnings: warnings2, chunks, binaryBytes };
  }
  const { model: model2, warnings } = readModel(source);
  return { format, model: model2, warnings, chunks: /* @__PURE__ */ new Map(), binaryBytes: 0 };
}
function convertModelFile(path, source, format = "scng") {
  const { mime } = descriptor(format);
  const input = readModelFile(path, source);
  let bytes;
  if (input.format === format) {
    bytes = typeof source === "string" ? new TextEncoder().encode(source) : new Uint8Array(source);
  } else if (format === "scng") {
    bytes = packInlineModel(input.model);
  } else {
    if (input.binaryBytes !== 0) {
      throw new RenderError("E_UNSUPPORTED", "binary model data cannot be saved as .scng.json");
    }
    const text2 = writeModelJson(input.model);
    readModel(text2);
    bytes = new TextEncoder().encode(text2);
  }
  return { format, bytes, mime, warnings: input.warnings };
}

export {
  modelFormatFromPath,
  modelFileName,
  convertModelFile
};
