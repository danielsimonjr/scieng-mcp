import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  shownName,
  xmlLines,
  xmlPosition
} from "./chunk-EFQUZZHH.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/network/model.js
var MAX_NETWORK_NODES = 2e3;
var MAX_NETWORK_EDGES = 5e3;
var MAX_NETWORK_ATTRIBUTES = 64;
var MAX_NETWORK_LABEL = 256;
var EDGE_DIRECTIONS = ["directed", "undirected", "mutual"];
function attributeClass(what) {
  return { what, byId: /* @__PURE__ */ new Map(), names: /* @__PURE__ */ new Set() };
}
function networkBuilder(format, source, warnings) {
  const keys = /* @__PURE__ */ new Map();
  const placed = [];
  const pending = [];
  const ignored = /* @__PURE__ */ new Map();
  const reject = (code, element, message) => {
    const position = xmlPosition(source, element.offset);
    throw new RenderError(code, `line ${position.line}: ${message}`, position);
  };
  const fail = (element, message) => reject("E_INPUT", element, message);
  return {
    fail,
    declare(target, element, id, name, fallback) {
      if (id === void 0)
        return fail(element, `the ${element.local} has no id`);
      if (target.byId.has(id))
        fail(element, `the id "${shownName(id)}" is on two ${target.what} attributes`);
      const title = name ?? id;
      if (target.names.has(title))
        fail(element, `the name "${shownName(title)}" is on two ${target.what} attributes`);
      if (target.byId.size >= MAX_NETWORK_ATTRIBUTES) {
        reject("E_LIMIT", element, `the file declares more than ${MAX_NETWORK_ATTRIBUTES} ${target.what} attributes`);
      }
      target.names.add(title);
      target.byId.set(id, fallback === void 0 ? { name: title } : { name: title, default: fallback });
    },
    node(element, id) {
      if (id === void 0)
        return fail(element, "the node has no id");
      if (keys.has(id))
        fail(element, `the id "${shownName(id)}" is on two nodes`);
      if (keys.size >= MAX_NETWORK_NODES)
        reject("E_LIMIT", element, `the file holds more than ${MAX_NETWORK_NODES} nodes`);
      const node = { key: keys.size, id, attributes: /* @__PURE__ */ new Map(), line: 0 };
      keys.set(id, node.key);
      placed.push({ element, item: node });
      return node;
    },
    edge(element, source2, target, direction, attributes) {
      if (source2 === void 0)
        return fail(element, "the edge has no source");
      if (target === void 0)
        return fail(element, "the edge has no target");
      if (pending.length >= MAX_NETWORK_EDGES)
        reject("E_LIMIT", element, `the file holds more than ${MAX_NETWORK_EDGES} edges`);
      const edge = { source: 0, target: 0, direction, attributes, line: 0 };
      pending.push({ element, source: source2, target, edge });
      placed.push({ element, item: edge });
    },
    ignore(kind, element) {
      const entry = ignored.get(kind);
      if (entry === void 0)
        ignored.set(kind, { element, count: 1 });
      else
        entry.count += 1;
    },
    values(target, given) {
      const out = /* @__PURE__ */ new Map();
      for (const declaration of target.byId.values()) {
        const value = given.get(declaration.name) ?? declaration.default;
        if (value !== void 0)
          out.set(declaration.name, value);
      }
      return out;
    },
    finish(direction, nodes, nodeAttributes, edgeAttributes) {
      for (const { element, source: from, target: to, edge } of pending) {
        const tail = keys.get(from);
        if (tail === void 0)
          return fail(element, `the source "${shownName(from)}" of the edge names no node`);
        const head = keys.get(to);
        if (head === void 0)
          return fail(element, `the target "${shownName(to)}" of the edge names no node`);
        edge.source = tail;
        edge.target = head;
      }
      const lines = xmlLines(source, placed.map((entry) => entry.element.offset));
      placed.forEach((entry, index) => {
        entry.item.line = lines[index];
      });
      const kinds = [...ignored.entries()].sort((a, b) => a[1].element.offset - b[1].element.offset);
      const kindLines = xmlLines(source, kinds.map(([, entry]) => entry.element.offset));
      kinds.forEach(([kind, entry], index) => {
        warnings.push(`line ${kindLines[index]}: the engine ignores ${kind} (${entry.count} in the file)`);
      });
      return { format, direction, nodes, nodeCount: keys.size, edges: pending.map((entry) => entry.edge), nodeAttributes, edgeAttributes, warnings };
    }
  };
}

// node_modules/@danielsimonjr/sciengjs/dist/network/labels.js
var DEFAULT_LABELS = ["label", "name"];
var ID = "id";
function nodeLabel(node, attribute) {
  const value = attribute === void 0 ? void 0 : node.attributes.get(attribute);
  return value === void 0 || value === "" ? void 0 : value;
}
function edgeLabel(edge) {
  const value = edge.attributes.get("label");
  return value === void 0 || value === "" ? void 0 : value;
}
function checkLength(what, text, line) {
  if (text.length > MAX_NETWORK_LABEL) {
    throw new RenderError("E_LIMIT", `line ${line}: the label of the ${what} is longer than ${MAX_NETWORK_LABEL} characters`, { line });
  }
}
function selectLabel(graph, option) {
  const declared = graph.nodeAttributes;
  let attribute;
  if (option === void 0)
    attribute = DEFAULT_LABELS.find((name) => declared.includes(name));
  else if (declared.includes(option))
    attribute = option;
  else if (option !== ID) {
    const names = declared.slice(0, 8).map((name) => `"${shownName(name)}"`);
    const list = declared.length === 0 ? "the file declares no node attribute" : `the file declares ${names.join(", ")}${declared.length > names.length ? " and more" : ""}`;
    throw new RenderError("E_INPUT", `the option label names no node attribute of the file: "${shownName(option)}"; ${list}`);
  }
  const stack = [graph.nodes];
  for (let list = stack.pop(); list !== void 0; list = stack.pop()) {
    for (const node of list) {
      checkLength("node", nodeLabel(node, attribute) ?? node.id, node.line);
      if (node.nodes !== void 0)
        stack.push(node.nodes);
    }
  }
  for (const edge of graph.edges)
    checkLength("edge", edgeLabel(edge) ?? "", edge.line);
  return attribute;
}

export {
  EDGE_DIRECTIONS,
  attributeClass,
  networkBuilder,
  nodeLabel,
  edgeLabel,
  selectLabel
};
