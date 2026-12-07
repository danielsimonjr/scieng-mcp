import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);

// node_modules/@danielsimonjr/sciengjs/dist/scan-work.js
var scanWork = { characters: 0, copied: 0, sections: 0, steps: 0, limit: Number.POSITIVE_INFINITY };
var ScanLimitError = class extends Error {
};
function count(n) {
  scanWork.characters += n;
  if (scanWork.characters > scanWork.limit)
    throw new ScanLimitError(`the scan read more than ${scanWork.limit} characters`);
}
function countSteps(n) {
  scanWork.steps += n;
}
function countSection() {
  scanWork.sections += 1;
}
function countRead(from, to) {
  if (to > from)
    count(to - from);
}
function countCopy(n) {
  scanWork.copied += n;
}
function indexFrom(text, needle, from) {
  const at = text.indexOf(needle, from);
  countRead(from, at < 0 ? text.length : at + needle.length);
  return at;
}

export {
  count,
  countSteps,
  countSection,
  countRead,
  countCopy,
  indexFrom
};
