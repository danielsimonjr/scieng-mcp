import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  BROWSER_HEADERS,
  NATIVE_HEADERS
} from "./chunk-MSMYPKLX.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  xmlSafe
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/common.js
var BROWSER_TYPES = new Set(BROWSER_HEADERS);
function readLenient(options, extra) {
  let lenient = false;
  for (const [key, value] of Object.entries(options)) {
    if (value === void 0)
      continue;
    if (key === "lenient") {
      if (typeof value !== "boolean") {
        throw new RenderError("E_INPUT", "option lenient must be true or false");
      }
      lenient = value;
    } else if (!extra.includes(key)) {
      throw new RenderError("E_INPUT", `mermaid takes no option ${key}`);
    }
  }
  return lenient;
}
function outside(ctx, row, why) {
  if (!ctx.lenient) {
    fault(ctx, inputError(row.number, `${why}: "${row.text}"`, row.column));
    return;
  }
  ctx.warnings.push(`line ${row.number}: skipped the unsupported construct "${row.text}"`);
}
function fault(ctx, error) {
  if (ctx.faults === void 0)
    throw error;
  ctx.faults.push(error);
}
function emptyDiagram(src, what) {
  if (src.faults !== void 0 && src.faults.length > 0)
    return;
  fault(src, inputError(src.headerLine, `the diagram holds no ${what}`, src.headerColumn));
}
function prepare(source, options, extra = [], faults) {
  const ctx = { lenient: readLenient(options, extra), warnings: [], ...faults === void 0 ? {} : { faults } };
  const content = scanContent(source, ctx);
  return headerOf(content, ctx);
}
function routesToBrowser(source) {
  const raw = source.split(/\r?\n/);
  for (let index = 0; index < raw.length; index += 1) {
    const text = (raw[index] ?? "").trim();
    if (text === "" || text.startsWith("%%"))
      continue;
    if (text === "---") {
      const close = raw.findIndex((line, at) => at > index && line.trim() === "---");
      if (close < 0)
        return false;
      index = close;
      continue;
    }
    return BROWSER_TYPES.has(text.split(/\s+/)[0] ?? "");
  }
  return false;
}
function scanContent(source, ctx) {
  const raw = source.split(/\r?\n/);
  const content = [];
  for (let index = 0; index < raw.length; index += 1) {
    const number = index + 1;
    const full = raw[index] ?? "";
    const text = full.trim();
    const column = full.length - full.trimStart().length + 1;
    if (text === "")
      continue;
    if (content.length === 0 && text === "---") {
      const close = raw.findIndex((line, at) => at > index && line.trim() === "---");
      if (close < 0) {
        throw inputError(number, "the front matter is not closed by a line of three dashes", column);
      }
      outside(ctx, { number, column, text }, "the front matter is outside the supported grammar");
      index = close;
      continue;
    }
    if (text.startsWith("%%{")) {
      outside(ctx, { number, column, text }, "a directive is outside the supported grammar");
      continue;
    }
    if (text.startsWith("%%"))
      continue;
    if (xmlSafe(text) !== text) {
      ctx.warnings.push(`line ${number}: ${FORBIDDEN_CHAR_WARNING}`);
    }
    content.push({ number, column, text });
  }
  return content;
}
function headerOf(content, ctx) {
  const head = content[0];
  if (head === void 0) {
    throw new RenderError("E_INPUT", "the source names no Mermaid diagram type");
  }
  const word = head.text.split(/\s+/)[0] ?? "";
  const kind = NATIVE_HEADERS.get(head.text);
  if (kind !== void 0) {
    return { kind, headerLine: head.number, headerColumn: head.column, lines: content.slice(1), lenient: ctx.lenient, warnings: ctx.warnings, ...ctx.faults === void 0 ? {} : { faults: ctx.faults } };
  }
  if (BROWSER_TYPES.has(word)) {
    throw new RenderError("E_UNSUPPORTED", `line ${head.number}: ${word} diagrams need the browser stage; the native layouts draw classDiagram, stateDiagram-v2 and sequenceDiagram`, { line: head.number, column: head.column });
  }
  if (NATIVE_HEADERS.has(word)) {
    throw inputError(head.number, `the header ${word} takes no other text on its line`, head.column);
  }
  throw inputError(head.number, `"${head.text}" does not name a Mermaid diagram type that this release draws`, head.column);
}

export {
  readLenient,
  outside,
  fault,
  emptyDiagram,
  prepare,
  routesToBrowser
};
