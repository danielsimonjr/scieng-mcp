import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_SCALE,
  MAX_SELECTOR_CHARS,
  MAX_SIDE,
  describeNumber,
  inRange
} from "./chunk-24YWW4HU.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/options.js
var LINEAR_UNITS = ["millimeter", "centimeter", "meter", "inch", "foot"];
var SYSML_VIEWS = ["bdd", "ibd", "requirements"];
var TITLE_MAX = 80;
function freezeDeep(value) {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value))
      freezeDeep(child);
  }
  return value;
}
var bool = (doc) => ({ kind: "boolean", doc });
var num = (range, doc) => ({ kind: "number", ...range, doc });
var str = (minLength, maxLength, doc) => ({
  kind: "string",
  ...minLength === void 0 ? {} : { minLength },
  ...maxLength === void 0 ? {} : { maxLength },
  doc
});
var oneOf = (values, doc) => ({ kind: "enum", values, doc });
var NONE = {};
var LENIENT = bool("Skips a construct outside the supported grammar and reports a warning. Without it, the construct rejects the render.");
var SCALE = num({ min: 0, minExclusive: true }, "The size of the image as a factor of the diagram size.");
var SCALE_CAPPED = num({ min: 0, minExclusive: true, max: MAX_SCALE }, "The size of the image as a factor of the diagram size.");
var WIDTH = num({ integer: true, min: 1, max: MAX_SIDE }, "The width of the page in CSS pixels.");
var HEIGHT = num({ integer: true, min: 1, max: MAX_SIDE }, "The height of the page in CSS pixels.");
var MODEL_PNG = { width: WIDTH, height: HEIGHT, scale: SCALE_CAPPED };
var LINEAR_UNIT = oneOf(LINEAR_UNITS, "The length unit of the output. The reader converts the unit that the file declares.");
var SYSML = {
  view: oneOf(SYSML_VIEWS, "The view to draw."),
  root: str(1, void 0, "The name of the part definition that the ibd view draws. The ibd view needs it. Other views reject it."),
  lenient: LENIENT
};
var MARGIN = num({ min: 0 }, "The margin around the picture, in points.");
var Z = num({}, "The height of a section of the solid, in millimeters. Without it, the drawing is the outline of the solid.");
var OPTION_TABLE = freezeDeep({
  "dot:svg": NONE,
  "dot:png": { scale: SCALE },
  "dot:pdf": NONE,
  "mermaid:svg": { lenient: LENIENT },
  "mermaid:png": { lenient: LENIENT, scale: SCALE_CAPPED },
  "mermaid:pdf": { lenient: LENIENT },
  "math:svg": NONE,
  "math:png": { scale: SCALE },
  "math:pdf": NONE,
  "tikz:svg": { margin: MARGIN },
  "tikz:png": { margin: MARGIN, scale: SCALE_CAPPED },
  "tikz:pdf": { margin: MARGIN },
  "plot:svg": { lenient: LENIENT },
  "plot:png": { lenient: LENIENT, scale: SCALE },
  "plot:pdf": { lenient: LENIENT },
  "plot:html": { lenient: LENIENT },
  "sysml:svg": SYSML,
  "sysml:png": { ...SYSML, scale: SCALE_CAPPED },
  "sysml:pdf": SYSML,
  "step:html": { linearUnit: LINEAR_UNIT },
  "step:png": { ...MODEL_PNG, linearUnit: LINEAR_UNIT },
  "step:glb": { linearUnit: LINEAR_UNIT },
  "step:dxf": { z: Z },
  "iges:html": { linearUnit: LINEAR_UNIT },
  "iges:png": { ...MODEL_PNG, linearUnit: LINEAR_UNIT },
  "iges:glb": { linearUnit: LINEAR_UNIT },
  "iges:dxf": { z: Z },
  "brep:html": NONE,
  "brep:png": MODEL_PNG,
  "brep:glb": NONE,
  "brep:dxf": { z: Z },
  "cad:html": NONE,
  "cad:png": MODEL_PNG,
  "cad:glb": NONE,
  "cad:stl": NONE,
  "cad:3mf": NONE,
  "cad:dxf": { z: Z },
  "cad:md": {
    overhang: num({ min: 0, minExclusive: true, max: 90, maxExclusive: true }, "The overhang angle in degrees. A face that leans more than this angle needs support."),
    minWall: num({ min: 0, minExclusive: true }, "The thinnest wall that the check accepts, in millimeters."),
    minGap: num({ min: 0, minExclusive: true }, "The narrowest gap that the check accepts, in millimeters.")
  },
  "cad:pdf": { title: str(1, TITLE_MAX, "The title of the drawing. The default is the name of the model, or `model`.") },
  "html:png": {
    ...MODEL_PNG,
    selector: str(1, MAX_SELECTOR_CHARS, "A CSS selector. The image shows the box of the first element that matches it, not the page.")
  },
  "html:pdf": NONE,
  "html:md": {
    browser: bool("Loads the page in the browser stage first, so that the converter reads the DOM after the page scripts run."),
    downloadImages: bool("Saves each image as an asset. The download follows the network rules of the configuration.")
  }
});
function describeSpec(spec) {
  switch (spec.kind) {
    case "boolean":
      return "true or false";
    case "number":
      return describeNumber(spec);
    case "enum":
      return spec.values.length < 2 ? spec.values.join("") : `${spec.values.slice(0, -1).join(", ")} or ${spec.values[spec.values.length - 1]}`;
    case "string": {
      const { minLength, maxLength } = spec;
      if (minLength !== void 0 && maxLength !== void 0)
        return `a string of ${minLength} to ${maxLength} characters`;
      if (minLength !== void 0)
        return `a string of at least ${minLength} character${minLength === 1 ? "" : "s"}`;
      if (maxLength !== void 0)
        return `a string of at most ${maxLength} characters`;
      return "a string";
    }
  }
}
function valueAllowed(spec, value) {
  switch (spec.kind) {
    case "boolean":
      return typeof value === "boolean";
    case "number":
      return inRange(value, spec);
    case "enum":
      return typeof value === "string" && spec.values.includes(value);
    case "string":
      return typeof value === "string" && value.length >= (spec.minLength ?? 0) && value.length <= (spec.maxLength ?? Number.MAX_SAFE_INTEGER);
  }
}
function checkOptions(type, format, options) {
  const key = `${type}:${format}`;
  if (!Object.hasOwn(OPTION_TABLE, key))
    throw new RenderError("E_UNSUPPORTED", `${type} to ${format} is not a supported pair`);
  const specs = OPTION_TABLE[key];
  for (const [name, value] of Object.entries(options)) {
    const spec = Object.hasOwn(specs, name) ? specs[name] : void 0;
    if (spec === void 0) {
      const names = Object.keys(specs);
      throw new RenderError("E_INPUT", `${type} to ${format} takes no option ${name}${names.length === 0 ? "" : `; the options are ${names.join(", ")}`}`);
    }
    if (value !== void 0 && !valueAllowed(spec, value)) {
      throw new RenderError("E_INPUT", `option ${name} must be ${describeSpec(spec)}`);
    }
  }
}

export {
  LINEAR_UNITS,
  SYSML_VIEWS,
  TITLE_MAX,
  OPTION_TABLE,
  checkOptions
};
