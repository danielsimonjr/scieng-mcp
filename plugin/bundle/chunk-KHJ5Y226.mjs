import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/geojson/reader.js
var MAX_FEATURES = 5e3;
var MAX_POSITIONS = 1e5;
var MAX_LINE_POSITIONS = 2e4;
var MAX_COLLECTION_NESTING = 8;
var MAX_PROPERTY_NAME_CHARS = 256;
var GEOMETRY_TYPES = ["Point", "MultiPoint", "LineString", "MultiLineString", "Polygon", "MultiPolygon", "GeometryCollection"];
function fault(code, path, message) {
  return new RenderError(code, path === "" ? message : `${path}: ${message}`);
}
function member(path, name) {
  return path === "" ? name : `${path}.${name}`;
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function checkNesting(text) {
  let depth = 0;
  let inString = false;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (inString) {
      if (code === 92)
        index += 1;
      else if (code === 34)
        inString = false;
    } else if (code === 34) {
      inString = true;
    } else if (code === 91 || code === 123) {
      depth += 1;
      if (depth > MAX_NESTING)
        throw nestingError("GeoJSON source");
    } else if (code === 93 || code === 125) {
      depth -= 1;
    }
  }
}
function refuseCrs(value, path) {
  if (value.crs !== void 0) {
    throw fault("E_UNSUPPORTED", member(path, "crs"), "a coordinate reference system is not supported, because RFC 7946 has WGS 84 only");
  }
}
function list(value, path) {
  if (!Array.isArray(value))
    throw fault("E_INPUT", path, "the member must be a list");
  return value;
}
function countPositions(count, path, state) {
  state.positions += count;
  if (state.positions > MAX_POSITIONS)
    throw fault("E_LIMIT", path, `the source has more than ${MAX_POSITIONS} positions`);
}
function readPosition(value, path, out, state) {
  if (!Array.isArray(value) || value.length < 2 || value.length > 3 || !value.every((item) => Number.isFinite(item))) {
    throw fault("E_INPUT", path, "a position must be a list of two or three finite numbers");
  }
  const lon = value[0];
  const lat = value[1];
  if (lon < -180 || lon > 180)
    throw fault("E_INPUT", path, `the longitude ${lon} is outside the range from -180 to 180`);
  if (lat < -90 || lat > 90)
    throw fault("E_INPUT", path, `the latitude ${lat} is outside the range from -90 to 90`);
  if (lon < state.west)
    state.west = lon;
  if (lon > state.east)
    state.east = lon;
  if (lat < state.south)
    state.south = lat;
  if (lat > state.north)
    state.north = lat;
  out.push(lon, lat);
}
function readLine(value, path, least, what, state) {
  const items = list(value, path);
  if (items.length > MAX_LINE_POSITIONS) {
    throw fault("E_LIMIT", path, `a ring or a line has ${items.length} positions; the limit is ${MAX_LINE_POSITIONS}`);
  }
  if (items.length < least)
    throw fault("E_INPUT", path, what);
  countPositions(items.length, path, state);
  const out = [];
  for (let index = 0; index < items.length; index += 1)
    readPosition(items[index], `${path}[${index}]`, out, state);
  return out;
}
function checkSpan(flat, state) {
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
    state.wide += 1;
}
function readLineShape(value, path, state) {
  const flat = readLine(value, path, 2, "a line needs two or more positions", state);
  checkSpan(flat, state);
  return { kind: "line", rings: [flat] };
}
function readPolygonShape(value, path, state, shapes) {
  const rings = [];
  list(value, path).forEach((item, index) => {
    const at = `${path}[${index}]`;
    const flat = readLine(item, at, 4, "a ring needs four or more positions", state);
    const last = flat.length - 2;
    if (flat[0] !== flat[last] || flat[1] !== flat[last + 1])
      throw fault("E_INPUT", at, "the first position of a ring must be equal to its last position");
    rings.push(flat);
  });
  if (rings.length === 0)
    return;
  checkSpan(rings[0], state);
  shapes.push({ kind: "polygon", rings });
}
function readGeometry(value, path, level, state, shapes) {
  if (!isRecord(value))
    throw fault("E_INPUT", path, "a geometry must be an object");
  const type = value.type;
  if (typeof type !== "string" || !GEOMETRY_TYPES.includes(type)) {
    throw fault("E_INPUT", member(path, "type"), "the type must be a geometry type of RFC 7946");
  }
  refuseCrs(value, path);
  if (type === "GeometryCollection") {
    if (level >= MAX_COLLECTION_NESTING)
      throw fault("E_LIMIT", path, `the GeometryCollection objects nest deeper than ${MAX_COLLECTION_NESTING} levels`);
    const at2 = member(path, "geometries");
    if (!Array.isArray(value.geometries))
      throw fault("E_INPUT", at2, "the member must be a list of geometry objects");
    state.geometries.GeometryCollection += 1;
    value.geometries.forEach((item, index) => readGeometry(item, `${at2}[${index}]`, level + 1, state, shapes));
    return;
  }
  const at = member(path, "coordinates");
  const coordinates = value.coordinates;
  state.geometries[type] += 1;
  if (type === "Point") {
    countPositions(1, at, state);
    const flat = [];
    readPosition(coordinates, at, flat, state);
    shapes.push({ kind: "point", rings: [flat] });
  } else if (type === "MultiPoint") {
    const items = list(coordinates, at);
    countPositions(items.length, at, state);
    items.forEach((item, index) => {
      const flat = [];
      readPosition(item, `${at}[${index}]`, flat, state);
      shapes.push({ kind: "point", rings: [flat] });
    });
  } else if (type === "LineString") {
    shapes.push(readLineShape(coordinates, at, state));
  } else if (type === "MultiLineString") {
    list(coordinates, at).forEach((item, index) => shapes.push(readLineShape(item, `${at}[${index}]`, state)));
  } else if (type === "Polygon") {
    readPolygonShape(coordinates, at, state, shapes);
  } else {
    list(coordinates, at).forEach((item, index) => readPolygonShape(item, `${at}[${index}]`, state, shapes));
  }
}
function readFeature(value, path, state) {
  refuseCrs(value, path);
  const properties = value.properties ?? null;
  if (properties !== null && !isRecord(properties))
    throw fault("E_INPUT", member(path, "properties"), "the member must be an object or null");
  if (properties !== null && Object.keys(properties).some((name) => name.length > MAX_PROPERTY_NAME_CHARS)) {
    throw fault("E_LIMIT", member(path, "properties"), `a property name is longer than ${MAX_PROPERTY_NAME_CHARS} characters`);
  }
  const geometry = value.geometry;
  const shapes = [];
  if (geometry !== null) {
    if (!isRecord(geometry))
      throw fault("E_INPUT", member(path, "geometry"), "a Feature needs the member geometry, an object or null");
    readGeometry(geometry, member(path, "geometry"), 0, state, shapes);
  }
  return { properties, shapes };
}
function readGeoJson(source) {
  checkNesting(source);
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw fault("E_INPUT", "", "the geojson source is not a JSON text");
  }
  if (!isRecord(parsed))
    throw fault("E_INPUT", "", "the geojson source must be a JSON object with the member type");
  const state = {
    geometries: { Point: 0, MultiPoint: 0, LineString: 0, MultiLineString: 0, Polygon: 0, MultiPolygon: 0, GeometryCollection: 0 },
    positions: 0,
    west: Infinity,
    south: Infinity,
    east: -Infinity,
    north: -Infinity,
    wide: 0
  };
  const features = [];
  const type = parsed.type;
  if (type === "Topology")
    throw fault("E_UNSUPPORTED", "type", "the source is TopoJSON, and TopoJSON is not GeoJSON");
  if (type === "FeatureCollection") {
    refuseCrs(parsed, "");
    const items = parsed.features;
    if (!Array.isArray(items))
      throw fault("E_INPUT", "features", "the member must be a list of Feature objects");
    if (items.length > MAX_FEATURES)
      throw fault("E_LIMIT", "features", `the source has ${items.length} features; the limit is ${MAX_FEATURES}`);
    items.forEach((item, index) => {
      const at = `features[${index}]`;
      if (!isRecord(item) || item.type !== "Feature")
        throw fault("E_INPUT", at, "a member of features must be an object of the type Feature");
      features.push(readFeature(item, at, state));
    });
  } else if (type === "Feature") {
    features.push(readFeature(parsed, "", state));
  } else if (typeof type === "string" && GEOMETRY_TYPES.includes(type)) {
    const shapes = [];
    readGeometry(parsed, "", 0, state, shapes);
    features.push({ properties: null, shapes });
  } else {
    throw fault("E_INPUT", "type", "the type must be FeatureCollection, Feature or a geometry type of RFC 7946");
  }
  const warnings = [];
  if (state.positions === 0)
    warnings.push("the source has no position; the map is empty");
  if (state.wide > 0) {
    warnings.push(`lines and polygons with a longitude span over 180 degrees: ${state.wide}; such a shape can cross the antimeridian and then draws as a band across the page`);
  }
  const data = { features, geometries: state.geometries, positions: state.positions, warnings };
  if (state.positions > 0)
    data.bounds = { west: state.west, south: state.south, east: state.east, north: state.north };
  return data;
}

export {
  MAX_FEATURES,
  MAX_POSITIONS,
  MAX_LINE_POSITIONS,
  MAX_COLLECTION_NESTING,
  MAX_PROPERTY_NAME_CHARS,
  GEOMETRY_TYPES,
  readGeoJson
};
