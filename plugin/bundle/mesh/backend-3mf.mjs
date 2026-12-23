import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  DEFAULT_COLOUR,
  assertFinite,
  materialName,
  readMeshes,
  triangleGroups
} from "../chunk-YXOQ2FX4.mjs";
import "../chunk-TJJ2QRZS.mjs";
import {
  writeStoredZip
} from "../chunk-XXEWVBTQ.mjs";
import "../chunk-DTHFLPJE.mjs";
import "../chunk-GSKMUKQ7.mjs";
import "../chunk-SZK632VU.mjs";
import "../chunk-EFQUZZHH.mjs";
import "../chunk-DW5PAEF6.mjs";
import "../chunk-KHJ5Y226.mjs";
import "../chunk-PAU3QJ4L.mjs";
import "../chunk-I6ZQJZNG.mjs";
import "../chunk-ONTQKR6T.mjs";
import "../chunk-A6TTJBHP.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-M6UYHGQQ.mjs";
import "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import {
  escapeXml
} from "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/threemf.js
var XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';
var CONTENT_TYPES = XML_DECLARATION + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
var RELATIONSHIPS = XML_DECLARATION + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
var MODEL_OPEN = XML_DECLARATION + '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">';
var BOUND = { vertex: 120, triangle: 80, mesh: 200, colour: 100, nameUnit: 6, fixed: 4096 };
function escapeAttribute(text) {
  return escapeXml(text).replace(/\t/g, "&#9;").replace(/\n/g, "&#10;").replace(/\r/g, "&#13;");
}
function displayColor(colour) {
  const hex = colour.map((c) => Math.min(255, Math.max(0, Math.round(c * 255))).toString(16).toUpperCase().padStart(2, "0"));
  return `#${hex.join("")}FF`;
}
var coordinate = (value) => String(Number(value.toPrecision(7)));
function weldedVertices(p) {
  const vertices = [];
  const slotByText = /* @__PURE__ */ new Map();
  const slotOf = [];
  for (let i = 0; i + 2 < p.length; i += 3) {
    const text = `<vertex x="${coordinate(p[i])}" y="${coordinate(p[i + 1])}" z="${coordinate(p[i + 2])}"/>`;
    let slot = slotByText.get(text);
    if (slot === void 0) {
      slot = vertices.length;
      slotByText.set(text, slot);
      vertices.push(text);
    }
    slotOf.push(slot);
  }
  return { vertices, slotOf };
}
function modelXml(meshes) {
  const bases = [];
  const baseOf = /* @__PURE__ */ new Map();
  const objects = [];
  const items = [];
  let nextId = 2;
  for (const mesh of meshes) {
    const triangles = mesh.indices.length / 3;
    if (triangles === 0)
      continue;
    const keyOf = new Array(triangles);
    for (const group of triangleGroups(mesh)) {
      for (const t of group.triangles)
        keyOf[t] = group.key;
      if (!baseOf.has(group.key)) {
        baseOf.set(group.key, bases.length);
        bases.push(`<base name="${escapeAttribute(materialName(group))}" displaycolor="${displayColor(group.colour ?? DEFAULT_COLOUR)}"/>`);
      }
    }
    const p = mesh.positions;
    assertFinite("3mf", `mesh "${mesh.name}" positions`, p);
    const { vertices, slotOf } = weldedVertices(p);
    const ix = mesh.indices;
    const faces = [];
    for (let t = 0; t < triangles; t++) {
      const v = 3 * t;
      faces.push(`<triangle v1="${slotOf[ix[v]]}" v2="${slotOf[ix[v + 1]]}" v3="${slotOf[ix[v + 2]]}" pid="1" p1="${baseOf.get(keyOf[t])}"/>`);
    }
    const id = nextId++;
    objects.push(`<object id="${id}" type="model" name="${escapeAttribute(mesh.name)}" pid="1" pindex="${baseOf.get(keyOf[0])}"><mesh><vertices>${vertices.join("")}</vertices><triangles>${faces.join("")}</triangles></mesh></object>`);
    items.push(`<item objectid="${id}"/>`);
  }
  if (objects.length === 0)
    throw new RenderError("E_INPUT", "the meshes hold no triangles");
  return `${MODEL_OPEN}<resources><basematerials id="1">${bases.join("")}</basematerials>${objects.join("")}</resources><build>${items.join("")}</build></model>`;
}
function threemfByteLength(meshes) {
  let total = BOUND.fixed;
  for (const mesh of meshes) {
    total += BOUND.mesh + BOUND.nameUnit * mesh.name.length + BOUND.vertex * (mesh.positions.length / 3) + BOUND.triangle * (mesh.indices.length / 3);
    total += BOUND.colour * (mesh.faces.length + 1);
    const named = /* @__PURE__ */ new Set();
    for (const face of mesh.faces) {
      if (face.name === void 0)
        continue;
      const key = JSON.stringify([face.color, face.name]);
      if (named.has(key))
        continue;
      named.add(key);
      total += BOUND.nameUnit * face.name.length;
    }
  }
  return total;
}
function write3mf(meshes) {
  const encoder = new TextEncoder();
  return writeStoredZip([
    { name: "[Content_Types].xml", data: encoder.encode(CONTENT_TYPES) },
    { name: "_rels/.rels", data: encoder.encode(RELATIONSHIPS) },
    { name: "3D/3dmodel.model", data: encoder.encode(modelXml(meshes)) }
  ]);
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/backend-3mf.js
async function render(request, deps = {}) {
  const meshes = await readMeshes(request, deps);
  const needed = threemfByteLength(meshes);
  const limitBytes = Math.floor(request.settings.maxMemoryMb * 1048576);
  if (needed > limitBytes) {
    throw new RenderError("E_LIMIT", "the 3mf output needs " + needed + " bytes; the limit is " + limitBytes + " bytes");
  }
  return { bytes: write3mf(meshes) };
}
export {
  render
};
