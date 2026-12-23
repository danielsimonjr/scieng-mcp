import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  assertFinite,
  readCadRequest,
  sizeCad
} from "../chunk-YXOQ2FX4.mjs";
import "../chunk-TJJ2QRZS.mjs";
import "../chunk-XXEWVBTQ.mjs";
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
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import "../chunk-3HL2AKFT.mjs";
import "../chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/structure.js
var KEPT_FIELDS = ["size", "center", "radius", "radius1", "radius2", "height", "segments", "twist", "scale", "divisions", "degrees", "offset", "angles", "factor", "normal"];
var COUNTED_FIELDS = ["points", "faces"];
function childrenOf(node) {
  const holder = node;
  if (Array.isArray(holder.children))
    return holder.children;
  return holder.child === void 0 ? [] : [holder.child];
}
function copyOf(value) {
  return Array.isArray(value) ? [...value] : value;
}
function solidNodes(document) {
  const out = [];
  const stack = [{ node: document.model, parent: void 0 }];
  while (stack.length > 0) {
    const { node, parent } = stack.pop();
    const source = node;
    const entry = { type: node.type };
    if (node.name !== void 0)
      entry.name = node.name;
    if (node.color !== void 0)
      entry.color = [...node.color];
    for (const field of KEPT_FIELDS)
      if (source[field] !== void 0)
        entry[field] = copyOf(source[field]);
    for (const field of COUNTED_FIELDS)
      if (Array.isArray(source[field]))
        entry[field] = source[field].length;
    if (parent !== void 0)
      (parent.children ??= []).push(out.length);
    out.push(entry);
    const children = childrenOf(node);
    for (let i = children.length - 1; i >= 0; i--)
      stack.push({ node: children[i], parent: entry });
  }
  return out;
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/backend-json.js
async function render(request, deps = {}) {
  const names = Object.keys(request.options);
  if (names.length > 0) {
    throw new RenderError("E_INPUT", `cad to json takes no options; got ${names.join(", ")}`);
  }
  const document = readCadRequest(request);
  const size = await (deps.size ?? sizeCad)(document, request.settings.maxCadFacets);
  assertFinite("json", "the bounding box minimum", size.min);
  assertFinite("json", "the bounding box maximum", size.max);
  assertFinite("json", "the volume and the area", [size.volume, size.area]);
  const structure = {
    schema: "solid",
    version: STRUCTURE_VERSION,
    source: "cad",
    nodes: solidNodes(document),
    bounds: { min: size.min, max: size.max },
    volume: size.volume,
    area: size.area
  };
  const out = writeStructure(structure, request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: out.warnings };
}
export {
  render
};
