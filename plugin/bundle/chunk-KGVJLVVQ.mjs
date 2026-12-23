import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readXml,
  shownName,
  xmlAttribute,
  xmlLines,
  xmlPosition
} from "./chunk-EFQUZZHH.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dmn/model.js
var DMN_NAMESPACES = {
  "1.1": "http://www.omg.org/spec/DMN/20151101/dmn.xsd",
  "1.2": "http://www.omg.org/spec/DMN/20180521/MODEL/",
  "1.3": "https://www.omg.org/spec/DMN/20191111/MODEL/"
};
var MAX_DMN_RULES = 500;
var MAX_DMN_COLUMNS = 32;
var MAX_DMN_CELL = 1e3;
var NODE_KINDS = /* @__PURE__ */ new Map([
  ["decision", "decision"],
  ["inputData", "input"],
  ["businessKnowledgeModel", "knowledge"],
  ["knowledgeSource", "source"]
]);
var REQUIREMENTS = /* @__PURE__ */ new Map([
  [
    "informationRequirement",
    {
      kind: "information",
      children: /* @__PURE__ */ new Map([
        ["requiredDecision", "decision"],
        ["requiredInput", "input"]
      ])
    }
  ],
  ["knowledgeRequirement", { kind: "knowledge", children: /* @__PURE__ */ new Map([["requiredKnowledge", "knowledge"]]) }],
  [
    "authorityRequirement",
    {
      kind: "authority",
      children: /* @__PURE__ */ new Map([
        ["requiredAuthority", "source"],
        ["requiredDecision", "decision"],
        ["requiredInput", "input"]
      ])
    }
  ]
]);
var KIND_NAMES = {
  decision: "a decision",
  input: "an input data element",
  knowledge: "a business knowledge model",
  source: "a knowledge source"
};
var HIT_POLICIES = /* @__PURE__ */ new Map([
  ["UNIQUE", "U"],
  ["ANY", "A"],
  ["PRIORITY", "P"],
  ["FIRST", "F"],
  ["RULE ORDER", "R"],
  ["OUTPUT ORDER", "O"],
  ["COLLECT", "C"]
]);
var AGGREGATIONS = /* @__PURE__ */ new Map([
  ["SUM", "+"],
  ["COUNT", "#"],
  ["MIN", "<"],
  ["MAX", ">"]
]);
var NO_SHAPE = /* @__PURE__ */ new Set([
  "description",
  "extensionElements",
  "import",
  "itemDefinition",
  "elementCollection",
  "performanceIndicator",
  "organizationUnit"
]);
var NOT_LOGIC = /* @__PURE__ */ new Set([
  "description",
  "extensionElements",
  "question",
  "allowedAnswers",
  "variable",
  "informationRequirement",
  "knowledgeRequirement",
  "authorityRequirement",
  "supportedObjective",
  "impactedPerformanceIndicator",
  "decisionMaker",
  "decisionOwner",
  "usingProcess",
  "usingTask"
]);
function readDmn(source) {
  const document = readXml(source);
  const warnings = [...document.warnings];
  const failWith = (code, element, message) => {
    const position = xmlPosition(source, element.offset);
    throw new RenderError(code, `line ${position.line}: ${message}`, position);
  };
  const fail = (element, message) => failWith("E_INPUT", element, message);
  const overLimit = (element, message) => failWith("E_LIMIT", element, message);
  const root = document.root;
  const version = Object.keys(DMN_NAMESPACES).find((key) => DMN_NAMESPACES[key] === root.namespace);
  if (version === void 0 || root.local !== "definitions") {
    return fail(root, `the root element must be definitions in a DMN namespace: ${Object.values(DMN_NAMESPACES).join(", ")}`);
  }
  const namespace = root.namespace;
  const children = (element, local) => element.children.filter((child) => child.namespace === namespace && child.local === local);
  const textOf = (element, what) => {
    const holder = element === void 0 ? void 0 : children(element, "text")[0];
    if (holder === void 0)
      return "";
    const text = holder.text.trim();
    if (text.length > MAX_DMN_CELL)
      overLimit(holder, `the text of ${what} has ${text.length} characters; the limit is ${MAX_DMN_CELL}`);
    return text;
  };
  const header = (element, attribute) => {
    const value = (xmlAttribute(element, attribute) ?? "").trim();
    if (value.length > MAX_DMN_CELL)
      overLimit(element, `the ${attribute} of the ${element.local} has ${value.length} characters; the limit is ${MAX_DMN_CELL}`);
    return value;
  };
  const readTable = (table) => {
    const policyName = xmlAttribute(table, "hitPolicy") ?? "UNIQUE";
    const letter = HIT_POLICIES.get(policyName);
    if (letter === void 0)
      return fail(table, `the hitPolicy "${shownName(policyName)}" is not one of ${[...HIT_POLICIES.keys()].join(", ")}`);
    let policy = letter;
    let collected;
    const aggregation = xmlAttribute(table, "aggregation");
    if (aggregation !== void 0) {
      const sign = AGGREGATIONS.get(aggregation);
      if (sign === void 0)
        fail(table, `the aggregation "${shownName(aggregation)}" is not one of ${[...AGGREGATIONS.keys()].join(", ")}`);
      else if (policyName === "COLLECT") {
        policy += sign;
        collected = aggregation;
      } else
        warnings.push(`line ${xmlPosition(source, table.offset).line}: the engine ignores the aggregation of a table with the hit policy ${policyName}`);
    }
    const orientation = xmlAttribute(table, "preferredOrientation");
    if (orientation !== void 0 && orientation !== "Rule-as-Row") {
      warnings.push(`line ${xmlPosition(source, table.offset).line}: the engine draws each rule as a row, not as ${shownName(orientation)}`);
    }
    const inputElements = children(table, "input");
    const outputElements = children(table, "output");
    const annotationElements = children(table, "annotation");
    const ruleElements = children(table, "rule");
    if (outputElements.length === 0)
      fail(table, "the decision table has no output");
    if (ruleElements.length > MAX_DMN_RULES) {
      overLimit(ruleElements[MAX_DMN_RULES], `the decision table has ${ruleElements.length} rules; the limit is ${MAX_DMN_RULES}`);
    }
    const typeOf = (element) => {
      const typeRef = element === void 0 ? "" : header(element, "typeRef");
      return typeRef === "" ? {} : { typeRef };
    };
    const inputs = inputElements.map((input) => {
      const expression = children(input, "inputExpression")[0];
      return { label: header(input, "label"), expression: textOf(expression, "an input expression"), ...typeOf(expression) };
    });
    const outputs = outputElements.map((output) => ({ label: header(output, "label"), name: header(output, "name"), ...typeOf(output) }));
    const annotations = annotationElements.map((annotation) => header(annotation, "name"));
    const checkColumns = (element) => {
      const count = inputs.length + outputs.length + annotations.length;
      if (count > MAX_DMN_COLUMNS)
        overLimit(element, `the decision table has ${count} columns; the limit is ${MAX_DMN_COLUMNS}`);
    };
    checkColumns(table);
    const rules = ruleElements.map((rule) => {
      const inputEntries = children(rule, "inputEntry");
      const outputEntries = children(rule, "outputEntry");
      const annotationEntries = children(rule, "annotationEntry");
      if (inputEntries.length !== inputs.length)
        fail(rule, `the rule has ${inputEntries.length} input entries; the table has ${inputs.length} inputs`);
      if (outputEntries.length !== outputs.length)
        fail(rule, `the rule has ${outputEntries.length} output entries; the table has ${outputs.length} outputs`);
      while (annotations.length < annotationEntries.length)
        annotations.push("");
      checkColumns(rule);
      return {
        inputs: inputEntries.map((entry) => textOf(entry, "an input entry")),
        outputs: outputEntries.map((entry) => textOf(entry, "an output entry")),
        annotations: annotationEntries.map((entry) => textOf(entry, "an annotation entry"))
      };
    });
    return { policy, hitPolicy: policyName, ...collected === void 0 ? {} : { aggregation: collected }, inputs, outputs, annotations, rules };
  };
  const nodes = [];
  const byId = /* @__PURE__ */ new Map();
  const holders = [];
  const unknown = /* @__PURE__ */ new Map();
  const note = (name, element, what) => {
    const entry = unknown.get(name);
    if (entry === void 0)
      unknown.set(name, { element, count: 1, what });
    else
      entry.count += 1;
  };
  let positions = false;
  for (const child of root.children) {
    if (child.namespace !== namespace) {
      if (child.local === "DMNDI")
        positions = true;
      continue;
    }
    const kind = NODE_KINDS.get(child.local);
    if (kind === void 0) {
      if (!NO_SHAPE.has(child.local))
        note(`element ${child.local}`, child, (count) => `the engine does not draw the element ${shownName(child.local)} (${count} in the file)`);
      continue;
    }
    const id = xmlAttribute(child, "id");
    const node = { key: nodes.length, kind, name: xmlAttribute(child, "name") ?? id ?? "" };
    if (id !== void 0) {
      if (byId.has(id))
        fail(child, `the id "${shownName(id)}" is on two elements of the file`);
      node.id = id;
      byId.set(id, node);
    }
    nodes.push(node);
    if (kind !== "input")
      holders.push({ element: child, key: node.key });
    if (kind !== "decision")
      continue;
    const table = children(child, "decisionTable")[0];
    if (table !== void 0) {
      node.table = readTable(table);
      continue;
    }
    const logic = child.children.find((part) => part.namespace === namespace && !NOT_LOGIC.has(part.local));
    if (logic !== void 0)
      note(`logic ${logic.local}`, logic, (count) => `the engine draws no table for the logic ${shownName(logic.local)} (${count} in the file)`);
  }
  if (nodes.length === 0)
    fail(root, "the file holds no decision, no input data, no business knowledge model and no knowledge source");
  const requirements = [];
  let external = 0;
  let firstExternal;
  for (const { element, key } of holders) {
    for (const child of element.children) {
      const requirement = child.namespace === namespace ? REQUIREMENTS.get(child.local) : void 0;
      if (requirement === void 0)
        continue;
      const named = child.children.find((part) => part.namespace === namespace && requirement.children.has(part.local));
      if (named === void 0)
        return fail(child, `the ${child.local} has no ${[...requirement.children.keys()].join(", no ")}`);
      const href = xmlAttribute(named, "href");
      if (href === void 0)
        return fail(named, `the ${named.local} has no href`);
      if (!href.startsWith("#")) {
        external += 1;
        firstExternal ??= named;
        continue;
      }
      const target = byId.get(href.slice(1));
      if (target === void 0)
        return fail(named, `the href "${shownName(href)}" of the ${named.local} names no element of the file`);
      const wanted = requirement.children.get(named.local);
      if (target.kind !== wanted)
        fail(named, `the href "${shownName(href)}" of the ${named.local} names ${KIND_NAMES[target.kind]}, not ${KIND_NAMES[wanted]}`);
      requirements.push({ kind: requirement.kind, from: target.key, to: key });
    }
  }
  if (positions)
    warnings.push("the engine does not use the diagram positions of the file; the engine sets the layout");
  if (firstExternal !== void 0) {
    warnings.push(`line ${xmlPosition(source, firstExternal.offset).line}: the engine draws no requirement for an href to another file (${external} in the file)`);
  }
  const kinds = [...unknown.values()];
  const lines = xmlLines(source, kinds.map((kind) => kind.element.offset));
  kinds.forEach(({ count, what }, index) => {
    warnings.push(`line ${lines[index]}: ${what(count)}`);
  });
  return { version, name: xmlAttribute(root, "name") ?? "", nodes, requirements, warnings };
}

export {
  DMN_NAMESPACES,
  MAX_DMN_RULES,
  MAX_DMN_COLUMNS,
  MAX_DMN_CELL,
  readDmn
};
