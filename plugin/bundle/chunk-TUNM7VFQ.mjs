import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readXml,
  shownName,
  xmlAttribute,
  xmlLines,
  xmlPosition
} from "./chunk-EFQUZZHH.mjs";
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cmmn/model.js
var CMMN_NAMESPACE = "http://www.omg.org/spec/CMMN/20151109/MODEL";
var MAX_CMMN_ITEMS = 500;
var MAX_CMMN_ARROWS = 1e3;
var MAX_CMMN_ID = 256;
var MAX_CMMN_LABEL = 256;
var DEFINITION_KINDS = ["stage", "task", "humanTask", "processTask", "caseTask", "decisionTask", "milestone", "eventListener", "timerEventListener", "userEventListener"];
var NO_SHAPE = /* @__PURE__ */ new Set(["documentation", "extensionElements", "defaultControl"]);
var BLANK = /[ \t\n\r]/;
var BLANKS = /[ \t\n\r]+/g;
function readCmmn(source) {
  const document = readXml(source);
  const warnings = [...document.warnings];
  const fail = (element, message) => {
    const position = xmlPosition(source, element.offset);
    throw inputError(position.line, message, position.column);
  };
  const overLimit = (element, message) => {
    const position = xmlPosition(source, element.offset);
    throw new RenderError("E_LIMIT", `line ${position.line}: ${message}`, position);
  };
  const isCmmn = (element, local) => element.namespace === CMMN_NAMESPACE && element.local === local;
  const childrenOf = (element, local) => element.children.filter((child) => isCmmn(child, local));
  const root = document.root;
  if (!isCmmn(root, "definitions"))
    fail(root, `the root element must be definitions in the namespace ${CMMN_NAMESPACE}`);
  const cases = childrenOf(root, "case");
  const first = cases[0] ?? fail(root, "the file holds no case");
  const plans = childrenOf(first, "casePlanModel");
  const planElement = plans[0] ?? fail(first, "the case holds no casePlanModel");
  if (plans.length > 1)
    fail(plans[1], "the case holds two casePlanModel elements");
  const ids = /* @__PURE__ */ new Set();
  const definitions = /* @__PURE__ */ new Map();
  const planItems = /* @__PURE__ */ new Map();
  const sentries = /* @__PURE__ */ new Map();
  const files = /* @__PURE__ */ new Map();
  const exits = /* @__PURE__ */ new Set();
  const stages = [];
  const allPlanItems = [];
  const references = [];
  const unknown = /* @__PURE__ */ new Map();
  const lines = [];
  let itemCount = 0;
  const readId = (element) => {
    const id = xmlAttribute(element, "id");
    if (id === void 0)
      return "";
    if (id === "")
      fail(element, `the id of the ${element.local} is empty`);
    if (BLANK.test(id))
      fail(element, `the id of the ${element.local} holds a blank`);
    if (id.length > MAX_CMMN_ID)
      overLimit(element, `the id of the ${element.local} has ${id.length} characters; the limit is ${MAX_CMMN_ID}`);
    if (ids.has(id))
      fail(element, `the id "${shownName(id)}" is on two elements of the case`);
    ids.add(id);
    return id;
  };
  const readName = (element) => {
    const name = xmlAttribute(element, "name");
    if (name !== void 0 && name.length > MAX_CMMN_LABEL)
      overLimit(element, `the name of the ${element.local} has ${name.length} characters; the limit is ${MAX_CMMN_LABEL}`);
    return name;
  };
  const labelText = (parent, local, what) => {
    const element = parent === void 0 ? void 0 : childrenOf(parent, local)[0];
    if (element === void 0)
      return "";
    const text = element.text.replace(BLANKS, " ").trim();
    if (text.length > MAX_CMMN_LABEL)
      overLimit(element, `the ${what} of the sentry has ${text.length} characters; the limit is ${MAX_CMMN_LABEL}`);
    return text;
  };
  const countItem = (element) => {
    itemCount += 1;
    if (itemCount > MAX_CMMN_ITEMS)
      overLimit(element, `the case holds more than ${MAX_CMMN_ITEMS} items`);
  };
  const newItem = (element, kind, id, definition, name) => {
    const item = { key: 0, last: 0, kind, id, definition, name, required: false, repetition: false, manualActivation: false, autoComplete: false, children: [], line: 0 };
    lines.push({ offset: element.offset, set: (line) => item.line = line });
    return item;
  };
  const autoComplete = (element) => {
    const value = xmlAttribute(element, "autoComplete") ?? "false";
    if (!["true", "false", "1", "0"].includes(value))
      fail(element, `the autoComplete "${shownName(value)}" of the ${element.local} is not true, false, 1 or 0`);
    return value === "true" || value === "1";
  };
  const readCriterion = (element, exit) => {
    const id = readId(element);
    if (exit && id !== "")
      exits.add(id);
    const criterion = { element, exit };
    const ref = xmlAttribute(element, "sentryRef") ?? fail(element, `the ${element.local} has no sentryRef`);
    references.push(() => {
      criterion.sentry = sentries.get(ref) ?? fail(element, `the sentryRef "${shownName(ref)}" of the ${element.local} names no sentry of the case`);
    });
    return criterion;
  };
  const readSentry = (element) => {
    const sentry = { id: readId(element), onParts: [], condition: "" };
    if (sentry.id !== "")
      sentries.set(sentry.id, sentry);
    for (const child of element.children) {
      const file = isCmmn(child, "caseFileItemOnPart");
      if (!file && !isCmmn(child, "planItemOnPart"))
        continue;
      readId(child);
      const ref = xmlAttribute(child, "sourceRef") ?? fail(child, `the ${child.local} has no sourceRef`);
      const part = { element: child, event: labelText(child, "standardEvent", "event"), source: () => void 0 };
      const exitRef = xmlAttribute(child, "exitCriterionRef");
      references.push(() => {
        if (file) {
          const item = files.get(ref) ?? fail(child, `the sourceRef "${shownName(ref)}" of the caseFileItemOnPart names no case file item of the case`);
          part.source = () => item;
        } else {
          const planItem = planItems.get(ref) ?? fail(child, `the sourceRef "${shownName(ref)}" of the planItemOnPart names no plan item of the case`);
          part.source = () => planItem.item;
        }
        if (exitRef !== void 0 && !exits.has(exitRef))
          fail(child, `the exitCriterionRef "${shownName(exitRef)}" of the planItemOnPart names no exit criterion of the case`);
      });
      sentry.onParts.push(part);
    }
    const ifParts = childrenOf(element, "ifPart");
    if (ifParts.length > 1)
      fail(ifParts[1], "the sentry has two ifPart elements");
    sentry.condition = labelText(ifParts[0], "condition", "condition");
  };
  const readPlanItem = (element, owner) => {
    countItem(element);
    const planItem = { element, id: readId(element), owner, criteria: [] };
    readName(element);
    if (planItem.id !== "")
      planItems.set(planItem.id, planItem);
    const ref = xmlAttribute(element, "definitionRef") ?? fail(element, "the plan item has no definitionRef");
    for (const child of element.children) {
      if (isCmmn(child, "entryCriterion"))
        planItem.criteria.push(readCriterion(child, false));
      else if (isCmmn(child, "exitCriterion"))
        planItem.criteria.push(readCriterion(child, true));
    }
    references.push(() => {
      const definition = definitions.get(ref) ?? fail(element, `the definitionRef "${shownName(ref)}" of the plan item names no definition of the case`);
      planItem.definition = definition;
      if (definition.kind !== "stage")
        return;
      if (definition.planItem !== void 0)
        fail(element, `the stage "${shownName(ref)}" has two plan items; the engine draws one plan item of a stage`);
      definition.planItem = planItem;
    });
    owner.planItems.push(planItem);
    allPlanItems.push(planItem);
  };
  const readDefinition = (element, kind) => {
    const definition = { element, kind, id: readId(element), name: readName(element) ?? "", autoComplete: false, planItems: [] };
    if (kind !== "casePlanModel" && definition.id !== "")
      definitions.set(definition.id, definition);
    return definition;
  };
  const rootCriteria = [];
  const readStage = (stage) => {
    stage.autoComplete = autoComplete(stage.element);
    for (const child of stage.element.children) {
      const known = child.namespace === CMMN_NAMESPACE;
      const local = child.local;
      if (known && local === "planItem") {
        readPlanItem(child, stage);
      } else if (known && local === "sentry") {
        readSentry(child);
      } else if (known && local === "stage") {
        const inner = readDefinition(child, "stage");
        stages.push(inner);
        readStage(inner);
      } else if (known && DEFINITION_KINDS.includes(local)) {
        readDefinition(child, local);
      } else if (known && local === "exitCriterion" && stage.kind === "casePlanModel") {
        rootCriteria.push(readCriterion(child, true));
      } else if (!known || !NO_SHAPE.has(local)) {
        const name = `{${child.namespace}}${local}`;
        const entry = unknown.get(name);
        if (entry === void 0)
          unknown.set(name, { element: child, count: 1 });
        else
          entry.count += 1;
      }
    }
  };
  const fileItems = [];
  const readFileItems = (parent) => {
    for (const element of childrenOf(parent, "caseFileItem")) {
      countItem(element);
      const item = newItem(element, "caseFileItem", readId(element), "", readName(element) ?? "");
      if (item.id !== "")
        files.set(item.id, item);
      fileItems.push(item);
      for (const inner of childrenOf(element, "children"))
        readFileItems(inner);
    }
  };
  const caseName = readName(first) ?? "";
  for (const fileModel of childrenOf(first, "caseFileModel"))
    readFileItems(fileModel);
  const rootStage = readDefinition(planElement, "casePlanModel");
  readStage(rootStage);
  if (fileItems.length === 0 && rootStage.planItems.length === 0)
    fail(planElement, "the case holds no plan item and no case file item");
  for (const resolve of references)
    resolve();
  for (const stage of stages) {
    let above = stage.planItem?.owner;
    for (let steps = 0; above !== void 0 && steps < stages.length; steps += 1) {
      if (above === stage)
        fail(stage.planItem.element, `the stage "${shownName(stage.id)}" holds a plan item of itself`);
      above = above.planItem?.owner;
    }
  }
  const setMarkers = (item, planItem, definition) => {
    const control = childrenOf(planItem.element, "itemControl")[0] ?? childrenOf(definition.element, "defaultControl")[0];
    if (control === void 0)
      return;
    item.required = childrenOf(control, "requiredRule").length > 0;
    item.repetition = childrenOf(control, "repetitionRule").length > 0;
    item.manualActivation = childrenOf(control, "manualActivationRule").length > 0;
  };
  let keys = 0;
  const drawn = [];
  const build = (planItem, depth) => {
    const definition = planItem.definition;
    if (definition.kind === "stage" && depth > MAX_NESTING) {
      const position = xmlPosition(source, planItem.element.offset);
      throw nestingError("chain of stages", position.line, position.column);
    }
    const item = newItem(planItem.element, definition.kind, planItem.id, definition.id, xmlAttribute(planItem.element, "name") ?? definition.name);
    item.key = keys++;
    setMarkers(item, planItem, definition);
    planItem.item = item;
    drawn.push({ item, criteria: planItem.criteria });
    item.autoComplete = definition.autoComplete;
    item.children = definition.planItems.map((inner) => build(inner, depth + 1));
    item.last = keys - 1;
    return item;
  };
  const plan = newItem(planElement, "casePlanModel", rootStage.id, "", xmlAttribute(planElement, "name") ?? caseName);
  plan.key = keys++;
  plan.autoComplete = rootStage.autoComplete;
  drawn.push({ item: plan, criteria: rootCriteria });
  for (const item of fileItems)
    item.key = item.last = keys++;
  plan.children = [...fileItems, ...rootStage.planItems.map((planItem) => build(planItem, 1))];
  plan.last = keys - 1;
  const arrows = [];
  let hidden;
  for (const { item, criteria } of drawn) {
    for (const criterion of criteria) {
      const sentry = criterion.sentry;
      const sources = sentry.onParts.length === 0 ? [{ event: "", source: () => void 0, none: true }] : sentry.onParts.map((part) => ({ event: part.event, source: part.source, none: false }));
      for (const part of sources) {
        const from = part.source();
        if (from === void 0 && !part.none) {
          hidden ??= { element: criterion.element, count: 0 };
          hidden.count += 1;
          continue;
        }
        if (arrows.length >= MAX_CMMN_ARROWS)
          overLimit(criterion.element, `the case holds more than ${MAX_CMMN_ARROWS} arrows`);
        const arrow = { target: item.key, exit: criterion.exit, event: part.event, condition: sentry.condition, sentry: sentry.id, line: 0 };
        if (from !== void 0)
          arrow.source = from.key;
        lines.push({ offset: criterion.element.offset, set: (line) => arrow.line = line });
        arrows.push(arrow);
      }
    }
  }
  const warn = (element, text) => {
    const at = warnings.length;
    warnings.push(text);
    lines.push({ offset: element.offset, set: (line) => warnings[at] = `line ${line}: ${text}` });
  };
  if (cases.length > 1)
    warn(cases[1], `the file holds ${cases.length} cases; the engine draws the first case`);
  for (const { element, count } of unknown.values())
    warn(element, `the engine does not draw the element ${shownName(element.local)} (${count} in the case)`);
  if (hidden !== void 0)
    warn(hidden.element, `the engine does not draw an on part whose source is not in the drawing (${hidden.count} in the case)`);
  const unnamed = stages.filter((stage) => stage.planItem === void 0);
  if (unnamed.length > 0)
    warn(unnamed[0].element, `the engine does not draw a stage that no plan item names (${unnamed.length} in the case)`);
  lines.sort((a, b) => a.offset - b.offset);
  xmlLines(source, lines.map((entry) => entry.offset)).forEach((line, index) => lines[index].set(line));
  return { plan, arrows, warnings };
}

export {
  CMMN_NAMESPACE,
  MAX_CMMN_ITEMS,
  MAX_CMMN_ARROWS,
  MAX_CMMN_ID,
  MAX_CMMN_LABEL,
  readCmmn
};
