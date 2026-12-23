import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readXml,
  shownName,
  xmlAttribute,
  xmlPosition
} from "./chunk-EFQUZZHH.mjs";
import {
  MAX_COLLECTION_NESTING,
  MAX_FEATURES,
  MAX_LINE_POSITIONS,
  MAX_POSITIONS,
  readGeoJson
} from "./chunk-KHJ5Y226.mjs";
import {
  count
} from "./chunk-CW455UDL.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/geojson/collect.js
function newCounts() {
  return {
    geometries: { Point: 0, MultiPoint: 0, LineString: 0, MultiLineString: 0, Polygon: 0, MultiPolygon: 0, GeometryCollection: 0 },
    positions: 0,
    west: Infinity,
    south: Infinity,
    east: -Infinity,
    north: -Infinity,
    wide: 0
  };
}
function rangeMessage(lon, lat) {
  if (!(lon >= -180 && lon <= 180))
    return `the longitude ${lon} is outside the range from -180 to 180`;
  if (!(lat >= -90 && lat <= 90))
    return `the latitude ${lat} is outside the range from -90 to 90`;
  return void 0;
}
function addPosition(counts, lon, lat, out) {
  if (lon < counts.west)
    counts.west = lon;
  if (lon > counts.east)
    counts.east = lon;
  if (lat < counts.south)
    counts.south = lat;
  if (lat > counts.north)
    counts.north = lat;
  out.push(lon, lat);
}
function addSpan(counts, flat) {
  let low = Infinity;
  let high = -Infinity;
  for (let index = 0; index < flat.length; index += 2) {
    const lon = flat[index];
    if (lon < low)
      low = lon;
    if (lon > high)
      high = lon;
  }
  if (high - low > 180)
    counts.wide += 1;
}
function finishMap(features, counts, more) {
  const warnings = [];
  if (counts.positions === 0)
    warnings.push("the source has no position; the map is empty");
  if (counts.wide > 0) {
    warnings.push(`lines and polygons with a longitude span over 180 degrees: ${counts.wide}; such a shape can cross the antimeridian and then draws as a band across the page`);
  }
  warnings.push(...more);
  const data = { features, geometries: counts.geometries, positions: counts.positions, warnings };
  if (counts.positions > 0)
    data.bounds = { west: counts.west, south: counts.south, east: counts.east, north: counts.north };
  return data;
}

// node_modules/@danielsimonjr/sciengjs/dist/geojson/gpx.js
var GPX_NAMESPACE = "http://www.topografix.com/GPX/1/1";
var GPX_1_0_NAMESPACE = "http://www.topografix.com/GPX/1/0";
var MAX_GPX_ELEMENTS = 2e5;
var DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
function readGpx(source) {
  const document = readXml(source, { maxElements: MAX_GPX_ELEMENTS });
  const root = document.root;
  const fail = (element, code, message) => {
    const position = xmlPosition(source, element.offset);
    throw new RenderError(code, `line ${position.line}: ${message}`, position);
  };
  const isGpx = (element, local) => element.namespace === GPX_NAMESPACE && element.local === local;
  if (!isGpx(root, "gpx")) {
    if (root.namespace === GPX_1_0_NAMESPACE && root.local === "gpx")
      fail(root, "E_UNSUPPORTED", "the source is GPX 1.0; the reader takes GPX 1.1 only");
    fail(root, "E_INPUT", `the root element must be gpx in the namespace ${GPX_NAMESPACE}`);
  }
  const counts = newCounts();
  let short = 0;
  let dropped = 0;
  const readPoint = (element) => {
    const lat = xmlAttribute(element, "lat");
    const lon = xmlAttribute(element, "lon");
    if (lat === void 0 || lon === void 0)
      return fail(element, "E_INPUT", `the element ${element.local} needs the attributes lat and lon`);
    if (!DECIMAL.test(lat))
      fail(element, "E_INPUT", `the attribute lat of the element ${element.local} must be a decimal number`);
    if (!DECIMAL.test(lon))
      fail(element, "E_INPUT", `the attribute lon of the element ${element.local} must be a decimal number`);
    if (element.children.some((child) => isGpx(child, "ele") || isGpx(child, "time")))
      dropped += 1;
    const position = [Number(lon), Number(lat)];
    const range = rangeMessage(position[0], position[1]);
    if (range !== void 0)
      fail(element, "E_INPUT", range);
    return position;
  };
  const readLine = (owner, local, shapes) => {
    const points = owner.children.filter((child) => isGpx(child, local));
    if (points.length > MAX_LINE_POSITIONS) {
      fail(owner, "E_LIMIT", `a route or a track segment has ${points.length} points; the limit is ${MAX_LINE_POSITIONS}`);
    }
    if (points.length < 2) {
      for (const point of points)
        readPoint(point);
      short += 1;
      return false;
    }
    if (counts.positions + points.length > MAX_POSITIONS)
      fail(owner, "E_LIMIT", `the source has more than ${MAX_POSITIONS} points`);
    counts.positions += points.length;
    const flat = [];
    for (const point of points) {
      const [lon, lat] = readPoint(point);
      addPosition(counts, lon, lat, flat);
    }
    addSpan(counts, flat);
    shapes.push({ kind: "line", rings: [flat] });
    return true;
  };
  const features = [];
  for (const child of root.children) {
    if (!isGpx(child, "wpt") && !isGpx(child, "rte") && !isGpx(child, "trk"))
      continue;
    if (features.length >= MAX_FEATURES)
      fail(child, "E_LIMIT", `the source has more than ${MAX_FEATURES} waypoints, routes and tracks`);
    const shapes = [];
    if (child.local === "wpt") {
      if (counts.positions >= MAX_POSITIONS)
        fail(child, "E_LIMIT", `the source has more than ${MAX_POSITIONS} points`);
      const [lon, lat] = readPoint(child);
      counts.positions += 1;
      const flat = [];
      addPosition(counts, lon, lat, flat);
      shapes.push({ kind: "point", rings: [flat] });
      counts.geometries.Point += 1;
    } else if (child.local === "rte") {
      if (readLine(child, "rtept", shapes))
        counts.geometries.LineString += 1;
    } else {
      for (const segment of child.children) {
        if (isGpx(segment, "trkseg"))
          readLine(segment, "trkpt", shapes);
      }
      counts.geometries.MultiLineString += 1;
    }
    const name = child.children.find((item) => isGpx(item, "name"))?.text.trim() ?? "";
    features.push({ properties: name === "" ? null : { name }, shapes });
  }
  const more = short > 0 ? [`routes and track segments with fewer than two points: ${short}; such a line draws nothing`] : [];
  if (dropped > 0)
    more.push(`points with an elevation or a time: ${dropped}; the reader drops each elevation and each time`);
  const data = finishMap(features, counts, more);
  data.warnings.unshift(...document.warnings);
  return data;
}

// node_modules/@danielsimonjr/sciengjs/dist/geojson/wkt.js
var MAX_WKT_NUMBER_CHARS = 64;
var KEYWORDS = {
  POINT: "Point",
  LINESTRING: "LineString",
  POLYGON: "Polygon",
  MULTIPOINT: "MultiPoint",
  MULTILINESTRING: "MultiLineString",
  MULTIPOLYGON: "MultiPolygon",
  GEOMETRYCOLLECTION: "GeometryCollection"
};
var NOT_DRAWN = ["CIRCULARSTRING", "COMPOUNDCURVE", "CURVEPOLYGON", "MULTICURVE", "MULTISURFACE", "POLYHEDRALSURFACE", "TIN", "TRIANGLE"];
var TAGS = [["ZM", 4], ["Z", 3], ["M", 3]];
var NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
var SRID = /^\d{1,9}$/;
var isLetter = (code) => code >= 65 && code <= 90 || code >= 97 && code <= 122;
var isDigit = (code) => code >= 48 && code <= 57;
var startsNumber = (code) => isDigit(code) || code === 43 || code === 45 || code === 46;
function readWkt(source) {
  const end = source.length;
  count(end);
  const counts = newCounts();
  let tagged = 0;
  let at = 0;
  let line = 1;
  let lineStart = 0;
  let kind = "end";
  let text = "";
  let tokenLine = 1;
  let tokenColumn = 1;
  let lineBefore = 0;
  const failAt = (code, atLine, atColumn, message) => {
    throw new RenderError(code, `line ${atLine}, column ${atColumn}: ${message}`, { line: atLine, column: atColumn });
  };
  const fail = (message, code = "E_INPUT") => failAt(code, tokenLine, tokenColumn, message);
  const found = () => kind === "end" ? "the end of the source" : `"${shownName(text)}"`;
  const need = (what) => fail(`${what} is necessary here, and the source has ${found()}`);
  const next = () => {
    lineBefore = tokenLine;
    for (; at < end; at += 1) {
      const code2 = source.charCodeAt(at);
      if (code2 === 10) {
        line += 1;
        lineStart = at + 1;
      } else if (code2 !== 32 && code2 !== 9 && code2 !== 13) {
        break;
      }
    }
    tokenLine = line;
    tokenColumn = at - lineStart + 1;
    if (at >= end) {
      kind = "end";
      text = "";
      return;
    }
    const start = at;
    const code = source.charCodeAt(at);
    if (code === 40 || code === 41 || code === 44 || code === 59 || code === 61) {
      at += 1;
      text = source[start];
      kind = text;
    } else if (isLetter(code)) {
      while (at < end && isLetter(source.charCodeAt(at)))
        at += 1;
      kind = "word";
      text = source.slice(start, at);
    } else if (startsNumber(code)) {
      while (at < end) {
        const part = source.charCodeAt(at);
        if (!isLetter(part) && !startsNumber(part))
          break;
        if (at - start >= MAX_WKT_NUMBER_CHARS)
          fail(`a number is longer than ${MAX_WKT_NUMBER_CHARS} characters`, "E_LIMIT");
        at += 1;
      }
      kind = "number";
      text = source.slice(start, at);
    } else {
      fail(`the character U+${code.toString(16).toUpperCase().padStart(4, "0")} is not part of a WKT token`);
    }
  };
  const ordinate = () => {
    if (!NUMBER.test(text))
      fail(`the text "${shownName(text)}" is not a number of WKT`);
    const value = Number(text);
    if (!Number.isFinite(value))
      fail(`the number ${text} is not finite`);
    next();
    return value;
  };
  const position = (size, out) => {
    const atLine = tokenLine;
    const atColumn = tokenColumn;
    if (kind !== "number")
      need("a number");
    const lon = ordinate();
    let lat = 0;
    for (let index = 1; index < size; index += 1) {
      if (kind === ")" || kind === ",")
        fail(`a position of this geometry has exactly ${size} numbers`);
      if (kind !== "number")
        need("a number");
      const value = ordinate();
      if (index === 1)
        lat = value;
    }
    if (kind === "number")
      fail(`a position of this geometry has exactly ${size} numbers`);
    const range = rangeMessage(lon, lat);
    if (range !== void 0)
      failAt("E_INPUT", atLine, atColumn, range);
    counts.positions += 1;
    if (counts.positions > MAX_POSITIONS)
      failAt("E_LIMIT", atLine, atColumn, `the source has more than ${MAX_POSITIONS} positions`);
    addPosition(counts, lon, lat, out);
  };
  const list = (item) => {
    if (kind !== "(")
      need('"("');
    next();
    for (; ; ) {
      item();
      if (kind === ")")
        break;
      if (kind !== ",")
        need('"," or ")"');
      next();
    }
    next();
  };
  const lineBody = (size, least, what) => {
    const atLine = tokenLine;
    const atColumn = tokenColumn;
    const flat = [];
    list(() => {
      if (flat.length >= 2 * MAX_LINE_POSITIONS)
        fail(`a ring or a line has more than ${MAX_LINE_POSITIONS} positions`, "E_LIMIT");
      position(size, flat);
    });
    if (flat.length < 2 * least)
      failAt("E_INPUT", atLine, atColumn, what);
    return flat;
  };
  const lineShape = (size, shapes) => {
    const flat = lineBody(size, 2, "a line needs two or more positions");
    addSpan(counts, flat);
    shapes.push({ kind: "line", rings: [flat] });
  };
  const polygonShape = (size, shapes) => {
    const rings = [];
    list(() => {
      const atLine = tokenLine;
      const atColumn = tokenColumn;
      const flat = lineBody(size, 4, "a ring needs four or more positions");
      const last = flat.length - 2;
      if (flat[0] !== flat[last] || flat[1] !== flat[last + 1])
        failAt("E_INPUT", atLine, atColumn, "the first position of a ring must be equal to its last position");
      rings.push(flat);
    });
    addSpan(counts, rings[0]);
    shapes.push({ kind: "polygon", rings });
  };
  const pointShape = (size, shapes) => {
    const flat = [];
    position(size, flat);
    shapes.push({ kind: "point", rings: [flat] });
  };
  const close = () => {
    if (kind !== ")")
      need('")"');
    next();
  };
  const geometry = (level, shapes) => {
    if (kind !== "word")
      need("a geometry keyword");
    let name = text.toUpperCase();
    if (name === "SRID")
      fail(level === 0 ? "a geometry has no more than one SRID prefix" : "an SRID prefix is permitted only before a geometry of the top level");
    let size = 0;
    if (KEYWORDS[name] === void 0 && !NOT_DRAWN.includes(name)) {
      for (const [tag, ordinates] of TAGS) {
        const stem = name.endsWith(tag) ? name.slice(0, -tag.length) : "";
        if (KEYWORDS[stem] !== void 0 || NOT_DRAWN.includes(stem)) {
          name = stem;
          size = ordinates;
          break;
        }
      }
    }
    if (NOT_DRAWN.includes(name))
      fail(`the geometry type ${name} is not supported`, "E_UNSUPPORTED");
    const type = KEYWORDS[name];
    if (type === void 0)
      return fail(`the word "${shownName(text)}" is not a geometry keyword of WKT`);
    if (type === "GeometryCollection" && level >= MAX_COLLECTION_NESTING) {
      fail(`the GEOMETRYCOLLECTION geometries nest deeper than ${MAX_COLLECTION_NESTING} levels`, "E_LIMIT");
    }
    next();
    if (size === 0 && kind === "word") {
      const word = text.toUpperCase();
      const tag = TAGS.find((entry) => entry[0] === word);
      if (tag !== void 0) {
        size = tag[1];
        next();
      }
    }
    if (size === 0)
      size = 2;
    else
      tagged += 1;
    counts.geometries[type] += 1;
    if (kind === "word" && text.toUpperCase() === "EMPTY") {
      next();
      return;
    }
    if (kind !== "(")
      need('"(" or EMPTY');
    if (type === "Point") {
      next();
      pointShape(size, shapes);
      close();
    } else if (type === "LineString") {
      lineShape(size, shapes);
    } else if (type === "Polygon") {
      polygonShape(size, shapes);
    } else if (type === "MultiPoint") {
      list(() => {
        const inside = kind === "(";
        if (inside)
          next();
        pointShape(size, shapes);
        if (inside)
          close();
      });
    } else if (type === "MultiLineString") {
      list(() => lineShape(size, shapes));
    } else if (type === "MultiPolygon") {
      list(() => polygonShape(size, shapes));
    } else {
      list(() => geometry(level + 1, shapes));
    }
  };
  const srid = () => {
    const form = "the SRID prefix must have the form SRID=4326;";
    next();
    if (kind !== "=")
      fail(form);
    next();
    if (!SRID.test(text))
      fail(form);
    if (Number(text) !== 4326)
      fail(`the SRID ${text} is not supported; the engine reads the SRID 4326 only, and it does not change coordinates`, "E_UNSUPPORTED");
    next();
    if (kind !== ";")
      fail(form);
    next();
  };
  const features = [];
  next();
  if (kind === "end")
    fail("the wkt source has no geometry");
  while (kind !== "end") {
    if (kind !== "word")
      need("a geometry keyword");
    if (features.length > 0 && tokenLine === lineBefore)
      fail("a geometry must start on a new line");
    if (features.length >= MAX_FEATURES)
      fail(`the source has more than ${MAX_FEATURES} geometries`, "E_LIMIT");
    if (text.toUpperCase() === "SRID")
      srid();
    const shapes = [];
    geometry(0, shapes);
    features.push({ properties: null, shapes });
  }
  return finishMap(features, counts, tagged > 0 ? [`geometries with a Z, M or ZM tag: ${tagged}; the reader drops each extra ordinate`] : []);
}

// node_modules/@danielsimonjr/sciengjs/dist/geojson/source.js
var MAP_SOURCE_TYPES = ["geojson", "wkt", "gpx"];
function readMapSource(type, source) {
  if (type === "wkt")
    return readWkt(source);
  if (type === "gpx")
    return readGpx(source);
  return readGeoJson(source);
}
function mapSourceName(type) {
  return type === "wkt" || type === "gpx" ? type : "geojson";
}

export {
  MAP_SOURCE_TYPES,
  readMapSource,
  mapSourceName
};
