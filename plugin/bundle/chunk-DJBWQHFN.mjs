import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  BY_LAYER
} from "./chunk-Z7EQRFG7.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dxf/geometry.js
function bulgeArc(x1, y1, x2, y2, bulge) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const offset = (1 - bulge * bulge) / (4 * bulge);
  const cx = (x1 + x2) / 2 - dy * offset;
  const cy = (y1 + y2) / 2 + dx * offset;
  return { cx, cy, r: Math.hypot(x1 - cx, y1 - cy), start: Math.atan2(y1 - cy, x1 - cx), sweep: 4 * Math.atan(bulge) };
}
function sweepBetween(start, end, turn) {
  const sweep = ((end - start) % turn + turn) % turn;
  return sweep === 0 ? turn : sweep;
}
function ellipseCubics(cx, cy, ux, uy, vx, vy, start, sweep) {
  const pieces = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2) - 1e-9));
  const step = sweep / pieces;
  const k = 4 / 3 * Math.tan(step / 4);
  const curves = [];
  for (let piece = 0; piece < pieces; piece += 1) {
    const t0 = start + piece * step;
    const t1 = t0 + step;
    const c0 = Math.cos(t0);
    const s0 = Math.sin(t0);
    const c1 = Math.cos(t1);
    const s1 = Math.sin(t1);
    const x0 = cx + ux * c0 + vx * s0;
    const y0 = cy + uy * c0 + vy * s0;
    const x3 = cx + ux * c1 + vx * s1;
    const y3 = cy + uy * c1 + vy * s1;
    curves.push([x0 + k * (vx * c0 - ux * s0), y0 + k * (vy * c0 - uy * s0), x3 - k * (vx * c1 - ux * s1), y3 - k * (vy * c1 - uy * s1), x3, y3]);
  }
  return curves;
}
function cubicRange(p0, p1, p2, p3) {
  let low = Math.min(p0, p3);
  let high = Math.max(p0, p3);
  const a = p3 - 3 * p2 + 3 * p1 - p0;
  const b = 2 * (p2 - 2 * p1 + p0);
  const c = p1 - p0;
  const roots = [];
  if (a === 0) {
    if (b !== 0)
      roots.push(-c / b);
  } else {
    const root = Math.sqrt(b * b - 4 * a * c);
    roots.push((-b + root) / (2 * a), (-b - root) / (2 * a));
  }
  for (const t of roots) {
    if (t > 0 && t < 1) {
      const u = 1 - t;
      const value = u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
  }
  return [low, high];
}
var IDENTITY = [1, 0, 0, 1, 0, 0];
function multiply(outer, inner) {
  const [a, b, c, d, e, f] = outer;
  const [p, q, r, s, t, u] = inner;
  return [a * p + c * q, b * p + d * q, a * r + c * s, b * r + d * s, a * t + c * u + e, b * t + d * u + f];
}
function insertMatrix(x, y, sx, sy, degrees, baseX, baseY, cellX, cellY) {
  const angle = degrees * Math.PI / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const a = cos * sx;
  const b = sin * sx;
  const c = -sin * sy;
  const d = cos * sy;
  return [a, b, c, d, x + cos * cellX - sin * cellY - a * baseX - c * baseY, y + sin * cellX + cos * cellY - b * baseX - d * baseY];
}

// node_modules/@danielsimonjr/sciengjs/dist/dxf/expand.js
var MAX_DXF_DEPTH = 16;
var MAX_DXF_EXPANSION = 5e5;
var MAX_DXF_TEXT_BYTES = 10485760;
var LINE_STEP = 5 / 3;
var TURN = 2 * Math.PI;
var RADIANS = Math.PI / 180;
var BLACK = "#000000";
var COLOURS = [void 0, "#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", BLACK, "#808080", "#c0c0c0"];
function colourOf(index) {
  return COLOURS[index];
}
function checkBlocks(blocks) {
  const state = /* @__PURE__ */ new Map();
  for (const root of blocks.values()) {
    if (state.has(root))
      continue;
    state.set(root, "open");
    const stack = [{ block: root, at: 0 }];
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const entity = top.block.entities[top.at];
      top.at += 1;
      if (entity === void 0) {
        state.set(top.block, "done");
        stack.pop();
        continue;
      }
      const target = entity.kind === "INSERT" ? blocks.get(entity.block) : void 0;
      if (target === void 0)
        continue;
      const seen = state.get(target);
      if (seen === "open")
        throw inputError(entity.line, `the block ${target.name} inserts itself`);
      if (seen === void 0) {
        state.set(target, "open");
        stack.push({ block: target, at: 0 });
      }
    }
  }
}
function polylineCurves(vertices, closed, bulges) {
  const curves = [];
  const parts = closed ? vertices.length : vertices.length - 1;
  for (let index = 0; index < parts; index += 1) {
    const from = vertices[index];
    const to = vertices[(index + 1) % vertices.length];
    if (bulges && from.bulge !== 0 && (from.x !== to.x || from.y !== to.y)) {
      const arc = bulgeArc(from.x, from.y, to.x, to.y, from.bulge);
      curves.push(...ellipseCubics(arc.cx, arc.cy, arc.r, 0, 0, arc.r, arc.start, arc.sweep));
    } else {
      curves.push([to.x, to.y]);
    }
  }
  return curves;
}
function pathOf(entity) {
  switch (entity.kind) {
    case "LINE":
      return { start: [entity.x1, entity.y1], curves: [[entity.x2, entity.y2]], closed: false };
    case "CIRCLE":
      return { start: [entity.cx + entity.r, entity.cy], curves: ellipseCubics(entity.cx, entity.cy, entity.r, 0, 0, entity.r, 0, TURN), closed: true };
    case "ARC": {
      const start = entity.start * RADIANS;
      const curves = ellipseCubics(entity.cx, entity.cy, entity.r, 0, 0, entity.r, start, sweepBetween(entity.start, entity.end, 360) * RADIANS);
      return { start: [entity.cx + entity.r * Math.cos(start), entity.cy + entity.r * Math.sin(start)], curves, closed: false };
    }
    case "ELLIPSE": {
      const vx = -entity.my * entity.ratio;
      const vy = entity.mx * entity.ratio;
      const sweep = sweepBetween(entity.start, entity.end, TURN);
      const cos = Math.cos(entity.start);
      const sin = Math.sin(entity.start);
      return {
        start: [entity.cx + entity.mx * cos + vx * sin, entity.cy + entity.my * cos + vy * sin],
        curves: ellipseCubics(entity.cx, entity.cy, entity.mx, entity.my, vx, vy, entity.start, sweep),
        closed: sweep === TURN
      };
    }
    case "LWPOLYLINE":
    case "POLYLINE":
    case "SPLINE": {
      const first = entity.vertices[0];
      return { start: [first.x, first.y], curves: polylineCurves(entity.vertices, entity.closed, entity.kind !== "SPLINE"), closed: entity.closed };
    }
    default:
      return void 0;
  }
}
function expandDrawing(drawing, layers) {
  checkBlocks(drawing.blocks);
  const shapes = [];
  let work = 0;
  let textBytes = 0;
  let otherColours = 0;
  const encoder = new TextEncoder();
  const bytesOf = /* @__PURE__ */ new Map();
  const spend = (amount, line) => {
    work += amount;
    if (work > MAX_DXF_EXPANSION)
      throw new RenderError("E_LIMIT", `the expansion of the drawing is over the limit of ${MAX_DXF_EXPANSION}`, { line });
  };
  const placeText = (entity) => {
    let bytes = bytesOf.get(entity);
    if (bytes === void 0) {
      bytes = encoder.encode(entity.text).length;
      bytesOf.set(entity, bytes);
    }
    textBytes += bytes;
    if (textBytes > MAX_DXF_TEXT_BYTES) {
      throw new RenderError("E_LIMIT", `the text of the drawing is over the limit of ${MAX_DXF_TEXT_BYTES} bytes`, { line: entity.line });
    }
  };
  const visible = (name) => {
    if (layers !== void 0)
      return layers.has(name);
    const layer = drawing.layers.get(name);
    return layer === void 0 || layer.on && !layer.frozen;
  };
  const colourText = (index) => {
    const colour = colourOf(index);
    if (colour === void 0)
      otherColours += 1;
    return colour ?? BLACK;
  };
  const walk = (entities, matrix, depth, insertLayer, insertColour) => {
    const [a, b, c, d, e, f] = matrix;
    const px = (x, y) => a * x + c * y + e;
    const py = (x, y) => b * x + d * y + f;
    for (const entity of entities) {
      const layer = entity.layer === "0" && insertLayer !== void 0 ? insertLayer : entity.layer;
      const colour = entity.colour === 0 ? insertColour : entity.colour === BY_LAYER ? drawing.layers.get(layer)?.colour ?? 7 : entity.colour;
      if (entity.kind === "INSERT") {
        const block = drawing.blocks.get(entity.block);
        if (block === void 0)
          continue;
        if (depth >= MAX_DXF_DEPTH)
          throw new RenderError("E_LIMIT", `the inserts nest deeper than ${MAX_DXF_DEPTH} blocks`, { line: entity.line });
        for (let row = 0; row < entity.rows; row += 1) {
          for (let column = 0; column < entity.columns; column += 1) {
            spend(1, entity.line);
            const copy = insertMatrix(entity.x, entity.y, entity.sx, entity.sy, entity.rotation, block.x, block.y, column * entity.columnSpacing, row * entity.rowSpacing);
            walk(block.entities, multiply(matrix, copy), depth + 1, layer, colour);
          }
        }
      } else if (entity.kind === "TEXT" || entity.kind === "MTEXT") {
        const lines = entity.text.split("\n");
        spend(1 + lines.length, entity.line);
        if (!visible(layer))
          continue;
        placeText(entity);
        const angle = entity.rotation * RADIANS;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const height = entity.height * Math.hypot(-a * sin + c * cos, -b * sin + d * cos);
        const turned = Math.atan2(b * cos + d * sin, a * cos + c * sin);
        const drop = entity.kind === "MTEXT" ? 1 : 0;
        lines.forEach((text, index) => {
          if (text === "")
            return;
          const down = (drop + index * LINE_STEP) * entity.height;
          const x = entity.x + sin * down;
          const y = entity.y - cos * down;
          shapes.push({ kind: "text", colour: colourText(colour), x: px(x, y), y: py(x, y), height, angle: turned, text });
        });
      } else {
        const path = pathOf(entity);
        spend(1 + ("vertices" in entity ? entity.vertices.length : 0), entity.line);
        if (!visible(layer))
          continue;
        const curves = path.curves.map((curve) => {
          const out = [];
          for (let at = 0; at < curve.length; at += 2)
            out.push(px(curve[at], curve[at + 1]), py(curve[at], curve[at + 1]));
          return out;
        });
        shapes.push({ kind: "path", colour: colourText(colour), start: [px(...path.start), py(...path.start)], curves, closed: path.closed });
      }
    }
  };
  walk(drawing.entities, IDENTITY, 0, void 0, 7);
  return { shapes, warnings: otherColours > 0 ? [`a colour index outside 1 to 9 draws black: ${otherColours} entities`] : [] };
}

export {
  cubicRange,
  MAX_DXF_DEPTH,
  MAX_DXF_EXPANSION,
  MAX_DXF_TEXT_BYTES,
  colourOf,
  checkBlocks,
  expandDrawing
};
