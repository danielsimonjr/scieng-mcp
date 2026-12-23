import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readMapSource
} from "./chunk-SLTTFOVK.mjs";
import {
  GEOJSON_PROJECTIONS,
  MAX_MAP_SIDE,
  MIN_MAP_SIDE,
  degreeLabel,
  fitMap,
  graticuleLines,
  graticuleStep,
  lineMiddle,
  mapBounds,
  ringCentroid,
  scaleBar
} from "./chunk-DW5PAEF6.mjs";
import {
  MAX_PROPERTY_NAME_CHARS
} from "./chunk-KHJ5Y226.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  escapeXml,
  holdsForbiddenChar,
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/geojson/draw.js
var MAX_LABEL_CHARS = 64;
var MARGIN = 20;
var GRATICULE_MARGIN = 40;
var BAR_SPACE = 40;
var BAR_RISE = 10;
var BAR_TICK = 4;
var BAR_TEXT_DROP = 16;
var BAR_PART = 4;
var POINT_RADIUS = 4;
var LABEL_SIZE = 11;
var POINT_LABEL_SHIFT = 7;
var LABEL_BASELINE = 4;
var LINE_LABEL_RISE = 6;
var DEGREE_SIZE = 10;
var MERIDIAN_LABEL_DROP = 14;
var PARALLEL_LABEL_GAP = 5;
var PARALLEL_LABEL_BASELINE = 3.5;
var INK = "#000";
var DEGREE_INK = "#555";
var GRID_INK = "#ccc";
var FRAME_INK = "#999";
var COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
var STYLE_NAMES = ["stroke", "stroke-width", "stroke-opacity", "fill", "fill-opacity", "marker-color"];
function featureStyle(properties, bad) {
  const own = (name) => properties?.[name];
  const fail = (name) => {
    bad.set(name, (bad.get(name) ?? 0) + 1);
  };
  const color = (name, fallback) => {
    const value = own(name);
    if (value === void 0)
      return fallback;
    if (typeof value === "string" && COLOR.test(value))
      return value;
    fail(name);
    return fallback;
  };
  const number = (name, most, fallback) => {
    const value = own(name);
    if (value === void 0)
      return fallback;
    if (typeof value === "number" && value >= 0 && value <= most)
      return value;
    fail(name);
    return fallback;
  };
  return {
    stroke: color("stroke", "#555555"),
    strokeWidth: number("stroke-width", 20, 2),
    strokeOpacity: number("stroke-opacity", 1, 1),
    fill: color("fill", "#555555"),
    fillOpacity: number("fill-opacity", 1, 0.6),
    markerColor: color("marker-color", "#7e7e7e")
  };
}
function labelText(properties, name) {
  if (properties === null || name === void 0)
    return void 0;
  const value = properties[name];
  if (typeof value === "number")
    return String(value);
  if (typeof value !== "string" || value === "")
    return void 0;
  const chars = Array.from(value.slice(0, 2 * MAX_LABEL_CHARS + 2));
  return chars.length > MAX_LABEL_CHARS ? `${chars.slice(0, MAX_LABEL_CHARS).join("")}\u2026` : value;
}
function fmt(value) {
  return String(Math.round(value * 100) / 100);
}
var text = (x, y, anchor, size, ink, value) => `<text x="${fmt(x)}" y="${fmt(y)}" text-anchor="${anchor}" font-family="sans-serif" font-size="${size}" fill="${ink}">${escapeXml(value)}</text>`;
function toPixels(flat, fit) {
  const out = new Array(flat.length);
  for (let index = 0; index < flat.length; index += 2) {
    out[index] = fit.x(flat[index]);
    out[index + 1] = fit.y(flat[index + 1]);
  }
  return out;
}
function pathData(pixels) {
  let out = `M${fmt(pixels[0])} ${fmt(pixels[1])}L`;
  for (let index = 2; index < pixels.length; index += 2) {
    out += `${index > 2 ? " " : ""}${fmt(pixels[index])} ${fmt(pixels[index + 1])}`;
  }
  return out;
}
function drawFeature(feature, style, label, fit, shapes, labels) {
  const line = `stroke="${style.stroke}" stroke-width="${style.strokeWidth}" stroke-opacity="${style.strokeOpacity}" stroke-linejoin="round"`;
  feature.shapes.forEach((shape, index) => {
    const rings = shape.rings.map((ring) => toPixels(ring, fit));
    const first = rings[0];
    const wanted = index === 0 && label !== void 0;
    if (shape.kind === "point") {
      const [x, y] = first;
      shapes.push(`<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${POINT_RADIUS}" fill="${style.markerColor}" stroke="#fff" stroke-width="1"/>`);
      if (wanted)
        labels.push(text(x + POINT_LABEL_SHIFT, y + LABEL_BASELINE, "start", LABEL_SIZE, INK, label));
    } else if (shape.kind === "line") {
      shapes.push(`<path d="${pathData(first)}" fill="none" ${line} stroke-linecap="round"/>`);
      if (wanted) {
        const [x, y] = lineMiddle(first);
        labels.push(text(x, y - LINE_LABEL_RISE, "middle", LABEL_SIZE, INK, label));
      }
    } else {
      const d = rings.map((ring) => `${pathData(ring)}Z`).join("");
      shapes.push(`<path d="${d}" fill-rule="evenodd" fill="${style.fill}" fill-opacity="${style.fillOpacity}" ${line}/>`);
      if (wanted) {
        const [x, y] = ringCentroid(first);
        labels.push(text(x, y + LABEL_BASELINE, "middle", LABEL_SIZE, INK, label));
      }
    }
  });
}
function drawGraticule(bounds, fit, out) {
  const step = graticuleStep(Math.max(bounds.east - bounds.west, bounds.north - bounds.south));
  const meridians = graticuleLines(bounds.west, bounds.east, step);
  const parallels = graticuleLines(bounds.south, bounds.north, step);
  let d = "";
  for (const lon of meridians)
    d += `M${fmt(fit.x(lon))} ${fmt(fit.top)}V${fmt(fit.bottom)}`;
  for (const lat of parallels)
    d += `M${fmt(fit.left)} ${fmt(fit.y(lat))}H${fmt(fit.right)}`;
  if (d !== "")
    out.push(`<path d="${d}" fill="none" stroke="${GRID_INK}" stroke-width="0.5"/>`);
  out.push(`<rect x="${fmt(fit.left)}" y="${fmt(fit.top)}" width="${fmt(fit.right - fit.left)}" height="${fmt(fit.bottom - fit.top)}" fill="none" stroke="${FRAME_INK}" stroke-width="1"/>`);
  for (const lon of meridians)
    out.push(text(fit.x(lon), fit.bottom + MERIDIAN_LABEL_DROP, "middle", DEGREE_SIZE, DEGREE_INK, degreeLabel(lon, "lon")));
  for (const lat of parallels) {
    out.push(text(fit.left - PARALLEL_LABEL_GAP, fit.y(lat) + PARALLEL_LABEL_BASELINE, "end", DEGREE_SIZE, DEGREE_INK, degreeLabel(lat, "lat")));
  }
}
function drawMap(data, options) {
  const { width, height } = options;
  const warnings = [...data.warnings];
  const out = [];
  const labels = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`);
  out.push(`<rect width="${width}" height="${height}" fill="#fff"/>`);
  const withBar = options.scaleBar && options.projection === "equirectangular";
  if (data.bounds !== void 0) {
    const margin = options.graticule ? GRATICULE_MARGIN : MARGIN;
    const shown = mapBounds(data.bounds, options.projection);
    if (shown.cut)
      warnings.push("the mercator projection has no value near a pole; each latitude beyond 85.05113 degrees is cut to that value");
    const midLat = (data.bounds.south + data.bounds.north) / 2;
    const box = { left: margin, top: margin, width: width - 2 * margin, height: height - 2 * margin - (withBar ? BAR_SPACE : 0) };
    const fit = fitMap(shown.bounds, options.projection, midLat, box);
    if (options.graticule)
      drawGraticule(shown.bounds, fit, out);
    const bad = /* @__PURE__ */ new Map();
    const texts = [];
    for (const feature of data.features) {
      const style = featureStyle(feature.properties, bad);
      const label = feature.shapes.length > 0 ? labelText(feature.properties, options.label) : void 0;
      if (label !== void 0)
        labels.push(label);
      drawFeature(feature, style, label, fit, out, texts);
    }
    out.push(...texts);
    for (const name of STYLE_NAMES) {
      const count = bad.get(name);
      if (count !== void 0)
        warnings.push(`features with a value of the style property ${name} outside its pattern: ${count}; the default applies`);
    }
    if (withBar) {
      const bar = scaleBar(fit.scale, width / BAR_PART);
      const y = height - margin - BAR_RISE;
      const x1 = margin + bar.pixels;
      const ticks = `V${fmt(y + BAR_TICK)}`;
      out.push(`<path d="M${margin} ${fmt(y)}H${fmt(x1)}M${margin} ${fmt(y - BAR_TICK)}${ticks}M${fmt(x1)} ${fmt(y - BAR_TICK)}${ticks}" fill="none" stroke="${INK}" stroke-width="1.5"/>`);
      out.push(text((margin + x1) / 2, y + BAR_TEXT_DROP, "middle", DEGREE_SIZE, INK, `${bar.km} km`));
    }
  }
  if (options.scaleBar && !withBar)
    warnings.push("the scale bar needs the projection equirectangular; the map has no scale bar");
  out.push("</svg>");
  return { svg: out.join("\n") + "\n", width, height, warnings, labels };
}

// node_modules/@danielsimonjr/sciengjs/dist/geojson/render.js
function readProjection(options) {
  const value = options.projection;
  if (value === void 0)
    return "equirectangular";
  if (!GEOJSON_PROJECTIONS.includes(value))
    throw new RenderError("E_INPUT", "option projection must be equirectangular or mercator");
  return value;
}
function readSide(options, name, fallback) {
  const value = options[name];
  if (value === void 0)
    return fallback;
  if (typeof value === "number" && Number.isInteger(value) && value >= MIN_MAP_SIDE && value <= MAX_MAP_SIDE)
    return value;
  throw new RenderError("E_INPUT", `option ${name} must be a whole number from ${MIN_MAP_SIDE} to ${MAX_MAP_SIDE}`);
}
function readFlag(options, name) {
  const value = options[name];
  if (value === void 0)
    return false;
  if (typeof value !== "boolean")
    throw new RenderError("E_INPUT", `option ${name} must be true or false`);
  return value;
}
function readMapOptions(options) {
  const out = {
    projection: readProjection(options),
    width: readSide(options, "width", 800),
    height: readSide(options, "height", 600),
    graticule: readFlag(options, "graticule"),
    scaleBar: readFlag(options, "scaleBar")
  };
  const label = options.label;
  if (label !== void 0) {
    if (typeof label !== "string" || label.length < 1 || label.length > MAX_PROPERTY_NAME_CHARS) {
      throw new RenderError("E_INPUT", `option label must be a string of 1 to ${MAX_PROPERTY_NAME_CHARS} characters`);
    }
    out.label = label;
  }
  return out;
}
function renderGeoJsonSvg(source, options, type = "geojson") {
  const drawing = drawMap(readMapSource(type, source), options);
  const clean = sanitizeSvg(drawing.svg);
  const warnings = [...drawing.warnings, ...clean.warnings];
  if (holdsForbiddenChar(drawing.labels) && !warnings.includes(FORBIDDEN_CHAR_WARNING))
    warnings.push(FORBIDDEN_CHAR_WARNING);
  return { svg: clean.svg, width: drawing.width, height: drawing.height, warnings };
}

export {
  readProjection,
  readMapOptions,
  renderGeoJsonSvg
};
