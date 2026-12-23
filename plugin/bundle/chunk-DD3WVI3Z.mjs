import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  LineReader,
  readLabel
} from "./chunk-7MGWSHKP.mjs";
import {
  emptyDiagram,
  outside
} from "./chunk-E45SBBE2.mjs";
import {
  escapeDot
} from "./chunk-XZ2F7JX4.mjs";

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
    emptyDiagram(src, "state or transition");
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

export {
  parseStateDiagram,
  stateToDot
};
