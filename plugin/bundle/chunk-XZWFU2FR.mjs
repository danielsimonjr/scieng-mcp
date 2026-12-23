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
  escapeDot,
  escapeRecord
} from "./chunk-XZ2F7JX4.mjs";
import {
  inputError
} from "./chunk-JNR7TRZQ.mjs";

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
    emptyDiagram(src, "class or relation");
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

export {
  parseClassDiagram,
  classToDot
};
