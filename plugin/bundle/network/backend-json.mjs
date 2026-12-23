import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  networkFormat,
  readNetwork
} from "../chunk-VKRREW3M.mjs";
import {
  edgeLabel,
  nodeLabel,
  selectLabel
} from "../chunk-2OL5HD5A.mjs";
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import "../chunk-EFQUZZHH.mjs";
import {
  readNetworkOptions
} from "../chunk-PAU3QJ4L.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-5UFIP6ZJ.mjs";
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

// node_modules/@danielsimonjr/sciengjs/dist/network/structure.js
function attributesOf(attributes) {
  return attributes.size === 0 ? {} : { attributes: Object.fromEntries(attributes) };
}
function networkToGraph(graph, labelAttribute) {
  const nodes = [];
  const groups = [];
  const ids = [];
  const write = (list, open) => {
    for (const node of list) {
      ids[node.key] = node.id;
      const label = nodeLabel(node, labelAttribute);
      const inner = node.nodes;
      const group = inner !== void 0 && inner.length > 0;
      nodes.push({ id: node.id, ...label === void 0 ? {} : { label }, ...group ? { kind: "group" } : {}, ...attributesOf(node.attributes), line: node.line });
      for (const around of open)
        around.nodes.push(node.id);
      if (!group)
        continue;
      const parent = open[open.length - 1];
      const entry = { id: node.id, ...label === void 0 ? {} : { label }, ...parent === void 0 ? {} : { parent: parent.id }, nodes: [] };
      groups.push(entry);
      write(inner, [...open, entry]);
    }
  };
  write(graph.nodes, []);
  const edges = graph.edges.map((edge) => {
    const label = edgeLabel(edge);
    return {
      from: ids[edge.source],
      to: ids[edge.target],
      ...label === void 0 ? {} : { label },
      ...edge.direction === graph.direction ? {} : { kind: edge.direction },
      ...attributesOf(edge.attributes),
      line: edge.line
    };
  });
  return { schema: "graph", version: STRUCTURE_VERSION, source: graph.format, directed: graph.direction !== "undirected", nodes, edges, groups };
}

// node_modules/@danielsimonjr/sciengjs/dist/network/backend-json.js
async function render(request) {
  const options = readNetworkOptions(request.options, false);
  const graph = readNetwork(networkFormat(request.type), sourceText(request.source));
  const out = writeStructure(networkToGraph(graph, selectLabel(graph, options.label)), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(graph.warnings, out.warnings) };
}
export {
  render
};
