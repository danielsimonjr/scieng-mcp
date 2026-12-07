import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);

// node_modules/@danielsimonjr/sciengjs/dist/errors.js
var RENDER_ERROR_CODES = [
  "E_INPUT",
  "E_UNSUPPORTED",
  "E_LIMIT",
  "E_TIMEOUT",
  "E_STAGE_MISSING",
  "E_CONFIG",
  "E_INTEGRITY",
  "E_INTERNAL"
];
var RenderError = class extends Error {
  code;
  /** The one-based source line of the failure, or undefined. */
  line;
  /** The one-based column on `line`, in UTF-16 code units, or undefined. */
  column;
  constructor(code, message, position = {}) {
    super(message);
    this.name = "RenderError";
    this.code = code;
    this.line = position.line;
    this.column = position.column;
  }
};
function isRenderError(value) {
  if (!(value instanceof Error) || value.name !== "RenderError") {
    return false;
  }
  const code = value.code;
  if (typeof code !== "string") {
    return false;
  }
  return RENDER_ERROR_CODES.includes(code);
}
function withCleanupFailure(primary, failure) {
  if (primary === void 0)
    return failure;
  if (typeof primary !== "object" || primary === null)
    return primary;
  const holder = primary;
  if (holder.cause === void 0)
    holder.cause = failure;
  return primary;
}
function inputError(line, message, column) {
  return new RenderError("E_INPUT", `line ${line}: ${message}`, column === void 0 ? { line } : { line, column });
}

export {
  RENDER_ERROR_CODES,
  RenderError,
  isRenderError,
  withCleanupFailure,
  inputError
};
