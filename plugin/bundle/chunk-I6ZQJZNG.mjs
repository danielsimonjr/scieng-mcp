import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);

// node_modules/@danielsimonjr/sciengjs/dist/fits/stretch.js
var STRETCHES = ["linear", "log", "sqrt", "asinh"];
var LOG_FACTOR = 1e3;
var ASINH_FACTOR = 10;
var DEFAULT_PERCENTILE = 99.5;
function percentileOf(sorted, percentile) {
  const rank = percentile * (sorted.length - 1) / 100;
  const below = Math.floor(rank);
  const low = sorted[below];
  if (below + 1 >= sorted.length)
    return low;
  return low + (rank - below) * (sorted[below + 1] - low);
}
function limitsOf(values, options) {
  if (options.min !== void 0 && options.max !== void 0)
    return { low: options.min, high: options.max };
  let count = 0;
  for (let i = 0; i < values.length; i++) {
    if (Number.isFinite(values[i]))
      count += 1;
  }
  if (count === 0)
    return void 0;
  const sorted = new Float64Array(count);
  let at = 0;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (Number.isFinite(value))
      sorted[at++] = value;
  }
  sorted.sort();
  return {
    low: options.min ?? percentileOf(sorted, 100 - options.percentile),
    high: options.max ?? percentileOf(sorted, options.percentile)
  };
}
function stretchOf(t, kind) {
  if (kind === "sqrt")
    return Math.sqrt(t);
  if (kind === "log")
    return Math.log10(1 + LOG_FACTOR * t) / Math.log10(1 + LOG_FACTOR);
  if (kind === "asinh")
    return Math.asinh(ASINH_FACTOR * t) / Math.asinh(ASINH_FACTOR);
  return t;
}
function greyOf(value, limits, kind) {
  if (!(limits.high > limits.low) || Number.isNaN(value))
    return 0;
  const t = Math.min(1, Math.max(0, (value - limits.low) / (limits.high - limits.low)));
  return Math.round(255 * stretchOf(t, kind));
}
function greyPixels(values, width, height, limits, kind) {
  const pixels = new Uint8Array(width * height);
  if (limits === void 0)
    return pixels;
  for (let row = 0; row < height; row++) {
    const from = (height - 1 - row) * width;
    const to = row * width;
    for (let x = 0; x < width; x++)
      pixels[to + x] = greyOf(values[from + x], limits, kind);
  }
  return pixels;
}

export {
  STRETCHES,
  DEFAULT_PERCENTILE,
  limitsOf,
  greyPixels
};
