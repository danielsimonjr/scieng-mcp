import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/nesting.js
var MAX_NESTING = 256;
function nestingError(what, line, column, bound = MAX_NESTING) {
  const position = line === void 0 ? {} : column === void 0 ? { line } : { line, column };
  return new RenderError("E_LIMIT", `the ${what} nests deeper than ${bound} levels`, position);
}
var STACK_OVERFLOW = /Maximum call stack size exceeded/;
function stackOverflowError(err) {
  if (err instanceof RangeError && STACK_OVERFLOW.test(err.message)) {
    return new RenderError("E_LIMIT", "the source nests too deep for the call stack");
  }
  return void 0;
}

export {
  MAX_NESTING,
  nestingError,
  stackOverflowError
};
