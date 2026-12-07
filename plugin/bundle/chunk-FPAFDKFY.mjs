import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  FORBIDDEN_CHAR_WARNING,
  sanitizeSvg,
  xmlSafe
} from "./chunk-5GOVO7M7.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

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
    if (c === "#" && (i === 0 || source[i - 1] === "\n")) {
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

// node_modules/@danielsimonjr/sciengjs/dist/graph/dot.js
var vizInstancePromise;
async function createVizInstance() {
  const viz = await import("./viz-VONB7FX5.mjs");
  return viz.instance();
}
function vizInstance() {
  if (vizInstancePromise === void 0) {
    vizInstancePromise = createVizInstance();
  }
  return vizInstancePromise;
}
function removalWarning(key, line, value) {
  if (key === "image")
    return `line ${line}: image attribute "${value}" removed; the graph stage reads no image file`;
  if (key === "stylesheet")
    return `line ${line}: stylesheet attribute "${value}" removed; the graph stage links no external style sheet`;
  return `line ${line}: ${key} attribute removed; a font name holds only letters, digits, space and the characters , . _ + -`;
}
async function dotToSvg(source, getViz = vizInstance) {
  const warnings = [];
  const safe = xmlSafe(source);
  if (safe !== source)
    warnings.push(FORBIDDEN_CHAR_WARNING);
  const stripped = stripImageAttributes(safe);
  for (const removed of stripped.removed)
    warnings.push(removalWarning(removed.key, removed.line, removed.file));
  const viz = await getViz();
  const result = viz.render(stripped.source, { format: "svg" });
  if (result.status === "failure") {
    const error = result.errors.find((entry) => entry.level === "error") ?? result.errors[0];
    const message = error?.message ?? "graphviz failed and gave no error message";
    const lineMatch = /line (\d+)/.exec(message);
    throw new RenderError("E_INPUT", message, lineMatch === null ? void 0 : { line: Number(lineMatch[1]) });
  }
  for (const entry of result.errors) {
    warnings.push(entry.level === "warning" ? "graphviz warning: " + entry.message : "graphviz message: " + entry.message);
  }
  const clean = sanitizeSvg(result.output);
  for (const warning of clean.warnings)
    if (!warnings.includes(warning))
      warnings.push(warning);
  return { svg: clean.svg, warnings };
}

export {
  dotToSvg
};
