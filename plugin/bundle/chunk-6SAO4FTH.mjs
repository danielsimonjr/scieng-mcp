import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  xmlSafe
} from "./chunk-RMJ3GGDT.mjs";
import {
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/sysml/tokens.js
var SYMBOLS = [":>", "::", "..", "{", "}", ";", ":", "[", "]", ".", "=", "*"];
var NAME = /[A-Za-z_][A-Za-z0-9_]*/y;
var NUMBER = /[0-9]+(?:\.[0-9]+)?/y;
function tokenize(source) {
  const tokens = [];
  let at = 0;
  let line = 1;
  let lineStart = 0;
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
      const end = source.indexOf("\n", at);
      at = end < 0 ? source.length : end;
      continue;
    }
    if (source.startsWith("/*", at)) {
      const end = source.indexOf("*/", at + 2);
      if (end < 0)
        throw inputError(line, "the comment is not closed by */", at - lineStart + 1);
      for (let k = at; k < end; k += 1) {
        if (source[k] === "\n") {
          line += 1;
          lineStart = k + 1;
        }
      }
      at = end + 2;
      continue;
    }
    const column = at - lineStart + 1;
    if (ch === '"') {
      let text = "";
      let k = at + 1;
      for (; ; ) {
        const c = source[k];
        if (c === void 0 || c === "\n")
          throw inputError(line, "the string is not closed by a double quote", column);
        if (c === '"')
          break;
        if (c === "\\" && (source[k + 1] === '"' || source[k + 1] === "\\")) {
          text += source[k + 1];
          k += 2;
          continue;
        }
        text += c;
        k += 1;
      }
      tokens.push({ kind: "string", value: text, line, column });
      at = k + 1;
      continue;
    }
    const word = match(NAME, source, at);
    if (word !== void 0) {
      tokens.push({ kind: "name", value: word, line, column });
      at += word.length;
      continue;
    }
    const number = match(NUMBER, source, at);
    if (number !== void 0) {
      tokens.push({ kind: "number", value: number, line, column });
      at += number.length;
      continue;
    }
    const symbol = SYMBOLS.find((s) => source.startsWith(s, at));
    if (symbol === void 0) {
      throw inputError(line, `the character "${String.fromCodePoint(source.codePointAt(at))}" is outside the subset`, column);
    }
    tokens.push({ kind: "symbol", value: symbol, line, column });
    at += symbol.length;
  }
  return tokens;
}
function match(pattern, source, at) {
  pattern.lastIndex = at;
  return pattern.exec(source)?.[0];
}

// node_modules/@danielsimonjr/sciengjs/dist/sysml/parse.js
function reject(at, message) {
  return inputError(at.line, message, at.column);
}
var ALLOWED = {
  package: ["package"],
  "part def": ["package"],
  "port def": ["package"],
  "interface def": ["package"],
  "requirement def": ["package"],
  requirement: ["package", "requirement"],
  satisfy: ["package", "part def"],
  part: ["part def"],
  port: ["part def"],
  interface: ["part def"],
  connect: ["part def"],
  attribute: ["part def", "port def", "interface def", "requirement"]
};
var KEYWORDS = /* @__PURE__ */ new Set(["package", "part", "port", "interface", "requirement", "attribute", "connect", "satisfy"]);
function parseSysml(source, lenient) {
  const tokens = tokenize(source);
  checkNesting(tokens);
  return new Parser(tokens, lenient).run();
}
function checkNesting(tokens) {
  let depth = 0;
  for (const token of tokens) {
    if (token.kind !== "symbol")
      continue;
    if (token.value === "{") {
      depth += 1;
      if (depth > MAX_NESTING)
        throw nestingError("SysML source", token.line, token.column);
    } else if (token.value === "}") {
      depth -= 1;
    }
  }
}
var Parser = class {
  pos = 0;
  model = {
    partDefs: [],
    portDefs: [],
    interfaceDefs: [],
    requirementDefs: [],
    requirements: [],
    satisfies: [],
    warnings: []
  };
  names = /* @__PURE__ */ new Map();
  rawSatisfies = [];
  tokens;
  lenient;
  constructor(tokens, lenient) {
    this.tokens = tokens;
    this.lenient = lenient;
  }
  run() {
    this.members("package", void 0, void 0);
    const m = this.model;
    if (m.partDefs.length + m.portDefs.length + m.interfaceDefs.length + m.requirementDefs.length + m.requirements.length === 0) {
      throw inputError(1, "the source holds no definition and no requirement");
    }
    new Resolver(m, this.names).resolve(this.rawSatisfies);
    return m;
  }
  peek(offset = 0) {
    return this.tokens[this.pos + offset];
  }
  lastLine() {
    return this.tokens[this.tokens.length - 1]?.line ?? 1;
  }
  next(what) {
    const token = this.tokens[this.pos];
    if (token === void 0)
      throw inputError(this.lastLine(), `expected ${what}, found the end of the source`);
    this.pos += 1;
    return token;
  }
  symbol(value) {
    const token = this.next(`"${value}"`);
    if (token.kind !== "symbol" || token.value !== value) {
      throw reject(token, `expected "${value}", found "${token.value}"`);
    }
    return token;
  }
  isSymbol(value, offset = 0) {
    const token = this.peek(offset);
    return token !== void 0 && token.kind === "symbol" && token.value === value;
  }
  /** Reads a name and returns its token, so that a failure about the name gives its position. */
  nameToken(what = "a name") {
    const token = this.next(what);
    if (token.kind !== "name")
      throw reject(token, `expected ${what}, found "${token.value}"`);
    return token;
  }
  name(what = "a name") {
    return this.nameToken(what).value;
  }
  /** The error of a token that is not the expected one, or of the end of the source. The end has a line and no column. */
  unexpected(expected, endLine) {
    const token = this.peek();
    const message = `expected ${expected}, found ${token === void 0 ? "the end of the source" : `"${token.value}"`}`;
    return token === void 0 ? inputError(endLine, message) : reject(token, message);
  }
  isWord(value, offset = 0) {
    const token = this.peek(offset);
    return token !== void 0 && token.kind === "name" && token.value === value;
  }
  /** Reads `name ("." name)*`. */
  path() {
    const parts = [this.name()];
    while (this.isSymbol(".")) {
      this.pos += 1;
      parts.push(this.name());
    }
    return parts;
  }
  /** Reads members until `}` when `open` is the position of the open brace, or until the end of the source. */
  members(place, owner, open) {
    for (; ; ) {
      const token = this.peek();
      if (token === void 0) {
        if (open !== void 0)
          throw reject(open, "the block is not closed by }");
        return;
      }
      if (open !== void 0 && token.kind === "symbol" && token.value === "}") {
        this.pos += 1;
        return;
      }
      this.statement(place, owner);
    }
  }
  /** Reads `;` or a block of members. */
  bodyOrEnd(place, owner) {
    if (this.isSymbol(";")) {
      this.pos += 1;
      return;
    }
    const open = this.symbol("{");
    this.members(place, owner, open);
  }
  define(name, kind, at) {
    if (this.names.has(name))
      throw reject(at, `${name} is defined twice`);
    this.names.set(name, kind);
  }
  statement(place, owner) {
    const token = this.peek();
    if (token.kind !== "name")
      throw reject(token, `unexpected "${token.value}"`);
    if (!KEYWORDS.has(token.value)) {
      if (!this.lenient)
        throw reject(token, `the keyword "${token.value}" is outside the subset`);
      this.skip(token);
      return;
    }
    const isDef = this.isWord("def", 1) && token.value !== "attribute" && token.value !== "connect" && token.value !== "satisfy" && token.value !== "package";
    const statement = isDef ? `${token.value} def` : token.value;
    if (!ALLOWED[statement].includes(place)) {
      throw reject(token, `${statement} is not allowed in ${place === "package" ? "a package" : `a ${place}`}`);
    }
    this.pos += isDef ? 2 : 1;
    switch (statement) {
      case "package":
        this.name();
        this.members("package", void 0, this.symbol("{"));
        return;
      case "part def":
        return this.partDef(token);
      case "port def":
      case "interface def":
        return this.plainDef(statement, token);
      case "requirement def":
        return this.requirementDef(token);
      case "requirement":
        return this.requirement(owner, token);
      case "satisfy":
        return this.satisfy(owner, token);
      case "attribute":
        return this.attribute(owner, token);
      case "part":
        return this.partUsage(owner, token);
      case "port":
        return this.portUsage(owner, token);
      case "interface":
        return this.interfaceUsage(owner, token);
      default:
        return this.connect(owner, token);
    }
  }
  /** Skips an unknown statement to its `;` or to its closed block, and records a warning. */
  skip(start) {
    let depth = 0;
    for (; ; ) {
      const token = this.peek();
      if (token === void 0 || depth === 0 && token.kind === "symbol" && token.value === "}") {
        throw reject(start, `the statement "${start.value}" is not closed`);
      }
      this.pos += 1;
      if (token.kind !== "symbol")
        continue;
      if (token.value === "{")
        depth += 1;
      else if (token.value === "}") {
        depth -= 1;
        if (depth === 0)
          break;
      } else if (token.value === ";" && depth === 0)
        break;
    }
    this.model.warnings.push(`line ${start.line}: skipped the unsupported statement "${start.value}"`);
  }
  base() {
    if (!this.isSymbol(":>"))
      return void 0;
    this.pos += 1;
    return this.name("a base name");
  }
  /**
   * Reads the name of a definition and records it, builds the definition with `make`, adds it to `list` and reads its body.
   * The name is recorded before `make` runs. A second definition of a name rejects before `make` reads a base.
   */
  namedDef(kind, place, list, make) {
    const nameAt = this.nameToken();
    this.define(nameAt.value, kind, nameAt);
    const def = make(nameAt.value);
    list.push(def);
    this.bodyOrEnd(place, def);
  }
  partDef(at) {
    this.namedDef("part def", "part def", this.model.partDefs, (name) => ({ name, base: this.base(), attributes: [], parts: [], ports: [], connections: [], line: at.line, column: at.column }));
  }
  plainDef(kind, at) {
    const list = kind === "port def" ? this.model.portDefs : this.model.interfaceDefs;
    this.namedDef(kind, kind, list, (name) => ({ name, attributes: [], line: at.line }));
  }
  requirementDef(at) {
    this.namedDef("requirement def", "requirement", this.model.requirementDefs, (name) => ({ name, base: this.base(), attributes: [], children: [], line: at.line, column: at.column }));
  }
  requirement(owner, at) {
    const nameAt = this.nameToken();
    const name = nameAt.value;
    let def;
    if (this.isSymbol(":")) {
      this.pos += 1;
      def = this.name("a requirement def name");
    }
    const ownerAddress = owner === void 0 ? void 0 : "address" in owner ? owner.address : owner.name;
    const usage = {
      name,
      address: ownerAddress === void 0 ? name : `${ownerAddress}.${name}`,
      def,
      attributes: [],
      children: [],
      line: at.line,
      column: at.column
    };
    if (owner === void 0) {
      this.define(name, "requirement", nameAt);
      this.model.requirements.push(usage);
    } else {
      claimFeature(owner, name, nameAt);
      owner.children.push(usage);
    }
    this.bodyOrEnd("requirement", usage);
  }
  satisfy(owner, at) {
    const requirement = this.path();
    if (!this.isWord("by"))
      throw this.unexpected(`"by"`, at.line);
    this.pos += 1;
    const path = this.path();
    this.symbol(";");
    this.rawSatisfies.push({ requirement, path, owner: owner?.name, line: at.line, column: at.column });
  }
  attribute(owner, at) {
    const nameAt = this.nameToken();
    const name = nameAt.value;
    claimFeature(owner, name, nameAt);
    let type;
    let value;
    if (this.isSymbol(":")) {
      this.pos += 1;
      type = this.name("a type name");
    }
    if (this.isSymbol("=")) {
      this.pos += 1;
      const literal = this.next("a literal");
      if (literal.kind === "symbol")
        throw reject(literal, `expected a literal, found "${literal.value}"`);
      value = literal.kind === "string" ? JSON.stringify(xmlSafe(literal.value)) : literal.value;
    }
    this.symbol(";");
    owner.attributes.push({ name, type, value, line: at.line });
  }
  typed(what) {
    this.symbol(":");
    return this.name(what);
  }
  partUsage(owner, at) {
    const nameAt = this.nameToken();
    const name = nameAt.value;
    claimFeature(owner, name, nameAt);
    const type = this.typed("a part def name");
    let multiplicity;
    if (this.isSymbol("[")) {
      this.pos += 1;
      multiplicity = this.number();
      if (this.isSymbol("..")) {
        this.pos += 1;
        multiplicity += `..${this.isSymbol("*") ? (this.pos += 1, "*") : this.number()}`;
      }
      this.symbol("]");
    }
    this.symbol(";");
    owner.parts.push({ name, type, multiplicity, line: at.line, column: at.column });
  }
  number() {
    const token = this.next("a number");
    if (token.kind !== "number")
      throw reject(token, `expected a number, found "${token.value}"`);
    return token.value;
  }
  portUsage(owner, at) {
    const nameAt = this.nameToken();
    const name = nameAt.value;
    claimFeature(owner, name, nameAt);
    const type = this.typed("a port def name");
    this.symbol(";");
    owner.ports.push({ name, type, line: at.line, column: at.column });
  }
  end() {
    const first = this.name("a connection end");
    if (!this.isSymbol("."))
      return { part: void 0, port: first };
    this.pos += 1;
    return { part: first, port: this.name("a port name") };
  }
  ends() {
    const from = this.end();
    if (!this.isWord("to"))
      throw this.unexpected(`"to"`, this.lastLine());
    this.pos += 1;
    const to = this.end();
    this.symbol(";");
    return { from, to };
  }
  connect(owner, at) {
    owner.connections.push({ name: void 0, def: void 0, ...this.ends(), line: at.line, column: at.column });
  }
  interfaceUsage(owner, at) {
    const name = this.name();
    const def = this.typed("an interface def name");
    if (!this.isWord("connect"))
      throw this.unexpected(`"connect"`, at.line);
    this.pos += 1;
    owner.connections.push({ name, def, ...this.ends(), line: at.line, column: at.column });
  }
};
var features = /* @__PURE__ */ new WeakMap();
function claimFeature(owner, name, at) {
  let set = features.get(owner);
  if (set === void 0) {
    set = /* @__PURE__ */ new Set();
    features.set(owner, set);
  }
  if (set.has(name))
    throw reject(at, `${name} is defined twice`);
  set.add(name);
}
var Resolver = class {
  partDefs = /* @__PURE__ */ new Map();
  requirementAddresses = /* @__PURE__ */ new Set();
  model;
  names;
  constructor(model, names) {
    this.model = model;
    this.names = names;
    for (const def of model.partDefs)
      this.partDefs.set(def.name, def);
    const walk = (list) => {
      for (const r of list) {
        this.requirementAddresses.add(r.address);
        walk(r.children);
      }
    };
    for (const def of model.requirementDefs) {
      this.requirementAddresses.add(def.name);
      walk(def.children);
    }
    walk(model.requirements);
  }
  expect(name, kind, at) {
    if (this.names.get(name) !== kind)
      throw reject(at, `${name} names no ${kind}`);
  }
  chain(def) {
    return baseChain(this.model.partDefs, def);
  }
  partOf(def, name) {
    for (const at of this.chain(def)) {
      const found = at.parts.find((p) => p.name === name);
      if (found !== void 0)
        return found;
    }
    return void 0;
  }
  hasPort(def, name) {
    return this.chain(def).some((at) => at.ports.some((p) => p.name === name));
  }
  resolve(raw) {
    const m = this.model;
    for (const def of m.partDefs) {
      if (def.base !== void 0)
        this.expect(def.base, "part def", def);
    }
    for (const def of m.requirementDefs) {
      if (def.base !== void 0)
        this.expect(def.base, "requirement def", def);
    }
    this.noCycle(m.partDefs);
    this.noCycle(m.requirementDefs);
    for (const def of m.partDefs) {
      for (const part of def.parts)
        this.expect(part.type, "part def", part);
      for (const port of def.ports)
        this.expect(port.type, "port def", port);
    }
    for (const def of m.partDefs) {
      for (const c of def.connections) {
        if (c.def !== void 0)
          this.expect(c.def, "interface def", c);
        this.end(def, c.from, c);
        this.end(def, c.to, c);
      }
    }
    const usages = (list) => {
      for (const r of list) {
        if (r.def !== void 0)
          this.expect(r.def, "requirement def", r);
        usages(r.children);
      }
    };
    for (const def of m.requirementDefs)
      usages(def.children);
    usages(m.requirements);
    for (const s of raw)
      m.satisfies.push(this.satisfy(s));
  }
  noCycle(defs) {
    for (const def of defs) {
      const chain = baseChain(defs, def);
      const last = chain[chain.length - 1];
      if (chain.some((d) => d.name === last.base))
        throw reject(def, `the specialization of ${def.name} is a cycle`);
    }
  }
  end(def, end, at) {
    if (end.part === void 0) {
      if (!this.hasPort(def, end.port))
        throw reject(at, `${end.port} names no port of ${def.name}`);
      return;
    }
    const part = this.partOf(def, end.part);
    if (part === void 0)
      throw reject(at, `${end.part} names no part of ${def.name}`);
    if (!this.hasPort(this.partDefs.get(part.type), end.port)) {
      throw reject(at, `${end.port} names no port of ${end.part}`);
    }
  }
  satisfy(raw) {
    const requirement = raw.requirement.join(".");
    if (!this.requirementAddresses.has(requirement))
      throw reject(raw, `${requirement} names no requirement`);
    const [first, second, ...rest] = raw.path;
    if (rest.length > 0)
      throw reject(raw, `the path ${raw.path.join(".")} has more than two names`);
    if (second === void 0) {
      const owner = raw.owner === void 0 ? void 0 : this.partDefs.get(raw.owner);
      if (owner !== void 0 && this.partOf(owner, first) !== void 0) {
        return { requirement, path: `${owner.name}.${first}`, line: raw.line };
      }
      this.expect(first, "part def", raw);
      return { requirement, path: first, line: raw.line };
    }
    this.expect(first, "part def", raw);
    if (this.partOf(this.partDefs.get(first), second) === void 0) {
      throw reject(raw, `${second} names no part of ${first}`);
    }
    return { requirement, path: `${first}.${second}`, line: raw.line };
  }
};
function baseChain(defs, def) {
  const out = [];
  for (let at = def; at !== void 0 && !out.includes(at); at = defs.find((d) => d.name === at.base)) {
    out.push(at);
  }
  return out;
}

export {
  parseSysml,
  baseChain
};
