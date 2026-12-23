import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readXml,
  xmlPosition
} from "./chunk-EFQUZZHH.mjs";
import {
  RenderError,
  isRenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/math/mathml.js
var MATHML_NAMESPACE = "http://www.w3.org/1998/Math/MathML";
var TOKENS = /* @__PURE__ */ new Set(["mi", "mn", "mo", "mtext", "ms"]);
var EMPTY = /* @__PURE__ */ new Set(["mspace", "none", "mprescripts"]);
var MATHML_ELEMENTS = /* @__PURE__ */ new Set([
  "math",
  "semantics",
  "mrow",
  "mstyle",
  "mpadded",
  "mphantom",
  "mfenced",
  "menclose",
  "msqrt",
  "mroot",
  "mfrac",
  ...TOKENS,
  ...EMPTY,
  "msub",
  "msup",
  "msubsup",
  "munder",
  "mover",
  "munderover",
  "mmultiscripts",
  "mtable",
  "mtr",
  "mtd"
]);
var CHILD_COUNT = /* @__PURE__ */ new Map([
  ["mfrac", 2],
  ["mroot", 2],
  ["msub", 2],
  ["msup", 2],
  ["munder", 2],
  ["mover", 2],
  ["msubsup", 3],
  ["munderover", 3]
]);
var PARENT = /* @__PURE__ */ new Map([
  ["mtr", "mtable"],
  ["mtd", "mtr"],
  ["none", "mmultiscripts"],
  ["mprescripts", "mmultiscripts"]
]);
var CHILD = /* @__PURE__ */ new Map([["mtable", "mtr"], ["mtr", "mtd"]]);
var kinds = (kind, names) => names.map((name) => [name, kind]);
var MATHML_ATTRIBUTES = Object.freeze(Object.assign(/* @__PURE__ */ Object.create(null), Object.fromEntries([
  ...kinds("boolean", ["displaystyle", "stretchy", "symmetric", "fence", "separator", "accent", "accentunder", "movablelimits", "largeop", "bevelled", "equalrows", "equalcolumns"]),
  ...kinds("integer", ["scriptlevel", "rowspan", "columnspan"]),
  ...kinds("length", ["width", "height", "depth", "lspace", "rspace", "voffset", "minsize", "maxsize", "linethickness", "rowspacing", "columnspacing", "columnwidth", "framespacing", "indentshift"]),
  ...kinds("size", ["mathsize"]),
  ...kinds("words", ["columnalign", "rowalign", "columnlines", "rowlines", "frame", "notation", "linebreak", "side", "align", "numalign", "denomalign", "indentalign"]),
  ...kinds("list", ["display", "dir", "form", "mathvariant"]),
  ...kinds("colour", ["mathcolor", "mathbackground"]),
  ...kinds("text", ["open", "close", "separators", "lquote", "rquote"])
])));
var LISTS = {
  display: ["block", "inline"],
  dir: ["ltr", "rtl"],
  form: ["prefix", "infix", "postfix"],
  mathvariant: [
    "normal",
    "bold",
    "italic",
    "bold-italic",
    "double-struck",
    "bold-fraktur",
    "script",
    "bold-script",
    "fraktur",
    "sans-serif",
    "bold-sans-serif",
    "sans-serif-italic",
    "sans-serif-bold-italic",
    "monospace"
  ]
};
var NUMBER = String.raw`(?:\d{1,6}(?:\.\d{1,6})?|\.\d{1,6})`;
var UNIT = "(?:em|ex|px|pt|pc|in|cm|mm|%|width|height|depth)";
var LENGTH_ITEM = new RegExp(`^(?:[+-]?${NUMBER}${UNIT}?|thin|medium|thick|infinity|auto|fit|(?:negative)?(?:veryverythin|verythin|thin|medium|thick|verythick|veryverythick)mathspace)$`);
var SIZE = new RegExp(`^${NUMBER}${UNIT}?$`);
var WORD_ITEM = /^(?:[a-z]{1,32}(?:-[a-z]{1,32}){0,3}|[+-]?\d{1,3})$/;
var COLOUR = /^(?:#(?:[0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})|[A-Za-z]{1,32})$/;
var SIGNED_INTEGER = /^[+-]?\d{1,3}$/;
var INTEGER = /^\d{1,3}$/;
var MAX_ITEMS = 64;
var MAX_TEXT_VALUE = 16;
var MAX_SHOWN_VALUE = 40;
var BLANK = /^[ \t\r\n]*$/;
function items(value) {
  if (value.length > MAX_ITEMS * 64)
    return [];
  const list = value.split(/[ \t\r\n]+/).filter((item) => item !== "");
  return list.length > MAX_ITEMS ? [] : list;
}
function mathmlValueAllowed(name, value) {
  const kind = MATHML_ATTRIBUTES[name];
  switch (kind) {
    case "boolean":
      return value === "true" || value === "false";
    case "integer":
      return (name === "scriptlevel" ? SIGNED_INTEGER : INTEGER).test(value);
    case "length": {
      const list = items(value);
      return list.length > 0 && list.every((item) => LENGTH_ITEM.test(item));
    }
    case "size":
      return value === "small" || value === "normal" || value === "big" || SIZE.test(value) && Number.parseFloat(value) > 0;
    case "words": {
      const list = items(value);
      return list.length > 0 && list.every((item) => WORD_ITEM.test(item));
    }
    case "list":
      return LISTS[name].includes(value);
    case "colour":
      return COLOUR.test(value);
    case "text":
      return [...value].length <= MAX_TEXT_VALUE;
    default:
      return false;
  }
}
function escapeMathml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function readMathml(source, maxMathChars) {
  let document;
  try {
    document = readXml(source);
  } catch (err) {
    if (isRenderError(err) && err.code === "E_INPUT" && err.message.includes("is not predefined")) {
      const position = err.line === void 0 ? {} : err.column === void 0 ? { line: err.line } : { line: err.line, column: err.column };
      throw new RenderError("E_INPUT", `${err.message}; write the character or a numeric reference such as &#x2062;`, position);
    }
    throw err;
  }
  const reject = (element, message, code = "E_INPUT") => {
    const position = xmlPosition(source, element.offset);
    return new RenderError(code, `line ${position.line}: ${message}`, position);
  };
  let elements = 0;
  let textChars = 0;
  const out = [];
  const open = (element, parent) => {
    const name = element.local;
    if (element.namespace !== MATHML_NAMESPACE) {
      const advice = parent === void 0 && name === "math" ? `; write xmlns="${MATHML_NAMESPACE}" on the root` : "";
      throw reject(element, `the element ${element.name} is not in the MathML namespace${advice}`);
    }
    if (parent === void 0 && name !== "math")
      throw reject(element, `the root element of a MathML source must be math; got ${element.name}`);
    if (parent !== void 0 && name === "math")
      throw reject(element, "the element math is the root only");
    if (parent !== void 0 && TOKENS.has(parent.local))
      throw reject(element, `the element ${parent.local} holds text only; got the element ${element.name}`);
    if (parent !== void 0 && EMPTY.has(parent.local))
      throw reject(parent, `the element ${parent.local} must be empty`);
    if (!MATHML_ELEMENTS.has(name))
      throw reject(element, `the element ${element.name} is not permitted; the stage reads presentation MathML only`);
    const needParent = PARENT.get(name);
    if (needParent !== void 0 && parent?.local !== needParent)
      throw reject(element, `the element ${name} must be a child of ${needParent}`);
    const needChild = parent === void 0 ? void 0 : CHILD.get(parent.local);
    if (needChild !== void 0 && name !== needChild)
      throw reject(element, `an ${parent.local} element holds ${needChild} elements only; got ${element.name}`);
    elements += 1;
    if (elements > maxMathChars)
      throw reject(element, `the MathML source holds more than ${maxMathChars} elements (maxMathChars)`, "E_LIMIT");
    const count = element.children.length;
    if (name === "semantics" && count !== 1) {
      if (count === 0)
        throw reject(element, "a semantics element has one child; got 0");
      const second = element.children[1];
      throw reject(second, `a semantics element has one child; remove the element ${second.name}`);
    }
    const needCount = CHILD_COUNT.get(name);
    if (needCount !== void 0 && count !== needCount)
      throw reject(element, `the element ${name} must have ${needCount} children; got ${count}`);
    if (name === "mmultiscripts") {
      const first = element.children[0]?.local;
      if (first === void 0 || first === "mprescripts" || first === "none")
        throw reject(element, "the element mmultiscripts must have a base as its first child");
      if (element.children.filter((child) => child.local === "mprescripts").length > 1)
        throw reject(element, "the element mmultiscripts takes one mprescripts element");
    }
    let text = "";
    if (TOKENS.has(name)) {
      textChars += element.text.length;
      if (textChars > maxMathChars)
        throw reject(element, `the token elements of the MathML source hold more than ${maxMathChars} characters (maxMathChars)`, "E_LIMIT");
      text = escapeMathml(element.text);
    } else if (!BLANK.test(element.text)) {
      if (EMPTY.has(name))
        throw reject(element, `the element ${name} must be empty`);
      throw reject(element, `the element ${name} holds text outside a token element; put the text in mi, mn, mo, mtext or ms`);
    }
    let attributes = "";
    let displayStyle;
    let display;
    for (const attribute of element.attributes) {
      const known = attribute.namespace === "" && MATHML_ATTRIBUTES[attribute.local] !== void 0 && (attribute.local !== "display" || name === "math");
      if (!known)
        throw reject(element, `the attribute ${attribute.name} of ${element.name} is not permitted`);
      if (!mathmlValueAllowed(attribute.local, attribute.value)) {
        const shown = attribute.value.length > MAX_SHOWN_VALUE ? `${attribute.value.slice(0, MAX_SHOWN_VALUE)}...` : attribute.value;
        throw reject(element, `the value "${shown}" of the attribute ${attribute.name} of ${element.name} is not permitted`);
      }
      if (name === "math" && attribute.local === "display")
        display = attribute.value;
      else if (name === "math" && attribute.local === "displaystyle")
        displayStyle = attribute.value;
      else
        attributes += ` ${attribute.local}="${escapeMathml(attribute.value)}"`;
    }
    if (name === "math") {
      out.push(`<math xmlns="${MATHML_NAMESPACE}" display="block"${attributes}><mstyle displaystyle="${displayStyle ?? String(display === "block")}">`);
      return "</mstyle></math>";
    }
    out.push(`<${name}${attributes}>${text}`);
    return `</${name}>`;
  };
  const stack = [{ element: document.root, next: 0, close: open(document.root, void 0) }];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    const child = frame.element.children[frame.next];
    if (child === void 0) {
      out.push(frame.close);
      stack.pop();
      continue;
    }
    frame.next += 1;
    stack.push({ element: child, next: 0, close: open(child, frame.element) });
  }
  return { text: out.join(""), elements, textChars, warnings: document.warnings };
}

export {
  MATHML_NAMESPACE,
  MATHML_ELEMENTS,
  MATHML_ATTRIBUTES,
  mathmlValueAllowed,
  readMathml
};
