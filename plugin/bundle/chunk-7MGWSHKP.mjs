import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  count
} from "./chunk-CW455UDL.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/line-reader.js
var LineReader = class {
  /** The position of the next character to read. */
  at = 0;
  /** The line that the reader reads. */
  text;
  /** Makes a reader at the start of `text`. */
  constructor(text) {
    this.text = text;
  }
  /** True when the reader is at the end of the line. */
  atEnd() {
    return this.at >= this.text.length;
  }
  advance(n) {
    count(n);
    this.at += n;
  }
  /** Reads a run of spaces and tabs (only spaces when `spacesOnly`). Returns the length of the run. */
  blanks(spacesOnly = false) {
    const start = this.at;
    while (this.at < this.text.length && isBlank(this.text.charCodeAt(this.at), spacesOnly))
      this.advance(1);
    return this.at - start;
  }
  /** Reads `word` when the line holds it at the position. Returns true when it read the word. */
  literal(word) {
    if (!this.text.startsWith(word, this.at))
      return false;
    this.advance(word.length);
    return true;
  }
  /** Reads the first word of `words` that the line holds at the position. List a longer word before its prefix. */
  oneOf(words) {
    for (const word of words)
      if (this.literal(word))
        return word;
    return void 0;
  }
  /**
   * Reads an identifier: a letter or an underscore, then letters, digits and underscores. With `hyphens`, a hyphen
   * that a letter, a digit or an underscore follows is part of the identifier too. Returns undefined, and reads
   * nothing, when no identifier starts at the position.
   */
  id(hyphens) {
    const start = this.at;
    if (!isIdStart(this.text.charCodeAt(this.at)))
      return void 0;
    this.advance(1);
    for (; ; ) {
      while (isIdPart(this.text.charCodeAt(this.at)))
        this.advance(1);
      if (!hyphens || this.text[this.at] !== "-" || !isIdPart(this.text.charCodeAt(this.at + 1)))
        break;
      this.advance(1);
    }
    return this.text.slice(start, this.at);
  }
  /**
   * Reads the rest of the line and returns it. Returns undefined when the rest holds a line terminator (CR, LF,
   * U+2028 or U+2029), which the `.` of a regular expression does not match, so a line keeps the result that the
   * grammar gave it before.
   */
  rest() {
    const start = this.at;
    while (this.at < this.text.length) {
      const code = this.text.charCodeAt(this.at);
      if (code === 10 || code === 13 || code === 8232 || code === 8233)
        return void 0;
      this.advance(1);
    }
    return this.text.slice(start);
  }
};
function isBlank(code, spacesOnly) {
  return code === 32 || !spacesOnly && code === 9;
}
function isIdStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95;
}
function isIdPart(code) {
  return isIdStart(code) || code >= 48 && code <= 57;
}
function readKeywordLine(text, words) {
  const r = new LineReader(text);
  const word = r.oneOf(words);
  if (word === void 0)
    return void 0;
  if (r.atEnd())
    return { word, rest: "" };
  if (r.blanks() === 0)
    return void 0;
  const rest = r.rest();
  return rest === void 0 ? void 0 : { word, rest };
}
function readLabel(r, minBlanks, spacesOnly = false) {
  if (r.blanks(spacesOnly) < minBlanks || !r.literal(":") || r.blanks(spacesOnly) < minBlanks)
    return void 0;
  const rest = r.rest();
  return rest === void 0 || rest === "" ? void 0 : rest;
}

export {
  LineReader,
  readKeywordLine,
  readLabel
};
