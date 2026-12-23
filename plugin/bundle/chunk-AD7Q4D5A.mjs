import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/newick/reader.js
var MAX_NEWICK_LEAVES = 2e3;
var MAX_NEWICK_NODES = 8e3;
var MAX_NAME_CHARS = 256;
var NUMBER_AT = /[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y;
var NUMBER_ONLY = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
var MARKS = "()[]':;,";
var isBlank = (char) => char === " " || char === "	" || char === "\n" || char === "\r";
function readNewick(source) {
  const nodes = [];
  const open = [];
  const end = source.length;
  let leaves = 0;
  let at = 0;
  const where = (index) => {
    let line = 1;
    let start = 0;
    for (let next = source.indexOf("\n"); next !== -1 && next < index; next = source.indexOf("\n", next + 1)) {
      line += 1;
      start = next + 1;
    }
    return { line, column: index - start + 1 };
  };
  const fault = (index, message) => {
    const { line, column } = where(index);
    return inputError(line, message, column);
  };
  const limit = (index, message) => new RenderError("E_LIMIT", message, where(index));
  const skip = () => {
    for (; ; ) {
      const char = source[at];
      if (at < end && isBlank(char)) {
        at += 1;
      } else if (char === "[") {
        const start = at;
        let depth = 0;
        do {
          if (at >= end)
            throw fault(start, 'a comment has no closing "]"');
          if (source[at] === "[")
            depth += 1;
          else if (source[at] === "]")
            depth -= 1;
          at += 1;
        } while (depth > 0);
      } else {
        return;
      }
    }
  };
  const add = () => {
    if (nodes.length >= MAX_NEWICK_NODES)
      throw limit(at, `the tree has more than ${MAX_NEWICK_NODES} nodes`);
    const parent = open.length === 0 ? -1 : open[open.length - 1];
    const place = nodes.push({ parent, children: [] }) - 1;
    if (parent !== -1)
      nodes[parent].children.push(place);
    return place;
  };
  const quoted = () => {
    const start = at;
    let name = "";
    at += 1;
    for (; ; ) {
      if (at >= end)
        throw fault(start, "a name in quotes has no closing quote");
      const char = source[at];
      at += 1;
      if (char === "'") {
        if (source[at] !== "'")
          return name;
        at += 1;
      }
      if (name.length >= MAX_NAME_CHARS)
        throw limit(start, `a name has more than ${MAX_NAME_CHARS} characters`);
      name += char;
    }
  };
  const label = (node, group) => {
    skip();
    if (source[at] === "'") {
      const name = quoted();
      if (name !== "")
        node.name = name;
    } else {
      const start = at;
      while (at < end && !isBlank(source[at]) && !MARKS.includes(source[at])) {
        if (at - start >= MAX_NAME_CHARS)
          throw limit(start, `a name has more than ${MAX_NAME_CHARS} characters`);
        at += 1;
      }
      const text = source.slice(start, at);
      const value = group && NUMBER_ONLY.test(text) ? Number(text) : Number.NaN;
      if (Number.isFinite(value))
        node.support = value;
      else if (text !== "")
        node.name = text.replace(/_/g, " ");
    }
    skip();
    if (source[at] !== ":")
      return;
    at += 1;
    skip();
    NUMBER_AT.lastIndex = at;
    const match = NUMBER_AT.exec(source);
    if (match === null)
      throw fault(at, 'a ":" needs a branch length, a decimal number');
    const length = Number(match[0]);
    if (!Number.isFinite(length))
      throw fault(at, `the branch length ${match[0]} is not a finite number`);
    node.length = length;
    at += match[0].length;
  };
  let wantNode = true;
  for (; ; ) {
    skip();
    if (wantNode) {
      if (source[at] === "(") {
        if (open.length >= MAX_NESTING) {
          const { line, column } = where(at);
          throw nestingError("Newick tree", line, column);
        }
        open.push(add());
        at += 1;
        continue;
      }
      if (leaves >= MAX_NEWICK_LEAVES)
        throw limit(at, `the tree has more than ${MAX_NEWICK_LEAVES} leaves`);
      leaves += 1;
      label(nodes[add()], false);
      wantNode = false;
      continue;
    }
    if (at >= end)
      throw fault(at, 'the tree does not end with ";"');
    const char = source[at];
    if (char === ",") {
      if (open.length === 0)
        throw fault(at, '"," outside a group');
      at += 1;
      wantNode = true;
    } else if (char === ")") {
      const group = open.pop();
      if (group === void 0)
        throw fault(at, '")" with no open group');
      at += 1;
      label(nodes[group], true);
    } else if (char === ";") {
      if (open.length > 0)
        throw fault(at, 'a group is not closed at ";"');
      at += 1;
      break;
    } else {
      throw fault(at, `unexpected "${char}" after a node; a ",", a ")" or a ";" must follow`);
    }
  }
  while (at < end && isBlank(source[at]))
    at += 1;
  if (at < end)
    throw fault(at, 'text after the ";" of the tree; a source holds one tree');
  return { nodes, leaves };
}

export {
  MAX_NEWICK_LEAVES,
  MAX_NEWICK_NODES,
  MAX_NAME_CHARS,
  readNewick
};
