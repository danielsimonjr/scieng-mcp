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
var IMAGE_FORMATS = ["webp", "jpeg"];
var DEFAULT_QUALITY = 90;
var MAX_WEBP_SIDE = 16383;
var MAX_JPEG_SIDE = 65535;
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
function isImageFormat(format) {
  return IMAGE_FORMATS.includes(format);
}
function rasterFormatOf(format) {
  if (format === "png" || isImageFormat(format))
    return format;
  throw new RenderError("E_INTERNAL", `the browser stage writes no screenshot in the format ${format}`);
}
function readQuality(options) {
  const value = options.quality;
  if (value === void 0)
    return DEFAULT_QUALITY;
  if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 100)
    return value;
  throw new RenderError("E_INPUT", "option quality must be a whole number from 1 to 100");
}
function checkImageSize(format, width, height, maxMemoryMb) {
  if (width < 1 || height < 1) {
    throw new RenderError("E_INPUT", `option scale gives a ${format} of no pixel: the image would be ${width} by ${height} pixels`);
  }
  if (width * height > MAX_DEVICE_PIXELS) {
    throw new RenderError("E_INPUT", `the ${format} must not have more than ${MAX_DEVICE_PIXELS} device pixels; the image would be ${width} by ${height} pixels`);
  }
  const needed = width * height * 4;
  const limitBytes = maxMemoryMb * 1048576;
  if (needed > limitBytes) {
    throw new RenderError("E_LIMIT", `the ${format} needs ${needed} bytes of pixels; the limit is ${limitBytes} bytes`);
  }
  const maxSide = format === "webp" ? MAX_WEBP_SIDE : format === "jpeg" ? MAX_JPEG_SIDE : Number.POSITIVE_INFINITY;
  if (width > maxSide || height > maxSide) {
    throw new RenderError("E_LIMIT", `the ${format} would be ${width} by ${height} pixels; a ${format} side must not be more than ${maxSide} pixels`);
  }
}
function parseImageOptions(options, format, maxMemoryMb) {
  if (format === "png")
    return parsePngOptions(options);
  const { quality: _quality, ...rest } = options;
  const quality = readQuality(options);
  const page = parsePngOptions(rest);
  if (page.selector === void 0) {
    checkImageSize(format, Math.round(page.width * page.scale), Math.round(page.height * page.scale), maxMemoryMb);
  }
  return { ...page, quality };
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

export {
  MAX_SIDE,
  MAX_SCALE,
  MAX_DEVICE_PIXELS,
  DEFAULT_QUALITY,
  MAX_SELECTOR_CHARS,
  isImageFormat,
  rasterFormatOf,
  readQuality,
  checkImageSize,
  parseImageOptions,
  parsePdfOptions,
  htmlSource,
  browserPathOf,
  blockedWarnings
};
