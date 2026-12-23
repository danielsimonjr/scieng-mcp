import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/cad-document.js
var DEFAULT_SEGMENTS = 32;
var MIN_SEGMENTS = 3;
var MAX_SEGMENTS = 1024;
var STYLE_KEYS = ["type", "name", "color"];
var NODE_KEYS = {
  cube: ["size", "center"],
  cylinder: ["height", "radius", "radius1", "radius2", "center", "segments"],
  sphere: ["radius", "segments"],
  polyhedron: ["points", "faces"],
  rectangle: ["size", "center"],
  circle: ["radius", "segments"],
  polygon: ["points"],
  extrude: ["height", "child", "twist", "scale", "divisions", "center"],
  revolve: ["child", "degrees", "segments"],
  union: ["children"],
  difference: ["children"],
  intersection: ["children"],
  translate: ["offset", "child"],
  rotate: ["angles", "child"],
  scale: ["factor", "child"],
  mirror: ["normal", "child"]
};
var PROFILE_TYPES = ["rectangle", "circle", "polygon"];
var MAX_DIVISIONS = 1024;
var MAX_LENGTH = 1e6;
var MAX_NAME = 256;
var MIN_LENGTH = 1e-6;
var MIN_NORMAL = 1e-100;
var MAX_NORMAL = 1e100;
var fail = (path, why) => {
  throw new RenderError("E_INPUT", `${path} ${why}`);
};
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function finite(value, path) {
  if (typeof value !== "number" || !Number.isFinite(value))
    return fail(path, "must be a finite number");
  return value;
}
function positive(value, path) {
  const n = finite(value, path);
  if (n <= 0)
    fail(path, "must be greater than 0");
  return n;
}
function nonNegative(value, path) {
  const n = finite(value, path);
  if (n < 0)
    fail(path, "must not be negative");
  return n;
}
function positiveLength(value, path) {
  const n = positive(value, path);
  if (n < MIN_LENGTH)
    fail(path, `must not be less than ${MIN_LENGTH}`);
  if (n > MAX_LENGTH)
    fail(path, `must not be more than ${MAX_LENGTH}`);
  return n;
}
function nonNegativeLength(value, path) {
  const n = nonNegative(value, path);
  if (n !== 0 && n < MIN_LENGTH)
    fail(path, `must be 0 or at least ${MIN_LENGTH}`);
  if (n > MAX_LENGTH)
    fail(path, `must not be more than ${MAX_LENGTH}`);
  return n;
}
function coordinate(value, path) {
  const n = finite(value, path);
  if (Math.abs(n) > MAX_LENGTH)
    fail(path, `must not be more than ${MAX_LENGTH} in absolute value`);
  return n;
}
function vector(value, length, path, check = finite) {
  if (!Array.isArray(value) || value.length !== length)
    return fail(path, `must be a list of ${length} numbers`);
  return value.map((v, i) => check(v, `${path}[${i}]`));
}
function sizeOf(value, length, path) {
  if (typeof value === "number")
    return new Array(length).fill(positiveLength(value, path));
  return vector(value, length, path, positiveLength);
}
function bool(value, path) {
  if (typeof value !== "boolean")
    fail(path, "must be true or false");
}
function segmentsOf(value, path) {
  const n = finite(value, path);
  if (!Number.isInteger(n) || n < MIN_SEGMENTS || n > MAX_SEGMENTS) {
    fail(path, `must be a whole number from ${MIN_SEGMENTS} to ${MAX_SEGMENTS}`);
  }
  return n;
}
function list(value, path, min) {
  if (!Array.isArray(value) || value.length < min)
    return fail(path, `must be a list of ${min} or more items`);
  return value;
}
function countNode(walk) {
  walk.nodes += 1;
  if (walk.nodes > walk.limits.maxNodes) {
    throw new RenderError("E_LIMIT", `the document has more than ${walk.limits.maxNodes} nodes`);
  }
}
function addFacets(walk, facets) {
  walk.facets += facets;
  if (walk.facets > walk.limits.maxFacets) {
    throw new RenderError("E_LIMIT", `the model needs more than ${walk.limits.maxFacets} facets`);
  }
}
function sphereFacets(segments) {
  const k = Math.ceil(segments / 4);
  return 8 * k * k;
}
function checkStyle(node, path) {
  if (node.name !== void 0 && typeof node.name !== "string")
    fail(`${path}.name`, "must be a string");
  if (typeof node.name === "string" && node.name.length > MAX_NAME)
    fail(`${path}.name`, `must have ${MAX_NAME} characters or fewer`);
  if (node.color !== void 0) {
    vector(node.color, 3, `${path}.color`, (v, p) => {
      const n = finite(v, p);
      if (n < 0 || n > 1)
        fail(p, "must be from 0 to 1");
      return n;
    });
  }
}
function checkKeys(node, type, path) {
  const allowed = [...STYLE_KEYS, ...NODE_KEYS[type]];
  for (const key of Object.keys(node)) {
    if (!allowed.includes(key))
      fail(`${path}.${key}`, `is not a key of ${type}`);
  }
}
function required(node, key, path) {
  if (node[key] === void 0)
    fail(`${path}.${key}`, "is missing");
  return node[key];
}
function nodeSegments(node, path, walk) {
  return node.segments === void 0 ? walk.segments : segmentsOf(node.segments, `${path}.segments`);
}
var reachOfPoints = (points) => points.reduce((r, p) => Math.max(r, Math.hypot(...p)), 0);
function checkReach(reach, path) {
  if (reach > MAX_LENGTH)
    fail(path, `reaches ${reach.toExponential(2)} mm from the origin; the limit is ${MAX_LENGTH} mm`);
  return reach;
}
function checkGrain(grain, shrink, path) {
  const scaled = grain * shrink;
  if (scaled < MIN_LENGTH)
    fail(path, `is scaled to ${scaled} mm; the minimum is ${MIN_LENGTH} mm`);
}
function checkProfile(value, path, walk) {
  if (!isObject(value))
    return fail(path, "must be an object");
  const type = value.type;
  if (typeof type !== "string" || !PROFILE_TYPES.includes(type)) {
    return fail(`${path}.type`, "must be a 2D profile: rectangle, circle or polygon");
  }
  countNode(walk);
  checkKeys(value, type, path);
  checkStyle(value, path);
  switch (type) {
    case "rectangle": {
      const size = sizeOf(required(value, "size", path), 2, `${path}.size`);
      if (value.center !== void 0)
        bool(value.center, `${path}.center`);
      return { edges: 4, reach: Math.hypot(...size), grain: Math.min(...size) };
    }
    case "circle": {
      const radius = positiveLength(required(value, "radius", path), `${path}.radius`);
      return { edges: nodeSegments(value, path, walk), reach: radius, grain: radius };
    }
    default: {
      const points = list(required(value, "points", path), `${path}.points`, 3);
      const checked = points.map((p, i) => vector(p, 2, `${path}.points[${i}]`, coordinate));
      return { edges: points.length, reach: reachOfPoints(checked), grain: Infinity };
    }
  }
}
var UNARY_TYPES = ["translate", "rotate", "scale", "mirror"];
function unaryStep(value, type, path, shrink) {
  switch (type) {
    case "translate": {
      const offset = vector(required(value, "offset", path), 3, `${path}.offset`, coordinate);
      return { child: required(value, "child", path), shrink, finish: (child) => ({ ...child, reach: checkReach(child.reach + Math.hypot(...offset), path) }) };
    }
    case "rotate": {
      vector(required(value, "angles", path), 3, `${path}.angles`);
      return { child: required(value, "child", path), shrink, finish: (child) => child };
    }
    case "scale": {
      const factor = required(value, "factor", path);
      const factors = typeof factor === "number" ? [positive(factor, `${path}.factor`)] : vector(factor, 3, `${path}.factor`, positive);
      const smallest = Math.min(...factors);
      const largest = Math.max(...factors);
      return {
        child: required(value, "child", path),
        shrink: shrink * smallest,
        finish: (child) => ({ ...child, reach: checkReach(child.reach * largest, path), grain: child.grain * smallest })
      };
    }
    default: {
      const n = vector(required(value, "normal", path), 3, `${path}.normal`);
      const length = Math.hypot(...n);
      if (length === 0)
        fail(`${path}.normal`, "must not be the zero vector");
      if (length < MIN_NORMAL || length > MAX_NORMAL)
        fail(`${path}.normal`, `must have a length from ${MIN_NORMAL} to ${MAX_NORMAL}`);
      return { child: required(value, "child", path), shrink, finish: (child) => child };
    }
  }
}
var BOOLEAN_TYPES = ["union", "difference", "intersection"];
function finishChain(finishes, measured) {
  let result = measured;
  for (let i = finishes.length - 1; i >= 0; i--)
    result = finishes[i](result);
  return result;
}
function joinChildren(frame) {
  let reach = 0;
  let grain = Infinity;
  for (const m of frame.measured) {
    reach = Math.max(reach, m.reach);
    grain = Math.min(grain, m.grain);
  }
  return { edges: 0, reach: checkReach(reach, frame.path), grain };
}
function checkSolid(value, path, walk, shrink) {
  const frames = [];
  let finishes = [];
  let node = value;
  let nodePath = path;
  let nodeShrink = shrink;
  for (; ; ) {
    const checked = checkHeader(node, nodePath, walk);
    if (UNARY_TYPES.includes(checked.type)) {
      const step = unaryStep(checked.value, checked.type, nodePath, nodeShrink);
      finishes.push(step.finish);
      node = step.child;
      nodePath = `${nodePath}.child`;
      nodeShrink = step.shrink;
      continue;
    }
    if (BOOLEAN_TYPES.includes(checked.type)) {
      const children = list(required(checked.value, "children", nodePath), `${nodePath}.children`, 1);
      frames.push({ path: nodePath, shrink: nodeShrink, finishes, children, measured: [] });
      finishes = [];
      node = children[0];
      nodePath = `${nodePath}.children[0]`;
      continue;
    }
    let measured = finishChain(finishes, checkSolidBody(checked.value, checked.type, nodePath, walk, nodeShrink));
    for (; ; ) {
      const frame = frames[frames.length - 1];
      if (frame === void 0)
        return measured;
      frame.measured.push(measured);
      const next = frame.measured.length;
      if (next < frame.children.length) {
        finishes = [];
        node = frame.children[next];
        nodePath = `${frame.path}.children[${next}]`;
        nodeShrink = frame.shrink;
        break;
      }
      frames.pop();
      measured = finishChain(frame.finishes, joinChildren(frame));
    }
  }
}
function checkHeader(value, path, walk) {
  if (!isObject(value))
    return fail(path, "must be an object");
  const type = value.type;
  if (typeof type !== "string" || !Object.hasOwn(NODE_KEYS, type))
    return fail(`${path}.type`, "is not a node type");
  if (PROFILE_TYPES.includes(type))
    return fail(`${path}.type`, `${type} is a 2D profile; use it as the child of extrude or revolve`);
  countNode(walk);
  checkKeys(value, type, path);
  checkStyle(value, path);
  return { value, type };
}
function checkSolidBody(value, type, path, walk, shrink) {
  const primitive = (reach, grain) => {
    checkGrain(grain, shrink, path);
    return { edges: 0, reach: checkReach(reach, path), grain };
  };
  switch (type) {
    case "cube": {
      const size = sizeOf(required(value, "size", path), 3, `${path}.size`);
      if (value.center !== void 0)
        bool(value.center, `${path}.center`);
      addFacets(walk, 12);
      return primitive(Math.hypot(...size), Math.min(...size));
    }
    case "cylinder": {
      const height = positiveLength(required(value, "height", path), `${path}.height`);
      let radii;
      if (value.radius !== void 0) {
        if (value.radius1 !== void 0 || value.radius2 !== void 0)
          fail(`${path}.radius`, "excludes radius1 and radius2");
        radii = [positiveLength(value.radius, `${path}.radius`)];
      } else {
        const r1 = nonNegativeLength(required(value, "radius1", path), `${path}.radius1`);
        const r2 = nonNegativeLength(required(value, "radius2", path), `${path}.radius2`);
        if (r1 === 0 && r2 === 0)
          fail(`${path}.radius1`, "and radius2 must not both be 0");
        radii = [r1, r2];
      }
      if (value.center !== void 0)
        bool(value.center, `${path}.center`);
      addFacets(walk, 4 * nodeSegments(value, path, walk));
      return primitive(Math.hypot(height, Math.max(...radii)), Math.min(height, ...radii.filter((r) => r > 0)));
    }
    case "sphere": {
      const radius = positiveLength(required(value, "radius", path), `${path}.radius`);
      addFacets(walk, sphereFacets(nodeSegments(value, path, walk)));
      return primitive(radius, radius);
    }
    case "polyhedron": {
      const points = list(required(value, "points", path), `${path}.points`, 4);
      const checked = points.map((p, i) => vector(p, 3, `${path}.points[${i}]`, coordinate));
      const faces = list(required(value, "faces", path), `${path}.faces`, 4);
      let facets = 0;
      faces.forEach((f, i) => {
        const face = list(f, `${path}.faces[${i}]`, 3);
        face.forEach((v, j) => {
          if (!Number.isInteger(v) || v < 0 || v >= points.length) {
            fail(`${path}.faces[${i}][${j}]`, `must be a point index from 0 to ${points.length - 1}`);
          }
        });
        facets += face.length - 2;
      });
      addFacets(walk, facets);
      return primitive(reachOfPoints(checked), Infinity);
    }
    case "extrude": {
      const height = positiveLength(required(value, "height", path), `${path}.height`);
      if (value.twist !== void 0)
        finite(value.twist, `${path}.twist`);
      let top = 1;
      if (value.scale !== void 0) {
        const scale = typeof value.scale === "number" ? [nonNegativeLength(value.scale, `${path}.scale`)] : vector(value.scale, 2, `${path}.scale`, nonNegativeLength);
        top = Math.max(1, ...scale);
      }
      let divisions = 0;
      if (value.divisions !== void 0) {
        divisions = finite(value.divisions, `${path}.divisions`);
        if (!Number.isInteger(divisions) || divisions < 0 || divisions > MAX_DIVISIONS) {
          fail(`${path}.divisions`, `must be a whole number from 0 to ${MAX_DIVISIONS}`);
        }
      }
      if (value.center !== void 0)
        bool(value.center, `${path}.center`);
      const profile = checkProfile(required(value, "child", path), `${path}.child`, walk);
      addFacets(walk, 2 * profile.edges * (divisions + 1) + 2 * profile.edges);
      return primitive(Math.hypot(height, profile.reach * top), Math.min(height, profile.grain));
    }
    case "revolve": {
      if (value.degrees !== void 0) {
        const d = positive(value.degrees, `${path}.degrees`);
        if (d > 360)
          fail(`${path}.degrees`, "must not be more than 360");
      }
      const segments = nodeSegments(value, path, walk);
      const profile = checkProfile(required(value, "child", path), `${path}.child`, walk);
      addFacets(walk, 2 * profile.edges * segments + 2 * profile.edges);
      return primitive(profile.reach, profile.grain);
    }
    default:
      return fail(`${path}.type`, "is not a node type");
  }
}
function checkCadDocument(value, limits) {
  if (!isObject(value))
    return fail("document", "must be an object");
  for (const key of Object.keys(value)) {
    if (!["version", "model", "segments"].includes(key))
      fail(key, "is not a key of the document");
  }
  if (value.version !== 1)
    fail("version", "must be 1");
  const walk = { nodes: 0, facets: 0, limits, segments: DEFAULT_SEGMENTS };
  if (value.segments !== void 0)
    walk.segments = segmentsOf(value.segments, "segments");
  checkSolid(required(value, "model", "document"), "model", walk, 1);
  return { document: value, nodes: walk.nodes, facetEstimate: walk.facets };
}
function parseCadDocument(text, limits) {
  let value;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new RenderError("E_INPUT", `the CAD document is not JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  return checkCadDocument(value, limits);
}

export {
  DEFAULT_SEGMENTS,
  MIN_SEGMENTS,
  MAX_SEGMENTS,
  MAX_LENGTH,
  MAX_NAME,
  MIN_LENGTH,
  sphereFacets,
  checkCadDocument,
  parseCadDocument
};
