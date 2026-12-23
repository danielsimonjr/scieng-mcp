import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  countRead
} from "./chunk-CW455UDL.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/vcd/reader.js
var MAX_VCD_SCOPE_DEPTH = 32;
var MAX_VCD_DECLARATIONS = 65536;
var MAX_VCD_WORD_CHARS = 256;
var MAX_VCD_SIGNALS = 64;
var MAX_VCD_VECTOR_BITS = 1024;
var MAX_VCD_CELLS = 512;
var MAX_VCD_CHANGES = 65536;
var DEFAULT_VCD_SIGNALS = 8;
var DEFAULT_VCD_CELLS = 32;
var MAX_VCD_SIGNALS_CHARS = 16384;
var MAX_TIME = Number.MAX_SAFE_INTEGER;
var VALUE_TYPES = ["real", "realtime", "string"];
var TIMESCALE_WORD = /^(1|10|100)(s|ms|us|ns|ps|fs)$/;
var WHOLE_NUMBER = /^[0-9]+$/;
var plainError = (message) => new RenderError("E_INPUT", message);
var plainLimit = (message) => new RenderError("E_LIMIT", message);
var faultAt = (word, message) => inputError(word.line, message, word.column);
var limitAt = (word, message) => new RenderError("E_LIMIT", `line ${word.line}: ${message}`, { line: word.line, column: word.column });
function isBlank(code) {
  return code === 32 || code === 9 || code === 10 || code === 13;
}
function nextWord(words) {
  const { source } = words;
  const first = words.index;
  let index = first;
  while (index < source.length) {
    const code = source.charCodeAt(index);
    if (!isBlank(code))
      break;
    index += 1;
    if (code === 10) {
      words.line += 1;
      words.lineStart = index;
    }
  }
  const start = index;
  while (index < source.length && !isBlank(source.charCodeAt(index)))
    index += 1;
  words.index = index;
  countRead(first, index);
  if (index === start)
    return void 0;
  return { text: source.slice(start, index), line: words.line, column: start - words.lineStart + 1 };
}
var noEnd = (keyword) => faultAt(keyword, `the section ${keyword.text} has no $end`);
function skipSection(words, keyword) {
  for (; ; ) {
    const word = nextWord(words);
    if (word === void 0)
      throw noEnd(keyword);
    if (word.text === "$end")
      return;
  }
}
function expectEnd(words, keyword) {
  const word = nextWord(words);
  if (word === void 0)
    throw noEnd(keyword);
  if (word.text !== "$end")
    throw faultAt(word, `the word ${JSON.stringify(word.text)} must be $end`);
}
function sectionWords(words, keyword) {
  const found = [];
  for (; ; ) {
    const word = nextWord(words);
    if (word === void 0)
      throw noEnd(keyword);
    if (word.text === "$end")
      return found;
    found.push(word);
  }
}
function checkLength(word) {
  if (word.text.length > MAX_VCD_WORD_CHARS)
    throw limitAt(word, `a word of the header has more than ${MAX_VCD_WORD_CHARS} characters`);
}
function readTimescale(words, keyword) {
  const parts = sectionWords(words, keyword).map((word) => word.text);
  const match = parts.length === 1 || parts.length === 2 ? TIMESCALE_WORD.exec(parts.join("")) : null;
  if (match === null || parts.length === 2 && parts[0] !== match[1]) {
    throw faultAt(keyword, `the $timescale must be 1, 10 or 100 and one of the units s, ms, us, ns, ps and fs; this one is ${JSON.stringify(parts.join(" "))}`);
  }
  return { value: Number(match[1]), unit: match[2] };
}
function readVariable(words, keyword, scope, prefix, codes) {
  const parts = sectionWords(words, keyword);
  if (parts.length < 4)
    throw faultAt(keyword, "a $var needs a type, a size, a code and a name");
  const [type, sizeWord, code, nameWord] = parts;
  checkLength(type);
  checkLength(sizeWord);
  if (!WHOLE_NUMBER.test(sizeWord.text))
    throw faultAt(sizeWord, `the size ${JSON.stringify(sizeWord.text)} of a $var must be a whole number`);
  checkLength(code);
  checkLength(nameWord);
  let name = nameWord.text;
  let range = "";
  const bracket = name.indexOf("[");
  if (bracket > 0 && name.endsWith("]")) {
    range = name.slice(bracket);
    name = name.slice(0, bracket);
  }
  for (const word of parts.slice(4)) {
    checkLength(word);
    if (!word.text.startsWith("[") || !word.text.endsWith("]")) {
      throw faultAt(word, `the word ${JSON.stringify(word.text)} after the name of a $var must be a range in square brackets`);
    }
    range += word.text;
    if (range.length > MAX_VCD_WORD_CHARS)
      throw limitAt(word, `the range of a $var has more than ${MAX_VCD_WORD_CHARS} characters`);
  }
  const size = Number(sizeWord.text);
  const known = codes.get(code.text);
  if (known === void 0)
    codes.set(code.text, { size, selected: false, times: [], values: [] });
  else if (known.size !== size)
    throw faultAt(code, `the code ${JSON.stringify(code.text)} has a variable of ${known.size} bits already; this variable has ${size}`);
  return {
    name,
    type: type.text,
    size,
    code: code.text,
    ...range === "" ? {} : { range },
    ...scope === void 0 ? {} : { scope },
    path: prefix + name,
    line: keyword.line
  };
}
function readHeader(words) {
  const header = { scopes: [], variables: [], codes: /* @__PURE__ */ new Map(), warnings: [] };
  const open = [];
  const unknown = /* @__PURE__ */ new Set();
  for (; ; ) {
    const keyword = nextWord(words);
    if (keyword === void 0)
      throw plainError("the header has no $enddefinitions section");
    const top = open[open.length - 1];
    switch (keyword.text) {
      case "$enddefinitions":
        expectEnd(words, keyword);
        return header;
      case "$comment":
      case "$date":
      case "$version":
        skipSection(words, keyword);
        break;
      case "$timescale":
        header.timescale = readTimescale(words, keyword);
        break;
      case "$scope": {
        const parts = sectionWords(words, keyword);
        if (parts.length !== 2)
          throw faultAt(keyword, "a $scope needs a kind and a name");
        const [kind, name] = parts;
        checkLength(kind);
        checkLength(name);
        if (open.length + 1 > MAX_VCD_SCOPE_DEPTH)
          throw limitAt(keyword, `the scopes nest deeper than ${MAX_VCD_SCOPE_DEPTH} levels`);
        if (header.scopes.length + header.variables.length + 1 > MAX_VCD_DECLARATIONS)
          throw limitAt(keyword, `the header has more than ${MAX_VCD_DECLARATIONS} scopes and variables`);
        open.push({ scope: header.scopes.length, prefix: `${top === void 0 ? "" : top.prefix}${name.text}.` });
        header.scopes.push({ name: name.text, kind: kind.text, ...top === void 0 ? {} : { parent: top.scope }, line: keyword.line });
        break;
      }
      case "$upscope":
        expectEnd(words, keyword);
        if (top === void 0)
          throw faultAt(keyword, "this $upscope closes no scope");
        open.pop();
        break;
      case "$var": {
        const variable = readVariable(words, keyword, top?.scope, top === void 0 ? "" : top.prefix, header.codes);
        if (header.scopes.length + header.variables.length + 1 > MAX_VCD_DECLARATIONS)
          throw limitAt(keyword, `the header has more than ${MAX_VCD_DECLARATIONS} scopes and variables`);
        header.variables.push(variable);
        break;
      }
      default:
        if (!keyword.text.startsWith("$") || keyword.text === "$end")
          throw faultAt(keyword, `the word ${JSON.stringify(keyword.text)} is not a keyword of the header`);
        skipSection(words, keyword);
        if (!unknown.has(keyword.text)) {
          unknown.add(keyword.text);
          header.warnings.push(`the header keyword ${keyword.text} is not in the subset; the reader skips its section`);
        }
    }
  }
}
function withRange(variable, base) {
  return variable.range === void 0 ? base : base + variable.range;
}
function canShow(variable) {
  return !VALUE_TYPES.includes(variable.type) && variable.size >= 1 && variable.size <= MAX_VCD_VECTOR_BITS;
}
function checkShown(variable) {
  if (VALUE_TYPES.includes(variable.type)) {
    throw inputError(variable.line, `the diagram cannot show the variable ${variable.path} of the type ${variable.type}`);
  }
  if (variable.size < 1 || variable.size > MAX_VCD_VECTOR_BITS) {
    const message = `line ${variable.line}: the variable ${variable.path} has ${variable.size} bits; the diagram shows a variable of 1 to ${MAX_VCD_VECTOR_BITS} bits`;
    throw new RenderError(variable.size < 1 ? "E_INPUT" : "E_LIMIT", message, { line: variable.line });
  }
}
function addTo(index, key, variable) {
  const list = index.get(key);
  if (list === void 0)
    index.set(key, [variable]);
  else if (!list.includes(variable))
    list.push(variable);
}
function selectNamed(option, variables) {
  const items = option.split(",").map((item) => item.trim());
  if (items.includes(""))
    throw plainError("option signals has an empty item");
  if (items.length > MAX_VCD_SIGNALS)
    throw plainLimit(`option signals names ${items.length} signals; the limit is ${MAX_VCD_SIGNALS}`);
  const paths = /* @__PURE__ */ new Map();
  const names = /* @__PURE__ */ new Map();
  for (const variable of variables) {
    addTo(paths, variable.path, variable);
    addTo(paths, withRange(variable, variable.path), variable);
    addTo(names, variable.name, variable);
    addTo(names, withRange(variable, variable.name), variable);
  }
  return items.map((item) => {
    const found = paths.get(item) ?? names.get(item);
    if (found === void 0)
      throw plainError(`option signals: no variable has the path or the name ${JSON.stringify(item)}`);
    if (found.length > 1) {
      throw plainError(`option signals: the item ${JSON.stringify(item)} fits ${found.length} variables, for example ${found[0].path} and ${found[1].path}; give the path`);
    }
    checkShown(found[0]);
    return found[0];
  });
}
function selectSignals(option, header) {
  let chosen;
  if (option === void 0) {
    const shown = header.variables.filter(canShow);
    if (shown.length === 0)
      throw plainError("the dump declares no variable that the diagram can show");
    chosen = shown.slice(0, DEFAULT_VCD_SIGNALS);
    if (shown.length > DEFAULT_VCD_SIGNALS) {
      header.warnings.push(`the diagram shows the first ${DEFAULT_VCD_SIGNALS} of ${shown.length} signals; the option signals selects other signals`);
    }
  } else {
    chosen = selectNamed(option, header.variables);
  }
  const uses = /* @__PURE__ */ new Map();
  for (const variable of chosen) {
    const label = withRange(variable, variable.name);
    uses.set(label, (uses.get(label) ?? 0) + 1);
  }
  return chosen.map((variable) => {
    const state = header.codes.get(variable.code);
    state.selected = true;
    const label = withRange(variable, variable.name);
    return { variable, name: uses.get(label) === 1 ? label : withRange(variable, variable.path), times: state.times, values: state.values };
  });
}
function bitOf(code) {
  if (code === 48)
    return "0";
  if (code === 49)
    return "1";
  if (code === 120 || code === 88)
    return "x";
  if (code === 122 || code === 90)
    return "z";
  return void 0;
}
function bitsOf(word) {
  let bits = "";
  for (let index = 1; index < word.text.length; index += 1) {
    const bit = bitOf(word.text.charCodeAt(index));
    if (bit === void 0)
      throw faultAt(word, `the value ${JSON.stringify(word.text)} holds the character ${JSON.stringify(word.text.charAt(index))}; a value holds 0, 1, x and z only`);
    bits += bit;
  }
  if (bits === "")
    throw faultAt(word, `the value ${JSON.stringify(word.text)} holds no bit`);
  return bits;
}
function extend(bits, size) {
  const first = bits.charAt(0);
  return (first === "x" || first === "z" ? first : "0").repeat(size - bits.length) + bits;
}
function smallestGap(times) {
  let gap;
  for (let index = 1; index < times.length; index += 1) {
    const here = times[index] - times[index - 1];
    if (gap === void 0 || here < gap)
      gap = here;
  }
  return gap;
}
function recordChange(body, state, value, at) {
  if (value === state.last)
    return;
  state.last = value;
  if (body.from === void 0 || body.time < body.from) {
    state.initial = value;
    return;
  }
  if (body.time >= body.until)
    return;
  const times = body.changeTimes;
  if (times[times.length - 1] !== body.time) {
    if (times.length >= body.maxTimes)
      return;
    times.push(body.time);
  }
  const count = state.times.length;
  if (count > 0 && state.times[count - 1] === body.time) {
    state.times.pop();
    state.values.pop();
    body.kept -= 1;
    if (value === (count > 1 ? state.values[count - 2] : state.initial))
      return;
  }
  body.kept += 1;
  if (body.kept > MAX_VCD_CHANGES)
    throw limitAt(at, `the window holds more than ${MAX_VCD_CHANGES} changes of the selected signals; give a smaller window`);
  state.times.push(body.time);
  state.values.push(value);
}
function codeAfter(words, value) {
  const code = nextWord(words);
  if (code === void 0)
    throw faultAt(value, `the value change ${JSON.stringify(value.text)} has no identifier code`);
  return code;
}
function applyChange(body, codes, bits, codeText, code, value) {
  const state = codes.get(codeText);
  if (state === void 0)
    throw faultAt(code, `no variable has the identifier code ${JSON.stringify(codeText)}`);
  if (bits.length > state.size)
    throw faultAt(value, `the value ${JSON.stringify(value.text)} has ${bits.length} bits, but the variable has ${state.size}`);
  if (state.selected)
    recordChange(body, state, extend(bits, state.size), value);
}
function readTime(body, word, options) {
  const digits = word.text.slice(1);
  if (!WHOLE_NUMBER.test(digits))
    throw faultAt(word, `the time ${JSON.stringify(word.text)} must be # and a whole number`);
  const time = Number(digits);
  if (time > MAX_TIME)
    throw limitAt(word, `the time ${JSON.stringify(word.text)} is more than ${MAX_TIME}`);
  if (time < body.time)
    throw faultAt(word, `the time ${time} is less than the time ${body.time} before it`);
  body.time = time;
  body.end = time;
  if (body.marked)
    return;
  body.marked = true;
  body.start = time;
  if (body.from === void 0) {
    body.from = time;
    if (options.to === void 0 && options.step !== void 0)
      body.until = time + DEFAULT_VCD_CELLS * options.step;
  }
}
function readBody(words, header, options) {
  const body = {
    time: 0,
    marked: false,
    start: 0,
    end: 0,
    from: options.from,
    until: Number.POSITIVE_INFINITY,
    changeTimes: [],
    maxTimes: Number.POSITIVE_INFINITY,
    kept: 0,
    valueWarning: false
  };
  if (options.to !== void 0)
    body.until = options.to;
  else if (options.step === void 0)
    body.maxTimes = DEFAULT_VCD_CELLS + 1;
  else if (options.from !== void 0)
    body.until = options.from + DEFAULT_VCD_CELLS * options.step;
  for (; ; ) {
    const word = nextWord(words);
    if (word === void 0)
      return body;
    const first = word.text.charAt(0);
    if (first === "#") {
      readTime(body, word, options);
    } else if (first === "b" || first === "B") {
      const bits = bitsOf(word);
      const code = codeAfter(words, word);
      applyChange(body, header.codes, bits, code.text, code, word);
    } else if (bitOf(word.text.charCodeAt(0)) !== void 0) {
      if (word.text.length === 1)
        throw faultAt(word, `the value change ${JSON.stringify(word.text)} has no identifier code`);
      applyChange(body, header.codes, bitOf(word.text.charCodeAt(0)), word.text.slice(1), word, word);
    } else if (first === "r" || first === "R" || first === "s" || first === "S") {
      codeAfter(words, word);
      body.valueWarning = true;
    } else if (word.text === "$comment") {
      skipSection(words, word);
    } else if (word.text !== "$end" && word.text !== "$dumpvars" && word.text !== "$dumpall" && word.text !== "$dumpon" && word.text !== "$dumpoff") {
      throw faultAt(word, `the word ${JSON.stringify(word.text)} is not a time, a value change or a dump command`);
    }
  }
}
function resolveWindow(body, options, warnings) {
  const from = body.from ?? 0;
  if (options.to !== void 0 && options.to <= from)
    throw plainError(`the end of the window, ${options.to}, must be after its start, ${from}`);
  if (from > body.end)
    throw plainError(`the start of the window, ${from}, is after the end of the dump, ${body.end}`);
  const gap = smallestGap(body.changeTimes);
  if (options.to === void 0) {
    const step2 = options.step ?? gap ?? 1;
    const to = Math.min(from + DEFAULT_VCD_CELLS * step2, body.end + step2);
    if (to > MAX_TIME)
      throw plainLimit(`the end of the window is more than ${MAX_TIME}`);
    return { from, to, step: step2 };
  }
  const span = options.to - from;
  if (options.step !== void 0) {
    const cells = Math.ceil(span / options.step);
    if (cells > MAX_VCD_CELLS)
      throw plainLimit(`the window has ${cells} cells; the limit is ${MAX_VCD_CELLS}; give a larger step or a smaller window`);
    return { from, to: options.to, step: options.step };
  }
  let step = gap ?? Math.ceil(span / DEFAULT_VCD_CELLS);
  if (Math.ceil(span / step) > MAX_VCD_CELLS) {
    const wide = Math.ceil(span / MAX_VCD_CELLS);
    warnings.push(`the default step of ${step} gives more than ${MAX_VCD_CELLS} cells; the step is ${wide}`);
    step = wide;
  }
  return { from, to: options.to, step };
}
function readVcd(source, options = {}) {
  const words = { source, index: 0, line: 1, lineStart: 0 };
  const header = readHeader(words);
  const signals = selectSignals(options.signals, header);
  const body = readBody(words, header, options);
  if (body.valueWarning)
    header.warnings.push("the dump holds real or string value changes; the diagram ignores them");
  const window = resolveWindow(body, options, header.warnings);
  for (const signal of signals) {
    const initial = header.codes.get(signal.variable.code).initial;
    if (initial !== void 0)
      signal.initial = initial;
  }
  return {
    ...header.timescale === void 0 ? {} : { timescale: header.timescale },
    scopes: header.scopes,
    variables: header.variables,
    start: body.start,
    end: body.end,
    window,
    signals,
    warnings: header.warnings
  };
}

export {
  MAX_VCD_SCOPE_DEPTH,
  MAX_VCD_DECLARATIONS,
  MAX_VCD_WORD_CHARS,
  MAX_VCD_SIGNALS,
  MAX_VCD_VECTOR_BITS,
  MAX_VCD_CELLS,
  MAX_VCD_CHANGES,
  DEFAULT_VCD_SIGNALS,
  DEFAULT_VCD_CELLS,
  MAX_VCD_SIGNALS_CHARS,
  readVcd
};
