import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);

// node_modules/@danielsimonjr/sciengjs/dist/worker/thrown.js
var MAX_THROWN_TEXT = 1e3;
function describeThrown(value) {
  return cut(describe(value));
}
function describe(value) {
  if (value instanceof Error)
    return value.message !== "" ? value.message : value.name;
  if (value === null || value === void 0)
    return `a thrown ${String(value)}`;
  if (typeof value === "object") {
    const name = value.constructor?.name;
    const kind = typeof name === "string" && name !== "" && name !== "Object" ? name : "object";
    return `a thrown ${kind}: ${toJson(value)}`;
  }
  if (typeof value === "symbol")
    return `a thrown symbol: ${value.description ?? ""}`;
  return `a thrown ${typeof value}: ${String(value)}`;
}
function toJson(value) {
  const open = [];
  try {
    return JSON.stringify(value, function(_key, field) {
      while (open.length > 0 && open[open.length - 1] !== this)
        open.pop();
      if (typeof field === "bigint")
        return field.toString();
      if (typeof field === "symbol")
        return field.toString();
      if (typeof field === "object" && field !== null) {
        if (open.includes(field))
          return "[cycle]";
        open.push(field);
      }
      return field;
    }) ?? String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
}
function cut(text) {
  return text.length <= MAX_THROWN_TEXT ? text : `${text.slice(0, MAX_THROWN_TEXT - 3)}...`;
}

export {
  describeThrown
};
