import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/markdown/inline.js
var IMAGE_WARNING = "an image is not loaded; the page shows its alt text";
var LINK_WARNING = "a link that is not http, https, mailto or a fragment is shown as text";
var PLAIN = 0;
var SKIP = 1;
var LITERAL = 2;
var CODE = 3;
var PUNCTUATION = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";
var WHITESPACE = /\s/;
var WORD = /[\p{L}\p{N}]/u;
function linkAllowed(url) {
  return /^(?:https?:\/\/|mailto:|#)/i.test(url);
}
var Positions = class {
  list;
  length;
  test;
  constructor(length, test) {
    this.length = length;
    this.test = test;
  }
  all() {
    if (this.list === void 0) {
      this.list = [];
      for (let i = 0; i < this.length; i++)
        if (this.test(i))
          this.list.push(i);
    }
    return this.list;
  }
  /** The number of positions before `index`. */
  before(index) {
    const list = this.all();
    let low = 0;
    let high = list.length;
    while (low < high) {
      const middle = low + high >> 1;
      if (list[middle] < index)
        low = middle + 1;
      else
        high = middle;
    }
    return low;
  }
  /** The first position at or after `index`, or the length of the text when there is none. */
  next(index) {
    const list = this.all();
    const at = this.before(index);
    return at < list.length ? list[at] : this.length;
  }
};
function readInline(text, firstLine, warn) {
  const n = text.length;
  const mask = new Uint8Array(n);
  const codeAt = /* @__PURE__ */ new Map();
  markEscapesAndCode(text, mask, codeAt);
  const plain = (i, ch) => i >= 0 && i < n && mask[i] === PLAIN && text[i] === ch;
  const afterText = (i) => i > 0 && !WHITESPACE.test(text[i - 1]);
  const beforeWord = (i) => i < n && WORD.test(text[i]);
  const closers = {
    star1: new Positions(n, (i) => plain(i, "*") && !plain(i - 1, "*") && !plain(i + 1, "*") && afterText(i)),
    star2: new Positions(n, (i) => plain(i, "*") && plain(i + 1, "*") && afterText(i)),
    star3: new Positions(n, (i) => plain(i, "*") && plain(i + 1, "*") && plain(i + 2, "*") && afterText(i)),
    under1: new Positions(n, (i) => plain(i, "_") && !plain(i - 1, "_") && !plain(i + 1, "_") && afterText(i) && !beforeWord(i + 1)),
    under2: new Positions(n, (i) => plain(i, "_") && plain(i + 1, "_") && afterText(i) && !beforeWord(i + 2))
  };
  const urlStops = new Positions(n, (i) => WHITESPACE.test(text[i]) || plain(i, "(") || plain(i, ")"));
  const lineFeeds = new Positions(n, (i) => text[i] === "\n");
  let brackets;
  const closingBracket = (open) => {
    if (brackets === void 0) {
      brackets = /* @__PURE__ */ new Map();
      const stack = [];
      for (let i = 0; i < n; i++) {
        if (plain(i, "["))
          stack.push(i);
        else if (plain(i, "]") && stack.length > 0)
          brackets.set(stack.pop(), i);
      }
    }
    return brackets.get(open);
  };
  const unescaped = (from, to) => {
    let out = "";
    for (let i = from; i < to; i++)
      if (mask[i] !== SKIP)
        out += text[i];
    return out;
  };
  const target = (open, end) => {
    const close = closingBracket(open);
    if (close === void 0 || !plain(close + 1, "("))
      return void 0;
    const paren = urlStops.next(close + 2);
    if (paren >= end || text[paren] !== ")")
      return void 0;
    return { close, paren };
  };
  const walk = (start, end, links) => {
    const out = [];
    let buffer = "";
    const flush = () => {
      if (buffer !== "")
        out.push({ kind: "text", text: buffer });
      buffer = "";
    };
    const span = (i2, size, list, wrap) => {
      const close = list.next(i2 + size + 1);
      if (close + size > end)
        return -1;
      flush();
      out.push(wrap(walk(i2 + size, close, links)));
      return close + size;
    };
    let i = start;
    while (i < end) {
      const state = mask[i];
      const ch = text[i];
      if (state === SKIP) {
        i++;
      } else if (state === LITERAL) {
        buffer += ch;
        i++;
      } else if (state === CODE) {
        const code = codeAt.get(i);
        flush();
        out.push({ kind: "code", text: code.text });
        i = code.end;
      } else if (ch === "\n") {
        const backslash = i > start && mask[i - 1] === PLAIN && text[i - 1] === "\\";
        const spaces = buffer.endsWith("  ");
        buffer = backslash ? buffer.slice(0, -1) : buffer.replace(/[ \t]+$/, "");
        if (backslash || spaces) {
          flush();
          out.push({ kind: "break" });
        } else {
          buffer += "\n";
        }
        i++;
      } else if (ch === "*" || ch === "_") {
        let run = 1;
        const most = ch === "*" ? 3 : 2;
        while (run < most && i + run < end && plain(i + run, ch))
          run++;
        const opens = i + run < end && !WHITESPACE.test(text[i + run]) && (ch === "*" || i === 0 || !WORD.test(text[i - 1]));
        let next = -1;
        if (opens && ch === "*" && run === 3)
          next = span(i, 3, closers.star3, (c) => ({ kind: "strong", children: [{ kind: "em", children: c }] }));
        else if (opens && run === 2)
          next = span(i, 2, ch === "*" ? closers.star2 : closers.under2, (c) => ({ kind: "strong", children: c }));
        else if (opens)
          next = span(i, 1, ch === "*" ? closers.star1 : closers.under1, (c) => ({ kind: "em", children: c }));
        if (next === -1) {
          buffer += ch;
          i++;
        } else {
          i = next;
        }
      } else if (ch === "[" && links) {
        const found = target(i, end);
        if (found === void 0) {
          buffer += ch;
          i++;
          continue;
        }
        const url = unescaped(found.close + 2, found.paren);
        const children = walk(i + 1, found.close, false);
        flush();
        if (linkAllowed(url)) {
          out.push({ kind: "link", url, children });
        } else {
          for (const child of children)
            out.push(child);
          warn(firstLine + lineFeeds.before(i), LINK_WARNING);
        }
        i = found.paren + 1;
      } else if (ch === "!" && plain(i + 1, "[")) {
        const found = target(i + 1, end);
        if (found === void 0) {
          buffer += ch;
          i++;
          continue;
        }
        buffer += unescaped(i + 2, found.close);
        warn(firstLine + lineFeeds.before(i), IMAGE_WARNING);
        i = found.paren + 1;
      } else {
        buffer += ch;
        i++;
      }
    }
    flush();
    return out;
  };
  return walk(0, n, true);
}
function markEscapesAndCode(text, mask, codeAt) {
  const n = text.length;
  const runLength = (from) => {
    let to = from;
    while (to < n && text[to] === "`")
      to++;
    return to - from;
  };
  let lastRun;
  const lastRunOf = (length) => {
    if (lastRun === void 0) {
      lastRun = /* @__PURE__ */ new Map();
      for (let i2 = text.indexOf("`"); i2 !== -1; ) {
        const length2 = runLength(i2);
        lastRun.set(length2, i2);
        i2 = text.indexOf("`", i2 + length2);
      }
    }
    return lastRun.get(length) ?? -1;
  };
  let i = 0;
  while (i < n) {
    const ch = text[i];
    if (ch === "\\" && i + 1 < n && PUNCTUATION.includes(text[i + 1])) {
      mask[i] = SKIP;
      mask[i + 1] = LITERAL;
      i += 2;
    } else if (ch === "`") {
      const length = runLength(i);
      const from = i + length;
      if (lastRunOf(length) < from) {
        i = from;
        continue;
      }
      let close = text.indexOf("`", from);
      for (let found = runLength(close); found !== length; found = runLength(close))
        close = text.indexOf("`", close + found);
      mask.fill(CODE, i, close + length);
      codeAt.set(i, { end: close + length, text: codeText(text.slice(from, close)) });
      i = close + length;
    } else {
      i++;
    }
  }
}
function codeText(raw) {
  const text = raw.replace(/\n/g, " ");
  if (text.length >= 2 && text.startsWith(" ") && text.endsWith(" ") && text.trim() !== "")
    return text.slice(1, -1);
  return text;
}

// node_modules/@danielsimonjr/sciengjs/dist/markdown/reader.js
var MAX_DOCUMENT_WARNINGS = 100;
function indentOf(text) {
  let indent = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === " ")
      indent++;
    else if (text[i] === "	")
      indent += 4;
    else
      break;
  }
  return indent;
}
function blockText(text) {
  return indentOf(text) <= 3 ? text.trimStart() : void 0;
}
function isBlank(text) {
  return text.trim() === "";
}
function headingOf(text) {
  const rest = blockText(text);
  if (rest === void 0)
    return void 0;
  let level = 0;
  while (rest[level] === "#")
    level++;
  if (level < 1 || level > 6)
    return void 0;
  if (level < rest.length && rest[level] !== " " && rest[level] !== "	")
    return void 0;
  let content = rest.slice(level).trim();
  let end = content.length;
  while (end > 0 && content[end - 1] === "#")
    end--;
  if (end === 0 || content[end - 1] === " " || content[end - 1] === "	")
    content = content.slice(0, end).trim();
  return { level, text: content };
}
function fenceOf(text) {
  const rest = blockText(text);
  if (rest === void 0)
    return void 0;
  const char = rest[0];
  if (char !== "`" && char !== "~")
    return void 0;
  let length = 0;
  while (rest[length] === char)
    length++;
  if (length < 3)
    return void 0;
  const info = rest.slice(length).trim();
  if (char === "`" && info.includes("`"))
    return void 0;
  return { char, length, indent: indentOf(text), language: info.split(/[ \t]/, 1)[0] };
}
function closesFence(text, fence) {
  const rest = blockText(text);
  if (rest === void 0)
    return false;
  let length = 0;
  while (rest[length] === fence.char)
    length++;
  return length >= fence.length && rest.slice(length).trim() === "";
}
function isRule(text) {
  const rest = blockText(text);
  if (rest === void 0)
    return false;
  const char = rest[0];
  if (char !== "*" && char !== "-" && char !== "_")
    return false;
  let count = 0;
  for (const ch of rest) {
    if (ch === char)
      count++;
    else if (ch !== " " && ch !== "	")
      return false;
  }
  return count >= 3;
}
function isQuote(text) {
  return blockText(text)?.startsWith(">") === true;
}
function markerOf(text) {
  const rest = text.trimStart();
  let at = 0;
  let ordered = false;
  let start = 1;
  if (rest[0] === "-" || rest[0] === "*" || rest[0] === "+") {
    at = 1;
  } else {
    while (at < 10 && rest.charCodeAt(at) >= 48 && rest.charCodeAt(at) <= 57)
      at++;
    if (at < 1 || at > 9 || rest[at] !== "." && rest[at] !== ")")
      return void 0;
    ordered = true;
    start = Number(rest.slice(0, at));
    at++;
  }
  if (rest[at] !== " " && rest[at] !== "	")
    return void 0;
  const content = rest.slice(at).trim();
  return content === "" ? void 0 : { ordered, start, text: content };
}
function cellsOf(text) {
  let row = text.trim();
  if (row.startsWith("|"))
    row = row.slice(1);
  const cells = [];
  let cell = "";
  for (let i = 0; i < row.length; i++) {
    if (row[i] === "\\" && row[i + 1] === "|") {
      cell += "|";
      i++;
    } else if (row[i] === "|") {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += row[i];
    }
  }
  if (cell.trim() !== "")
    cells.push(cell.trim());
  return cells;
}
function alignmentOf(text) {
  const cells = cellsOf(text);
  const align = [];
  for (const cell of cells) {
    if (!/^:?-+:?$/.test(cell))
      return void 0;
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    align.push(left && right ? "center" : left ? "left" : right ? "right" : "");
  }
  return align.length === 0 ? void 0 : align;
}
function tableAt(lines, at) {
  const header = lines[at];
  const delimiter = lines[at + 1];
  if (delimiter === void 0 || !header.text.includes("|"))
    return void 0;
  const align = alignmentOf(delimiter.text);
  return align !== void 0 && align.length === cellsOf(header.text).length ? align : void 0;
}
function startsOtherBlock(text) {
  return headingOf(text) !== void 0 || fenceOf(text) !== void 0 || isRule(text) || isQuote(text);
}
function readMarkdown(source) {
  const warnings = [];
  let hidden = 0;
  const warn = (line, message) => {
    if (warnings.length < MAX_DOCUMENT_WARNINGS)
      warnings.push(`line ${line}: ${message}`);
    else
      hidden++;
  };
  const inline = (text, line) => readInline(text, line, warn);
  const readList = (lines2, from, first) => {
    const block = { kind: "list", ordered: first.ordered, start: first.start, items: [] };
    const open = [];
    const close = (level) => {
      while (open.length > level) {
        const done = open.pop();
        done.item.inlines = inline(done.texts.join("\n"), done.line);
      }
    };
    const add = (list, level, marker, line) => {
      close(level);
      const item = { inlines: [] };
      list.items.push(item);
      open.push({ item, texts: [marker.text], line });
    };
    let i = from;
    let afterBlank = false;
    for (; i < lines2.length; i++) {
      const { text, line } = lines2[i];
      if (isBlank(text)) {
        afterBlank = true;
        continue;
      }
      const marker = isRule(text) ? void 0 : markerOf(text);
      if (marker !== void 0 && indentOf(text) >= 2 && open.length > 0) {
        const parent = open[0].item;
        parent.list ??= { kind: "list", ordered: marker.ordered, start: marker.start, items: [] };
        add(parent.list, 1, marker, line);
      } else if (marker !== void 0 && marker.ordered === block.ordered) {
        add(block, 0, marker, line);
      } else if (marker !== void 0 || afterBlank || startsOtherBlock(text)) {
        break;
      } else {
        open[open.length - 1].texts.push(text.trim());
      }
      afterBlank = false;
    }
    close(0);
    return { block, next: i };
  };
  const readBlocks = (lines2, depth) => {
    const blocks = [];
    let i = 0;
    while (i < lines2.length) {
      const { text, line } = lines2[i];
      if (isBlank(text)) {
        i++;
        continue;
      }
      const heading = headingOf(text);
      if (heading !== void 0) {
        blocks.push({ kind: "heading", level: heading.level, inlines: inline(heading.text, line) });
        i++;
        continue;
      }
      const fence = fenceOf(text);
      if (fence !== void 0) {
        let body = "";
        for (i++; i < lines2.length && !closesFence(lines2[i].text, fence); i++) {
          const raw = lines2[i].text;
          let cut = 0;
          while (cut < fence.indent && raw[cut] === " ")
            cut++;
          body += raw.slice(cut) + "\n";
        }
        i++;
        blocks.push({ kind: "code", language: fence.language, text: body, line });
        continue;
      }
      if (isRule(text)) {
        blocks.push({ kind: "rule" });
        i++;
        continue;
      }
      if (isQuote(text)) {
        if (depth >= MAX_NESTING)
          throw nestingError("block quote", line);
        const inner = [];
        for (; i < lines2.length && isQuote(lines2[i].text); i++) {
          const rest = lines2[i].text.trimStart().slice(1);
          inner.push({ text: rest.startsWith(" ") ? rest.slice(1) : rest, line: lines2[i].line });
        }
        blocks.push({ kind: "quote", blocks: readBlocks(inner, depth + 1) });
        continue;
      }
      const align = tableAt(lines2, i);
      if (align !== void 0) {
        const row = (at) => {
          const cells = cellsOf(lines2[at].text);
          return align.map((_, column) => inline(cells[column] ?? "", lines2[at].line));
        };
        const head = row(i);
        const rows = [];
        for (i += 2; i < lines2.length && !isBlank(lines2[i].text); i++)
          rows.push(row(i));
        blocks.push({ kind: "table", align, head, rows });
        continue;
      }
      const marker = indentOf(text) <= 3 ? markerOf(text) : void 0;
      if (marker !== void 0) {
        const list = readList(lines2, i, marker);
        blocks.push(list.block);
        i = list.next;
        continue;
      }
      const texts = [text.trimStart()];
      for (i++; i < lines2.length; i++) {
        const next = lines2[i].text;
        if (isBlank(next) || startsOtherBlock(next) || tableAt(lines2, i) !== void 0)
          break;
        const item = indentOf(next) <= 3 ? markerOf(next) : void 0;
        if (item !== void 0 && (!item.ordered || item.start === 1))
          break;
        texts.push(next.trimStart());
      }
      blocks.push({ kind: "paragraph", inlines: inline(texts.join("\n").trimEnd(), line) });
    }
    return blocks;
  };
  const lines = source.replace(/\r\n?/g, "\n").split("\n").map((text, index) => ({ text, line: index + 1 }));
  return { blocks: readBlocks(lines, 0), warnings, hidden };
}

export {
  MAX_DOCUMENT_WARNINGS,
  readMarkdown
};
