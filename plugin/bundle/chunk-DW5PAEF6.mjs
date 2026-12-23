import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_PROPERTY_NAME_CHARS
} from "./chunk-KHJ5Y226.mjs";
import {
  LABEL_OPTION_MAX,
  NETWORK_LAYOUTS,
  RANK_DIRECTIONS
} from "./chunk-PAU3QJ4L.mjs";
import {
  STRETCHES
} from "./chunk-I6ZQJZNG.mjs";
import {
  MAX_UNITS
} from "./chunk-ONTQKR6T.mjs";
import {
  DEFAULT_VCD_CELLS,
  DEFAULT_VCD_SIGNALS,
  MAX_VCD_SIGNALS,
  MAX_VCD_SIGNALS_CHARS
} from "./chunk-A6TTJBHP.mjs";
import {
  MAX_SCALE,
  MAX_SELECTOR_CHARS,
  MAX_SIDE
} from "./chunk-PKXHKCPH.mjs";
import {
  describeNumber,
  inRange
} from "./chunk-WFPHQFV4.mjs";
import {
  CDF_TIMES,
  CDF_X_MAX,
  CDF_Y_MAX
} from "./chunk-IOXKHPU7.mjs";
import {
  MAX_TOUCHSTONE_PORTS,
  TOUCHSTONE_PARAMS_MAX,
  TOUCHSTONE_VIEWS
} from "./chunk-M7ZXHFE6.mjs";
import {
  TABLE_TYPES
} from "./chunk-HS5GHDOQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/geojson/project.js
var MERCATOR_MAX_LAT = 85.05113;
var MIN_MAP_SIDE = 200;
var MAX_MAP_SIDE = 4096;
var EARTH_RADIUS_KM = 6371.0088;
var KM_PER_UNIT = Math.PI * EARTH_RADIUS_KM / 180;
var RAD = Math.PI / 180;
function mercatorY(lat) {
  const cut = Math.max(-MERCATOR_MAX_LAT, Math.min(MERCATOR_MAX_LAT, lat));
  return Math.log(Math.tan(Math.PI / 4 + cut * RAD / 2)) / RAD;
}
function projectX(projection, lon, midLat) {
  return projection === "mercator" ? lon : lon * Math.cos(midLat * RAD);
}
function projectY(projection, lat) {
  return projection === "mercator" ? mercatorY(lat) : lat;
}
function mapBounds(data, projection) {
  const limit = projection === "mercator" ? MERCATOR_MAX_LAT : 90;
  const clamp = (lat) => Math.max(-limit, Math.min(limit, lat));
  const cut = data.north > limit || data.south < -limit;
  let { west, east } = data;
  let south = clamp(data.south);
  let north = clamp(data.north);
  const width = east - west;
  const height = north - south;
  if (width === 0) {
    const pad = (height === 0 ? 1 : height) / 2;
    west -= pad;
    east += pad;
  }
  if (height === 0) {
    const pad = (width === 0 ? 1 : width) / 2;
    south = clamp(south - pad);
    north = clamp(north + pad);
  }
  return { bounds: { west, south, east, north }, cut };
}
function fitMap(bounds, projection, midLat, box) {
  const x0 = projectX(projection, bounds.west, midLat);
  const y0 = projectY(projection, bounds.north);
  const spanX = projectX(projection, bounds.east, midLat) - x0;
  const spanY = y0 - projectY(projection, bounds.south);
  const least = Math.min(box.width / spanX, box.height / spanY);
  const scale = Number.isFinite(least) ? least : 1;
  const left = box.left + (box.width - spanX * scale) / 2;
  const top = box.top + (box.height - spanY * scale) / 2;
  return {
    scale,
    left,
    top,
    right: left + spanX * scale,
    bottom: top + spanY * scale,
    x: (lon) => left + (projectX(projection, lon, midLat) - x0) * scale,
    y: (lat) => top + (y0 - projectY(projection, lat)) * scale
  };
}
var GRATICULE_STEPS = [1e-3, 2e-3, 5e-3, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 45];
var GRATICULE_MOST = 8;
var NOISE = 1e-9;
function graticuleStep(extent) {
  for (const step of GRATICULE_STEPS) {
    if (extent / step <= GRATICULE_MOST + NOISE)
      return step;
  }
  return 45;
}
function graticuleLines(low, high, step) {
  const out = [];
  const last = Math.floor(high / step + NOISE);
  for (let index = Math.ceil(low / step - NOISE); index <= last; index += 1) {
    out.push(Math.round(index * step * 1e3) / 1e3 + 0);
  }
  return out;
}
function degreeLabel(value, axis) {
  if (value === 0)
    return "0\xB0";
  const letter = axis === "lon" ? value > 0 ? "E" : "W" : value > 0 ? "N" : "S";
  return `${Math.abs(value)}\xB0${letter}`;
}
function roundLength(target) {
  if (!(target > 0))
    return 0;
  const [lead, power] = target.toExponential().split("e");
  const first = Number(lead);
  const digit = first >= 5 ? 5 : first >= 2 ? 2 : 1;
  return Number(`${digit}e${power}`);
}
function scaleBar(scale, maxPixels) {
  const kmPerPixel = KM_PER_UNIT / scale;
  const km = roundLength(maxPixels * kmPerPixel);
  return { km, pixels: km / kmPerPixel };
}
function ringCentroid(flat) {
  const count = flat.length / 2 - 1;
  const x0 = flat[0];
  const y0 = flat[1];
  let area = 0;
  let cx = 0;
  let cy = 0;
  let sumX = 0;
  let sumY = 0;
  for (let index = 0; index < count; index += 1) {
    const x1 = flat[2 * index] - x0;
    const y1 = flat[2 * index + 1] - y0;
    const x2 = flat[2 * index + 2] - x0;
    const y2 = flat[2 * index + 3] - y0;
    const cross = x1 * y2 - x2 * y1;
    area += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
    sumX += x1;
    sumY += y1;
  }
  if (area === 0)
    return [x0 + sumX / count, y0 + sumY / count];
  return [x0 + cx / (3 * area), y0 + cy / (3 * area)];
}
function lineMiddle(flat) {
  const segments = flat.length / 2 - 1;
  let total = 0;
  for (let index = 0; index < segments; index += 1) {
    total += Math.hypot(flat[2 * index + 2] - flat[2 * index], flat[2 * index + 3] - flat[2 * index + 1]);
  }
  const half = total / 2;
  let walked = 0;
  for (let index = 0; index < segments; index += 1) {
    const x1 = flat[2 * index];
    const y1 = flat[2 * index + 1];
    const x2 = flat[2 * index + 2];
    const y2 = flat[2 * index + 3];
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length > 0 && walked + length >= half) {
      const part = (half - walked) / length;
      return [x1 + (x2 - x1) * part, y1 + (y2 - y1) * part];
    }
    walked += length;
  }
  return [flat[0], flat[1]];
}

// node_modules/@danielsimonjr/sciengjs/dist/options.js
var LINEAR_UNITS = ["millimeter", "centimeter", "meter", "inch", "foot"];
var SYSML_VIEWS = ["bdd", "ibd", "requirements"];
var MODELICA_VIEWS = ["connections", "inheritance", "package"];
var MODELICA_LAYOUTS = ["auto", "placement"];
var MODELICA_CLASS_MAX = 1024;
var NEWICK_LAYOUTS = ["rectangular", "cladogram"];
var GEOJSON_PROJECTIONS = ["equirectangular", "mercator"];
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
var QUALITY = num({ integer: true, min: 1, max: 100 }, "The quality of the image. A larger number gives a larger file with less loss. The default is 90.");
var IMAGE = { scale: SCALE_CAPPED, quality: QUALITY };
var HTML_PNG = {
  ...MODEL_PNG,
  selector: str(1, MAX_SELECTOR_CHARS, "A CSS selector. The image shows the box of the first element that matches it, not the page.")
};
var LINEAR_UNIT = oneOf(LINEAR_UNITS, "The length unit of the output. The reader converts the unit that the file declares.");
var SYSML = {
  view: oneOf(SYSML_VIEWS, "The view to draw."),
  root: str(1, void 0, "The name of the part definition that the ibd view draws. The ibd view needs it. Other views reject it."),
  lenient: LENIENT
};
var MODELICA = {
  class: str(1, MODELICA_CLASS_MAX, "The full name of the class that the view `connections` draws, for example `Plant.Tank`. The default is the first class with a `connect`."),
  view: oneOf(MODELICA_VIEWS, "The view to draw. The default is `connections`."),
  layout: oneOf(MODELICA_LAYOUTS, "The layout of the view `connections`. `placement` puts each component at the position of its annotation. The default is `auto`.")
};
var NEWICK = {
  layout: oneOf(NEWICK_LAYOUTS, "The layout of the tree. `rectangular` draws each branch at the scale of its length. `cladogram` puts each leaf at the same position. The default is `rectangular`.")
};
var MOLECULE_STYLES = ["ball-stick", "spacefill", "stick"];
var MOLECULE = {
  style: oneOf(MOLECULE_STYLES, "The style of the drawing. `ball-stick` draws small spheres and thin bonds. `spacefill` draws spheres of the display radius and no bond. `stick` draws thick bonds. The default is `ball-stick`, or `stick` for more than 2000 atoms."),
  hydrogens: bool("Shows the hydrogen atoms and their bonds. The default is `true`.")
};
var PDB = {
  ...MOLECULE,
  water: bool("Shows the atoms of the water molecules (the residue `HOH`) and their bonds. The default is `false`.")
};
var DMN_VIEWS = ["auto", "diagram", "table"];
var DECISION_MAX = 256;
var DMN = {
  decision: str(1, DECISION_MAX, "The `id` of the decision whose table the engine draws."),
  view: oneOf(DMN_VIEWS, "The view to draw. The default is `auto`: the table of a file with one decision table, else the requirements diagram.")
};
var DMN_DATA = {
  decision: str(1, DECISION_MAX, "The `id` of the one decision whose table the output holds. The default is each decision table of the file.")
};
var NETWORK_LABEL = str(1, LABEL_OPTION_MAX, "The name of the node attribute that each node shows. The default is `label` or `name` when the file declares it, else the id of the node.");
var NETWORK = {
  layout: oneOf(NETWORK_LAYOUTS, "The layout engine of Graphviz. The default is `dot`. Each engine has its own node limit and edge limit."),
  label: NETWORK_LABEL,
  rankdir: oneOf(RANK_DIRECTIONS, "The direction of the ranks. The option is permitted only with the layout `dot`.")
};
var GEOJSON_PROJECTION = oneOf(GEOJSON_PROJECTIONS, "The projection of the map. `equirectangular` scales the longitude by the cosine of the middle latitude of the data. `mercator` cuts a latitude beyond 85.05113 degrees. The default is `equirectangular`.");
var GEOJSON = {
  projection: GEOJSON_PROJECTION,
  width: num({ integer: true, min: MIN_MAP_SIDE, max: MAX_MAP_SIDE }, "The width of the map page in CSS pixels. The default is 800."),
  height: num({ integer: true, min: MIN_MAP_SIDE, max: MAX_MAP_SIDE }, "The height of the map page in CSS pixels. The default is 600."),
  label: str(1, MAX_PROPERTY_NAME_CHARS, "The name of a property of the features. Its value, a string or a number, is the label of each feature."),
  graticule: bool("Draws a frame, meridians and parallels at a round step, with degree labels. The default is false."),
  scaleBar: bool("Draws a scale bar of a round length in km. Only the projection `equirectangular` has a scale bar. The default is false.")
};
var DXF_LAYERS_MAX = 4096;
var DXF = {
  width: num({ integer: true, min: 64, max: 8192 }, "The width of the page in CSS pixels. The default is 800."),
  height: num({ integer: true, min: 64, max: 8192 }, "The height of the page in CSS pixels. Without it, the height follows the shape of the drawing."),
  layers: str(1, DXF_LAYERS_MAX, "The names of the layers to draw, with a comma between the names. Without it, each layer draws that is on and not frozen.")
};
var TABLE_TITLE_MAX = 200;
var TABLE = {
  x: str(1, void 0, "The column of the horizontal axis: a column name, or a column number from 1. Without it, the value is the record number."),
  y: str(1, void 0, "One or more columns to draw, as one CSV record. Without it, the figure shows each column that is not the `x` column."),
  type: oneOf(TABLE_TYPES, "The trace type. The default is `line`."),
  header: bool("The first record holds the column names. The default is true. Without a header, the name of column N is `column N`."),
  title: str(1, TABLE_TITLE_MAX, "The title of the figure.")
};
var TOUCHSTONE = {
  ports: num({ integer: true, min: 1, max: MAX_TOUCHSTONE_PORTS }, "The port count of the file. Without it, the count comes from the first data line."),
  view: oneOf(TOUCHSTONE_VIEWS, "The value of the vertical axis: the magnitude in dB, the phase in degrees or the VSWR. The default is `db`."),
  params: str(1, TOUCHSTONE_PARAMS_MAX, "The parameters to draw, with a comma between them, such as `S11,S21`. Without it, the figure shows each parameter of the view."),
  title: str(1, TABLE_TITLE_MAX, "The title of the figure.")
};
var SDF = {
  record: num({ integer: true, min: 1, max: 1e3 }, "The number of the record to draw. The default is 1. It cannot be used with `columns`."),
  columns: num({ integer: true, min: 1, max: 8 }, "The number of columns of a grid. With it, the image is a grid of the first 64 records."),
  label: str(1, 80, "The name of a data field. The grid shows the value of that field under each structure. It needs `columns`.")
};
var TIME = { integer: true, max: Number.MAX_SAFE_INTEGER };
var VCD = {
  signals: str(1, MAX_VCD_SIGNALS_CHARS, `The signals to show, as a comma list of names or of paths such as \`top.cpu.clk\`: ${MAX_VCD_SIGNALS} at most. The default is the first ${DEFAULT_VCD_SIGNALS} signals of the dump.`),
  from: num({ ...TIME, min: 0 }, "The first time of the window, in the time units of the dump. The default is the first time of the dump."),
  to: num({ ...TIME, min: 1 }, `The time where the window ends. The default is ${DEFAULT_VCD_CELLS} steps after \`from\`, and not after the last time of the dump plus 1 step.`),
  step: num({ ...TIME, min: 1 }, "The time of one cell. The default is the smallest time between two changes of the signals in the window.")
};
var CDF = {
  x: str(1, CDF_X_MAX, "The variable of the horizontal axis. Without it, the horizontal value is the record number, from 0."),
  y: str(1, CDF_Y_MAX, "One or more variables to draw, with a comma between the names. A render needs this option."),
  time: oneOf(CDF_TIMES, "The form of a time variable on the horizontal axis: seconds from its first value, or dates in UTC. The default is `seconds`."),
  title: str(1, TABLE_TITLE_MAX, "The title of the figure.")
};
var FITS_IMAGE = {
  hdu: num({ integer: true, min: 0, max: MAX_UNITS - 1 }, "The index of the unit to draw: an image or a table. The primary unit is 0. The default is the first image of two or three axes, or the first table of a file with no such image."),
  plane: num({ integer: true, min: 1 }, "The plane of a cube, from 1. The default is 1."),
  stretch: oneOf(STRETCHES, "The curve from a pixel value to a grey level. The default is `linear`."),
  min: num({}, "The pixel value that draws black. The default is a percentile of the pixel values."),
  max: num({}, "The pixel value that draws white. The default is a percentile of the pixel values."),
  percentile: num({ min: 50, minExclusive: true, max: 100 }, "The percentile of the pixel values that draws white. The value 100 less this number gives the percentile that draws black. The default is 99.5.")
};
var FITS_TABLE = {
  x: str(1, void 0, "For a table: the column of the horizontal axis, as a column name or a column number from 1. Without it, the value is the row number."),
  y: str(1, void 0, "For a table: one or more columns to draw, as one CSV record. Without it, the figure shows each number column that is not the `x` column."),
  type: oneOf(TABLE_TYPES, "For a table: the trace type. The default is `line`."),
  title: str(1, TABLE_TITLE_MAX, "For a table: the title of the figure.")
};
var FITS_FIGURE = { hdu: num({ integer: true, min: 0, max: MAX_UNITS - 1 }, "The index of the table unit. The primary unit is 0. The default is the first table of the file."), ...FITS_TABLE };
var MARKDOWN = {
  strict: bool("Rejects the render when a diagram block fails. Without it, the block becomes an error box and a warning.")
};
var NOTEBOOK_MD = {
  outputs: bool("Shows the stored outputs of the code cells. The default is true. With false, the result holds no output."),
  code: bool("Shows the code cells. The default is true. With false, the result holds the text and the outputs only.")
};
var NOTEBOOK = {
  strict: bool("Rejects the render when a diagram block, an image or a formula fails. Without it, the fault becomes a warning and a fallback."),
  ...NOTEBOOK_MD
};
var MARGIN = num({ min: 0 }, "The margin around the picture, in points.");
var Z = num({}, "The height of a section of the solid, in millimeters. Without it, the drawing is the outline of the solid.");
var DRAWING = { title: str(1, TITLE_MAX, "The title of the drawing. The default is the name of the model, or `model`.") };
var OPTION_TABLE = freezeDeep({
  "dot:svg": NONE,
  "dot:png": { scale: SCALE },
  "dot:webp": IMAGE,
  "dot:jpeg": IMAGE,
  "dot:pdf": NONE,
  "dot:json": NONE,
  "mermaid:svg": { lenient: LENIENT },
  "mermaid:png": { lenient: LENIENT, scale: SCALE_CAPPED },
  "mermaid:webp": { lenient: LENIENT, ...IMAGE },
  "mermaid:jpeg": { lenient: LENIENT, ...IMAGE },
  "mermaid:pdf": { lenient: LENIENT },
  "mermaid:json": { lenient: LENIENT },
  "math:svg": NONE,
  "math:png": { scale: SCALE },
  "math:webp": IMAGE,
  "math:jpeg": IMAGE,
  "math:pdf": NONE,
  "math:mathml": NONE,
  "tikz:svg": { margin: MARGIN },
  "tikz:png": { margin: MARGIN, scale: SCALE_CAPPED },
  "tikz:webp": { margin: MARGIN, ...IMAGE },
  "tikz:jpeg": { margin: MARGIN, ...IMAGE },
  "tikz:pdf": { margin: MARGIN },
  "plot:svg": { lenient: LENIENT },
  "plot:png": { lenient: LENIENT, scale: SCALE },
  "plot:webp": { lenient: LENIENT, ...IMAGE },
  "plot:jpeg": { lenient: LENIENT, ...IMAGE },
  "plot:pdf": { lenient: LENIENT },
  "plot:html": { lenient: LENIENT },
  "plot:json": { lenient: LENIENT },
  "csv:svg": TABLE,
  "csv:png": { ...TABLE, scale: SCALE },
  "csv:webp": { ...TABLE, ...IMAGE },
  "csv:jpeg": { ...TABLE, ...IMAGE },
  "csv:pdf": TABLE,
  "csv:html": TABLE,
  "csv:json": TABLE,
  "tsv:svg": TABLE,
  "tsv:png": { ...TABLE, scale: SCALE },
  "tsv:webp": { ...TABLE, ...IMAGE },
  "tsv:jpeg": { ...TABLE, ...IMAGE },
  "tsv:pdf": TABLE,
  "tsv:html": TABLE,
  "tsv:json": TABLE,
  "jcamp:svg": NONE,
  "jcamp:png": { scale: SCALE },
  "jcamp:webp": IMAGE,
  "jcamp:jpeg": IMAGE,
  "jcamp:pdf": NONE,
  "jcamp:html": NONE,
  "jcamp:json": NONE,
  "smiles:svg": NONE,
  "smiles:png": { scale: SCALE },
  "smiles:webp": IMAGE,
  "smiles:jpeg": IMAGE,
  "smiles:pdf": NONE,
  "mol:svg": NONE,
  "mol:png": { scale: SCALE },
  "mol:webp": IMAGE,
  "mol:jpeg": IMAGE,
  "mol:pdf": NONE,
  "sdf:svg": SDF,
  "sdf:png": { ...SDF, scale: SCALE },
  "sdf:webp": { ...SDF, ...IMAGE },
  "sdf:jpeg": { ...SDF, ...IMAGE },
  "sdf:pdf": SDF,
  "sdf:json": NONE,
  "sysml:svg": SYSML,
  "sysml:png": { ...SYSML, scale: SCALE_CAPPED },
  "sysml:webp": { ...SYSML, ...IMAGE },
  "sysml:jpeg": { ...SYSML, ...IMAGE },
  "sysml:pdf": SYSML,
  "sysml:json": SYSML,
  "wavedrom:svg": NONE,
  "wavedrom:png": { scale: SCALE },
  "wavedrom:webp": IMAGE,
  "wavedrom:jpeg": IMAGE,
  "wavedrom:pdf": NONE,
  "vcd:svg": VCD,
  "vcd:png": { ...VCD, scale: SCALE },
  "vcd:webp": { ...VCD, ...IMAGE },
  "vcd:jpeg": { ...VCD, ...IMAGE },
  "vcd:pdf": VCD,
  "vcd:json": VCD,
  "bpmn:svg": NONE,
  "bpmn:png": { scale: SCALE_CAPPED },
  "bpmn:webp": IMAGE,
  "bpmn:jpeg": IMAGE,
  "bpmn:pdf": NONE,
  "scxml:svg": NONE,
  "scxml:png": { scale: SCALE_CAPPED },
  "scxml:webp": IMAGE,
  "scxml:jpeg": IMAGE,
  "scxml:pdf": NONE,
  "scxml:json": NONE,
  "cmmn:svg": NONE,
  "cmmn:png": { scale: SCALE_CAPPED },
  "cmmn:webp": IMAGE,
  "cmmn:jpeg": IMAGE,
  "cmmn:pdf": NONE,
  "cmmn:json": NONE,
  "modelica:svg": MODELICA,
  "modelica:png": { ...MODELICA, scale: SCALE_CAPPED },
  "modelica:webp": { ...MODELICA, ...IMAGE },
  "modelica:jpeg": { ...MODELICA, ...IMAGE },
  "modelica:pdf": MODELICA,
  "modelica:json": MODELICA,
  "touchstone:svg": TOUCHSTONE,
  "touchstone:png": { ...TOUCHSTONE, scale: SCALE },
  "touchstone:webp": { ...TOUCHSTONE, ...IMAGE },
  "touchstone:jpeg": { ...TOUCHSTONE, ...IMAGE },
  "touchstone:pdf": TOUCHSTONE,
  "touchstone:html": TOUCHSTONE,
  "touchstone:json": TOUCHSTONE,
  "newick:svg": NEWICK,
  "newick:png": { ...NEWICK, scale: SCALE },
  "newick:webp": { ...NEWICK, ...IMAGE },
  "newick:jpeg": { ...NEWICK, ...IMAGE },
  "newick:pdf": NEWICK,
  "newick:json": NONE,
  "dmn:svg": DMN,
  "dmn:png": { ...DMN, scale: SCALE_CAPPED },
  "dmn:webp": { ...DMN, ...IMAGE },
  "dmn:jpeg": { ...DMN, ...IMAGE },
  "dmn:pdf": DMN,
  "dmn:json": DMN_DATA,
  "dmn:md": DMN_DATA,
  "mathml:svg": NONE,
  "mathml:png": { scale: SCALE },
  "mathml:webp": IMAGE,
  "mathml:jpeg": IMAGE,
  "mathml:pdf": NONE,
  "graphml:svg": NETWORK,
  "graphml:png": { ...NETWORK, scale: SCALE_CAPPED },
  "graphml:webp": { ...NETWORK, ...IMAGE },
  "graphml:jpeg": { ...NETWORK, ...IMAGE },
  "graphml:pdf": NETWORK,
  "graphml:json": { label: NETWORK_LABEL },
  "gexf:svg": NETWORK,
  "gexf:png": { ...NETWORK, scale: SCALE_CAPPED },
  "gexf:webp": { ...NETWORK, ...IMAGE },
  "gexf:jpeg": { ...NETWORK, ...IMAGE },
  "gexf:pdf": NETWORK,
  "gexf:json": { label: NETWORK_LABEL },
  "geojson:svg": GEOJSON,
  "geojson:png": { ...GEOJSON, scale: SCALE },
  "geojson:webp": { ...GEOJSON, ...IMAGE },
  "geojson:jpeg": { ...GEOJSON, ...IMAGE },
  "geojson:pdf": GEOJSON,
  "geojson:json": { projection: GEOJSON_PROJECTION },
  "wkt:svg": GEOJSON,
  "wkt:png": { ...GEOJSON, scale: SCALE },
  "wkt:webp": { ...GEOJSON, ...IMAGE },
  "wkt:jpeg": { ...GEOJSON, ...IMAGE },
  "wkt:pdf": GEOJSON,
  "wkt:json": { projection: GEOJSON_PROJECTION },
  "gpx:svg": GEOJSON,
  "gpx:png": { ...GEOJSON, scale: SCALE },
  "gpx:webp": { ...GEOJSON, ...IMAGE },
  "gpx:jpeg": { ...GEOJSON, ...IMAGE },
  "gpx:pdf": GEOJSON,
  "gpx:json": { projection: GEOJSON_PROJECTION },
  "dxf:svg": DXF,
  "dxf:png": { ...DXF, scale: SCALE },
  "dxf:webp": { ...DXF, ...IMAGE },
  "dxf:jpeg": { ...DXF, ...IMAGE },
  "dxf:pdf": DXF,
  "dxf:json": NONE,
  "step:html": { linearUnit: LINEAR_UNIT },
  "step:png": { ...MODEL_PNG, linearUnit: LINEAR_UNIT },
  "step:webp": { ...MODEL_PNG, quality: QUALITY, linearUnit: LINEAR_UNIT },
  "step:jpeg": { ...MODEL_PNG, quality: QUALITY, linearUnit: LINEAR_UNIT },
  "step:glb": { linearUnit: LINEAR_UNIT },
  "step:usda": { linearUnit: LINEAR_UNIT },
  "step:usdz": { linearUnit: LINEAR_UNIT },
  "step:dxf": { z: Z },
  "step:svg": DRAWING,
  "step:pdf": DRAWING,
  "iges:html": { linearUnit: LINEAR_UNIT },
  "iges:png": { ...MODEL_PNG, linearUnit: LINEAR_UNIT },
  "iges:webp": { ...MODEL_PNG, quality: QUALITY, linearUnit: LINEAR_UNIT },
  "iges:jpeg": { ...MODEL_PNG, quality: QUALITY, linearUnit: LINEAR_UNIT },
  "iges:glb": { linearUnit: LINEAR_UNIT },
  "iges:usda": { linearUnit: LINEAR_UNIT },
  "iges:usdz": { linearUnit: LINEAR_UNIT },
  "iges:dxf": { z: Z },
  "iges:svg": DRAWING,
  "iges:pdf": DRAWING,
  "brep:html": NONE,
  "brep:png": MODEL_PNG,
  "brep:webp": { ...MODEL_PNG, quality: QUALITY },
  "brep:jpeg": { ...MODEL_PNG, quality: QUALITY },
  "brep:glb": NONE,
  "brep:usda": NONE,
  "brep:usdz": NONE,
  "brep:dxf": { z: Z },
  "brep:svg": DRAWING,
  "brep:pdf": DRAWING,
  "stl:html": NONE,
  "stl:png": MODEL_PNG,
  "stl:webp": { ...MODEL_PNG, quality: QUALITY },
  "stl:jpeg": { ...MODEL_PNG, quality: QUALITY },
  "stl:glb": NONE,
  "stl:usda": NONE,
  "stl:usdz": NONE,
  "stl:dxf": { z: Z },
  "glb:html": NONE,
  "glb:png": MODEL_PNG,
  "glb:webp": { ...MODEL_PNG, quality: QUALITY },
  "glb:jpeg": { ...MODEL_PNG, quality: QUALITY },
  "glb:stl": NONE,
  "glb:usda": NONE,
  "glb:usdz": NONE,
  "glb:dxf": { z: Z },
  "usda:html": NONE,
  "usda:png": MODEL_PNG,
  "usda:webp": { ...MODEL_PNG, quality: QUALITY },
  "usda:jpeg": { ...MODEL_PNG, quality: QUALITY },
  "usda:glb": NONE,
  "usda:stl": NONE,
  "usda:usdz": NONE,
  "usda:dxf": { z: Z },
  "usda:svg": DRAWING,
  "usda:pdf": DRAWING,
  "usdz:html": NONE,
  "usdz:png": MODEL_PNG,
  "usdz:webp": { ...MODEL_PNG, quality: QUALITY },
  "usdz:jpeg": { ...MODEL_PNG, quality: QUALITY },
  "usdz:glb": NONE,
  "usdz:stl": NONE,
  "usdz:usda": NONE,
  "usdz:dxf": { z: Z },
  "usdz:svg": DRAWING,
  "usdz:pdf": DRAWING,
  "stl:svg": DRAWING,
  "stl:pdf": DRAWING,
  "glb:svg": DRAWING,
  "glb:pdf": DRAWING,
  "obj:html": NONE,
  "obj:png": MODEL_PNG,
  "obj:webp": { ...MODEL_PNG, quality: QUALITY },
  "obj:jpeg": { ...MODEL_PNG, quality: QUALITY },
  "obj:glb": NONE,
  "obj:stl": NONE,
  "obj:usda": NONE,
  "obj:usdz": NONE,
  "obj:dxf": { z: Z },
  "obj:svg": DRAWING,
  "obj:pdf": DRAWING,
  "3mf:html": NONE,
  "3mf:png": MODEL_PNG,
  "3mf:webp": { ...MODEL_PNG, quality: QUALITY },
  "3mf:jpeg": { ...MODEL_PNG, quality: QUALITY },
  "3mf:glb": NONE,
  "3mf:stl": NONE,
  "3mf:usda": NONE,
  "3mf:usdz": NONE,
  "3mf:dxf": { z: Z },
  "3mf:svg": DRAWING,
  "3mf:pdf": DRAWING,
  "fits:png": { ...FITS_IMAGE, ...FITS_TABLE },
  "fits:webp": { ...FITS_IMAGE, ...FITS_TABLE, quality: QUALITY },
  "fits:jpeg": { ...FITS_IMAGE, ...FITS_TABLE, quality: QUALITY },
  "fits:svg": FITS_FIGURE,
  "fits:pdf": FITS_FIGURE,
  "fits:html": FITS_FIGURE,
  "fits:json": NONE,
  "cdf:svg": CDF,
  "cdf:png": { ...CDF, scale: SCALE },
  "cdf:webp": { ...CDF, ...IMAGE },
  "cdf:jpeg": { ...CDF, ...IMAGE },
  "cdf:pdf": CDF,
  "cdf:html": CDF,
  "cdf:json": NONE,
  "cad:html": NONE,
  "cad:png": MODEL_PNG,
  "cad:webp": { ...MODEL_PNG, quality: QUALITY },
  "cad:jpeg": { ...MODEL_PNG, quality: QUALITY },
  "cad:glb": NONE,
  "cad:stl": NONE,
  "cad:3mf": NONE,
  "cad:usda": NONE,
  "cad:usdz": NONE,
  "cad:dxf": { z: Z },
  "cad:md": {
    overhang: num({ min: 0, minExclusive: true, max: 90, maxExclusive: true }, "The overhang angle in degrees. A face that leans more than this angle needs support."),
    minWall: num({ min: 0, minExclusive: true }, "The thinnest wall that the check accepts, in millimeters."),
    minGap: num({ min: 0, minExclusive: true }, "The narrowest gap that the check accepts, in millimeters.")
  },
  "cad:json": NONE,
  "cad:svg": DRAWING,
  "cad:pdf": DRAWING,
  "xyz:html": MOLECULE,
  "xyz:png": { ...MODEL_PNG, ...MOLECULE },
  "xyz:webp": { ...MODEL_PNG, quality: QUALITY, ...MOLECULE },
  "xyz:jpeg": { ...MODEL_PNG, quality: QUALITY, ...MOLECULE },
  "xyz:glb": MOLECULE,
  "pdb:html": PDB,
  "pdb:png": { ...MODEL_PNG, ...PDB },
  "pdb:webp": { ...MODEL_PNG, quality: QUALITY, ...PDB },
  "pdb:jpeg": { ...MODEL_PNG, quality: QUALITY, ...PDB },
  "pdb:glb": PDB,
  "cif:html": MOLECULE,
  "cif:png": { ...MODEL_PNG, ...MOLECULE },
  "cif:webp": { ...MODEL_PNG, quality: QUALITY, ...MOLECULE },
  "cif:jpeg": { ...MODEL_PNG, quality: QUALITY, ...MOLECULE },
  "cif:glb": MOLECULE,
  "xyz:json": NONE,
  "pdb:json": NONE,
  "cif:json": NONE,
  "html:png": HTML_PNG,
  "html:webp": { ...HTML_PNG, quality: QUALITY },
  "html:jpeg": { ...HTML_PNG, quality: QUALITY },
  "html:pdf": NONE,
  "html:md": {
    browser: bool("Loads the page in the browser stage first, so that the converter reads the DOM after the page scripts run."),
    downloadImages: bool("Saves each image as an asset. The download follows the network rules of the configuration.")
  },
  "markdown:html": MARKDOWN,
  "markdown:pdf": MARKDOWN,
  "ipynb:html": NOTEBOOK,
  "ipynb:pdf": NOTEBOOK,
  "ipynb:md": NOTEBOOK_MD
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
  MIN_MAP_SIDE,
  MAX_MAP_SIDE,
  mapBounds,
  fitMap,
  graticuleStep,
  graticuleLines,
  degreeLabel,
  scaleBar,
  ringCentroid,
  lineMiddle,
  LINEAR_UNITS,
  SYSML_VIEWS,
  MODELICA_VIEWS,
  MODELICA_LAYOUTS,
  MODELICA_CLASS_MAX,
  NEWICK_LAYOUTS,
  GEOJSON_PROJECTIONS,
  TITLE_MAX,
  MOLECULE_STYLES,
  DMN_VIEWS,
  DECISION_MAX,
  OPTION_TABLE,
  checkOptions
};
