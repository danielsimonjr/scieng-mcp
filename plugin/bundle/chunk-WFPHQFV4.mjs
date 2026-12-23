import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);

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
  describeNumber
};
