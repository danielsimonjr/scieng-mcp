import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MODELICA_CLASS_MAX
} from "./chunk-DW5PAEF6.mjs";
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/modelica/annotation.js
var MAX_PLACEMENT_VALUE = 1e6;
var UNREADABLE = "unreadable";
var isOpen = (t) => t.kind === "symbol" && (t.text === "(" || t.text === "[" || t.text === "{");
var isClose = (t) => t.kind === "symbol" && (t.text === ")" || t.text === "]" || t.text === "}");
function argument(tokens, [from, to], name, next) {
  let depth = 0;
  for (let i = from; i < to; i += 1) {
    const t = tokens[i];
    if (isOpen(t))
      depth += 1;
    else if (isClose(t))
      depth -= 1;
    else if (depth === 0 && t.kind === "name" && t.text === name && i + 1 < to && tokens[i + 1].text === next)
      return i + 2;
  }
  return -1;
}
function group(tokens, range, name) {
  const from = argument(tokens, range, name, "(");
  if (from < 0)
    return void 0;
  let depth = 1;
  let to = from;
  for (; depth > 0; to += 1) {
    if (isOpen(tokens[to]))
      depth += 1;
    else if (isClose(tokens[to]))
      depth -= 1;
  }
  return [from, to - 1];
}
function literals(tokens, at, to, shape) {
  const out = [];
  let i = at;
  for (const part of shape) {
    let t = tokens[i];
    if (part !== "n") {
      if (i >= to || t.text !== part)
        return void 0;
      i += 1;
      continue;
    }
    let sign = 1;
    if (i < to && (t.text === "-" || t.text === "+")) {
      if (t.text === "-")
        sign = -1;
      i += 1;
      t = tokens[i];
    }
    if (i >= to || t.kind !== "number")
      return void 0;
    const value = sign * Number(t.text);
    if (!(Math.abs(value) <= MAX_PLACEMENT_VALUE))
      return void 0;
    out.push(value);
    i += 1;
  }
  if (i < to && tokens[i].text !== ",")
    return void 0;
  return out;
}
function readPlacement(tokens, from, to) {
  const placement = group(tokens, [from, to], "Placement");
  if (placement === void 0)
    return void 0;
  const transformation = group(tokens, placement, "transformation");
  if (transformation === void 0)
    return UNREADABLE;
  const extentAt = argument(tokens, transformation, "extent", "=");
  if (extentAt < 0)
    return UNREADABLE;
  const extent = literals(tokens, extentAt, transformation[1], "{{n,n},{n,n}}");
  if (extent === void 0)
    return UNREADABLE;
  const originAt = argument(tokens, transformation, "origin", "=");
  const origin = originAt < 0 ? [0, 0] : literals(tokens, originAt, transformation[1], "{n,n}");
  if (origin === void 0)
    return UNREADABLE;
  const [x1, y1, x2, y2] = extent;
  return { x: origin[0] + (x1 + x2) / 2, y: origin[1] + (y1 + y2) / 2, width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) };
}

// node_modules/@danielsimonjr/sciengjs/dist/modelica/tokens.js
var MAX_MODELICA_TOKENS = 2e5;
var MAX_MODELICA_NAME = 256;
var KEYWORDS = new Set("algorithm and annotation block break class connect connector constant constrainedby der discrete each else elseif elsewhen encapsulated end enumeration equation expandable extends external false final flow for function if import impure in initial inner input loop model not operator or outer output package parameter partial protected public pure record redeclare replaceable return stream then true type when while within".split(" "));
var LONG_SYMBOLS = [":=", "==", "<>", "<=", ">=", ".+", ".-", ".*", "./", ".^"];
var SHORT_SYMBOLS = "(){}[];:,.=+-*/^<>";
var CLOSER = { "(": ")", "[": "]", "{": "}" };
var STRING_ESCAPES = {
  "'": "'",
  '"': '"',
  "?": "?",
  "\\": "\\",
  a: "\x07",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "	",
  v: "\v"
};
var NAME = /[A-Za-z_][A-Za-z0-9_]*/y;
var MANTISSA = /(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)/y;
var EXPONENT = /[eE][+-]?[0-9]+/y;
function match(pattern, source, at) {
  pattern.lastIndex = at;
  return pattern.exec(source)?.[0];
}
function stringValue(token) {
  return token.text.slice(1, -1).replace(/\\(.)/g, (_all, c) => STRING_ESCAPES[c]);
}
function tokenize(source, maxTokens = MAX_MODELICA_TOKENS) {
  const tokens = [];
  const open = [];
  let at = 0;
  let line = 1;
  let lineStart = 0;
  const countLines = (from, to) => {
    for (let k = source.indexOf("\n", from); k >= 0 && k < to; k = source.indexOf("\n", k + 1)) {
      line += 1;
      lineStart = k + 1;
    }
  };
  while (at < source.length) {
    const ch = source[at];
    if (ch === "\n") {
      at += 1;
      line += 1;
      lineStart = at;
      continue;
    }
    if (ch === " " || ch === "	" || ch === "\r") {
      at += 1;
      continue;
    }
    if (source.startsWith("//", at)) {
      const end2 = source.indexOf("\n", at);
      at = end2 < 0 ? source.length : end2;
      continue;
    }
    const column = at - lineStart + 1;
    if (source.startsWith("/*", at)) {
      const end2 = source.indexOf("*/", at + 2);
      if (end2 < 0)
        throw inputError(line, "the comment is not closed by */", column);
      countLines(at, end2);
      at = end2 + 2;
      continue;
    }
    if (tokens.length >= maxTokens)
      throw new RenderError("E_LIMIT", `the source holds more than ${maxTokens} tokens`, { line, column });
    let kind;
    let end;
    if (ch === '"') {
      end = stringEnd(source, at, line, column);
      kind = "string";
    } else if (ch === "'") {
      end = quotedEnd(source, at, line, column);
      kind = "quoted";
    } else {
      const word = match(NAME, source, at);
      const mantissa = word === void 0 ? match(MANTISSA, source, at) : void 0;
      if (word !== void 0) {
        end = at + word.length;
        kind = KEYWORDS.has(word) ? "keyword" : "name";
      } else if (mantissa !== void 0) {
        end = at + mantissa.length;
        if (source[end] === "e" || source[end] === "E") {
          const exponent = match(EXPONENT, source, end);
          if (exponent === void 0)
            throw inputError(line, "the exponent of the number has no digit", column);
          end += exponent.length;
        }
        kind = "number";
      } else {
        const symbol = LONG_SYMBOLS.find((s) => source.startsWith(s, at)) ?? (SHORT_SYMBOLS.includes(ch) ? ch : void 0);
        if (symbol === void 0) {
          throw inputError(line, `the character "${String.fromCodePoint(source.codePointAt(at))}" is outside the subset`, column);
        }
        end = at + symbol.length;
        kind = "symbol";
      }
    }
    if ((kind === "name" || kind === "quoted") && end - at > MAX_MODELICA_NAME) {
      throw new RenderError("E_LIMIT", `an identifier is longer than ${MAX_MODELICA_NAME} characters`, { line, column });
    }
    const token = { kind, text: source.slice(at, end), line, column, offset: at };
    if (kind === "symbol")
      checkBracket(token, open);
    tokens.push(token);
    if (kind === "string")
      countLines(at, end);
    at = end;
  }
  const last = open[open.length - 1];
  if (last !== void 0)
    throw inputError(last.line, `the bracket "${last.text}" is not closed`, last.column);
  return tokens;
}
function checkBracket(token, open) {
  if (CLOSER[token.text] !== void 0) {
    if (open.length >= MAX_NESTING)
      throw nestingError("Modelica brackets", token.line, token.column);
    open.push(token);
    return;
  }
  if (token.text !== ")" && token.text !== "]" && token.text !== "}")
    return;
  const opener = open.pop();
  if (opener === void 0)
    throw inputError(token.line, `the bracket "${token.text}" has no opening bracket`, token.column);
  if (CLOSER[opener.text] !== token.text) {
    throw inputError(token.line, `the bracket "${token.text}" does not close the bracket "${opener.text}" of line ${opener.line}`, token.column);
  }
}
function stringEnd(source, at, line, column) {
  for (let k = at + 1; k < source.length; k += 1) {
    const c = source[k];
    if (c === '"')
      return k + 1;
    if (c !== "\\")
      continue;
    const escaped = source[k + 1];
    if (escaped === void 0)
      break;
    if (STRING_ESCAPES[escaped] === void 0)
      throw inputError(line, `the escape \\${escaped} is not permitted in a string`, column);
    k += 1;
  }
  throw inputError(line, "the string is not closed by a double quote", column);
}
function quotedEnd(source, at, line, column) {
  for (let k = at + 1; k < source.length; k += 1) {
    const c = source[k];
    if (c === "'") {
      if (k === at + 1)
        throw inputError(line, "the quoted identifier is empty", column);
      return k + 1;
    }
    if (c === "\n")
      break;
    if (c < " " || c > "~")
      throw inputError(line, "a quoted identifier holds printable ASCII characters only", column);
    if (c !== "\\")
      continue;
    const escaped = source[k + 1];
    if (escaped === void 0)
      break;
    if (escaped !== "'" && escaped !== "\\")
      throw inputError(line, `the escape \\${escaped} is not permitted in a quoted identifier`, column);
    k += 1;
  }
  throw inputError(line, "the quoted identifier is not closed", column);
}

// node_modules/@danielsimonjr/sciengjs/dist/modelica/parse.js
var MAX_MODELICA_TEXT = 256;
var MAX_MODELICA_PATH = MODELICA_CLASS_MAX;
var CLASS_KINDS = ["class", "model", "block", "connector", "package", "record", "function", "type"];
var SKIP_TEXTS = {
  import: "the engine skips each import clause",
  equation: "the engine skips each equation that is not a connect",
  algorithm: "the engine skips each algorithm section",
  external: "the engine skips each external clause and opens no library",
  annotation: "the engine reads only the Placement of an annotation",
  conditional: "a connect in a for, if or when equation gives one edge",
  undeclared: "a connect names a component that its class does not declare, and a base class can declare it",
  placement: "the engine cannot read the Placement of a component"
};
var CLASS_START = /* @__PURE__ */ new Set([...CLASS_KINDS, "encapsulated", "partial", "expandable", "pure", "impure", "operator"]);
var ELEMENT_PREFIXES = /* @__PURE__ */ new Set(["redeclare", "final", "inner", "outer", "replaceable"]);
var TYPE_PREFIXES = /* @__PURE__ */ new Set(["flow", "stream", "discrete", "parameter", "constant", "input", "output"]);
var FRAME_WORDS = /* @__PURE__ */ new Set(["for", "if", "when", "while"]);
var SECTION_WORDS = /* @__PURE__ */ new Set(["public", "protected", "equation", "algorithm", "external", "annotation"]);
var OPERATOR_WORDS = /* @__PURE__ */ new Set(["if", "then", "else", "elseif", "and", "or", "not"]);
var isWord = (t, word) => t !== void 0 && t.text === word;
var isSymbol = (t, symbol) => t !== void 0 && t.kind === "symbol" && t.text === symbol;
var isIdent = (t) => t !== void 0 && (t.kind === "name" || t.kind === "quoted");
var isOpen2 = (t) => t.kind === "symbol" && (t.text === "(" || t.text === "[" || t.text === "{");
var isClose2 = (t) => t.kind === "symbol" && (t.text === ")" || t.text === "]" || t.text === "}");
function endsOperand(t) {
  if (t.kind === "symbol")
    return isClose2(t);
  return t.kind !== "keyword" || !OPERATOR_WORDS.has(t.text);
}
function kept(text) {
  const clean = text.replace(/[\u0000-\u001f\u007f]/g, " ");
  return clean.length > MAX_MODELICA_TEXT ? `${clean.slice(0, MAX_MODELICA_TEXT)}...` : clean;
}
function parseModelica(source, maxTokens = MAX_MODELICA_TOKENS) {
  const tokens = tokenize(source, maxTokens);
  let pos = 0;
  const skips = /* @__PURE__ */ new Map();
  const fault = (message, token = tokens[pos]) => {
    const where = token ?? tokens[tokens.length - 1];
    return where === void 0 ? inputError(1, message, 1) : inputError(where.line, message, where.column);
  };
  const skipped = (kind, token) => {
    const entry = skips.get(kind);
    if (entry === void 0)
      skips.set(kind, { line: token.line, count: 1 });
    else
      entry.count += 1;
  };
  const expectSymbol = (symbol) => {
    if (!isSymbol(tokens[pos], symbol))
      throw fault(`expected "${symbol}"`);
    pos += 1;
  };
  const ident = (what) => {
    const t = tokens[pos];
    if (isIdent(t)) {
      pos += 1;
      return t;
    }
    if (t !== void 0 && t.kind === "keyword")
      throw fault(`the keyword ${t.text} cannot be ${what}`);
    throw fault(`expected ${what}`);
  };
  const textOf = (from, to) => {
    let out = "";
    for (let i = from; i < to && out.length <= MAX_MODELICA_TEXT; i += 1) {
      const t = tokens[i];
      const before = tokens[i - 1];
      if (i > from && t.offset > before.offset + before.text.length)
        out += " ";
      out += t.text;
    }
    return kept(out);
  };
  const skipBrackets = () => {
    let depth = 0;
    do {
      const t = tokens[pos];
      if (isOpen2(t))
        depth += 1;
      else if (isClose2(t))
        depth -= 1;
      pos += 1;
    } while (depth > 0);
  };
  const toSemicolon = (start) => {
    let depth = 0;
    for (; pos < tokens.length; pos += 1) {
      const t = tokens[pos];
      if (isOpen2(t))
        depth += 1;
      else if (isClose2(t))
        depth -= 1;
      else if (depth === 0 && isSymbol(t, ";"))
        return;
    }
    throw fault("the statement is not closed by ;", start);
  };
  const skipStatement = () => {
    toSemicolon(tokens[pos]);
    pos += 1;
  };
  const name = (what) => {
    const start = tokens[pos];
    let text = "";
    if (isSymbol(start, ".")) {
      text = ".";
      pos += 1;
    }
    text += ident(what).text;
    while (isSymbol(tokens[pos], ".")) {
      pos += 1;
      text += `.${ident("a part of a name").text}`;
    }
    if (text.length > MAX_MODELICA_PATH)
      throw pathError(start);
    return text;
  };
  const pathError = (token) => new RenderError("E_LIMIT", `a name is longer than ${MAX_MODELICA_PATH} characters`, { line: token.line, column: token.column });
  const description = () => {
    const t = tokens[pos];
    if (t === void 0 || t.kind !== "string")
      return void 0;
    let text = stringValue(t);
    pos += 1;
    while (isSymbol(tokens[pos], "+") && tokens[pos + 1]?.kind === "string") {
      text += stringValue(tokens[pos + 1]);
      pos += 2;
    }
    return kept(text);
  };
  const annotation = () => {
    skipped("annotation", tokens[pos]);
    pos += 1;
    if (!isSymbol(tokens[pos], "("))
      throw fault('expected "("');
    const from = pos + 1;
    skipBrackets();
    return [from, pos - 1];
  };
  const expression = () => {
    const start = pos;
    let depth = 0;
    for (; pos < tokens.length; pos += 1) {
      const t = tokens[pos];
      if (isOpen2(t))
        depth += 1;
      else if (isClose2(t))
        depth -= 1;
      if (depth > 0)
        continue;
      if (isSymbol(t, ",") || isSymbol(t, ";") || isWord(t, "annotation") || isWord(t, "constrainedby"))
        break;
      if (pos === start)
        continue;
      const before = tokens[pos - 1];
      if (t.kind === "string" && endsOperand(before))
        break;
      if (isWord(t, "if") && !isWord(before, "then") && !isWord(before, "else"))
        break;
    }
    if (pos === start)
      throw fault("expected an expression");
    if (pos >= tokens.length)
      throw fault("the statement is not closed by ;", tokens[start]);
  };
  const declarations = (cls, declared, type, prefixes, isProtected) => {
    for (; ; ) {
      const id = ident("the name of a component");
      declare(cls.name, declared, id);
      const component = { name: id.text, type, prefixes, protected: isProtected, line: id.line, column: id.column };
      if (isSymbol(tokens[pos], "[")) {
        const from2 = pos;
        skipBrackets();
        component.subscripts = textOf(from2, pos);
      }
      const from = pos;
      if (isSymbol(tokens[pos], "("))
        skipBrackets();
      if (isSymbol(tokens[pos], "=") || isSymbol(tokens[pos], ":=")) {
        pos += 1;
        expression();
      }
      if (pos > from)
        component.modification = textOf(from, pos);
      if (isWord(tokens[pos], "if")) {
        pos += 1;
        const start = pos;
        expression();
        component.condition = textOf(start, pos);
      }
      const text = description();
      if (text !== void 0)
        component.description = text;
      if (isWord(tokens[pos], "annotation")) {
        const [start, end] = annotation();
        const placement = readPlacement(tokens, start, end);
        if (placement === UNREADABLE)
          skipped("placement", id);
        else if (placement !== void 0)
          component.placement = placement;
      }
      cls.components.push(component);
      if (!isSymbol(tokens[pos], ","))
        return;
      pos += 1;
    }
  };
  const reference = () => {
    const id = ident("a component of a connect");
    const from = pos;
    if (isSymbol(tokens[pos], "["))
      skipBrackets();
    while (isSymbol(tokens[pos], ".")) {
      pos += 1;
      ident("a port of a connect");
      if (isSymbol(tokens[pos], "["))
        skipBrackets();
    }
    return { component: id.text, port: textOf(from, pos).replace(/^\./, ""), declared: true, line: id.line, column: id.column };
  };
  const toLoop = (frame) => {
    let depth = 0;
    for (; pos < tokens.length; pos += 1) {
      const t = tokens[pos];
      if (isOpen2(t))
        depth += 1;
      else if (isClose2(t))
        depth -= 1;
      else if (depth === 0 && isSymbol(t, ";"))
        break;
      else if (depth === 0 && isWord(t, "loop")) {
        pos += 1;
        return;
      }
    }
    throw fault(`the ${frame.text} has no loop`, frame);
  };
  const toThen = (frame) => {
    let depth = 0;
    let open = 1;
    for (; pos < tokens.length; pos += 1) {
      const t = tokens[pos];
      if (isOpen2(t))
        depth += 1;
      else if (isClose2(t))
        depth -= 1;
      if (depth > 0)
        continue;
      if (isSymbol(t, ";"))
        break;
      if (isWord(t, "if") || isWord(t, "elseif"))
        open += 1;
      else if (isWord(t, "then")) {
        open -= 1;
        if (open === 0) {
          pos += 1;
          return;
        }
      }
    }
    throw fault(`the ${frame.text} has no then`, frame);
  };
  const endsSection = (t) => {
    if (t.kind !== "keyword")
      return false;
    if (SECTION_WORDS.has(t.text) || t.text === "end")
      return true;
    return t.text === "initial" && (isWord(tokens[pos + 1], "equation") || isWord(tokens[pos + 1], "algorithm"));
  };
  const section = (cls, isEquation) => {
    const frames = [];
    for (; ; ) {
      const t = tokens[pos];
      const top2 = frames[frames.length - 1];
      if (t === void 0) {
        if (top2 === void 0)
          return;
        throw fault(`the ${top2.text} of line ${top2.line} is not closed`);
      }
      const next = tokens[pos + 1];
      if (isWord(t, "end") && next !== void 0 && next.kind === "keyword" && FRAME_WORDS.has(next.text)) {
        if (top2 === void 0)
          throw fault(`the end ${next.text} closes no frame`);
        if (top2.text !== next.text)
          throw fault(`the end ${next.text} does not close the ${top2.text} of line ${top2.line}`);
        frames.pop();
        pos += 2;
        expectSymbol(";");
      } else if (endsSection(t)) {
        if (top2 === void 0)
          return;
        throw fault(`the ${top2.text} of line ${top2.line} is not closed`);
      } else if (isWord(t, "for") || isWord(t, "while")) {
        frames.push(t);
        pos += 1;
        toLoop(t);
      } else if (isWord(t, "if") || isWord(t, "when")) {
        frames.push(t);
        pos += 1;
        toThen(t);
      } else if (isWord(t, "elseif") || isWord(t, "elsewhen") || isWord(t, "else")) {
        const owner = t.text === "elsewhen" ? "when" : "if";
        if (top2 === void 0 || top2.text !== owner)
          throw fault(`the ${t.text} has no ${owner}`);
        pos += 1;
        if (t.text !== "else")
          toThen(t);
      } else if (isEquation && isWord(t, "connect") && isSymbol(next, "(")) {
        pos += 2;
        const from = reference();
        expectSymbol(",");
        const to = reference();
        expectSymbol(")");
        description();
        if (isWord(tokens[pos], "annotation"))
          annotation();
        expectSymbol(";");
        if (top2 !== void 0)
          skipped("conditional", t);
        cls.connects.push({ from, to, conditional: top2 !== void 0, line: t.line, column: t.column });
      } else {
        if (isEquation)
          skipped("equation", t);
        skipStatement();
      }
    }
  };
  const declare = (owner, declared, id) => {
    if (declared.has(id.text))
      throw fault(`${owner === void 0 ? "the source" : `the class ${owner}`} declares ${id.text} two times`, id);
    declared.add(id.text);
  };
  const body = (cls, depth) => {
    const declared = /* @__PURE__ */ new Set();
    let isProtected = false;
    for (; ; ) {
      const t = tokens[pos];
      if (t === void 0)
        throw fault(`the class ${cls.name} is not closed by end`);
      if (isWord(t, "end"))
        break;
      if (isWord(t, "public") || isWord(t, "protected")) {
        isProtected = t.text === "protected";
        pos += 1;
      } else if (isWord(t, "equation") || isWord(t, "algorithm") || isWord(t, "initial")) {
        pos += 1;
        let word = t;
        if (t.text === "initial") {
          word = tokens[pos];
          if (!isWord(word, "equation") && !isWord(word, "algorithm"))
            throw fault("expected equation or algorithm after initial");
          pos += 1;
        }
        if (word.text === "algorithm")
          skipped("algorithm", t);
        section(cls, word.text === "equation");
      } else if (isWord(t, "external")) {
        skipped("external", t);
        skipStatement();
      } else if (isWord(t, "annotation")) {
        annotation();
        expectSymbol(";");
      } else if (isWord(t, "import")) {
        skipped("import", t);
        skipStatement();
      } else if (isWord(t, "extends")) {
        pos += 1;
        const start = tokens[pos];
        const base = { name: name("the name of a base class"), line: start.line, column: start.column };
        if (isSymbol(tokens[pos], "(")) {
          const from = pos;
          skipBrackets();
          base.modification = textOf(from, pos);
        }
        if (isWord(tokens[pos], "annotation"))
          annotation();
        expectSymbol(";");
        cls.bases.push(base);
      } else {
        while (tokens[pos] !== void 0 && tokens[pos].kind === "keyword" && ELEMENT_PREFIXES.has(tokens[pos].text))
          pos += 1;
        const first = tokens[pos];
        if (first !== void 0 && first.kind === "keyword" && CLASS_START.has(first.text)) {
          cls.classes.push(classDefinition(cls.qualified, declared, depth + 1));
        } else {
          const prefixes = [];
          while (tokens[pos] !== void 0 && tokens[pos].kind === "keyword" && TYPE_PREFIXES.has(tokens[pos].text)) {
            prefixes.push(tokens[pos].text);
            pos += 1;
          }
          const start = tokens[pos];
          if (!isIdent(start) && !isSymbol(start, ".")) {
            throw fault(start === void 0 ? `the class ${cls.name} is not closed by end` : `the token "${start.text}" cannot start an element`);
          }
          let type = name("the name of a type");
          if (isSymbol(tokens[pos], "[")) {
            const from = pos;
            skipBrackets();
            type += textOf(from, pos);
          }
          declarations(cls, declared, type, prefixes, isProtected);
        }
        if (isWord(tokens[pos], "constrainedby"))
          toSemicolon(tokens[pos]);
        expectSymbol(";");
      }
    }
    const names = new Set(cls.components.map((component) => component.name));
    for (const connect of cls.connects) {
      for (const end of [connect.from, connect.to]) {
        if (names.has(end.component))
          continue;
        if (cls.bases.length === 0) {
          throw inputError(end.line, `the connect names the component ${end.component}, and the class ${cls.name} does not declare it`, end.column);
        }
        end.declared = false;
        skipped("undeclared", end);
      }
    }
  };
  const classDefinition = (scope, declared, depth) => {
    const start = tokens[pos];
    if (depth > MAX_NESTING)
      throw nestingError("Modelica classes", start.line, start.column);
    const prefixes = [];
    while (isWord(tokens[pos], "encapsulated") || isWord(tokens[pos], "partial")) {
      prefixes.push(tokens[pos].text);
      pos += 1;
    }
    let word = tokens[pos];
    if (isWord(word, "operator")) {
      throw new RenderError("E_UNSUPPORTED", "the engine reads no operator class", { line: word.line, column: word.column });
    }
    if (isWord(word, "expandable") || isWord(word, "pure") || isWord(word, "impure")) {
      const kind = word.text === "expandable" ? "connector" : "function";
      prefixes.push(word.text);
      pos += 1;
      word = tokens[pos];
      if (!isWord(word, kind))
        throw fault(`expected the keyword "${kind}"`);
    }
    if (word === void 0 || !CLASS_KINDS.includes(word.text)) {
      throw fault("expected the kind of a class");
    }
    pos += 1;
    const after = tokens[pos];
    if (isWord(after, "extends")) {
      throw new RenderError("E_UNSUPPORTED", "the engine reads no class extends", { line: after.line, column: after.column });
    }
    const id = ident("the name of a class");
    declare(scope, declared, id);
    const qualified = scope === void 0 ? id.text : `${scope}.${id.text}`;
    if (qualified.length > MAX_MODELICA_PATH)
      throw pathError(id);
    const cls = {
      kind: word.text,
      name: id.text,
      qualified,
      prefixes,
      bases: [],
      components: [],
      connects: [],
      classes: [],
      line: start.line,
      column: start.column
    };
    if (isSymbol(tokens[pos], "=")) {
      pos += 1;
      const from = pos;
      toSemicolon(tokens[pos - 1]);
      if (pos === from)
        throw fault(`expected the definition of the class ${id.text}`);
      cls.definition = textOf(from, pos);
      return cls;
    }
    const text = description();
    if (text !== void 0)
      cls.description = text;
    body(cls, depth);
    pos += 1;
    const closer = tokens[pos];
    if (!isIdent(closer))
      throw fault("expected the name of the class after end");
    if (closer.text !== id.text)
      throw fault(`the end names ${closer.text}, and the class is ${id.text}`);
    pos += 1;
    return cls;
  };
  const model = { classes: [], warnings: [] };
  if (isWord(tokens[pos], "within")) {
    pos += 1;
    model.within = isSymbol(tokens[pos], ";") ? "" : name("the name of the within clause");
    expectSymbol(";");
  }
  const top = /* @__PURE__ */ new Set();
  while (pos < tokens.length) {
    if (isWord(tokens[pos], "final"))
      pos += 1;
    if (pos >= tokens.length)
      throw fault("expected the kind of a class");
    model.classes.push(classDefinition(void 0, top, 1));
    expectSymbol(";");
  }
  if (model.classes.length === 0)
    throw fault("the source holds no class");
  for (const kind of Object.keys(SKIP_TEXTS)) {
    const entry = skips.get(kind);
    if (entry !== void 0)
      model.warnings.push(`line ${entry.line}: ${SKIP_TEXTS[kind]} (${entry.count} in the source)`);
  }
  return model;
}

export {
  MAX_MODELICA_TEXT,
  MAX_MODELICA_PATH,
  CLASS_KINDS,
  parseModelica
};
