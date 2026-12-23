import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  FORBIDDEN_CHAR_WARNING,
  xmlSafe
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/structure/write.js
import { Buffer } from "node:buffer";
function safeCopy(value, path, walk) {
  if (typeof value === "string") {
    const safe = xmlSafe(value);
    if (safe !== value)
      walk.changed = true;
    return safe;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      throw new RenderError("E_INPUT", `the json output holds a number that is not finite at ${path}`);
    return value;
  }
  if (typeof value === "boolean")
    return value;
  if (Array.isArray(value))
    return value.map((item, index) => safeCopy(item, `${path}[${index}]`, walk));
  if (typeof value === "object" && value !== null) {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      if (item === void 0)
        continue;
      Object.defineProperty(out, safeCopy(key, path, walk), { value: safeCopy(item, `${path}.${key}`, walk), enumerable: true, writable: true, configurable: true });
    }
    return out;
  }
  throw new RenderError("E_INTERNAL", `the json output holds a value of the kind ${value === null ? "null" : typeof value} at ${path}`);
}
function writeStructure(structure, maxMemoryMb) {
  const walk = { changed: false };
  const text = JSON.stringify(safeCopy(structure, "$", walk), null, 2) + "\n";
  const limitBytes = Math.floor(maxMemoryMb * 1048576);
  const size = Buffer.byteLength(text, "utf8");
  if (size > limitBytes) {
    throw new RenderError("E_LIMIT", `the json output needs ${size} bytes; the limit of maxMemoryMb is ${limitBytes} bytes`);
  }
  return { bytes: new TextEncoder().encode(text), warnings: walk.changed ? [FORBIDDEN_CHAR_WARNING] : [] };
}
function joinWarnings(reader, writer) {
  return [...reader, ...writer.filter((warning) => !reader.some((given) => given.includes(warning)))];
}

export {
  writeStructure,
  joinWarnings
};
