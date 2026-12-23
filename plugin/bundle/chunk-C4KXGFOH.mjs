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

// node_modules/@danielsimonjr/sciengjs/dist/bpmn/di.js
var BPMNDI_NAMESPACE = "http://www.omg.org/spec/BPMN/20100524/DI";
var DC_NAMESPACE = "http://www.omg.org/spec/DD/20100524/DC";
var DI_NAMESPACE = "http://www.omg.org/spec/DD/20100524/DI";
var MAX_BPMN_NUMBER = 32;
var MAX_BPMN_COORDINATE = 1e6;
var MAX_BPMN_PAGE = 2e4;
var DECIMAL = /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/;
function readDecimal(text) {
  if (text.length > MAX_BPMN_NUMBER || !DECIMAL.test(text))
    return void 0;
  const value = Number(text);
  return Number.isFinite(value) ? value : void 0;
}
var isDi = (element, local) => element.namespace === BPMNDI_NAMESPACE && element.local === local;
function fileIds(root) {
  const ids = /* @__PURE__ */ new Set();
  const stack = [root];
  while (stack.length > 0) {
    const element = stack.pop();
    const id = xmlAttribute(element, "id");
    if (id !== void 0)
      ids.add(id);
    for (const child of element.children)
      if (!isDi(child, "BPMNDiagram"))
        stack.push(child);
  }
  return ids;
}
function readDiagram(input) {
  const { root, model, targets, fail, limit } = input;
  const warnings = [];
  const diagrams = root.children.filter((child) => isDi(child, "BPMNDiagram"));
  if (diagrams.length > 1)
    warnings.push(`the file holds ${diagrams.length} diagrams; the engine reads the first diagram only`);
  const plane = diagrams[0].children.find((child) => isDi(child, "BPMNPlane"));
  const ids = fileIds(root);
  const number = (element, attribute) => {
    const text = xmlAttribute(element, attribute);
    if (text === void 0)
      return fail(element, `the ${element.local} has no ${attribute}`);
    const value = readDecimal(text);
    if (value === void 0)
      return fail(element, `the ${attribute} "${shownName(text)}" of the ${element.local} is not a decimal number`);
    if (Math.abs(value) > MAX_BPMN_COORDINATE)
      limit(element, `the ${attribute} of the ${element.local} is outside the range from -${MAX_BPMN_COORDINATE} to ${MAX_BPMN_COORDINATE}`);
    return value;
  };
  const side = (element, attribute) => {
    const value = number(element, attribute);
    if (!(value > 0))
      fail(element, `the ${attribute} of the Bounds must be larger than 0`);
    return value;
  };
  const bounds = (parent) => {
    const element = parent.children.find((child) => child.namespace === DC_NAMESPACE && child.local === "Bounds");
    if (element === void 0)
      return void 0;
    return { x: number(element, "x"), y: number(element, "y"), width: side(element, "width"), height: side(element, "height") };
  };
  const label = (parent) => {
    const element = parent.children.find((child) => isDi(child, "BPMNLabel"));
    return element === void 0 ? void 0 : bounds(element);
  };
  const flag = (element, attribute, missing) => {
    const text = xmlAttribute(element, attribute);
    if (text === void 0)
      return missing;
    if (text !== "true" && text !== "false")
      fail(element, `the ${attribute} "${shownName(text)}" of the BPMNShape is not true or false`);
    return text === "true";
  };
  const target = (element) => {
    const id = xmlAttribute(element, "bpmnElement");
    if (id === void 0)
      return fail(element, `the ${element.local} has no bpmnElement`);
    const found = targets.get(id);
    if (found === void 0 && !ids.has(id))
      fail(element, `the bpmnElement "${shownName(id)}" of the ${element.local} names no element of the file`);
    return found;
  };
  const shapes = Array.from({ length: input.keys }, () => void 0);
  const flows = model.flows.map(() => void 0);
  const messages = (model.messages ?? []).map(() => void 0);
  if (plane !== void 0) {
    const planeElement = xmlAttribute(plane, "bpmnElement");
    if (planeElement !== void 0 && !ids.has(planeElement))
      fail(plane, `the bpmnElement "${shownName(planeElement)}" of the BPMNPlane names no element of the file`);
    for (const child of plane.children) {
      if (isDi(child, "BPMNShape")) {
        const found = target(child);
        const id = shownName(xmlAttribute(child, "bpmnElement"));
        const box = bounds(child);
        if (box === void 0)
          return fail(child, "the BPMNShape has no Bounds");
        const shape = { bounds: box, expanded: flag(child, "isExpanded", false), horizontal: flag(child, "isHorizontal", true) };
        const text = label(child);
        if (text !== void 0)
          shape.label = text;
        if (found === void 0)
          continue;
        if (found.kind !== "shape")
          fail(child, `the BPMNShape names the flow "${id}"`);
        if (shapes[found.index] !== void 0)
          fail(child, `two shapes of the plane name the element "${id}"`);
        shapes[found.index] = shape;
      } else if (isDi(child, "BPMNEdge")) {
        const found = target(child);
        const id = shownName(xmlAttribute(child, "bpmnElement"));
        const points = child.children.filter((item) => item.namespace === DI_NAMESPACE && item.local === "waypoint").map((item) => ({ x: number(item, "x"), y: number(item, "y") }));
        if (points.length < 2)
          fail(child, "the BPMNEdge has fewer than 2 waypoints");
        const edge = { points };
        const text = label(child);
        if (text !== void 0)
          edge.label = text;
        if (found === void 0)
          continue;
        if (found.kind === "shape")
          fail(child, `the BPMNEdge names the element "${id}", which is not a flow`);
        const list = found.kind === "flow" ? flows : messages;
        if (list[found.index] !== void 0)
          fail(child, `two edges of the plane name the flow "${id}"`);
        list[found.index] = edge;
      }
    }
  }
  let need = 0;
  let have = 0;
  let hidden = 0;
  const closed = /* @__PURE__ */ new Set();
  const count = (nodes, inClosed) => {
    for (const node of nodes) {
      const shape = shapes[node.key];
      if (inClosed) {
        hidden += 1;
        closed.add(node.key);
        shapes[node.key] = void 0;
      } else {
        need += 1;
        if (shape !== void 0)
          have += 1;
      }
      if (node.nodes !== void 0)
        count(node.nodes, inClosed || shape !== void 0 && !shape.expanded);
    }
  };
  count(model.nodes, false);
  const countFrames = (frames) => {
    for (const frame of frames) {
      need += 1;
      if (shapes[frame.key] !== void 0)
        have += 1;
      countFrames(frame.frames);
    }
  };
  countFrames(model.frames ?? []);
  const countEdges = (list, edges) => {
    list.forEach((flow, index) => {
      if (closed.has(flow.source) || closed.has(flow.target)) {
        edges[index] = void 0;
        return;
      }
      need += 1;
      if (edges[index] !== void 0)
        have += 1;
    });
  };
  countEdges(model.flows, flows);
  countEdges(model.messages ?? [], messages);
  if (have < need) {
    warnings.push(`the diagram of the file gives a position to ${have} of ${need} drawn elements; the graph stage sets the layout`);
    return { warnings };
  }
  if (hidden > 0)
    warnings.push(`the diagram shows a sub-process closed; the engine does not draw the ${hidden} ${hidden === 1 ? "element" : "elements"} in it`);
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  const grow = (box) => {
    if (box === void 0)
      return;
    left = Math.min(left, box.x);
    top = Math.min(top, box.y);
    right = Math.max(right, box.x + box.width);
    bottom = Math.max(bottom, box.y + box.height);
  };
  for (const shape of shapes) {
    grow(shape?.bounds);
    grow(shape?.label);
  }
  for (const edge of [...flows, ...messages]) {
    grow(edge?.label);
    for (const point of edge?.points ?? [])
      grow({ x: point.x, y: point.y, width: 0, height: 0 });
  }
  const page = { x: left, y: top, width: right - left, height: bottom - top };
  if (page.width > MAX_BPMN_PAGE || page.height > MAX_BPMN_PAGE) {
    limit(plane, `the page of the diagram is ${page.width} wide and ${page.height} high; the limit is ${MAX_BPMN_PAGE}`);
  }
  return { diagram: { shapes, flows, messages, page, hidden }, warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/bpmn/model.js
var BPMN_NAMESPACE = "http://www.omg.org/spec/BPMN/20100524/MODEL";
var TASKS = /* @__PURE__ */ new Set(["task", "userTask", "serviceTask", "scriptTask", "manualTask", "businessRuleTask", "sendTask", "receiveTask"]);
var EVENTS = /* @__PURE__ */ new Map([
  ["startEvent", "start"],
  ["endEvent", "end"],
  ["intermediateCatchEvent", "intermediate"],
  ["intermediateThrowEvent", "intermediate"],
  ["boundaryEvent", "intermediate"]
]);
var GATEWAYS = /* @__PURE__ */ new Map([
  ["exclusiveGateway", "X"],
  ["parallelGateway", "+"],
  ["inclusiveGateway", "O"],
  ["eventBasedGateway", "E"],
  ["complexGateway", "*"]
]);
var SUBPROCESSES = /* @__PURE__ */ new Set(["subProcess", "transaction", "adHocSubProcess"]);
var NO_SHAPE = /* @__PURE__ */ new Set([
  "documentation",
  "extensionElements",
  "ioSpecification",
  "property",
  "incoming",
  "outgoing",
  "dataInputAssociation",
  "dataOutputAssociation",
  "multiInstanceLoopCharacteristics",
  "standardLoopCharacteristics"
]);
var isBpmn = (element, local) => element.namespace === BPMN_NAMESPACE && element.local === local;
function readBpmn(source) {
  const document = readXml(source);
  const warnings = [...document.warnings];
  const fail = (element, message) => {
    const position = xmlPosition(source, element.offset);
    throw inputError(position.line, message, position.column);
  };
  const limit = (element, message) => {
    const position = xmlPosition(source, element.offset);
    throw new RenderError("E_LIMIT", `line ${position.line}: ${message}`, position);
  };
  const root = document.root;
  if (!isBpmn(root, "definitions"))
    fail(root, `the root element must be definitions in the namespace ${BPMN_NAMESPACE}`);
  const processes = root.children.filter((child) => isBpmn(child, "process"));
  const process = processes[0];
  if (process === void 0)
    return fail(root, "the file holds no process");
  const collaborations = root.children.filter((child) => isBpmn(child, "collaboration"));
  const collaboration = collaborations[0];
  const participants = collaboration === void 0 ? [] : collaboration.children.filter((child) => isBpmn(child, "participant"));
  const pooled = participants.length > 0;
  if (collaborations.length > 1)
    warnings.push(`the file holds ${collaborations.length} collaborations; the engine draws the first collaboration only`);
  if (collaboration !== void 0 && !pooled)
    warnings.push("the collaboration holds no participant; the engine draws the first process");
  if (!pooled && processes.length > 1)
    warnings.push(`the file holds ${processes.length} processes; the engine draws the first process only`);
  const keys = /* @__PURE__ */ new Map();
  const owners = /* @__PURE__ */ new Map();
  const flowElements = [];
  const boundaries = [];
  const unknown = /* @__PURE__ */ new Map();
  let lanes = false;
  let nextKey = 0;
  const skip = (child, place) => {
    const name2 = `${place}{${child.namespace}}${child.local}`;
    const entry = unknown.get(name2);
    if (entry === void 0)
      unknown.set(name2, { element: child, count: 1, place });
    else
      entry.count += 1;
  };
  const readContainer = (container, scope, owner) => {
    const nodes2 = [];
    for (const child of container.children) {
      const local = child.local;
      const known = child.namespace === BPMN_NAMESPACE;
      if (known && local === "sequenceFlow") {
        flowElements.push(child);
        continue;
      }
      const kind = !known ? void 0 : TASKS.has(local) ? "task" : local === "callActivity" ? "call" : GATEWAYS.has(local) ? "gateway" : SUBPROCESSES.has(local) ? "subprocess" : EVENTS.get(local);
      if (kind === void 0) {
        if (known && local === "laneSet") {
          if (scope === void 0)
            lanes = true;
          else
            scope.laneSets.push(child);
        } else if (!known || !NO_SHAPE.has(local))
          skip(child, "process");
        continue;
      }
      const key = nextKey;
      nextKey += 1;
      const id = xmlAttribute(child, "id");
      if (id !== void 0) {
        if (keys.has(id))
          fail(child, `the id "${shownName(id)}" is on two elements of the process`);
        keys.set(id, key);
        if (scope !== void 0)
          scope.ids.set(id, key);
      }
      if (owner !== void 0)
        owners.set(key, owner);
      const node = { key, kind, name: xmlAttribute(child, "name") ?? "" };
      const marker = GATEWAYS.get(local);
      if (marker !== void 0)
        node.marker = marker;
      if (local === "boundaryEvent")
        boundaries.push({ element: child, key });
      nodes2.push(node);
      if (kind === "subprocess")
        node.nodes = readContainer(child, void 0, owner);
    }
    return nodes2;
  };
  const laneKeys = /* @__PURE__ */ new Map();
  const readLanes = (laneSet, scope, claimed, held) => {
    const frames2 = [];
    for (const lane of laneSet.children) {
      if (!isBpmn(lane, "lane"))
        continue;
      const key = nextKey;
      nextKey += 1;
      const id = xmlAttribute(lane, "id");
      if (id !== void 0 && !laneKeys.has(id))
        laneKeys.set(id, key);
      const inside = /* @__PURE__ */ new Set();
      const inner = [];
      for (const child of lane.children)
        if (isBpmn(child, "childLaneSet"))
          inner.push(...readLanes(child, scope, claimed, inside));
      const nodes2 = [];
      for (const ref of lane.children) {
        if (!isBpmn(ref, "flowNodeRef"))
          continue;
        const name2 = ref.text.trim();
        const node = scope.ids.get(name2);
        if (node === void 0)
          return fail(ref, `the flowNodeRef "${shownName(name2)}" names no drawn element at the top level of its process`);
        if (inside.has(node))
          continue;
        if (claimed.has(node))
          fail(ref, `two lanes hold the element "${shownName(name2)}"`);
        claimed.add(node);
        inside.add(node);
        nodes2.push(node);
      }
      for (const node of inside)
        held.add(node);
      frames2.push({ key, kind: "lane", name: xmlAttribute(lane, "name") ?? "", nodes: nodes2, frames: inner });
    }
    return frames2;
  };
  const readProcess = (element, owner) => {
    const scope = { ids: /* @__PURE__ */ new Map(), laneSets: [] };
    const nodes2 = readContainer(element, scope, owner);
    const claimed = /* @__PURE__ */ new Set();
    const frames2 = [];
    for (const laneSet of scope.laneSets)
      frames2.push(...readLanes(laneSet, scope, claimed, /* @__PURE__ */ new Set()));
    return { nodes: nodes2, frames: frames2, loose: nodes2.map((node) => node.key).filter((key) => !claimed.has(key)) };
  };
  let name = xmlAttribute(process, "name") ?? "";
  let nodes = [];
  let frames = [];
  const pools = /* @__PURE__ */ new Map();
  if (!pooled) {
    const drawn = readProcess(process);
    nodes = drawn.nodes;
    frames = drawn.frames;
    if (nodes.length === 0)
      fail(process, "the process holds no element that the engine draws");
  } else {
    name = xmlAttribute(collaboration, "name") ?? "";
    const byId = /* @__PURE__ */ new Map();
    for (const item of processes) {
      const id = xmlAttribute(item, "id");
      if (id !== void 0 && !byId.has(id))
        byId.set(id, item);
    }
    const used = /* @__PURE__ */ new Set();
    for (const child of collaboration.children) {
      if (!isBpmn(child, "participant")) {
        if (!isBpmn(child, "messageFlow") && (child.namespace !== BPMN_NAMESPACE || !NO_SHAPE.has(child.local)))
          skip(child, "collaboration");
        continue;
      }
      const key = nextKey;
      nextKey += 1;
      const id = xmlAttribute(child, "id");
      if (id !== void 0) {
        if (pools.has(id))
          fail(child, `the id "${shownName(id)}" is on two participants`);
        pools.set(id, key);
      }
      const frame = { key, kind: "pool", name: xmlAttribute(child, "name") ?? "", nodes: [], frames: [] };
      frames.push(frame);
      const ref = xmlAttribute(child, "processRef");
      if (ref === void 0)
        continue;
      const target = byId.get(ref);
      if (target === void 0)
        return fail(child, `the processRef "${shownName(ref)}" of the participant names no process of the file`);
      if (used.has(target))
        fail(child, `two participants name the process "${shownName(ref)}"`);
      used.add(target);
      const drawn = readProcess(target, key);
      nodes.push(...drawn.nodes);
      frame.nodes = drawn.loose;
      frame.frames = drawn.frames;
    }
    const rest = processes.length - used.size;
    if (rest > 0)
      warnings.push(`no participant names ${rest} ${rest === 1 ? "process of the file; the engine does not draw it" : "processes of the file; the engine does not draw them"}`);
  }
  const reference = (element, attribute) => {
    const id = xmlAttribute(element, attribute);
    if (id === void 0)
      return fail(element, `the ${element.local} has no ${attribute}`);
    const key = keys.get(id);
    if (key === void 0)
      return fail(element, `the ${attribute} "${shownName(id)}" of the ${element.local} names no drawn element of the process`);
    return key;
  };
  const flows = flowElements.map((element) => {
    const flow = { source: reference(element, "sourceRef"), target: reference(element, "targetRef"), name: xmlAttribute(element, "name") ?? "" };
    if (owners.get(flow.source) !== owners.get(flow.target))
      fail(element, "the two ends of the sequenceFlow are in two processes");
    return flow;
  });
  const attachments = boundaries.map(({ element, key }) => ({ event: key, host: reference(element, "attachedToRef") }));
  const messageEnd = (element, attribute) => {
    const id = xmlAttribute(element, attribute);
    if (id === void 0)
      return fail(element, `the messageFlow has no ${attribute}`);
    const key = keys.get(id) ?? pools.get(id);
    if (key === void 0)
      return fail(element, `the ${attribute} "${shownName(id)}" of the messageFlow names no drawn element of a pool and no participant`);
    return key;
  };
  const messageElements = pooled ? collaboration.children.filter((child) => isBpmn(child, "messageFlow")) : [];
  const messages = messageElements.map((element) => {
    const flow = { source: messageEnd(element, "sourceRef"), target: messageEnd(element, "targetRef"), name: xmlAttribute(element, "name") ?? "" };
    if ((owners.get(flow.source) ?? flow.source) === (owners.get(flow.target) ?? flow.target))
      fail(element, "the two ends of the messageFlow are in one pool");
    return flow;
  });
  if (lanes)
    warnings.push("the engine draws no lane of a sub-process");
  const kinds = [...unknown.values()].sort((a, b) => a.element.offset - b.element.offset);
  const lines = xmlLines(source, kinds.map((kind) => kind.element.offset));
  kinds.forEach(({ element, count, place }, index) => {
    warnings.push(`line ${lines[index]}: the engine does not draw the element ${shownName(element.local)} (${count} in the ${place})`);
  });
  const model = { name, nodes, flows, attachments, warnings };
  if (frames.length > 0)
    model.frames = frames;
  if (pooled)
    model.messages = messages;
  if (root.children.some((child) => child.namespace === BPMNDI_NAMESPACE && child.local === "BPMNDiagram")) {
    const targets = /* @__PURE__ */ new Map();
    flowElements.forEach((element, index) => targets.set(xmlAttribute(element, "id") ?? "", { kind: "flow", index }));
    messageElements.forEach((element, index) => targets.set(xmlAttribute(element, "id") ?? "", { kind: "message", index }));
    for (const map of [laneKeys, pools, keys])
      for (const [id, index] of map)
        targets.set(id, { kind: "shape", index });
    targets.delete("");
    const read = readDiagram({ root, model, targets, keys: nextKey, fail, limit });
    if (read.diagram !== void 0)
      model.diagram = read.diagram;
    warnings.push(...read.warnings);
  }
  return model;
}

export {
  BPMN_NAMESPACE,
  readBpmn
};
