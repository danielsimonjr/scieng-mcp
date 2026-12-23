import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  baseChain
} from "./chunk-6SAO4FTH.mjs";
import {
  SYSML_VIEWS
} from "./chunk-DW5PAEF6.mjs";
import {
  escapeDot,
  escapeRecord
} from "./chunk-XZ2F7JX4.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/sysml/views.js
var VIEWS = SYSML_VIEWS;
function readSysmlOptions(options) {
  const out = { view: "bdd", root: void 0, lenient: false };
  for (const [key, value] of Object.entries(options)) {
    if (value === void 0)
      continue;
    if (key === "lenient") {
      if (typeof value !== "boolean")
        throw new RenderError("E_INPUT", "option lenient must be true or false");
      out.lenient = value;
    } else if (key === "view") {
      if (!VIEWS.includes(value))
        throw new RenderError("E_INPUT", "option view must be bdd, ibd or requirements");
      out.view = value;
    } else if (key === "root") {
      if (typeof value !== "string")
        throw new RenderError("E_INPUT", "option root must be the name of a part def");
      out.root = value;
    } else {
      throw new RenderError("E_INPUT", `sysml takes no option ${key}`);
    }
  }
  if (out.view === "ibd" && out.root === void 0)
    throw new RenderError("E_INPUT", "the ibd view needs the option root");
  if (out.view !== "ibd" && out.root !== void 0)
    throw new RenderError("E_INPUT", "the option root is only for the ibd view");
  return out;
}
function sysmlToDot(model, options) {
  const out = ["digraph sysml {"];
  if (options.view === "bdd")
    bdd(model, out);
  else if (options.view === "ibd")
    ibd(model, options.root, out);
  else
    requirements(model, out);
  out.push("}");
  return out.join("\n") + "\n";
}
var q = (text) => `"${escapeDot(text)}"`;
function attributeText(a) {
  return `${a.name}${a.type === void 0 ? "" : ` : ${a.type}`}${a.value === void 0 ? "" : ` = ${a.value}`}`;
}
var field = (text) => escapeRecord(text).replace(/&/g, "&amp;");
function record(head, ...compartments) {
  const fields = [head, ...compartments.filter((c) => c.length > 0).map((c) => c.map((l) => `${field(l)}\\l`).join(""))];
  return `{${fields.join("|")}}`;
}
function defHead(kind, name) {
  return `${kind}\\n${escapeRecord(name)}`;
}
var INHERITED_COLOR = "gray50";
function htmlText(text) {
  return text.replace(/\\/g, "\\\\").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function inheritedAttributes(model, def) {
  const shown = new Set(def.attributes.map((a) => a.name));
  const out = [];
  for (const base of chain(model, def).slice(1)) {
    for (const attribute of base.attributes) {
      if (shown.has(attribute.name))
        continue;
      shown.add(attribute.name);
      out.push({ attribute, from: base.name });
    }
  }
  return out;
}
function bddNode(kind, name, own, inherited, ports) {
  const rows = (lines, color) => lines.map((l) => (color === void 0 ? htmlText(l) : `<FONT COLOR="${color}">${htmlText(l)}</FONT>`) + '<BR ALIGN="LEFT"/>').join("");
  const cells = [`<TR><TD>${kind}<BR/>${htmlText(name)}</TD></TR>`];
  const attributes = rows(own) + rows(inherited, INHERITED_COLOR);
  if (attributes !== "")
    cells.push(`<HR/><TR><TD ALIGN="LEFT" BALIGN="LEFT">${attributes}</TD></TR>`);
  if (ports.length > 0)
    cells.push(`<HR/><TR><TD ALIGN="LEFT" BALIGN="LEFT">${rows(ports)}</TD></TR>`);
  return `  ${q(name)} [label=<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="4">${cells.join("")}</TABLE>>];`;
}
function bdd(model, out) {
  out.push("  rankdir=TB;", "  node [shape=none, margin=0];");
  for (const def of model.partDefs) {
    const ports = def.ports.map((p) => `port ${p.name} : ${p.type}`);
    const inherited = inheritedAttributes(model, def).map((i) => `${attributeText(i.attribute)} (from ${i.from})`);
    out.push(bddNode("part def", def.name, def.attributes.map(attributeText), inherited, ports));
  }
  const plain = (kind, def) => {
    out.push(bddNode(kind, def.name, def.attributes.map(attributeText), [], []));
  };
  for (const def of model.portDefs)
    plain("port def", def);
  for (const def of model.interfaceDefs)
    plain("interface def", def);
  for (const def of model.partDefs) {
    for (const part of def.parts) {
      const name = part.multiplicity === void 0 ? part.name : `${part.name} [${part.multiplicity}]`;
      out.push(`  ${q(def.name)} -> ${q(part.type)} [dir=both, arrowtail=diamond, arrowhead=none, headlabel=${q(name)}];`);
    }
    if (def.base !== void 0)
      out.push(`  ${q(def.name)} -> ${q(def.base)} [arrowhead=empty];`);
  }
}
function chain(model, def) {
  return baseChain(model.partDefs, def);
}
function ibd(model, rootName, out) {
  const root = model.partDefs.find((d) => d.name === rootName);
  if (root === void 0)
    throw new RenderError("E_INPUT", `the option root: ${rootName} names no part def`);
  const defs = chain(model, root);
  out.push("  rankdir=LR;", "  subgraph cluster_root {", `    label=${q(root.name)};`);
  for (const part of defs.flatMap((d) => d.parts)) {
    const type = model.partDefs.find((d) => d.name === part.type);
    const ports = chain(model, type).flatMap((d) => d.ports).map((p) => `<${p.name}> ${escapeRecord(p.name)}`);
    const head = escapeRecord(`${part.name} : ${part.type}${part.multiplicity === void 0 ? "" : ` [${part.multiplicity}]`}`);
    const label = ports.length === 0 ? `{${head}}` : `{${head}|{${ports.join("|")}}}`;
    out.push(`    ${q(`part:${part.name}`)} [shape=record, label="${label}"];`);
  }
  for (const port of defs.flatMap((d) => d.ports)) {
    out.push(`    ${q(`port:${port.name}`)} [shape=box, label=${q(`${port.name} : ${port.type}`)}];`);
  }
  out.push("  }");
  const end = (e) => e.part === void 0 ? q(`port:${e.port}`) : `${q(`part:${e.part}`)}:${q(e.port)}`;
  for (const c of defs.flatMap((d) => d.connections)) {
    const label = c.name === void 0 ? "" : `, label=${q(`${c.name} : ${c.def}`)}`;
    out.push(`  ${end(c.from)} -> ${end(c.to)} [dir=none${label}];`);
  }
}
function requirements(model, out) {
  out.push("  rankdir=TB;");
  const id = (address) => q(`req:${address}`);
  const node = (address, label) => {
    out.push(`  ${id(address)} [shape=record, label="${label}"];`);
  };
  const edges = [];
  const usage = (r, owner) => {
    const head = defHead("requirement", r.def === void 0 ? r.name : `${r.name} : ${r.def}`);
    node(r.address, record(head, r.attributes.map(attributeText)));
    if (owner !== void 0)
      edges.push(`  ${id(owner)} -> ${id(r.address)} [dir=both, arrowtail=odot, arrowhead=none];`);
    if (r.def !== void 0)
      edges.push(`  ${id(r.address)} -> ${id(r.def)} [style=dashed, arrowhead=normal];`);
    for (const child of r.children)
      usage(child, r.address);
  };
  const def = (d) => {
    node(d.name, record(defHead("requirement def", d.name), d.attributes.map(attributeText)));
    if (d.base !== void 0)
      edges.push(`  ${id(d.name)} -> ${id(d.base)} [arrowhead=empty];`);
    for (const child of d.children)
      usage(child, d.name);
  };
  model.requirementDefs.forEach(def);
  model.requirements.forEach((r) => usage(r, void 0));
  const seen = /* @__PURE__ */ new Set();
  for (const s of model.satisfies) {
    const element = q(`elem:${s.path}`);
    if (!seen.has(s.path)) {
      seen.add(s.path);
      const [defName, partName] = s.path.split(".");
      if (partName === void 0) {
        out.push(`  ${element} [shape=record, label="${record(defHead("part def", defName))}"];`);
      } else {
        const owner = model.partDefs.find((d) => d.name === defName);
        const part = chain(model, owner).flatMap((d) => d.parts).find((p) => p.name === partName);
        out.push(`  ${element} [shape=box, label=${q(`${part.name} : ${part.type}`)}];`);
      }
    }
    edges.push(`  ${element} -> ${id(s.requirement)} [style=dashed, arrowhead=open, label="<<satisfy>>"];`);
  }
  out.push(...edges);
}

export {
  readSysmlOptions,
  sysmlToDot,
  attributeText,
  inheritedAttributes,
  chain
};
