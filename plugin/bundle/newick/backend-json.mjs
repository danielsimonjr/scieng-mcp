import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readNewick
} from "../chunk-AD7Q4D5A.mjs";
import {
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/newick/backend-json.js
function newickToTree(tree) {
  const nodes = tree.nodes.map((node) => ({
    ...node.name === void 0 ? {} : { name: node.name },
    ...node.length === void 0 ? {} : { length: node.length },
    ...node.support === void 0 ? {} : { support: node.support },
    ...node.children.length === 0 ? {} : { children: node.children }
  }));
  return { schema: "tree", version: STRUCTURE_VERSION, source: "newick", nodes };
}
async function render(request) {
  const out = writeStructure(newickToTree(readNewick(sourceText(request.source))), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: out.warnings };
}
export {
  newickToTree,
  render
};
