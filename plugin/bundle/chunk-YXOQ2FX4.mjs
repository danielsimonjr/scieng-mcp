import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  DEFAULT_SEGMENTS,
  MAX_LENGTH,
  parseCadDocument
} from "./chunk-TJJ2QRZS.mjs";
import {
  ZIP_LIMITS,
  readUsdz,
  readZipDirectory,
  readZipEntry
} from "./chunk-XXEWVBTQ.mjs";
import {
  MESH_NAME_MAX,
  readCad,
  readUsda
} from "./chunk-DTHFLPJE.mjs";
import {
  moleculeBonds
} from "./chunk-GSKMUKQ7.mjs";
import {
  elementData,
  isMoleculeType,
  readMoleculeRequest
} from "./chunk-SZK632VU.mjs";
import {
  readXml,
  xmlAttribute,
  xmlPosition
} from "./chunk-EFQUZZHH.mjs";
import {
  LINEAR_UNITS,
  MOLECULE_STYLES
} from "./chunk-DW5PAEF6.mjs";
import {
  countSection,
  countSteps
} from "./chunk-CW455UDL.mjs";
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError,
  inputError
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
  const styleOf2 = new Array(triangles);
  for (const face of mesh.faces) {
    if (face.color === null && face.name === void 0)
      continue;
    const style = { colour: face.color, name: face.name ?? null };
    for (let t = face.first; t <= face.last && t < triangles; t++)
      styleOf2[t] = style;
  }
  const groups = /* @__PURE__ */ new Map();
  for (let t = 0; t < triangles; t++) {
    const { colour, name } = styleOf2[t] ?? { colour: null, name: null };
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
    const count = Math.max(1, Math.min(EDGE_PIECES, Math.ceil(length / (diagonal * PIECE_FRACTION))));
    for (let i = 0; i < count; i++) {
      const point = (k) => a.map((c, j) => c + (b[j] - c) * k);
      const start = point(i / count);
      const end = point((i + 1) / count);
      const mid = point((i + 0.5) / count);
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
        const list = cells.get(key);
        if (list === void 0)
          cells.set(key, [piece]);
        else
          list.push(piece);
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
      const list = byEdge.get(piece.edge);
      if (list === void 0)
        byEdge.set(piece.edge, [piece.seg]);
      else
        list.push(piece.seg);
    }
    return [...byEdge.values()].flatMap((list) => joinPieces(list));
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
  const coordinate = (vertex, c) => mesh.positions[vertex * 3 + c];
  const centroidOf = (t) => {
    let cu = 0;
    let cv = 0;
    for (let k = 0; k < 3; k++) {
      cu += coordinate(vertexAt(t, k), u) / 3;
      cv += coordinate(vertexAt(t, k), v) / 3;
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
    const us = points.map((p) => coordinate(p, u));
    const vs = points.map((p) => coordinate(p, v));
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
    const along = points.map((p) => coordinate(p, axis));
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
        const touches = [0, 1, 2].some((k) => ring.has(ids[vertexAt(t, k)]) && Math.abs(coordinate(vertexAt(t, k), axis) - end) < WELD * 10);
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
  const count = tri.length / 3;
  const normals = [];
  const areas = [];
  for (let t = 0; t < count; t++) {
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
  const count = tri.length / 3;
  let vertices = 0;
  for (let i = 0; i < tri.length; i++)
    vertices = Math.max(vertices, tri[i] + 1);
  const owner = /* @__PURE__ */ new Map();
  const curved = new Array(count).fill(false);
  const flat = Math.cos(FACE_TOLERANCE);
  const smooth = Math.cos(CURVED_ANGLE);
  for (let t = 0; t < count; t++) {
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
    const started = import("./manifold-OCIVELS5.mjs").then(async (mod) => {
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
var NORMAL_OFFSET = 3;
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
        return this.keep(new CrossSection([node.points]));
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
        return this.primitive(this.swept(solid), profileColor, profileName);
      }
      case "revolve": {
        const degrees = node.degrees ?? 360;
        const quality = this.m.forDivisions(node.segments ?? this.segments, degrees);
        const solid = this.profile(node.child).revolve(quality, degrees);
        return this.primitive(this.swept(solid), node.child.color ?? color, this.nameOf(node.child, name));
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
  /** The solid of an extrude or a revolve. manifold-3d gives an empty solid for a profile with no area to sweep. */
  swept(solid) {
    this.keep(solid);
    if (solid.numTri() === 0) {
      throw new RenderError("E_INPUT", "the profile gives no solid; give polygon points counter-clockwise, and give a revolved profile points with x > 0");
    }
    return solid;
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
      solid = this.keep(this.keep(new this.m.Manifold(mesh)).removeDegenerates());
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
    const shaded = build.keep(solid.calculateNormals(SHARP_ANGLE));
    const out = shaded.getMesh();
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
  const colored = checkImported(meshes, maxFacets);
  return withSolidOf(DEFAULT_SEGMENTS, maxFacets, (build) => importedSolid(build, meshes), (solid, build) => ({ contours: contoursAt(solid, build, z), colored }));
}
function checkImported(meshes, maxFacets) {
  const triangles = meshes.reduce((n, mesh) => n + mesh.indices.length / 3, 0);
  if (triangles > maxFacets) {
    throw new RenderError("E_LIMIT", `the model has ${triangles} facets; the limit is ${maxFacets}`);
  }
  checkMeshExtent(meshes);
  return meshes.some((mesh) => mesh.faces.some((face) => face.color !== null));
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
    const input2 = new Mesh({ numProp: 3, vertProperties: mesh.positions, triVerts: mesh.indices });
    const welded = input2.merge();
    let solid;
    try {
      solid = build.keep(build.keep(new Manifold(welded)).removeDegenerates());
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
function viewsReader(maxDrawingFacets, colored) {
  return (solid, build) => {
    const triangles = solid.numTri();
    if (triangles > maxDrawingFacets) {
      throw new RenderError("E_LIMIT", `the solid has ${triangles} triangles; the limit is ${maxDrawingFacets} (maxDrawingFacets, the limit of the drawing)`);
    }
    const { min, max } = solid.boundingBox();
    const top = contoursWithArea(build.keep(solid.project()).toPolygons());
    const front = contoursWithArea(build.keep(build.keep(solid.rotate([-90, 0, 0])).project()).toPolygons());
    const turned = build.keep(solid.rotate([0, 0, -90]));
    const right = contoursWithArea(build.keep(build.keep(turned.rotate([-90, 0, 0])).project()).toPolygons());
    const mesh = positionsOf(solid);
    const edges = { top: viewEdges(mesh, VIEWS.top), front: viewEdges(mesh, VIEWS.front), right: viewEdges(mesh, VIEWS.right) };
    return { top, front, right, min: [...min], max: [...max], colored: colored(build), edges, holes: findHoles(mesh) };
  };
}
function drawCadViews(document, maxFacets, maxDrawingFacets = maxFacets) {
  return withSolid(document, maxFacets, viewsReader(maxDrawingFacets, (build) => [...build.colors.values()].some((c) => c !== null)));
}
async function drawMeshViews(meshes, maxFacets, maxDrawingFacets = maxFacets) {
  const colored = checkImported(meshes, maxFacets);
  return withSolidOf(DEFAULT_SEGMENTS, maxFacets, (build) => importedSolid(build, meshes), viewsReader(maxDrawingFacets, () => colored));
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
function sizeCad(document, maxFacets) {
  return withSolid(document, maxFacets, (solid) => {
    const triangles = solid.numTri();
    if (triangles < 1)
      throw new RenderError("E_INPUT", "the model holds no solid");
    const { min, max } = solid.boundingBox();
    return { min: [...min], max: [...max], volume: solid.volume(), area: solid.surfaceArea() };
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
  constructor(list) {
    this.list = list;
    this.index = new BoxIndex(list.map((v) => ({ minX: v.x, minY: v.y, maxX: v.x, maxY: v.y })));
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
function sharesArea(build, index, list, shape) {
  for (const i of index.query(boxOfSection(shape))) {
    countSteps(list[i].numVert() + shape.numVert());
    if (build.keep(list[i].intersect(shape)).area() > 0)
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
      if (error instanceof build.m.ManifoldError)
        throw new RenderError("E_INPUT", `the solid operations failed: ${error.message}`);
      throw error;
    }
  } finally {
    build.free();
  }
}
function toCadMesh(out, colors, names, name) {
  const stride = out.numProp;
  const count = out.vertProperties.length / stride;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  for (let v = 0; v < count; v++) {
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

// node_modules/@danielsimonjr/sciengjs/dist/mesh/grow.js
function withRoom(data, used, extra) {
  if (used + extra <= data.length)
    return data;
  const next = new data.constructor(Math.max(used + extra, data.length * 2));
  next.set(data.subarray(0, used));
  return next;
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/threemf-model.js
var THREEMF_CORE_NAMESPACE = "http://schemas.microsoft.com/3dmanufacturing/core/2015/02";
var PRODUCTION_NAMESPACE = "http://schemas.microsoft.com/3dmanufacturing/production/2015/06";
var XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";
var UNIT_MM = { micron: 1e-3, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1e3 };
var OBJECT_TYPES = /* @__PURE__ */ new Set(["model", "solidsupport", "support", "surface", "other"]);
var DEFAULT_NAME = "model";
var FIRST_ROOM = 256;
var MAX_SHOWN = 100;
var MAX_3MF_COPIES = 65536;
var NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
var INDEX = /^\d+$/;
var COLOUR = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})(?:[0-9a-fA-F]{2})?$/;
var THREEMF_PROPERTY_WARNING = "the 3mf model has properties that are not base materials, or triangles with more than one property; the reader ignores them, and a triangle keeps the base material of its first property";
var IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
function compose(first, second) {
  const out = new Array(12);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 3; column++) {
      let sum = row === 3 ? second[9 + column] : 0;
      for (let k = 0; k < 3; k++)
        sum += first[3 * row + k] * second[3 * k + column];
      out[3 * row + column] = sum;
    }
  }
  return out;
}
function determinant(m) {
  return m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
}
function shown(text) {
  return JSON.stringify(text.length > MAX_SHOWN ? `${text.slice(0, MAX_SHOWN)}...` : text);
}
var capped = (value) => Math.min(value, Number.MAX_SAFE_INTEGER);
function read3mfModel(source, maxFacets, maxCopies = MAX_3MF_COPIES) {
  const maxVertices = 3 * maxFacets;
  const error = (code, offset, message) => {
    const position = xmlPosition(source, offset);
    return new RenderError(code, `line ${position.line}: ${message}`, position);
  };
  const fail2 = (offset, message) => error("E_INPUT", offset, message);
  const need = (element, name) => {
    const value = xmlAttribute(element, name);
    if (value === void 0)
      throw fail2(element.offset, `the ${element.local} of the 3mf model has no attribute ${name}`);
    return value;
  };
  const index = (element, name) => {
    const value = xmlAttribute(element, name);
    if (value === void 0)
      return void 0;
    const number = INDEX.test(value) ? Number(value) : NaN;
    if (!Number.isSafeInteger(number))
      throw fail2(element.offset, `the attribute ${name} of the ${element.local} of the 3mf model is ${shown(value)}; the value is a decimal index`);
    return number;
  };
  const needIndex = (element, name) => {
    need(element, name);
    return index(element, name);
  };
  const coordinate = (element, name) => {
    const value = need(element, name);
    const number = NUMBER.test(value) ? Number(value) : NaN;
    if (!Number.isFinite(Math.fround(number)))
      throw fail2(element.offset, `the attribute ${name} of the ${element.local} of the 3mf model is ${shown(value)}; the value is a finite number`);
    return number;
  };
  const transformOf = (element) => {
    const value = xmlAttribute(element, "transform");
    if (value === void 0)
      return IDENTITY;
    const words = value.trim().split(/ +/);
    const numbers = words.map((word) => NUMBER.test(word) ? Number(word) : NaN);
    if (numbers.length !== 12 || !numbers.every(Number.isFinite)) {
      throw fail2(element.offset, `the transform of the ${element.local} of the 3mf model is ${shown(value)}; a transform is 12 finite numbers`);
    }
    return numbers;
  };
  let vertices = new Float32Array(3 * FIRST_ROOM);
  let vertexCount = 0;
  let indices = new Uint32Array(3 * FIRST_ROOM);
  let properties = new Uint32Array(FIRST_ROOM);
  let triangleCount = 0;
  let firstUse = /* @__PURE__ */ new Map();
  let verticesClosed = false;
  let trianglesClosed = false;
  let allVertices = 0;
  let allTriangles = 0;
  const meshOf2 = /* @__PURE__ */ new Map();
  const propertyTable = [{ pid: void 0, index: void 0 }];
  const propertyNumber = /* @__PURE__ */ new Map();
  const foreign = /* @__PURE__ */ new Set();
  let ignoredProperty = false;
  const noteAttributes = (element) => {
    for (const attribute of element.attributes) {
      if (attribute.namespace !== "" && attribute.namespace !== XML_NAMESPACE)
        foreign.add(attribute.namespace);
    }
  };
  const inCore = (element, local) => element.local === local && element.namespace === THREEMF_CORE_NAMESPACE;
  const takeVertex = (element) => {
    if (allVertices >= maxVertices) {
      throw error("E_LIMIT", element.offset, `the 3mf model has more than ${maxVertices} vertices; the limit is three times the facet limit ${maxFacets}`);
    }
    vertices = withRoom(vertices, 3 * vertexCount, 3);
    vertices[3 * vertexCount] = coordinate(element, "x");
    vertices[3 * vertexCount + 1] = coordinate(element, "y");
    vertices[3 * vertexCount + 2] = coordinate(element, "z");
    vertexCount += 1;
    allVertices += 1;
  };
  const takeTriangle = (element) => {
    if (allTriangles >= maxFacets)
      throw error("E_LIMIT", element.offset, `the 3mf model has more than ${maxFacets} triangles; the limit is ${maxFacets}`);
    indices = withRoom(indices, 3 * triangleCount, 3);
    properties = withRoom(properties, triangleCount, 1);
    for (const [k, name] of ["v1", "v2", "v3"].entries()) {
      const vertex = needIndex(element, name);
      if (vertex >= vertexCount)
        throw fail2(element.offset, `the triangle of the 3mf model names the vertex ${vertex}; its mesh has ${vertexCount} vertices`);
      indices[3 * triangleCount + k] = vertex;
    }
    const pid = index(element, "pid");
    const p1 = index(element, "p1");
    const p2 = index(element, "p2");
    const p3 = index(element, "p3");
    if (p2 !== void 0 && p2 !== p1 || p3 !== void 0 && p3 !== p1)
      ignoredProperty = true;
    let number = 0;
    if (pid !== void 0 || p1 !== void 0) {
      const key = `${pid ?? ""}/${p1 ?? ""}`;
      const known = propertyNumber.get(key);
      if (known === void 0) {
        number = propertyTable.length;
        propertyNumber.set(key, number);
        propertyTable.push({ pid, index: p1 });
      } else
        number = known;
    }
    properties[triangleCount] = number;
    if (!firstUse.has(number))
      firstUse.set(number, element.offset);
    triangleCount += 1;
    allTriangles += 1;
  };
  const take = (element, parent) => {
    if (element.namespace !== THREEMF_CORE_NAMESPACE) {
      foreign.add(element.namespace);
      return true;
    }
    noteAttributes(element);
    switch (element.local) {
      case "vertex":
        if (!inCore(parent, "vertices"))
          return false;
        takeVertex(element);
        return true;
      case "triangle":
        if (!inCore(parent, "triangles"))
          return false;
        takeTriangle(element);
        return true;
      case "vertices":
        if (!inCore(parent, "mesh"))
          throw fail2(element.offset, "the vertices element of the 3mf model is not in a mesh");
        if (verticesClosed)
          throw fail2(element.offset, "a mesh of the 3mf model has two vertices elements");
        verticesClosed = true;
        return false;
      case "triangles":
        if (!inCore(parent, "mesh"))
          throw fail2(element.offset, "the triangles element of the 3mf model is not in a mesh");
        if (trianglesClosed)
          throw fail2(element.offset, "a mesh of the 3mf model has two triangles elements");
        trianglesClosed = true;
        return false;
      case "mesh":
        if (!inCore(parent, "object"))
          throw fail2(element.offset, "the mesh element of the 3mf model is not in an object");
        meshOf2.set(element, { positions: vertices.slice(0, 3 * vertexCount), indices: indices.slice(0, 3 * triangleCount), properties: properties.slice(0, triangleCount), firstUse });
        vertexCount = 0;
        triangleCount = 0;
        firstUse = /* @__PURE__ */ new Map();
        verticesClosed = false;
        trianglesClosed = false;
        return false;
      case "metadata":
      case "metadatagroup":
        return true;
      default:
        return false;
    }
  };
  const document = readXml(source, { take, skipBlankText: true });
  const root = document.root;
  if (!inCore(root, "model")) {
    throw fail2(root.offset, `the root of the 3mf model is ${shown(root.local)} in the namespace ${shown(root.namespace)}; the root is model in the namespace ${THREEMF_CORE_NAMESPACE}`);
  }
  noteAttributes(root);
  const unitName = xmlAttribute(root, "unit") ?? "millimeter";
  if (!Object.hasOwn(UNIT_MM, unitName)) {
    throw fail2(root.offset, `the 3mf model has the unit ${shown(unitName)}; a unit is micron, millimeter, centimeter, inch, foot or meter`);
  }
  const unit2 = UNIT_MM[unitName];
  const required = (xmlAttribute(root, "requiredextensions") ?? "").trim();
  if (required !== "")
    throw error("E_UNSUPPORTED", root.offset, `the 3mf model requires the extensions ${shown(required)}; the reader reads the core specification only`);
  const checkPath = (element) => {
    const path = xmlAttribute(element, "path", PRODUCTION_NAMESPACE);
    if (path !== void 0) {
      throw error("E_UNSUPPORTED", element.offset, `the ${element.local} of the 3mf model names an object in the part ${shown(path)}; the reader reads one model part only`);
    }
  };
  const bases = /* @__PURE__ */ new Map();
  const objects = /* @__PURE__ */ new Map();
  const defaultOf = /* @__PURE__ */ new Map();
  for (const resources of root.children.filter((child) => inCore(child, "resources"))) {
    for (const resource of resources.children) {
      if (inCore(resource, "basematerials")) {
        const list = [];
        for (const base of resource.children.filter((child) => inCore(child, "base"))) {
          const text = need(base, "displaycolor");
          const match = COLOUR.exec(text);
          if (match === null)
            throw fail2(base.offset, `the base of the 3mf model has the displaycolor ${shown(text)}; a colour is #RRGGBB or #RRGGBBAA`);
          const name = (xmlAttribute(base, "name") ?? "").slice(0, MESH_NAME_MAX);
          list.push({ color: [Number.parseInt(match[1], 16) / 255, Number.parseInt(match[2], 16) / 255, Number.parseInt(match[3], 16) / 255], name: name === "" ? void 0 : name });
        }
        bases.set(needIndex(resource, "id"), list);
      } else if (inCore(resource, "object")) {
        const id = needIndex(resource, "id");
        if (objects.has(id))
          throw fail2(resource.offset, `the 3mf model has two objects with the id ${id}`);
        const type = xmlAttribute(resource, "type") ?? "model";
        if (!OBJECT_TYPES.has(type))
          throw fail2(resource.offset, `the object ${id} of the 3mf model has the type ${shown(type)}; a type is model, solidsupport, support, surface or other`);
        const content = resource.children.filter((child) => inCore(child, "mesh") || inCore(child, "components"));
        if (content.length !== 1)
          throw fail2(resource.offset, `the object ${id} of the 3mf model has ${content.length} mesh or components elements; an object has one`);
        const components = [];
        if (content[0].local === "components") {
          for (const component of content[0].children.filter((child) => inCore(child, "component"))) {
            checkPath(component);
            components.push({ objectid: needIndex(component, "objectid"), transform: transformOf(component), element: component });
          }
        }
        const name = (xmlAttribute(resource, "name") ?? "").slice(0, MESH_NAME_MAX);
        const object = {
          id,
          name: name === "" ? DEFAULT_NAME : name,
          element: resource,
          mesh: meshOf2.get(content[0]),
          components,
          faces: [],
          state: 0,
          copies: 0,
          triangles: 0,
          vertices: 0,
          depth: 0
        };
        objects.set(id, object);
        defaultOf.set(object, { pid: index(resource, "pid"), index: index(resource, "pindex") });
      }
    }
  }
  for (const object of objects.values()) {
    const mesh = object.mesh;
    const fallback = defaultOf.get(object);
    const label = `the object ${object.id} of the 3mf model`;
    const baseOf = (property, offset, who) => {
      if (property.pid === void 0)
        return null;
      if (property.index === void 0)
        throw fail2(offset, `${who} has a pid and no property index`);
      const list = bases.get(property.pid);
      if (list === void 0) {
        ignoredProperty = true;
        return null;
      }
      if (property.index >= list.length)
        throw fail2(offset, `${who} names the property ${property.index} of the basematerials ${property.pid}, which has ${list.length}`);
      return list[property.index];
    };
    baseOf(fallback, object.element.offset, label);
    if (mesh === void 0)
      continue;
    const styleOf2 = /* @__PURE__ */ new Map();
    for (const [number, offset] of mesh.firstUse) {
      const property = propertyTable[number];
      styleOf2.set(number, baseOf({ pid: property.pid ?? fallback.pid, index: property.index ?? fallback.index }, offset, `a triangle of ${label}`));
    }
    let open;
    for (let t = 0; t < mesh.properties.length; t++) {
      const style = styleOf2.get(mesh.properties[t]);
      if (open !== void 0 && open.style === style) {
        open.face.last = t;
        continue;
      }
      const face = { first: t, last: t, color: style === null ? null : style.color };
      if (style?.name !== void 0)
        face.name = style.name;
      object.faces.push(face);
      open = { face, style };
    }
  }
  const measure = (start) => {
    if (start.state === 2)
      return;
    start.state = 1;
    const stack = [{ object: start, next: 0 }];
    while (stack.length > 0) {
      const frame = stack[stack.length - 1];
      const { object } = frame;
      const component = object.components[frame.next];
      if (component !== void 0) {
        frame.next += 1;
        const child = objects.get(component.objectid);
        if (child === void 0)
          throw fail2(component.element.offset, `the component of the 3mf model names the object ${component.objectid}; the model has no such object`);
        if (child.state === 1) {
          throw fail2(component.element.offset, `the component of the 3mf model names the object ${component.objectid}, which holds this component; the components make a cycle`);
        }
        if (child.state === 0) {
          child.state = 1;
          stack.push({ object: child, next: 0 });
        }
        continue;
      }
      object.copies = 1;
      object.triangles = object.mesh === void 0 ? 0 : object.mesh.indices.length / 3;
      object.vertices = object.mesh === void 0 ? 0 : object.mesh.positions.length / 3;
      object.depth = 1;
      for (const used of object.components) {
        const child = objects.get(used.objectid);
        object.copies = capped(object.copies + child.copies);
        object.triangles = capped(object.triangles + child.triangles);
        object.vertices = capped(object.vertices + child.vertices);
        object.depth = Math.max(object.depth, child.depth + 1);
      }
      if (object.depth > MAX_NESTING) {
        const position = xmlPosition(source, object.element.offset);
        throw nestingError("component tree of the 3mf model", position.line, position.column);
      }
      object.state = 2;
      stack.pop();
    }
  };
  for (const object of objects.values())
    measure(object);
  const build = root.children.find((child) => inCore(child, "build"));
  if (build === void 0)
    throw fail2(root.offset, "the 3mf model has no build element");
  const items = [];
  let copies = 0;
  let triangles = 0;
  let vertexSum = 0;
  for (const item of build.children.filter((child) => inCore(child, "item"))) {
    checkPath(item);
    const objectid = needIndex(item, "objectid");
    const object = objects.get(objectid);
    if (object === void 0)
      throw fail2(item.offset, `the item of the 3mf model names the object ${objectid}; the model has no such object`);
    items.push({ object, transform: transformOf(item) });
    copies = capped(copies + object.copies);
    triangles = capped(triangles + object.triangles);
    vertexSum = capped(vertexSum + object.vertices);
  }
  if (copies > maxCopies)
    throw new RenderError("E_LIMIT", `the build of the 3mf model gives more than ${maxCopies} copies of objects; the limit is ${maxCopies}`);
  if (triangles > maxFacets)
    throw new RenderError("E_LIMIT", `the build of the 3mf model has ${triangles} triangles; the limit is ${maxFacets}`);
  if (vertexSum > maxVertices) {
    throw new RenderError("E_LIMIT", `the build of the 3mf model has ${vertexSum} vertices; the limit is three times the facet limit ${maxFacets}`);
  }
  const meshes = [];
  const addMesh = (object, mesh, m) => {
    if (mesh.indices.length === 0)
      return;
    const from = mesh.positions;
    const positions = new Float32Array(from.length);
    let finite = true;
    for (let v = 0; v < from.length; v += 3) {
      const x = from[v];
      const y = from[v + 1];
      const z = from[v + 2];
      positions[v] = (x * m[0] + y * m[3] + z * m[6] + m[9]) * unit2;
      positions[v + 1] = (x * m[1] + y * m[4] + z * m[7] + m[10]) * unit2;
      positions[v + 2] = (x * m[2] + y * m[5] + z * m[8] + m[11]) * unit2;
      finite &&= Number.isFinite(positions[v]) && Number.isFinite(positions[v + 1]) && Number.isFinite(positions[v + 2]);
    }
    if (!finite) {
      throw new RenderError("E_INPUT", `the mesh ${shown(object.name)} of the 3mf model has a coordinate that is not a finite single-precision number after its transform and its unit`);
    }
    const copy = mesh.indices.slice();
    if (determinant(m) < 0) {
      for (let t = 0; t < copy.length; t += 3) {
        const second = copy[t + 1];
        copy[t + 1] = copy[t + 2];
        copy[t + 2] = second;
      }
    }
    meshes.push({ name: object.name, positions, normals: void 0, indices: copy, faces: object.faces.map((face) => ({ ...face })) });
  };
  for (const item of items) {
    const stack = [item];
    while (stack.length > 0) {
      const { object, transform } = stack.pop();
      if (object.mesh !== void 0)
        addMesh(object, object.mesh, transform);
      for (let k = object.components.length - 1; k >= 0; k--) {
        const component = object.components[k];
        stack.push({ object: objects.get(component.objectid), transform: compose(component.transform, transform) });
      }
    }
  }
  const warnings = [...document.warnings];
  for (const namespace of foreign) {
    warnings.push(`the 3mf model has elements or attributes of the namespace ${shown(namespace)}; the reader reads the core specification only and ignores them`);
  }
  if (ignoredProperty)
    warnings.push(THREEMF_PROPERTY_WARNING);
  return { meshes, warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/read-3mf.js
var THREEMF_LIMITS = { ...ZIP_LIMITS, maxModelBytes: 268435456, maxSmallPartBytes: 1048576, maxCopies: MAX_3MF_COPIES };
var CONTENT_TYPES_PART = "[Content_Types].xml";
var RELATIONSHIPS_PART = "_rels/.rels";
var DEFAULT_MODEL_PART = "3D/3dmodel.model";
var CONTENT_TYPES_NAMESPACE = "http://schemas.openxmlformats.org/package/2006/content-types";
var RELATIONSHIPS_NAMESPACE = "http://schemas.openxmlformats.org/package/2006/relationships";
var MODEL_RELATIONSHIP = "http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel";
var MODEL_CONTENT_TYPE = "application/vnd.ms-package.3dmanufacturing-3dmodel+xml";
var MAX_SHOWN2 = 100;
var THREEMF_FALLBACK_WARNING = `the 3mf file names no 3D model part in ${RELATIONSHIPS_PART}; the reader takes the part ${DEFAULT_MODEL_PART}`;
function shown2(text) {
  return JSON.stringify(text.length > MAX_SHOWN2 ? `${text.slice(0, MAX_SHOWN2)}...` : text);
}
var input = (message) => new RenderError("E_INPUT", message);
function read3mf(bytes, maxFacets, limits = THREEMF_LIMITS) {
  const directory = readZipDirectory(bytes, limits);
  const textOf = (name, maxBytes) => {
    const data = readZipEntry(bytes, directory, name, maxBytes);
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(data);
    } catch {
      throw input(`the part ${shown2(name)} of the 3mf file is not UTF-8 text`);
    }
  };
  const rootOf = (name, local, namespace) => {
    const text = textOf(name, limits.maxSmallPartBytes);
    let root;
    try {
      root = readXml(text).root;
    } catch (error) {
      if (error instanceof RenderError)
        throw new RenderError(error.code, `the part ${name} of the 3mf file: ${error.message}`);
      throw error;
    }
    if (root.local !== local || root.namespace !== namespace) {
      throw input(`the root of the part ${name} of the 3mf file is ${shown2(root.local)}; the root is ${local} of the package namespace`);
    }
    return root;
  };
  if (!directory.entries.has(CONTENT_TYPES_PART))
    throw input(`the 3mf file has no part ${CONTENT_TYPES_PART}; the file is not a 3MF package`);
  const warnings = [];
  let modelPart;
  if (directory.entries.has(RELATIONSHIPS_PART)) {
    const relationships = rootOf(RELATIONSHIPS_PART, "Relationships", RELATIONSHIPS_NAMESPACE);
    const relationship = relationships.children.find((child) => child.local === "Relationship" && child.namespace === RELATIONSHIPS_NAMESPACE && xmlAttribute(child, "Type") === MODEL_RELATIONSHIP);
    if (relationship !== void 0) {
      const where = `the 3D model relationship of the part ${RELATIONSHIPS_PART} of the 3mf file`;
      if (xmlAttribute(relationship, "TargetMode") === "External")
        throw input(`${where} has an external target; the reader reads no file outside the package`);
      const target = xmlAttribute(relationship, "Target");
      if (target === void 0)
        throw input(`${where} has no Target`);
      modelPart = target.startsWith("/") ? target.slice(1) : target;
      if (!directory.entries.has(modelPart))
        throw input(`the 3mf file has no part ${shown2(modelPart)}, which ${RELATIONSHIPS_PART} names as the 3D model part`);
    }
  }
  if (modelPart === void 0) {
    modelPart = DEFAULT_MODEL_PART;
    warnings.push(THREEMF_FALLBACK_WARNING);
    if (!directory.entries.has(modelPart))
      throw input(`the 3mf file has no part ${shown2(modelPart)}; the file has no 3D model part`);
  }
  const types = rootOf(CONTENT_TYPES_PART, "Types", CONTENT_TYPES_NAMESPACE).children.filter((child) => child.namespace === CONTENT_TYPES_NAMESPACE);
  const lastSegment = modelPart.slice(modelPart.lastIndexOf("/") + 1);
  const dot3 = lastSegment.lastIndexOf(".");
  const extension = dot3 < 0 ? void 0 : lastSegment.slice(dot3 + 1).toLowerCase();
  const override = types.find((child) => child.local === "Override" && xmlAttribute(child, "PartName") === `/${modelPart}`);
  const byDefault = types.find((child) => child.local === "Default" && extension !== void 0 && xmlAttribute(child, "Extension")?.toLowerCase() === extension);
  const declared = override ?? byDefault;
  const contentType = declared === void 0 ? void 0 : xmlAttribute(declared, "ContentType");
  if (contentType?.toLowerCase() !== MODEL_CONTENT_TYPE) {
    const found = contentType === void 0 ? "no content type" : `the content type ${shown2(contentType)}`;
    throw input(`the part ${shown2(modelPart)} of the 3mf file has ${found}; a 3D model part has ${MODEL_CONTENT_TYPE}`);
  }
  const model = read3mfModel(textOf(modelPart, limits.maxModelBytes), maxFacets, limits.maxCopies);
  return { meshes: model.meshes, warnings: [...warnings, ...model.warnings] };
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/read-glb.js
var MAGIC2 = 1179937895;
var VERSION2 = 2;
var CHUNK_JSON2 = 1313821514;
var CHUNK_BIN2 = 5130562;
var HEADER_BYTES = 12;
var CHUNK_HEADER_BYTES = 8;
var COMPONENT_FLOAT322 = 5126;
var INDEX_BYTES = { 5121: 1, 5123: 2, 5125: 4 };
var MODE_TRIANGLES2 = 4;
var MAX_STRIDE = 252;
var DEFAULT_NAME2 = "model";
var ASSET_VERSION = /^2\.\d+$/;
function fail(message) {
  throw new RenderError("E_INPUT", `the glb file ${message}`);
}
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function listOf(json, key) {
  const value = json[key];
  if (value === void 0)
    return [];
  if (!Array.isArray(value))
    fail(`has ${key} that is not a list`);
  value.forEach((entry, i) => {
    if (!isObject(entry))
      fail(`has an entry ${i} of ${key} that is not an object`);
  });
  return value;
}
function wholeNumber(value, what) {
  if (value === void 0)
    return 0;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    fail(`has a ${what} that is not a whole number from 0`);
  return value;
}
function indexOf(value, what, length) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value >= length) {
    fail(`names ${what} ${String(value)}, but it has ${length}`);
  }
  return value;
}
function indexList(value, what) {
  if (value === void 0)
    return [];
  if (!Array.isArray(value))
    fail(`has ${what} that is not a list`);
  return value;
}
function numbersOf(value, count, what, fallback) {
  if (value === void 0)
    return fallback;
  if (!Array.isArray(value) || value.length !== count || !value.every((v) => typeof v === "number" && Number.isFinite(v))) {
    fail(`has a ${what} that is not ${count} finite numbers`);
  }
  return value;
}
function nameOf(value) {
  return typeof value === "string" && value !== "" ? value.slice(0, MESH_NAME_MAX) : void 0;
}
function checkJsonNesting(bytes) {
  let depth = 0;
  let inString = false;
  for (let i = 0; i < bytes.byteLength; i++) {
    const byte = bytes[i];
    if (inString) {
      if (byte === 92)
        i++;
      else if (byte === 34)
        inString = false;
    } else if (byte === 34) {
      inString = true;
    } else if (byte === 91 || byte === 123) {
      depth++;
      if (depth > MAX_NESTING)
        throw nestingError("JSON chunk of the glb file");
    } else if (byte === 93 || byte === 125) {
      depth--;
    }
  }
}
function readContainer(bytes) {
  const total = bytes.byteLength;
  const firstChunk = HEADER_BYTES + CHUNK_HEADER_BYTES;
  if (total < firstChunk)
    fail(`has ${total} bytes; the header and the JSON chunk need ${firstChunk} bytes or more`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, total);
  if (view.getUint32(0, true) !== MAGIC2)
    fail('does not start with the magic "glTF"');
  const version = view.getUint32(4, true);
  if (version !== VERSION2)
    fail(`has the container version ${version}; the reader reads the version ${VERSION2}`);
  const length = view.getUint32(8, true);
  if (length !== total)
    fail(`says a length of ${length} bytes, but it has ${total} bytes`);
  if (view.getUint32(HEADER_BYTES + 4, true) !== CHUNK_JSON2)
    throw new RenderError("E_INPUT", "the first chunk of the glb file is not the JSON chunk");
  const jsonLength = view.getUint32(HEADER_BYTES, true);
  if (jsonLength > total - firstChunk) {
    throw new RenderError("E_INPUT", `the JSON chunk of the glb file says ${jsonLength} bytes, but ${total - firstChunk} bytes follow its header`);
  }
  const jsonBytes = bytes.subarray(firstChunk, firstChunk + jsonLength);
  checkJsonNesting(jsonBytes);
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(jsonBytes);
  } catch {
    throw new RenderError("E_INPUT", "the JSON chunk of the glb file is not valid UTF-8 text");
  }
  let json;
  try {
    json = JSON.parse(text);
  } catch (error) {
    throw new RenderError("E_INPUT", `the JSON chunk of the glb file is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!isObject(json))
    throw new RenderError("E_INPUT", "the JSON chunk of the glb file is not a JSON object");
  const second = firstChunk + jsonLength;
  if (second === total)
    return { json, bin: void 0 };
  const room = total - second;
  if (room < CHUNK_HEADER_BYTES) {
    throw new RenderError("E_INPUT", `the second chunk of the glb file has a header of ${room} bytes; a chunk header has ${CHUNK_HEADER_BYTES} bytes`);
  }
  const binLength = view.getUint32(second, true);
  if (binLength > room - CHUNK_HEADER_BYTES) {
    throw new RenderError("E_INPUT", `the second chunk of the glb file says ${binLength} bytes, but ${room - CHUNK_HEADER_BYTES} bytes follow its header`);
  }
  if (view.getUint32(second + 4, true) !== CHUNK_BIN2)
    return { json, bin: void 0 };
  const start = second + CHUNK_HEADER_BYTES;
  return { json, bin: bytes.subarray(start, start + binLength) };
}
function readDocument(json, bin) {
  const version = isObject(json.asset) ? json.asset.version : void 0;
  if (typeof version !== "string" || !ASSET_VERSION.test(version)) {
    fail(`has the asset version ${JSON.stringify(version)}; the reader reads the version ${VERSION2}`);
  }
  const required = json.extensionsRequired;
  if (required !== void 0) {
    if (!Array.isArray(required))
      fail("has extensionsRequired that is not a list");
    if (required.length > 0)
      fail(`needs the extension ${JSON.stringify(required[0])}; the reader reads no extension`);
  }
  const buffers = listOf(json, "buffers");
  buffers.forEach((buffer, i) => {
    if (Object.hasOwn(buffer, "uri"))
      fail(`has a uri in buffer ${i}; the reader reads the binary chunk only`);
  });
  if (buffers.length > 1)
    fail(`has ${buffers.length} buffers; the reader reads the one buffer of the binary chunk`);
  listOf(json, "images").forEach((image, i) => {
    if (Object.hasOwn(image, "uri"))
      fail(`has a uri in image ${i}; the reader reads no other file`);
  });
  let data = new DataView(new ArrayBuffer(0));
  if (buffers.length === 1) {
    if (bin === void 0)
      fail("has a buffer but no binary chunk");
    const byteLength = wholeNumber(buffers[0].byteLength, "byteLength of buffer 0");
    if (byteLength > bin.byteLength)
      fail(`has a buffer of ${byteLength} bytes, but its binary chunk has ${bin.byteLength} bytes`);
    data = new DataView(bin.buffer, bin.byteOffset, byteLength);
  }
  return {
    accessors: listOf(json, "accessors"),
    views: listOf(json, "bufferViews"),
    materials: listOf(json, "materials"),
    meshes: listOf(json, "meshes"),
    nodes: listOf(json, "nodes"),
    buffers: buffers.length,
    data
  };
}
function spanOf(doc, value, kind) {
  const i = indexOf(value, "accessor", doc.accessors.length);
  const accessor = doc.accessors[i];
  if (Object.hasOwn(accessor, "sparse"))
    fail(`has the sparse accessor ${i}; the reader reads no sparse accessor`);
  const { type, componentType } = accessor;
  const componentBytes = kind === "position" ? componentType === COMPONENT_FLOAT322 ? 4 : void 0 : INDEX_BYTES[componentType];
  if (componentBytes === void 0 || type !== (kind === "position" ? "VEC3" : "SCALAR")) {
    const rule = kind === "position" ? "POSITION is VEC3 of FLOAT" : "an index is SCALAR of an unsigned type";
    fail(`has accessor ${i} of the type ${JSON.stringify(type)} and the component type ${String(componentType)}; ${rule}`);
  }
  if (accessor.bufferView === void 0)
    fail(`has accessor ${i} with no buffer view`);
  const v = indexOf(accessor.bufferView, "buffer view", doc.views.length);
  const view = doc.views[v];
  indexOf(view.buffer, "buffer", doc.buffers);
  const viewOffset = wholeNumber(view.byteOffset, `byteOffset of buffer view ${v}`);
  const viewLength = wholeNumber(view.byteLength, `byteLength of buffer view ${v}`);
  if (viewOffset + viewLength > doc.data.byteLength) {
    fail(`has buffer view ${v} of ${viewLength} bytes at offset ${viewOffset}, but the buffer has ${doc.data.byteLength} bytes`);
  }
  const elementBytes = componentBytes * (kind === "position" ? 3 : 1);
  let stride = elementBytes;
  if (view.byteStride !== void 0) {
    const given = view.byteStride;
    if (typeof given !== "number" || !Number.isInteger(given) || given % 4 !== 0 || given < elementBytes || given > MAX_STRIDE) {
      fail(`has a byteStride of buffer view ${v} that is not a multiple of 4 from ${elementBytes} to ${MAX_STRIDE}`);
    }
    stride = given;
  }
  const offset = wholeNumber(accessor.byteOffset, `byteOffset of accessor ${i}`);
  const count = wholeNumber(accessor.count, `count of accessor ${i}`);
  if (count === 0)
    fail(`has accessor ${i} with a count of 0`);
  const needed = (count - 1) * stride + elementBytes;
  if (offset + needed > viewLength)
    fail(`has accessor ${i} that needs ${needed} bytes at offset ${offset}, but its buffer view has ${viewLength} bytes`);
  return { accessor: i, at: viewOffset + offset, stride, count, componentBytes };
}
function styleOf(doc, value) {
  if (value === void 0)
    return { color: null, name: void 0 };
  const m = indexOf(value, "material", doc.materials.length);
  const material = doc.materials[m];
  const pbr = material.pbrMetallicRoughness ?? {};
  if (!isObject(pbr))
    fail(`has a pbrMetallicRoughness of material ${m} that is not an object`);
  const factor = pbr.baseColorFactor ?? [1, 1, 1, 1];
  if (!Array.isArray(factor) || factor.length !== 4 || !factor.every((c) => typeof c === "number" && c >= 0 && c <= 1)) {
    fail(`has a baseColorFactor of material ${m} that is not four numbers from 0 to 1`);
  }
  return { color: [factor[0], factor[1], factor[2]], name: nameOf(material.name) };
}
function meshInfoOf(doc, m) {
  const mesh = doc.meshes[m];
  const list = mesh.primitives;
  if (!Array.isArray(list) || list.length === 0)
    fail(`has mesh ${m} with no primitive`);
  const info = { name: nameOf(mesh.name), primitives: [], vertices: 0, triangles: 0 };
  for (const primitive of list) {
    if (!isObject(primitive) || !isObject(primitive.attributes))
      fail(`has a primitive of mesh ${m} with no attributes`);
    const mode = primitive.mode ?? MODE_TRIANGLES2;
    if (mode !== MODE_TRIANGLES2)
      fail(`has a primitive of mesh ${m} with the mode ${JSON.stringify(mode)}; the reader reads the mode ${MODE_TRIANGLES2} (triangles)`);
    const positions = spanOf(doc, primitive.attributes.POSITION, "position");
    const indices = primitive.indices === void 0 ? void 0 : spanOf(doc, primitive.indices, "index");
    const corners = indices === void 0 ? positions.count : indices.count;
    if (corners % 3 !== 0)
      fail(`has a primitive of mesh ${m} with ${corners} indices; a triangle takes 3`);
    info.primitives.push({ positions, indices, triangles: corners / 3, ...styleOf(doc, primitive.material) });
    info.vertices += positions.count;
    info.triangles += corners / 3;
  }
  return info;
}
var IDENTITY2 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const out = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 3; r++) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + (c === 3 ? a[12 + r] : 0);
    }
  }
  return out;
}
function localMatrix(node, n) {
  if (node.matrix !== void 0)
    return numbersOf(node.matrix, 16, `matrix of node ${n}`, IDENTITY2);
  const t = numbersOf(node.translation, 3, `translation of node ${n}`, [0, 0, 0]);
  const [x, y, z, w] = numbersOf(node.rotation, 4, `rotation of node ${n}`, [0, 0, 0, 1]);
  const s = numbersOf(node.scale, 3, `scale of node ${n}`, [1, 1, 1]);
  const rows = [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]
  ];
  const out = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, t[0], t[1], t[2], 1];
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 3; r++)
      out[c * 4 + r] = rows[r][c] * s[c];
  }
  return out;
}
function determinant2(m) {
  return m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);
}
function instancesOf(json, doc, maxFacets) {
  const scenes = listOf(json, "scenes");
  if (scenes.length === 0)
    fail("has no scene");
  const s = json.scene === void 0 ? 0 : indexOf(json.scene, "scene", scenes.length);
  const roots = indexList(scenes[s].nodes, `nodes of scene ${s}`);
  const stack = [];
  for (let i = roots.length - 1; i >= 0; i--)
    stack.push({ node: roots[i], parent: IDENTITY2, depth: 1 });
  const seen = new Uint8Array(doc.nodes.length);
  const infos = /* @__PURE__ */ new Map();
  const instances = [];
  let triangles = 0;
  let vertices = 0;
  for (let top = stack.pop(); top !== void 0; top = stack.pop()) {
    const n = indexOf(top.node, "node", doc.nodes.length);
    if (seen[n] === 1)
      fail(`has node ${n} two times in the node tree`);
    seen[n] = 1;
    if (top.depth > MAX_NESTING)
      throw nestingError("node tree of the glb file");
    const node = doc.nodes[n];
    const matrix = multiply(top.parent, localMatrix(node, n));
    if (node.mesh !== void 0) {
      const m = indexOf(node.mesh, "mesh", doc.meshes.length);
      let info = infos.get(m);
      if (info === void 0)
        infos.set(m, info = meshInfoOf(doc, m));
      triangles += info.triangles;
      vertices += info.vertices;
      if (triangles > maxFacets)
        throw new RenderError("E_LIMIT", `the glb file has more than ${maxFacets} triangles; the limit is ${maxFacets}`);
      if (vertices > 3 * maxFacets) {
        throw new RenderError("E_LIMIT", `the glb file has more than ${3 * maxFacets} vertices; the limit is three for each of ${maxFacets} triangles`);
      }
      instances.push({ name: nameOf(node.name) ?? info.name ?? DEFAULT_NAME2, info, matrix });
    }
    const children = indexList(node.children, `children of node ${n}`);
    for (let i = children.length - 1; i >= 0; i--)
      stack.push({ node: children[i], parent: matrix, depth: top.depth + 1 });
  }
  return instances;
}
function readIndex(data, at, bytes) {
  return bytes === 1 ? data.getUint8(at) : bytes === 2 ? data.getUint16(at, true) : data.getUint32(at, true);
}
function buildMesh(doc, { name, info, matrix: m }) {
  const positions = new Float32Array(info.vertices * 3);
  const indices = new Uint32Array(info.triangles * 3);
  const faces = [];
  const mirrored = determinant2(m) < 0;
  let vertexBase = 0;
  let corner = 0;
  for (const primitive of info.primitives) {
    const span = primitive.positions;
    for (let v = 0; v < span.count; v++) {
      const at = span.at + v * span.stride;
      const source = [doc.data.getFloat32(at, true), doc.data.getFloat32(at + 4, true), doc.data.getFloat32(at + 8, true)];
      const bad = source.find((value) => !Number.isFinite(value));
      for (let r = 0; r < 3; r++) {
        const value = bad ?? Math.fround(m[r] * source[0] + m[4 + r] * source[1] + m[8 + r] * source[2] + m[12 + r]);
        if (!Number.isFinite(value)) {
          fail(`gives the coordinate ${value} to vertex ${vertexBase + v} of mesh ${JSON.stringify(name)}; a coordinate is a finite single-precision number`);
        }
        positions[(vertexBase + v) * 3 + r] = value;
      }
    }
    const first = corner / 3;
    const order = primitive.indices;
    for (let i = 0; i < primitive.triangles * 3; i++) {
      const value = order === void 0 ? i : readIndex(doc.data, order.at + i * order.stride, order.componentBytes);
      if (order !== void 0 && value >= span.count) {
        fail(`has the index ${value} at place ${i} of accessor ${order.accessor}, but the primitive has ${span.count} vertices`);
      }
      const place = mirrored && i % 3 !== 0 ? i + (i % 3 === 1 ? 1 : -1) : i;
      indices[corner + place] = vertexBase + value;
    }
    corner += primitive.triangles * 3;
    faces.push({ first, last: corner / 3 - 1, color: primitive.color, ...primitive.name === void 0 ? {} : { name: primitive.name } });
    vertexBase += span.count;
  }
  return { name, positions, normals: void 0, indices, faces };
}
function readGlb(bytes, maxFacets) {
  const { json, bin } = readContainer(bytes);
  const doc = readDocument(json, bin);
  return instancesOf(json, doc, maxFacets).map((instance) => buildMesh(doc, instance));
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/read-obj.js
var MAX_OBJ_STATEMENT = 65536;
var DEFAULT_NAME3 = "model";
var MAX_SHOWN3 = 40;
var FIRST_ROOM2 = 256;
var CR = 13;
var BACKSLASH = 92;
var NUMBER2 = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
var REFERENCE = /^(-?\d+)(?:\/-?\d+|\/(?:-?\d+)?\/-?\d+)?$/;
var SILENT = /* @__PURE__ */ new Set(["vt", "vn", "vp", "s"]);
var MATERIAL = /* @__PURE__ */ new Set(["mtllib", "usemtl"]);
var LINES = /* @__PURE__ */ new Set(["l", "p"]);
var SKIPPED = /* @__PURE__ */ new Set([
  "cstype",
  "deg",
  "bmat",
  "step",
  "curv",
  "curv2",
  "surf",
  "parm",
  "trim",
  "hole",
  "scrv",
  "sp",
  "end",
  "con",
  "mg",
  "bevel",
  "c_interp",
  "d_interp",
  "lod",
  "maplib",
  "usemap",
  "shadow_obj",
  "trace_obj",
  "ctech",
  "stech"
]);
var OBJ_FAN_WARNING = "the obj file has faces with more than 3 vertices; each one became a fan of triangles, which is correct for a convex face only";
var OBJ_MATERIAL_WARNING = "the obj file names a material (mtllib or usemtl); the reader reads no material file, so the model has no colour";
var OBJ_LINES_WARNING = "the obj file has lines or points (l or p); the reader reads faces only";
function shown3(word) {
  return JSON.stringify(word.length > MAX_SHOWN3 ? `${word.slice(0, MAX_SHOWN3)}...` : word);
}
function numberWord(word, line) {
  const value = NUMBER2.test(word) ? Number(word) : NaN;
  if (!Number.isFinite(Math.fround(value)))
    throw inputError(line, `the obj file has ${shown3(word)} where a finite number must be`);
  return value;
}
function readObj(source, maxFacets) {
  const maxVertices = 3 * maxFacets;
  let vertices = new Float32Array(3 * FIRST_ROOM2);
  let vertexCount = 0;
  let localOf = new Uint32Array(FIRST_ROOM2);
  let stampOf = new Uint32Array(FIRST_ROOM2);
  let stamp = 1;
  let name = DEFAULT_NAME3;
  let positions = new Float32Array(3 * FIRST_ROOM2);
  let positionCount = 0;
  let indices = new Uint32Array(3 * FIRST_ROOM2);
  let indexCount = 0;
  const meshes = [];
  let triangles = 0;
  let fan = false;
  let material = false;
  let lines = false;
  let skipped;
  const closeMesh = () => {
    if (indexCount > 0) {
      meshes.push({
        name,
        positions: positions.slice(0, 3 * positionCount),
        normals: void 0,
        indices: indices.slice(0, indexCount),
        faces: [{ first: 0, last: indexCount / 3 - 1, color: null }]
      });
    }
    positionCount = 0;
    indexCount = 0;
    stamp += 1;
  };
  const addVertex2 = (words, line2) => {
    if (words.length < 4)
      throw inputError(line2, `the vertex has ${words.length - 1} coordinates; a vertex has x, y and z`);
    if (vertexCount >= maxVertices) {
      throw new RenderError("E_LIMIT", `line ${line2}: the obj file has more than ${maxVertices} vertices; the limit is three times the facet limit ${maxFacets}`, { line: line2 });
    }
    vertices = withRoom(vertices, 3 * vertexCount, 3);
    localOf = withRoom(localOf, vertexCount, 1);
    stampOf = withRoom(stampOf, vertexCount, 1);
    for (let k = 0; k < 3; k++)
      vertices[3 * vertexCount + k] = numberWord(words[k + 1], line2);
    vertexCount += 1;
  };
  const localIndex = (word, line2) => {
    const match = REFERENCE.exec(word);
    if (match === null)
      throw inputError(line2, `the face has ${shown3(word)} where a vertex reference must be; a reference is i, i/t, i//n or i/t/n`);
    const written = Number(match[1]);
    const index = written < 0 ? vertexCount + written : written - 1;
    if (index < 0 || index >= vertexCount) {
      throw inputError(line2, `the face names the vertex ${shown3(match[1])}; the file has ${vertexCount} vertices before this line, and an index starts at 1`);
    }
    if (stampOf[index] !== stamp) {
      stampOf[index] = stamp;
      localOf[index] = positionCount;
      positions = withRoom(positions, 3 * positionCount, 3);
      for (let k = 0; k < 3; k++)
        positions[3 * positionCount + k] = vertices[3 * index + k];
      positionCount += 1;
    }
    return localOf[index];
  };
  const addFace = (words, line2) => {
    const corners = words.length - 1;
    if (corners < 3)
      throw inputError(line2, `the face has ${corners} vertices; a face has 3 or more`);
    if (triangles + corners - 2 > maxFacets) {
      throw new RenderError("E_LIMIT", `line ${line2}: the obj file has more than ${maxFacets} triangles; the limit is ${maxFacets}`, { line: line2 });
    }
    if (corners > 3)
      fan = true;
    const first = localIndex(words[1], line2);
    let previous = localIndex(words[2], line2);
    indices = withRoom(indices, indexCount, 3 * (corners - 2));
    for (let k = 3; k <= corners; k++) {
      const next = localIndex(words[k], line2);
      indices[indexCount] = first;
      indices[indexCount + 1] = previous;
      indices[indexCount + 2] = next;
      indexCount += 3;
      previous = next;
    }
    triangles += corners - 2;
  };
  const statement = (text, line2) => {
    const trimmed = text.trim();
    if (trimmed === "" || trimmed.startsWith("#"))
      return;
    const words = trimmed.split(/[ \t]+/);
    const key = words[0];
    if (key === "v")
      addVertex2(words, line2);
    else if (key === "f")
      addFace(words, line2);
    else if (key === "o" || key === "g") {
      closeMesh();
      const given = trimmed.slice(1).trim().slice(0, MESH_NAME_MAX);
      name = given === "" ? DEFAULT_NAME3 : given;
    } else if (SILENT.has(key))
      return;
    else if (MATERIAL.has(key))
      material = true;
    else if (LINES.has(key))
      lines = true;
    else if (SKIPPED.has(key))
      skipped ??= { word: key, line: line2 };
    else
      throw inputError(line2, `the obj file has the statement ${shown3(key)}, which the reader does not know`);
  };
  const end = source.length;
  let at = 0;
  let line = 0;
  while (at < end) {
    const first = line + 1;
    let text = "";
    for (; ; ) {
      const feed = source.indexOf("\n", at);
      const stop = feed < 0 ? end : feed;
      line += 1;
      let to = stop;
      if (source.charCodeAt(to - 1) === CR)
        to -= 1;
      const joined = source.charCodeAt(to - 1) === BACKSLASH;
      if (joined)
        to -= 1;
      if (text.length + (to - at) > MAX_OBJ_STATEMENT) {
        throw new RenderError("E_LIMIT", `line ${first}: a statement of the obj file is longer than ${MAX_OBJ_STATEMENT} characters`, { line: first });
      }
      text += source.slice(at, to);
      at = stop + 1;
      if (!joined || at >= end)
        break;
      text += " ";
    }
    statement(text, first);
  }
  closeMesh();
  const warnings = [];
  if (fan)
    warnings.push(OBJ_FAN_WARNING);
  if (material)
    warnings.push(OBJ_MATERIAL_WARNING);
  if (lines)
    warnings.push(OBJ_LINES_WARNING);
  if (skipped !== void 0) {
    warnings.push(`the obj file has statements of free-form geometry or of display, first ${skipped.word} on line ${skipped.line}; the reader skips them`);
  }
  return { meshes, warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/read-stl.js
var HEADER_BYTES2 = 80;
var FIRST_FACET = HEADER_BYTES2 + 4;
var FACET_BYTES = 50;
var NORMAL_BYTES = 12;
var MIN_ASCII_FACET_BYTES = 80;
var MAX_WORD_BYTES = 64;
var DEFAULT_NAME4 = "model";
var LF = 10;
var NUMBER3 = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function isBlank(byte) {
  return byte === 32 || byte >= 9 && byte <= 13;
}
function binaryFacetCount(bytes) {
  if (bytes.byteLength < FIRST_FACET)
    return void 0;
  const count = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(HEADER_BYTES2, true);
  return FIRST_FACET + FACET_BYTES * count === bytes.byteLength ? count : void 0;
}
function startsWithSolid(bytes) {
  let at = 0;
  while (at < bytes.byteLength && isBlank(bytes[at]))
    at++;
  const word = "solid";
  for (let i = 0; i < word.length; i++) {
    if (((bytes[at + i] ?? 0) | 32) !== word.charCodeAt(i))
      return false;
  }
  const after = at + word.length;
  return after >= bytes.byteLength || isBlank(bytes[after]);
}
function ownIndices(facets) {
  const indices = new Uint32Array(facets * 3);
  for (let i = 0; i < indices.length; i++)
    indices[i] = i;
  return indices;
}
function meshOf(name, positions) {
  const facets = positions.length / 9;
  return { name, positions, normals: void 0, indices: ownIndices(facets), faces: [{ first: 0, last: facets - 1, color: null }] };
}
function facetLimit(found, maxFacets, line) {
  return new RenderError("E_LIMIT", `the stl file has ${found} facets; the limit is ${maxFacets}`, line === void 0 ? {} : { line });
}
function readBinary(bytes, count, maxFacets) {
  if (count > maxFacets)
    throw facetLimit(String(count), maxFacets);
  if (count === 0)
    return [];
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const positions = new Float32Array(count * 9);
  for (let facet = 0; facet < count; facet++) {
    const from = FIRST_FACET + FACET_BYTES * facet + NORMAL_BYTES;
    for (let k = 0; k < 9; k++) {
      const value = view.getFloat32(from + 4 * k, true);
      if (!Number.isFinite(value)) {
        throw new RenderError("E_INPUT", `facet ${facet + 1} of the stl file has the coordinate ${value}; a coordinate is a finite number`);
      }
      positions[facet * 9 + k] = value;
    }
  }
  return [meshOf(DEFAULT_NAME4, positions)];
}
function nextWord(scan) {
  const { bytes } = scan;
  while (scan.at < bytes.byteLength && isBlank(bytes[scan.at])) {
    if (bytes[scan.at] === LF)
      scan.line++;
    scan.at++;
  }
  if (scan.at >= bytes.byteLength)
    return void 0;
  scan.wordLine = scan.line;
  let word = "";
  while (scan.at < bytes.byteLength && !isBlank(bytes[scan.at])) {
    if (word.length === MAX_WORD_BYTES)
      throw inputError(scan.line, `a word of the stl file is longer than ${MAX_WORD_BYTES} characters`);
    word += String.fromCharCode(bytes[scan.at]);
    scan.at++;
  }
  return word;
}
function needWord(scan, expected) {
  const word = nextWord(scan);
  if (word === void 0)
    throw inputError(scan.line, `the stl file ends where ${expected} must be`);
  return word;
}
function keyWord(scan, expected) {
  const word = needWord(scan, `"${expected}"`);
  if (word.toLowerCase() !== expected)
    throw inputError(scan.wordLine, `the stl file has "${word}" where "${expected}" must be`);
}
function numberWord2(scan) {
  const word = needWord(scan, "a number");
  const value = NUMBER3.test(word) ? Number(word) : NaN;
  if (!Number.isFinite(Math.fround(value))) {
    throw inputError(scan.wordLine, `the stl file has "${word}" where a finite number must be`);
  }
  return value;
}
function restOfLine(scan) {
  const from = scan.at;
  while (scan.at < scan.bytes.byteLength && scan.bytes[scan.at] !== LF)
    scan.at++;
  return new TextDecoder().decode(scan.bytes.subarray(from, scan.at)).trim().slice(0, MESH_NAME_MAX);
}
function readAscii(bytes, maxFacets) {
  const scan = { bytes, at: 0, line: 1, wordLine: 1 };
  const positions = new Float32Array(Math.min(maxFacets, Math.floor(bytes.byteLength / MIN_ASCII_FACET_BYTES)) * 9);
  const meshes = [];
  let facets = 0;
  let word = nextWord(scan);
  while (word !== void 0) {
    if (word.toLowerCase() !== "solid")
      throw inputError(scan.wordLine, `the stl file has "${word}" where "solid" must be`);
    const name = restOfLine(scan);
    const first = facets;
    for (; ; ) {
      const next = needWord(scan, `"facet" or "endsolid"`).toLowerCase();
      if (next === "endsolid")
        break;
      if (next !== "facet")
        throw inputError(scan.wordLine, `the stl file has "${next}" where "facet" or "endsolid" must be`);
      if (facets >= maxFacets)
        throw facetLimit(`more than ${maxFacets}`, maxFacets, scan.wordLine);
      keyWord(scan, "normal");
      for (let k = 0; k < 3; k++)
        numberWord2(scan);
      keyWord(scan, "outer");
      keyWord(scan, "loop");
      for (let vertex = 0; vertex < 3; vertex++) {
        keyWord(scan, "vertex");
        for (let k = 0; k < 3; k++)
          positions[facets * 9 + vertex * 3 + k] = numberWord2(scan);
      }
      keyWord(scan, "endloop");
      keyWord(scan, "endfacet");
      facets++;
    }
    restOfLine(scan);
    if (facets > first)
      meshes.push(meshOf(name === "" ? DEFAULT_NAME4 : name, positions.slice(first * 9, facets * 9)));
    word = nextWord(scan);
  }
  return meshes;
}
function readStl(bytes, maxFacets) {
  const count = binaryFacetCount(bytes);
  if (count !== void 0)
    return readBinary(bytes, count, maxFacets);
  if (startsWithSolid(bytes))
    return readAscii(bytes, maxFacets);
  if (bytes.byteLength < FIRST_FACET) {
    throw new RenderError("E_INPUT", `the stl file has ${bytes.byteLength} bytes; a binary file has ${FIRST_FACET} bytes or more, and an ASCII file starts with "solid"`);
  }
  const claimed = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(HEADER_BYTES2, true);
  throw new RenderError("E_INPUT", `the stl file has ${bytes.byteLength} bytes, but a binary file of its ${claimed} facets has ${FIRST_FACET + FACET_BYTES * claimed} bytes; an ASCII file starts with "solid"`);
}

// node_modules/@danielsimonjr/sciengjs/dist/molecule/shapes.js
var DETAIL_LEVELS = [
  { sphere: 320, cylinder: 32 },
  { sphere: 80, cylinder: 16 },
  { sphere: 20, cylinder: 12 },
  { sphere: 8, cylinder: 6 }
];
var PHI = (1 + Math.sqrt(5)) / 2;
var ICOSAHEDRON = {
  vertices: [-1, PHI, 0, 1, PHI, 0, -1, -PHI, 0, 1, -PHI, 0, 0, -1, PHI, 0, 1, PHI, 0, -1, -PHI, 0, 1, -PHI, PHI, 0, -1, PHI, 0, 1, -PHI, 0, -1, -PHI, 0, 1],
  faces: [
    0,
    11,
    5,
    0,
    5,
    1,
    0,
    1,
    7,
    0,
    7,
    10,
    0,
    10,
    11,
    1,
    5,
    9,
    5,
    11,
    4,
    11,
    10,
    2,
    10,
    7,
    6,
    7,
    1,
    8,
    3,
    9,
    4,
    3,
    4,
    2,
    3,
    2,
    6,
    3,
    6,
    8,
    3,
    8,
    9,
    4,
    9,
    5,
    2,
    4,
    11,
    6,
    2,
    10,
    8,
    6,
    7,
    9,
    8,
    1
  ]
};
var OCTAHEDRON = {
  vertices: [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1],
  faces: [0, 2, 4, 2, 1, 4, 1, 3, 4, 3, 0, 4, 2, 0, 5, 1, 2, 5, 3, 1, 5, 0, 3, 5]
};
var SPHERE_RECIPES = [
  { base: ICOSAHEDRON, divisions: 2 },
  { base: ICOSAHEDRON, divisions: 1 },
  { base: ICOSAHEDRON, divisions: 0 },
  { base: OCTAHEDRON, divisions: 0 }
];
var CYLINDER_SIDES = [16, 8, 6, 3];
function addVertex(vertices, x, y, z) {
  const length = Math.hypot(x, y, z);
  vertices.push(x / length, y / length, z / length);
  return vertices.length / 3 - 1;
}
function unitSphere(level) {
  const recipe = SPHERE_RECIPES[level];
  const vertices = [];
  for (let i = 0; i < recipe.base.vertices.length; i += 3)
    addVertex(vertices, recipe.base.vertices[i], recipe.base.vertices[i + 1], recipe.base.vertices[i + 2]);
  let faces = [...recipe.base.faces];
  for (let division = 0; division < recipe.divisions; division++) {
    const middles = /* @__PURE__ */ new Map();
    const middle = (a, b) => {
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      let at = middles.get(key);
      if (at === void 0) {
        at = addVertex(vertices, vertices[3 * a] + vertices[3 * b], vertices[3 * a + 1] + vertices[3 * b + 1], vertices[3 * a + 2] + vertices[3 * b + 2]);
        middles.set(key, at);
      }
      return at;
    };
    const next = [];
    for (let t = 0; t < faces.length; t += 3) {
      const a = faces[t];
      const b = faces[t + 1];
      const c = faces[t + 2];
      const ab = middle(a, b);
      const bc = middle(b, c);
      const ca = middle(c, a);
      next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    faces = next;
  }
  return { positions: Float64Array.from(vertices), indices: Uint32Array.from(faces) };
}
function unitCylinder(level) {
  const sides = CYLINDER_SIDES[level];
  const positions = new Float64Array(6 * sides);
  const indices = new Uint32Array(6 * sides);
  for (let k = 0; k < sides; k++) {
    const angle = 2 * Math.PI * k / sides;
    const x = k === 0 ? 1 : Math.cos(angle);
    const y = k === 0 ? 0 : Math.sin(angle);
    positions.set([x, y, 0], 3 * k);
    positions.set([x, y, 1], 3 * (sides + k));
    const after = (k + 1) % sides;
    indices.set([k, after, sides + k, after, sides + after, sides + k], 6 * k);
  }
  return { positions, indices };
}

// node_modules/@danielsimonjr/sciengjs/dist/molecule/build.js
var DETAIL_BUDGET = 4e5;
var AUTO_STICK_ATOMS = 2e3;
var BALL_FACTOR = 0.25;
var BALL_BOND_RADIUS = 0.1;
var STICK_RADIUS = 0.15;
var CELL_EDGE_RADIUS = 0.04;
var CELL_COLOR = [0.35, 0.35, 0.35];
var WATER = "HOH";
function readMoleculeOptions(type, options) {
  const out = { hydrogens: true, water: false };
  for (const [key, value] of Object.entries(options)) {
    if (key === "style") {
      if (value === void 0)
        continue;
      if (!MOLECULE_STYLES.includes(value))
        throw new RenderError("E_INPUT", "option style must be ball-stick, spacefill or stick");
      out.style = value;
    } else if (key === "hydrogens" || key === "water" && type === "pdb") {
      if (value === void 0)
        continue;
      if (typeof value !== "boolean")
        throw new RenderError("E_INPUT", `option ${key} must be true or false`);
      out[key] = value;
    } else {
      throw new RenderError("E_INPUT", `${type} takes no option ${key}`);
    }
  }
  return out;
}
function chooseDetail(spheres, cylinders, maxFacets) {
  const coarsest = DETAIL_LEVELS.length - 1;
  for (let level = 0; level <= coarsest; level++) {
    const triangles = spheres * DETAIL_LEVELS[level].sphere + cylinders * DETAIL_LEVELS[level].cylinder;
    if (triangles <= maxFacets && (triangles <= DETAIL_BUDGET || level === coarsest))
      return level;
    if (level === coarsest) {
      throw new RenderError("E_LIMIT", `the molecule mesh needs ${triangles} triangles at the coarsest detail; the limit maxCadFacets is ${maxFacets}`);
    }
  }
  return coarsest;
}
function putSphere(out, shape, centre, radius) {
  const base = out.vertex;
  for (let i = 0; i < shape.positions.length; i += 3) {
    out.positions[3 * out.vertex] = centre[0] + radius * shape.positions[i];
    out.positions[3 * out.vertex + 1] = centre[1] + radius * shape.positions[i + 1];
    out.positions[3 * out.vertex + 2] = centre[2] + radius * shape.positions[i + 2];
    out.vertex += 1;
  }
  for (let i = 0; i < shape.indices.length; i++)
    out.indices[out.index++] = base + shape.indices[i];
}
function putCylinder(out, shape, from, to, radius) {
  let wx = to[0] - from[0];
  let wy = to[1] - from[1];
  let wz = to[2] - from[2];
  const length = Math.hypot(wx, wy, wz);
  if (length > 1e-9) {
    wx /= length;
    wy /= length;
    wz /= length;
  } else {
    wx = 0;
    wy = 0;
    wz = 1;
  }
  const helper = Math.abs(wx) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  let ux = helper[1] * wz - helper[2] * wy;
  let uy = helper[2] * wx - helper[0] * wz;
  let uz = helper[0] * wy - helper[1] * wx;
  const side = Math.hypot(ux, uy, uz);
  ux /= side;
  uy /= side;
  uz /= side;
  const vx = wy * uz - wz * uy;
  const vy = wz * ux - wx * uz;
  const vz = wx * uy - wy * ux;
  const base = out.vertex;
  for (let i = 0; i < shape.positions.length; i += 3) {
    const x = radius * shape.positions[i];
    const y = radius * shape.positions[i + 1];
    const z = length * shape.positions[i + 2];
    out.positions[3 * out.vertex] = from[0] + x * ux + y * vx + z * wx;
    out.positions[3 * out.vertex + 1] = from[1] + x * uy + y * vy + z * wy;
    out.positions[3 * out.vertex + 2] = from[2] + x * uz + y * vz + z * wz;
    out.vertex += 1;
  }
  for (let i = 0; i < shape.indices.length; i++)
    out.indices[out.index++] = base + shape.indices[i];
}
function cellEdges(vectors) {
  const corner = (i, j, k) => [
    i * vectors[0][0] + j * vectors[1][0] + k * vectors[2][0],
    i * vectors[0][1] + j * vectors[1][1] + k * vectors[2][1],
    i * vectors[0][2] + j * vectors[1][2] + k * vectors[2][2]
  ];
  const edges = [];
  for (const p of [0, 1]) {
    for (const q of [0, 1]) {
      edges.push([corner(0, p, q), corner(1, p, q)], [corner(p, 0, q), corner(p, 1, q)], [corner(p, q, 0), corner(p, q, 1)]);
    }
  }
  return edges;
}
function buildMoleculeMesh(molecule, bonds, options, maxFacets) {
  const atoms = molecule.atoms;
  const shown4 = new Uint8Array(atoms.length);
  let spheres = 0;
  for (let i = 0; i < atoms.length; i++) {
    const atom = atoms[i];
    if (!options.hydrogens && atom.element === "H" || !options.water && atom.residue === WATER)
      continue;
    shown4[i] = 1;
    spheres += 1;
  }
  if (spheres === 0)
    throw new RenderError("E_INPUT", `the ${molecule.type} source has no atom to draw with these options`);
  const warnings = [];
  let style = options.style;
  if (style === void 0) {
    style = spheres > AUTO_STICK_ATOMS ? "stick" : "ball-stick";
    if (style === "stick") {
      warnings.push(`the source has ${spheres} atoms to draw, more than ${AUTO_STICK_ATOMS}; the style is stick. Set the option style to select another style`);
    }
  }
  const groups = /* @__PURE__ */ new Map();
  for (let i = 0; i < atoms.length; i++) {
    if (shown4[i] === 0)
      continue;
    const group = groups.get(atoms[i].element);
    if (group === void 0)
      groups.set(atoms[i].element, { atoms: [i], halves: [] });
    else
      group.atoms.push(i);
  }
  let halves = 0;
  if (style !== "spacefill") {
    for (const [a, b] of bonds) {
      if (shown4[a] === 0 || shown4[b] === 0)
        continue;
      groups.get(atoms[a].element).halves.push([a, b]);
      groups.get(atoms[b].element).halves.push([b, a]);
      halves += 2;
    }
  }
  const edges = molecule.cell === void 0 ? [] : cellEdges(molecule.cell.vectors);
  const cylinders = halves + edges.length;
  const detail = chooseDetail(spheres, cylinders, maxFacets);
  const sphere = unitSphere(detail);
  const cylinder = unitCylinder(detail);
  const out = {
    positions: new Float32Array(spheres * sphere.positions.length + cylinders * cylinder.positions.length),
    indices: new Uint32Array(spheres * sphere.indices.length + cylinders * cylinder.indices.length),
    vertex: 0,
    index: 0
  };
  const bondRadius = style === "stick" ? STICK_RADIUS : BALL_BOND_RADIUS;
  const faces = [];
  for (const [symbol, group] of groups) {
    const data = elementData(symbol);
    const radius = style === "stick" ? STICK_RADIUS : style === "spacefill" ? data.display : BALL_FACTOR * data.display;
    const first = out.index / 3;
    for (const i of group.atoms)
      putSphere(out, sphere, [atoms[i].x, atoms[i].y, atoms[i].z], radius);
    for (const [a, b] of group.halves) {
      const from = atoms[a];
      const to = atoms[b];
      putCylinder(out, cylinder, [from.x, from.y, from.z], [(from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2], bondRadius);
    }
    faces.push({ first, last: out.index / 3 - 1, color: data.color, name: symbol });
  }
  if (edges.length > 0) {
    const first = out.index / 3;
    for (const [from, to] of edges)
      putCylinder(out, cylinder, from, to, CELL_EDGE_RADIUS);
    faces.push({ first, last: out.index / 3 - 1, color: CELL_COLOR, name: "cell" });
  }
  const mesh = { name: molecule.title ?? `${molecule.type} molecule`, positions: out.positions, normals: void 0, indices: out.indices, faces };
  return { mesh, warnings, detail, style };
}

// node_modules/@danielsimonjr/sciengjs/dist/molecule/render.js
function moleculeMeshes(request) {
  const options = readMoleculeOptions(request.type, request.options);
  const molecule = readMoleculeRequest(request);
  const bonds = options.style === "spacefill" ? [] : moleculeBonds(molecule).bonds;
  const built = buildMoleculeMesh(molecule, bonds, options, request.settings.maxCadFacets);
  return { meshes: [built.mesh], warnings: [...molecule.warnings, ...built.warnings] };
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/read-usd.js
var USD_SOURCE_TYPES = ["usda", "usdz"];
function readUsdRequest(request, warnings = []) {
  for (const key of Object.keys(request.options))
    throw new RenderError("E_INPUT", `${request.type} takes no option ${key}`);
  const { source } = request;
  const { maxCadFacets } = request.settings;
  if (request.type === "usdz") {
    if (typeof source === "string")
      throw new RenderError("E_INPUT", "usdz takes bytes, not text");
    const file2 = readUsdz(source, maxCadFacets);
    warnings.push(...file2.warnings);
    return file2.meshes;
  }
  if (typeof source !== "string")
    throw new RenderError("E_INPUT", "usda takes text, not bytes");
  const file = readUsda(source, maxCadFacets);
  warnings.push(...file.warnings);
  return file.meshes;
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
var FILE_READERS = { stl: readStl, glb: readGlb };
function readWarningFile(type, source, maxFacets) {
  if (type === "obj") {
    if (typeof source !== "string")
      throw new RenderError("E_INPUT", "obj takes text, not bytes");
    return readObj(source, maxFacets);
  }
  if (!(source instanceof Uint8Array))
    throw new RenderError("E_INPUT", "3mf takes bytes, not text");
  return read3mf(source, maxFacets);
}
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
async function readMeshes(request, deps = {}, warnings = []) {
  const d = { ...DEFAULT_DEPS, ...deps };
  let meshes;
  if (request.type === "cad") {
    for (const key of Object.keys(request.options))
      throw new RenderError("E_INPUT", `cad takes no option ${key}`);
    meshes = [(await d.buildCad(readCadRequest(request), request.settings.maxCadFacets)).mesh];
  } else if (USD_SOURCE_TYPES.includes(request.type)) {
    meshes = readUsdRequest(request, warnings);
  } else if (Object.hasOwn(FILE_READERS, request.type)) {
    if (!(request.source instanceof Uint8Array)) {
      throw new RenderError("E_INPUT", `${request.type} takes bytes, not text`);
    }
    for (const key of Object.keys(request.options))
      throw new RenderError("E_INPUT", `${request.type} takes no option ${key}`);
    meshes = FILE_READERS[request.type](request.source, request.settings.maxCadFacets);
  } else if (isMoleculeType(request.type)) {
    const built = moleculeMeshes(request);
    warnings.push(...built.warnings);
    meshes = built.meshes;
  } else if (request.type === "obj" || request.type === "3mf") {
    const option = Object.keys(request.options)[0];
    if (option !== void 0)
      throw new RenderError("E_INPUT", `${request.type} takes no option ${option}`);
    const file = readWarningFile(request.type, request.source, request.settings.maxCadFacets);
    warnings.push(...file.warnings);
    meshes = file.meshes;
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
  const warnings = [];
  const meshes = await readMeshes(request, deps, warnings);
  checkGlbLimit(meshes, request.settings.maxMemoryMb);
  return { bytes: writeGlb(meshes, request.format), ...warnings.length === 0 ? {} : { warnings } };
}

export {
  assertFinite,
  DEFAULT_COLOUR,
  materialName,
  triangleGroups,
  drawCad,
  drawMeshes,
  drawCadViews,
  drawMeshViews,
  WALL_SECTIONS,
  measureCad,
  sizeCad,
  GLB_COPIES,
  estimateGlbBytes,
  readMeshOptions,
  readCadRequest,
  readMeshes,
  render
};
