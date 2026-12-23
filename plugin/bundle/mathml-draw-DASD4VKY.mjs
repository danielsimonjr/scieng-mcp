import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  AbstractFindMath,
  AbstractInputJax,
  AbstractMmlNode,
  FunctionList,
  RegisterHTMLHandler,
  SVG,
  TEXCLASS,
  defaultOptions,
  defineMhchemVariant,
  liteAdaptor,
  loadFontRanges,
  mathjax,
  options,
  rejectFontFallback,
  separateOptions,
  standaloneSvg,
  translate,
  userOptions
} from "./chunk-NSSOF5M3.mjs";
import {
  MATHML_ATTRIBUTES,
  readMathml
} from "./chunk-7K37OYG3.mjs";
import "./chunk-EFQUZZHH.mjs";
import "./chunk-CW455UDL.mjs";
import "./chunk-M6UYHGQQ.mjs";
import {
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError,
  isRenderError
} from "./chunk-JNR7TRZQ.mjs";
import "./chunk-OP543J2H.mjs";

// node_modules/@mathjax/src/mjs/input/mathml/FindMathML.js
var NAMESPACE = "http://www.w3.org/1998/Math/MathML";
var FindMathML = class extends AbstractFindMath {
  findMath(node) {
    const set = /* @__PURE__ */ new Set();
    this.findMathNodes(node, set);
    this.findMathPrefixed(node, set);
    const html = this.adaptor.root(this.adaptor.document);
    if (this.adaptor.kind(html) === "html" && set.size === 0) {
      this.findMathNS(node, set);
    }
    return this.processMath(set);
  }
  findMathNodes(node, set) {
    for (const math of this.adaptor.tags(node, "math")) {
      set.add(math);
    }
  }
  findMathPrefixed(node, set) {
    const html = this.adaptor.root(this.adaptor.document);
    for (const attr of this.adaptor.allAttributes(html)) {
      if (attr.name.substring(0, 6) === "xmlns:" && attr.value === NAMESPACE) {
        const prefix = attr.name.substring(6);
        for (const math of this.adaptor.tags(node, prefix + ":math")) {
          set.add(math);
        }
      }
    }
  }
  findMathNS(node, set) {
    for (const math of this.adaptor.tags(node, "math", NAMESPACE)) {
      set.add(math);
    }
  }
  processMath(set) {
    const adaptor = this.adaptor;
    const math = [];
    for (const mml of set.values()) {
      if (adaptor.kind(adaptor.parent(mml)) === "mjx-assistive-mml")
        continue;
      const display = adaptor.getAttribute(mml, "display") === "block" || adaptor.getAttribute(mml, "mode") === "display";
      const start = { node: mml, n: 0, delim: "" };
      const end = { node: mml, n: 0, delim: "" };
      math.push({ math: adaptor.outerHTML(mml), start, end, display });
    }
    return math;
  }
};
FindMathML.OPTIONS = {};

// node_modules/@mathjax/src/mjs/input/mathml/MathMLCompile.js
var MathMLCompile = class {
  constructor(options2 = {}) {
    const Class = this.constructor;
    this.options = userOptions(defaultOptions({}, Class.OPTIONS), options2);
  }
  setMmlFactory(mmlFactory) {
    this.factory = mmlFactory;
  }
  compile(node) {
    const mml = this.makeNode(node);
    mml.verifyTree(this.options["verify"]);
    mml.setInheritedAttributes({}, false, 0, false);
    mml.walkTree(this.markMrows);
    return mml;
  }
  makeNode(node) {
    const adaptor = this.adaptor;
    let limits = false;
    const kind = adaptor.kind(node).replace(/^.*:/, "");
    let texClass = adaptor.getAttribute(node, "data-mjx-texclass") || "";
    if (texClass) {
      texClass = this.filterAttribute("data-mjx-texclass", texClass) || "";
    }
    let type = texClass && kind === "mrow" ? "TeXAtom" : kind;
    for (const name of this.filterClassList(adaptor.allClasses(node))) {
      if (name.match(/^MJX-TeXAtom-/) && kind === "mrow") {
        texClass = name.substring(12);
        type = "TeXAtom";
      } else if (name === "MJX-fixedlimits") {
        limits = true;
      }
    }
    if (!this.factory.getNodeClass(type)) {
      return this.unknownNode(type, node);
    }
    return this.createMml(type, node, texClass, limits);
  }
  createMml(type, node, texClass, limits) {
    const mml = this.factory.create(type);
    if (type === "TeXAtom" && texClass === "OP" && !limits) {
      mml.setProperty("movesupsub", true);
      mml.attributes.setInherited("movablelimits", true);
    }
    if (texClass) {
      mml.texClass = TEXCLASS[texClass];
      mml.setProperty("texClass", mml.texClass);
    }
    this.addAttributes(mml, node);
    this.checkClass(mml, node);
    this.addChildren(mml, node);
    return mml;
  }
  unknownNode(type, node) {
    if (this.factory.getNodeClass("html") && this.options.allowHtmlInTokenNodes) {
      return this.factory.create("html").setHTML(node, this.adaptor);
    }
    this.error('Unknown node type "' + type + '"');
    return null;
  }
  addAttributes(mml, node) {
    let ignoreVariant = false;
    for (const attr of this.adaptor.allAttributes(node)) {
      const name = attr.name;
      const value = this.filterAttribute(name, attr.value);
      if (value === null || name === "xmlns") {
        continue;
      }
      if (name.substring(0, 9) === "data-mjx-") {
        switch (name.substring(9)) {
          case "alternate":
            mml.setProperty("variantForm", true);
            break;
          case "variant":
            mml.attributes.set("mathvariant", value);
            mml.setProperty("ignore-variant", true);
            ignoreVariant = true;
            break;
          case "smallmatrix":
            mml.setProperty("smallmatrix", true);
            mml.setProperty("useHeight", false);
            break;
          case "mathaccent":
            mml.setProperty("mathaccent", value === "true");
            break;
          case "auto-op":
            mml.setProperty("autoOP", value === "true");
            break;
          case "script-align":
            mml.setProperty("scriptalign", value);
            break;
          case "vbox":
            mml.setProperty("vbox", value);
            break;
          default:
            mml.attributes.set(name, value);
            break;
        }
      } else if (name !== "class") {
        const val = value.toLowerCase();
        if (val === "true" || val === "false") {
          mml.attributes.set(name, val === "true");
        } else if (!ignoreVariant || name !== "mathvariant") {
          mml.attributes.set(name, value);
        }
      }
    }
  }
  filterAttribute(_name, value) {
    return value;
  }
  filterClassList(list) {
    return list;
  }
  addChildren(mml, node) {
    if (mml.arity === 0) {
      return;
    }
    const adaptor = this.adaptor;
    for (const child of adaptor.childNodes(node)) {
      const name = adaptor.kind(child);
      if (name === "#comment") {
        continue;
      }
      if (name === "#text") {
        this.addText(mml, child);
      } else if (mml.isKind("annotation-xml")) {
        mml.appendChild(this.factory.create("XML").setXML(child, adaptor));
      } else {
        const childMml = mml.appendChild(this.makeNode(child));
        if (childMml.arity === 0 && adaptor.childNodes(child).length && !childMml.isKind("html")) {
          if (this.options["fixMisplacedChildren"]) {
            this.addChildren(mml, child);
          } else {
            childMml.mError("There should not be children for " + childMml.kind + " nodes", this.options["verify"], true);
          }
        }
      }
    }
    if (mml.isToken) {
      this.trimSpace(mml);
    }
  }
  addText(mml, child) {
    let text = this.adaptor.value(child);
    if ((mml.isToken || mml.getProperty("isChars")) && mml.arity) {
      if (mml.isToken) {
        text = translate(text);
        text = this.normalizeSpace(text);
      }
      mml.appendChild(this.factory.create("text").setText(text));
    } else if (text.match(/\S/)) {
      this.error('Unexpected text node "' + text + '"');
    }
  }
  checkClass(mml, node) {
    const classList = [];
    for (const name of this.filterClassList(this.adaptor.allClasses(node))) {
      if (name.substring(0, 4) === "MJX-") {
        if (name === "MJX-variant") {
          mml.setProperty("variantForm", true);
        } else if (name.substring(0, 11) !== "MJX-TeXAtom") {
          mml.attributes.set("mathvariant", this.fixCalligraphic(name.substring(3)));
        }
      } else {
        classList.push(name);
      }
    }
    if (classList.length) {
      mml.attributes.set("class", classList.join(" "));
    }
  }
  fixCalligraphic(variant) {
    return variant.replace(/caligraphic/, "calligraphic");
  }
  markMrows(mml) {
    if (mml.isKind("mrow") && !mml.isInferred && mml.childNodes.length >= 2) {
      const first = mml.childNodes[0];
      const last = mml.childNodes[mml.childNodes.length - 1];
      if (first.isKind("mo") && first.attributes.get("fence") && first.attributes.get("stretchy") && last.isKind("mo") && last.attributes.get("fence") && last.attributes.get("stretchy")) {
        if (first.childNodes.length) {
          mml.setProperty("open", first.getText());
        }
        if (last.childNodes.length) {
          mml.setProperty("close", last.getText());
        }
      }
    }
  }
  normalizeSpace(text) {
    return text.replace(/[\t\n\r]/g, " ").replace(/  +/g, " ");
  }
  trimSpace(mml) {
    let child = mml.childNodes[0];
    if (!child)
      return;
    if (child.isKind("text")) {
      child.setText(child.getText().replace(/^ +/, ""));
    }
    child = mml.childNodes[mml.childNodes.length - 1];
    if (child.isKind("text")) {
      child.setText(child.getText().replace(/ +$/, ""));
    }
  }
  error(message) {
    throw new Error(message);
  }
};
MathMLCompile.OPTIONS = {
  MmlFactory: null,
  allowHtmlInTokenNodes: false,
  fixMisplacedChildren: true,
  verify: Object.assign({}, AbstractMmlNode.verifyDefaults),
  translateEntities: true
};

// node_modules/@mathjax/src/mjs/input/mathml.js
var MathML = class extends AbstractInputJax {
  constructor(options2 = {}) {
    const [mml, find, compile] = separateOptions(options2, FindMathML.OPTIONS, MathMLCompile.OPTIONS);
    super(mml);
    this.findMathML = this.options.FindMathML || new FindMathML(find);
    this.mathml = this.options.MathMLCompile || new MathMLCompile(compile);
    this.mmlFilters = new FunctionList(this.options.mmlFilters);
  }
  setAdaptor(adaptor) {
    super.setAdaptor(adaptor);
    this.findMathML.adaptor = adaptor;
    this.mathml.adaptor = adaptor;
  }
  setMmlFactory(mmlFactory) {
    super.setMmlFactory(mmlFactory);
    this.mathml.setMmlFactory(mmlFactory);
  }
  get processStrings() {
    return false;
  }
  compile(math, document) {
    let mml = math.start.node;
    if (!mml || !math.end.node || this.options["forceReparse"] || this.adaptor.kind(mml) === "#text") {
      let mathml = this.executeFilters(this.preFilters, math, document, (math.math || "<math></math>").trim());
      if (this.options["parseAs"] === "html") {
        mathml = `<html><head></head><body>${mathml}</body></html>`;
      }
      const doc = this.checkForErrors(this.adaptor.parse(mathml, "text/" + this.options["parseAs"]));
      const body = this.adaptor.body(doc);
      if (this.adaptor.childNodes(body).length !== 1) {
        this.error("MathML must consist of a single element");
      }
      mml = this.adaptor.remove(this.adaptor.firstChild(body));
      if (this.adaptor.kind(mml).replace(/^[a-z]+:/, "") !== "math") {
        this.error("MathML must be formed by a <math> element, not <" + this.adaptor.kind(mml) + ">");
      }
    }
    mml = this.executeFilters(this.mmlFilters, math, document, mml);
    let root = this.mathml.compile(mml);
    root = this.executeFilters(this.postFilters, math, document, root);
    math.display = root.attributes.get("display") === "block";
    return root;
  }
  checkForErrors(doc) {
    const err = this.adaptor.tags(this.adaptor.body(doc), "parsererror")[0];
    if (err) {
      if (this.adaptor.textContent(err) === "") {
        this.error("Error processing MathML");
      }
      this.options["parseError"].call(this, err);
    }
    return doc;
  }
  error(message) {
    throw new Error(message);
  }
  findMath(node) {
    return this.findMathML.findMath(node);
  }
};
MathML.NAME = "MathML";
MathML.OPTIONS = defaultOptions({
  parseAs: "html",
  forceReparse: false,
  mmlFilters: [],
  FindMathML: null,
  MathMLCompile: null,
  parseError: function(node) {
    this.error(this.adaptor.textContent(node).replace(/\n.*/g, ""));
  }
}, AbstractInputJax.OPTIONS);

// node_modules/@danielsimonjr/sciengjs/dist/math/mathml-draw.js
function treeError(container) {
  if (!container.includes('data-mml-node="merror"'))
    return void 0;
  return /data-mjx-error="([^"]*)"/.exec(container)?.[1] ?? "the tree holds an error element";
}
var COPY_REMOVED = /^an attribute (\S+) of g was removed$/;
function isCopyWarning(warning) {
  const name = COPY_REMOVED.exec(warning)?.[1];
  return name !== void 0 && MATHML_ATTRIBUTES[name] !== void 0;
}
function drawMathml(checked) {
  options.loadMissingEntities = false;
  const adaptor = liteAdaptor();
  RegisterHTMLHandler(adaptor);
  const output = new SVG({ fontCache: "none" });
  loadFontRanges(output.font);
  defineMhchemVariant(output.font);
  let container;
  try {
    const doc = mathjax.document("", { InputJax: new MathML(), OutputJax: output });
    container = adaptor.serializeXML(doc.convert(checked, {}));
  } catch (err) {
    if (isRenderError(err) || err instanceof RangeError)
      throw err;
    throw new RenderError("E_INPUT", `MathJax cannot read the MathML source: ${err instanceof Error ? err.message : String(err)}`);
  }
  const fault = treeError(container);
  if (fault !== void 0)
    throw new RenderError("E_INPUT", `MathJax cannot read the MathML source: ${fault}`);
  let svg;
  try {
    svg = standaloneSvg(container);
  } catch (err) {
    if (isRenderError(err) && err.code === "E_INTERNAL") {
      throw new RenderError("E_INPUT", "the MathML source gives a drawing with no size; examine the attribute values");
    }
    throw err;
  }
  rejectFontFallback(svg);
  const clean = sanitizeSvg(svg);
  return { svg: clean.svg, warnings: clean.warnings.filter((warning) => !isCopyWarning(warning)) };
}
function mathmlToSvg(source, maxMathChars = 8e3) {
  const checked = readMathml(source, maxMathChars);
  const drawn = drawMathml(checked.text);
  return { svg: drawn.svg, warnings: [...checked.warnings, ...drawn.warnings] };
}
export {
  drawMathml,
  mathmlToSvg
};
