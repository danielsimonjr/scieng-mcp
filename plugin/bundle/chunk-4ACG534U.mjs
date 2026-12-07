import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  DEFAULT_COLOUR,
  assertFinite,
  materialName,
  triangleGroups
} from "./chunk-HH24FQLZ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/threemf.js
var XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';
var CONTENT_TYPES = XML_DECLARATION + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
var RELATIONSHIPS = XML_DECLARATION + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
var MODEL_OPEN = XML_DECLARATION + '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">';
var DOS_DATE = 33;
var ZIP_VERSION = 20;
var BOUND = { vertex: 120, triangle: 80, mesh: 200, colour: 100, nameUnit: 6, fixed: 4096 };
var NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++)
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(data) {
  let crc = 4294967295;
  for (const byte of data)
    crc = CRC_TABLE[(crc ^ byte) & 255] ^ crc >>> 8;
  return (crc ^ 4294967295) >>> 0;
}
function escapeXml(text) {
  return text.replace(NOT_XML, "\uFFFD").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;").replace(/\t/g, "&#9;").replace(/\n/g, "&#10;").replace(/\r/g, "&#13;");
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
        bases.push(`<base name="${escapeXml(materialName(group))}" displaycolor="${displayColor(group.colour ?? DEFAULT_COLOUR)}"/>`);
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
    objects.push(`<object id="${id}" type="model" name="${escapeXml(mesh.name)}" pid="1" pindex="${baseOf.get(keyOf[0])}"><mesh><vertices>${vertices.join("")}</vertices><triangles>${faces.join("")}</triangles></mesh></object>`);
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
  const parts = [
    { name: encoder.encode("[Content_Types].xml"), data: encoder.encode(CONTENT_TYPES) },
    { name: encoder.encode("_rels/.rels"), data: encoder.encode(RELATIONSHIPS) },
    { name: encoder.encode("3D/3dmodel.model"), data: encoder.encode(modelXml(meshes)) }
  ];
  const localSize = parts.reduce((n, f) => n + 30 + f.name.length + f.data.length, 0);
  const centralSize = parts.reduce((n, f) => n + 46 + f.name.length, 0);
  const bytes = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(bytes.buffer);
  const entries = [];
  let at = 0;
  for (const { name, data } of parts) {
    const crc = crc32(data);
    entries.push({ name, crc, size: data.length, offset: at });
    view.setUint32(at, 67324752, true);
    view.setUint16(at + 4, ZIP_VERSION, true);
    view.setUint16(at + 12, DOS_DATE, true);
    view.setUint32(at + 14, crc, true);
    view.setUint32(at + 18, data.length, true);
    view.setUint32(at + 22, data.length, true);
    view.setUint16(at + 26, name.length, true);
    bytes.set(name, at + 30);
    bytes.set(data, at + 30 + name.length);
    at += 30 + name.length + data.length;
  }
  for (const { name, crc, size, offset } of entries) {
    view.setUint32(at, 33639248, true);
    view.setUint16(at + 4, ZIP_VERSION, true);
    view.setUint16(at + 6, ZIP_VERSION, true);
    view.setUint16(at + 14, DOS_DATE, true);
    view.setUint32(at + 16, crc, true);
    view.setUint32(at + 20, size, true);
    view.setUint32(at + 24, size, true);
    view.setUint16(at + 28, name.length, true);
    view.setUint32(at + 42, offset, true);
    bytes.set(name, at + 46);
    at += 46 + name.length;
  }
  view.setUint32(at, 101010256, true);
  view.setUint16(at + 8, entries.length, true);
  view.setUint16(at + 10, entries.length, true);
  view.setUint32(at + 12, centralSize, true);
  view.setUint32(at + 16, localSize, true);
  return bytes;
}

export {
  escapeXml,
  threemfByteLength,
  write3mf
};
