import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/svg/safe.js
var FORBIDDEN_CHAR_WARNING = "each character outside the XML 1.0 range is shown as U+FFFD";
function xmlSafe(text) {
  return text.replace(/[^\u{9}\u{A}\u{D}\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu, "\uFFFD");
}
function holdsForbiddenChar(value) {
  if (typeof value === "string")
    return xmlSafe(value) !== value;
  if (Array.isArray(value))
    return value.some(holdsForbiddenChar);
  if (value !== null && typeof value === "object") {
    return Object.entries(value).some(([key, item]) => holdsForbiddenChar(key) || holdsForbiddenChar(item));
  }
  return false;
}
function escapeXml(text) {
  return xmlSafe(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
var SVG_NS = "http://www.w3.org/2000/svg";
var XHTML_NS = "http://www.w3.org/1999/xhtml";
var XLINK_NS = "http://www.w3.org/1999/xlink";
var SVG_ELEMENTS = /* @__PURE__ */ new Set([
  "svg",
  "g",
  "defs",
  "title",
  "desc",
  "a",
  "path",
  "polygon",
  "polyline",
  "line",
  "rect",
  "circle",
  "ellipse",
  "text",
  "tspan",
  "textPath",
  "marker",
  "linearGradient",
  "radialGradient",
  "stop",
  "clipPath",
  "mask",
  "pattern",
  "symbol",
  "use",
  "image",
  "style",
  "foreignObject",
  "switch",
  "filter",
  "feDropShadow",
  "feGaussianBlur",
  "feOffset",
  "feFlood",
  "feComposite",
  "feMerge",
  "feMergeNode",
  "feBlend",
  "feColorMatrix",
  "feMorphology",
  // The animation elements of the pgf driver (TikZ animations library). `attributeName` must be in ANIMATED_ATTRIBUTES.
  "animate",
  "animateTransform",
  "animateMotion"
]);
var ANIMATED_ATTRIBUTES = /* @__PURE__ */ new Set([
  // Geometry.
  "d",
  "points",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "fx",
  "fy",
  "width",
  "height",
  "viewBox",
  "preserveAspectRatio",
  "transform",
  "gradientTransform",
  "patternTransform",
  "transform-origin",
  "dx",
  "dy",
  "rotate",
  "textLength",
  "startOffset",
  "refX",
  "refY",
  "markerWidth",
  "markerHeight",
  "orient",
  "offset",
  "stdDeviation",
  "k1",
  "k2",
  "k3",
  "k4",
  "radius",
  // Presentation.
  "opacity",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "visibility",
  "display",
  "color",
  "overflow",
  "pointer-events",
  "vector-effect",
  "shape-rendering",
  "text-rendering",
  "image-rendering",
  "color-interpolation-filters",
  "clip-path",
  "clip-rule",
  "mask",
  "filter",
  "marker-start",
  "marker-mid",
  "marker-end",
  "stop-color",
  "stop-opacity",
  "flood-color",
  "flood-opacity",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-variant",
  "font-stretch",
  "text-anchor",
  "text-decoration",
  "dominant-baseline",
  "alignment-baseline",
  "baseline-shift",
  "letter-spacing",
  "word-spacing"
]);
var XHTML_ELEMENTS = /* @__PURE__ */ new Set([
  "div",
  "span",
  "p",
  "br",
  "b",
  "i",
  "em",
  "strong",
  "u",
  "s",
  "sub",
  "sup",
  "small",
  "code",
  "pre",
  "ul",
  "ol",
  "li",
  "table",
  "thead",
  "tbody",
  "tr",
  "td",
  "th",
  "hr",
  "a"
]);
var SVG_ATTRIBUTES = /* @__PURE__ */ new Set([
  "id",
  "class",
  "style",
  "transform",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "fx",
  "fy",
  "width",
  "height",
  "d",
  "points",
  "viewBox",
  "preserveAspectRatio",
  "version",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-variant",
  "font-stretch",
  "text-anchor",
  "text-decoration",
  "dominant-baseline",
  "alignment-baseline",
  "baseline-shift",
  "letter-spacing",
  "word-spacing",
  "xml:space",
  "xml:lang",
  "lang",
  "dx",
  "dy",
  "rotate",
  "textLength",
  "lengthAdjust",
  "startOffset",
  "clip-path",
  "clip-rule",
  "clipPathUnits",
  "mask",
  "maskUnits",
  "maskContentUnits",
  "marker-start",
  "marker-mid",
  "marker-end",
  "markerWidth",
  "markerHeight",
  "markerUnits",
  "refX",
  "refY",
  "orient",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "offset",
  "stop-color",
  "stop-opacity",
  "patternUnits",
  "patternContentUnits",
  "patternTransform",
  "filter",
  "filterUnits",
  "primitiveUnits",
  "in",
  "in2",
  "result",
  "stdDeviation",
  "flood-color",
  "flood-opacity",
  "mode",
  "operator",
  "k1",
  "k2",
  "k3",
  "k4",
  "values",
  "type",
  "radius",
  "visibility",
  "display",
  "color",
  "overflow",
  "pointer-events",
  "vector-effect",
  "transform-origin",
  "shape-rendering",
  "text-rendering",
  "image-rendering",
  "color-interpolation-filters",
  "href",
  "xlink:href",
  "xlink:title",
  "target",
  "role",
  "xmlns",
  "xmlns:xlink",
  "tabindex",
  "focusable",
  // The attributes of the animation elements.
  "attributeName",
  "attributeType",
  "begin",
  "dur",
  "end",
  "min",
  "max",
  "restart",
  "repeatCount",
  "repeatDur",
  "calcMode",
  "keyTimes",
  "keySplines",
  "keyPoints",
  "from",
  "to",
  "by",
  "additive",
  "accumulate",
  "path"
]);
var XHTML_ATTRIBUTES = /* @__PURE__ */ new Set([
  "id",
  "class",
  "style",
  "title",
  "href",
  "dir",
  "lang",
  "xmlns",
  "colspan",
  "rowspan",
  "align",
  "role",
  "target"
]);
var LINK_SCHEMES = /* @__PURE__ */ new Set(["http", "https", "mailto"]);
var IMAGE_DATA_URL = /^data:image\/(?:png|jpeg|gif|webp)[;,]/;
var NAME = /[A-Za-z_][A-Za-z0-9._:-]*/y;
var REFERENCE = /&(?:(amp|lt|gt|quot|apos)|#([0-9]+)|#x([0-9A-Fa-f]+));/y;
var NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
function fail(message, at) {
  throw new RenderError("E_INPUT", `the SVG output is not well-formed XML at offset ${at}: ${message}; the source holds text that the stage cannot write safely`);
}
function isXmlChar(cp) {
  return cp === 9 || cp === 10 || cp === 13 || cp >= 32 && cp <= 55295 || cp >= 57344 && cp <= 65533 || cp >= 65536 && cp <= 1114111;
}
function decode(text, offset) {
  let out = "";
  let i = 0;
  for (let amp = text.indexOf("&"); amp !== -1; amp = text.indexOf("&", i)) {
    out += text.slice(i, amp);
    REFERENCE.lastIndex = amp;
    const m = REFERENCE.exec(text);
    if (m === null)
      fail(`an & that starts no XML reference (${JSON.stringify(text.slice(amp, amp + 12))})`, offset + amp);
    if (m[1] !== void 0) {
      out += NAMED[m[1]];
    } else {
      const cp = m[2] !== void 0 ? Number.parseInt(m[2], 10) : Number.parseInt(m[3], 16);
      if (!isXmlChar(cp))
        fail("a character reference to a character that XML forbids", offset + amp);
      out += String.fromCodePoint(cp);
    }
    i = amp + m[0].length;
  }
  return out + text.slice(i);
}
function normalUrl(value) {
  return value.replace(/[\u0000-\u0020\u007f]/g, "").toLowerCase();
}
function linkAllowed(value) {
  const url = normalUrl(value);
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(url);
  return scheme === null ? !url.startsWith("//") && !url.startsWith("\\") : LINK_SCHEMES.has(scheme[1]);
}
function resourceAllowed(element, value) {
  const url = normalUrl(value);
  return url.startsWith("#") || element === "image" && IMAGE_DATA_URL.test(url);
}
function cssSafe(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "").toLowerCase();
  if (/\\|@import|image-set\(|expression\(|javascript:|vbscript:|behavior|-moz-binding/.test(text))
    return false;
  for (const m of text.matchAll(/url\s*\(\s*(['"]?)([^'")]*)/g)) {
    if (!m[2].trim().startsWith("#"))
      return false;
  }
  return true;
}
function isSpace(c) {
  return c === " " || c === "	" || c === "\n" || c === "\r";
}
function readAttributes(svg, i) {
  const attrs = [];
  const seen = /* @__PURE__ */ new Set();
  for (; ; ) {
    const before = i;
    while (isSpace(svg[i]))
      i++;
    if (svg[i] === ">")
      return { attrs, end: i + 1, selfClose: false };
    if (svg[i] === "/" && svg[i + 1] === ">")
      return { attrs, end: i + 2, selfClose: true };
    if (i === before)
      fail("an attribute that follows the name or a value with no space", i);
    NAME.lastIndex = i;
    const name = NAME.exec(svg);
    if (name === null)
      fail("a character that starts no attribute name", i);
    let j = i + name[0].length;
    while (isSpace(svg[j]))
      j++;
    if (svg[j] !== "=")
      fail(`the attribute ${name[0]} has no value`, j);
    j++;
    while (isSpace(svg[j]))
      j++;
    const quote = svg[j];
    if (quote !== '"' && quote !== "'")
      fail(`the value of ${name[0]} has no quote`, j);
    const close = svg.indexOf(quote, j + 1);
    if (close === -1)
      fail(`the value of ${name[0]} has no end quote`, j);
    const raw = svg.slice(j + 1, close);
    if (raw.includes("<"))
      fail(`the value of ${name[0]} holds a <`, j);
    if (seen.has(name[0]))
      fail(`the attribute ${name[0]} is given twice`, i);
    seen.add(name[0]);
    attrs.push({ name: name[0], value: decode(raw, j + 1), start: before, end: close + 1 });
    i = close + 1;
  }
}
function attributeVerdict(element, html, attr) {
  const { name, value } = attr;
  if (name === "xmlns")
    return value === (html ? XHTML_NS : SVG_NS) ? "keep" : "element";
  if (name === "xmlns:xlink")
    return !html && value === XLINK_NS ? "keep" : "element";
  if (name.toLowerCase().startsWith("on"))
    return "drop";
  const allowed = (html ? XHTML_ATTRIBUTES : SVG_ATTRIBUTES).has(name) || /^(?:data|aria)-[a-z0-9._-]+$/.test(name);
  if (!allowed)
    return "drop";
  if (name === "href" || name === "xlink:href") {
    if (element === "a")
      return linkAllowed(value) ? "keep" : "drop";
    return resourceAllowed(element, value) ? "keep" : "element";
  }
  if (name === "style")
    return cssSafe(value) ? "keep" : "drop";
  if (name === "attributeName")
    return ANIMATED_ATTRIBUTES.has(value) ? "keep" : "element";
  if (value.includes("\\") || /url\s*\(/i.test(value) || /@import|image-set\(|expression\(/i.test(value))
    return cssSafe(value) ? "keep" : "drop";
  return "keep";
}
function sanitizeSvg(input) {
  const warnings = /* @__PURE__ */ new Set();
  const svg = xmlSafe(input);
  if (svg !== input)
    warnings.add(FORBIDDEN_CHAR_WARNING);
  const edits = [];
  const stack = [];
  const removedDepth = () => stack.some((open) => open.removed);
  let rootSeen = false;
  let i = 0;
  const len = svg.length;
  const text = (from, to) => {
    const chunk = svg.slice(from, to);
    if (chunk.includes("]]>"))
      fail("the text holds ]]>", from);
    const value = decode(chunk, from);
    const top = stack[stack.length - 1];
    if (top === void 0) {
      if (value.trim() !== "")
        fail("text outside the root element", from);
    } else if (top.css !== void 0) {
      top.css += value;
    }
  };
  while (i < len) {
    const lt = svg.indexOf("<", i);
    if (lt === -1) {
      text(i, len);
      break;
    }
    text(i, lt);
    if (svg.startsWith("<?", lt)) {
      const end2 = svg.indexOf("?>", lt + 2);
      if (end2 === -1)
        fail("a processing instruction with no end", lt);
      let stop = end2 + 2;
      const isDeclaration = lt === 0 && /^<\?xml[\s?]/.test(svg.slice(0, 6));
      if (!isDeclaration) {
        if (svg[stop] === "\r")
          stop++;
        if (svg[stop] === "\n")
          stop++;
        if (!removedDepth())
          edits.push({ start: lt, end: stop });
        warnings.add(svg.startsWith("<?xml-stylesheet", lt) ? "a style sheet instruction that referenced a file was removed" : "a processing instruction was removed");
      }
      i = stop;
      continue;
    }
    if (svg.startsWith("<!--", lt)) {
      const end2 = svg.indexOf("-->", lt + 4);
      if (end2 === -1)
        fail("a comment with no end", lt);
      if (svg.slice(lt + 4, end2).includes("--"))
        fail("a comment that holds --", lt);
      i = end2 + 3;
      continue;
    }
    if (svg.startsWith("<![CDATA[", lt)) {
      const end2 = svg.indexOf("]]>", lt + 9);
      if (end2 === -1)
        fail("a CDATA section with no end", lt);
      const top = stack[stack.length - 1];
      if (top === void 0)
        fail("a CDATA section outside the root element", lt);
      if (top.css !== void 0)
        top.css += svg.slice(lt + 9, end2);
      i = end2 + 3;
      continue;
    }
    if (svg.startsWith("<!DOCTYPE", lt)) {
      if (rootSeen || stack.length > 0)
        fail("a DOCTYPE after the root element", lt);
      const end2 = svg.indexOf(">", lt);
      if (end2 === -1)
        fail("a DOCTYPE with no end", lt);
      if (svg.slice(lt, end2).includes("["))
        fail("a DOCTYPE with an internal subset", lt);
      i = end2 + 1;
      continue;
    }
    if (svg[lt + 1] === "/") {
      NAME.lastIndex = lt + 2;
      const name2 = NAME.exec(svg);
      if (name2 === null)
        fail("an end tag with no name", lt);
      let j = lt + 2 + name2[0].length;
      while (isSpace(svg[j]))
        j++;
      if (svg[j] !== ">")
        fail(`the end tag of ${name2[0]} has no >`, j);
      const open2 = stack.pop();
      if (open2 === void 0 || open2.name !== name2[0])
        fail(`the end tag of ${name2[0]} closes no open element`, lt);
      if (open2.css !== void 0 && !open2.removed && !cssSafe(open2.css)) {
        open2.removed = true;
        warnings.add("a style element that loads or runs content was removed");
      }
      if (open2.removed && !removedDepth())
        edits.push({ start: open2.start, end: j + 1 });
      i = j + 1;
      continue;
    }
    NAME.lastIndex = lt + 1;
    const name = NAME.exec(svg);
    if (name === null)
      fail("a < that starts no tag", lt);
    if (stack.length === 0 && rootSeen)
      fail("a second root element", lt);
    const parent = stack[stack.length - 1];
    const html = parent !== void 0 && (parent.html || parent.name === "foreignObject");
    const { attrs, end, selfClose } = readAttributes(svg, lt + 1 + name[0].length);
    if (stack.length === 0) {
      rootSeen = true;
      if (name[0] !== "svg")
        fail(`the root element is ${name[0]}, not svg`, lt);
    }
    const inRemoved = removedDepth();
    let removed = false;
    if (!inRemoved) {
      if (!(html ? XHTML_ELEMENTS : SVG_ELEMENTS).has(name[0])) {
        removed = true;
        warnings.add(name[0] === "image" ? "an image element that referenced a file was removed" : `an element ${name[0]} was removed`);
      }
      const drops = [];
      for (const attr of removed ? [] : attrs) {
        const verdict = attributeVerdict(name[0], html, attr);
        if (verdict === "element") {
          removed = true;
          warnings.add(name[0] === "image" ? "an image element that referenced a file was removed" : `an element ${name[0]} that referenced a resource was removed`);
          break;
        }
        if (verdict === "drop") {
          drops.push(attr);
          warnings.add(`an attribute ${attr.name} of ${name[0]} was removed`);
        }
      }
      if (removed && stack.length === 0)
        fail("the root element is not allowed", lt);
      if (!removed)
        for (const attr of drops)
          edits.push({ start: attr.start, end: attr.end });
    }
    const open = { name: name[0], html, removed, start: lt };
    if (name[0] === "style" && !html)
      open.css = "";
    if (selfClose) {
      if (removed)
        edits.push({ start: lt, end });
      if (stack.length === 0)
        rootSeen = true;
    } else {
      stack.push(open);
    }
    i = end;
  }
  if (stack.length > 0)
    fail(`the element ${stack[stack.length - 1].name} has no end tag`, len);
  if (!rootSeen)
    fail("no root element", 0);
  if (edits.length === 0)
    return { svg, warnings: [...warnings] };
  edits.sort((a, b) => a.start - b.start);
  let out = "";
  let copied = 0;
  for (const edit of edits) {
    if (edit.start < copied)
      continue;
    out += svg.slice(copied, edit.start);
    copied = edit.end;
  }
  return { svg: out + svg.slice(copied), warnings: [...warnings] };
}

export {
  FORBIDDEN_CHAR_WARNING,
  xmlSafe,
  holdsForbiddenChar,
  escapeXml,
  sanitizeSvg
};
