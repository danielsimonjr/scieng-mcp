import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  STRUCTURE_VERSION
} from "./chunk-SJ36Y2OS.mjs";
import {
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  sanitizeSvg,
  xmlSafe
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/graph/dot-nesting.js
var DOT_MAX_NESTING = 100;
var DOT_MAX_RECORD_NESTING = 1e3;
var MODEL_DOT_MAX_NESTING = 128;
var SOURCE_LIMITS = {
  bound: DOT_MAX_NESTING,
  error: (record, line, column) => record ? nestingError("DOT record label", line, column, DOT_MAX_RECORD_NESTING) : nestingError("DOT source", line, column, DOT_MAX_NESTING)
};
var MODEL_LIMITS = {
  bound: MODEL_DOT_MAX_NESTING,
  error: () => nestingError("drawing", void 0, void 0, MODEL_DOT_MAX_NESTING)
};
var Position = class {
  index = 0;
  line = 1;
  /** The index of the first character of the line. */
  lineStart = 0;
  text;
  constructor(text) {
    this.text = text;
  }
  /** Moves forward to an index, and counts each line feed on the way. */
  moveTo(index) {
    const end = Math.min(index, this.text.length);
    for (; this.index < end; this.index++) {
      if (this.text[this.index] === "\n") {
        this.line++;
        this.lineStart = this.index + 1;
      }
    }
  }
  /** The column of the position, one-based, in UTF-16 code units. */
  column() {
    return this.index - this.lineStart + 1;
  }
};
function after(text, mark, from, end) {
  for (let i = from; i + mark.length <= end; i++)
    if (text.startsWith(mark, i))
      return i + mark.length;
  return end;
}
function htmlEnd(text, start) {
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "<")
      depth++;
    else if (text[i] === ">" && --depth === 0)
      return i + 1;
  }
  return text.length;
}
function tagEnd(text, from, end) {
  for (let i = from; i < end; i++) {
    const c = text[i];
    if (c === ">")
      return i + 1;
    if (c === '"' || c === "'") {
      const quote = text.indexOf(c, i + 1);
      if (quote === -1)
        return end;
      i = quote;
    }
  }
  return end;
}
function recordLevels(text, at, from, end, level, limits) {
  let depth = level;
  for (let i = from; i < end; i++) {
    const c = text[i];
    if (c === "\\") {
      i++;
    } else if (c === "{") {
      if (++depth > DOT_MAX_RECORD_NESTING) {
        at.moveTo(i);
        throw limits.error(true, at.line, at.column());
      }
    } else if (c === "}" && depth > 0) {
      depth--;
    }
  }
  return depth;
}
function scanHtml(text, at, base, level, limits) {
  const end = htmlEnd(text, at.index);
  const record = recordLevels(text, at, at.index + 1, end - 1, level, limits);
  let depth = 0;
  let i = at.index + 1;
  while (i < end) {
    if (text[i] !== "<") {
      i++;
    } else if (text.startsWith("<!--", i)) {
      i = after(text, "-->", i + 4, end);
    } else if (text.startsWith("<![CDATA[", i)) {
      i = after(text, "]]>", i + 9, end);
    } else if (text.startsWith("<?", i)) {
      i = after(text, "?>", i + 2, end);
    } else if (text[i + 1] === "!") {
      i = after(text, ">", i + 2, end);
    } else if (text[i + 1] === "/") {
      if (depth > 0)
        depth--;
      i = after(text, ">", i + 2, end);
    } else {
      const close = tagEnd(text, i + 1, end);
      if (text[close - 2] !== "/") {
        depth++;
        if (base + depth > limits.bound) {
          at.moveTo(i);
          throw limits.error(false, at.line, at.column());
        }
      }
      i = close;
    }
  }
  at.moveTo(end);
  return record;
}
function scanQuoted(text, at, level, limits) {
  let i = at.index + 1;
  while (i < text.length && text[i] !== '"')
    i += text[i] === "\\" ? 2 : 1;
  const depth = recordLevels(text, at, at.index + 1, i, level, limits);
  at.moveTo(i + 1);
  return depth;
}
var isBlank = (c) => c === " " || c === "	" || c === "\n" || c === "\r" || c === "\f" || c === "\v" || c === "\uFEFF";
function scanDotNesting(text) {
  scan(text, SOURCE_LIMITS);
}
function scanModelDotNesting(text) {
  scan(text, MODEL_LIMITS);
}
function scan(text, limits) {
  const at = new Position(text);
  let braces = 0;
  let carry = 0;
  let afterString = false;
  let joined = false;
  while (at.index < text.length) {
    const c = text[at.index];
    const next = text[at.index + 1];
    if (c === '"') {
      carry = scanQuoted(text, at, joined ? carry : 0, limits);
      afterString = true;
      joined = false;
    } else if (c === "<") {
      carry = scanHtml(text, at, Math.max(0, braces - 1), joined ? carry : 0, limits);
      afterString = true;
      joined = false;
    } else if (c === "#" || c === "/" && next === "/") {
      const feed = text.indexOf("\n", at.index);
      at.moveTo(feed === -1 ? text.length : feed);
    } else if (c === "/" && next === "*") {
      const close = text.indexOf("*/", at.index + 2);
      at.moveTo(close === -1 ? text.length : close + 2);
    } else if (isBlank(c)) {
      at.moveTo(at.index + 1);
    } else if (c === "+" && afterString) {
      joined = true;
      afterString = false;
      at.moveTo(at.index + 1);
    } else {
      afterString = false;
      joined = false;
      if (c === "{") {
        braces++;
        if (braces - 1 > limits.bound)
          throw limits.error(false, at.line, at.column());
      } else if (c === "}" && braces > 0) {
        braces--;
      }
      at.moveTo(at.index + 1);
    }
  }
}

// node_modules/@danielsimonjr/sciengjs/dist/graph/image.js
var EXTERNAL_KEYS = ["image", "stylesheet"];
var FONT_KEYS = ["fontname", "labelfontname"];
var FONT_NAME = /^[\p{L}\p{N} ,._+-]*$/u;
var FACE_ATTRIBUTE = /\bFACE\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
function decodeHtmlLabel(text) {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (_all, ref) => {
    if (ref[0] === "#") {
      const cp = ref[1] === "x" || ref[1] === "X" ? Number.parseInt(ref.slice(2), 16) : Number.parseInt(ref.slice(1), 10);
      return cp > 1114111 ? "\uFFFD" : String.fromCodePoint(cp);
    }
    return { quot: '"', amp: "&", lt: "<", gt: ">", apos: "'" }[ref.toLowerCase()] ?? "&";
  });
}
function isSpace(c) {
  return c === " " || c === "	" || c === "\r" || c === "\n" || c === "\f" || c === "\v";
}
function isWordChar(c) {
  return c >= "a" && c <= "z" || c >= "A" && c <= "Z" || c >= "0" && c <= "9" || c === "." || c === "_" || c >= "\x80";
}
function tokenize(source) {
  const tokens = [];
  const len = source.length;
  let i = 0;
  while (i < len) {
    const c = source[i];
    if (isSpace(c)) {
      i++;
      continue;
    }
    if (c === "/" && source[i + 1] === "/") {
      i += 2;
      while (i < len && source[i] !== "\n") {
        i++;
      }
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      i += 2;
      while (i < len && !(source[i] === "*" && source[i + 1] === "/")) {
        i++;
      }
      if (i < len) {
        i += 2;
      }
      continue;
    }
    if (c === "#") {
      while (i < len && source[i] !== "\n") {
        i++;
      }
      continue;
    }
    if (c === '"') {
      const start = i;
      i++;
      let text = "";
      while (i < len) {
        const ch = source[i];
        if (ch === "\\" && i + 1 < len) {
          text += source[i + 1];
          i += 2;
          continue;
        }
        if (ch === '"') {
          i++;
          break;
        }
        text += ch;
        i++;
      }
      tokens.push({ kind: "string", text, start, end: i });
      continue;
    }
    if (c === "<") {
      const start = i;
      i++;
      let text = "";
      let depth = 1;
      while (i < len && depth > 0) {
        const ch = source[i];
        if (ch === "<") {
          depth++;
        } else if (ch === ">") {
          depth--;
          if (depth === 0) {
            i++;
            break;
          }
        }
        text += ch;
        i++;
      }
      tokens.push({ kind: "html", text, start, end: i });
      continue;
    }
    if (isWordChar(c)) {
      const start = i;
      let text = "";
      while (i < len && isWordChar(source[i])) {
        text += source[i];
        i++;
      }
      tokens.push({ kind: "ident", text, start, end: i });
      continue;
    }
    tokens.push({ kind: "char", text: c, start: i, end: i + 1 });
    i++;
  }
  return joinConcatenations(tokens);
}
function joinConcatenations(tokens) {
  const joined = [];
  for (const token of tokens) {
    const last = joined[joined.length - 1];
    const prior = joined[joined.length - 2];
    if (token.kind === "string" && last?.kind === "char" && last.text === "+" && prior?.kind === "string") {
      joined.length -= 2;
      joined.push({ kind: "string", text: prior.text + token.text, start: prior.start, end: token.end });
      continue;
    }
    joined.push(token);
  }
  return joined;
}
function skipTrivia(source, from) {
  const len = source.length;
  let j = from;
  while (j < len) {
    const c = source[j];
    if (isSpace(c)) {
      j++;
      continue;
    }
    if (c === "/" && source[j + 1] === "/") {
      j += 2;
      while (j < len && source[j] !== "\n") {
        j++;
      }
      continue;
    }
    if (c === "/" && source[j + 1] === "*") {
      j += 2;
      while (j < len && !(source[j] === "*" && source[j + 1] === "/")) {
        j++;
      }
      if (j < len) {
        j += 2;
      }
      continue;
    }
    break;
  }
  return j;
}
var LineCounter = class {
  index = 0;
  line = 1;
  source;
  constructor(source) {
    this.source = source;
  }
  /** The line of an index. The indexes of the calls must not decrease. */
  at(index) {
    for (; this.index < index; this.index++) {
      if (this.source[this.index] === "\n") {
        this.line++;
      }
    }
    return this.line;
  }
};
function stripImageAttributes(source) {
  const tokens = tokenize(source);
  const ranges = [];
  const lines = new LineCounter(source);
  for (let i = 0; i < tokens.length; i++) {
    const key = tokens[i];
    if (key.kind === "html") {
      for (const m of key.text.matchAll(FACE_ATTRIBUTE)) {
        const face = decodeHtmlLabel(m[1] ?? m[2] ?? "");
        if (!FONT_NAME.test(face)) {
          const start = key.start + 1 + m.index;
          ranges.push({ start, end: start + m[0].length, key: "FACE", line: lines.at(start), file: face });
        }
      }
      continue;
    }
    const isWordKey = key.kind === "ident" || key.kind === "string";
    const isExternal = isWordKey && EXTERNAL_KEYS.includes(key.text);
    const isFont = isWordKey && FONT_KEYS.includes(key.text);
    if (!isExternal && !isFont) {
      continue;
    }
    const eq = tokens[i + 1];
    if (!eq || eq.kind !== "char" || eq.text !== "=") {
      continue;
    }
    const value = tokens[i + 2];
    if (!value || value.kind !== "ident" && value.kind !== "string" && value.kind !== "html") {
      continue;
    }
    if (isFont && FONT_NAME.test(value.kind === "html" ? decodeHtmlLabel(value.text) : value.text)) {
      i += 2;
      continue;
    }
    let end = value.end;
    const sep = skipTrivia(source, value.end);
    if (sep < source.length && (source[sep] === "," || source[sep] === ";")) {
      end = sep + 1;
    }
    ranges.push({ start: key.start, end, key: key.text, line: lines.at(key.start), file: value.text });
    i += 2;
  }
  const chars = source.split("");
  for (const range of ranges) {
    for (let k = range.start; k < range.end; k++) {
      chars[k] = source[k] === "\n" ? "\n" : " ";
    }
  }
  const removed = ranges.map((range) => ({ key: range.key, line: range.line, file: range.file }));
  return { source: chars.join(""), removed };
}

// node_modules/@danielsimonjr/sciengjs/dist/graph/structure.js
var LAYOUT_ATTRIBUTES = /* @__PURE__ */ new Set(["pos", "bb", "width", "height", "lp", "lwidth", "lheight", "rects", "xlp", "head_lp", "tail_lp"]);
var OWN_KEYS = /* @__PURE__ */ new Set(["name", "label", "nodes", "edges", "subgraphs", "tail", "head", "tailport", "headport"]);
var DEFAULT_NODE_LABEL = "\\N";
var ANONYMOUS_GRAPH = /^%\d+$/;
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function malformed(what) {
  return new RenderError("E_INTERNAL", `the graph stage gave a JSON text with ${what}`);
}
function attributesOf(object) {
  const entries = Object.entries(object).filter(([key, value]) => typeof value === "string" && !OWN_KEYS.has(key) && !LAYOUT_ATTRIBUTES.has(key) && !key.startsWith("_"));
  return entries.length === 0 ? void 0 : Object.fromEntries(entries);
}
function textOf(object, key) {
  const value = object[key];
  return typeof value === "string" && value !== "" ? value : void 0;
}
function nameAt(objects, index) {
  const object = typeof index === "number" ? objects[index] : void 0;
  if (object === void 0 || typeof object.name !== "string")
    throw malformed(`a reference to no object: ${String(index)}`);
  return object.name;
}
function graphOfDotJson(text) {
  let root;
  try {
    root = JSON.parse(text);
  } catch {
    throw malformed("a syntax error");
  }
  if (!isRecord(root))
    throw malformed("no object at the top");
  const objects = Array.isArray(root.objects) ? root.objects : [];
  const rawEdges = Array.isArray(root.edges) ? root.edges : [];
  if (!objects.every(isRecord) || !rawEdges.every(isRecord))
    throw malformed("an item that is not an object");
  const subgraphCount = typeof root._subgraph_cnt === "number" ? root._subgraph_cnt : 0;
  const nodes = [];
  const groups = [];
  const parents = /* @__PURE__ */ new Map();
  objects.slice(0, subgraphCount).forEach((object, index) => {
    const inner = Array.isArray(object.subgraphs) ? object.subgraphs : [];
    for (const child of inner)
      if (typeof child === "number")
        parents.set(child, nameAt(objects, index));
  });
  objects.forEach((object, index) => {
    const id = nameAt(objects, index);
    const label = textOf(object, "label");
    const attributes = attributesOf(object);
    if (index >= subgraphCount) {
      nodes.push({ id, ...label === void 0 || label === DEFAULT_NODE_LABEL ? {} : { label }, ...attributes === void 0 ? {} : { attributes } });
      return;
    }
    const parent = parents.get(index);
    const members = Array.isArray(object.nodes) ? object.nodes : [];
    groups.push({
      id,
      ...label === void 0 ? {} : { label },
      ...parent === void 0 ? {} : { parent },
      nodes: members.map((member) => nameAt(objects, member)),
      ...attributes === void 0 ? {} : { attributes }
    });
  });
  const edges = rawEdges.map((edge) => {
    const label = textOf(edge, "label");
    const fromPort = textOf(edge, "tailport");
    const toPort = textOf(edge, "headport");
    const attributes = attributesOf(edge);
    return {
      from: nameAt(objects, edge.tail),
      to: nameAt(objects, edge.head),
      ...label === void 0 ? {} : { label },
      ...fromPort === void 0 ? {} : { fromPort },
      ...toPort === void 0 ? {} : { toPort },
      ...attributes === void 0 ? {} : { attributes }
    };
  });
  const name = textOf(root, "name");
  return {
    schema: "graph",
    version: STRUCTURE_VERSION,
    source: "dot",
    ...name === void 0 || ANONYMOUS_GRAPH.test(name) ? {} : { name },
    directed: root.directed === true,
    nodes,
    edges,
    groups
  };
}

// node_modules/@danielsimonjr/sciengjs/dist/graph/dot.js
var vizInstancePromise;
var nopInstancePromise;
async function createVizInstance() {
  const viz = await import("./viz-MW2XWEAV.mjs");
  return viz.instance();
}
function vizInstance() {
  if (vizInstancePromise === void 0) {
    vizInstancePromise = createVizInstance();
  }
  return vizInstancePromise;
}
function nopInstance() {
  if (nopInstancePromise === void 0) {
    nopInstancePromise = createVizInstance();
  }
  return nopInstancePromise;
}
function removalWarning(key, line, value) {
  if (key === "image")
    return `line ${line}: image attribute "${value}" removed; the graph stage reads no image file`;
  if (key === "stylesheet")
    return `line ${line}: stylesheet attribute "${value}" removed; the graph stage links no external style sheet`;
  return `line ${line}: ${key} attribute removed; a font name holds only letters, digits, space and the characters , . _ + -`;
}
function prepareDot(source, scan2) {
  const warnings = [];
  const safe = xmlSafe(source);
  if (safe !== source)
    warnings.push(FORBIDDEN_CHAR_WARNING);
  const stripped = stripImageAttributes(safe);
  for (const removed of stripped.removed)
    warnings.push(removalWarning(removed.key, removed.line, removed.file));
  if (scan2)
    scanDotNesting(stripped.source);
  else
    scanModelDotNesting(stripped.source);
  return { text: stripped.source, warnings };
}
function failure(errors) {
  const error = errors.find((entry) => entry.level === "error") ?? errors[0];
  const message = error?.message ?? "graphviz failed and gave no error message";
  const lineMatch = /line (\d+)/.exec(message);
  return new RenderError("E_INPUT", message, lineMatch === null ? void 0 : { line: Number(lineMatch[1]) });
}
function messageWarning(entry) {
  return entry.level === "warning" ? "graphviz warning: " + entry.message : "graphviz message: " + entry.message;
}
var NO_LAYOUT_MESSAGE = /has no position$|^as required by the -n flag$/;
async function checkDot(source, getViz = nopInstance) {
  const { text, warnings } = prepareDot(source, true);
  const viz = await getViz();
  const result = viz.render(text, { format: "canon", engine: "nop" });
  if (result.status === "failure")
    throw failure(result.errors);
  for (const entry of result.errors)
    if (!NO_LAYOUT_MESSAGE.test(entry.message))
      warnings.push(messageWarning(entry));
  return warnings;
}
var TEXT_WIDTH_MESSAGE = /no value for width of non-ASCII character/;
async function dotToGraph(source, getViz = nopInstance) {
  const { text, warnings } = prepareDot(source, true);
  const viz = await getViz();
  const result = viz.render(text, { format: "dot_json", engine: "nop" });
  if (result.status === "failure")
    throw failure(result.errors);
  for (const entry of result.errors) {
    if (!NO_LAYOUT_MESSAGE.test(entry.message) && !TEXT_WIDTH_MESSAGE.test(entry.message))
      warnings.push(messageWarning(entry));
  }
  return { graph: graphOfDotJson(result.output), warnings };
}
async function drawDot(source, getViz, engine, scan2) {
  const { text, warnings } = prepareDot(source, scan2);
  const viz = await getViz();
  const result = viz.render(text, { format: "svg", engine });
  if (result.status === "failure")
    throw failure(result.errors);
  for (const entry of result.errors)
    warnings.push(messageWarning(entry));
  const clean = sanitizeSvg(result.output);
  for (const warning of clean.warnings)
    if (!warnings.includes(warning))
      warnings.push(warning);
  return { svg: clean.svg, warnings };
}
async function dotToSvg(source, getViz = vizInstance, engine = "dot") {
  return drawDot(source, getViz, engine, true);
}
async function modelDotToSvg(source, engine = "dot") {
  return drawDot(source, vizInstance, engine, false);
}

export {
  checkDot,
  dotToGraph,
  dotToSvg,
  modelDotToSvg
};
