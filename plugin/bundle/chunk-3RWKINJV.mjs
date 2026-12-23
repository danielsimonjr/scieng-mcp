import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/diagnostics.js
var LINE_PREFIX = /^line (\d+):/;
function warningDiagnostic(text) {
  const out = { code: "W_STAGE", severity: "warning", message: text };
  const match = LINE_PREFIX.exec(text);
  if (match !== null)
    out.line = Number(match[1]);
  return out;
}
var MAX_WARNING_CODE_POINTS = 512;
var MAX_ERROR_CODE_POINTS = 2048;
var MAX_RETURNED_WARNINGS = 100;
var ESCAPED = /[\p{Default_Ignorable_Code_Point}\p{Cf}\p{Cs}\u0000-\u001f\u007f-\u009f\u2028\u2029]/u;
var COUNT_CODE_POINTS = " [ more]".length;
function escapeOf(codePoint) {
  const hex = codePoint.toString(16).toUpperCase();
  return codePoint > 65535 ? `\\u{${hex}}` : `\\u${hex.padStart(4, "0")}`;
}
function pieceOf(char) {
  return ESCAPED.test(char) ? escapeOf(char.codePointAt(0)) : char;
}
function pieceSize(char, piece) {
  return piece === char ? 1 : piece.length;
}
function escapedStart(text, room) {
  let kept = "";
  let count = 0;
  for (const char of text) {
    const piece = pieceOf(char);
    const size = pieceSize(char, piece);
    if (count + size > room)
      break;
    kept += piece;
    count += size;
  }
  return { kept, count };
}
function returnedText(text, limit) {
  if (text.length <= limit && !ESCAPED.test(text))
    return text;
  let total = 0;
  for (const char of text)
    total += pieceSize(char, pieceOf(char));
  if (total <= limit)
    return escapedStart(text, total).kept;
  for (let digits = 1; ; digits += 1) {
    const { kept, count } = escapedStart(text, limit - COUNT_CODE_POINTS - digits);
    const more = total - count;
    if (String(more).length <= digits)
      return `${kept} [${more} more]`;
  }
}
function returnedError(error) {
  const message = returnedText(error.message, MAX_ERROR_CODE_POINTS);
  if (message === error.message && error instanceof RenderError)
    return error;
  const out = new RenderError(error.code, message, { line: error.line, column: error.column });
  if (error.cause !== void 0)
    out.cause = error.cause;
  return out;
}
var COUNT_LINE = /^(\d+) more (?:warnings are|warning is) not shown$/;
var countText = (n) => n === 1 ? "1 more warning is not shown" : `${n} more warnings are not shown`;
function capped(items, isWarning, countItem, textOf) {
  let total = 0;
  let earlier = 0;
  for (const item of items) {
    if (!isWarning(item))
      continue;
    const count = COUNT_LINE.exec(textOf(item));
    if (count === null)
      total += 1;
    else
      earlier += Number(count[1]);
  }
  if (earlier === 0 && total <= MAX_RETURNED_WARNINGS + 1)
    return [...items];
  const keep = Math.min(total, MAX_RETURNED_WARNINGS);
  const removed = total - keep + earlier;
  const out = [];
  let kept = 0;
  for (const item of items) {
    if (!isWarning(item)) {
      out.push(item);
    } else if (kept < keep && !COUNT_LINE.test(textOf(item))) {
      out.push(item);
      kept += 1;
      if (kept === keep)
        out.push(countItem(countText(removed)));
    }
  }
  if (keep === 0)
    out.push(countItem(countText(removed)));
  return out;
}
function cappedWarnings(warnings) {
  return capped(warnings, () => true, (text) => text, (text) => text);
}
function withAddedWarnings(capped2, added) {
  return cappedWarnings([...added, ...capped2]);
}
function cappedDiagnostics(diagnostics) {
  return capped(diagnostics, (diagnostic) => diagnostic.severity === "warning", warningDiagnostic, (diagnostic) => diagnostic.message);
}

export {
  warningDiagnostic,
  MAX_WARNING_CODE_POINTS,
  returnedText,
  returnedError,
  cappedWarnings,
  withAddedWarnings,
  cappedDiagnostics
};
