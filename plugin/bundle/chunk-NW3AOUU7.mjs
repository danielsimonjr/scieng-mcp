import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readNewick
} from "./chunk-AD7Q4D5A.mjs";
import {
  NEWICK_LAYOUTS
} from "./chunk-DW5PAEF6.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  escapeXml,
  holdsForbiddenChar,
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/newick/draw.js
var MARGIN = 10;
var ROW = 18;
var TREE_WIDTH = 480;
var NAME_GAP = 6;
var CHAR_WIDTH = 7;
var NAME_SIZE = 12;
var LABEL_CHAR = 6;
var LABEL_SIZE = 10;
var BASELINE = 4;
var LABEL_SHIFT_X = 3;
var LABEL_BASELINE = 3.5;
var BAR_SPACE = 30;
var BAR_DROP = 12;
var BAR_TICK = 4;
var BAR_TEXT_DROP = 16;
var INK = "#000";
function layoutTree(tree, layout) {
  const nodes = tree.nodes;
  const count = nodes.length;
  const x = new Array(count).fill(0);
  const row = new Array(count).fill(0);
  const warnings = [];
  let scaled = false;
  let leaf = 0;
  for (let index = 0; index < count; index += 1) {
    if (nodes[index].children.length === 0) {
      row[index] = leaf;
      leaf += 1;
    }
  }
  for (let index = count - 1; index >= 0; index -= 1) {
    const children = nodes[index].children;
    if (children.length > 0)
      row[index] = (row[children[0]] + row[children[children.length - 1]]) / 2;
  }
  if (layout === "cladogram") {
    const height = new Array(count).fill(0);
    for (let index = count - 1; index >= 1; index -= 1) {
      const parent = nodes[index].parent;
      height[parent] = Math.max(height[parent], height[index] + 1);
    }
    for (let index = 0; index < count; index += 1)
      x[index] = height[0] - height[index];
  } else {
    scaled = nodes.some((node, index) => index > 0 && node.length !== void 0);
    let absent = 0;
    let negative = 0;
    for (let index = 1; index < count; index += 1) {
      const node = nodes[index];
      let length = node.length ?? (scaled ? 0 : 1);
      if (node.length === void 0 && scaled)
        absent += 1;
      if (length < 0) {
        negative += 1;
        length = 0;
      }
      x[index] = x[node.parent] + length;
    }
    if (absent > 0)
      warnings.push(`branches with no length: ${absent}; each of them counts as 0`);
    if (negative > 0)
      warnings.push(`branches with a negative length: ${negative}; each of them draws as 0`);
  }
  let span = 0;
  for (const value of x)
    span = Math.max(span, value);
  if (!Number.isFinite(span))
    throw new RenderError("E_INPUT", "the sum of the branch lengths is not a finite number");
  return { x, row, span, scaled: scaled && span > 0, warnings };
}
function scaleBarLength(span) {
  const target = span / 4;
  if (!(target > 0))
    return 0;
  const [lead, power] = target.toExponential().split("e");
  const first = Number(lead);
  const digit = first >= 5 ? 5 : first >= 2 ? 2 : 1;
  return Number(`${digit}e${power}`);
}
function fmt(value) {
  return String(Math.round(value * 100) / 100);
}
var text = (x, y, anchor, size, value) => `<text x="${fmt(x)}" y="${fmt(y)}" text-anchor="${anchor}" font-family="sans-serif" font-size="${size}" fill="${INK}">${escapeXml(value)}</text>`;
function groupText(node) {
  return node.name ?? (node.support === void 0 ? "" : String(node.support));
}
function drawNewickTree(tree, layout) {
  const nodes = tree.nodes;
  const placed = layoutTree(tree, layout);
  const unit = placed.span > 0 ? TREE_WIDTH / placed.span : 0;
  const px = (index) => MARGIN + placed.x[index] * unit;
  const py = (index) => MARGIN + (placed.row[index] + 0.5) * ROW;
  const bar = placed.scaled ? scaleBarLength(placed.span) : 0;
  let lines = "";
  let joins = "";
  const texts = [];
  let right = 0;
  nodes.forEach((node, index) => {
    const x = px(index);
    const y = py(index);
    if (index > 0)
      lines += `M${fmt(px(node.parent))} ${fmt(y)}H${fmt(x)}`;
    let end = x;
    if (node.children.length === 0) {
      if (node.name !== void 0) {
        texts.push(text(x + NAME_GAP, y + BASELINE, "start", NAME_SIZE, node.name));
        end = x + NAME_GAP + node.name.length * CHAR_WIDTH;
      }
    } else {
      const first = node.children[0];
      const last = node.children[node.children.length - 1];
      if (first !== last)
        joins += `M${fmt(x)} ${fmt(py(first))}V${fmt(py(last))}`;
      const label = groupText(node);
      if (label !== "") {
        texts.push(text(x + LABEL_SHIFT_X, y + LABEL_BASELINE, "start", LABEL_SIZE, label));
        end = x + LABEL_SHIFT_X + label.length * LABEL_CHAR;
      }
    }
    right = Math.max(right, end);
  });
  const rows = MARGIN + tree.leaves * ROW;
  const width = right + MARGIN;
  const height = rows + (bar > 0 ? BAR_SPACE : 0) + MARGIN;
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(width)}" height="${fmt(height)}" viewBox="0 0 ${fmt(width)} ${fmt(height)}">`);
  out.push(`<rect width="${fmt(width)}" height="${fmt(height)}" fill="#fff"/>`);
  if (lines !== "")
    out.push(`<path d="${lines}${joins}" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="square"/>`);
  out.push(...texts);
  if (bar > 0) {
    const y = rows + BAR_DROP;
    const x1 = MARGIN + bar * unit;
    const ticks = `V${fmt(y + BAR_TICK)}`;
    out.push(`<path d="M${MARGIN} ${fmt(y)}H${fmt(x1)}M${MARGIN} ${fmt(y - BAR_TICK)}${ticks}M${fmt(x1)} ${fmt(y - BAR_TICK)}${ticks}" fill="none" stroke="${INK}" stroke-width="1.5"/>`);
    out.push(text((MARGIN + x1) / 2, y + BAR_TEXT_DROP, "middle", LABEL_SIZE, String(bar)));
  }
  out.push("</svg>");
  return { svg: out.join("\n") + "\n", width, height, warnings: placed.warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/newick/render.js
function readNewickLayout(options) {
  const value = options.layout;
  if (value === void 0)
    return "rectangular";
  if (!NEWICK_LAYOUTS.includes(value))
    throw new RenderError("E_INPUT", "option layout must be rectangular or cladogram");
  return value;
}
function renderNewickSvg(source, layout) {
  const tree = readNewick(source);
  const drawing = drawNewickTree(tree, layout);
  const clean = sanitizeSvg(drawing.svg);
  const warnings = [...drawing.warnings, ...clean.warnings];
  if (holdsForbiddenChar(tree.nodes) && !warnings.includes(FORBIDDEN_CHAR_WARNING))
    warnings.push(FORBIDDEN_CHAR_WARNING);
  return { svg: clean.svg, width: drawing.width, height: drawing.height, warnings };
}

export {
  readNewickLayout,
  renderNewickSvg
};
