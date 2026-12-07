import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/browser/input.js
var DEFAULT_WIDTH = 800;
var DEFAULT_HEIGHT = 600;
var DEFAULT_SCALE = 1;
var MAX_SIDE = 16384;
var MAX_SCALE = 8;
var MAX_DEVICE_PIXELS = 64 * 1024 * 1024;
var MAX_SELECTOR_CHARS = 512;
var MAX_BLOCKED_WARNINGS = 50;
var MAX_WARNING_URL_CHARS = 200;
function rejectUnknownKeys(options, allowed, pair) {
  for (const key of Object.keys(options)) {
    if (!allowed.includes(key)) {
      throw new RenderError("E_INPUT", `${pair} takes no option ${key}`);
    }
  }
}
function positiveInteger(options, key, fallback) {
  if (!(key in options))
    return fallback;
  const value = options[key];
  if (typeof value === "number" && Number.isInteger(value) && value > 0)
    return value;
  throw new RenderError("E_INPUT", `option ${key} must be a whole number greater than 0`);
}
function positiveNumber(options, key, fallback) {
  if (!(key in options))
    return fallback;
  const value = options[key];
  if (typeof value === "number" && Number.isFinite(value) && value > 0)
    return value;
  throw new RenderError("E_INPUT", `option ${key} must be a finite number greater than 0`);
}
function selectorOption(options) {
  if (!("selector" in options))
    return void 0;
  const value = options.selector;
  if (typeof value === "string" && value.length >= 1 && value.length <= MAX_SELECTOR_CHARS)
    return value;
  throw new RenderError("E_INPUT", `option selector must be text of 1 to ${MAX_SELECTOR_CHARS} characters`);
}
function parsePngOptions(options) {
  rejectUnknownKeys(options, ["width", "height", "scale", "selector"], "html to png");
  const width = positiveInteger(options, "width", DEFAULT_WIDTH);
  const height = positiveInteger(options, "height", DEFAULT_HEIGHT);
  const scale = positiveNumber(options, "scale", DEFAULT_SCALE);
  const selector = selectorOption(options);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    throw new RenderError("E_INPUT", `options width and height must not be more than ${MAX_SIDE}`);
  }
  if (scale > MAX_SCALE) {
    throw new RenderError("E_INPUT", `option scale must not be more than ${MAX_SCALE}`);
  }
  if (width * scale * (height * scale) > MAX_DEVICE_PIXELS) {
    throw new RenderError("E_INPUT", `the png must not have more than ${MAX_DEVICE_PIXELS} device pixels`);
  }
  if (Math.round(width * scale) < 1 || Math.round(height * scale) < 1) {
    throw new RenderError("E_INPUT", `option scale ${scale} gives a png of no pixel: width and height times scale must each be at least 1`);
  }
  return selector === void 0 ? { width, height, scale } : { width, height, scale, selector };
}
function parsePdfOptions(options) {
  rejectUnknownKeys(options, [], "html to pdf");
}
function htmlSource(source) {
  if (typeof source !== "string") {
    throw new RenderError("E_INPUT", "html takes text, not bytes");
  }
  return source;
}
function browserPathOf(browser) {
  if (browser === void 0 || browser === "") {
    throw new RenderError("E_STAGE_MISSING", "the browser stage needs SCIENG_BROWSER or the browser configuration key");
  }
  return browser;
}
function escapeControls(text) {
  return text.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
function blockedWarnings(blocked, total = blocked.length) {
  const warnings = blocked.slice(0, MAX_BLOCKED_WARNINGS).map((url) => {
    const cut = url.length > MAX_WARNING_URL_CHARS ? `${url.slice(0, MAX_WARNING_URL_CHARS)}...` : url;
    return `the page requested ${escapeControls(cut)}; the browser stage refused the request`;
  });
  const shown = Math.min(blocked.length, MAX_BLOCKED_WARNINGS);
  if (total > shown) {
    warnings.push(`the browser stage refused ${total - shown} more requests`);
  }
  return warnings;
}

// node_modules/@danielsimonjr/sciengjs/dist/range.js
function inRange(value, range) {
  if (typeof value !== "number" || !Number.isFinite(value))
    return false;
  if (range.integer === true && !Number.isInteger(value))
    return false;
  if (range.min !== void 0 && (range.minExclusive === true ? value <= range.min : value < range.min))
    return false;
  if (range.max !== void 0 && (range.maxExclusive === true ? value >= range.max : value > range.max))
    return false;
  return true;
}
function describeNumber(range) {
  const noun = range.integer === true ? "a whole number" : "a finite number";
  const { min, max } = range;
  if (range.integer === true && min !== void 0 && max !== void 0 && range.minExclusive !== true && range.maxExclusive !== true) {
    return `${noun} from ${min} to ${max}`;
  }
  const parts = [];
  if (min !== void 0)
    parts.push(range.minExclusive === true ? `greater than ${min}` : `of at least ${min}`);
  if (max !== void 0)
    parts.push(range.maxExclusive === true ? `less than ${max}` : `not more than ${max}`);
  return parts.length === 0 ? noun : `${noun} ${parts.join(" and ")}`;
}

export {
  inRange,
  describeNumber,
  MAX_SIDE,
  MAX_SCALE,
  MAX_DEVICE_PIXELS,
  MAX_SELECTOR_CHARS,
  parsePngOptions,
  parsePdfOptions,
  htmlSource,
  browserPathOf,
  blockedWarnings
};
