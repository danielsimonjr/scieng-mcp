import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  escapeDot
} from "./chunk-XZ2F7JX4.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/scxml/dot.js
var ENTRY_ROW = "entry / ...";
var EXIT_ROW = "exit / ...";
var INITIAL_DOT = 'shape=circle, style=filled, fillcolor=black, width=0.25, label=""';
var FINAL_CIRCLE = 'shape=doublecircle, style=filled, fillcolor=black, width=0.2, label=""';
function escaped(text) {
  return escapeDot(text).replace(/&/g, "&amp;").replace(/\r\n?|\n/g, "\\n").replace(/\t/g, " ");
}
function stateLabel(state) {
  const rows = [escaped(state.id), state.entry ? ENTRY_ROW : "", state.exit ? EXIT_ROW : ""];
  return `"${rows.filter((row) => row !== "").join("\\n")}"`;
}
function transitionLabel(event, cond) {
  return [event, cond === "" ? "" : `[${cond}]`].filter((part) => part !== "").join(" ");
}
function nodeLine(state) {
  const id = `n${state.key}`;
  const label = stateLabel(state);
  switch (state.kind) {
    case "state":
      return `${id} [label=${label}];`;
    case "parallel":
      return `${id} [style="rounded,dashed", label=${label}];`;
    case "final":
      return `${id} [${FINAL_CIRCLE}${label === '""' ? "" : `, xlabel=${label}`}];`;
    case "history":
      return `${id} [shape=circle, style=solid, fixedsize=true, width=0.35, fontsize=10, label="${state.deep ? "H*" : "H"}"];`;
  }
}
function scxmlToDot(model) {
  const out = ["digraph scxml {", "  rankdir=TB;", "  compound=true;", "  node [shape=box, style=rounded, fontsize=11];", "  edge [fontsize=10, arrowsize=0.8];"];
  if (model.name !== "")
    out.push(`  label="${escaped(model.name)}";`, "  labelloc=t;");
  const byKey = [];
  const arrows = model.initial.map((to) => ({ dot: "i", to, label: "" }));
  const collect = (states) => {
    for (const state of states) {
      byKey[state.key] = state;
      for (const to of state.initial)
        arrows.push({ dot: `i${state.key}`, to, label: "" });
      collect(state.children);
    }
  };
  collect(model.states);
  for (const transition of model.transitions) {
    const label = transitionLabel(transition.event, transition.cond);
    for (const to of transition.targets.length === 0 ? [transition.source] : transition.targets)
      arrows.push({ from: transition.source, to, label });
  }
  const isCluster = (state) => state.children.length > 0;
  const within = (inner, outer) => inner.key >= outer.key && inner.key <= outer.last;
  const anchors = /* @__PURE__ */ new Map();
  const lines = [];
  for (const arrow of arrows) {
    const head = byKey[arrow.to];
    const tail = arrow.from === void 0 ? void 0 : byKey[arrow.from];
    const attributes = arrow.label === "" ? [] : [`label="${escaped(arrow.label)}"`];
    let tailNode = arrow.dot ?? `n${arrow.from}`;
    let headNode = `n${head.key}`;
    if (tail !== void 0 && isCluster(tail)) {
      const clip = !within(head, tail);
      tailNode = `a${tail.key}`;
      anchors.set(tail.key, anchors.get(tail.key) === true || !clip);
      if (clip)
        attributes.push(`ltail=cluster_${tail.key}`);
    }
    if (isCluster(head)) {
      const clip = tail === void 0 || !within(tail, head);
      headNode = `a${head.key}`;
      anchors.set(head.key, anchors.get(head.key) === true || !clip);
      if (clip)
        attributes.push(`lhead=cluster_${head.key}`);
    }
    lines.push(`  ${tailNode} -> ${headNode}${attributes.length === 0 ? "" : ` [${attributes.join(", ")}]`};`);
  }
  if (model.initial.length > 0)
    out.push(`  i [${INITIAL_DOT}];`);
  const write = (states, indent) => {
    for (const state of states) {
      if (!isCluster(state)) {
        out.push(`${indent}${nodeLine(state)}`);
        continue;
      }
      out.push(`${indent}subgraph cluster_${state.key} {`, `${indent}  style=${state.kind === "parallel" ? '"rounded,dashed"' : "rounded"};`, `${indent}  fontsize=12;`, `${indent}  label=${stateLabel(state)};`);
      if (state.initial.length > 0)
        out.push(`${indent}  i${state.key} [${INITIAL_DOT}];`);
      const anchor = anchors.get(state.key);
      if (anchor !== void 0)
        out.push(`${indent}  a${state.key} [shape=point, ${anchor ? "width=0.06" : "style=invis, width=0"}, label=""];`);
      write(state.children, `${indent}  `);
      out.push(`${indent}}`);
    }
  };
  write(model.states, "  ");
  out.push(...lines, "}");
  return `${out.join("\n")}
`;
}

export {
  transitionLabel,
  scxmlToDot
};
