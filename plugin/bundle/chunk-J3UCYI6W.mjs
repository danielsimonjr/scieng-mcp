import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  DEFAULT_COLOUR,
  assertFinite,
  materialName,
  readMeshes,
  triangleGroups
} from "./chunk-YXOQ2FX4.mjs";
import {
  writeStoredZip
} from "./chunk-XXEWVBTQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/usd.js
var USD_METERS_PER_UNIT = { millimeter: 1e-3, centimeter: 0.01, meter: 1, inch: 0.0254, foot: 0.3048 };
var ROOT = "model";
var LOOKS = "Looks";
var USDZ_ENTRY = "model.usda";
var USDZ_ALIGN = 64;
var MAX_IDENTIFIER = 64;
var BOUND = { vertex: 150, triangle: 100, mesh: 1024, group: 1536, nameUnit: 4, fixed: 4096 };
var USDZ_OVERHEAD = 256;
function floatText(value) {
  for (let digits = 6; digits < 9; digits++) {
    const text = String(Number(value.toPrecision(digits)));
    if (Math.fround(Number(text)) === value)
      return text;
  }
  return String(Number(value.toPrecision(9)));
}
function usdIdentifier(name) {
  const safe = name.slice(0, MAX_IDENTIFIER).replace(/[^A-Za-z0-9_]/g, "_");
  if (safe === "")
    return "_";
  return /^[0-9]/.test(safe) ? `_${safe}`.slice(0, MAX_IDENTIFIER) : safe;
}
function uniqueIdentifier(name, used, suffixes) {
  const base = usdIdentifier(name);
  let n = suffixes.get(base) ?? 0;
  let identifier = n === 0 ? base : `${base}_${n}`;
  while (used.has(identifier)) {
    n++;
    identifier = `${base}_${n}`;
  }
  suffixes.set(base, n + 1);
  used.add(identifier);
  return identifier;
}
function escapeUsdString(text) {
  return text.replace(/[\\"\u0000-\u001f\u007f]/g, (c) => {
    if (c === "\\" || c === '"')
      return `\\${c}`;
    if (c === "\n")
      return "\\n";
    if (c === "\r")
      return "\\r";
    if (c === "	")
      return "\\t";
    return `\\x${c.charCodeAt(0).toString(16).padStart(2, "0")}`;
  });
}
function pushPrim(out, prim, indent) {
  const inner = `${indent}    `;
  if (prim.meta.length === 0) {
    out.push(`${indent}def ${prim.type} "${prim.name}"`);
  } else {
    out.push(`${indent}def ${prim.type} "${prim.name}" (`);
    for (const line of prim.meta)
      out.push(inner + line);
    out.push(`${indent})`);
  }
  out.push(`${indent}{`);
  for (const line of prim.props)
    out.push(inner + line);
  for (const [n, child] of prim.children.entries()) {
    if (n > 0 || prim.props.length > 0)
      out.push("");
    pushPrim(out, child, inner);
  }
  out.push(`${indent}}`);
}
var withInterpolation = (attribute, interpolation) => [`${attribute} (`, `    interpolation = "${interpolation}"`, ")"];
function vectorList(values) {
  const items = [];
  for (let i = 0; i + 2 < values.length; i += 3) {
    items.push(`(${floatText(values[i])}, ${floatText(values[i + 1])}, ${floatText(values[i + 2])})`);
  }
  return `[${items.join(", ")}]`;
}
function colourText(colour) {
  return `(${colour.map((c) => String(Number(Math.min(1, Math.max(0, c)).toPrecision(6)))).join(", ")})`;
}
var API_SCHEMAS = 'prepend apiSchemas = ["MaterialBindingAPI"]';
function materialOf(materials, format, meshName, group) {
  const known = materials.identifierOf.get(group.key);
  if (known !== void 0)
    return known;
  const name = materialName(group);
  const identifier = uniqueIdentifier(name, materials.used, materials.suffixes);
  materials.identifierOf.set(group.key, identifier);
  const colour = group.colour ?? DEFAULT_COLOUR;
  assertFinite(format, `mesh "${meshName}" colour`, colour);
  materials.prims.push({
    type: "Material",
    name: identifier,
    meta: [`displayName = "${escapeUsdString(name)}"`],
    props: [`token outputs:surface.connect = </${ROOT}/${LOOKS}/${identifier}/surface.outputs:surface>`],
    children: [
      {
        type: "Shader",
        name: "surface",
        meta: [],
        props: ['uniform token info:id = "UsdPreviewSurface"', `color3f inputs:diffuseColor = ${colourText(colour)}`, "token outputs:surface"],
        children: []
      }
    ]
  });
  return identifier;
}
function checkMesh(format, mesh, normals) {
  assertFinite(format, `mesh "${mesh.name}" positions`, mesh.positions, true);
  if (normals !== void 0)
    assertFinite(format, `mesh "${mesh.name}" normals`, normals, true);
  if (mesh.indices.length % 3 !== 0) {
    throw new RenderError("E_INPUT", `the ${format} output cannot hold mesh "${mesh.name}": ${mesh.indices.length} indices are not a list of triangles`);
  }
  const vertices = mesh.positions.length / 3;
  for (let i = 0; i < mesh.indices.length; i++) {
    if (!(mesh.indices[i] < vertices)) {
      throw new RenderError("E_INPUT", `the ${format} output cannot hold mesh "${mesh.name}" indices[${i}] = ${mesh.indices[i]}: the mesh has ${vertices} vertices`);
    }
  }
}
function solidPrim(mesh, identifier, materials, format) {
  const normals = mesh.normals !== void 0 && mesh.normals.length === mesh.positions.length ? mesh.normals : void 0;
  checkMesh(format, mesh, normals);
  const p = mesh.positions;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) {
    const k = i % 3;
    if (p[i] < min[k])
      min[k] = p[i];
    if (p[i] > max[k])
      max[k] = p[i];
  }
  const triangles = mesh.indices.length / 3;
  const groups = triangleGroups(mesh).map((group) => ({ group, material: materialOf(materials, format, mesh.name, group) }));
  const single = groups.length === 1;
  const props = [
    `float3[] extent = ${vectorList([...min, ...max])}`,
    `int[] faceVertexCounts = [${new Array(triangles).fill("3").join(", ")}]`,
    `int[] faceVertexIndices = [${Array.from(mesh.indices).join(", ")}]`
  ];
  if (single)
    props.push(`rel material:binding = </${ROOT}/${LOOKS}/${groups[0].material}>`);
  if (normals !== void 0)
    props.push(...withInterpolation(`normal3f[] normals = ${vectorList(normals)}`, "vertex"));
  props.push(`point3f[] points = ${vectorList(p)}`);
  if (single) {
    props.push(...withInterpolation(`color3f[] primvars:displayColor = [${colourText(groups[0].group.colour ?? DEFAULT_COLOUR)}]`, "constant"));
  } else {
    const colourOf = new Array(triangles);
    for (const { group } of groups) {
      const colour = colourText(group.colour ?? DEFAULT_COLOUR);
      for (const t of group.triangles)
        colourOf[t] = colour;
    }
    props.push(...withInterpolation(`color3f[] primvars:displayColor = [${colourOf.join(", ")}]`, "uniform"));
  }
  props.push('uniform token subdivisionScheme = "none"');
  if (!single)
    props.push('uniform token subsetFamily:materialBind:familyType = "partition"');
  const subsets = single ? [] : groups.map(({ group, material }) => ({
    type: "GeomSubset",
    name: material,
    meta: [API_SCHEMAS],
    props: [
      'uniform token elementType = "face"',
      'uniform token familyName = "materialBind"',
      `int[] indices = [${group.triangles.join(", ")}]`,
      `rel material:binding = </${ROOT}/${LOOKS}/${material}>`
    ],
    children: []
  }));
  return {
    type: "Xform",
    name: identifier,
    meta: [`displayName = "${escapeUsdString(mesh.name)}"`],
    props: [],
    children: [{ type: "Mesh", name: "mesh", meta: single ? [API_SCHEMAS] : [], props, children: subsets }]
  };
}
function usdaText(meshes, options) {
  const format = options.format ?? "usda";
  const metersPerUnit = options.metersPerUnit ?? USD_METERS_PER_UNIT.millimeter;
  if (!(metersPerUnit > 0 && metersPerUnit < Infinity)) {
    throw new RenderError("E_INPUT", `the ${format} output cannot hold metersPerUnit = ${metersPerUnit}: the value must be a finite number larger than 0`);
  }
  const materials = { identifierOf: /* @__PURE__ */ new Map(), used: /* @__PURE__ */ new Set(), suffixes: /* @__PURE__ */ new Map(), prims: [] };
  const usedSolids = /* @__PURE__ */ new Set([LOOKS]);
  const solidSuffixes = /* @__PURE__ */ new Map();
  const solids = [];
  for (const mesh of meshes) {
    if (mesh.indices.length < 3)
      continue;
    solids.push(solidPrim(mesh, uniqueIdentifier(mesh.name, usedSolids, solidSuffixes), materials, format));
  }
  if (solids.length === 0)
    throw new RenderError("E_INPUT", "the meshes hold no triangles");
  const out = ["#usda 1.0", "(", `    defaultPrim = "${ROOT}"`, `    metersPerUnit = ${metersPerUnit}`, '    upAxis = "Z"', ")", ""];
  const looks = { type: "Scope", name: LOOKS, meta: [], props: [], children: materials.prims };
  pushPrim(out, { type: "Xform", name: ROOT, meta: [], props: [], children: [...solids, looks] }, "");
  out.push("");
  return out.join("\n");
}
function usdaByteLength(meshes) {
  let total = BOUND.fixed;
  for (const mesh of meshes) {
    total += BOUND.mesh + BOUND.nameUnit * mesh.name.length + BOUND.vertex * (mesh.positions.length / 3) + BOUND.triangle * (mesh.indices.length / 3);
    const groups = /* @__PURE__ */ new Set();
    for (const face of mesh.faces) {
      const key = JSON.stringify([face.color, face.name]);
      if (groups.has(key))
        continue;
      groups.add(key);
      total += BOUND.group + BOUND.nameUnit * (face.name?.length ?? 0);
    }
    total += BOUND.group;
  }
  return total;
}
function usdzByteLength(meshes) {
  return usdaByteLength(meshes) + USDZ_OVERHEAD;
}
function writeUsda(meshes, options = {}) {
  return new TextEncoder().encode(usdaText(meshes, options));
}
function writeUsdz(meshes, options = {}) {
  return writeStoredZip([{ name: USDZ_ENTRY, data: writeUsda(meshes, { ...options, format: "usdz" }) }], USDZ_ALIGN);
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/backend-usda.js
var WRITERS = { usda: { byteLength: usdaByteLength, write: writeUsda }, usdz: { byteLength: usdzByteLength, write: writeUsdz } };
async function renderUsd(format, request, deps = {}) {
  const warnings = [];
  const meshes = await readMeshes(request, deps, warnings);
  const unit = request.options.linearUnit ?? "millimeter";
  const { byteLength, write } = WRITERS[format];
  const needed = byteLength(meshes);
  const limitBytes = Math.floor(request.settings.maxMemoryMb * 1048576);
  if (needed > limitBytes) {
    throw new RenderError("E_LIMIT", "the " + format + " output needs " + needed + " bytes; the limit is " + limitBytes + " bytes");
  }
  return { bytes: write(meshes, { metersPerUnit: USD_METERS_PER_UNIT[unit] }), warnings: warnings.length > 0 ? warnings : void 0 };
}
async function render(request, deps = {}) {
  return renderUsd("usda", request, deps);
}

export {
  renderUsd,
  render
};
