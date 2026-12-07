import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  count
} from "./chunk-CW455UDL.mjs";
import {
  BROWSER_HEADERS,
  NATIVE_HEADERS
} from "./chunk-MSMYPKLX.mjs";
import {
  MAX_NESTING,
  nestingError
} from "./chunk-H343SDQN.mjs";
import {
  dotToSvg
} from "./chunk-FPAFDKFY.mjs";
import {
  escapeDot,
  escapeRecord
} from "./chunk-AX43IZZD.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  escapeXml,
  sanitizeSvg,
  xmlSafe
} from "./chunk-5GOVO7M7.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/common.js
var BROWSER_TYPES = new Set(BROWSER_HEADERS);
function readLenient(options, extra) {
  let lenient = false;
  for (const [key, value] of Object.entries(options)) {
    if (value === void 0)
      continue;
    if (key === "lenient") {
      if (typeof value !== "boolean") {
        throw new RenderError("E_INPUT", "option lenient must be true or false");
      }
      lenient = value;
    } else if (!extra.includes(key)) {
      throw new RenderError("E_INPUT", `mermaid takes no option ${key}`);
    }
  }
  return lenient;
}
function outside(ctx, row, why) {
  if (!ctx.lenient) {
    throw inputError(row.number, `${why}: "${row.text}"`, row.column);
  }
  ctx.warnings.push(`line ${row.number}: skipped the unsupported construct "${row.text}"`);
}
function prepare(source, options, extra = []) {
  const ctx = { lenient: readLenient(options, extra), warnings: [] };
  const content = scanContent(source, ctx);
  return headerOf(content, ctx);
}
function routesToBrowser(source) {
  const raw = source.split(/\r?\n/);
  for (let index = 0; index < raw.length; index += 1) {
    const text = (raw[index] ?? "").trim();
    if (text === "" || text.startsWith("%%"))
      continue;
    if (text === "---") {
      const close = raw.findIndex((line, at) => at > index && line.trim() === "---");
      if (close < 0)
        return false;
      index = close;
      continue;
    }
    return BROWSER_TYPES.has(text.split(/\s+/)[0] ?? "");
  }
  return false;
}
function scanContent(source, ctx) {
  const raw = source.split(/\r?\n/);
  const content = [];
  for (let index = 0; index < raw.length; index += 1) {
    const number = index + 1;
    const full = raw[index] ?? "";
    const text = full.trim();
    const column = full.length - full.trimStart().length + 1;
    if (text === "")
      continue;
    if (content.length === 0 && text === "---") {
      const close = raw.findIndex((line, at) => at > index && line.trim() === "---");
      if (close < 0) {
        throw inputError(number, "the front matter is not closed by a line of three dashes", column);
      }
      outside(ctx, { number, column, text }, "the front matter is outside the supported grammar");
      index = close;
      continue;
    }
    if (text.startsWith("%%{")) {
      outside(ctx, { number, column, text }, "a directive is outside the supported grammar");
      continue;
    }
    if (text.startsWith("%%"))
      continue;
    if (xmlSafe(text) !== text) {
      ctx.warnings.push(`line ${number}: ${FORBIDDEN_CHAR_WARNING}`);
    }
    content.push({ number, column, text });
  }
  return content;
}
function headerOf(content, ctx) {
  const head = content[0];
  if (head === void 0) {
    throw new RenderError("E_INPUT", "the source names no Mermaid diagram type");
  }
  const word = head.text.split(/\s+/)[0] ?? "";
  const kind = NATIVE_HEADERS.get(head.text);
  if (kind !== void 0) {
    return { kind, headerLine: head.number, headerColumn: head.column, lines: content.slice(1), lenient: ctx.lenient, warnings: ctx.warnings };
  }
  if (BROWSER_TYPES.has(word)) {
    throw new RenderError("E_UNSUPPORTED", `line ${head.number}: ${word} diagrams need the browser stage; the native layouts draw classDiagram, stateDiagram-v2 and sequenceDiagram`, { line: head.number, column: head.column });
  }
  if (NATIVE_HEADERS.has(word)) {
    throw inputError(head.number, `the header ${word} takes no other text on its line`, head.column);
  }
  throw inputError(head.number, `"${head.text}" does not name a Mermaid diagram type that this release draws`, head.column);
}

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

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/class.js
var ARROW_SPECS = [
  ["<|--", { dashed: false, tail: "triangle", head: "none" }],
  ["*--", { dashed: false, tail: "filled-diamond", head: "none" }],
  ["o--", { dashed: false, tail: "diamond", head: "none" }],
  ["<--", { dashed: false, tail: "arrow", head: "none" }],
  ["<|..", { dashed: true, tail: "triangle", head: "none" }],
  ["<..", { dashed: true, tail: "arrow", head: "none" }],
  ["--|>", { dashed: false, tail: "none", head: "triangle" }],
  ["--*", { dashed: false, tail: "none", head: "filled-diamond" }],
  ["--o", { dashed: false, tail: "none", head: "diamond" }],
  ["-->", { dashed: false, tail: "none", head: "arrow" }],
  ["..|>", { dashed: true, tail: "none", head: "triangle" }],
  ["..>", { dashed: true, tail: "none", head: "arrow" }],
  ["--", { dashed: false, tail: "none", head: "none" }],
  ["..", { dashed: true, tail: "none", head: "none" }]
];
var ARROW_TABLE = new Map(ARROW_SPECS);
var ARROW_TOKENS = [...ARROW_SPECS].sort((left, right) => right[0].length - left[0].length).map(([token]) => token);
var MEMBER_PATTERN = /^([A-Za-z_][A-Za-z0-9_]*) *:(.*)$/;
var CLASS_PATTERN = /^class ([A-Za-z_][A-Za-z0-9_]*)(?:~([A-Za-z0-9_ ,]+)~)?(?:( *\{)| *\{([^{}]*)\})?$/;
var DIRECTION_PATTERN = /^direction (TB|BT|LR|RL)$/;
function parseClassDiagram(src) {
  let direction = "TB";
  let sawDirection = false;
  const classes = [];
  const relations = [];
  const byName = /* @__PURE__ */ new Map();
  let open;
  const ensureClass = (name, line) => {
    const existing = byName.get(name);
    if (existing !== void 0) {
      return existing;
    }
    const created = { name, generic: void 0, members: [], line };
    byName.set(name, created);
    classes.push(created);
    return created;
  };
  const lines = src.lines;
  for (const line of lines) {
    const text = line.text;
    if (open !== void 0) {
      if (text === "}") {
        open = void 0;
      } else if (text.includes("{") || text.includes("}")) {
        outside(src, line, "a brace inside a class body is outside the supported grammar");
      } else {
        byName.get(open.name).members.push(text.trim());
      }
      continue;
    }
    const relation = readRelation(text);
    if (relation !== void 0) {
      const { from, to, token } = relation;
      const arrow = ARROW_TABLE.get(token);
      const rawLabel = relation.label;
      relations.push({
        from,
        to,
        token,
        arrow: { dashed: arrow.dashed, tail: arrow.tail, head: arrow.head },
        fromCardinality: relation.fromCardinality,
        toCardinality: relation.toCardinality,
        label: rawLabel === void 0 ? void 0 : rawLabel.trim(),
        line: line.number
      });
      ensureClass(from, line.number);
      ensureClass(to, line.number);
      continue;
    }
    const member = MEMBER_PATTERN.exec(text);
    if (member !== null) {
      const memberText = member[2].trim();
      if (memberText !== "") {
        ensureClass(member[1], line.number).members.push(memberText);
        continue;
      }
    }
    const declaration = CLASS_PATTERN.exec(text);
    if (declaration !== null) {
      const name = declaration[1];
      const generic = declaration[2];
      const existing = byName.get(name);
      if (existing === void 0) {
        const created = { name, generic, members: [], line: line.number };
        byName.set(name, created);
        classes.push(created);
      } else if (generic !== void 0) {
        existing.generic = generic;
      }
      const inline = declaration[4]?.trim();
      if (inline !== void 0 && inline !== "") {
        byName.get(name).members.push(inline);
      }
      if (declaration[3] !== void 0) {
        open = { name, line: line.number, column: line.column };
      }
      continue;
    }
    const directionLine = DIRECTION_PATTERN.exec(text);
    if (directionLine !== null) {
      if (sawDirection) {
        outside(src, line, "a second direction line is outside the supported grammar");
        continue;
      }
      const value = directionLine[1];
      if (value === "TB" || value === "BT" || value === "LR" || value === "RL") {
        direction = value;
        sawDirection = true;
      }
      continue;
    }
    outside(src, line, "a construct is outside the supported grammar");
  }
  if (open !== void 0) {
    if (src.lenient) {
      src.warnings.push(`line ${open.line}: the body of class ${open.name} is not closed by a line with }; its members run to the end of the source`);
    } else {
      throw inputError(open.line, `the body of class ${open.name} is not closed by a line with }`, open.column);
    }
  }
  if (classes.length === 0 && relations.length === 0) {
    throw inputError(src.headerLine, "the diagram holds no class or relation", src.headerColumn);
  }
  return { direction, classes, relations };
}
var DOT_MARKERS = {
  none: "none",
  arrow: "normal",
  triangle: "empty",
  diamond: "odiamond",
  "filled-diamond": "diamond"
};
function memberDisplay(text) {
  return escapeRecord(text.replace(/~([^~]*)~/g, "<$1>"));
}
function classToDot(model) {
  const out = [];
  out.push("digraph classDiagram {");
  out.push(`  rankdir=${model.direction};`);
  out.push("  node [shape=record];");
  for (const cls of model.classes) {
    const display = cls.generic === void 0 ? cls.name : `${cls.name}<${cls.generic}>`;
    const label = cls.members.length === 0 ? escapeRecord(display) : `${escapeRecord(display)}|${cls.members.map((member) => `${memberDisplay(member)}\\l`).join("")}`;
    out.push(`  "${escapeDot(cls.name)}" [label="{${label}}"];`);
  }
  for (const rel of model.relations) {
    const attrs = [];
    if (rel.arrow.dashed) {
      attrs.push("style=dashed");
    }
    if (rel.arrow.tail === "none" && rel.arrow.head === "none") {
      attrs.push("dir=none");
    } else {
      attrs.push("dir=both", `arrowtail=${DOT_MARKERS[rel.arrow.tail]}`, `arrowhead=${DOT_MARKERS[rel.arrow.head]}`);
    }
    if (rel.fromCardinality !== void 0) {
      attrs.push(`taillabel="${escapeDot(rel.fromCardinality)}"`);
    }
    if (rel.toCardinality !== void 0) {
      attrs.push(`headlabel="${escapeDot(rel.toCardinality)}"`);
    }
    if (rel.label !== void 0) {
      attrs.push(`label="${escapeDot(rel.label)}"`);
    }
    out.push(`  "${escapeDot(rel.from)}" -> "${escapeDot(rel.to)}" [${attrs.join(", ")}];`);
  }
  out.push("}");
  return out.join("\n") + "\n";
}
function readCardinality(r) {
  if (!r.literal('"'))
    return void 0;
  const start = r.at;
  while (!r.atEnd() && r.text[r.at] !== '"')
    r.literal(r.text[r.at]);
  const text = r.text.slice(start, r.at);
  return r.literal('" ') ? text : null;
}
function readRelation(text) {
  const r = new LineReader(text);
  const from = r.id(false);
  if (from === void 0 || r.blanks(true) === 0)
    return void 0;
  const fromCardinality = readCardinality(r);
  if (fromCardinality === null)
    return void 0;
  const token = r.oneOf(ARROW_TOKENS);
  if (token === void 0 || r.blanks(true) === 0)
    return void 0;
  const toCardinality = readCardinality(r);
  if (toCardinality === null)
    return void 0;
  const to = r.id(false);
  if (to === void 0)
    return void 0;
  if (r.atEnd())
    return { from, fromCardinality, token, toCardinality, to, label: void 0 };
  const label = readLabel(r, 0, true);
  return label === void 0 ? void 0 : { from, fromCardinality, token, toCardinality, to, label };
}

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/sequence.js
var ID_SOURCE = "[A-Za-z_][A-Za-z0-9_]*(?:-[A-Za-z0-9_]+)*";
var ACTIVATION_RE = new RegExp(`^(activate|deactivate)[ \\t]+(${ID_SOURCE})$`);
var END_RE = /^end$/;
var SUPPORTED_BLOCKS = ["loop", "alt", "par"];
var BRANCH_WORDS = ["else", "and"];
var UNSUPPORTED_BLOCKS = ["opt", "critical", "break", "rect"];
var ANY_BLOCK = [...SUPPORTED_BLOCKS, ...UNSUPPORTED_BLOCKS];
var NOTE_PLACES = ["left of", "right of", "over"];
var PARTICIPANT_WORDS = ["participant", "actor"];
var ARROWS = ["-->>", "->>", "-->", "->"];
function parseSequenceDiagram(src) {
  const participants = [];
  const byId = /* @__PURE__ */ new Map();
  const active = /* @__PURE__ */ new Map();
  const rootEvents = [];
  const blocks = [];
  const openedAt = /* @__PURE__ */ new Map();
  let skipDepth = 0;
  const activeOf = (id) => active.get(id) ?? 0;
  const ensure = (id, createdOn) => {
    const existing = byId.get(id);
    if (existing)
      return;
    const participant = { id, label: id, line: createdOn };
    byId.set(id, participant);
    participants.push(participant);
  };
  const container = () => {
    const top = blocks[blocks.length - 1];
    if (!top)
      return rootEvents;
    const branch = top.branches[top.branches.length - 1];
    return branch ? branch.events : rootEvents;
  };
  for (const row of src.lines) {
    const line = row.number;
    const text = row.text;
    if (skipDepth > 0) {
      if (readKeywordLine(text, ANY_BLOCK) !== void 0)
        skipDepth += 1;
      else if (text === "end")
        skipDepth -= 1;
      continue;
    }
    const p = readParticipant(text);
    if (p) {
      const { id, alias } = p;
      const existing = byId.get(id);
      if (existing) {
        if (alias !== void 0)
          existing.label = alias.trim();
      } else {
        const participant = { id, label: alias !== void 0 ? alias.trim() : id, line };
        byId.set(id, participant);
        participants.push(participant);
      }
      continue;
    }
    let m = ACTIVATION_RE.exec(text);
    if (m) {
      const id = m[2];
      if (m[1] === "activate") {
        ensure(id, line);
        active.set(id, activeOf(id) + 1);
        container().push({ kind: "activate", id, line });
      } else if (activeOf(id) === 0) {
        outside(src, row, id + " is not active");
      } else {
        active.set(id, activeOf(id) - 1);
        container().push({ kind: "deactivate", id, line });
      }
      continue;
    }
    const note = readNote(text);
    if (note) {
      const { where, second } = note;
      if (where !== "over" && second !== void 0) {
        outside(src, row, "a note on the left or right names one participant");
        continue;
      }
      const ids = [note.first];
      if (second !== void 0)
        ids.push(second);
      for (const id of ids)
        ensure(id, line);
      container().push({
        kind: "note",
        position: where === "left of" ? "left" : where === "right of" ? "right" : "over",
        ids,
        text: note.body.trim(),
        line
      });
      continue;
    }
    const opener = readKeywordLine(text, SUPPORTED_BLOCKS);
    if (opener) {
      const label = opener.rest.trim();
      const block = {
        kind: "block",
        type: opener.word,
        line,
        branches: [{ label, line, events: [] }]
      };
      if (blocks.length >= MAX_NESTING)
        throw nestingError("sequence diagram", line, row.column);
      container().push(block);
      blocks.push(block);
      openedAt.set(block, row.column);
      continue;
    }
    const branch = readKeywordLine(text, BRANCH_WORDS);
    if (branch) {
      const word = branch.word;
      const needed = word === "else" ? "alt" : "par";
      const top = blocks[blocks.length - 1];
      if (!top || top.type !== needed) {
        outside(src, row, word + " has no open " + needed + " block");
        continue;
      }
      top.branches.push({ label: branch.rest.trim(), line, events: [] });
      continue;
    }
    if (END_RE.test(text)) {
      const top = blocks[blocks.length - 1];
      if (!top) {
        outside(src, row, "end has no open block");
        continue;
      }
      blocks.pop();
      continue;
    }
    if (readKeywordLine(text, UNSUPPORTED_BLOCKS) !== void 0) {
      outside(src, row, "a block is outside the supported grammar");
      skipDepth = 1;
      continue;
    }
    const message = readMessage(text);
    if (message) {
      const { from, token, marker, to } = message;
      const body = message.body.trim();
      if (body === "") {
        outside(src, row, "a message has no text");
        continue;
      }
      if (marker === "-" && activeOf(from) === 0) {
        outside(src, row, from + " is not active");
        continue;
      }
      ensure(from, line);
      ensure(to, line);
      let activateTarget = false;
      let deactivateSource = false;
      if (marker === "+") {
        active.set(to, activeOf(to) + 1);
        activateTarget = true;
      } else if (marker === "-") {
        active.set(from, activeOf(from) - 1);
        deactivateSource = true;
      }
      container().push({
        kind: "message",
        from,
        to,
        token,
        dashed: token.startsWith("--"),
        arrowhead: token.endsWith(">>"),
        text: body,
        activateTarget,
        deactivateSource,
        line
      });
      continue;
    }
    outside(src, row, "a construct is outside the supported grammar");
  }
  let open = blocks.pop();
  while (open) {
    if (src.lenient) {
      src.warnings.push("line " + open.line + ": the " + open.type + " block is not closed by an end line; it runs to the end of the source");
    } else {
      throw inputError(open.line, "the " + open.type + " block is not closed by an end line", openedAt.get(open));
    }
    open = blocks.pop();
  }
  if (participants.length === 0) {
    throw inputError(src.headerLine, "the diagram holds no participant or message", src.headerColumn);
  }
  return { participants, events: rootEvents };
}
function readParticipant(text) {
  const r = new LineReader(text);
  if (r.oneOf(PARTICIPANT_WORDS) === void 0 || r.blanks() === 0)
    return void 0;
  const id = r.id(true);
  if (id === void 0)
    return void 0;
  if (r.atEnd())
    return { id, alias: void 0 };
  if (r.blanks() === 0 || !r.literal("as") || r.blanks() === 0)
    return void 0;
  const alias = r.rest();
  return alias === void 0 || alias === "" ? void 0 : { id, alias };
}
function readNote(text) {
  const r = new LineReader(text);
  if (!r.literal("Note") || r.blanks() === 0)
    return void 0;
  const where = r.oneOf(NOTE_PLACES);
  if (where === void 0 || r.blanks() === 0)
    return void 0;
  const first = r.id(true);
  if (first === void 0)
    return void 0;
  r.blanks();
  let second;
  if (r.literal(",")) {
    r.blanks();
    second = r.id(true);
    if (second === void 0)
      return void 0;
  }
  const body = readLabel(r, 0);
  return body === void 0 ? void 0 : { where, first, second, body };
}
function readMessage(text) {
  const r = new LineReader(text);
  const from = r.id(true);
  if (from === void 0)
    return void 0;
  r.blanks();
  const token = r.oneOf(ARROWS);
  if (token === void 0)
    return void 0;
  r.blanks();
  const marker = r.oneOf(["+", "-"]) ?? "";
  if (marker !== "")
    r.blanks();
  const to = r.id(true);
  if (to === void 0)
    return void 0;
  r.blanks();
  if (!r.literal(":"))
    return void 0;
  const body = r.rest();
  return body === void 0 ? void 0 : { from, token, marker, to, body };
}

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/sequence-layout.js
var MARGIN = 20;
var BOX_HEIGHT = 36;
var BOX_MIN_WIDTH = 100;
var BOX_PADDING = 20;
var CHAR_WIDTH = 8;
var COLUMN_MIN_GAP = 180;
var COLUMN_EDGE_GAP = 40;
var ROW_HEIGHT = 30;
var SELF_LOOP_WIDTH = 30;
var SELF_LOOP_HEIGHT = 20;
var ACTIVATION_WIDTH = 10;
var NOTE_MIN_WIDTH = 80;
var NOTE_PADDING = 16;
var NOTE_HEIGHT = 24;
var NOTE_GAP = 10;
var NOTE_OVER_SIDE = 30;
var BLOCK_HEADER = 40;
var BLOCK_BOTTOM = 10;
var BLOCK_SIDE = 30;
var FONT_SIZE = 14;
function textWidth(value) {
  return value.length * CHAR_WIDTH;
}
function spanX(extent, first, second) {
  const low = first <= second ? first : second;
  const high = first <= second ? second : first;
  if (low < extent.minX)
    extent.minX = low;
  if (high > extent.maxX)
    extent.maxX = high;
}
function spanText(extent, x, value, anchor) {
  const width = textWidth(value);
  if (anchor === "middle")
    spanX(extent, x - width / 2, x + width / 2);
  else
    spanX(extent, x, x + width);
}
function participantWidth(label) {
  return Math.max(BOX_MIN_WIDTH, textWidth(label) + BOX_PADDING);
}
function layoutSequence(model) {
  const centers = /* @__PURE__ */ new Map();
  let prevCenter = 0;
  let prevHalf = 0;
  for (let index = 0; index < model.participants.length; index += 1) {
    const participant = model.participants[index];
    const half = participantWidth(participant.label) / 2;
    const center = index === 0 ? MARGIN + half : prevCenter + Math.max(COLUMN_MIN_GAP, prevHalf + half + COLUMN_EDGE_GAP);
    centers.set(participant.id, center);
    prevCenter = center;
    prevHalf = half;
  }
  let minCenter = 0;
  let maxCenter = 0;
  if (model.participants.length > 0) {
    minCenter = centers.get(model.participants[0].id);
    maxCenter = minCenter;
    for (const participant of model.participants) {
      const center = centers.get(participant.id);
      if (center < minCenter)
        minCenter = center;
      if (center > maxCenter)
        maxCenter = center;
    }
  }
  const extent = { minX: Infinity, maxX: -Infinity };
  let cursor = MARGIN + BOX_HEIGHT + ROW_HEIGHT;
  let rowCount = 0;
  const stacks = /* @__PURE__ */ new Map();
  const frames = [];
  const lifelines = [];
  const activations = [];
  const notes = [];
  const messages = [];
  const boxes = [];
  function centerOf(id) {
    return centers.get(id);
  }
  function pushActivation(id, start) {
    const stack = stacks.get(id);
    if (!stack) {
      stacks.set(id, [{ start, depth: 0 }]);
      return;
    }
    stack.push({ start, depth: stack.length });
  }
  function drawActivation(id, entry, end) {
    const center = centerOf(id);
    const x = center + entry.depth * ACTIVATION_WIDTH / 2 - ACTIVATION_WIDTH / 2;
    const height = Math.max(end - entry.start, ROW_HEIGHT / 2);
    activations.push(`<rect x="${x}" y="${entry.start}" width="${ACTIVATION_WIDTH}" height="${height}" fill="#eeeeee" stroke="#000000" data-scieng-kind="activation" data-scieng-id="${escapeXml(id)}"/>`);
    spanX(extent, x, x + ACTIVATION_WIDTH);
  }
  function popActivation(id, end) {
    const stack = stacks.get(id);
    if (!stack || stack.length === 0)
      return;
    drawActivation(id, stack.pop(), end);
  }
  function drawMessage(message, y, row) {
    const dash = message.dashed ? ` stroke-dasharray="4 3"` : "";
    if (message.from !== message.to) {
      const from = centerOf(message.from);
      const to = centerOf(message.to);
      messages.push(`<line x1="${from}" y1="${y}" x2="${to}" y2="${y}" stroke="#000000"${dash} data-scieng-kind="message" data-scieng-row="${row}" data-scieng-line="${message.line}"/>`);
      spanX(extent, from, to);
      if (message.arrowhead) {
        const direction = to > from ? 1 : -1;
        const tail = to - 10 * direction;
        messages.push(`<polygon points="${to},${y} ${tail},${y - 5} ${tail},${y + 5}" fill="#000000"/>`);
        spanX(extent, to, tail);
      }
      const mid = (from + to) / 2;
      messages.push(`<text x="${mid}" y="${y - 6}" text-anchor="middle" font-size="${FONT_SIZE}">${escapeXml(message.text)}</text>`);
      spanText(extent, mid, message.text, "middle");
      return;
    }
    const center = centerOf(message.from);
    messages.push(`<path d="M ${center} ${y} H ${center + SELF_LOOP_WIDTH} V ${y + SELF_LOOP_HEIGHT} H ${center}" fill="none" stroke="#000000"${dash} data-scieng-kind="message" data-scieng-row="${row}" data-scieng-line="${message.line}"/>`);
    spanX(extent, center, center + SELF_LOOP_WIDTH);
    if (message.arrowhead) {
      messages.push(`<polygon points="${center},${y + SELF_LOOP_HEIGHT} ${center + 10},${y + SELF_LOOP_HEIGHT - 5} ${center + 10},${y + SELF_LOOP_HEIGHT + 5}" fill="#000000"/>`);
      spanX(extent, center, center + 10);
    }
    const textX = center + 36;
    messages.push(`<text x="${textX}" y="${y + 4}" text-anchor="start" font-size="${FONT_SIZE}">${escapeXml(message.text)}</text>`);
    spanText(extent, textX, message.text, "start");
  }
  function drawNote(position, ids, text, line, top) {
    let x;
    let width;
    if (position === "over" && ids.length >= 2) {
      const first = centerOf(ids[0]);
      const second = centerOf(ids[1]);
      x = Math.min(first, second) - NOTE_OVER_SIDE;
      width = Math.max(NOTE_MIN_WIDTH, Math.abs(second - first) + 2 * NOTE_OVER_SIDE);
    } else {
      width = Math.max(NOTE_MIN_WIDTH, textWidth(text) + NOTE_PADDING);
      const anchor = centerOf(ids[0]);
      if (position === "left")
        x = anchor - NOTE_GAP - width;
      else if (position === "right")
        x = anchor + NOTE_GAP;
      else
        x = anchor - width / 2;
    }
    notes.push(`<rect x="${x}" y="${top}" width="${width}" height="${NOTE_HEIGHT}" fill="#ffffcc" stroke="#000000" data-scieng-kind="note" data-scieng-line="${line}"/>`);
    spanX(extent, x, x + width);
    const textX = x + width / 2;
    notes.push(`<text x="${textX}" y="${top + 16}" text-anchor="middle" font-size="${FONT_SIZE}">${escapeXml(text)}</text>`);
    spanText(extent, textX, text, "middle");
  }
  function drawBlock(block) {
    const x = minCenter - BLOCK_SIDE;
    const width = maxCenter - minCenter + 2 * BLOCK_SIDE;
    const frameTop = cursor;
    cursor += BLOCK_HEADER;
    for (let index = 0; index < block.branches.length; index += 1) {
      const branch = block.branches[index];
      if (index > 0) {
        const dividerY = cursor;
        frames.push(`<line x1="${x}" y1="${dividerY}" x2="${x + width}" y2="${dividerY}" stroke="#000000" stroke-dasharray="6 4" data-scieng-kind="divider" data-scieng-line="${branch.line}"/>`);
        spanX(extent, x, x + width);
        const head = block.type === "alt" ? "else" : "and";
        const heading2 = branch.label.length > 0 ? `${head} ${branch.label}` : head;
        frames.push(`<text x="${x + 6}" y="${dividerY + 14}" font-size="${FONT_SIZE}">${escapeXml(heading2)}</text>`);
        spanText(extent, x + 6, heading2, "start");
        cursor += BLOCK_HEADER;
      }
      walkEvents(branch.events);
    }
    const frameBottom = cursor + BLOCK_BOTTOM;
    frames.push(`<rect x="${x}" y="${frameTop}" width="${width}" height="${frameBottom - frameTop}" fill="none" stroke="#000000" data-scieng-kind="block" data-scieng-type="${block.type}" data-scieng-line="${block.line}"/>`);
    spanX(extent, x, x + width);
    const firstBranch = block.branches[0];
    const heading = firstBranch && firstBranch.label.length > 0 ? `${block.type} ${firstBranch.label}` : block.type;
    frames.push(`<text x="${x + 6}" y="${frameTop + 14}" font-size="${FONT_SIZE}">${escapeXml(heading)}</text>`);
    spanText(extent, x + 6, heading, "start");
    cursor = frameBottom + ROW_HEIGHT;
  }
  function walkEvents(events) {
    for (const event of events) {
      if (event.kind === "message") {
        const y = cursor;
        const row = rowCount;
        rowCount += 1;
        if (event.deactivateSource)
          popActivation(event.from, y);
        if (event.activateTarget)
          pushActivation(event.to, y);
        drawMessage(event, y, row);
        cursor += event.from === event.to ? ROW_HEIGHT + SELF_LOOP_HEIGHT : ROW_HEIGHT;
      } else if (event.kind === "note") {
        drawNote(event.position, event.ids, event.text, event.line, cursor);
        cursor += ROW_HEIGHT;
      } else if (event.kind === "activate") {
        pushActivation(event.id, cursor);
      } else if (event.kind === "deactivate") {
        popActivation(event.id, cursor);
      } else {
        drawBlock(event);
      }
    }
  }
  walkEvents(model.events);
  const finalCursor = cursor;
  for (const participant of model.participants) {
    const stack = stacks.get(participant.id);
    if (!stack)
      continue;
    for (const entry of stack)
      drawActivation(participant.id, entry, finalCursor);
    stack.length = 0;
  }
  for (const participant of model.participants) {
    const center = centers.get(participant.id);
    lifelines.push(`<line x1="${center}" y1="${MARGIN + BOX_HEIGHT}" x2="${center}" y2="${finalCursor}" stroke="#888888" stroke-dasharray="4 4" data-scieng-kind="lifeline" data-scieng-id="${escapeXml(participant.id)}"/>`);
    spanX(extent, center, center);
  }
  for (const participant of model.participants) {
    const center = centers.get(participant.id);
    const width = participantWidth(participant.label);
    boxes.push(`<rect x="${center - width / 2}" y="${MARGIN}" width="${width}" height="${BOX_HEIGHT}" rx="4" fill="#ffffff" stroke="#000000" data-scieng-kind="participant" data-scieng-id="${escapeXml(participant.id)}"/>`);
    spanX(extent, center - width / 2, center + width / 2);
    boxes.push(`<text x="${center}" y="${MARGIN + 22}" text-anchor="middle" font-size="${FONT_SIZE}">${escapeXml(participant.label)}</text>`);
    spanText(extent, center, participant.label, "middle");
  }
  const minX = Number.isFinite(extent.minX) ? extent.minX : 0;
  const maxX = Number.isFinite(extent.maxX) ? extent.maxX : 0;
  const root = `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX - minX + 2 * MARGIN}" height="${finalCursor + MARGIN}" viewBox="${minX - MARGIN} 0 ${maxX - minX + 2 * MARGIN} ${finalCursor + MARGIN}">`;
  const lines = [root];
  lines.push(...frames);
  lines.push(...lifelines);
  lines.push(...activations);
  lines.push(...notes);
  lines.push(...messages);
  lines.push(...boxes);
  lines.push("</svg>");
  return lines.join("\n") + "\n";
}

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/state.js
var IDENT = "[A-Za-z_][A-Za-z0-9_]*";
var RESERVED_WORDS = /* @__PURE__ */ new Set(["state", "note", "direction", "classDef", "class", "style"]);
var DIRECTION_LINE = /^direction[ \t]+(TB|BT|LR|RL)$/;
var COMPOSITE_OPENER = new RegExp(`^state[ \\t]+(?:${IDENT})[ \\t]?\\{$`);
var QUOTED_STATE_LINE = new RegExp(`^state[ \\t]+"([^"]+)"[ \\t]+as[ \\t]+(${IDENT})$`);
var NAMED_STATE_LINE = new RegExp(`^state[ \\t]+(${IDENT})$`);
var BARE_STATE_LINE = new RegExp(`^${IDENT}$`);
function readMarker(r) {
  return r.literal("[*]") ? "[*]" : r.id(false);
}
function readTransition(text) {
  const r = new LineReader(text);
  const from = readMarker(r);
  if (from === void 0 || r.blanks() === 0 || !r.literal("-->") || r.blanks() === 0)
    return null;
  const to = readMarker(r);
  if (to === void 0)
    return null;
  if (r.atEnd())
    return { from, to, label: void 0 };
  const raw = readLabel(r, 1);
  if (raw === void 0 || raw.trim().length === 0)
    return null;
  return { from, to, label: raw.trim() };
}
function declareState(states, id, line, label) {
  const existing = states.get(id);
  if (existing === void 0) {
    states.set(id, { id, label: label ?? id, line: line.number });
    return;
  }
  if (label !== void 0) {
    existing.label = label;
  }
}
function parseStateDiagram(src) {
  const states = /* @__PURE__ */ new Map();
  const transitions = [];
  let direction = "TB";
  let sawDirection = false;
  for (let index = 0; index < src.lines.length; index += 1) {
    const line = src.lines[index];
    const text = line.text;
    const directionMatch = DIRECTION_LINE.exec(text);
    if (directionMatch !== null) {
      if (sawDirection) {
        outside(src, line, "a second direction line is outside the supported grammar");
        continue;
      }
      direction = directionMatch[1];
      sawDirection = true;
      continue;
    }
    if (COMPOSITE_OPENER.test(text)) {
      outside(src, line, "a composite state is outside the supported grammar");
      let depth = 1;
      let cursor = index + 1;
      while (cursor < src.lines.length && depth > 0) {
        const skipped = src.lines[cursor].text;
        if (skipped.includes("{")) {
          depth += 1;
        }
        if (skipped === "}") {
          depth -= 1;
        }
        cursor += 1;
      }
      index = cursor - 1;
      continue;
    }
    const transition = readTransition(text);
    if (transition !== null) {
      if (transition.from === "[*]" && transition.to === "[*]") {
        outside(src, line, "a start marker cannot also be an end marker");
        continue;
      }
      transitions.push({ from: transition.from, to: transition.to, label: transition.label, line: line.number });
      if (transition.from !== "[*]") {
        declareState(states, transition.from, line);
      }
      if (transition.to !== "[*]") {
        declareState(states, transition.to, line);
      }
      continue;
    }
    const quoted = QUOTED_STATE_LINE.exec(text);
    if (quoted !== null) {
      declareState(states, quoted[2], line, quoted[1]);
      continue;
    }
    const named = NAMED_STATE_LINE.exec(text);
    if (named !== null) {
      declareState(states, named[1], line);
      continue;
    }
    if (BARE_STATE_LINE.test(text) && !RESERVED_WORDS.has(text)) {
      declareState(states, text, line);
      continue;
    }
    outside(src, line, "a construct is outside the supported grammar");
  }
  if (states.size === 0 && transitions.length === 0) {
    throw inputError(src.headerLine, "the diagram holds no state or transition", src.headerColumn);
  }
  return { direction, states: [...states.values()], transitions };
}
function stateToDot(model) {
  const lines = [
    "digraph stateDiagram {",
    `  rankdir=${model.direction};`,
    "  node [shape=box, style=rounded];"
  ];
  if (model.transitions.some((transition) => transition.from === "[*]")) {
    lines.push('  "start*" [shape=circle, style=filled, fillcolor=black, width=0.25, label=""];');
  }
  if (model.transitions.some((transition) => transition.to === "[*]")) {
    lines.push('  "end*" [shape=doublecircle, style=filled, fillcolor=black, width=0.2, label=""];');
  }
  for (const state of model.states) {
    lines.push(`  "${escapeDot(state.id)}" [label="${escapeDot(state.label)}"];`);
  }
  for (const transition of model.transitions) {
    const from = transition.from === "[*]" ? "start*" : transition.from;
    const to = transition.to === "[*]" ? "end*" : transition.to;
    const label = transition.label === void 0 ? "" : ` [label="${escapeDot(transition.label)}"]`;
    lines.push(`  "${escapeDot(from)}" -> "${escapeDot(to)}"${label};`);
  }
  lines.push("}");
  return lines.join("\n") + "\n";
}

// node_modules/@danielsimonjr/sciengjs/dist/mermaid/render.js
async function renderMermaidSvg(source, options) {
  const src = prepare(source, options);
  if (src.kind === "class") {
    const dot = await dotToSvg(classToDot(parseClassDiagram(src)));
    return { svg: dot.svg, warnings: [...src.warnings, ...dot.warnings] };
  }
  if (src.kind === "state") {
    const dot = await dotToSvg(stateToDot(parseStateDiagram(src)));
    return { svg: dot.svg, warnings: [...src.warnings, ...dot.warnings] };
  }
  const clean = sanitizeSvg(layoutSequence(parseSequenceDiagram(src)));
  return { svg: clean.svg, warnings: [...src.warnings, ...clean.warnings] };
}

export {
  readLenient,
  routesToBrowser,
  renderMermaidSvg
};
