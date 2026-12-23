import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  attributeText,
  chain,
  inheritedAttributes,
  readSysmlOptions
} from "../chunk-4PEX4OJD.mjs";
import {
  parseSysml
} from "../chunk-6SAO4FTH.mjs";
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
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
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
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

// node_modules/@danielsimonjr/sciengjs/dist/sysml/structure.js
function members(rows) {
  return rows.length === 0 ? {} : { members: rows };
}
var rowsOf = (attributes) => attributes.map(attributeText);
function bdd(model, out) {
  for (const def of model.partDefs) {
    const inherited = inheritedAttributes(model, def).map((item) => `${attributeText(item.attribute)} (from ${item.from})`);
    const ports = def.ports.map((port) => `port ${port.name} : ${port.type}`);
    out.nodes.push({ id: def.name, kind: "part def", ...members([...rowsOf(def.attributes), ...inherited, ...ports]), line: def.line });
  }
  const plain = (kind, def) => {
    out.nodes.push({ id: def.name, kind, ...members(rowsOf(def.attributes)), line: def.line });
  };
  for (const def of model.portDefs)
    plain("port def", def);
  for (const def of model.interfaceDefs)
    plain("interface def", def);
  for (const def of model.partDefs) {
    for (const part of def.parts) {
      out.edges.push({ from: def.name, to: part.type, label: part.name, kind: "part", ...part.multiplicity === void 0 ? {} : { toLabel: part.multiplicity }, line: part.line });
    }
    if (def.base !== void 0)
      out.edges.push({ from: def.name, to: def.base, kind: "specializes", line: def.line });
  }
}
function ibd(model, rootName, out) {
  const root = model.partDefs.find((def) => def.name === rootName);
  if (root === void 0)
    throw new RenderError("E_INPUT", `the option root: ${rootName} names no part def`);
  const defs = chain(model, root);
  for (const part of defs.flatMap((def) => def.parts)) {
    const type = model.partDefs.find((def) => def.name === part.type);
    const ports = chain(model, type).flatMap((def) => def.ports).map((port) => `port ${port.name} : ${port.type}`);
    const label = `${part.name} : ${part.type}${part.multiplicity === void 0 ? "" : ` [${part.multiplicity}]`}`;
    out.nodes.push({ id: `part:${part.name}`, label, kind: "part", ...members(ports), line: part.line });
  }
  for (const port of defs.flatMap((def) => def.ports)) {
    out.nodes.push({ id: `port:${port.name}`, label: `${port.name} : ${port.type}`, kind: "port", line: port.line });
  }
  out.groups.push({ id: root.name, label: root.name, nodes: out.nodes.map((node) => node.id) });
  for (const connection of defs.flatMap((def) => def.connections)) {
    const { from, to } = connection;
    out.edges.push({
      from: from.part === void 0 ? `port:${from.port}` : `part:${from.part}`,
      to: to.part === void 0 ? `port:${to.port}` : `part:${to.part}`,
      ...connection.name === void 0 ? {} : { label: `${connection.name} : ${connection.def}` },
      kind: "connect",
      ...from.part === void 0 ? {} : { fromPort: from.port },
      ...to.part === void 0 ? {} : { toPort: to.port },
      line: connection.line
    });
  }
}
function requirements(model, out) {
  const id = (address) => `req:${address}`;
  const usage = (r, owner) => {
    out.nodes.push({ id: id(r.address), label: r.def === void 0 ? r.name : `${r.name} : ${r.def}`, kind: "requirement", ...members(rowsOf(r.attributes)), line: r.line });
    if (owner !== void 0)
      out.edges.push({ from: id(owner), to: id(r.address), kind: "contains", line: r.line });
    if (r.def !== void 0)
      out.edges.push({ from: id(r.address), to: id(r.def), kind: "defined by", line: r.line });
    for (const child of r.children)
      usage(child, r.address);
  };
  const def = (d) => {
    out.nodes.push({ id: id(d.name), label: d.name, kind: "requirement def", ...members(rowsOf(d.attributes)), line: d.line });
    if (d.base !== void 0)
      out.edges.push({ from: id(d.name), to: id(d.base), kind: "specializes", line: d.line });
    for (const child of d.children)
      usage(child, d.name);
  };
  model.requirementDefs.forEach(def);
  model.requirements.forEach((r) => usage(r, void 0));
  const seen = /* @__PURE__ */ new Set();
  for (const s of model.satisfies) {
    const element = `elem:${s.path}`;
    if (!seen.has(s.path)) {
      seen.add(s.path);
      const [defName, partName] = s.path.split(".");
      if (partName === void 0) {
        out.nodes.push({ id: element, label: defName, kind: "part def" });
      } else {
        const owner = model.partDefs.find((d) => d.name === defName);
        const part = chain(model, owner).flatMap((d) => d.parts).find((p) => p.name === partName);
        out.nodes.push({ id: element, label: `${part.name} : ${part.type}`, kind: "part" });
      }
    }
    out.edges.push({ from: element, to: id(s.requirement), kind: "satisfy", line: s.line });
  }
}
function sysmlToGraph(model, options) {
  const parts = { nodes: [], edges: [], groups: [] };
  if (options.view === "bdd")
    bdd(model, parts);
  else if (options.view === "ibd")
    ibd(model, options.root, parts);
  else
    requirements(model, parts);
  const root = options.view === "ibd" ? { root: options.root } : {};
  return { schema: "graph", version: STRUCTURE_VERSION, source: "sysml", diagram: options.view, ...root, directed: options.view !== "ibd", ...parts };
}

// node_modules/@danielsimonjr/sciengjs/dist/sysml/backend-json.js
async function render(request) {
  const options = readSysmlOptions(request.options);
  const model = parseSysml(sourceText(request.source), options.lenient);
  const out = writeStructure(sysmlToGraph(model, options), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(model.warnings, out.warnings) };
}
export {
  render
};
