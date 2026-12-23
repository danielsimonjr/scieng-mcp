import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/wavedrom/annotations.js
var MAX_EDGES = 256;
var MAX_NOTE_CHARS = 256;
var MAX_HSCALE = 8;
var MAX_TICK = 1e6;
var MAX_EVERY = 4096;
var LINES = [
  ["-", "line"],
  ["~", "curve"],
  ["-~", "lineCurve"],
  ["~-", "curveLine"],
  ["-|", "stepEnd"],
  ["|-", "stepStart"],
  ["-|-", "stepMiddle"]
];
var SHAPES = new Map(LINES.flatMap(([chars, line]) => [
  [chars, { line, startArrow: false, endArrow: false }],
  [`${chars}>`, { line, startArrow: false, endArrow: true }],
  [`<${chars}`, { line, startArrow: true, endArrow: false }],
  [`<${chars}>`, { line, startArrow: true, endArrow: true }]
]));
var EDGE_SHAPES = [...SHAPES.keys()];
var inputError = (message) => new RenderError("E_INPUT", message);
var limitError = (message) => new RenderError("E_LIMIT", message);
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isWholeIn(value, low, high) {
  return typeof value === "number" && Number.isInteger(value) && value >= low && value <= high;
}
function readNodes(value, owner, cells, period, phase, seen) {
  if (typeof value !== "string")
    throw inputError(`${owner}: node must be a text`);
  if (value.length > cells + 1)
    throw inputError(`${owner}: node has more characters than the wave has cells plus 1`);
  const nodes = [];
  for (let cell = 0; cell < value.length; cell += 1) {
    const name = value.charAt(cell);
    if (name === ".")
      continue;
    const lower = name >= "a" && name <= "z";
    if (!lower && !(name >= "A" && name <= "Z") && !(name >= "0" && name <= "9")) {
      throw inputError(`${owner}: the node character ${JSON.stringify(name)} at position ${cell + 1} must be a point, a letter or a digit`);
    }
    const place = `position ${cell + 1}`;
    const first = seen.get(name);
    if (first !== void 0)
      throw inputError(`${owner}: the node "${name}" at ${place} has the name of the node at ${first}`);
    if (cell * period - phase < -1e-9)
      throw inputError(`${owner}: the node "${name}" at ${place} is before the first column`);
    seen.set(name, `${place} of ${owner}`);
    nodes.push({ name, cell, label: !lower });
  }
  return nodes;
}
function readEdges(value, declared) {
  if (!Array.isArray(value))
    throw inputError("the key edge of the wavedrom source must be a list of texts");
  if (value.length > MAX_EDGES)
    throw limitError(`the wavedrom source has more than ${MAX_EDGES} edges`);
  return value.map((item, index) => {
    const place = `edge[${index}]`;
    if (typeof item !== "string")
      throw inputError(`${place} must be a text`);
    if (item.length > MAX_NOTE_CHARS)
      throw limitError(`${place} has more than ${MAX_NOTE_CHARS} characters`);
    const blank = item.indexOf(" ");
    const head = blank < 0 ? item : item.slice(0, blank);
    const label = blank < 0 ? "" : item.slice(blank + 1).trim();
    if (head.length < 3)
      throw inputError(`${place} must have the form <from><shape><to>, then optionally a blank and a label`);
    const shape = head.slice(1, -1);
    const parts = SHAPES.get(shape);
    if (parts === void 0)
      throw inputError(`${place}: unknown shape ${JSON.stringify(shape)}`);
    const from = head.charAt(0);
    const to = head.charAt(head.length - 1);
    for (const name of [from, to]) {
      if (!declared(name))
        throw inputError(`${place} names the node ${JSON.stringify(name)}, and no signal declares it`);
    }
    if (from === to)
      throw inputError(`${place} goes from the node "${from}" to the same node`);
    return { from, to, line: parts.line, startArrow: parts.startArrow, endArrow: parts.endArrow, label };
  });
}
var CAPTION_KEYS = ["text", "tick", "tock", "every"];
function readCaption(value, key, warnings) {
  if (!isRecord(value))
    throw inputError(`the key ${key} of the wavedrom source must be an object`);
  for (const name of Object.keys(value)) {
    if (!CAPTION_KEYS.includes(name))
      warnings.push(`the diagram ignores the key ${name} of ${key}`);
  }
  const text = value.text ?? "";
  if (Array.isArray(text))
    throw new RenderError("E_UNSUPPORTED", `${key}.text is a JsonML array; the reader reads only plain text`);
  if (typeof text !== "string")
    throw inputError(`${key}.text must be a plain text`);
  if (text.length > MAX_NOTE_CHARS)
    throw limitError(`${key}.text has more than ${MAX_NOTE_CHARS} characters`);
  const caption = { text, every: 1 };
  for (const name of ["tick", "tock"]) {
    const first = value[name];
    if (first === void 0)
      continue;
    if (!isWholeIn(first, -MAX_TICK, MAX_TICK))
      throw inputError(`${key}.${name} must be a whole number from -${MAX_TICK} to ${MAX_TICK}`);
    caption[name] = first;
  }
  if (value.every !== void 0) {
    if (!isWholeIn(value.every, 1, MAX_EVERY))
      throw inputError(`${key}.every must be a whole number from 1 to ${MAX_EVERY}`);
    caption.every = value.every;
  }
  return caption;
}
function readConfig(value, warnings) {
  if (!isRecord(value))
    throw inputError("the key config of the wavedrom source must be an object");
  for (const name of Object.keys(value)) {
    if (name !== "hscale")
      warnings.push(`the diagram ignores the key ${name} of config`);
  }
  if (value.hscale === void 0)
    return void 0;
  if (!isWholeIn(value.hscale, 1, MAX_HSCALE))
    throw inputError(`config.hscale must be a whole number from 1 to ${MAX_HSCALE}`);
  return value.hscale;
}

// node_modules/@danielsimonjr/sciengjs/dist/wavedrom/reader.js
var MAX_GROUP_DEPTH = 8;
var MAX_ROWS = 256;
var MAX_WAVE_CHARS = 1024;
var MAX_TOTAL_CELLS = 32768;
var MAX_COLUMNS = 4096;
var MAX_TEXT_CHARS = 256;
var MAX_PERIOD = 64;
var MAX_PHASE = 1024;
var LEVEL_KINDS = /* @__PURE__ */ new Map([
  ["0", "low"],
  ["1", "high"],
  ["l", "lowSharp"],
  ["h", "highSharp"],
  ["d", "pullDown"],
  ["u", "pullUp"],
  ["x", "unknown"],
  ["z", "highZ"],
  ["p", "clockPos"],
  ["n", "clockNeg"]
]);
var TOP_KEYS = ["signal", "edge", "head", "foot", "config"];
var SIGNAL_KEYS = ["name", "wave", "data", "period", "phase", "node"];
var inputError2 = (message) => new RenderError("E_INPUT", message);
var limitError2 = (message) => new RenderError("E_LIMIT", message);
function startRun(char, start) {
  const level = LEVEL_KINDS.get(char);
  if (level !== void 0)
    return { kind: level, start, length: 1, gaps: [], fill: 0, arrow: false };
  if (char === "P")
    return { kind: "clockPos", start, length: 1, gaps: [], fill: 0, arrow: true };
  if (char === "N")
    return { kind: "clockNeg", start, length: 1, gaps: [], fill: 0, arrow: true };
  if (char === "=")
    return { kind: "bus", start, length: 1, gaps: [], fill: 2, arrow: false };
  if (char >= "2" && char <= "9")
    return { kind: "bus", start, length: 1, gaps: [], fill: Number(char), arrow: false };
  return void 0;
}
function parseWave(wave, owner) {
  const runs = [];
  let last;
  for (let index = 0; index < wave.length; index += 1) {
    const char = wave.charAt(index);
    if (char === "." || char === "|") {
      if (last === void 0) {
        last = { kind: "unknown", start: 0, length: 0, gaps: [], fill: 0, arrow: false };
        runs.push(last);
      }
      last.length += 1;
      if (char === "|")
        last.gaps.push(index);
      continue;
    }
    const next = startRun(char, index);
    if (next === void 0) {
      throw inputError2(`${owner}: unknown wave character ${JSON.stringify(char)} at position ${index + 1}`);
    }
    if (last !== void 0 && next.kind !== "bus" && last.kind === next.kind && last.arrow === next.arrow) {
      last.length += 1;
      continue;
    }
    runs.push(next);
    last = next;
  }
  return runs;
}
function checkNesting(text) {
  let depth = 0;
  let inString = false;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (inString) {
      if (code === 92)
        index += 1;
      else if (code === 34)
        inString = false;
    } else if (code === 34) {
      inString = true;
    } else if (code === 91 || code === 123) {
      depth += 1;
      if (depth > MAX_NESTING)
        throw nestingError("WaveJSON source");
    } else if (code === 93 || code === 125) {
      depth -= 1;
    }
  }
}
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readData(value, owner) {
  let labels;
  if (typeof value === "string") {
    labels = value.split(/\s+/).filter((word) => word !== "");
  } else if (Array.isArray(value)) {
    labels = value.map((item, index) => {
      if (typeof item === "string")
        return item;
      if (typeof item === "number")
        return String(item);
      throw inputError2(`${owner}: data[${index}] must be a text or a number`);
    });
  } else {
    throw inputError2(`${owner}: data must be a text or a list of texts and numbers`);
  }
  if (labels.length > MAX_WAVE_CHARS)
    throw limitError2(`${owner}: data has more than ${MAX_WAVE_CHARS} labels`);
  labels.forEach((label, index) => {
    if (label.length > MAX_TEXT_CHARS)
      throw limitError2(`${owner}: data[${index}] has more than ${MAX_TEXT_CHARS} characters`);
  });
  return labels;
}
function readSignal(source, path, state) {
  const name = source.name ?? "";
  if (typeof name !== "string")
    throw inputError2(`${path}: name must be a text`);
  if (name.length > MAX_TEXT_CHARS)
    throw limitError2(`${path}: name has more than ${MAX_TEXT_CHARS} characters`);
  const owner = `signal ${JSON.stringify(name)} at ${path}`;
  for (const key of Object.keys(source)) {
    if (!SIGNAL_KEYS.includes(key))
      state.warnings.push(`${owner}: the diagram ignores the key ${key}`);
  }
  const wave = source.wave ?? "";
  if (typeof wave !== "string")
    throw inputError2(`${owner}: wave must be a text`);
  if (wave.length > MAX_WAVE_CHARS)
    throw limitError2(`${owner}: wave has more than ${MAX_WAVE_CHARS} characters`);
  state.cells += wave.length;
  if (state.cells > MAX_TOTAL_CELLS)
    throw limitError2(`the waves of the wavedrom source have more than ${MAX_TOTAL_CELLS} cells`);
  const runs = parseWave(wave, owner);
  const period = source.period === void 0 ? 1 : source.period;
  if (typeof period !== "number" || !(period > 0) || !(period <= MAX_PERIOD)) {
    throw inputError2(`${owner}: period must be a number above 0 and not more than ${MAX_PERIOD}`);
  }
  const phase = source.phase === void 0 ? 0 : source.phase;
  if (typeof phase !== "number" || !(phase >= -MAX_PHASE) || !(phase <= MAX_PHASE)) {
    throw inputError2(`${owner}: phase must be a number from -${MAX_PHASE} to ${MAX_PHASE}`);
  }
  if (wave.length > 0) {
    const span = Math.ceil(wave.length * period - phase - 1e-9);
    if (span > MAX_COLUMNS)
      throw limitError2(`${owner}: the row is wider than ${MAX_COLUMNS} columns`);
    state.columns = Math.max(state.columns, span);
  }
  if (source.data !== void 0) {
    const labels = readData(source.data, owner);
    const buses = runs.filter((run) => run.kind === "bus");
    buses.forEach((run, index) => {
      const label = labels[index];
      if (label !== void 0)
        run.label = label;
    });
    const spare = labels.length - buses.length;
    if (spare > 0)
      state.warnings.push(`${owner}: ${spare} ${spare === 1 ? "label of data has" : "labels of data have"} no bus value`);
  }
  const row = { type: "signal", name, runs, cells: wave.length, period, phase };
  if (source.node !== void 0) {
    const nodes = readNodes(source.node, owner, wave.length, period, phase, state.nodes);
    if (nodes.length > 0)
      row.nodes = nodes;
  }
  return row;
}
function readRows(items, path, first, depth, state) {
  const rows = [];
  for (let index = first; index < items.length; index += 1) {
    const item = items[index];
    const place = `${path}[${index}]`;
    state.rows += 1;
    if (state.rows > MAX_ROWS)
      throw limitError2(`the wavedrom source has more than ${MAX_ROWS} rows`);
    if (Array.isArray(item)) {
      const name = item[0];
      if (typeof name !== "string")
        throw inputError2(`${place} is a group, and its first item must be the name of the group`);
      if (name.length > MAX_TEXT_CHARS)
        throw limitError2(`${place}: the name of the group has more than ${MAX_TEXT_CHARS} characters`);
      if (depth + 1 > MAX_GROUP_DEPTH)
        throw limitError2(`the groups of the wavedrom source nest deeper than ${MAX_GROUP_DEPTH} levels`);
      state.groupDepth = Math.max(state.groupDepth, depth + 1);
      rows.push({ type: "group", name, rows: readRows(item, place, 1, depth + 1, state) });
    } else if (isRecord2(item)) {
      rows.push(readSignal(item, place, state));
    } else {
      throw inputError2(`${place} must be a signal object or a group list`);
    }
  }
  return rows;
}
function readWaveJson(source) {
  checkNesting(source);
  let parsed;
  try {
    parsed = JSON.parse(source);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw inputError2(`the wavedrom source must be JSON, with each key in double quotes: ${detail}`);
  }
  if (!isRecord2(parsed))
    throw inputError2("the wavedrom source must be a JSON object with the key signal");
  const signal = parsed.signal;
  if (!Array.isArray(signal))
    throw inputError2("the key signal of the wavedrom source must be a list of rows");
  const state = { rows: 0, cells: 0, columns: 1, groupDepth: 0, warnings: [], nodes: /* @__PURE__ */ new Map() };
  for (const key of Object.keys(parsed)) {
    if (!TOP_KEYS.includes(key))
      state.warnings.push(`the diagram ignores the top-level key ${key}`);
  }
  const rows = readRows(signal, "signal", 0, 0, state);
  const diagram = { rows, columns: state.columns, groupDepth: state.groupDepth, warnings: state.warnings };
  if (parsed.edge !== void 0) {
    const edges = readEdges(parsed.edge, (name) => state.nodes.has(name));
    if (edges.length > 0)
      diagram.edges = edges;
  }
  if (parsed.head !== void 0)
    diagram.head = readCaption(parsed.head, "head", state.warnings);
  if (parsed.foot !== void 0)
    diagram.foot = readCaption(parsed.foot, "foot", state.warnings);
  if (parsed.config !== void 0) {
    const hscale = readConfig(parsed.config, state.warnings);
    if (hscale !== void 0)
      diagram.hscale = hscale;
  }
  return diagram;
}

export {
  MAX_GROUP_DEPTH,
  MAX_ROWS,
  MAX_WAVE_CHARS,
  MAX_TOTAL_CELLS,
  MAX_COLUMNS,
  MAX_TEXT_CHARS,
  MAX_PERIOD,
  MAX_PHASE,
  parseWave,
  readWaveJson
};
