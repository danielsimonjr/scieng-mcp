import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  finiteBox
} from "../chunk-MIDVB72V.mjs";
import {
  expandDrawing
} from "../chunk-DJBWQHFN.mjs";
import {
  readDxf,
  unitName
} from "../chunk-Z7EQRFG7.mjs";
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dxf/backend-json.js
function dxfToDrawing(drawing) {
  const box = finiteBox(expandDrawing(drawing, new Set(drawing.layers.keys())).shapes);
  const corners = (min, max) => ({ min, max });
  return {
    schema: "drawing",
    version: STRUCTURE_VERSION,
    source: "dxf",
    units: { code: drawing.units, name: unitName(drawing.units) },
    ...drawing.extents === void 0 ? {} : { extents: corners(drawing.extents.min, drawing.extents.max) },
    layers: [...drawing.layers.values()].map((layer) => ({
      name: layer.name,
      colour: layer.colour,
      on: layer.on,
      frozen: layer.frozen,
      entities: drawing.entities.filter((entity) => entity.layer === layer.name).length
    })),
    blocks: [...drawing.blocks.values()].map((block) => ({ name: block.name, entities: block.entities.length })),
    entities: drawing.counts,
    skipped: drawing.skipped,
    ...box === void 0 ? {} : { bounds: corners([box.minX, box.minY], [box.maxX, box.maxY]) }
  };
}
async function render(request) {
  const drawing = readDxf(sourceText(request.source));
  const out = writeStructure(dxfToDrawing(drawing), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(drawing.warnings, out.warnings) };
}
export {
  dxfToDrawing,
  render
};
