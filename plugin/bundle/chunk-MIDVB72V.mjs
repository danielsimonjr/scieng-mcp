import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  cubicRange
} from "./chunk-DJBWQHFN.mjs";
import {
  escapeXml
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dxf/draw.js
var DXF_MARGIN = 16;
var DXF_DEFAULT_WIDTH = 800;
var DXF_MIN_SIDE = 64;
var DXF_MAX_SIDE = 8192;
var CHAR_WIDTH = 0.6;
function shapesBox(shapes) {
  if (shapes.length === 0)
    return void 0;
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const add = (x, y) => {
    box.minX = Math.min(box.minX, x);
    box.maxX = Math.max(box.maxX, x);
    box.minY = Math.min(box.minY, y);
    box.maxY = Math.max(box.maxY, y);
  };
  for (const shape of shapes) {
    if (shape.kind === "text") {
      const along = CHAR_WIDTH * shape.height * shape.text.length;
      const cos = Math.cos(shape.angle);
      const sin = Math.sin(shape.angle);
      add(shape.x, shape.y);
      add(shape.x + cos * along, shape.y + sin * along);
      add(shape.x - sin * shape.height, shape.y + cos * shape.height);
      add(shape.x + cos * along - sin * shape.height, shape.y + sin * along + cos * shape.height);
      continue;
    }
    let [x, y] = shape.start;
    add(x, y);
    for (const curve of shape.curves) {
      if (curve.length === 6) {
        const [x1, y1, x2, y2, x3, y3] = curve;
        const xs = cubicRange(x, x1, x2, x3);
        const ys = cubicRange(y, y1, y2, y3);
        add(xs[0], ys[0]);
        add(xs[1], ys[1]);
      }
      x = curve[curve.length - 2];
      y = curve[curve.length - 1];
      add(x, y);
    }
  }
  return box;
}
function finiteBox(shapes) {
  const box = shapesBox(shapes);
  if (box !== void 0 && !(Number.isFinite(box.maxX - box.minX) && Number.isFinite(box.maxY - box.minY))) {
    throw new RenderError("E_INPUT", "a coordinate of the drawing is not a finite number; the scale of an insert is too large");
  }
  return box;
}
var fmt = (value) => String(Math.round(value * 100) / 100);
function drawDxf(shapes, page) {
  const box = finiteBox(shapes);
  if (box === void 0)
    throw new RenderError("E_INPUT", "the drawing has no entity to draw");
  const wide = box.maxX - box.minX;
  const high = box.maxY - box.minY;
  const width = page.width ?? DXF_DEFAULT_WIDTH;
  const innerWidth = width - 2 * DXF_MARGIN;
  let height = page.height;
  if (height === void 0) {
    height = wide > 0 ? Math.min(DXF_MAX_SIDE, Math.max(DXF_MIN_SIDE, Math.ceil(high / wide * innerWidth) + 2 * DXF_MARGIN)) : width;
  }
  const innerHeight = height - 2 * DXF_MARGIN;
  let scale = Math.min(wide > 0 ? innerWidth / wide : Infinity, high > 0 ? innerHeight / high : Infinity);
  if (!Number.isFinite(scale))
    scale = 1;
  const left = (width - wide * scale) / 2;
  const top = (height - high * scale) / 2;
  const at = (x, y) => `${fmt(left + (x - box.minX) * scale)} ${fmt(top + (box.maxY - y) * scale)}`;
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`);
  out.push(`<rect width="${width}" height="${height}" fill="#fff"/>`);
  let d = "";
  let stroke = "";
  const flush = () => {
    if (d !== "")
      out.push(`<path d="${d}" fill="none" stroke="${stroke}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>`);
    d = "";
  };
  for (const shape of shapes) {
    if (shape.kind === "text") {
      flush();
      const point = at(shape.x, shape.y);
      const turn = shape.angle === 0 ? "" : ` transform="rotate(${fmt(-shape.angle * 180 / Math.PI)} ${point})"`;
      const [x, y] = point.split(" ");
      out.push(`<text x="${x}" y="${y}" font-family="sans-serif" font-size="${fmt(shape.height * scale)}" fill="${shape.colour}"${turn}>${escapeXml(shape.text)}</text>`);
      continue;
    }
    if (shape.colour !== stroke)
      flush();
    stroke = shape.colour;
    d += `M${at(...shape.start)}`;
    for (const curve of shape.curves) {
      if (curve.length === 6)
        d += `C${at(curve[0], curve[1])} ${at(curve[2], curve[3])} ${at(curve[4], curve[5])}`;
      else
        d += `L${at(curve[0], curve[1])}`;
    }
    if (shape.closed)
      d += "Z";
  }
  flush();
  out.push("</svg>");
  return { svg: out.join("\n") + "\n", width, height };
}

export {
  DXF_MIN_SIDE,
  DXF_MAX_SIDE,
  finiteBox,
  drawDxf
};
