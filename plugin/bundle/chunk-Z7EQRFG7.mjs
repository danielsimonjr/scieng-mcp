import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/dxf/text.js
var PERCENT = { d: "\xB0", p: "\xB1", c: "\xD8", "%": "%", u: "", o: "" };
var HEX4 = /^[0-9a-fA-F]{4}$/;
var SWITCHES = "LlOoKk";
var LETTER = /^[A-Za-z]$/;
function specialAt(source, at) {
  if (source[at] === "%" && source[at + 1] === "%") {
    const text = PERCENT[(source[at + 2] ?? "").toLowerCase()];
    return text === void 0 ? void 0 : { text, length: 3 };
  }
  if (source[at] === "\\" && source[at + 1] === "U" && source[at + 2] === "+") {
    const hex = source.slice(at + 3, at + 7);
    if (HEX4.test(hex))
      return { text: String.fromCharCode(Number.parseInt(hex, 16)), length: 7 };
  }
  return void 0;
}
function decodeText(source) {
  let out = "";
  for (let at = 0; at < source.length; ) {
    const special = specialAt(source, at);
    out += special?.text ?? source[at];
    at += special?.length ?? 1;
  }
  return out;
}
function decodeMtext(source) {
  let out = "";
  const end = source.length;
  for (let at = 0; at < end; ) {
    const char = source[at];
    const special = specialAt(source, at);
    if (special !== void 0) {
      out += special.text;
      at += special.length;
    } else if (char === "{" || char === "}") {
      at += 1;
    } else if (char !== "\\" || at + 1 >= end) {
      out += char;
      at += 1;
    } else {
      const code = source[at + 1];
      at += 2;
      if (code === "P")
        out += "\n";
      else if (code === "~")
        out += "\xA0";
      else if (code === "S") {
        for (; at < end && source[at] !== ";"; at += 1)
          out += source[at] === "^" || source[at] === "#" ? "/" : source[at];
        at += 1;
      } else if (LETTER.test(code)) {
        if (!SWITCHES.includes(code)) {
          const stop = source.indexOf(";", at);
          at = stop === -1 ? end : stop + 1;
        }
      } else
        out += code;
    }
  }
  return out;
}

// node_modules/@danielsimonjr/sciengjs/dist/dxf/reader.js
var MAX_DXF_GROUPS = 2e6;
var MAX_DXF_ENTITIES = 1e5;
var MAX_DXF_VERTICES = 1e4;
var MAX_DXF_LAYERS = 1e3;
var MAX_DXF_BLOCKS = 1e3;
var MAX_DXF_KINDS = 64;
var MAX_DXF_NAME_CHARS = 255;
var MAX_DXF_TEXT_CHARS = 4096;
var BY_LAYER = 256;
var DXF_KINDS = ["LINE", "CIRCLE", "ARC", "LWPOLYLINE", "POLYLINE", "ELLIPSE", "INSERT", "TEXT", "MTEXT", "SPLINE"];
var CODE = /^-?\d{1,4}$/;
var NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
var COMMENT = 999;
var BINARY_MARK = "AutoCAD Binary DXF";
var limitError = (line, message) => new RenderError("E_LIMIT", message, { line });
function recordReader(source) {
  if (source.startsWith(BINARY_MARK))
    throw new RenderError("E_UNSUPPORTED", "a binary DXF file is not supported; save the drawing as ASCII DXF");
  const end = source.length;
  let at = 0;
  let line = 0;
  let count = 0;
  let ahead;
  const nextLine = () => {
    if (at >= end)
      return void 0;
    let stop = source.indexOf("\n", at);
    if (stop === -1)
      stop = end;
    const text = source.slice(at, source[stop - 1] === "\r" ? stop - 1 : stop);
    at = stop + 1;
    line += 1;
    return text;
  };
  const nextGroup = () => {
    for (; ; ) {
      const codeText = nextLine();
      if (codeText === void 0)
        return void 0;
      const codeLine = line;
      const trimmed = codeText.trim();
      if (!CODE.test(trimmed)) {
        if (trimmed === "" && source.slice(at).trim() === "")
          return void 0;
        throw inputError(codeLine, `a group code must be an integer, not "${trimmed.slice(0, 20)}"`);
      }
      const value = nextLine();
      if (value === void 0)
        throw inputError(codeLine, `the group code ${trimmed} has no value line`);
      count += 1;
      if (count > MAX_DXF_GROUPS)
        throw limitError(codeLine, `the file has more than ${MAX_DXF_GROUPS} groups`);
      const code = Number(trimmed);
      if (code !== COMMENT)
        return { code, value, line: codeLine };
    }
  };
  return () => {
    const first = ahead ?? nextGroup();
    ahead = void 0;
    if (first === void 0)
      return void 0;
    if (first.code !== 0)
      throw inputError(first.line, `the file must start with a group 0, not with a group ${first.code}`);
    const type = first.value.trim();
    if (type.length > MAX_DXF_NAME_CHARS)
      throw limitError(first.line, `a name has more than ${MAX_DXF_NAME_CHARS} characters`);
    const record = { type, line: first.line, groups: [] };
    if (type === "EOF")
      return record;
    for (; ; ) {
      const group = nextGroup();
      if (group === void 0)
        return record;
      if (group.code === 0) {
        ahead = group;
        return record;
      }
      record.groups.push(group);
    }
  };
}
function find(record, code) {
  return record.groups.find((group) => group.code === code);
}
function numberOf(group) {
  const text = group.value.trim();
  const value = NUMBER.test(text) ? Number(text) : Number.NaN;
  if (!Number.isFinite(value))
    throw inputError(group.line, `the group ${group.code} must be a finite number, not "${text.slice(0, 20)}"`);
  return value;
}
function optional(record, code, otherwise) {
  const group = find(record, code);
  return group === void 0 ? otherwise : numberOf(group);
}
function needGroup(record, code) {
  const group = find(record, code);
  if (group === void 0)
    throw inputError(record.line, `a ${record.type} needs the group ${code}`);
  return group;
}
var need = (record, code) => numberOf(needGroup(record, code));
function nameOf(group) {
  const name = group.value.trim();
  if (name.length > MAX_DXF_NAME_CHARS)
    throw limitError(group.line, `a name has more than ${MAX_DXF_NAME_CHARS} characters`);
  return name;
}
function pointsOf(record, xCode, yCode, bulges) {
  const points = [];
  let open;
  for (const group of record.groups) {
    if (group.code === xCode) {
      if (open !== void 0)
        break;
      if (points.length >= MAX_DXF_VERTICES)
        throw limitError(group.line, `a ${record.type} has more than ${MAX_DXF_VERTICES} vertices`);
      points.push({ x: numberOf(group), y: 0, bulge: 0 });
      open = group;
    } else if (group.code === yCode) {
      if (open === void 0)
        throw inputError(group.line, `a group ${yCode} of a ${record.type} has no group ${xCode} before it`);
      points[points.length - 1].y = numberOf(group);
      open = void 0;
    } else if (bulges && group.code === 42 && points.length > 0) {
      points[points.length - 1].bulge = numberOf(group);
    }
  }
  if (open !== void 0)
    throw inputError(open.line, `a point of a ${record.type} has a group ${xCode} and no group ${yCode}`);
  return points;
}
function textOf(record) {
  let text = "";
  for (const group of record.groups) {
    if (group.code === 3)
      text += group.value;
  }
  text += find(record, 1)?.value ?? "";
  if (text.length > MAX_DXF_TEXT_CHARS)
    throw limitError(record.line, `a text has more than ${MAX_DXF_TEXT_CHARS} characters`);
  return text;
}
function hasExtrusion(record) {
  return optional(record, 210, 0) !== 0 || optional(record, 220, 0) !== 0 || optional(record, 230, 1) !== 1;
}
var DXF_UNITS = ["unitless", "inches", "feet", "miles", "millimeters", "centimeters", "meters", "kilometers"];
function unitName(units) {
  return DXF_UNITS[units] ?? "unknown";
}
function countKind(counts, kind) {
  counts.set(kind, (counts.get(kind) ?? 0) + 1);
}
var kindCounts = (counts) => [...counts].map(([kind, count]) => ({ kind, count }));
function readDxf(source) {
  const next = recordReader(source);
  const layers = /* @__PURE__ */ new Map();
  const blocks = /* @__PURE__ */ new Map();
  const top = [];
  const counts = /* @__PURE__ */ new Map();
  const skipped = /* @__PURE__ */ new Map();
  let units = 0;
  let extMin;
  let extMax;
  let entityCount = 0;
  let meshes = 0;
  let extrusions = 0;
  let shortShapes = 0;
  let flatTexts = 0;
  let lastLine = 1;
  const take = (section) => {
    const record = next();
    if (record !== void 0)
      lastLine = record.line;
    if (record === void 0 || record.type === "SECTION" || record.type === "EOF") {
      throw inputError(lastLine, `the section ${section} has no ENDSEC`);
    }
    return record;
  };
  const layerOf = (record) => {
    const group = find(record, 8);
    const name = group === void 0 ? "0" : nameOf(group);
    if (!layers.has(name)) {
      if (layers.size >= MAX_DXF_LAYERS)
        throw limitError(record.line, `the file has more than ${MAX_DXF_LAYERS} layers`);
      layers.set(name, { name, colour: 7, on: true, frozen: false, defined: false });
    }
    return name;
  };
  const polylineVertices = (section, start) => {
    const vertices = [];
    for (; ; ) {
      const record = take(section);
      if (record.type === "SEQEND")
        return vertices;
      if (record.type !== "VERTEX")
        throw inputError(start.line, "a POLYLINE has no SEQEND");
      if (vertices.length >= MAX_DXF_VERTICES)
        throw limitError(record.line, `a POLYLINE has more than ${MAX_DXF_VERTICES} vertices`);
      vertices.push({ x: need(record, 10), y: need(record, 20), bulge: optional(record, 42, 0) });
    }
  };
  const readEntity = (section, record) => {
    const type = record.type;
    if (type === "SEQEND")
      return void 0;
    if (type === "VERTEX")
      throw inputError(record.line, "a VERTEX is outside a POLYLINE");
    entityCount += 1;
    if (entityCount > MAX_DXF_ENTITIES)
      throw limitError(record.line, `the file has more than ${MAX_DXF_ENTITIES} entities`);
    if (!DXF_KINDS.includes(type)) {
      if (!skipped.has(type) && skipped.size >= MAX_DXF_KINDS)
        throw limitError(record.line, `the file has more than ${MAX_DXF_KINDS} entity kinds that the engine does not draw`);
      countKind(skipped, type);
      return void 0;
    }
    const common = { layer: layerOf(record), colour: optional(record, 62, BY_LAYER), line: record.line };
    if (hasExtrusion(record))
      extrusions += 1;
    switch (type) {
      case "LINE":
        return { ...common, kind: "LINE", x1: need(record, 10), y1: need(record, 20), x2: need(record, 11), y2: need(record, 21) };
      case "CIRCLE":
      case "ARC": {
        const radius = needGroup(record, 40);
        const r = numberOf(radius);
        if (!(r > 0))
          throw inputError(radius.line, `the radius of a ${type} must be above 0`);
        const centre = { cx: need(record, 10), cy: need(record, 20), r };
        if (type === "CIRCLE")
          return { ...common, kind: "CIRCLE", ...centre };
        return { ...common, kind: "ARC", ...centre, start: need(record, 50), end: need(record, 51) };
      }
      case "LWPOLYLINE":
      case "POLYLINE": {
        const flags = optional(record, 70, 0);
        let vertices;
        if (type === "LWPOLYLINE") {
          vertices = pointsOf(record, 10, 20, true);
        } else {
          vertices = polylineVertices(section, record);
          if ((flags & 80) !== 0) {
            meshes += 1;
            return void 0;
          }
        }
        if (vertices.length < 2) {
          shortShapes += 1;
          return void 0;
        }
        return { ...common, kind: type, vertices, closed: (flags & 1) === 1 };
      }
      case "ELLIPSE": {
        const ratioGroup = needGroup(record, 40);
        const ratio = numberOf(ratioGroup);
        if (!(ratio > 0 && ratio <= 1))
          throw inputError(ratioGroup.line, "the ratio of an ELLIPSE must be above 0 and not above 1");
        const mx = need(record, 11);
        const my = need(record, 21);
        if (mx === 0 && my === 0)
          throw inputError(record.line, "the major axis of an ELLIPSE has no length");
        return { ...common, kind: "ELLIPSE", cx: need(record, 10), cy: need(record, 20), mx, my, ratio, start: optional(record, 41, 0), end: optional(record, 42, 2 * Math.PI) };
      }
      case "INSERT":
        return {
          ...common,
          kind: "INSERT",
          block: nameOf(needGroup(record, 2)),
          x: need(record, 10),
          y: need(record, 20),
          sx: optional(record, 41, 1),
          sy: optional(record, 42, 1),
          rotation: optional(record, 50, 0),
          columns: Math.max(1, Math.trunc(optional(record, 70, 1))),
          rows: Math.max(1, Math.trunc(optional(record, 71, 1))),
          columnSpacing: optional(record, 44, 0),
          rowSpacing: optional(record, 45, 0)
        };
      case "TEXT":
      case "MTEXT": {
        const raw = textOf(record);
        const entity = { ...common, kind: type, x: need(record, 10), y: need(record, 20), height: optional(record, 40, 0), rotation: optional(record, 50, 0) };
        if (!(entity.height > 0)) {
          flatTexts += 1;
          return void 0;
        }
        return { ...entity, text: type === "TEXT" ? decodeText(raw) : decodeMtext(raw) };
      }
      case "SPLINE": {
        const fitPoints = pointsOf(record, 11, 21, false);
        const fit = fitPoints.length >= 2;
        const vertices = fit ? fitPoints : pointsOf(record, 10, 20, false);
        if (vertices.length < 2) {
          shortShapes += 1;
          return void 0;
        }
        return { ...common, kind: "SPLINE", vertices, closed: (optional(record, 70, 0) & 1) === 1, fit };
      }
    }
  };
  const readHeader = (start) => {
    let name = "";
    const corners = {};
    for (const group of start.groups) {
      if (group.code === 9)
        name = group.value.trim();
      else if (name === "$INSUNITS" && group.code === 70)
        units = numberOf(group);
      else if ((name === "$EXTMIN" || name === "$EXTMAX") && (group.code === 10 || group.code === 20))
        corners[name + group.code] = numberOf(group);
    }
    if (corners.$EXTMIN10 !== void 0 && corners.$EXTMIN20 !== void 0)
      extMin = [corners.$EXTMIN10, corners.$EXTMIN20];
    if (corners.$EXTMAX10 !== void 0 && corners.$EXTMAX20 !== void 0)
      extMax = [corners.$EXTMAX10, corners.$EXTMAX20];
  };
  const readTables = () => {
    let table = "";
    for (let record = take("TABLES"); record.type !== "ENDSEC"; record = take("TABLES")) {
      if (record.type === "TABLE")
        table = find(record, 2)?.value.trim() ?? "";
      else if (record.type === "ENDTAB")
        table = "";
      else if (record.type === "LAYER" && table === "LAYER") {
        const name = nameOf(needGroup(record, 2));
        if (!layers.has(name) && layers.size >= MAX_DXF_LAYERS)
          throw limitError(record.line, `the file has more than ${MAX_DXF_LAYERS} layers`);
        const colour = optional(record, 62, 7);
        layers.set(name, { name, colour: Math.abs(colour), on: colour >= 0, frozen: (optional(record, 70, 0) & 1) === 1, defined: true });
      }
    }
  };
  const readBlocks = () => {
    let open;
    for (let record = take("BLOCKS"); ; record = take("BLOCKS")) {
      if (record.type === "ENDSEC" || record.type === "BLOCK") {
        if (open !== void 0)
          throw inputError(open.line, `the block ${open.name} has no ENDBLK`);
        if (record.type === "ENDSEC")
          return;
        const name = nameOf(needGroup(record, 2));
        if (blocks.has(name))
          throw inputError(record.line, `the file has two blocks with the name ${name}`);
        if (blocks.size >= MAX_DXF_BLOCKS)
          throw limitError(record.line, `the file has more than ${MAX_DXF_BLOCKS} blocks`);
        open = { name, x: optional(record, 10, 0), y: optional(record, 20, 0), line: record.line, entities: [] };
        blocks.set(name, open);
      } else if (record.type === "ENDBLK") {
        if (open === void 0)
          throw inputError(record.line, "an ENDBLK has no BLOCK before it");
        open = void 0;
      } else {
        if (open === void 0)
          throw inputError(record.line, `a ${record.type} of the section BLOCKS is outside a block`);
        const entity = readEntity("BLOCKS", record);
        if (entity !== void 0)
          open.entities.push(entity);
      }
    }
  };
  const readEntities = () => {
    for (let record = take("ENTITIES"); record.type !== "ENDSEC"; record = take("ENTITIES")) {
      const entity = readEntity("ENTITIES", record);
      if (entity !== void 0) {
        top.push(entity);
        countKind(counts, entity.kind);
      }
    }
  };
  for (; ; ) {
    const record = next();
    if (record === void 0)
      throw inputError(lastLine, "the file does not end with the group 0 EOF");
    lastLine = record.line;
    if (record.type === "EOF")
      break;
    if (record.type !== "SECTION")
      throw inputError(record.line, `a ${record.type} is outside a section`);
    const name = nameOf(needGroup(record, 2));
    if (name === "HEADER")
      readHeader(record);
    if (name === "TABLES")
      readTables();
    else if (name === "BLOCKS")
      readBlocks();
    else if (name === "ENTITIES")
      readEntities();
    else
      while (take(name).type !== "ENDSEC")
        ;
  }
  let lost = 0;
  const countLost = (list) => {
    for (const entity of list)
      if (entity.kind === "INSERT" && !blocks.has(entity.block))
        lost += 1;
  };
  countLost(top);
  for (const block of blocks.values())
    countLost(block.entities);
  const warnings = [];
  for (const [kind, count] of skipped)
    warnings.push(`the engine does not draw the entity kind ${kind}: ${count} skipped`);
  if (meshes > 0)
    warnings.push(`the engine does not draw a 3D mesh: ${meshes} POLYLINE skipped`);
  if (shortShapes > 0)
    warnings.push(`a polyline or a spline with fewer than 2 points is not drawn: ${shortShapes} skipped`);
  if (flatTexts > 0)
    warnings.push(`a text with no height above 0 is not drawn: ${flatTexts} skipped`);
  if (lost > 0)
    warnings.push(`an INSERT of a block that the file does not hold is not drawn: ${lost} skipped`);
  if (extrusions > 0)
    warnings.push(`an extrusion direction other than (0, 0, 1) is ignored: ${extrusions} entities draw as in the XY plane`);
  const splines = [...top, ...[...blocks.values()].flatMap((block) => block.entities)].filter((entity) => entity.kind === "SPLINE");
  if (splines.length > 0) {
    const control = splines.filter((entity) => entity.kind === "SPLINE" && !entity.fit).length;
    warnings.push(`a SPLINE draws as straight lines between its points, so the curve is approximate: ${splines.length} drawn, ${control} through the control points`);
  }
  return {
    units,
    ...extMin !== void 0 && extMax !== void 0 ? { extents: { min: extMin, max: extMax } } : {},
    layers,
    blocks,
    entities: top,
    counts: kindCounts(counts),
    skipped: kindCounts(skipped),
    warnings
  };
}

export {
  MAX_DXF_GROUPS,
  MAX_DXF_ENTITIES,
  MAX_DXF_VERTICES,
  MAX_DXF_LAYERS,
  MAX_DXF_BLOCKS,
  MAX_DXF_KINDS,
  MAX_DXF_NAME_CHARS,
  MAX_DXF_TEXT_CHARS,
  BY_LAYER,
  DXF_KINDS,
  recordReader,
  DXF_UNITS,
  unitName,
  readDxf
};
