import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MODELICA_CLASS_MAX,
  MODELICA_LAYOUTS,
  MODELICA_VIEWS
} from "./chunk-DW5PAEF6.mjs";
import {
  STRUCTURE_VERSION
} from "./chunk-SJ36Y2OS.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/modelica/structure.js
var MAX_MODELICA_NODES = 500;
var MAX_MODELICA_EDGES = 1e3;
function readModelicaOptions(options) {
  const out = { className: void 0, view: "connections", layout: "auto" };
  for (const [key, value] of Object.entries(options)) {
    if (value === void 0)
      continue;
    if (key === "class") {
      if (typeof value !== "string" || value.length < 1 || value.length > MODELICA_CLASS_MAX) {
        throw new RenderError("E_INPUT", `option class must be a string of 1 to ${MODELICA_CLASS_MAX} characters`);
      }
      out.className = value;
    } else if (key === "view") {
      if (!MODELICA_VIEWS.includes(value))
        throw new RenderError("E_INPUT", "option view must be connections, inheritance or package");
      out.view = value;
    } else if (key === "layout") {
      if (!MODELICA_LAYOUTS.includes(value))
        throw new RenderError("E_INPUT", "option layout must be auto or placement");
      out.layout = value;
    } else {
      throw new RenderError("E_INPUT", `modelica takes no option ${key}`);
    }
  }
  if (out.view !== "connections" && out.className !== void 0)
    throw new RenderError("E_INPUT", "the option class is only for the view connections");
  if (out.view !== "connections" && out.layout === "placement")
    throw new RenderError("E_INPUT", "the option layout: placement is only for the view connections");
  return out;
}
function entries(model) {
  const out = [];
  const stack = model.classes.map((cls) => ({ cls, parent: void 0 })).reverse();
  for (let entry = stack.pop(); entry !== void 0; entry = stack.pop()) {
    out.push(entry);
    for (let i = entry.cls.classes.length - 1; i >= 0; i -= 1)
      stack.push({ cls: entry.cls.classes[i], parent: entry });
  }
  return out;
}
function selectClass(model, className) {
  const classes = entries(model).map((entry) => entry.cls);
  if (className !== void 0) {
    const named = classes.find((cls) => cls.qualified === className);
    if (named === void 0)
      throw new RenderError("E_INPUT", `the option class: ${className} names no class of the source`);
    return named;
  }
  const found = classes.find((cls) => cls.connects.length > 0) ?? classes.find((cls) => cls.components.length > 0);
  if (found === void 0)
    throw new RenderError("E_INPUT", "the source holds no class with a component");
  return found;
}
function componentAttributes(c) {
  const out = { type: c.type };
  if (c.prefixes.length > 0)
    out.prefixes = c.prefixes.join(" ");
  if (c.subscripts !== void 0)
    out.subscripts = c.subscripts;
  if (c.modification !== void 0)
    out.modification = c.modification;
  if (c.condition !== void 0)
    out.condition = c.condition;
  if (c.description !== void 0)
    out.description = c.description;
  if (c.protected)
    out.protected = "true";
  if (c.placement !== void 0) {
    out.x = String(c.placement.x);
    out.y = String(c.placement.y);
    out.width = String(c.placement.width);
    out.height = String(c.placement.height);
  }
  return out;
}
function connections(cls, layout, warnings) {
  const placed = layout === "placement";
  const ends = cls.connects.flatMap((connect) => [connect.from, connect.to]);
  const ports = /* @__PURE__ */ new Map();
  for (const end of ends) {
    const list = ports.get(end.component) ?? [];
    if (end.port !== "" && !list.includes(end.port))
      list.push(end.port);
    ports.set(end.component, list);
  }
  const members = (id) => {
    const list = ports.get(id);
    return list === void 0 || list.length === 0 ? {} : { members: list };
  };
  const nodes = [];
  let hidden = 0;
  for (const c of cls.components) {
    if (placed && c.placement === void 0) {
      if (ports.has(c.name)) {
        throw inputError(c.line, `the placement layout needs a readable placement of the component ${c.name}, because a connect names it`, c.column);
      }
      hidden += 1;
      continue;
    }
    nodes.push({ id: c.name, label: `${c.name}${c.subscripts ?? ""} : ${c.type}`, kind: "component", ...members(c.name), attributes: componentAttributes(c), line: c.line });
  }
  const undeclared = /* @__PURE__ */ new Set();
  for (const end of ends) {
    if (end.declared || undeclared.has(end.component))
      continue;
    if (placed) {
      throw inputError(end.line, `the placement layout has no position for ${end.component}, because the class ${cls.name} does not declare it`, end.column);
    }
    undeclared.add(end.component);
    nodes.push({ id: end.component, label: end.component, kind: "undeclared", ...members(end.component), line: end.line });
  }
  if (nodes.length === 0) {
    throw new RenderError("E_INPUT", placed ? `the class ${cls.name} has no component with a readable placement` : `the class ${cls.qualified} has no component to draw`);
  }
  if (hidden > 0)
    warnings.push(`the placement layout does not draw each component with no readable placement (${hidden} in the class)`);
  const edges = cls.connects.map((connect) => ({
    from: connect.from.component,
    to: connect.to.component,
    kind: "connect",
    ...connect.from.port === "" ? {} : { fromPort: connect.from.port },
    ...connect.to.port === "" ? {} : { toPort: connect.to.port },
    ...connect.conditional ? { attributes: { conditional: "true" } } : {},
    line: connect.line
  }));
  return { name: cls.qualified, nodes, edges, groups: [{ id: cls.qualified, label: cls.qualified, nodes: nodes.map((node) => node.id) }] };
}
function inheritance(model) {
  const all = entries(model);
  const byName = new Map(all.map((entry) => [entry.cls.qualified, entry.cls]));
  const nodes = /* @__PURE__ */ new Map();
  const edges = [];
  const classNode = (cls) => {
    if (!nodes.has(cls.qualified))
      nodes.set(cls.qualified, { id: cls.qualified, label: cls.qualified, kind: cls.kind, line: cls.line });
    return cls.qualified;
  };
  const resolve = (name, from) => {
    if (name.startsWith("."))
      return byName.get(name.slice(1));
    for (let scope = from; scope !== void 0; scope = scope.parent) {
      const found = byName.get(`${scope.cls.qualified}.${name}`);
      if (found !== void 0)
        return found;
    }
    return byName.get(name);
  };
  for (const entry of all) {
    for (const base of entry.cls.bases) {
      const from = classNode(entry.cls);
      const target = resolve(base.name, entry);
      let to = `external:${base.name}`;
      if (target !== void 0)
        to = classNode(target);
      else if (!nodes.has(to))
        nodes.set(to, { id: to, label: base.name, kind: "external" });
      edges.push({ from, to, kind: "extends", line: base.line });
    }
  }
  if (edges.length === 0)
    throw new RenderError("E_INPUT", "the source holds no extends clause");
  return { nodes: [...nodes.values()], edges, groups: [] };
}
function packages(model) {
  const nodes = [];
  const edges = [];
  for (const { cls, parent } of entries(model)) {
    nodes.push({ id: cls.qualified, label: cls.name, kind: cls.kind, ...cls.definition === void 0 ? {} : { attributes: { definition: cls.definition } }, line: cls.line });
    if (parent !== void 0)
      edges.push({ from: parent.cls.qualified, to: cls.qualified, kind: "contains", line: cls.line });
  }
  return { nodes, edges, groups: [] };
}
function modelicaToGraph(model, options) {
  const warnings = [];
  const parts = options.view === "connections" ? connections(selectClass(model, options.className), options.layout, warnings) : options.view === "inheritance" ? inheritance(model) : packages(model);
  if (parts.nodes.length > MAX_MODELICA_NODES)
    throw new RenderError("E_LIMIT", `the view has more than ${MAX_MODELICA_NODES} nodes`);
  if (parts.edges.length > MAX_MODELICA_EDGES)
    throw new RenderError("E_LIMIT", `the view has more than ${MAX_MODELICA_EDGES} edges`);
  const graph = { schema: "graph", version: STRUCTURE_VERSION, source: "modelica", diagram: options.view, directed: options.view !== "connections", ...parts };
  return { graph, warnings };
}

export {
  readModelicaOptions,
  modelicaToGraph
};
