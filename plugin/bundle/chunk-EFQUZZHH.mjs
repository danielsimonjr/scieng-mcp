import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  count,
  indexFrom
} from "./chunk-CW455UDL.mjs";
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/xml/strict.js
var MAX_XML_ELEMENTS = 2e4;
var MAX_XML_ATTRIBUTES = 64;
var MAX_XML_NAME = 256;
var MAX_XML_VALUE = 4096;
var MAX_XML_TEXT = 65536;
var MAX_REFERENCE = 16;
var MAX_SHOWN = 40;
var XML_NAMESPACE = "http://www.w3.org/XML/1998/namespace";
function xmlPosition(source, offset) {
  let line = 1;
  let start = 0;
  for (let at = source.indexOf("\n"); at >= 0 && at < offset; at = source.indexOf("\n", at + 1)) {
    line += 1;
    start = at + 1;
  }
  return offset >= source.length ? { line } : { line, column: offset - start + 1 };
}
function xmlLines(source, offsets) {
  let line = 1;
  let at = indexFrom(source, "\n", 0);
  return offsets.map((offset) => {
    while (at >= 0 && at < offset) {
      line += 1;
      at = indexFrom(source, "\n", at + 1);
    }
    return line;
  });
}
function xmlAttribute(element, local, namespace = "") {
  return element.attributes.find((a) => a.local === local && a.namespace === namespace)?.value;
}
function shownName(name) {
  return name.length > MAX_SHOWN ? `${name.slice(0, MAX_SHOWN)}...` : name;
}
var TAB = 9;
var LF = 10;
var CR = 13;
var SPACE = 32;
var BANG = 33;
var DOUBLE_QUOTE = 34;
var AMPERSAND = 38;
var SINGLE_QUOTE = 39;
var SLASH = 47;
var COLON = 58;
var SEMICOLON = 59;
var LESS = 60;
var EQUALS = 61;
var GREATER = 62;
var QUESTION = 63;
var BRACKET = 93;
var PREDEFINED = /* @__PURE__ */ new Map([
  ["lt", "<"],
  ["gt", ">"],
  ["amp", "&"],
  ["quot", '"'],
  ["apos", "'"]
]);
var DECLARATION_ORDER = ["encoding", "standalone"];
function isSpace(code) {
  return code === SPACE || code === TAB || code === LF || code === CR;
}
function isNameStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code >= 128;
}
function isNameChar(code) {
  return isNameStart(code) || code >= 48 && code <= 57 || code === 45 || code === 46;
}
function isXmlChar(point) {
  return point === TAB || point === LF || point === CR || point >= 32 && point <= 55295 || point >= 57344 && point <= 65533 || point >= 65536 && point <= 1114111;
}
function readXml(source, options = {}) {
  const maxElements = options.maxElements ?? MAX_XML_ELEMENTS;
  const end = source.length;
  const warnings = [];
  const stack = [];
  const scopes = /* @__PURE__ */ new Map();
  let root;
  let elements = 0;
  const error = (code, offset, message) => {
    const position = xmlPosition(source, offset);
    return new RenderError(code, `line ${position.line}: ${message}`, position);
  };
  const reject = (offset, message) => {
    throw error("E_INPUT", offset, message);
  };
  const overLimit = (offset, message) => {
    throw error("E_LIMIT", offset, message);
  };
  const checkCharacters = () => {
    count(end);
    for (let k = 0; k < end; k++) {
      const code = source.charCodeAt(k);
      if (code >= 32 && code < 55296)
        continue;
      if (code === TAB || code === LF || code === CR)
        continue;
      if (code >= 57344 && code <= 65533)
        continue;
      if (code >= 55296 && code <= 56319) {
        const low = source.charCodeAt(k + 1);
        if (low >= 56320 && low <= 57343) {
          k += 1;
          continue;
        }
      }
      reject(k, `the character U+${code.toString(16).toUpperCase().padStart(4, "0")} is not permitted in XML 1.0`);
    }
  };
  const skipSpace = (from) => {
    let k = from;
    while (isSpace(source.charCodeAt(k)))
      k += 1;
    count(k - from + 1);
    return k;
  };
  const readName = (from) => {
    if (!isNameStart(source.charCodeAt(from)))
      reject(from, "a name must come here");
    let colon = -1;
    let k = from + 1;
    for (; ; k++) {
      const code = source.charCodeAt(k);
      if (code === COLON) {
        if (colon >= 0)
          reject(from, "a name holds more than one colon");
        colon = k;
      } else if (!isNameChar(code))
        break;
      if (k - from >= MAX_XML_NAME)
        overLimit(from, `a name holds more than ${MAX_XML_NAME} characters`);
    }
    count(k - from);
    if (colon >= 0 && !isNameStart(source.charCodeAt(colon + 1)))
      reject(from, "a colon must be between a prefix and a local name");
    return k;
  };
  const readReference = (at, to) => {
    const last = Math.min(to, at + MAX_REFERENCE);
    let semicolon = -1;
    for (let k = at + 1; k < last; k++) {
      if (source.charCodeAt(k) === SEMICOLON) {
        semicolon = k;
        break;
      }
    }
    count(semicolon < 0 ? last - at : semicolon + 1 - at);
    const body = semicolon < 0 ? "" : source.slice(at + 1, semicolon);
    if (body.startsWith("#")) {
      const hex = body.startsWith("#x");
      const digits = body.slice(hex ? 2 : 1);
      if (!(hex ? /^[0-9A-Fa-f]+$/ : /^[0-9]+$/).test(digits))
        reject(at, "the character reference is not a number");
      const point = Number.parseInt(digits, hex ? 16 : 10);
      if (!isXmlChar(point))
        reject(at, `the character reference &${body}; names a character that XML 1.0 does not permit`);
      return { text: String.fromCodePoint(point), next: semicolon + 1 };
    }
    if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(body))
      reject(at, "the character & starts no reference; write &amp;");
    const text = PREDEFINED.get(body);
    if (text === void 0)
      return reject(at, `the entity reference &${body}; is not predefined; the reader expands no entity`);
    return { text, next: semicolon + 1 };
  };
  const decode = (from, to, kind) => {
    count(to - from);
    let out = "";
    let run = from;
    for (let k = from; k < to; k++) {
      const code = source.charCodeAt(k);
      if (code === AMPERSAND && kind !== "cdata") {
        const reference = readReference(k, to);
        out += source.slice(run, k) + reference.text;
        run = reference.next;
        k = reference.next - 1;
      } else if (code === CR || kind === "value" && (code === TAB || code === LF)) {
        out += source.slice(run, k) + (kind === "value" ? " " : "\n");
        if (code === CR && source.charCodeAt(k + 1) === LF && k + 1 < to)
          k += 1;
        run = k + 1;
      } else if (code === LESS && kind === "value") {
        reject(k, "the character < is not permitted in an attribute value; write &lt;");
      } else if (code === GREATER && kind === "text" && k - from >= 2 && source.charCodeAt(k - 1) === BRACKET && source.charCodeAt(k - 2) === BRACKET) {
        reject(k - 2, "the text holds ]]> outside a CDATA section");
      }
    }
    return out + source.slice(run, to);
  };
  const addText = (from, to, kind) => {
    const open2 = stack[stack.length - 1];
    if (open2.textLength + (to - from) > MAX_XML_TEXT) {
      overLimit(from, `the text of the element ${shownName(open2.element.name)} holds more than ${MAX_XML_TEXT} characters`);
    }
    open2.textLength += to - from;
    open2.parts.push(decode(from, to, kind));
  };
  const readText = (at) => {
    const less = indexFrom(source, "<", at);
    const to = less < 0 ? end : less;
    if (stack.length > 0) {
      if (options.skipBlankText === true && skipSpace(at) >= to)
        return to;
      addText(at, to, "text");
      return to;
    }
    const first = skipSpace(at);
    if (first < to)
      reject(first, "text is outside the root element");
    return to;
  };
  const readDeclarationMark = (at) => {
    if (source.startsWith("<!--", at)) {
      const close = indexFrom(source, "--", at + 4);
      if (close < 0)
        reject(at, "the comment does not close");
      if (source.charCodeAt(close + 2) !== GREATER)
        reject(close, "a comment holds -- before its end");
      return close + 3;
    }
    if (source.startsWith("<![CDATA[", at)) {
      if (stack.length === 0)
        reject(at, "a CDATA section is outside the root element");
      const close = indexFrom(source, "]]>", at + 9);
      if (close < 0)
        reject(at, "the CDATA section does not close");
      addText(at + 9, close, "cdata");
      return close + 3;
    }
    if (source.startsWith("<!DOCTYPE", at))
      reject(at, "a DOCTYPE declaration is not permitted; the reader reads no DTD and expands no entity");
    if (source.startsWith("<!ENTITY", at))
      reject(at, "an entity declaration is not permitted; the reader expands no entity");
    return reject(at, "a <! declaration is not permitted");
  };
  const readXmlDeclaration = (at) => {
    const open2 = () => reject(at, "the XML declaration does not close");
    let k = at + 5;
    let next = 0;
    for (let index = 0; ; index++) {
      k = skipSpace(k);
      if (source.startsWith("?>", k)) {
        if (index === 0)
          reject(at, "the XML declaration must have the version 1.0");
        return k + 2;
      }
      const nameStart = k;
      while (source.charCodeAt(k) >= 97 && source.charCodeAt(k) <= 122)
        k += 1;
      count(k - nameStart);
      const name = source.slice(nameStart, k);
      k = skipSpace(k);
      if (name === "" || source.charCodeAt(k) !== EQUALS)
        open2();
      k = skipSpace(k + 1);
      const quote = source.charCodeAt(k);
      if (quote !== DOUBLE_QUOTE && quote !== SINGLE_QUOTE)
        open2();
      const close = indexFrom(source, quote === DOUBLE_QUOTE ? '"' : "'", k + 1);
      if (close < 0 || close - k > MAX_XML_VALUE)
        open2();
      const value = source.slice(k + 1, close);
      k = close + 1;
      if (index === 0) {
        if (name !== "version" || value !== "1.0")
          reject(at, "the XML declaration must have the version 1.0");
        continue;
      }
      const place = DECLARATION_ORDER.indexOf(name, next);
      if (place < 0)
        reject(nameStart, `the XML declaration holds ${shownName(name)} in a place that XML does not permit`);
      next = place + 1;
      if (name === "standalone") {
        if (value !== "yes" && value !== "no")
          reject(nameStart, "the standalone value of the XML declaration must be yes or no");
      } else if (!/^[A-Za-z][A-Za-z0-9._-]*$/.test(value)) {
        reject(nameStart, "the encoding of the XML declaration is not an encoding name");
      } else if (value.toUpperCase() !== "UTF-8") {
        const line = xmlPosition(source, nameStart).line;
        warnings.push(`line ${line}: the XML declaration names the encoding ${shownName(value)}; the reader does not decode the source and reads it as text`);
      }
    }
  };
  const resolve = (prefix, at) => {
    if (prefix === "xml")
      return XML_NAMESPACE;
    const declarations = scopes.get(prefix);
    if (declarations !== void 0 && declarations.length > 0)
      return declarations[declarations.length - 1];
    if (prefix !== "")
      reject(at, `the prefix ${shownName(prefix)} has no declaration`);
    return "";
  };
  const leave = (declared) => {
    for (const prefix of declared)
      scopes.get(prefix).pop();
  };
  const closed = (element) => {
    const parent = stack[stack.length - 1]?.element;
    if (parent === void 0 || options.take === void 0 || !options.take(element, parent))
      return;
    parent.children.pop();
    elements -= 1;
  };
  const readStartTag = (at) => {
    if (stack.length === 0 && root !== void 0)
      reject(at, "a second root element is not permitted");
    const nameEnd = readName(at + 1);
    if (stack.length >= MAX_NESTING) {
      const position = xmlPosition(source, at);
      throw nestingError("XML source", position.line, position.column);
    }
    if (elements >= maxElements)
      overLimit(at, `the XML source holds more than ${maxElements} elements`);
    elements += 1;
    const name = source.slice(at + 1, nameEnd);
    const unclosed = () => reject(at, `the tag ${shownName(name)} does not close`);
    const written = /* @__PURE__ */ new Set();
    const declared = [];
    const pending = [];
    let k = nameEnd;
    let empty = false;
    for (; ; ) {
      const next = skipSpace(k);
      const code = source.charCodeAt(next);
      if (code === GREATER) {
        k = next + 1;
        break;
      }
      if (code === SLASH) {
        if (source.charCodeAt(next + 1) !== GREATER)
          unclosed();
        empty = true;
        k = next + 2;
        break;
      }
      if (next >= end)
        unclosed();
      if (next === k)
        reject(next, "white space must come before an attribute");
      if (written.size >= MAX_XML_ATTRIBUTES)
        overLimit(next, `the element ${shownName(name)} holds more than ${MAX_XML_ATTRIBUTES} attributes`);
      const attributeEnd = readName(next);
      const attributeName = source.slice(next, attributeEnd);
      const shown = shownName(attributeName);
      const equals = skipSpace(attributeEnd);
      if (source.charCodeAt(equals) !== EQUALS)
        reject(next, `the attribute ${shown} has no value`);
      const open2 = skipSpace(equals + 1);
      const quote = source.charCodeAt(open2);
      if (quote !== DOUBLE_QUOTE && quote !== SINGLE_QUOTE)
        reject(open2, `the value of the attribute ${shown} has no quotes`);
      const close = indexFrom(source, quote === DOUBLE_QUOTE ? '"' : "'", open2 + 1);
      if (close < 0)
        reject(open2, `the value of the attribute ${shown} does not close`);
      if (close - open2 - 1 > MAX_XML_VALUE)
        overLimit(open2, `the value of the attribute ${shown} holds more than ${MAX_XML_VALUE} characters`);
      if (written.has(attributeName))
        reject(next, `the attribute ${shown} is on the element two times`);
      written.add(attributeName);
      const value = decode(open2 + 1, close, "value");
      k = close + 1;
      if (attributeName !== "xmlns" && !attributeName.startsWith("xmlns:")) {
        pending.push({ name: attributeName, value, offset: next });
        continue;
      }
      const prefix2 = attributeName.slice(6);
      if (prefix2 === "xml" && value === XML_NAMESPACE)
        continue;
      if (prefix2 === "xml" || prefix2 === "xmlns" || prefix2 !== "" && value === "")
        reject(next, `the namespace declaration ${shown} is not permitted`);
      let declarations = scopes.get(prefix2);
      if (declarations === void 0) {
        declarations = [];
        scopes.set(prefix2, declarations);
      }
      declarations.push(value);
      declared.push(prefix2);
    }
    const colon = name.indexOf(":");
    const prefix = colon < 0 ? "" : name.slice(0, colon);
    if (prefix === "xmlns")
      reject(at, "the prefix xmlns is not permitted on an element");
    const element = { name, namespace: resolve(prefix, at), local: name.slice(colon + 1), attributes: [], children: [], text: "", offset: at };
    const expanded = /* @__PURE__ */ new Set();
    for (const attribute of pending) {
      const split = attribute.name.indexOf(":");
      const namespace = split < 0 ? "" : resolve(attribute.name.slice(0, split), attribute.offset);
      const local = attribute.name.slice(split + 1);
      const key = `{${namespace}}${local}`;
      if (expanded.has(key)) {
        reject(attribute.offset, `the attribute ${shownName(attribute.name)} is on the element two times, with the same namespace and local name`);
      }
      expanded.add(key);
      element.attributes.push({ name: attribute.name, namespace, local, value: attribute.value });
    }
    if (stack.length === 0)
      root = element;
    else
      stack[stack.length - 1].element.children.push(element);
    if (empty)
      leave(declared);
    else
      stack.push({ element, declared, parts: [], textLength: 0 });
    if (empty)
      closed(element);
    return k;
  };
  const readEndTag = (at) => {
    const nameEnd = readName(at + 2);
    const name = source.slice(at + 2, nameEnd);
    const close = skipSpace(nameEnd);
    if (source.charCodeAt(close) !== GREATER)
      reject(at, `the end tag ${shownName(name)} does not close`);
    const open2 = stack[stack.length - 1];
    if (open2 === void 0)
      return reject(at, `the end tag ${shownName(name)} has no start tag`);
    if (open2.element.name !== name) {
      const line = xmlPosition(source, open2.element.offset).line;
      reject(at, `the end tag ${shownName(name)} does not agree with the start tag ${shownName(open2.element.name)} of line ${line}`);
    }
    stack.pop();
    open2.element.text = open2.parts.join("");
    closed(open2.element);
    leave(open2.declared);
    return close + 1;
  };
  checkCharacters();
  let i = source.charCodeAt(0) === 65279 ? 1 : 0;
  const isDeclaration = (at) => source.startsWith("<?xml", at) && isSpace(source.charCodeAt(at + 5));
  if (isDeclaration(i))
    i = readXmlDeclaration(i);
  while (i < end) {
    if (source.charCodeAt(i) !== LESS) {
      i = readText(i);
      continue;
    }
    const mark = source.charCodeAt(i + 1);
    if (mark === SLASH)
      i = readEndTag(i);
    else if (mark === BANG)
      i = readDeclarationMark(i);
    else if (mark !== QUESTION)
      i = readStartTag(i);
    else if (isDeclaration(i))
      reject(i, "the XML declaration must be at the start of the source");
    else
      reject(i, "a processing instruction is not permitted");
  }
  const open = stack[stack.length - 1];
  if (open !== void 0)
    reject(open.element.offset, `the element ${shownName(open.element.name)} does not close`);
  if (root === void 0)
    return reject(end, "the source holds no element");
  return { root, warnings };
}

export {
  xmlPosition,
  xmlLines,
  xmlAttribute,
  shownName,
  readXml
};
