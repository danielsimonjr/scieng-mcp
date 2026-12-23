import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  AbstractVisitor,
  MHCHEM_ALIASES,
  MmlFactory,
  MmlMi,
  RegisterHTMLHandler,
  STATE,
  TEXCLASS,
  TEXCLASSNAMES,
  checkTexNesting,
  liteAdaptor,
  lookup,
  mathjax,
  stripRequires,
  texReader,
  toEntity
} from "./chunk-NSSOF5M3.mjs";
import {
  MATHML_NAMESPACE,
  mathmlValueAllowed
} from "./chunk-7K37OYG3.mjs";
import "./chunk-EFQUZZHH.mjs";
import "./chunk-CW455UDL.mjs";
import "./chunk-M6UYHGQQ.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  xmlSafe
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";
import "./chunk-OP543J2H.mjs";

// node_modules/@mathjax/src/mjs/core/MmlTree/MmlVisitor.js
var DATAMJX = "data-mjx-";
var MmlVisitor = class extends AbstractVisitor {
  constructor(factory = null) {
    if (!factory) {
      factory = new MmlFactory();
    }
    super(factory);
  }
  visitTextNode(_node, ..._args) {
  }
  visitXMLNode(_node, ..._args) {
  }
  visitHtmlNode(_node, ..._args) {
  }
  getKind(node) {
    const kind = node.kind;
    return lookup(kind, this.constructor.rename, kind);
  }
  getAttributeList(node) {
    const CLASS = this.constructor;
    const defaults = lookup(node.kind, CLASS.defaultAttributes, {});
    const attributes = Object.assign({}, defaults, this.getDataAttributes(node), node.attributes.getAllAttributes());
    const variants = CLASS.variants;
    if (Object.hasOwn(attributes, "mathvariant")) {
      if (Object.hasOwn(variants, attributes.mathvariant)) {
        attributes.mathvariant = variants[attributes.mathvariant];
      } else if (node.getProperty("ignore-variant")) {
        delete attributes.mathvariant;
      }
    }
    return attributes;
  }
  getDataAttributes(node) {
    const data = {};
    const variant = node.attributes.getExplicit("mathvariant");
    const variants = this.constructor.variants;
    if (variant && (node.getProperty("ignore-variant") || Object.hasOwn(variants, variant))) {
      this.setDataAttribute(data, "variant", variant);
    }
    if (node.getProperty("variantForm")) {
      this.setDataAttribute(data, "alternate", "1");
    }
    if (node.getProperty("pseudoscript")) {
      this.setDataAttribute(data, "pseudoscript", "true");
    }
    if (node.getProperty("autoOP") === false) {
      this.setDataAttribute(data, "auto-op", "false");
    }
    const vbox = node.getProperty("vbox");
    if (vbox) {
      this.setDataAttribute(data, "vbox", vbox);
    }
    const scriptalign = node.getProperty("scriptalign");
    if (scriptalign) {
      this.setDataAttribute(data, "script-align", scriptalign);
    }
    const accent = node.getProperty("mathaccent");
    if (accent !== void 0) {
      if (accent && !node.isMathAccent() || !accent && !node.isMathAccentWithWidth()) {
        this.setDataAttribute(data, "mathaccent", accent.toString());
      }
    }
    const texclass = node.getProperty("texClass");
    if (texclass !== void 0) {
      let setclass = true;
      if (texclass === TEXCLASS.OP && node.isKind("mi")) {
        const name = node.getText();
        setclass = !(name.length > 1 && name.match(MmlMi.operatorName));
      }
      if (setclass) {
        this.setDataAttribute(data, "texclass", texclass < 0 ? "NONE" : TEXCLASSNAMES[texclass]);
      }
    }
    if (node.getProperty("smallmatrix")) {
      this.setDataAttribute(data, "smallmatrix", "true");
    }
    return data;
  }
  setDataAttribute(data, name, value) {
    data[DATAMJX + name] = value;
  }
};
MmlVisitor.rename = {
  TeXAtom: "mrow"
};
MmlVisitor.variants = {
  "-tex-calligraphic": "script",
  "-tex-bold-calligraphic": "bold-script",
  "-tex-oldstyle": "normal",
  "-tex-bold-oldstyle": "bold",
  "-tex-mathit": "italic"
};
MmlVisitor.defaultAttributes = {
  math: {
    xmlns: "http://www.w3.org/1998/Math/MathML"
  }
};

// node_modules/@mathjax/src/mjs/core/MmlTree/SerializedMmlVisitor.js
var SerializedMmlVisitor = class extends MmlVisitor {
  visitTree(node) {
    return this.visitNode(node, "");
  }
  visitTextNode(node, _space) {
    return this.quoteHTML(node.getText());
  }
  visitXMLNode(node, space) {
    return space + node.getSerializedXML();
  }
  visitHtmlNode(node, _space) {
    return node.getSerializedHTML();
  }
  visitInferredMrowNode(node, space) {
    const mml = [];
    for (const child of node.childNodes) {
      mml.push(this.visitNode(child, space));
    }
    return mml.join("\n");
  }
  visitAnnotationNode(node, space) {
    const children = this.childNodeMml(node, "", "");
    return `${space}<annotation${this.getAttributes(node)}>${children}</annotation>`;
  }
  visitDefault(node, space) {
    const kind = this.getKind(node);
    const [nl, endspace] = node.isToken || node.childNodes.length === 0 ? ["", ""] : ["\n", space];
    const children = this.childNodeMml(node, space + "  ", nl);
    const childNode = children.match(/\S/) ? nl + children + endspace : "";
    return `${space}<${kind}${this.getAttributes(node)}>${childNode}</${kind}>`;
  }
  childNodeMml(node, space, nl) {
    let mml = "";
    for (const child of node.childNodes) {
      mml += this.visitNode(child, space) + nl;
    }
    return mml;
  }
  getAttributes(node) {
    const attr = [];
    const attributes = this.getAttributeList(node);
    for (const name of Object.keys(attributes)) {
      const value = String(attributes[name]);
      if (value === void 0)
        continue;
      attr.push(name + '="' + this.quoteHTML(value) + '"');
    }
    return attr.length ? " " + attr.join(" ") : "";
  }
  quoteHTML(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\uD800-\uDBFF]./g, this.toEntity).replace(/[\u0080-\uD7FF\uE000-\uFFFF]/g, this.toEntity);
  }
  toEntity(c) {
    return toEntity(c);
  }
};

// node_modules/@danielsimonjr/sciengjs/dist/math/mathml-write.js
var MHCHEM_ARROWS = new Map(MHCHEM_ALIASES.map(([pua, real]) => [String.fromCharCode(pua), String.fromCharCode(real)]));
var PRIVATE_USE = /[\uE000-\uF8FF]/g;
var MathmlWriter = class extends SerializedMmlVisitor {
  /** True when the forbidden-character rule changed a text or a value. */
  changed = false;
  /** Replaces each character that XML forbids with U+FFFD, and records the change. */
  safe(text) {
    const safe = xmlSafe(text);
    if (safe !== text)
      this.changed = true;
    return safe;
  }
  /** The text of a token: each mhchem arrow as its standard arrow. Each other private-use character rejects. */
  visitTextNode(node, _space) {
    const text = this.safe(node.getText()).replace(PRIVATE_USE, (ch) => {
      const arrow = MHCHEM_ARROWS.get(ch);
      if (arrow === void 0) {
        const code = ch.charCodeAt(0).toString(16).toUpperCase();
        throw new RenderError("E_UNSUPPORTED", `the MathML output cannot hold the private-use character U+${code}; the character has no meaning for another reader`);
      }
      return arrow;
    });
    return this.quoteHTML(text);
  }
  /** MathJax writes a TeX error as an `merror` element. The TeX reader rejects the error before the writer runs. */
  visitMerrorNode(_node, _space) {
    throw new RenderError("E_INTERNAL", "the MathML tree holds an merror element");
  }
  /** No package of this build gives a node of XML. */
  visitXMLNode(_node, _space) {
    throw new RenderError("E_INTERNAL", "the MathML tree holds a node of XML");
  }
  /** No package of this build gives a node of HTML. */
  visitHtmlNode(_node, _space) {
    throw new RenderError("E_INTERNAL", "the MathML tree holds a node of HTML");
  }
  /** No package of this build gives an annotation. */
  visitAnnotationNode(_node, _space) {
    throw new RenderError("E_INTERNAL", "the MathML tree holds an annotation");
  }
  /** The attributes of one element. The root gets the namespace and `display="block"`, then its other attributes. */
  getAttributes(node) {
    const isRoot = node.isKind("math");
    const parts = isRoot ? [`xmlns="${MATHML_NAMESPACE}"`, 'display="block"'] : [];
    const attributes = this.getAttributeList(node);
    for (const name of Object.keys(attributes)) {
      const value = this.safe(String(attributes[name]));
      if (name === "display" || !mathmlValueAllowed(name, value))
        continue;
      parts.push(`${name}="${this.quoteHTML(value)}"`);
    }
    return parts.length > 0 ? ` ${parts.join(" ")}` : "";
  }
};
async function mathToMathml(source, options) {
  checkTexNesting(source, options.maxChemChars);
  const tex = stripRequires(source);
  RegisterHTMLHandler(liteAdaptor());
  const reader = texReader();
  const doc = mathjax.document("", { InputJax: reader.input });
  const root = doc.convert(tex, { display: options.display, end: STATE.CONVERT });
  reader.rejectInputError();
  const writer = new MathmlWriter();
  const mathml = writer.visitTree(root);
  return { mathml, warnings: writer.changed ? [FORBIDDEN_CHAR_WARNING] : [] };
}
export {
  mathToMathml
};
