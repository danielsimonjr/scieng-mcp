import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/timer.js
var MAX_TIMER_MS = 2147483647;
function checkDelay(ms) {
  if (!Number.isInteger(ms) || ms < 0 || ms > MAX_TIMER_MS) {
    throw new RenderError("E_INTERNAL", `a timer delay must be a whole number from 0 to ${MAX_TIMER_MS} ms, got ${ms}`);
  }
  return ms;
}
function startTimer(callback, ms) {
  return setTimeout(callback, checkDelay(ms));
}
function sleep(ms) {
  const delay = checkDelay(ms);
  return new Promise((resolve) => setTimeout(resolve, delay));
}
function timeoutSignal(ms) {
  return AbortSignal.timeout(checkDelay(ms));
}

export {
  MAX_TIMER_MS,
  checkDelay,
  startTimer,
  sleep,
  timeoutSignal
};
