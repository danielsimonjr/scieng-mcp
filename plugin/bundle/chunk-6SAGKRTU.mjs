import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readWaveJson
} from "./chunk-INMI64TA.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  escapeXml,
  holdsForbiddenChar,
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/wavedrom/overlay.js
var TEXT_BAND = 24;
var NUMBER_BAND = 16;
var TITLE_SIZE = 14;
var SMALL_SIZE = 11;
var TITLE_CHAR = 8;
var SMALL_CHAR = 6.5;
var BOX_PAD = 6;
var BOX_HEIGHT = 15;
var BASELINE = 4;
var ARROW_LENGTH = 8;
var ARROW_HALF = 3.5;
var INK = "#000";
var EDGE_INK = "#0041c4";
function fmt(value) {
  return String(Math.round(value * 100) / 100);
}
var at = ([x, y]) => `${fmt(x)} ${fmt(y)}`;
var text = (x, y, anchor, size, value) => `<text x="${fmt(x)}" y="${fmt(y)}" text-anchor="${anchor}" font-family="sans-serif" font-size="${size}" fill="${INK}">${escapeXml(value)}</text>`;
function captionBands(caption) {
  if (caption === void 0)
    return { text: 0, numbers: 0 };
  const numbers = caption.tick !== void 0 || caption.tock !== void 0;
  return { text: caption.text === "" ? 0 : TEXT_BAND, numbers: numbers ? NUMBER_BAND : 0 };
}
function captionWidth(caption) {
  return caption === void 0 ? 0 : caption.text.length * TITLE_CHAR;
}
function drawCaption(caption, textY, numberY, frame, out) {
  if (caption.text !== "")
    out.push(text(frame.width / 2, textY, "middle", TITLE_SIZE, caption.text));
  if (caption.tick !== void 0) {
    for (let index = 0; index <= frame.columns; index += caption.every) {
      out.push(text(frame.laneX + index * frame.column, numberY, "middle", SMALL_SIZE, String(caption.tick + index)));
    }
  }
  if (caption.tock !== void 0) {
    for (let index = 0; index < frame.columns; index += caption.every) {
      out.push(text(frame.laneX + (index + 0.5) * frame.column, numberY, "middle", SMALL_SIZE, String(caption.tock + index)));
    }
  }
}
function nodeLabel(name, [x], top) {
  return text(x + 4, top - 1, "start", SMALL_SIZE, name);
}
function traceOf(line, a, b) {
  const [ax, ay] = a;
  const [bx, by] = b;
  const dx = bx - ax;
  if (line === "curve")
    return { curve: true, points: [a, [ax + 0.7 * dx, ay], [ax + 0.3 * dx, by], b] };
  if (line === "lineCurve")
    return { curve: true, points: [a, [ax + 0.7 * dx, ay], b, b] };
  if (line === "curveLine")
    return { curve: true, points: [a, a, [ax + 0.3 * dx, by], b] };
  if (line === "stepEnd")
    return { curve: false, points: [a, [bx, ay], b] };
  if (line === "stepStart")
    return { curve: false, points: [a, [ax, by], b] };
  if (line === "stepMiddle")
    return { curve: false, points: [a, [ax + dx / 2, ay], [ax + dx / 2, by], b] };
  return { curve: false, points: [a, b] };
}
var same = (a, b) => a[0] === b[0] && a[1] === b[1];
function pathOf(trace) {
  const points = trace.points;
  if (trace.curve)
    return `M${at(points[0])}C${at(points[1])} ${at(points[2])} ${at(points[3])}`;
  let d = "";
  points.forEach((point, index) => {
    if (index > 0 && same(point, points[index - 1]))
      return;
    d += (d === "" ? "M" : "L") + at(point);
  });
  return d;
}
function middleOf(trace) {
  const points = trace.points;
  if (trace.curve) {
    const [p0, p1, p2, p3] = points;
    return [(p0[0] + 3 * p1[0] + 3 * p2[0] + p3[0]) / 8, (p0[1] + 3 * p1[1] + 3 * p2[1] + p3[1]) / 8];
  }
  const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0], point[1] - points[index][1]));
  let rest = lengths.reduce((sum, length) => sum + length, 0) / 2;
  for (let index = 0; index < lengths.length; index += 1) {
    const length = lengths[index];
    const from = points[index];
    const to = points[index + 1];
    if (rest <= length)
      return [from[0] + (to[0] - from[0]) * rest / length, from[1] + (to[1] - from[1]) * rest / length];
    rest -= length;
  }
  return points[points.length - 1];
}
function arrowhead(points, atEnd) {
  const list = atEnd ? [...points].reverse() : points;
  const tip = list[0];
  const before = list.find((point) => !same(point, tip));
  const length = Math.hypot(tip[0] - before[0], tip[1] - before[1]);
  const ux = (tip[0] - before[0]) / length;
  const uy = (tip[1] - before[1]) / length;
  const baseX = tip[0] - ARROW_LENGTH * ux;
  const baseY = tip[1] - ARROW_LENGTH * uy;
  const corners = [tip, [baseX - ARROW_HALF * uy, baseY + ARROW_HALF * ux], [baseX + ARROW_HALF * uy, baseY - ARROW_HALF * ux]];
  return `<polygon points="${corners.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(" ")}" fill="${EDGE_INK}"/>`;
}
function drawEdges(edges, nodes, out, labels) {
  for (const edge of edges) {
    const trace = traceOf(edge.line, nodes.get(edge.from), nodes.get(edge.to));
    out.push(`<path d="${pathOf(trace)}" fill="none" stroke="${EDGE_INK}"/>`);
    if (edge.startArrow)
      out.push(arrowhead(trace.points, false));
    if (edge.endArrow)
      out.push(arrowhead(trace.points, true));
    if (edge.label === "")
      continue;
    const [x, y] = middleOf(trace);
    const width = edge.label.length * SMALL_CHAR + BOX_PAD;
    labels.push(`<rect x="${fmt(x - width / 2)}" y="${fmt(y - BOX_HEIGHT / 2)}" width="${fmt(width)}" height="${BOX_HEIGHT}" fill="#fff"/>`);
    labels.push(text(x, y + BASELINE, "middle", SMALL_SIZE, edge.label));
  }
}

// node_modules/@danielsimonjr/sciengjs/dist/wavedrom/draw.js
var MARGIN = 10;
var ROW = 40;
var COLUMN = 40;
var WAVE_INSET = 10;
var SLOPE = 3;
var GUTTER = 22;
var NAME_GAP = 10;
var CHAR_WIDTH = 7.5;
var LABEL_CHAR = 6.5;
var NAME_SIZE = 13;
var LABEL_SIZE = 12;
var BASELINE2 = 4;
var INK2 = "#000";
var GRID = "#ccc";
var FILLS = ["#fff", "#fff3b0", "#ffd6a5", "#bde0fe", "#c8f7c5", "#e0c3fc", "#ffc8dd", "#d9d9d9"];
var HATCH = '<pattern id="wd-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><path d="M3 0V6" stroke="#888" stroke-width="1.5"/></pattern>';
function fmt2(value) {
  return String(Math.round(value * 100) / 100);
}
function pathOf2(points) {
  let d = "";
  let last = "";
  for (const [x, y] of points) {
    const text3 = `${fmt2(x)} ${fmt2(y)}`;
    if (text3 === last)
      continue;
    d += (d === "" ? "M" : "L") + text3;
    last = text3;
  }
  return d;
}
var pointsOf = (points) => points.map(([x, y]) => `${fmt2(x)},${fmt2(y)}`).join(" ");
var isBox = (kind) => kind === "bus" || kind === "unknown";
var isSharp = (kind) => kind === "lowSharp" || kind === "highSharp" || kind === "clockPos" || kind === "clockNeg";
var isClock = (kind) => kind === "clockPos" || kind === "clockNeg";
var isDashed = (kind) => kind === "pullUp" || kind === "pullDown";
function levelOf(kind, lane) {
  if (kind === "high" || kind === "highSharp" || kind === "pullUp" || kind === "clockNeg")
    return lane.top;
  if (kind === "highZ")
    return lane.mid;
  return lane.bottom;
}
function slopeBetween(a, b, slope) {
  if (a === void 0 || b === void 0)
    return 0;
  if (isBox(a.kind) || isBox(b.kind))
    return slope;
  return isSharp(a.kind) || isSharp(b.kind) ? 0 : slope;
}
var text2 = (x, y, anchor, size, value, extra = "") => `<text${extra} x="${fmt2(x)}" y="${fmt2(y)}" text-anchor="${anchor}" font-family="sans-serif" font-size="${size}" fill="${INK2}">${escapeXml(value)}</text>`;
var stroke = (d, dashed = false) => `<path d="${d}" fill="none" stroke="${INK2}" stroke-width="1.5"${dashed ? ' stroke-dasharray="4 3"' : ""}/>`;
function fitLabel(label, room) {
  const chars = [...label];
  const most = Math.floor(room / LABEL_CHAR);
  if (chars.length <= most)
    return label;
  return most < 2 ? "" : chars.slice(0, most - 1).join("") + "\u2026";
}
function drawSignal(row, laneX, column, lane, out, over) {
  const cell = row.period * column;
  const slope = Math.min(SLOPE, cell / 4);
  const xOf = (index) => laneX + (index * row.period - row.phase) * column;
  const gaps = [];
  row.runs.forEach((run, index) => {
    const prev = row.runs[index - 1];
    const next = row.runs[index + 1];
    const x0 = xOf(run.start);
    const x1 = xOf(run.start + run.length);
    const left = slopeBetween(prev, run, slope);
    const right = slopeBetween(run, next, slope);
    gaps.push(...run.gaps);
    if (isBox(run.kind)) {
      const upper = [];
      const lower = [];
      if (prev === void 0) {
        upper.push([x0, lane.top]);
        lower.push([x0, lane.bottom]);
      } else {
        const tip = isBox(prev.kind) ? [x0, lane.mid] : [x0 - left, levelOf(prev.kind, lane)];
        upper.push(tip, [x0 + left, lane.top]);
        lower.push(tip, [x0 + left, lane.bottom]);
      }
      if (next === void 0) {
        upper.push([x1, lane.top]);
        lower.push([x1, lane.bottom]);
      } else {
        const tip = isBox(next.kind) ? [x1, lane.mid] : [x1 + right, levelOf(next.kind, lane)];
        upper.push([x1 - right, lane.top], tip);
        lower.push([x1 - right, lane.bottom], tip);
      }
      const back = lower.slice(prev === void 0 ? 0 : 1, next === void 0 ? lower.length : -1).reverse();
      const fill = run.kind === "unknown" ? "url(#wd-hatch)" : FILLS[run.fill - 2] ?? "#fff";
      out.push(`<polygon points="${pointsOf([...upper, ...back])}" fill="${fill}"/>`);
      out.push(stroke(pathOf2(upper) + pathOf2(lower)));
      const label = run.label === void 0 ? "" : fitLabel(run.label, x1 - x0 - 2 * slope);
      if (label !== "")
        out.push(text2((x0 + x1) / 2, lane.mid + BASELINE2, "middle", LABEL_SIZE, label));
      return;
    }
    const start = x0 + left;
    const end = x1 - right;
    const level = levelOf(run.kind, lane);
    const points = [];
    if (prev !== void 0 && !isBox(prev.kind))
      points.push([x0 - left, levelOf(prev.kind, lane)]);
    points.push([start, level]);
    if (isClock(run.kind)) {
      const other = run.kind === "clockPos" ? lane.top : lane.bottom;
      const clamp = (x) => Math.max(x, start);
      for (let step = 0; step < run.length; step += 1) {
        const edge = clamp(x0 + step * cell);
        const half = clamp(x0 + (step + 0.5) * cell);
        points.push([edge, level], [edge, other], [half, other], [half, level]);
        if (run.arrow) {
          const head = run.kind === "clockPos" ? -1 : 1;
          const tail = lane.mid - 3 * head;
          const arrow = `<polygon points="${pointsOf([[edge - 4, tail], [edge + 4, tail], [edge, lane.mid + 5 * head]])}" fill="${INK2}"/>`;
          (edge === laneX ? over : out).push(arrow);
        }
      }
    }
    points.push([end, level]);
    out.push(stroke(pathOf2(points), isDashed(run.kind)));
  });
  for (const gap of gaps) {
    const x = xOf(gap + 0.5);
    const low = lane.bottom + 4;
    const high = lane.top - 4;
    out.push(`<polygon points="${pointsOf([[x - 6, low], [x, high], [x + 6, high], [x, low]])}" fill="#fff"/>`);
    out.push(stroke(pathOf2([[x - 6, low], [x, high]]) + pathOf2([[x, low], [x + 6, high]])));
  }
}
function flatten(rows, level, signals, brackets) {
  for (const row of rows) {
    if (row.type === "signal") {
      signals.push(row);
      continue;
    }
    const first = signals.length;
    const bracket = { level, first, last: first, name: row.name };
    const place = brackets.push(bracket) - 1;
    flatten(row.rows, level + 1, signals, brackets);
    if (signals.length === first)
      brackets.splice(place, 1);
    else
      bracket.last = signals.length - 1;
  }
}
function drawWaveDiagram(diagram) {
  const signals = [];
  const brackets = [];
  flatten(diagram.rows, 0, signals, brackets);
  const nameWidth = signals.reduce((widest, row) => Math.max(widest, row.name.length), 0) * CHAR_WIDTH;
  const laneX = MARGIN + diagram.groupDepth * GUTTER + (nameWidth > 0 ? nameWidth + NAME_GAP : 0);
  const column = COLUMN * (diagram.hscale ?? 1);
  const waveWidth = diagram.columns * column;
  const head = captionBands(diagram.head);
  const foot = captionBands(diagram.foot);
  const top = MARGIN + head.text + head.numbers;
  const rowsBottom = top + Math.max(signals.length, 1) * ROW;
  const width = Math.max(laneX + waveWidth, captionWidth(diagram.head) + MARGIN, captionWidth(diagram.foot) + MARGIN) + MARGIN;
  const height = rowsBottom + foot.numbers + foot.text + MARGIN;
  const frame = { laneX, column, columns: diagram.columns, width };
  const hatched = signals.some((row) => row.runs.some((run) => run.kind === "unknown"));
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${fmt2(width)}" height="${fmt2(height)}" viewBox="0 0 ${fmt2(width)} ${fmt2(height)}">`);
  out.push(`<rect width="${fmt2(width)}" height="${fmt2(height)}" fill="#fff"/>`);
  out.push(`<defs><clipPath id="wd-clip"><rect x="${fmt2(laneX)}" y="0" width="${fmt2(waveWidth)}" height="${fmt2(height)}"/></clipPath>${hatched ? HATCH : ""}</defs>`);
  let grid = "";
  for (let index = 0; index <= diagram.columns; index += 1) {
    grid += `M${fmt2(laneX + index * column)} ${top}V${rowsBottom}`;
  }
  out.push(`<path d="${grid}" fill="none" stroke="${GRID}" stroke-dasharray="2 3"/>`);
  for (const bracket of brackets) {
    const x = MARGIN + bracket.level * GUTTER + 16;
    const high = top + bracket.first * ROW + 5;
    const low = top + (bracket.last + 1) * ROW - 5;
    out.push(`<path d="M${x + 5} ${high}H${x}V${low}H${x + 5}" fill="none" stroke="${INK2}"/>`);
    if (bracket.name !== "") {
      const middle = (high + low) / 2;
      out.push(text2(x - 4, middle, "middle", LABEL_SIZE, bracket.name, ` transform="rotate(-90 ${x - 4} ${fmt2(middle)})"`));
    }
  }
  const lanes = signals.map((_, index) => {
    const y = top + index * ROW;
    return { top: y + WAVE_INSET, mid: y + ROW / 2, bottom: y + ROW - WAVE_INSET };
  });
  signals.forEach((row, index) => {
    const lane = lanes[index];
    if (row.name !== "")
      out.push(text2(laneX - NAME_GAP, lane.mid + BASELINE2, "end", NAME_SIZE, row.name));
  });
  if (diagram.head !== void 0)
    drawCaption(diagram.head, MARGIN + 16, top - 5, frame, out);
  if (diagram.foot !== void 0)
    drawCaption(diagram.foot, rowsBottom + foot.numbers + 18, rowsBottom + 12, frame, out);
  const over = [];
  out.push('<g clip-path="url(#wd-clip)">');
  signals.forEach((row, index) => drawSignal(row, laneX, column, lanes[index], out, over));
  out.push("</g>");
  out.push(...over);
  const nodes = /* @__PURE__ */ new Map();
  const labels = [];
  signals.forEach((row, index) => {
    const lane = lanes[index];
    for (const node of row.nodes ?? []) {
      const point = [laneX + (node.cell * row.period - row.phase) * column, lane.mid];
      nodes.set(node.name, point);
      if (node.label)
        labels.push(nodeLabel(node.name, point, lane.top));
    }
  });
  if (diagram.edges !== void 0)
    drawEdges(diagram.edges, nodes, out, labels);
  out.push(...labels);
  out.push("</svg>");
  return { svg: out.join("\n") + "\n", width, height };
}

// node_modules/@danielsimonjr/sciengjs/dist/wavedrom/render.js
function renderWaveDiagramSvg(diagram) {
  const drawing = drawWaveDiagram(diagram);
  const clean = sanitizeSvg(drawing.svg);
  const warnings = [...diagram.warnings, ...clean.warnings];
  if (holdsForbiddenChar([diagram.rows, diagram.edges, diagram.head, diagram.foot]) && !warnings.includes(FORBIDDEN_CHAR_WARNING))
    warnings.push(FORBIDDEN_CHAR_WARNING);
  return { svg: clean.svg, width: drawing.width, height: drawing.height, warnings };
}
function renderWavedromSvg(source) {
  return renderWaveDiagramSvg(readWaveJson(source));
}

export {
  renderWaveDiagramSvg,
  renderWavedromSvg
};
