import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readBpmn
} from "./chunk-C4KXGFOH.mjs";
import {
  textUnits,
  wrapCell
} from "./chunk-DESRC6UN.mjs";
import {
  modelDotToSvg
} from "./chunk-5UFIP6ZJ.mjs";
import {
  escapeDot
} from "./chunk-XZ2F7JX4.mjs";
import {
  escapeXml,
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/bpmn/dot.js
function quoted(text) {
  return `"${escapeDot(text).replace(/&/g, "&amp;").replace(/\r\n?|\n/g, "\\n").replace(/\t/g, " ")}"`;
}
function sideLabel(name) {
  return name === "" ? "" : `, xlabel=${quoted(name)}`;
}
function isCluster(node) {
  return node.nodes !== void 0 && node.nodes.length > 0;
}
function nodeLine(node) {
  const id = `n${node.key}`;
  switch (node.kind) {
    case "task":
      return `${id} [shape=box, style=rounded, label=${quoted(node.name)}];`;
    case "call":
      return `${id} [shape=box, style=rounded, penwidth=3, label=${quoted(node.name)}];`;
    case "subprocess":
      return `${id} [shape=box, style=rounded, label=${quoted(node.name === "" ? "[+]" : `${node.name}
[+]`)}];`;
    case "start":
      return `${id} [shape=circle, fixedsize=true, width=0.4, label=""${sideLabel(node.name)}];`;
    case "end":
      return `${id} [shape=circle, fixedsize=true, width=0.4, penwidth=3, label=""${sideLabel(node.name)}];`;
    case "intermediate":
      return `${id} [shape=doublecircle, fixedsize=true, width=0.34, label=""${sideLabel(node.name)}];`;
    case "gateway":
      return `${id} [shape=diamond, fixedsize=true, width=0.6, height=0.6, fontsize=14, label="${node.marker}"${sideLabel(node.name)}];`;
  }
}
function bpmnToDot(model) {
  const out = ["digraph bpmn {", "  rankdir=LR;", "  compound=true;", "  node [fontsize=11];", "  edge [fontsize=10, arrowsize=0.8];"];
  if (model.name !== "")
    out.push(`  label=${quoted(model.name)};`, "  labelloc=t;");
  const ends = /* @__PURE__ */ new Map();
  const write = (nodes, indent) => {
    for (const node of nodes) {
      if (!isCluster(node)) {
        out.push(`${indent}${nodeLine(node)}`);
        ends.set(node.key, { node: `n${node.key}` });
        continue;
      }
      out.push(`${indent}subgraph cluster_${node.key} {`, `${indent}  style=rounded;`, `${indent}  fontsize=12;`, `${indent}  label=${quoted(node.name)};`);
      ends.set(node.key, { node: write(node.nodes, `${indent}  `), cluster: `cluster_${node.key}` });
      out.push(`${indent}}`);
    }
    return ends.get(nodes[0].key).node;
  };
  if (model.frames === void 0)
    write(model.nodes, "  ");
  else {
    const byKey = new Map(model.nodes.map((node) => [node.key, node]));
    const top = new Map(byKey);
    const frame = (item, indent) => {
      if (item.kind === "pool" && item.nodes.length === 0 && item.frames.length === 0) {
        out.push(`${indent}n${item.key} [shape=box, width=2, label=${quoted(item.name)}];`);
        ends.set(item.key, { node: `n${item.key}` });
        return `n${item.key}`;
      }
      out.push(`${indent}subgraph cluster_${item.key} {`, `${indent}  fontsize=${item.kind === "pool" ? 12 : 11};`, `${indent}  labeljust=l;`, `${indent}  label=${quoted(item.name)};`);
      const inside = item.frames.map((inner) => frame(inner, `${indent}  `));
      for (const key of item.nodes)
        top.delete(key);
      if (item.nodes.length > 0)
        inside.push(write(item.nodes.map((key) => byKey.get(key)), `${indent}  `));
      if (inside.length === 0) {
        inside.push(`n${item.key}`);
        out.push(`${indent}  n${item.key} [shape=point, style=invis];`);
      }
      out.push(`${indent}}`);
      ends.set(item.key, { node: inside[0], cluster: `cluster_${item.key}` });
      return inside[0];
    };
    for (const item of model.frames)
      frame(item, "  ");
    if (top.size > 0)
      write([...top.values()], "  ");
  }
  const edge = (from, to, attributes) => {
    const tail = ends.get(from);
    const head = ends.get(to);
    if (tail.cluster !== void 0)
      attributes.push(`ltail=${tail.cluster}`);
    if (head.cluster !== void 0)
      attributes.push(`lhead=${head.cluster}`);
    out.push(`  ${tail.node} -> ${head.node}${attributes.length === 0 ? "" : ` [${attributes.join(", ")}]`};`);
  };
  for (const flow of model.flows)
    edge(flow.source, flow.target, flow.name === "" ? [] : [`label=${quoted(flow.name)}`]);
  for (const attachment of model.attachments)
    edge(attachment.host, attachment.event, ["style=dotted", "arrowhead=none"]);
  for (const flow of model.messages ?? []) {
    edge(flow.source, flow.target, ["style=dashed", "dir=both", "arrowhead=empty", "arrowtail=odot", "constraint=false", ...flow.name === "" ? [] : [`label=${quoted(flow.name)}`]]);
  }
  out.push("}");
  return `${out.join("\n")}
`;
}

// node_modules/@danielsimonjr/sciengjs/dist/bpmn/svg.js
var MARGIN = 20;
var FONT = 11;
var UNIT = 6;
var LINE = 14;
var PAD = 6;
var TITLE_FONT = 14;
var TITLE_UNIT = 8;
var TITLE_HEIGHT = 24;
var TITLE_CAP = 120;
var LABEL_CAP = 24;
var LABEL_LINES = 3;
var BASELINE = 4;
var CORNER = 10;
var ARROW_LENGTH = 10;
var ARROW_HALF = 4;
var FRAME_LABEL = 14;
var DOUBLE_GAP = 3;
var MESSAGE_START = 3.5;
var FLOW_GAP = 4;
var INK = "#000";
var PAPER = "#fff";
function fmt(value) {
  return String(Math.round(value * 100) / 100);
}
function arrowHead(points) {
  const tip = points[points.length - 1];
  for (let index = points.length - 2; index >= 0; index--) {
    const from = points[index];
    const length = Math.hypot(tip.x - from.x, tip.y - from.y);
    if (length === 0)
      continue;
    const ux = (tip.x - from.x) / length;
    const uy = (tip.y - from.y) / length;
    const baseX = tip.x - ux * ARROW_LENGTH;
    const baseY = tip.y - uy * ARROW_LENGTH;
    return [tip, { x: baseX - uy * ARROW_HALF, y: baseY + ux * ARROW_HALF }, { x: baseX + uy * ARROW_HALF, y: baseY - ux * ARROW_HALF }];
  }
  return void 0;
}
function labelAnchor(points) {
  const index = Math.floor((points.length - 1) / 2);
  const from = points[index];
  const to = points[index + 1];
  return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
}
function drawBpmn(model) {
  const diagram = model.diagram;
  const shapes = [];
  const edges = [];
  const labels = [];
  let cut = 0;
  let left = diagram.page.x;
  let top = diagram.page.y;
  let right = diagram.page.x + diagram.page.width;
  let bottom = diagram.page.y + diagram.page.height;
  const wrap = (name, cap, maxLines) => {
    const wrapped = wrapCell(name, Math.max(1, cap), Math.max(1, maxLines));
    if (wrapped.cut)
      cut += 1;
    return wrapped.lines;
  };
  const text = (out2, x, y, value, attributes = ' text-anchor="middle"') => {
    out2.push(`<text x="${fmt(x)}" y="${fmt(y)}"${attributes}>${escapeXml(value)}</text>`);
  };
  const outside = (name, x, baseline) => {
    wrap(name, LABEL_CAP, LABEL_LINES).forEach((line, index) => {
      const half = textUnits(line) * UNIT / 2;
      const y = baseline + index * LINE;
      text(labels, x, y, line);
      left = Math.min(left, x - half);
      right = Math.max(right, x + half);
      top = Math.min(top, y - FONT);
      bottom = Math.max(bottom, y + LINE - FONT);
    });
  };
  const beside = (name, box, label) => {
    if (label !== void 0)
      outside(name, label.x + label.width / 2, label.y + FONT);
    else
      outside(name, box.x + box.width / 2, box.y + box.height + 2 + FONT);
  };
  const stroke = (width2) => `stroke="${INK}" stroke-width="${width2}"`;
  const rect = (box, more) => `<rect x="${fmt(box.x)}" y="${fmt(box.y)}" width="${fmt(box.width)}" height="${fmt(box.height)}" ${more}/>`;
  const drawFrames = (frames) => {
    for (const frame of frames) {
      const shape = diagram.shapes[frame.key];
      const box = shape.bounds;
      shapes.push(rect(box, `fill="${frame.kind === "pool" ? PAPER : "none"}" ${stroke(1)}`));
      if (shape.horizontal) {
        const x = box.x + FRAME_LABEL;
        const y = box.y + box.height / 2;
        for (const line of wrap(frame.name, Math.floor((box.height - 2 * BASELINE) / UNIT), 1)) {
          text(shapes, x, y, line, ` text-anchor="middle" transform="rotate(-90 ${fmt(x)} ${fmt(y)})"`);
        }
      } else {
        for (const line of wrap(frame.name, Math.floor((box.width - 2 * BASELINE) / UNIT), 1))
          text(shapes, box.x + box.width / 2, box.y + BASELINE + FONT, line);
      }
      drawFrames(frame.frames);
    }
  };
  const drawNodes = (nodes) => {
    for (const node of nodes) {
      const shape = diagram.shapes[node.key];
      const box = shape.bounds;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      if (node.kind === "task" || node.kind === "call" || node.kind === "subprocess") {
        shapes.push(rect(box, `rx="${CORNER}" fill="${PAPER}" ${stroke(node.kind === "call" ? 3 : 1)}`));
        if (node.kind === "subprocess" && shape.expanded) {
          for (const line of wrap(node.name, Math.floor((box.width - 2 * BASELINE * 2) / UNIT), 1))
            text(shapes, box.x + 2 * BASELINE, box.y + BASELINE + FONT, line, "");
          drawNodes(node.nodes ?? []);
          continue;
        }
        const closed = node.kind === "subprocess";
        const lines = wrap(node.name, Math.floor((box.width - 2 * PAD) / UNIT), Math.floor((box.height - 2 * PAD) / LINE) - (closed ? 1 : 0));
        lines.forEach((line, index) => text(shapes, cx, cy - (lines.length - 1) * LINE / 2 + BASELINE + index * LINE, line));
        if (closed)
          text(shapes, cx, box.y + box.height - BASELINE - 1, "[+]");
      } else if (node.kind === "gateway") {
        shapes.push(`<polygon points="${fmt(cx)},${fmt(box.y)} ${fmt(box.x + box.width)},${fmt(cy)} ${fmt(cx)},${fmt(box.y + box.height)} ${fmt(box.x)},${fmt(cy)}" fill="${PAPER}" ${stroke(1)}/>`);
        text(shapes, cx, cy + BASELINE + 1, node.marker ?? "", ` text-anchor="middle" font-size="${TITLE_FONT}"`);
        beside(node.name, box, shape.label);
      } else {
        const radius = Math.min(box.width, box.height) / 2;
        shapes.push(`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(radius)}" fill="${PAPER}" ${stroke(node.kind === "end" ? 3 : 1)}/>`);
        if (node.kind === "intermediate" && radius > DOUBLE_GAP)
          shapes.push(`<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(radius - DOUBLE_GAP)}" fill="none" ${stroke(1)}/>`);
        beside(node.name, box, shape.label);
      }
    }
  };
  const drawFlows = (flows, positions, message) => {
    flows.forEach((flow, index) => {
      const edge = positions[index];
      if (edge === void 0)
        return;
      const path = edge.points.map((point, at) => `${at === 0 ? "M" : "L"}${fmt(point.x)} ${fmt(point.y)}`).join("");
      edges.push(`<path d="${path}" fill="none" ${stroke(1)}${message ? ' stroke-dasharray="6 4"' : ""}/>`);
      const first = edge.points[0];
      if (message)
        edges.push(`<circle cx="${fmt(first.x)}" cy="${fmt(first.y)}" r="${MESSAGE_START}" fill="${PAPER}" ${stroke(1)}/>`);
      const head = arrowHead(edge.points);
      if (head !== void 0)
        edges.push(`<polygon points="${head.map((point) => `${fmt(point.x)},${fmt(point.y)}`).join(" ")}" fill="${message ? PAPER : INK}" ${stroke(1)}/>`);
      if (edge.label !== void 0)
        outside(flow.name, edge.label.x + edge.label.width / 2, edge.label.y + FONT);
      else {
        const anchor = labelAnchor(edge.points);
        outside(flow.name, anchor.x, anchor.y - FLOW_GAP);
      }
    });
  };
  drawFrames(model.frames ?? []);
  drawNodes(model.nodes);
  drawFlows(model.flows, diagram.flows, false);
  drawFlows(model.messages ?? [], diagram.messages, true);
  const title = wrapCell(model.name, TITLE_CAP, 1);
  if (title.cut)
    cut += 1;
  const titleHeight = title.lines.length === 0 ? 0 : TITLE_HEIGHT;
  const titleWidth = title.lines.length === 0 ? 0 : textUnits(title.lines[0]) * TITLE_UNIT;
  const width = Math.max(right - left, titleWidth) + 2 * MARGIN;
  const height = bottom - top + 2 * MARGIN + titleHeight;
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(width)}" height="${fmt(height)}" viewBox="0 0 ${fmt(width)} ${fmt(height)}">`);
  out.push(`<rect width="${fmt(width)}" height="${fmt(height)}" fill="${PAPER}"/>`);
  for (const line of title.lines) {
    out.push(`<text x="${MARGIN}" y="${MARGIN + TITLE_FONT}" font-family="sans-serif" font-size="${TITLE_FONT}" fill="${INK}">${escapeXml(line)}</text>`);
  }
  out.push(`<g transform="translate(${fmt(MARGIN - left)} ${fmt(MARGIN + titleHeight - top)})" font-family="sans-serif" font-size="${FONT}" fill="${INK}">`);
  out.push(...shapes, ...edges, ...labels);
  out.push("</g>", "</svg>");
  return { svg: out.join(""), width, height, cut };
}

// node_modules/@danielsimonjr/sciengjs/dist/bpmn/render.js
async function renderBpmnSvg(source) {
  const model = readBpmn(source);
  if (model.diagram === void 0) {
    const dot = await modelDotToSvg(bpmnToDot(model));
    return { svg: dot.svg, warnings: [...model.warnings, ...dot.warnings] };
  }
  const drawing = drawBpmn(model);
  const clean = sanitizeSvg(drawing.svg);
  const warnings = [...model.warnings];
  if (drawing.cut > 0)
    warnings.push(`the drawing cuts the name of ${drawing.cut} ${drawing.cut === 1 ? "element" : "elements"}; each cut name ends with ...`);
  return { svg: clean.svg, warnings: [...warnings, ...clean.warnings] };
}

export {
  renderBpmnSvg
};
