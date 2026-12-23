import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  escapeDot
} from "./chunk-XZ2F7JX4.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cmmn/dot.js
var KIND_ROWS = { humanTask: "<<human>>", processTask: "<<process>>", caseTask: "<<case>>", decisionTask: "<<decision>>" };
var SHAPES = { stage: "shape=octagon, style=solid, ", milestone: "shape=oval, style=solid, ", caseFileItem: "shape=note, style=solid, " };
var LISTENERS = { eventListener: "", timerEventListener: "T", userEventListener: "U" };
function escaped(text, lineEnd = "\\n") {
  return escapeDot(text).replace(/&/g, "&amp;").replace(/\r\n?|\n/g, lineEnd).replace(/\t/g, " ");
}
function markerRow(item) {
  return [item.required ? "!" : "", item.repetition ? "#" : "", item.manualActivation ? "|>" : "", item.autoComplete ? "[]" : ""].filter((marker) => marker !== "").join(" ");
}
function itemLabel(item, kindRow = "") {
  return `"${[kindRow, escaped(item.name), markerRow(item)].filter((row) => row !== "").join("\\n")}"`;
}
function clusterLabel(item) {
  return `"${[escaped(item.name, "\\l"), markerRow(item)].filter((row) => row !== "").map((row) => `${row}\\l`).join("")}"`;
}
function arrowLabel(event, condition) {
  return [event, condition === "" ? "" : `[${condition}]`].filter((part) => part !== "").join(" ");
}
function nodeLine(item) {
  const letter = LISTENERS[item.kind];
  if (letter === void 0)
    return `n${item.key} [${SHAPES[item.kind] ?? ""}label=${itemLabel(item, KIND_ROWS[item.kind])}];`;
  const label = itemLabel(item);
  return `n${item.key} [shape=doublecircle, style=solid, fixedsize=true, width=0.4, label="${letter}"${label === '""' ? "" : `, xlabel=${label}`}];`;
}
function cmmnToDot(model) {
  const out = ["digraph cmmn {", "  rankdir=TB;", "  compound=true;", "  labeljust=l;", "  node [shape=box, style=rounded, fontsize=11];", "  edge [fontsize=10, arrowsize=0.8, style=dashed];"];
  const byKey = [];
  const holder = [0];
  const collect = (item) => {
    byKey[item.key] = item;
    for (const child of item.children) {
      holder[child.key] = item.key;
      collect(child);
    }
  };
  collect(model.plan);
  const isCluster = (item) => item.children.length > 0;
  const within = (inner, outer) => inner.key >= outer.key && inner.key <= outer.last;
  const anchors = /* @__PURE__ */ new Map();
  const points = /* @__PURE__ */ new Map();
  const lines = [];
  model.arrows.forEach((arrow, index) => {
    const head = byKey[arrow.target];
    const label = arrowLabel(arrow.event, arrow.condition);
    const attributes = label === "" ? [] : [`label="${escaped(label)}"`];
    let tailNode = `p${index}`;
    let headNode = `n${head.key}`;
    let tail;
    if (arrow.source === void 0) {
      tail = byKey[holder[head.key]];
      points.set(tail.key, [...points.get(tail.key) ?? [], tailNode]);
    } else {
      tail = byKey[arrow.source];
      tailNode = `n${tail.key}`;
      if (isCluster(tail)) {
        const clip = !within(head, tail);
        tailNode = `a${tail.key}`;
        anchors.set(tail.key, anchors.get(tail.key) === true || !clip);
        if (clip)
          attributes.push(`ltail=cluster_${tail.key}`);
      }
    }
    if (isCluster(head)) {
      const clip = !within(tail, head);
      headNode = `a${head.key}`;
      anchors.set(head.key, anchors.get(head.key) === true || !clip);
      if (clip)
        attributes.push(`lhead=cluster_${head.key}`);
    }
    attributes.push(`arrowhead=${arrow.exit ? "diamond" : "odiamond"}`);
    lines.push(`  ${tailNode} -> ${headNode} [${attributes.join(", ")}];`);
  });
  const write = (item, indent) => {
    if (!isCluster(item)) {
      out.push(`${indent}${nodeLine(item)}`);
      return;
    }
    out.push(`${indent}subgraph cluster_${item.key} {`, `${indent}  fontsize=12;`, `${indent}  label=${clusterLabel(item)};`);
    for (const point of points.get(item.key) ?? [])
      out.push(`${indent}  ${point} [shape=point, width=0.06, label=""];`);
    const anchor = anchors.get(item.key);
    if (anchor !== void 0)
      out.push(`${indent}  a${item.key} [shape=point, ${anchor ? "width=0.06" : "style=invis, width=0"}, label=""];`);
    for (const child of item.children)
      write(child, `${indent}  `);
    out.push(`${indent}}`);
  };
  write(model.plan, "  ");
  out.push(...lines, "}");
  return `${out.join("\n")}
`;
}

export {
  arrowLabel,
  cmmnToDot
};
