import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  count,
  countCopy,
  countRead,
  countSection,
  countSteps
} from "./chunk-CW455UDL.mjs";
import {
  LINEAR_UNITS
} from "./chunk-YEIPCACA.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/finite.js
function assertFinite(format, what, values, float32 = false) {
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (!Number.isFinite(float32 ? Math.fround(value) : value)) {
      throw new RenderError("E_INPUT", `the ${format} output cannot hold ${what}[${i}] = ${value}: each value must be a finite ${float32 ? "single-precision " : ""}number`);
    }
  }
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/glb.js
var MAGIC = 1179937895;
var VERSION = 2;
var CHUNK_JSON = 1313821514;
var CHUNK_BIN = 5130562;
var COMPONENT_UINT32 = 5125;
var COMPONENT_FLOAT32 = 5126;
var MODE_TRIANGLES = 4;
var DEFAULT_COLOUR = [0.8, 0.8, 0.8];
function materialName(group) {
  return group.name ?? (group.colour === null ? "default" : `face ${group.colour.join(",")}`);
}
function triangleGroups(mesh) {
  const triangles = mesh.indices.length / 3;
  const styleOf = new Array(triangles);
  for (const face of mesh.faces) {
    if (face.color === null && face.name === void 0)
      continue;
    const style = { colour: face.color, name: face.name ?? null };
    for (let t = face.first; t <= face.last && t < triangles; t++)
      styleOf[t] = style;
  }
  const groups = /* @__PURE__ */ new Map();
  for (let t = 0; t < triangles; t++) {
    const { colour, name } = styleOf[t] ?? { colour: null, name: null };
    const key = JSON.stringify([colour, name]);
    const group = groups.get(key);
    if (group === void 0)
      groups.set(key, { key, colour, name, triangles: [t] });
    else
      group.triangles.push(t);
  }
  return [...groups.values()];
}
function bytesOf(array) {
  return new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
}
function pad4(bytes, fill) {
  const padded = bytes.byteLength + 3 & ~3;
  if (padded === bytes.byteLength)
    return bytes;
  const out = new Uint8Array(padded).fill(fill);
  out.set(bytes);
  return out;
}
function writeGlb(meshes, format = "glb") {
  const materials = [];
  const materialIndex = /* @__PURE__ */ new Map();
  const materialOf = (group) => {
    let index = materialIndex.get(group.key);
    if (index === void 0) {
      index = materials.length;
      materials.push({ name: materialName(group), colour: group.colour ?? DEFAULT_COLOUR });
      materialIndex.set(group.key, index);
    }
    return index;
  };
  const accessors = [];
  const addAccessor = (accessor) => {
    accessors.push(accessor);
    return accessors.length - 1;
  };
  const gltfMeshes = [];
  const nodes = [];
  for (const mesh of meshes) {
    const groups = triangleGroups(mesh);
    if (groups.length === 0)
      continue;
    const positions = Float32Array.from(mesh.positions);
    assertFinite(format, `mesh "${mesh.name}" positions`, positions);
    const vertexCount = positions.length / 3;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < positions.length; i++) {
      const k = i % 3;
      min[k] = Math.min(min[k], positions[i]);
      max[k] = Math.max(max[k], positions[i]);
    }
    const attributes = {
      POSITION: addAccessor({ bytes: bytesOf(positions), componentType: COMPONENT_FLOAT32, type: "VEC3", count: vertexCount, min, max })
    };
    if (mesh.normals !== void 0) {
      const normals = Float32Array.from(mesh.normals);
      assertFinite(format, `mesh "${mesh.name}" normals`, normals);
      attributes.NORMAL = addAccessor({ bytes: bytesOf(normals), componentType: COMPONENT_FLOAT32, type: "VEC3", count: normals.length / 3 });
    }
    const primitives = [];
    for (const group of groups) {
      const indices = new Uint32Array(group.triangles.length * 3);
      group.triangles.forEach((t, n) => {
        indices[n * 3] = mesh.indices[t * 3];
        indices[n * 3 + 1] = mesh.indices[t * 3 + 1];
        indices[n * 3 + 2] = mesh.indices[t * 3 + 2];
      });
      const indexAccessor = addAccessor({ bytes: bytesOf(indices), componentType: COMPONENT_UINT32, type: "SCALAR", count: indices.length });
      primitives.push({ attributes, indices: indexAccessor, material: materialOf(group), mode: MODE_TRIANGLES });
    }
    nodes.push({ mesh: gltfMeshes.length, name: mesh.name });
    gltfMeshes.push({ name: mesh.name, primitives });
  }
  if (gltfMeshes.length === 0) {
    throw new RenderError("E_INPUT", "the meshes hold no triangles");
  }
  const views = [];
  const chunks = [];
  let total = 0;
  for (const accessor of accessors) {
    chunks.push(accessor.bytes);
    views.push({ byteOffset: total, byteLength: accessor.bytes.byteLength });
    total += accessor.bytes.byteLength;
  }
  const bin = new Uint8Array(total);
  let cursor = 0;
  for (const chunk of chunks) {
    bin.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  const json = {
    asset: { version: "2.0", generator: "sciengjs" },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes: gltfMeshes,
    materials: materials.map((m) => ({
      name: m.name,
      pbrMetallicRoughness: { baseColorFactor: [...m.colour, 1], metallicFactor: 0, roughnessFactor: 1 }
    })),
    accessors: accessors.map((a, i) => ({
      bufferView: i,
      byteOffset: 0,
      componentType: a.componentType,
      count: a.count,
      type: a.type,
      ...a.min !== void 0 ? { min: a.min, max: a.max } : {}
    })),
    bufferViews: views.map((v) => ({ buffer: 0, byteOffset: v.byteOffset, byteLength: v.byteLength })),
    buffers: [{ byteLength: total }]
  };
  const jsonBytes = pad4(new TextEncoder().encode(JSON.stringify(json)), 32);
  const binBytes = pad4(bin, 0);
  const length = 12 + 8 + jsonBytes.byteLength + 8 + binBytes.byteLength;
  const out = new Uint8Array(length);
  const view = new DataView(out.buffer);
  view.setUint32(0, MAGIC, true);
  view.setUint32(4, VERSION, true);
  view.setUint32(8, length, true);
  view.setUint32(12, jsonBytes.byteLength, true);
  view.setUint32(16, CHUNK_JSON, true);
  out.set(jsonBytes, 20);
  const binHeader = 20 + jsonBytes.byteLength;
  view.setUint32(binHeader, binBytes.byteLength, true);
  view.setUint32(binHeader + 4, CHUNK_BIN, true);
  out.set(binBytes, binHeader + 8);
  return out;
}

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

// node_modules/@danielsimonjr/sciengjs/dist/mesh/edges.js
var VIEWS = {
  top: (x, y, z) => [x, y, z],
  front: (x, y, z) => [x, z, -y],
  right: (x, y, z) => [y, z, x]
};
var FEATURE_ANGLE = 30;
var EDGE_PIECES = 32;
var PIECE_FRACTION = 1 / 256;
var EPSILON = 1e-6;
function triangleNormal(mesh, t) {
  const p = mesh.positions;
  const i = mesh.triangles[3 * t] * 3;
  const j = mesh.triangles[3 * t + 1] * 3;
  const k = mesh.triangles[3 * t + 2] * 3;
  const ux = p[j] - p[i], uy = p[j + 1] - p[i + 1], uz = p[j + 2] - p[i + 2];
  const vx = p[k] - p[i], vy = p[k + 1] - p[i + 1], vz = p[k + 2] - p[i + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const n = Math.hypot(nx, ny, nz);
  return n < EPSILON * EPSILON ? null : [nx / n, ny / n, nz / n];
}
function featureEdges(mesh, angle = FEATURE_ANGLE, silhouette) {
  const p = mesh.positions;
  const ids = /* @__PURE__ */ new Map();
  const weld2 = [];
  for (let v = 0; v < p.length / 3; v++) {
    const key = `${Math.round(p[3 * v] / EPSILON)},${Math.round(p[3 * v + 1] / EPSILON)},${Math.round(p[3 * v + 2] / EPSILON)}`;
    if (!ids.has(key))
      ids.set(key, v);
    weld2.push(ids.get(key));
  }
  const edges = /* @__PURE__ */ new Map();
  for (let t = 0; t < mesh.triangles.length / 3; t++) {
    for (let e = 0; e < 3; e++) {
      const a = weld2[mesh.triangles[3 * t + e]];
      const b = weld2[mesh.triangles[3 * t + (e + 1) % 3]];
      if (a === b)
        continue;
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      const edge = edges.get(key) ?? { a: Math.min(a, b), b: Math.max(a, b), faces: [] };
      edge.faces.push(t);
      edges.set(key, edge);
    }
  }
  const limit = Math.cos(angle * Math.PI / 180);
  return [...edges.values()].filter((edge) => {
    if (edge.faces.length !== 2)
      return true;
    const n1 = triangleNormal(mesh, edge.faces[0]);
    const n2 = triangleNormal(mesh, edge.faces[1]);
    if (!n1 || !n2)
      return false;
    if (n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2] < limit)
      return true;
    if (!silhouette)
      return false;
    return silhouette(...n1)[2] * silhouette(...n2)[2] < 0;
  });
}
function depthAt(t, u, v) {
  const [a, b, c] = t.p;
  const w1 = ((b[0] - u) * (c[1] - v) - (c[0] - u) * (b[1] - v)) / t.area;
  const w2 = ((c[0] - u) * (a[1] - v) - (a[0] - u) * (c[1] - v)) / t.area;
  const w3 = 1 - w1 - w2;
  const tolerance = -1e-9;
  if (w1 < tolerance || w2 < tolerance || w3 < tolerance)
    return null;
  return w1 * a[2] + w2 * b[2] + w3 * c[2];
}
function triangleGrid(triangles) {
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const t of triangles) {
    minU = Math.min(minU, t.minU);
    maxU = Math.max(maxU, t.maxU);
    minV = Math.min(minV, t.minV);
    maxV = Math.max(maxV, t.maxV);
  }
  if (triangles.length === 0)
    minU = maxU = minV = maxV = 0;
  const side = Math.max(1, Math.ceil(Math.sqrt(triangles.length)));
  const du = (maxU - minU) / side || 1;
  const dv = (maxV - minV) / side || 1;
  const cell = (value, min, step) => Math.min(side - 1, Math.max(0, Math.floor((value - min) / step)));
  const cells = Array.from({ length: side * side }, () => []);
  for (const t of triangles) {
    for (let i = cell(t.minU, minU, du); i <= cell(t.maxU, minU, du); i++) {
      for (let j = cell(t.minV, minV, dv); j <= cell(t.maxV, minV, dv); j++)
        cells[i * side + j].push(t);
    }
  }
  return { minU, maxU, minV, maxV, at: (u, v) => cells[cell(u, minU, du) * side + cell(v, minV, dv)] };
}
function onSegment(q, s) {
  const [x1, y1] = s[0];
  const [x2, y2] = s[1];
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0)
    return Math.hypot(q[0] - x1, q[1] - y1) < EPSILON;
  const k = ((q[0] - x1) * dx + (q[1] - y1) * dy) / len2;
  if (k < -EPSILON || k > 1 + EPSILON)
    return false;
  return Math.hypot(q[0] - (x1 + k * dx), q[1] - (y1 + k * dy)) < COVER_DISTANCE;
}
function joinPieces(pieces) {
  const out = [];
  for (const piece of pieces) {
    const last = out[out.length - 1];
    if (last && Math.hypot(last[1][0] - piece[0][0], last[1][1] - piece[0][1]) < EPSILON)
      last[1] = piece[1];
    else
      out.push([piece[0], piece[1]]);
  }
  return out;
}
function edgePieces(mesh, view) {
  const p = mesh.positions;
  const at = (v) => view(p[3 * v], p[3 * v + 1], p[3 * v + 2]);
  const triangles = [];
  for (let t = 0; t < mesh.triangles.length / 3; t++) {
    const q = [at(mesh.triangles[3 * t]), at(mesh.triangles[3 * t + 1]), at(mesh.triangles[3 * t + 2])];
    const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
    if (Math.abs(area) < EPSILON * EPSILON)
      continue;
    const us = q.map((r) => r[0]);
    const vs = q.map((r) => r[1]);
    triangles.push({ index: t, p: q, minU: Math.min(...us), maxU: Math.max(...us), minV: Math.min(...vs), maxV: Math.max(...vs), area });
  }
  const grid = triangleGrid(triangles);
  const diagonal = Math.hypot(grid.maxU - grid.minU, grid.maxV - grid.minV);
  const pieces = [];
  featureEdges(mesh, FEATURE_ANGLE, view).forEach((edge, n) => {
    const a = at(edge.a);
    const b = at(edge.b);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < EPSILON)
      return;
    const own = new Set(edge.faces);
    const count2 = Math.max(1, Math.min(EDGE_PIECES, Math.ceil(length / (diagonal * PIECE_FRACTION))));
    for (let i = 0; i < count2; i++) {
      const point = (k) => a.map((c, j) => c + (b[j] - c) * k);
      const start = point(i / count2);
      const end = point((i + 1) / count2);
      const mid = point((i + 0.5) / count2);
      const hidden = grid.at(mid[0], mid[1]).some((t) => {
        if (own.has(t.index) || mid[0] < t.minU || mid[0] > t.maxU || mid[1] < t.minV || mid[1] > t.maxV)
          return false;
        const depth = depthAt(t, mid[0], mid[1]);
        return depth !== null && depth > mid[2] + EPSILON * 1e3;
      });
      pieces.push({ edge: n, seg: [[start[0], start[1]], [end[0], end[1]]], hidden });
    }
  });
  return pieces;
}
var COVER_DISTANCE = EPSILON * 1e3;
var GRID_SIDE = 4096;
function keepUncoveredPieces(pieces, stats) {
  const ordered = [...pieces.filter((x) => !x.hidden), ...pieces.filter((x) => x.hidden)];
  if (ordered.length === 0)
    return [];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, total = 0, longest = 0;
  for (const { seg } of ordered) {
    const length = Math.hypot(seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]);
    total += length;
    longest = Math.max(longest, length);
    for (const [x, y] of seg) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  const widening = (length) => 2 * COVER_DISTANCE + 2 * EPSILON * length;
  const side = Math.max(total / ordered.length, 4 * widening(0), (Math.max(maxX - minX, maxY - minY) + 2 * widening(longest)) / GRID_SIDE);
  const originX = minX - widening(longest);
  const originY = minY - widening(longest);
  const cellOf = (value, origin) => Math.floor((value - origin) / side);
  const stride = GRID_SIDE + 8;
  const cells = /* @__PURE__ */ new Map();
  const kept = [];
  for (const piece of ordered) {
    const [[x1, y1], [x2, y2]] = piece.seg;
    const mid = [(x1 + x2) / 2, (y1 + y2) / 2];
    const near = cells.get(cellOf(mid[0], originX) * stride + cellOf(mid[1], originY));
    if (near?.some((k) => {
      if (stats !== void 0)
        stats.tests++;
      return onSegment(mid, k.seg);
    })) {
      continue;
    }
    kept.push(piece);
    const pad = widening(Math.hypot(x2 - x1, y2 - y1));
    for (let i = cellOf(Math.min(x1, x2) - pad, originX); i <= cellOf(Math.max(x1, x2) + pad, originX); i++) {
      for (let j = cellOf(Math.min(y1, y2) - pad, originY); j <= cellOf(Math.max(y1, y2) + pad, originY); j++) {
        const key = i * stride + j;
        const list2 = cells.get(key);
        if (list2 === void 0)
          cells.set(key, [piece]);
        else
          list2.push(piece);
      }
    }
  }
  return kept;
}
function viewEdges(mesh, view) {
  const kept = keepUncoveredPieces(edgePieces(mesh, view));
  const collect = (hidden) => {
    const byEdge = /* @__PURE__ */ new Map();
    for (const piece of kept) {
      if (piece.hidden !== hidden)
        continue;
      const list2 = byEdge.get(piece.edge);
      if (list2 === void 0)
        byEdge.set(piece.edge, [piece.seg]);
      else
        list2.push(piece.seg);
    }
    return [...byEdge.values()].flatMap((list2) => joinPieces(list2));
  };
  return { visible: collect(false), hidden: collect(true) };
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/holes.js
var WALL_NORMAL = 1e-3;
var CIRCLE_TOLERANCE = 0.01;
var MIN_RING_VERTICES = 6;
var MAX_RING_GAP = Math.PI / 4 + 1e-6;
var WELD = 1e-4;
var FLOOR_FRACTION = 0.999;
var round2 = (value) => Number(value.toFixed(2));
var ACROSS = { 0: [1, 2], 1: [0, 2], 2: [0, 1] };
function find(parent, i) {
  while (parent[i] !== i) {
    parent[i] = parent[parent[i]];
    i = parent[i];
  }
  return i;
}
function weld(positions) {
  const seen = /* @__PURE__ */ new Map();
  const ids = [];
  for (let v = 0; v < positions.length / 3; v++) {
    const key = [0, 1, 2].map((c) => Math.round(positions[v * 3 + c] / WELD)).join(",");
    if (!seen.has(key))
      seen.set(key, seen.size);
    ids.push(seen.get(key));
  }
  return ids;
}
function normalOf(mesh, t) {
  const p = (k) => [0, 1, 2].map((c2) => mesh.positions[mesh.triangles[t * 3 + k] * 3 + c2]);
  const [a, b, c] = [p(0), p(1), p(2)];
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const length = Math.hypot(n[0], n[1], n[2]);
  return length < 1e-12 ? null : n.map((x) => x / length);
}
function holesAlong(mesh, axis, ids) {
  const [u, v] = ACROSS[axis];
  const triangleCount = mesh.triangles.length / 3;
  const vertexAt = (t, k) => mesh.triangles[t * 3 + k];
  const coordinate2 = (vertex, c) => mesh.positions[vertex * 3 + c];
  const centroidOf = (t) => {
    let cu = 0;
    let cv = 0;
    for (let k = 0; k < 3; k++) {
      cu += coordinate2(vertexAt(t, k), u) / 3;
      cv += coordinate2(vertexAt(t, k), v) / 3;
    }
    return [cu, cv];
  };
  const walls = [];
  const normals = /* @__PURE__ */ new Map();
  for (let t = 0; t < triangleCount; t++) {
    const n = normalOf(mesh, t);
    if (n && Math.abs(n[axis]) < WALL_NORMAL) {
      walls.push(t);
      normals.set(t, n);
    }
  }
  const parent = ids.map((_, i) => i);
  for (const t of walls) {
    for (let k = 1; k < 3; k++)
      parent[find(parent, ids[vertexAt(t, k)])] = find(parent, ids[vertexAt(t, 0)]);
  }
  const components = /* @__PURE__ */ new Map();
  for (const t of walls) {
    const root = find(parent, ids[vertexAt(t, 0)]);
    (components.get(root) ?? components.set(root, []).get(root)).push(t);
  }
  const holes = [];
  for (const triangles of components.values()) {
    const vertices = /* @__PURE__ */ new Map();
    for (const t of triangles)
      for (let k = 0; k < 3; k++)
        vertices.set(ids[vertexAt(t, k)], vertexAt(t, k));
    if (vertices.size < MIN_RING_VERTICES)
      continue;
    const points = [...vertices.values()];
    const us = points.map((p) => coordinate2(p, u));
    const vs = points.map((p) => coordinate2(p, v));
    const cu = (Math.min(...us) + Math.max(...us)) / 2;
    const cv = (Math.min(...vs) + Math.max(...vs)) / 2;
    const distances = points.map((_, i) => Math.hypot(us[i] - cu, vs[i] - cv));
    const radius = distances.reduce((a, b) => a + b, 0) / distances.length;
    if (radius <= 0 || distances.some((d) => Math.abs(d - radius) > CIRCLE_TOLERANCE * radius + WELD))
      continue;
    const angles = points.map((_, i) => Math.atan2(vs[i] - cv, us[i] - cu)).sort((a, b) => a - b);
    let gap = angles[0] + 2 * Math.PI - angles[angles.length - 1];
    for (let i = 1; i < angles.length; i++)
      gap = Math.max(gap, angles[i] - angles[i - 1]);
    if (gap > MAX_RING_GAP)
      continue;
    const towardAxis = triangles.every((t) => {
      const n = normals.get(t);
      const [tu, tv] = centroidOf(t);
      return n[u] * (cu - tu) + n[v] * (cv - tv) > 0;
    });
    if (!towardAxis)
      continue;
    const along = points.map((p) => coordinate2(p, axis));
    const lo = Math.min(...along);
    const hi = Math.max(...along);
    const ring = new Set(points.map((p) => ids[p]));
    const wall = new Set(triangles);
    let floors = 0;
    for (const end of [lo, hi]) {
      let floor = false;
      for (let t = 0; t < triangleCount && !floor; t++) {
        if (wall.has(t))
          continue;
        const touches = [0, 1, 2].some((k) => ring.has(ids[vertexAt(t, k)]) && Math.abs(coordinate2(vertexAt(t, k), axis) - end) < WELD * 10);
        if (!touches)
          continue;
        const [tu, tv] = centroidOf(t);
        floor = Math.hypot(tu - cu, tv - cv) < radius * FLOOR_FRACTION;
      }
      if (floor)
        floors++;
    }
    if (floors === 2)
      continue;
    holes.push({ axis, centre: [cu, cv], diameter: round2(2 * radius), through: floors === 0, depth: round2(hi - lo) });
  }
  return holes;
}
function findHoles(mesh) {
  const ids = weld(mesh.positions);
  const holes = [0, 1, 2].flatMap((axis) => holesAlong(mesh, axis, ids));
  return holes.sort((a, b) => a.axis - b.axis || a.centre[1] - b.centre[1] || a.centre[0] - b.centre[0]);
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/wall-clearance.js
var NORMAL_TOLERANCE = 1e-6;
var MAX_PLANES_PER_AXIS = 8192;
var dot = ([ax, ay, az], [bx, by, bz]) => ax * bx + ay * by + az * bz;
function parallel(a, b) {
  const sign = dot(a, b) < 0 ? -1 : 1;
  return Math.hypot(a[0] - sign * b[0], a[1] - sign * b[1], a[2] - sign * b[2]) <= NORMAL_TOLERANCE;
}
function possibleWallIntervals(mesh, min, max, minWall) {
  const scale = Math.max(minWall, ...min.map(Math.abs), ...max.map(Math.abs));
  const margin = 8 * scale * NORMAL_TOLERANCE;
  if (!(margin < minWall / 8))
    return null;
  const axes = [];
  for (let t = 0; t < mesh.triangles.length / 3; t++) {
    const normal = triangleNormal(mesh, t);
    if (!normal || !normal.every(Number.isFinite))
      return null;
    let axis = axes.find(({ direction }) => parallel(direction, normal));
    if (!axis) {
      if (axes.length === 3 || axes.some(({ direction }) => Math.abs(dot(direction, normal)) > NORMAL_TOLERANCE))
        return null;
      axis = { direction: normal, lower: /* @__PURE__ */ new Set(), upper: /* @__PURE__ */ new Set() };
      axes.push(axis);
    }
    const i = mesh.triangles[3 * t] * 3;
    const plane = dot(axis.direction, [mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]]);
    const faces = dot(axis.direction, normal) < 0 ? axis.lower : axis.upper;
    faces.add(plane);
    if (axis.lower.size + axis.upper.size > MAX_PLANES_PER_AXIS)
      return null;
  }
  if (axes.length !== 3)
    return null;
  return axes.map((axis) => ({
    direction: axis.direction,
    intervals: wallIntervals(axis, minWall, margin)
  })).filter((axis) => axis.intervals.length > 0);
}
function wallIntervals(axis, minWall, margin) {
  const lower = [...axis.lower].sort((a, b) => a - b);
  const upper = [...axis.upper].sort((a, b) => a - b);
  const intervals = [];
  let i = 0;
  for (const plane of upper) {
    while (i < lower.length && lower[i] < plane - minWall - margin)
      i++;
    const face = lower[i];
    if (face === void 0 || face > plane + margin)
      continue;
    const min = Math.min(face, plane) - margin;
    const max = Math.max(face, plane) + margin;
    const last = intervals.at(-1);
    if (last && min <= last.max)
      last.max = Math.max(last.max, max);
    else
      intervals.push({ min, max });
  }
  return intervals;
}
function intersectsWallIntervals(axes, points) {
  return axes.some(({ direction, intervals }) => {
    let min = Infinity;
    let max = -Infinity;
    for (const point of points) {
      const distance = dot(direction, point);
      if (!Number.isFinite(distance))
        return true;
      min = Math.min(min, distance);
      max = Math.max(max, distance);
    }
    return intervals.some((interval) => min <= interval.max && max >= interval.min);
  });
}
function uprightPrism(node) {
  let z = 0;
  while (node.type === "translate") {
    z += node.offset[2];
    node = node.child;
  }
  let height;
  switch (node.type) {
    case "cube":
      height = typeof node.size === "number" ? node.size : node.size[2];
      break;
    case "cylinder":
      if ((node.radius ?? node.radius1) !== (node.radius ?? node.radius2))
        return null;
      height = node.height;
      break;
    default:
      return null;
  }
  const bottom = node.center ? z - height / 2 : z;
  return { type: node.type, bottom, top: bottom + height };
}
var MAX_PROFILE_CUTS = 32;
function curvedNotchProfiles(node, minWall) {
  let turned = false;
  while (node.type === "translate" || node.type === "rotate") {
    if (node.type === "rotate")
      turned = true;
    node = node.child;
  }
  if (!turned || node.type !== "difference" || node.children.length > MAX_PROFILE_CUTS + 1)
    return null;
  const [stock, ...cuts] = node.children;
  if (!stock || cuts.length === 0)
    return null;
  const span = uprightPrism(stock);
  if (span?.type !== "cylinder")
    return null;
  const { bottom, top } = span;
  const tolerance = NORMAL_TOLERANCE * Math.max(minWall, Math.abs(bottom), Math.abs(top));
  const requiredWall = minWall + tolerance;
  if (!(top - bottom > requiredWall))
    return null;
  const levels = /* @__PURE__ */ new Set([bottom, top]);
  for (const cutter of cuts) {
    const cut = uprightPrism(cutter);
    if (!cut || cut.top < top)
      return null;
    if (cut.bottom <= bottom || cut.bottom >= top)
      continue;
    if (cut.bottom - bottom <= requiredWall)
      return null;
    levels.add(cut.bottom);
  }
  const sorted = [...levels].sort((a, b) => a - b);
  const heights = [];
  for (let i = 1; i < sorted.length; i++) {
    const lo = sorted[i - 1];
    const width = sorted[i] - lo;
    if (!(width > 2 * tolerance))
      return null;
    heights.push(lo + width / 2);
  }
  return { model: node, heights };
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/part-frame.js
var FACE_TOLERANCE = 1e-3;
var CURVED_ANGLE = Math.PI / 6;
var PART_WORLD = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
var WORLD = PART_WORLD;
var dot2 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var unit = (a) => {
  const n = Math.hypot(a[0], a[1], a[2]);
  return a.map((c) => c / n);
};
function partAxes(mesh) {
  const p = mesh.positions;
  const tri = mesh.triangles;
  const count2 = tri.length / 3;
  const normals = [];
  const areas = [];
  for (let t = 0; t < count2; t++) {
    const i = tri[3 * t] * 3, j = tri[3 * t + 1] * 3, k = tri[3 * t + 2] * 3;
    const u = [p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]];
    const v = [p[k] - p[i], p[k + 1] - p[i + 1], p[k + 2] - p[i + 2]];
    const n = cross(u, v);
    const length = Math.hypot(n[0], n[1], n[2]);
    areas.push(length / 2);
    normals.push(length > 0 ? n.map((c) => c / length) : [0, 0, 0]);
  }
  const curved = curvedTriangles(tri, normals);
  const order = [...areas.keys()].filter((t) => areas[t] > 0 && !curved[t]).sort((a, b) => areas[b] - areas[a] || a - b);
  const clusters = [];
  const near = Math.cos(FACE_TOLERANCE);
  for (const t of order) {
    const n = normals[t];
    const found2 = clusters.find((c) => Math.abs(dot2(c.axis, n)) >= near);
    if (found2) {
      const sign = dot2(found2.axis, n) < 0 ? -1 : 1;
      for (let c = 0; c < 3; c++)
        found2.sum[c] += sign * areas[t] * n[c];
      found2.area += areas[t];
    } else {
      clusters.push({ sum: n.map((c) => c * areas[t]), axis: n, area: areas[t] });
    }
  }
  if (clusters.length === 0)
    return WORLD;
  for (const c of clusters)
    c.axis = unit(c.sum);
  clusters.sort((a, b) => b.area - a.area);
  const first = clusters[0].axis;
  const across = Math.sin(FACE_TOLERANCE);
  const found = clusters.find((c) => Math.abs(dot2(c.axis, first)) <= across)?.axis;
  if (!found)
    return toWorldOrder(tiltedWorld(first));
  const second = unit(found.map((c, i) => c - dot2(found, first) * first[i]));
  return toWorldOrder([first, second, unit(cross(first, second))]);
}
function tiltedWorld(axis) {
  const nearest = WORLD.reduce((a, b) => Math.abs(dot2(b, axis)) > Math.abs(dot2(a, axis)) ? b : a);
  const w = dot2(nearest, axis) < 0 ? nearest.map((c2) => -c2) : nearest;
  const k = cross(w, axis);
  const c = dot2(w, axis);
  return WORLD.map((v) => {
    const kv = cross(k, v);
    const f = dot2(k, v) / (1 + c);
    return unit(v.map((x, i) => x * c + kv[i] + k[i] * f));
  });
}
function curvedTriangles(tri, normals) {
  const count2 = tri.length / 3;
  let vertices = 0;
  for (let i = 0; i < tri.length; i++)
    vertices = Math.max(vertices, tri[i] + 1);
  const owner = /* @__PURE__ */ new Map();
  const curved = new Array(count2).fill(false);
  const flat = Math.cos(FACE_TOLERANCE);
  const smooth = Math.cos(CURVED_ANGLE);
  for (let t = 0; t < count2; t++) {
    for (let e = 0; e < 3; e++) {
      const a = tri[3 * t + e];
      const b = tri[3 * t + (e + 1) % 3];
      const key = Math.min(a, b) * vertices + Math.max(a, b);
      const other = owner.get(key);
      if (other === void 0) {
        owner.set(key, t);
        continue;
      }
      const cos = dot2(normals[t], normals[other]);
      if (cos < flat && cos > smooth)
        curved[t] = curved[other] = true;
    }
  }
  return curved;
}
function toWorldOrder(axes) {
  const near = Math.cos(FACE_TOLERANCE);
  if (axes.every((a) => WORLD.some((w) => Math.abs(dot2(a, w)) >= near)))
    return WORLD;
  const pairs = [];
  for (let i = 0; i < 3; i++)
    for (let w = 0; w < 3; w++)
      pairs.push([Math.abs(dot2(axes[i], WORLD[w])), i, w]);
  pairs.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]);
  const out = [];
  const used = /* @__PURE__ */ new Set();
  for (const [, i, w] of pairs) {
    if (used.has(i) || out[w])
      continue;
    used.add(i);
    out[w] = dot2(axes[i], WORLD[w]) < 0 ? axes[i].map((c) => -c) : axes[i];
  }
  if (dot2(cross(out[0], out[1]), out[2]) < 0)
    out[2] = out[2].map((c) => -c);
  return out;
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/section-index.js
function boxOfPolygons(polygons) {
  const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const polygon of polygons) {
    for (const [x, y] of polygon) {
      box.minX = Math.min(box.minX, x);
      box.maxX = Math.max(box.maxX, x);
      box.minY = Math.min(box.minY, y);
      box.maxY = Math.max(box.maxY, y);
    }
  }
  return box;
}
var MAX_LINES = 256;
var MAX_CELLS_PER_BOX = 16;
var BoxIndex = class {
  boxes;
  lines;
  x0;
  y0;
  width;
  height;
  start;
  cells;
  wide = [];
  seen;
  stamp = 0;
  constructor(boxes) {
    this.boxes = boxes;
    this.lines = Math.max(1, Math.min(MAX_LINES, Math.ceil(Math.sqrt(boxes.length / 2))));
    let maxX = -Infinity;
    let maxY = -Infinity;
    let x0 = Infinity;
    let y0 = Infinity;
    for (const b of boxes) {
      x0 = Math.min(x0, b.minX);
      y0 = Math.min(y0, b.minY);
      maxX = Math.max(maxX, b.maxX);
      maxY = Math.max(maxY, b.maxY);
    }
    this.x0 = Number.isFinite(x0) ? x0 : 0;
    this.y0 = Number.isFinite(y0) ? y0 : 0;
    this.width = Number.isFinite(maxX) && maxX > this.x0 ? (maxX - this.x0) / this.lines : 1;
    this.height = Number.isFinite(maxY) && maxY > this.y0 ? (maxY - this.y0) / this.lines : 1;
    this.seen = new Int32Array(boxes.length);
    const total = this.lines * this.lines;
    const counts = new Int32Array(total + 1);
    const spans = [];
    boxes.forEach((b, i) => {
      const [c0, r0, c1, r1] = this.range(b);
      if ((c1 - c0 + 1) * (r1 - r0 + 1) > MAX_CELLS_PER_BOX) {
        this.wide.push(i);
        spans.push(-1);
        return;
      }
      spans.push(c0 + this.lines * r0);
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++)
          counts[c + this.lines * r + 1]++;
    });
    for (let c = 0; c < total; c++)
      counts[c + 1] += counts[c];
    this.start = counts.slice();
    this.cells = new Int32Array(counts[total]);
    const fill = counts.slice(0, total);
    boxes.forEach((b, i) => {
      if (spans[i] < 0)
        return;
      const [c0, r0, c1, r1] = this.range(b);
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++)
          this.cells[fill[c + this.lines * r]++] = i;
    });
    countSteps(boxes.length);
  }
  /** The first and last column and row that a box meets. A box outside the grid meets the nearest cells. */
  range(b) {
    const clamp = (n) => Math.max(0, Math.min(this.lines - 1, n));
    return [
      clamp(Math.floor((b.minX - this.x0) / this.width)),
      clamp(Math.floor((b.minY - this.y0) / this.height)),
      clamp(Math.floor((b.maxX - this.x0) / this.width)),
      clamp(Math.floor((b.maxY - this.y0) / this.height))
    ];
  }
  /** The index of each box that meets the query box, ascending. Boxes that only touch the query box meet it. */
  query(q) {
    const found = [];
    if (this.boxes.length === 0 || !(q.minX <= q.maxX && q.minY <= q.maxY))
      return found;
    this.stamp += 1;
    let read = 1;
    const visit = (i) => {
      read += 1;
      if (this.seen[i] === this.stamp)
        return;
      this.seen[i] = this.stamp;
      const b = this.boxes[i];
      if (b.minX <= q.maxX && b.maxX >= q.minX && b.minY <= q.maxY && b.maxY >= q.minY)
        found.push(i);
    };
    const [c0, r0, c1, r1] = this.range(q);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const cell = c + this.lines * r;
        for (let k = this.start[cell]; k < this.start[cell + 1]; k++)
          visit(this.cells[k]);
      }
    }
    for (const i of this.wide)
      visit(i);
    countSteps(read);
    return found.sort((a, b) => a - b);
  }
};
var GRID = 2 ** 27;
var snap = (x) => x < 0 ? -Math.round(-x * GRID) : Math.round(x * GRID);
var SLIVER = 1.5;
var PartEdges = class {
  x1;
  y1;
  x2;
  y2;
  index;
  right;
  constructor(polygons) {
    const edges = [];
    for (const polygon of polygons) {
      const n = polygon.length;
      for (let i = 0; i < n; i++) {
        const a = polygon[i];
        const b = polygon[(i + 1) % n];
        const edge = [snap(a[0]), snap(a[1]), snap(b[0]), snap(b[1])];
        if (edge[0] !== edge[2] || edge[1] !== edge[3])
          edges.push(edge);
      }
    }
    this.x1 = Float64Array.from(edges, (e) => e[0]);
    this.y1 = Float64Array.from(edges, (e) => e[1]);
    this.x2 = Float64Array.from(edges, (e) => e[2]);
    this.y2 = Float64Array.from(edges, (e) => e[3]);
    const boxes = edges.map(([ax, ay, bx, by]) => ({ minX: Math.min(ax, bx), minY: Math.min(ay, by), maxX: Math.max(ax, bx), maxY: Math.max(ay, by) }));
    this.index = new BoxIndex(boxes);
    this.right = boxes.reduce((m, b) => Math.max(m, b.maxX), -Infinity);
  }
  /** True when the part and the open square around (x, y) with half side h share an area. */
  meetsSquare(x, y, h) {
    const left = snap(x - h);
    const rightSide = snap(x + h);
    const bottom = snap(y - h);
    const top = snap(y + h);
    if (!(left < rightSide && bottom < top))
      return false;
    for (const i of this.index.query({ minX: left, minY: bottom, maxX: rightSide, maxY: top })) {
      if (this.crossesSquare(i, left + SLIVER, bottom + SLIVER, rightSide - SLIVER, top - SLIVER))
        return true;
    }
    const cx = (left + rightSide) / 2;
    const cy = (bottom + top) / 2;
    let inside = false;
    for (const i of this.index.query({ minX: cx, minY: cy, maxX: this.right, maxY: cy })) {
      const ay = this.y1[i];
      const by = this.y2[i];
      if (ay > cy === by > cy)
        continue;
      const crossing = this.x1[i] + (cy - ay) * (this.x2[i] - this.x1[i]) / (by - ay);
      if (crossing > cx)
        inside = !inside;
    }
    return inside;
  }
  /** True when the edge goes through the inside of the square. An edge that lies on the side of the square does not. */
  crossesSquare(i, left, bottom, right, top) {
    const ax = this.x1[i];
    const ay = this.y1[i];
    const dx = this.x2[i] - ax;
    const dy = this.y2[i] - ay;
    let from = 0;
    let to = 1;
    for (const [p, q] of [[-dx, ax - left], [dx, right - ax], [-dy, ay - bottom], [dy, top - ay]]) {
      if (p === 0) {
        if (q < 0)
          return false;
        continue;
      }
      const r = q / p;
      if (p < 0)
        from = Math.max(from, r);
      else
        to = Math.min(to, r);
      if (from > to)
        return false;
    }
    const t = (from + to) / 2;
    const x = ax + t * dx;
    const y = ay + t * dy;
    return x > left && x < right && y > bottom && y < top;
  }
};

// node_modules/@danielsimonjr/sciengjs/dist/mesh/cad-build.js
var manifoldPromise;
function loadManifold() {
  if (manifoldPromise === void 0) {
    const started = import("./manifold-LAIJXDE2.mjs").then(async (mod) => {
      const wasm = await mod.default();
      wasm.setup();
      return wasm;
    });
    manifoldPromise = started;
    started.catch(() => {
      if (manifoldPromise === started)
        manifoldPromise = void 0;
    });
  }
  return manifoldPromise;
}
var SHARP_ANGLE = 60;
var NORMAL_CHANNEL = 0;
var NORMAL_OFFSET = 3 + NORMAL_CHANNEL;
var vec3 = (v) => typeof v === "number" ? [v, v, v] : v;
var isBoolean = (node) => node.type === "union" || node.type === "difference" || node.type === "intersection";
var Build = class {
  colors = /* @__PURE__ */ new Map();
  names = /* @__PURE__ */ new Map();
  /** The root node of the model. Its name is the name of the mesh and not the name of a face group. */
  root;
  live = [];
  m;
  segments;
  maxFacets;
  constructor(m, segments, maxFacets) {
    this.m = m;
    this.segments = segments;
    this.maxFacets = maxFacets;
  }
  /** Rejects with E_LIMIT when a solid has more facets than the limit. An operation can add facets. */
  checkFacets(solid) {
    const facets = solid.numTri();
    if (facets > this.maxFacets) {
      throw new RenderError("E_LIMIT", `the model has ${facets} facets; the limit is ${this.maxFacets}`);
    }
    return solid;
  }
  /** Keeps an object for the final clean-up and returns it. */
  keep(value) {
    this.live.push(value);
    return value;
  }
  /** Frees every WASM object of the build. */
  free() {
    for (const value of this.live)
      value.delete();
    this.live.length = 0;
  }
  /** Marks a primitive as an original solid with a colour and a name, so the faces of the result keep both. */
  primitive(solid, color, name) {
    const original = this.keep(solid.asOriginal());
    this.colors.set(original.originalID(), color);
    this.names.set(original.originalID(), name);
    return original;
  }
  /** Builds the model of a document. The name of the root node is not the name of a face group. */
  model(node) {
    this.root = node;
    return this.solid(node, null);
  }
  profile(node) {
    const { CrossSection } = this.m;
    switch (node.type) {
      case "rectangle":
        return this.keep(CrossSection.square(typeof node.size === "number" ? [node.size, node.size] : node.size, node.center ?? false));
      case "circle":
        return this.keep(CrossSection.circle(node.radius, node.segments ?? this.segments));
      default:
        return this.keep(CrossSection.ofPolygons([node.points]));
    }
  }
  /**
   * Builds a node. A node with no colour or no name takes the colour or the name of the nearest node above it. The
   * walk keeps its own stack of the nodes with a child, so the depth of the document never uses the call stack. The
   * children are built in document order, the first child first, and each operation runs after its last child.
   */
  solid(root, inherited, inheritedName = null) {
    const stack = [];
    let node = root;
    let color = inherited;
    let name = inheritedName;
    for (; ; ) {
      const ownColor = node.color ?? color;
      const ownName = this.nameOf(node, name);
      if (isBoolean(node)) {
        stack.push({ node, children: node.children, parts: [], color: ownColor, name: ownName });
        node = node.children[0];
        color = ownColor;
        name = ownName;
        continue;
      }
      if (node.type === "translate" || node.type === "rotate" || node.type === "scale" || node.type === "mirror") {
        stack.push({ node, children: [node.child], parts: [], color: ownColor, name: ownName });
        node = node.child;
        color = ownColor;
        name = ownName;
        continue;
      }
      let built = this.leaf(node, ownColor, ownName);
      for (; ; ) {
        const frame = stack[stack.length - 1];
        if (frame === void 0)
          return built;
        frame.parts.push(built);
        if (frame.parts.length < frame.children.length) {
          node = frame.children[frame.parts.length];
          color = frame.color;
          name = frame.name;
          break;
        }
        stack.pop();
        built = this.combine(frame.node, frame.parts);
      }
    }
  }
  /** Builds a node that has no 3D child: a primitive, an extrude or a revolve. `color` and `name` are the values of the node. */
  leaf(node, color, name) {
    const { Manifold } = this.m;
    switch (node.type) {
      case "cube":
        return this.primitive(this.keep(Manifold.cube(vec3(node.size), node.center ?? false)), color, name);
      case "cylinder": {
        const low = node.radius ?? node.radius1;
        const high = node.radius ?? node.radius2;
        const segments = node.segments ?? this.segments;
        const center = node.center ?? false;
        if (low === 0) {
          const cone = this.keep(Manifold.cylinder(node.height, high, 0, segments, center));
          const turned = this.keep(cone.mirror([0, 0, 1]));
          return this.primitive(center ? turned : this.keep(turned.translate([0, 0, node.height])), color, name);
        }
        return this.primitive(this.keep(Manifold.cylinder(node.height, low, high, segments, center)), color, name);
      }
      case "sphere":
        return this.primitive(this.keep(Manifold.sphere(node.radius, node.segments ?? this.segments)), color, name);
      case "polyhedron":
        return this.primitive(this.polyhedron(node.points, node.faces), color, name);
      case "extrude": {
        const profileColor = node.child.color ?? color;
        const profileName = this.nameOf(node.child, name);
        const scale = typeof node.scale === "number" ? [node.scale, node.scale] : node.scale ?? [1, 1];
        const solid = this.profile(node.child).extrude(node.height, node.divisions ?? 0, node.twist ?? 0, scale, node.center ?? false);
        return this.primitive(this.keep(solid), profileColor, profileName);
      }
      case "revolve": {
        const solid = this.profile(node.child).revolve(node.segments ?? this.segments, node.degrees ?? 360);
        return this.primitive(this.keep(solid), node.child.color ?? color, this.nameOf(node.child, name));
      }
    }
  }
  /** Applies a boolean operation or a transform to the solids of its children. */
  combine(node, parts) {
    switch (node.type) {
      case "union":
      case "difference":
      case "intersection":
        if (parts.length === 1)
          return parts[0];
        return this.checkFacets(this.keep(this.m.Manifold[node.type](parts)));
      case "translate":
        return this.keep(parts[0].translate(node.offset));
      case "rotate":
        return this.keep(parts[0].rotate(node.angles));
      case "scale":
        return this.keep(parts[0].scale(vec3(node.factor)));
      default:
        return this.keep(parts[0].mirror(node.normal));
    }
  }
  /**
   * The name that a node gives to the primitives under it: its own name, else the name above. An empty name is no
   * name. The root node gives no name, because its name is the name of the mesh.
   */
  nameOf(node, inherited) {
    if (node === this.root)
      return inherited;
    return node.name === void 0 || node.name === "" ? inherited : node.name;
  }
  /** Builds a polyhedron. The build splits each face into a fan of triangles. */
  polyhedron(points, faces) {
    const triVerts = [];
    for (const face of faces) {
      for (let i = 1; i + 1 < face.length; i++)
        triVerts.push(face[0], face[i], face[i + 1]);
    }
    const mesh = new this.m.Mesh({ numProp: 3, vertProperties: Float32Array.from(points.flat()), triVerts: Uint32Array.from(triVerts) });
    let solid;
    try {
      solid = this.keep(this.m.Manifold.ofMesh(mesh));
    } catch (error) {
      throw new RenderError("E_INPUT", `the polyhedron is not a closed solid: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (solid.volume() < 0) {
      throw new RenderError("E_INPUT", "the polyhedron faces turn inward; give each face counter-clockwise, seen from outside");
    }
    return solid;
  }
};
function buildCad(document, maxFacets) {
  return withSolid(document, maxFacets, (solid, build) => {
    const shaded = build.keep(solid.calculateNormals(NORMAL_CHANNEL, SHARP_ANGLE));
    const out = shaded.getMesh(NORMAL_CHANNEL);
    return { mesh: toCadMesh(out, build.colors, build.names, document.model.name ?? "model"), volume: solid.volume() };
  });
}
function drawCad(document, maxFacets, z) {
  return withSolid(document, maxFacets, (solid, build) => {
    const colored = [...build.colors.values()].some((c) => c !== null);
    return { contours: contoursAt(solid, build, z), colored };
  });
}
function contoursAt(solid, build, z) {
  return build.keep(z === void 0 ? solid.project() : solid.slice(z)).toPolygons();
}
async function drawMeshes(meshes, maxFacets, z) {
  const triangles = meshes.reduce((n, mesh) => n + mesh.indices.length / 3, 0);
  if (triangles > maxFacets) {
    throw new RenderError("E_LIMIT", `the model has ${triangles} facets; the limit is ${maxFacets}`);
  }
  checkMeshExtent(meshes);
  const colored = meshes.some((mesh) => mesh.faces.some((face) => face.color !== null));
  return withSolidOf(DEFAULT_SEGMENTS, maxFacets, (build) => importedSolid(build, meshes), (solid, build) => ({ contours: contoursAt(solid, build, z), colored }));
}
var meshLabel = (mesh, index) => mesh.name === "" ? String(index) : JSON.stringify(mesh.name);
function checkMeshExtent(meshes) {
  meshes.forEach((mesh, index) => {
    for (let i = 0; i < mesh.positions.length; i++) {
      const value = mesh.positions[i];
      if (!Number.isFinite(value) || Math.abs(value) > MAX_LENGTH) {
        throw new RenderError("E_INPUT", `mesh ${meshLabel(mesh, index)} has the coordinate ${value} at position ${i}; a coordinate is a finite number of ${MAX_LENGTH} mm or less in absolute value`);
      }
    }
  });
}
function importedSolid(build, meshes) {
  const { Manifold, Mesh } = build.m;
  const parts = meshes.map((mesh, index) => {
    const name = meshLabel(mesh, index);
    const input = new Mesh({ numProp: 3, vertProperties: mesh.positions, triVerts: mesh.indices });
    input.merge();
    let solid;
    try {
      solid = build.keep(Manifold.ofMesh(input));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new RenderError("E_INPUT", `mesh ${name} is not a closed solid: its vertices could not be welded into a closed solid (${reason})`);
    }
    if (solid.volume() < 0)
      throw new RenderError("E_INPUT", `mesh ${name} is not a closed solid: its faces turn inward`);
    return solid;
  });
  if (parts.length === 1)
    return parts[0];
  return build.keep(Manifold.union(parts));
}
function positionsOf(solid) {
  const mesh = solid.getMesh();
  const positions = new Float32Array(mesh.vertProperties.length / mesh.numProp * 3);
  for (let v = 0; v < positions.length / 3; v++) {
    for (let c = 0; c < 3; c++)
      positions[v * 3 + c] = mesh.vertProperties[v * mesh.numProp + c];
  }
  return { positions, triangles: mesh.triVerts };
}
function contoursWithArea(contours) {
  return contours.filter((c) => Math.abs(shoelace(c)) >= 1e-6);
}
function shoelace(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}
function drawCadViews(document, maxFacets, maxDrawingFacets = maxFacets) {
  return withSolid(document, maxFacets, (solid, build) => {
    const triangles = solid.numTri();
    if (triangles > maxDrawingFacets) {
      throw new RenderError("E_LIMIT", `the solid has ${triangles} triangles; the limit is ${maxDrawingFacets} (maxDrawingFacets, the limit of the pdf drawing)`);
    }
    const { min, max } = solid.boundingBox();
    const top = contoursWithArea(build.keep(solid.project()).toPolygons());
    const front = contoursWithArea(build.keep(build.keep(solid.rotate([-90, 0, 0])).project()).toPolygons());
    const turned = build.keep(solid.rotate([0, 0, -90]));
    const right = contoursWithArea(build.keep(build.keep(turned.rotate([-90, 0, 0])).project()).toPolygons());
    const colored = [...build.colors.values()].some((c) => c !== null);
    const mesh = positionsOf(solid);
    const edges = { top: viewEdges(mesh, VIEWS.top), front: viewEdges(mesh, VIEWS.front), right: viewEdges(mesh, VIEWS.right) };
    return { top, front, right, min: [...min], max: [...max], colored, edges, holes: findHoles(mesh) };
  });
}
var SECTION_AXES = [
  { axis: "X", index: 0, angles: [0, -90, 0], toModel: (u, v, at) => [at, v, -u] },
  { axis: "Y", index: 1, angles: [90, 0, 0], toModel: (u, v, at) => [u, at, -v] },
  { axis: "Z", index: 2, angles: [0, 0, 0], toModel: (u, v, at) => [u, v, at] }
];
var OFFSET_SEGMENTS = 32;
var WALL_SECTIONS = 32;
function measureCad(document, maxFacets, minWall, minGap) {
  return withSolid(document, maxFacets, (solid, build) => {
    if (solid.numTri() === 0)
      throw new RenderError("E_INPUT", "the model holds no solid");
    const { min, max } = solid.boundingBox();
    const mesh = positionsOf(solid);
    const part = inPartFrame(build, solid, mesh);
    const local = part.solid;
    const size = part.size;
    const localMesh = positionsOf(local);
    const thinAcross = (index) => size.some((extent, j) => j !== index && extent < minWall * (1 - 1e-6));
    let frame;
    const thin = [];
    const narrow = [];
    for (const { axis, index, angles, toModel } of SECTION_AXES) {
      const turned = index === 2 ? local : build.keep(local.rotate([...angles]));
      const step = size[index] / WALL_SECTIONS;
      const origin = part.origin[index];
      for (let i = 0; i < WALL_SECTIONS; i++) {
        const at = (i + 0.5) * step;
        const section = sliceOf(build, turned, at);
        if (thinAcross(index)) {
          thin.push({ axis, at: origin + at, area: section.area() });
        } else if (frame?.axes.length !== 0) {
          const thinAt = thinPieces(build, section, minWall).pieces;
          let walls = persistentWalls(build, turned, at, thinAt, minWall);
          if (walls.length > 0) {
            if (frame === void 0) {
              frame = wallFrame(build, local, localMesh, [0, 0, 0], size, minWall);
              if (frame === null && curvedNotchWallsAreWide(build, document.model, minWall))
                frame = { axes: [], origin: [0, 0, 0] };
            }
            if (frame !== null)
              walls = wallRegionsInFrame(walls, frame, at, toModel);
            if (walls.length > 0)
              thin.push({ axis, at: origin + at, area: areaOf(walls) });
          }
        }
        const gapAt = gapPieces(build, section, minGap).pieces;
        if (gapAt.length > 0 && persists(build, turned, at, gapAt, minGap, gapPieces))
          narrow.push({ axis, at: origin + at, area: areaOf(gapAt) });
      }
    }
    return {
      min: [...min],
      max: [...max],
      volume: solid.volume(),
      area: solid.surfaceArea(),
      positions: mesh.positions,
      triangles: Uint32Array.from(mesh.triangles),
      thin,
      narrow
    };
  });
}
function inPartFrame(build, solid, mesh) {
  const axes = partAxes(mesh);
  const matrix = [0, 1, 2, 3].flatMap((c) => [0, 1, 2].map((r) => c < 3 ? axes[r][c] : 0).concat(c < 3 ? 0 : 1));
  const turned = axes === PART_WORLD ? solid : build.keep(solid.transform(matrix));
  const { min, max } = turned.boundingBox();
  const moved = build.keep(turned.translate(min.map((lo) => -lo)));
  return { solid: moved, size: max.map((hi, i) => hi - min[i]), origin: [...min] };
}
function wallFrame(build, solid, mesh, min, max, minWall) {
  const size = max.map((hi, i) => hi - min[i]);
  if (!min.some((lo, i) => Math.abs(lo) > size[i])) {
    const axes2 = possibleWallIntervals(mesh, min, max, minWall);
    return axes2 && { axes: axes2, origin: [0, 0, 0] };
  }
  const local = build.keep(solid.translate(min.map((lo) => -lo)));
  const axes = possibleWallIntervals(positionsOf(local), [0, 0, 0], size, minWall);
  return axes && { axes, origin: [min[0], min[1], min[2]] };
}
function wallRegionsInFrame(pieces, { axes, origin }, at, toModel) {
  if (axes.length === 0)
    return [];
  return pieces.filter((piece) => {
    const points = piece.toPolygons().flatMap((polygon) => polygon.map(([u, v]) => {
      const [x, y, z] = toModel(u, v, at);
      return [x - origin[0], y - origin[1], z - origin[2]];
    }));
    return intersectsWallIntervals(axes, points);
  });
}
function curvedNotchWallsAreWide(build, model, minWall) {
  const profiles = curvedNotchProfiles(model, minWall);
  if (!profiles)
    return false;
  try {
    const stock = build.solid(profiles.model, null);
    return stock.status() === "NoError" && profiles.heights.every((at) => profileLosesOnlyCorners(build, build.keep(stock.slice(at)), minWall));
  } catch {
    return false;
  }
}
function profileLosesOnlyCorners(build, profile, minWall) {
  const vertices = sectionVertices(build, profile, minWall);
  const opened = wallOpening(build, profile, minWall);
  const removed = simplified(build, build.keep(profile.subtract(opened)), minWall);
  const pieces = removed.decompose().map((piece) => build.keep(piece));
  return pieces.every((piece) => {
    if (piece.area() === 0)
      return true;
    const held = heldVertices(piece.toPolygons(), vertices, minWall);
    return held.length === 1 && held[0].convex;
  });
}
function sliceOf(build, solid, height) {
  const section = build.keep(solid.slice(height));
  countSection();
  countSteps(section.numVert());
  return section;
}
function wallOpening(build, section, minWall) {
  countSteps(section.numVert());
  const half = minWall / 2 * (1 - 1e-6);
  return build.keep(build.keep(section.offset(-half, "Round", 2, OFFSET_SEGMENTS)).offset(half, "Round", 2, OFFSET_SEGMENTS));
}
function thinPieces(build, section, minWall) {
  const opened = wallOpening(build, section, minWall);
  const wideIn = (shape) => (countSteps(shape.numVert() + opened.numVert()), build.keep(shape.intersect(opened)).area());
  return { pieces: countedPieces(build, section, build.keep(section.subtract(opened)), minWall, wideIn, true), wideIn };
}
function gapPieces(build, section, minGap) {
  countSteps(section.numVert());
  const segments = OFFSET_SEGMENTS;
  const half = minGap / 2 * (1 - 1e-6);
  const closed = build.keep(build.keep(section.offset(half, "Round", 2, segments)).offset(-half, "Round", 2, segments));
  const wideIn = (shape) => (countSteps(shape.numVert() + closed.numVert()), build.keep(shape.subtract(closed)).area());
  return { pieces: countedPieces(build, section, build.keep(closed.subtract(section)), minGap, wideIn, false), wideIn };
}
function countedPieces(build, section, removed, min, wideIn, opening) {
  const segments = OFFSET_SEGMENTS;
  const vertices = sectionVertices(build, section, min);
  const cleaned = simplified(build, removed, min);
  const pieces = [];
  for (const piece of cleaned.decompose()) {
    build.keep(piece);
    let longest = 0;
    let wall = false;
    for (const part of openedParts(build, piece, min)) {
      const polygons = part.toPolygons();
      const held = heldVertices(polygons, vertices, min);
      if (held.length === 1 || opening && held.filter((v) => v.convex).length === 1)
        continue;
      const side = longestSide(polygons);
      if (held.length >= 2 && held.every((v) => v.convex) && side <= 2 * min && bordersWide(build, part, min, wideIn))
        continue;
      wall = true;
      longest = Math.max(longest, side);
    }
    if (!wall)
      continue;
    if (longest > 0.75 * min || build.keep(piece.offset(-min / 8, "Round", 2, segments)).area() > 0)
      pieces.push(piece);
  }
  return pieces;
}
function bordersWide(build, part, min, wideIn) {
  return wideIn(build.keep(part.offset(min / 100, "Round", 2, OFFSET_SEGMENTS))) > 0;
}
function simplified(build, shape, min) {
  countSteps(shape.numVert());
  return build.keep(shape.simplify(min / 1e3));
}
var SectionVertices = class {
  list;
  index;
  constructor(list2) {
    this.list = list2;
    this.index = new BoxIndex(list2.map((v) => ({ minX: v.x, minY: v.y, maxX: v.x, maxY: v.y })));
  }
  /** The vertices in the box, in the order of the list. A vertex on the border of the box is in the box. */
  near(box) {
    return this.index.query(box).map((i) => this.list[i]);
  }
};
function sectionVertices(build, section, min) {
  const out = [];
  for (const polygon of simplified(build, section, min).toPolygons()) {
    const n = polygon.length;
    for (let i = 0; i < n; i++) {
      const a = polygon[(i + n - 1) % n];
      const b = polygon[i];
      const c = polygon[(i + 1) % n];
      const cross2 = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      out.push({ x: b[0], y: b[1], convex: cross2 > 0 });
    }
  }
  return new SectionVertices(out);
}
function heldVertices(polygons, vertices, min) {
  const box = boxOfPolygons(polygons);
  const reach = min / 8;
  const near = vertices.near({ minX: box.minX - reach, minY: box.minY - reach, maxX: box.maxX + reach, maxY: box.maxY + reach });
  if (near.length === 0)
    return [];
  const edges = new PartEdges(polygons);
  return near.filter((v) => edges.meetsSquare(v.x, v.y, reach));
}
function openedParts(build, piece, min) {
  const e = min / 200;
  countSteps(piece.numVert());
  const opened = build.keep(build.keep(piece.offset(-e, "Round", 2, OFFSET_SEGMENTS)).offset(e, "Round", 2, OFFSET_SEGMENTS));
  return opened.decompose().map((part) => build.keep(part));
}
function boxOfSection(section) {
  const { min, max } = section.bounds();
  return { minX: min[0], minY: min[1], maxX: max[0], maxY: max[1] };
}
function sharesArea(build, index, list2, shape) {
  for (const i of index.query(boxOfSection(shape))) {
    countSteps(list2[i].numVert() + shape.numVert());
    if (build.keep(list2[i].intersect(shape)).area() > 0)
      return true;
  }
  return false;
}
function longestSide(polygons) {
  const { minX, minY, maxX, maxY } = boxOfPolygons(polygons);
  return Math.max(0, maxX - minX, maxY - minY);
}
function areaOf(pieces) {
  return pieces.reduce((sum, piece) => sum + piece.area(), 0);
}
function persistentWalls(build, turned, at, pieces, minWall) {
  if (pieces.length === 0)
    return pieces;
  const neighbors = [at - minWall / 2, at + minWall / 2].map((position) => sliceOf(build, turned, position)).filter((section) => section.area() > 0).map((section) => thinPieces(build, section, minWall));
  const nearby = neighbors.flatMap(({ pieces: pieces2 }) => pieces2);
  const nearbyIndex = new BoxIndex(nearby.map(boxOfSection));
  return pieces.filter((piece) => {
    const area = piece.area();
    const wideArea = Math.max(0, ...neighbors.map((neighbor) => neighbor.wideIn(piece)));
    if (wideArea <= area / 2)
      return true;
    const near = build.keep(piece.offset(minWall / 2, "Round", 2, OFFSET_SEGMENTS));
    return sharesArea(build, nearbyIndex, nearby, near);
  });
}
function persists(build, turned, at, pieces, min, find2) {
  const near = pieces.map((piece) => build.keep(piece.offset(min / 2, "Round", 2, OFFSET_SEGMENTS)));
  const covered = pieces.map(() => false);
  for (const other of [at - min / 2, at + min / 2]) {
    const section = sliceOf(build, turned, other);
    if (section.area() === 0)
      continue;
    const found = find2(build, section, min);
    const foundIndex = new BoxIndex(found.pieces.map(boxOfSection));
    for (let i = 0; i < pieces.length; i++) {
      if (sharesArea(build, foundIndex, found.pieces, near[i]))
        return true;
      if (found.wideIn(pieces[i]) > pieces[i].area() / 2)
        covered[i] = true;
    }
  }
  return covered.some((c) => !c);
}
function withSolid(document, maxFacets, read) {
  return withSolidOf(document.segments ?? DEFAULT_SEGMENTS, maxFacets, (build) => build.model(document.model), read);
}
async function withSolidOf(segments, maxFacets, make, read) {
  const m = await loadManifold();
  const build = new Build(m, segments, maxFacets);
  try {
    let solid;
    try {
      solid = make(build);
    } catch (error) {
      if (error instanceof RenderError)
        throw error;
      throw new RenderError("E_INPUT", `the solid operations failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    const status = solid.status();
    if (status !== "NoError") {
      throw new RenderError("E_INPUT", `the solid operations failed: ${String(status)}`);
    }
    build.checkFacets(solid);
    try {
      return read(solid, build);
    } catch (error) {
      if (typeof error === "number")
        throw new RenderError("E_INPUT", `the solid operations failed: the solid engine stopped with code ${error}`);
      throw error;
    }
  } finally {
    build.free();
  }
}
function toCadMesh(out, colors, names, name) {
  const stride = out.numProp;
  const count2 = out.vertProperties.length / stride;
  const positions = new Float32Array(count2 * 3);
  const normals = new Float32Array(count2 * 3);
  for (let v = 0; v < count2; v++) {
    for (let c = 0; c < 3; c++) {
      positions[v * 3 + c] = out.vertProperties[v * stride + c];
      normals[v * 3 + c] = out.vertProperties[v * stride + NORMAL_OFFSET + c];
    }
  }
  const faces = [];
  const runIndex = out.runIndex ?? Uint32Array.from([0, out.triVerts.length]);
  const runIds = out.runOriginalID ?? new Uint32Array(runIndex.length - 1);
  for (let r = 0; r + 1 < runIndex.length; r++) {
    const first = runIndex[r] / 3;
    const last = runIndex[r + 1] / 3 - 1;
    if (last < first)
      continue;
    const faceName = names.get(runIds[r]) ?? null;
    faces.push(faceName === null ? { first, last, color: colors.get(runIds[r]) ?? null } : { first, last, color: colors.get(runIds[r]) ?? null, name: faceName });
  }
  return { name, positions, normals, indices: Uint32Array.from(out.triVerts), faces };
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/file-unit.js
var STEP_SI_PREFIXES = ["EXA", "KILO", "HECTO", "DECA", "DECI", "CENTI", "MILLI", "MICRO", "NANO"];
var IGES_UNIT_FLAGS = [1, 2, 4, 5, 6, 7, 8, 9, 10, 11];
var IGES_NAMED_FLAG = 3;
var IGES_UNIT_NAMES = ["IN", "INCH", "MM", "FT", "MI", "M", "KM", "MIL", "UM", "CM", "UIN"];
var IGES_DEFAULT_FLAG = 1;
var MAX_TEXT = 60;
var LATIN1 = new TextDecoder("latin1");
var SEMICOLON = 59;
var QUOTE = 39;
var SLASH = 47;
var STAR = 42;
var UNDERSCORE = 95;
var NEWLINE = 10;
var HASH = 35;
var EQUALS = 61;
var LETTER_G = 71;
var IGES_COLUMNS = 72;
function unsupported(format, what) {
  return new RenderError("E_UNSUPPORTED", `the ${format} file has the length unit ${what}, which the reader does not convert`);
}
function shown(text) {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > MAX_TEXT ? `${flat.slice(0, MAX_TEXT)}...` : flat;
}
function decode(bytes, from, to) {
  if (to <= from)
    return "";
  countCopy(to - from);
  return LATIN1.decode(bytes.subarray(from, to));
}
function skipString(bytes, open) {
  const size = bytes.length;
  let at = open + 1;
  while (at < size) {
    if (bytes[at] !== QUOTE)
      at += 1;
    else if (bytes[at + 1] === QUOTE)
      at += 2;
    else
      return at + 1;
  }
  return size;
}
function skipComment(bytes, open) {
  const size = bytes.length;
  let at = open + 2;
  while (at < size) {
    if (bytes[at] === STAR && bytes[at + 1] === SLASH)
      return at + 2;
    at += 1;
  }
  return size;
}
function forEachUnitRecord(bytes, visit) {
  const size = bytes.length;
  let start = 0;
  let named = false;
  let at = 0;
  while (at < size) {
    const byte = bytes[at];
    if (byte === SEMICOLON) {
      countRead(start, at + 1);
      if (named)
        visit(start, at);
      named = false;
      start = at + 1;
      at = start;
    } else if (byte === QUOTE) {
      at = skipString(bytes, at);
    } else if (byte === SLASH && bytes[at + 1] === STAR) {
      at = skipComment(bytes, at);
    } else if (byte === UNDERSCORE && bytes[at + 1] === 85 && bytes[at + 2] === 78 && bytes[at + 3] === 73 && bytes[at + 4] === 84) {
      named = true;
      at += 5;
    } else {
      at += 1;
    }
  }
  if (start < size) {
    countRead(start, size);
    if (named)
      visit(start, size);
  }
}
function isBlank(byte) {
  return byte === 32 || byte === 9 || byte === 10 || byte === 13 || byte === 11 || byte === 12;
}
function skipBlank(bytes, from, end) {
  let at = from;
  while (at < end) {
    if (isBlank(bytes[at]))
      at += 1;
    else if (bytes[at] === SLASH && bytes[at + 1] === STAR)
      at = Math.min(skipComment(bytes, at), end);
    else
      break;
  }
  return at;
}
function entityHeader(bytes, start, end) {
  let at = skipBlank(bytes, start, end);
  if (at >= end || bytes[at] !== HASH)
    return void 0;
  at += 1;
  let id = 0;
  const digits = at;
  while (at < end && bytes[at] >= 48 && bytes[at] <= 57) {
    id = id * 10 + (bytes[at] - 48);
    at += 1;
  }
  if (at === digits)
    return void 0;
  at = skipBlank(bytes, at, end);
  if (at >= end || bytes[at] !== EQUALS)
    return void 0;
  countRead(start, at + 1);
  return { id, bodyStart: at + 1 };
}
function plainText(bytes, from, end) {
  const parts = [];
  let piece = from;
  let at = from;
  while (at < end) {
    const byte = bytes[at];
    if (byte === QUOTE) {
      parts.push(decode(bytes, piece, at), "''");
      at = Math.min(skipString(bytes, at), end);
      piece = at;
    } else if (byte === SLASH && bytes[at + 1] === STAR) {
      parts.push(decode(bytes, piece, at), " ");
      at = Math.min(skipComment(bytes, at), end);
      piece = at;
    } else {
      at += 1;
    }
  }
  count(end - from);
  parts.push(decode(bytes, piece, end));
  return parts.join("");
}
var LENGTH_UNIT_WORD = /\bLENGTH_UNIT\b/;
var UNIT_CONTEXT = /GLOBAL_UNIT_ASSIGNED_CONTEXT\s*\(\s*\(([^()]*)\)\s*\)/g;
var REFERENCE = /#(\d+)/g;
var CONVERSION_BASED = /CONVERSION_BASED_UNIT\s*\(/;
var SI_METRE = /SI_UNIT\s*\(\s*(?:\$|\.([A-Z_]+)\.)\s*,\s*\.METRE\.\s*\)/;
function checkStepUnit(entity) {
  if (CONVERSION_BASED.test(entity))
    return;
  const si = SI_METRE.exec(entity);
  if (si !== null) {
    const prefix = si[1];
    if (prefix !== void 0 && !STEP_SI_PREFIXES.includes(prefix))
      throw unsupported("step", `"${prefix}" metre (an SI prefix)`);
    return;
  }
  throw unsupported("step", `"${shown(entity)}"`);
}
function checkStep(bytes) {
  const units = /* @__PURE__ */ new Map();
  const used = /* @__PURE__ */ new Set();
  forEachUnitRecord(bytes, (start, end) => {
    const header = entityHeader(bytes, start, end);
    if (header === void 0)
      return;
    const body = plainText(bytes, header.bodyStart, end);
    count(2 * body.length);
    if (LENGTH_UNIT_WORD.test(body))
      units.set(header.id, body);
    for (const context of body.matchAll(UNIT_CONTEXT)) {
      for (const ref of context[1].matchAll(REFERENCE))
        used.add(Number(ref[1]));
    }
  });
  for (const id of used) {
    const entity = units.get(id);
    if (entity !== void 0)
      checkStepUnit(entity);
  }
}
function igesGlobalSection(bytes) {
  const parts = [];
  for (let position = 0; position < bytes.length; ) {
    const end = bytes.indexOf(NEWLINE, position);
    const stop = end < 0 ? bytes.length : end;
    countRead(position, stop + 1);
    const section = stop - position > IGES_COLUMNS ? bytes[position + IGES_COLUMNS] : void 0;
    if (section === LETTER_G)
      parts.push(decode(bytes, position, position + IGES_COLUMNS));
    else if (parts.length > 0)
      break;
    position = stop + 1;
  }
  return parts.length > 0 ? parts.join("") : void 0;
}
function igesParameters(global) {
  let delimiter = ",";
  let record = ";";
  let i = 0;
  if (global.startsWith("1H")) {
    delimiter = global[2] ?? ",";
    i = 3;
  }
  if (global[i] === delimiter)
    i += 1;
  if (global.startsWith("1H", i)) {
    record = global[i + 2] ?? ";";
    i += 3;
  }
  if (global[i] === delimiter)
    i += 1;
  const out = [];
  const hollerith = /(\d+)H/y;
  while (i < global.length && global[i] !== record) {
    const tokenStart = i;
    hollerith.lastIndex = i;
    const string = hollerith.exec(global);
    if (string !== null) {
      const start = i + string[0].length;
      out.push(global.slice(start, start + Number(string[1])));
      i = start + Number(string[1]);
    } else {
      let j = i;
      while (j < global.length && global[j] !== delimiter && global[j] !== record)
        j += 1;
      out.push(global.slice(i, j).trim());
      i = j;
    }
    countRead(tokenStart, Math.min(i, global.length));
    if (global[i] === delimiter)
      i += 1;
    else
      break;
  }
  return out;
}
var IGES_FLAG_INDEX = 11;
function checkIges(bytes) {
  const global = igesGlobalSection(bytes);
  if (global === void 0)
    return;
  const parameters = igesParameters(global);
  if (parameters.length <= IGES_FLAG_INDEX)
    return;
  const flagText = parameters[IGES_FLAG_INDEX];
  const flag = flagText === "" ? IGES_DEFAULT_FLAG : Number(flagText);
  if (!Number.isInteger(flag))
    throw unsupported("iges", `flag "${shown(flagText)}"`);
  if (flag === IGES_NAMED_FLAG) {
    const name = (parameters[IGES_FLAG_INDEX + 1] ?? "").trim();
    if (!IGES_UNIT_NAMES.includes(name)) {
      throw unsupported("iges", name === "" ? "flag 3 with no unit name" : `"${shown(name)}" (units flag 3)`);
    }
    return;
  }
  if (!IGES_UNIT_FLAGS.includes(flag))
    throw unsupported("iges", `flag ${flag}`);
}
function checkFileUnit(format, bytes) {
  if (format === "step")
    checkStep(bytes);
  else
    checkIges(bytes);
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/read.js
var READER = {
  step: "ReadStepFile",
  iges: "ReadIgesFile",
  brep: "ReadBrepFile"
};
var occtPromise;
function loadOcct() {
  if (occtPromise === void 0) {
    const started = import("./occt-import-js-EBKP3I3D.mjs").then((mod) => mod.default({ print: () => {
    }, printErr: () => {
    } }));
    occtPromise = started;
    started.catch(() => {
      if (occtPromise === started)
        occtPromise = void 0;
    });
  }
  return occtPromise;
}
function toCadMesh2(mesh) {
  return {
    name: mesh.name,
    positions: Float32Array.from(mesh.attributes.position.array),
    normals: mesh.attributes.normal === void 0 ? void 0 : Float32Array.from(mesh.attributes.normal.array),
    indices: Uint32Array.from(mesh.index.array),
    faces: mesh.brep_faces.map((f) => ({
      first: f.first,
      last: f.last,
      color: f.color === null ? null : [f.color[0], f.color[1], f.color[2]]
    }))
  };
}
async function readCad(format, bytes, linearUnit = "millimeter") {
  if (format !== "brep")
    checkFileUnit(format, bytes);
  const occt = await loadOcct();
  const read = occt[READER[format]];
  const params = format === "brep" ? null : { linearUnit };
  let result;
  try {
    result = read(bytes, params);
  } catch (error) {
    throw new RenderError("E_INPUT", `the ${format} reader failed: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!result.success) {
    throw new RenderError("E_INPUT", `the ${format} reader did not accept the file`);
  }
  return result.meshes.map(toCadMesh2);
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/backend-glb.js
var DEFAULT_LINEAR_UNIT = "millimeter";
var GLB_COPIES = 4;
var MAX_GLB_BYTES = 4294967295;
function geometryBytes(meshes) {
  return meshes.reduce((n, m) => n + 4 * (m.positions.length + (m.normals?.length ?? 0) + m.indices.length), 0);
}
function estimateGlbBytes(meshes) {
  return geometryBytes(meshes) * GLB_COPIES;
}
function checkGlbLimit(meshes, maxMemoryMb) {
  const limitBytes = maxMemoryMb * 1048576;
  const needed = estimateGlbBytes(meshes);
  if (needed > limitBytes) {
    throw new RenderError("E_LIMIT", "the glb output needs " + needed + " bytes; the limit is " + limitBytes + " bytes");
  }
  const single = geometryBytes(meshes);
  if (single > MAX_GLB_BYTES) {
    throw new RenderError("E_LIMIT", "the glb geometry has " + single + " bytes; a glb file holds at most " + MAX_GLB_BYTES + " bytes");
  }
}
var FORMATS = ["step", "iges", "brep"];
function readMeshOptions(format, options) {
  for (const key of Object.keys(options)) {
    if (format === "brep" || key !== "linearUnit") {
      throw new RenderError("E_INPUT", `${format} to glb takes no option ${key}`);
    }
  }
  const unit2 = options.linearUnit ?? DEFAULT_LINEAR_UNIT;
  if (!LINEAR_UNITS.includes(unit2)) {
    throw new RenderError("E_INPUT", `option linearUnit must be ${LINEAR_UNITS.slice(0, -1).join(", ")} or ${LINEAR_UNITS[LINEAR_UNITS.length - 1]}`);
  }
  return { linearUnit: unit2 };
}
var DEFAULT_DEPS = { readCad, buildCad };
function readCadRequest(request) {
  if (typeof request.source !== "string")
    throw new RenderError("E_INPUT", "cad takes JSON text, not bytes");
  const { maxCadNodes, maxCadFacets } = request.settings;
  return parseCadDocument(request.source, { maxNodes: maxCadNodes, maxFacets: maxCadFacets }).document;
}
async function readMeshes(request, deps = {}) {
  const d = { ...DEFAULT_DEPS, ...deps };
  let meshes;
  if (request.type === "cad") {
    for (const key of Object.keys(request.options))
      throw new RenderError("E_INPUT", `cad takes no option ${key}`);
    meshes = [(await d.buildCad(readCadRequest(request), request.settings.maxCadFacets)).mesh];
  } else {
    const format = request.type;
    if (!FORMATS.includes(format)) {
      throw new RenderError("E_INPUT", `${request.type} is not a mesh input`);
    }
    if (!(request.source instanceof Uint8Array)) {
      throw new RenderError("E_INPUT", `${format} takes bytes, not text`);
    }
    const { linearUnit } = readMeshOptions(format, request.options);
    meshes = await d.readCad(format, request.source, linearUnit);
  }
  const triangles = meshes.reduce((n, m) => n + m.indices.length / 3, 0);
  if (triangles === 0) {
    throw new RenderError("E_INPUT", `the ${request.type} source holds no triangles`);
  }
  return meshes;
}
async function render(request, deps = {}) {
  const meshes = await readMeshes(request, deps);
  checkGlbLimit(meshes, request.settings.maxMemoryMb);
  return { bytes: writeGlb(meshes, request.format) };
}

export {
  assertFinite,
  DEFAULT_COLOUR,
  materialName,
  triangleGroups,
  drawCad,
  drawMeshes,
  drawCadViews,
  WALL_SECTIONS,
  measureCad,
  GLB_COPIES,
  estimateGlbBytes,
  readMeshOptions,
  readCadRequest,
  readMeshes,
  render
};
