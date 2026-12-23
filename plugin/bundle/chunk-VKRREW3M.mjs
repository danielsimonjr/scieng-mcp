import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  EDGE_DIRECTIONS,
  attributeClass,
  edgeLabel,
  networkBuilder,
  nodeLabel,
  selectLabel
} from "./chunk-2OL5HD5A.mjs";
import {
  readXml,
  shownName,
  xmlAttribute
} from "./chunk-EFQUZZHH.mjs";
import {
  checkLayoutLimits,
  readNetworkOptions
} from "./chunk-PAU3QJ4L.mjs";
import {
  modelDotToSvg
} from "./chunk-5UFIP6ZJ.mjs";
import {
  escapeDot
} from "./chunk-XZ2F7JX4.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/network/dot.js
var CLUSTER_LAYOUTS = /* @__PURE__ */ new Set(["dot", "fdp"]);
var OVERLAP = { neato: "scale", twopi: "scale", fdp: '"9:scale"' };
var MIN_WIDTH = 1;
var MAX_WIDTH = 4;
var DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
function quoted(text) {
  return `"${escapeDot(text).replace(/&/g, "&amp;").replace(/\r\n?|\n/g, "\\n").replace(/\t/g, " ")}"`;
}
function weightOf(text) {
  const value = DECIMAL.test(text) ? Number(text) : Number.NaN;
  return Number.isFinite(value) ? value : void 0;
}
function lineWidths(weights) {
  let low = Infinity;
  let high = -Infinity;
  for (const weight of weights) {
    if (weight === void 0)
      continue;
    if (weight < low)
      low = weight;
    if (weight > high)
      high = weight;
  }
  const span = high / 2 - low / 2;
  if (!(span > 0))
    return weights.map(() => void 0);
  return weights.map((weight) => weight === void 0 ? void 0 : Math.round((MIN_WIDTH + (MAX_WIDTH - MIN_WIDTH) * ((weight / 2 - low / 2) / span)) * 100) / 100);
}
function networkToDot(graph, options) {
  const warnings = [];
  const { layout } = options;
  const directed = graph.edges.length === 0 ? graph.direction !== "undirected" : graph.edges.some((edge) => edge.direction !== "undirected");
  const out = [`${directed ? "digraph" : "graph"} network {`];
  if (layout === "dot")
    out.push("  compound=true;");
  if (options.rankdir !== void 0)
    out.push(`  rankdir=${options.rankdir};`);
  const overlap = OVERLAP[layout];
  if (overlap !== void 0)
    out.push(`  overlap=${overlap};`);
  out.push("  node [fontsize=11];", "  edge [fontsize=10, arrowsize=0.8];");
  const clusters = CLUSTER_LAYOUTS.has(layout);
  let flat = 0;
  const ends = /* @__PURE__ */ new Map();
  const label = (node) => quoted(nodeLabel(node, options.labelAttribute) ?? node.id);
  const write = (nodes, indent) => {
    for (const node of nodes) {
      const inner = node.nodes;
      if (inner === void 0 || inner.length === 0) {
        out.push(`${indent}n${node.key} [label=${label(node)}];`);
        ends.set(node.key, { node: `n${node.key}` });
      } else if (clusters) {
        out.push(`${indent}subgraph cluster_${node.key} {`, `${indent}  fontsize=12;`, `${indent}  label=${label(node)};`);
        const first = write(inner, `${indent}  `);
        ends.set(node.key, layout === "dot" ? { node: first, cluster: `cluster_${node.key}` } : { node: first });
        out.push(`${indent}}`);
      } else {
        flat += 1;
        ends.set(node.key, { node: write(inner, indent) });
      }
    }
    return ends.get(nodes[0].key).node;
  };
  if (graph.nodes.length > 0)
    write(graph.nodes, "  ");
  if (flat > 0)
    warnings.push(`the layout ${layout} draws no cluster; ${flat} nested graph${flat === 1 ? " has" : "s have"} no border`);
  const texts = graph.edges.map((edge) => edge.attributes.get("weight"));
  const weights = texts.map((text) => text === void 0 ? void 0 : weightOf(text));
  const bad = texts.flatMap((text, index) => text !== void 0 && weights[index] === void 0 ? [graph.edges[index].line] : []);
  if (bad.length > 0)
    warnings.push(`line ${bad[0]}: the weight of an edge is not a finite decimal number (${bad.length} in the file); the line has the width 1`);
  const widths = lineWidths(weights);
  const operator = directed ? "->" : "--";
  graph.edges.forEach((edge, index) => {
    const tail = ends.get(edge.source);
    const head = ends.get(edge.target);
    const attributes = [];
    const text = edgeLabel(edge);
    if (text !== void 0)
      attributes.push(`label=${quoted(text)}`);
    const width = widths[index];
    if (width !== void 0)
      attributes.push(`penwidth=${width}`);
    if (directed && edge.direction === "undirected")
      attributes.push("dir=none");
    if (edge.direction === "mutual")
      attributes.push("dir=both");
    if (tail.cluster !== void 0)
      attributes.push(`ltail=${tail.cluster}`);
    if (head.cluster !== void 0)
      attributes.push(`lhead=${head.cluster}`);
    out.push(`  ${tail.node} ${operator} ${head.node}${attributes.length === 0 ? "" : ` [${attributes.join(", ")}]`};`);
  });
  out.push("}");
  return { dot: `${out.join("\n")}
`, warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/network/graphml.js
var GRAPHML_NAMESPACE = "http://graphml.graphdrawing.org/xmlns";
var VENDOR_KIND = "each element of another namespace";
var QUIET = /* @__PURE__ */ new Set(["desc", "data", "default"]);
var isGraphml = (element, local) => element.namespace === GRAPHML_NAMESPACE && element.local === local;
function readGraphml(source) {
  const document = readXml(source);
  const builder = networkBuilder("graphml", source, [...document.warnings]);
  const { fail } = builder;
  const root = document.root;
  if (!isGraphml(root, "graphml"))
    fail(root, `the root element must be graphml in the namespace ${GRAPHML_NAMESPACE}`);
  const nodeClass = attributeClass("node");
  const edgeClass = attributeClass("edge");
  const keys = /* @__PURE__ */ new Map();
  const skip = (child, read) => {
    if (child.namespace !== GRAPHML_NAMESPACE)
      builder.ignore(VENDOR_KIND, child);
    else if (read.has(child.local))
      return false;
    else if (child.local === "hyperedge")
      builder.ignore("each hyperedge", child);
    else if (child.local === "port")
      builder.ignore("each port", child);
    else if (!QUIET.has(child.local))
      builder.ignore(`the element ${shownName(child.local)}`, child);
    return true;
  };
  const NONE = /* @__PURE__ */ new Set();
  const readKey = (key) => {
    const id = xmlAttribute(key, "id");
    if (id === void 0)
      return fail(key, "the key has no id");
    if (keys.has(id))
      fail(key, `the id "${shownName(id)}" is on two keys`);
    for (const child of key.children)
      skip(child, NONE);
    const target = xmlAttribute(key, "for") ?? "all";
    const classes = target === "all" ? [nodeClass, edgeClass] : target === "node" ? [nodeClass] : target === "edge" ? [edgeClass] : [];
    const fallback = key.children.find((child) => isGraphml(child, "default"))?.text.trim();
    for (const one of classes)
      builder.declare(one, key, id, xmlAttribute(key, "attr.name"), fallback);
    keys.set(id, classes);
  };
  const readData = (owner, target) => {
    const given = /* @__PURE__ */ new Map();
    for (const data of owner.children) {
      if (!isGraphml(data, "data"))
        continue;
      const key = xmlAttribute(data, "key");
      if (key === void 0)
        return fail(data, "the data element has no key");
      const classes = keys.get(key);
      if (classes === void 0)
        return fail(data, `the key "${shownName(key)}" of the data element names no key element`);
      if (classes.length === 0)
        continue;
      if (!classes.includes(target))
        fail(data, `the key "${shownName(key)}" is not for ${target.what === "node" ? "a node" : "an edge"}`);
      const name = target.byId.get(key).name;
      if (given.has(name))
        fail(data, `the ${target.what} has two data elements with the key "${shownName(key)}"`);
      if (data.children.length > 0) {
        for (const child of data.children)
          skip(child, NONE);
        given.set(name, "");
        continue;
      }
      given.set(name, data.text.trim());
    }
    const values = builder.values(target, given);
    for (const [name, value] of given)
      if (value === "")
        values.delete(name);
    return values;
  };
  const GRAPH_CHILDREN = /* @__PURE__ */ new Set(["node", "edge"]);
  const NODE_CHILDREN = /* @__PURE__ */ new Set(["graph"]);
  const directionOf = (graph, around) => {
    const value = xmlAttribute(graph, "edgedefault");
    if (value === "directed" || value === "undirected")
      return value;
    if (value !== void 0)
      return fail(graph, `the edgedefault "${shownName(value)}" of the graph must be directed or undirected`);
    return around ?? fail(graph, "the graph has no edgedefault");
  };
  const readGraph = (graph, direction2) => {
    const nodes2 = [];
    for (const child of graph.children) {
      if (skip(child, GRAPH_CHILDREN))
        continue;
      if (child.local === "node") {
        const node = builder.node(child, xmlAttribute(child, "id"));
        node.attributes = readData(child, nodeClass);
        nodes2.push(node);
        let nested = false;
        for (const inner of child.children) {
          if (skip(inner, NODE_CHILDREN))
            continue;
          if (nested)
            fail(inner, "the node holds two graphs");
          nested = true;
          node.nodes = readGraph(inner, directionOf(inner, direction2));
        }
        continue;
      }
      const directed = xmlAttribute(child, "directed");
      if (directed !== void 0 && directed !== "true" && directed !== "false") {
        fail(child, `the attribute directed "${shownName(directed)}" of the edge must be true or false`);
      }
      if (xmlAttribute(child, "sourceport") !== void 0 || xmlAttribute(child, "targetport") !== void 0)
        builder.ignore("each port", child);
      for (const inner of child.children)
        skip(inner, NONE);
      const own = directed === void 0 ? direction2 : directed === "true" ? "directed" : "undirected";
      builder.edge(child, xmlAttribute(child, "source"), xmlAttribute(child, "target"), own, readData(child, edgeClass));
    }
    return nodes2;
  };
  const TOP = /* @__PURE__ */ new Set(["key", "graph"]);
  const graphs = [];
  for (const child of root.children) {
    if (skip(child, TOP))
      continue;
    if (child.local === "key")
      readKey(child);
    else
      graphs.push(child);
  }
  const first = graphs[0];
  if (first === void 0)
    return fail(root, "the file holds no graph");
  const direction = directionOf(first, void 0);
  const nodes = readGraph(first, direction);
  const model = builder.finish(direction, nodes, [...nodeClass.names], [...edgeClass.names]);
  if (graphs.length > 1)
    model.warnings.push(`the file holds ${graphs.length} graphs; the engine draws the first graph only`);
  return model;
}

// node_modules/@danielsimonjr/sciengjs/dist/network/gexf.js
var GEXF_NAMESPACES = ["http://gexf.net/1.3", "http://www.gexf.net/1.2draft", "http://gexf.net/1.2"];
var PARENT_KIND = "each parent reference (pid or parents); only nested nodes give a cluster";
function readGexf(source) {
  const document = readXml(source);
  const builder = networkBuilder("gexf", source, [...document.warnings]);
  const { fail } = builder;
  const root = document.root;
  const namespace = root.namespace;
  if (root.local !== "gexf" || !GEXF_NAMESPACES.includes(namespace)) {
    fail(root, `the root element must be gexf in one of the namespaces ${GEXF_NAMESPACES.join(", ")}`);
  }
  const nodeClass = attributeClass("node");
  const edgeClass = attributeClass("edge");
  const skip = (child, read) => {
    if (child.namespace !== namespace)
      builder.ignore(VENDOR_KIND, child);
    else if (read.has(child.local))
      return false;
    else if (child.local === "parents")
      builder.ignore(PARENT_KIND, child);
    else
      builder.ignore(`the element ${shownName(child.local)}`, child);
    return true;
  };
  const DECLARATION_CHILDREN = /* @__PURE__ */ new Set(["attribute"]);
  const ATTRIBUTE_CHILDREN = /* @__PURE__ */ new Set(["default", "options"]);
  const readDeclarations = (list) => {
    const name = xmlAttribute(list, "class");
    const target = name === "node" ? nodeClass : name === "edge" ? edgeClass : fail(list, "the class of the attributes element must be node or edge");
    for (const child of list.children) {
      if (skip(child, DECLARATION_CHILDREN))
        continue;
      let fallback;
      for (const inner of child.children)
        if (!skip(inner, ATTRIBUTE_CHILDREN) && inner.local === "default")
          fallback = inner.text.trim();
      builder.declare(target, child, xmlAttribute(child, "id"), xmlAttribute(child, "title"), fallback);
    }
  };
  const VALUE_CHILDREN = /* @__PURE__ */ new Set(["attvalue"]);
  const readValues = (owner, target, fixed) => {
    const given = /* @__PURE__ */ new Map();
    for (const list of owner.children) {
      if (list.namespace !== namespace || list.local !== "attvalues")
        continue;
      for (const child of list.children) {
        if (skip(child, VALUE_CHILDREN))
          continue;
        const id = xmlAttribute(child, "for");
        if (id === void 0)
          return fail(child, "the attvalue has no for");
        const value = xmlAttribute(child, "value");
        if (value === void 0)
          return fail(child, "the attvalue has no value");
        const declaration = target.byId.get(id);
        if (declaration === void 0)
          return fail(child, `the for "${shownName(id)}" of the attvalue names no declared ${target.what} attribute`);
        if (given.has(declaration.name))
          fail(child, `the ${target.what} has two attvalue elements with the for "${shownName(id)}"`);
        given.set(declaration.name, value);
      }
    }
    const out = /* @__PURE__ */ new Map();
    for (const name of fixed) {
      const value = xmlAttribute(owner, name);
      if (value !== void 0)
        out.set(name, value);
    }
    for (const [name, value] of builder.values(target, given))
      out.set(name, value);
    return out;
  };
  const directionOf = (owner, attribute, fallback) => {
    const value = xmlAttribute(owner, attribute);
    if (value === void 0)
      return fallback;
    const direction2 = EDGE_DIRECTIONS.find((one) => one === value);
    return direction2 ?? fail(owner, `the ${attribute} "${shownName(value)}" must be directed, undirected or mutual`);
  };
  let direction = "undirected";
  const EDGE_LIST = /* @__PURE__ */ new Set(["edge"]);
  const EDGE_CHILDREN = /* @__PURE__ */ new Set(["attvalues"]);
  const readEdges = (list) => {
    for (const child of list.children) {
      if (skip(child, EDGE_LIST))
        continue;
      for (const inner of child.children)
        skip(inner, EDGE_CHILDREN);
      const own = directionOf(child, "type", direction);
      builder.edge(child, xmlAttribute(child, "source"), xmlAttribute(child, "target"), own, readValues(child, edgeClass, ["label", "weight"]));
    }
  };
  const NODE_LIST = /* @__PURE__ */ new Set(["node"]);
  const NODE_CHILDREN = /* @__PURE__ */ new Set(["attvalues", "nodes", "edges"]);
  const readNodes = (list, nodes2) => {
    for (const child of list.children) {
      if (skip(child, NODE_LIST))
        continue;
      const node = builder.node(child, xmlAttribute(child, "id"));
      node.attributes = readValues(child, nodeClass, ["label"]);
      nodes2.push(node);
      if (xmlAttribute(child, "pid") !== void 0)
        builder.ignore(PARENT_KIND, child);
      for (const inner of child.children) {
        if (skip(inner, NODE_CHILDREN))
          continue;
        if (inner.local === "nodes")
          readNodes(inner, node.nodes ??= []);
        else if (inner.local === "edges")
          readEdges(inner);
      }
    }
  };
  const TOP = /* @__PURE__ */ new Set(["graph", "meta"]);
  const graphs = [];
  for (const child of root.children)
    if (!skip(child, TOP) && child.local === "graph")
      graphs.push(child);
  const graph = graphs[0];
  if (graph === void 0)
    return fail(root, "the file holds no graph");
  direction = directionOf(graph, "defaultedgetype", "undirected");
  if (xmlAttribute(graph, "mode") === "dynamic")
    builder.ignore("the time of a dynamic graph", graph);
  const GRAPH_CHILDREN = /* @__PURE__ */ new Set(["attributes", "nodes", "edges"]);
  const lists = graph.children.filter((child) => !skip(child, GRAPH_CHILDREN));
  for (const list of lists)
    if (list.local === "attributes")
      readDeclarations(list);
  const nodes = [];
  for (const list of lists) {
    if (list.local === "nodes")
      readNodes(list, nodes);
    else if (list.local === "edges")
      readEdges(list);
  }
  const names = (fixed, target) => [.../* @__PURE__ */ new Set([...fixed, ...target.names])];
  const model = builder.finish(direction, nodes, names(["label"], nodeClass), names(["label", "weight"], edgeClass));
  if (graphs.length > 1)
    model.warnings.push(`the file holds ${graphs.length} graphs; the engine draws the first graph only`);
  return model;
}

// node_modules/@danielsimonjr/sciengjs/dist/network/render.js
function readNetwork(format, source) {
  return format === "graphml" ? readGraphml(source) : readGexf(source);
}
function networkFormat(type) {
  return type === "gexf" ? "gexf" : "graphml";
}
async function renderNetworkSvg(format, source, options = {}) {
  const settings = readNetworkOptions(options);
  const graph = readNetwork(format, source);
  const labelAttribute = selectLabel(graph, settings.label);
  checkLayoutLimits(graph.nodeCount, graph.edges.length, settings.layout);
  const written = networkToDot(graph, { layout: settings.layout, labelAttribute, rankdir: settings.rankdir });
  const drawn = await modelDotToSvg(written.dot, settings.layout);
  return { svg: drawn.svg, warnings: [...graph.warnings, ...written.warnings, ...drawn.warnings] };
}

export {
  readNetwork,
  networkFormat,
  renderNetworkSvg
};
