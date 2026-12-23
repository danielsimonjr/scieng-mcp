import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  LineReader,
  readKeywordLine,
  readLabel
} from "./chunk-7MGWSHKP.mjs";
import {
  emptyDiagram,
  fault,
  outside
} from "./chunk-E45SBBE2.mjs";
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  inputError
} from "./chunk-JNR7TRZQ.mjs";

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
      fault(src, inputError(open.line, "the " + open.type + " block is not closed by an end line", openedAt.get(open)));
    }
    open = blocks.pop();
  }
  if (participants.length === 0) {
    emptyDiagram(src, "participant or message");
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

export {
  parseSequenceDiagram
};
