import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readXml,
  shownName,
  xmlAttribute,
  xmlLines,
  xmlPosition
} from "./chunk-EFQUZZHH.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/scxml/model.js
var SCXML_NAMESPACE = "http://www.w3.org/2005/07/scxml";
var MAX_SCXML_STATES = 500;
var MAX_SCXML_ARROWS = 1e3;
var MAX_SCXML_ID = 256;
var MAX_SCXML_LABEL = 256;
var CHILD_STATES = {
  scxml: ["state", "parallel", "final"],
  state: ["state", "parallel", "final", "history"],
  parallel: ["state", "parallel", "history"],
  final: [],
  history: []
};
var WITH_TRANSITIONS = /* @__PURE__ */ new Set(["state", "parallel", "history"]);
var NO_SHAPE = /* @__PURE__ */ new Set(["onentry", "onexit", "datamodel", "invoke", "script", "donedata"]);
var BLANK = /[ \t\n\r]/;
var BLANKS = /[ \t\n\r]+/;
function readScxml(source) {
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
  const isScxml = (element, local) => element.namespace === SCXML_NAMESPACE && element.local === local;
  const root = document.root;
  if (!isScxml(root, "scxml"))
    fail(root, `the root element must be scxml in the namespace ${SCXML_NAMESPACE}`);
  const byId = /* @__PURE__ */ new Map();
  const ordered = [];
  const transitions = [];
  const initials = [];
  const unknown = /* @__PURE__ */ new Map();
  let arrows = 0;
  const addArrows = (element, count) => {
    arrows += count;
    if (arrows > MAX_SCXML_ARROWS)
      overLimit(element, `the chart holds more than ${MAX_SCXML_ARROWS} arrows`);
  };
  const idList = (element, value, what) => {
    const ids = value.split(BLANKS).filter((id) => id !== "");
    if (ids.length === 0)
      fail(element, `the ${what} holds no id`);
    return ids;
  };
  const labelText = (element, attribute) => {
    const text = xmlAttribute(element, attribute) ?? "";
    if (text.length > MAX_SCXML_LABEL)
      overLimit(element, `the ${attribute} of the transition has ${text.length} characters; the limit is ${MAX_SCXML_LABEL}`);
    return text;
  };
  const readTransition = (element, source2) => {
    const type = xmlAttribute(element, "type");
    if (type !== void 0 && type !== "internal" && type !== "external")
      fail(element, `the type "${shownName(type)}" of the transition is not internal or external`);
    const target = xmlAttribute(element, "target");
    const ids = target === void 0 ? [] : idList(element, target, "target of the transition");
    const transition = { source: source2.key, targets: [], event: labelText(element, "event"), cond: labelText(element, "cond"), line: 0 };
    if (type !== void 0)
      transition.type = type;
    addArrows(element, Math.max(1, ids.length));
    transitions.push({ transition, pending: { element, ids } });
  };
  const readInitialChild = (element) => {
    const inner = element.children.filter((child) => isScxml(child, "transition"));
    const target = inner.length === 1 ? xmlAttribute(inner[0], "target") : void 0;
    if (target === void 0)
      return fail(element, "the initial child must hold one transition with a target");
    return { element: inner[0], ids: idList(inner[0], target, "initial of the state") };
  };
  const readChildren = (container, kind, owner) => {
    const states2 = [];
    const attribute = kind === "scxml" || kind === "state" ? xmlAttribute(container, "initial") : void 0;
    let pending = attribute === void 0 ? void 0 : { element: container, ids: idList(container, attribute, `initial of the ${kind}`) };
    let initialChild = false;
    if (pending !== void 0)
      addArrows(container, pending.ids.length);
    else if (kind === "scxml")
      addArrows(container, 1);
    for (const child of container.children) {
      const known = child.namespace === SCXML_NAMESPACE;
      const local = child.local;
      if (known && CHILD_STATES[kind].includes(local)) {
        states2.push(readState(child, local));
      } else if (known && local === "transition" && WITH_TRANSITIONS.has(kind)) {
        readTransition(child, owner);
      } else if (known && local === "initial" && kind === "state") {
        if (initialChild)
          fail(child, "the state has two initial children");
        if (attribute !== void 0)
          fail(child, "the state has an initial attribute and an initial child");
        initialChild = true;
        pending = readInitialChild(child);
        addArrows(pending.element, pending.ids.length);
      } else if (known && NO_SHAPE.has(local)) {
        if (local === "onentry" && owner !== void 0)
          owner.entry = true;
        if (local === "onexit" && owner !== void 0)
          owner.exit = true;
      } else {
        const name = `{${child.namespace}}${local}`;
        const entry = unknown.get(name);
        if (entry === void 0)
          unknown.set(name, { element: child, count: 1 });
        else
          entry.count += 1;
      }
    }
    if (kind !== "scxml" && kind !== "state")
      return states2;
    if (pending !== void 0) {
      if (kind === "state" && states2.length === 0)
        fail(container, "the state has an initial and no child state");
      initials.push({ owner, pending });
      return states2;
    }
    const first = states2.find((state) => state.kind !== "history");
    if (first === void 0)
      return states2;
    if (owner === void 0)
      rootInitial.push(first.key);
    else {
      addArrows(container, 1);
      owner.initial.push(first.key);
    }
    return states2;
  };
  const readState = (element, kind) => {
    if (ordered.length >= MAX_SCXML_STATES)
      overLimit(element, `the chart holds more than ${MAX_SCXML_STATES} states`);
    const given = xmlAttribute(element, "id");
    const id = given ?? "";
    const state = { key: ordered.length, last: ordered.length, kind, id, deep: false, entry: false, exit: false, initial: [], children: [], line: 0 };
    if (given !== void 0) {
      if (id === "")
        fail(element, `the id of the ${kind} is empty`);
      if (BLANK.test(id))
        fail(element, `the id of the ${kind} holds a blank`);
      if (id.length > MAX_SCXML_ID)
        overLimit(element, `the id of the ${kind} has ${id.length} characters; the limit is ${MAX_SCXML_ID}`);
      if (byId.has(id))
        fail(element, `the id "${shownName(id)}" is on two states of the chart`);
      byId.set(id, state);
    }
    if (kind === "history") {
      const type = xmlAttribute(element, "type") ?? "shallow";
      if (type !== "shallow" && type !== "deep")
        fail(element, `the type "${shownName(type)}" of the history is not shallow or deep`);
      state.deep = type === "deep";
    }
    ordered.push({ state, element });
    state.children = readChildren(element, kind, state);
    state.last = ordered.length - 1;
    return state;
  };
  const rootInitial = [];
  const states = readChildren(root, "scxml", void 0);
  if (states.length === 0)
    fail(root, "the chart holds no state");
  const resolve = (pending, id, what, holder) => byId.get(id) ?? fail(pending.element, `the ${what} "${shownName(id)}" of the ${holder} names no state of the chart`);
  for (const { owner, pending } of initials) {
    for (const id of pending.ids) {
      const state = resolve(pending, id, "initial", owner === void 0 ? "scxml" : "state");
      if (owner === void 0) {
        rootInitial.push(state.key);
        continue;
      }
      if (state.key <= owner.key || state.key > owner.last)
        fail(pending.element, `the initial "${shownName(id)}" of the state names a state that is not inside the state`);
      owner.initial.push(state.key);
    }
  }
  for (const { transition, pending } of transitions) {
    for (const id of pending.ids)
      transition.targets.push(resolve(pending, id, "target", "transition").key);
  }
  xmlLines(source, ordered.map(({ element }) => element.offset)).forEach((line, index) => {
    ordered[index].state.line = line;
  });
  xmlLines(source, transitions.map(({ pending }) => pending.element.offset)).forEach((line, index) => {
    transitions[index].transition.line = line;
  });
  const kinds = [...unknown.values()];
  const lines = xmlLines(source, kinds.map((kind) => kind.element.offset));
  kinds.forEach(({ element, count }, index) => {
    warnings.push(`line ${lines[index]}: the engine does not draw the element ${shownName(element.local)} (${count} in the chart)`);
  });
  return { name: xmlAttribute(root, "name") ?? "", initial: rootInitial, states, transitions: transitions.map(({ transition }) => transition), warnings };
}

export {
  SCXML_NAMESPACE,
  MAX_SCXML_STATES,
  MAX_SCXML_ARROWS,
  MAX_SCXML_ID,
  MAX_SCXML_LABEL,
  readScxml
};
