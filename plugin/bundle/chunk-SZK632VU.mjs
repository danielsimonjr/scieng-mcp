import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError,
  inputError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/molecule/elements.js
var ROWS = [
  [1, "H", 0.31, 1.1, 16777215],
  [2, "He", 0.28, 1.4, 14286847],
  [3, "Li", 1.28, 1.82, 13402367],
  [4, "Be", 0.96, 1.53, 12779264],
  [5, "B", 0.84, 1.92, 16758197],
  [6, "C", 0.76, 1.7, 9474192],
  [7, "N", 0.71, 1.55, 3166456],
  [8, "O", 0.66, 1.52, 16715021],
  [9, "F", 0.57, 1.47, 9494608],
  [10, "Ne", 0.58, 1.54, 11789301],
  [11, "Na", 1.66, 2.27, 11230450],
  [12, "Mg", 1.41, 1.73, 9109248],
  [13, "Al", 1.21, 1.84, 12560038],
  [14, "Si", 1.11, 2.1, 1578e4],
  [15, "P", 1.07, 1.8, 16744448],
  [16, "S", 1.05, 1.8, 16777008],
  [17, "Cl", 1.02, 1.75, 2093087],
  [18, "Ar", 1.06, 1.88, 8442339],
  [19, "K", 2.03, 2.75, 9388244],
  [20, "Ca", 1.76, 2.31, 4062976],
  [21, "Sc", 1.7, 2.11, 15132390],
  [22, "Ti", 1.6, 2, 12567239],
  [23, "V", 1.53, 2, 10921643],
  [24, "Cr", 1.39, 2, 9083335],
  [25, "Mn", 1.39, 2, 10255047],
  [26, "Fe", 1.32, 2, 14706227],
  [27, "Co", 1.26, 2, 15765664],
  [28, "Ni", 1.24, 1.63, 5296208],
  [29, "Cu", 1.32, 1.4, 13140019],
  [30, "Zn", 1.22, 1.39, 8224944],
  [31, "Ga", 1.22, 1.87, 12750735],
  [32, "Ge", 1.2, 2.11, 6721423],
  [33, "As", 1.19, 1.85, 12419299],
  [34, "Se", 1.2, 1.9, 16752896],
  [35, "Br", 1.2, 1.85, 10889513],
  [36, "Kr", 1.16, 2.02, 6076625],
  [37, "Rb", 2.2, 3.03, 7351984],
  [38, "Sr", 1.95, 2.49, 65280],
  [39, "Y", 1.9, 2, 9764863],
  [40, "Zr", 1.75, 2, 9756896],
  [41, "Nb", 1.64, 2, 7586505],
  [42, "Mo", 1.54, 2, 5551541],
  [43, "Tc", 1.47, 2, 3907230],
  [44, "Ru", 1.46, 2, 2396047],
  [45, "Rh", 1.42, 2, 687500],
  [46, "Pd", 1.39, 1.63, 27013],
  [47, "Ag", 1.45, 1.72, 12632256],
  [48, "Cd", 1.44, 1.58, 16767375],
  [49, "In", 1.42, 1.93, 10909043],
  [50, "Sn", 1.39, 2.17, 6717568],
  [51, "Sb", 1.39, 2.06, 10380213],
  [52, "Te", 1.38, 2.06, 13924864],
  [53, "I", 1.39, 1.98, 9699476],
  [54, "Xe", 1.4, 2.16, 4366e3],
  [55, "Cs", 2.44, 3.43, 5707663],
  [56, "Ba", 2.15, 2.68, 51456],
  [57, "La", 2.07, 2, 7394559],
  [58, "Ce", 2.04, 2, 16777159],
  [64, "Gd", 1.96, 2, 4587463],
  [72, "Hf", 1.75, 2, 5096191],
  [73, "Ta", 1.7, 2, 5089023],
  [74, "W", 1.62, 2, 2200790],
  [75, "Re", 1.51, 2, 2522539],
  [76, "Os", 1.44, 2, 2516630],
  [77, "Ir", 1.41, 2, 1528967],
  [78, "Pt", 1.36, 1.75, 13684960],
  [79, "Au", 1.36, 1.66, 16765219],
  [80, "Hg", 1.32, 1.55, 12105936],
  [81, "Tl", 1.45, 1.96, 10900557],
  [82, "Pb", 1.46, 2.02, 5724513],
  [83, "Bi", 1.48, 2.07, 10375093],
  [92, "U", 1.96, 1.86, 36863]
];
var DEFAULT_COVALENT = 1.5;
var DEFAULT_DISPLAY = 2;
var DEFAULT_COLOR = [1, 20 / 255, 147 / 255];
function rgb(hex) {
  return [(hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
}
var BY_SYMBOL = /* @__PURE__ */ new Map();
var BY_NUMBER = /* @__PURE__ */ new Map();
for (const [number, symbol, covalent, display, hex] of ROWS) {
  const data = { number, symbol, covalent, display, color: rgb(hex) };
  BY_SYMBOL.set(symbol, data);
  BY_NUMBER.set(number, data);
}
var ELEMENT_COUNT = ROWS.length;
function normalizeSymbol(text) {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}
function isKnownElement(symbol) {
  return BY_SYMBOL.has(symbol);
}
function symbolOfNumber(number) {
  return BY_NUMBER.get(number)?.symbol;
}
function elementData(symbol) {
  return BY_SYMBOL.get(symbol) ?? { number: 0, symbol, covalent: DEFAULT_COVALENT, display: DEFAULT_DISPLAY, color: DEFAULT_COLOR };
}

// node_modules/@danielsimonjr/sciengjs/dist/molecule/model.js
var MOLECULE_TYPES = ["xyz", "pdb", "cif"];
var MAX_ATOMS = 1e5;
var MAX_LINE_CHARS = 1024;
var MAX_TEXT_CHARS = 256;
var MAX_COORDINATE = 1e5;
function lineReader(source) {
  let at = 0;
  let line = 0;
  return {
    get line() {
      return line;
    },
    next() {
      if (at >= source.length)
        return void 0;
      const found = source.indexOf("\n", at);
      const end = found === -1 ? source.length : found;
      line += 1;
      const stop = end > at && source.charCodeAt(end - 1) === 13 ? end - 1 : end;
      if (stop - at > MAX_LINE_CHARS) {
        throw new RenderError("E_LIMIT", `line ${line} has more than ${MAX_LINE_CHARS} characters`, { line });
      }
      const text = source.slice(at, stop);
      at = end + 1;
      return text;
    }
  };
}
var DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function parseDecimal(text) {
  if (!DECIMAL.test(text))
    return void 0;
  const value = Number(text);
  return Number.isFinite(value) ? value : void 0;
}
function readCoordinate(text, axis, line) {
  const value = parseDecimal(text);
  if (value === void 0)
    throw inputError(line, `the ${axis} value "${text}" is not a decimal number`);
  if (Math.abs(value) > MAX_COORDINATE) {
    throw new RenderError("E_LIMIT", `line ${line}: the ${axis} value ${text} is over the limit of ${MAX_COORDINATE}`, { line });
  }
  return value;
}
function cutText(text) {
  return text.length > MAX_TEXT_CHARS ? text.slice(0, MAX_TEXT_CHARS) : text;
}
function checkAtomCount(count, line) {
  if (count > MAX_ATOMS) {
    throw new RenderError("E_LIMIT", `line ${line}: the source has more than ${MAX_ATOMS} atoms`, { line });
  }
}
function unknownElementWarnings(atoms) {
  const seen = /* @__PURE__ */ new Set();
  for (const atom of atoms)
    if (!isKnownElement(atom.element))
      seen.add(atom.element);
  return [...seen].map((symbol) => `the element table has no symbol ${symbol}; the atom draws with a default radius and colour`);
}
var LETTERS = /^[A-Za-z]{1,3}$/;
function symbolOf(text) {
  return LETTERS.test(text) ? normalizeSymbol(text) : void 0;
}

// node_modules/@danielsimonjr/sciengjs/dist/molecule/cell.js
function cosine(degrees) {
  return degrees === 90 ? 0 : Math.cos(degrees * Math.PI / 180);
}
function sine(degrees) {
  return degrees === 90 ? 1 : Math.sin(degrees * Math.PI / 180);
}
function cellVectors(a, b, c, alpha, beta, gamma) {
  const cosAlpha = cosine(alpha);
  const cosBeta = cosine(beta);
  const cosGamma = cosine(gamma);
  const sinGamma = sine(gamma);
  const square = 1 - cosAlpha * cosAlpha - cosBeta * cosBeta - cosGamma * cosGamma + 2 * cosAlpha * cosBeta * cosGamma;
  if (!(square > 1e-12) || !(sinGamma > 0))
    return void 0;
  return [
    [a, 0, 0],
    [b * cosGamma, b * sinGamma, 0],
    [c * cosBeta, c * (cosAlpha - cosBeta * cosGamma) / sinGamma, c * Math.sqrt(square) / sinGamma]
  ];
}
function fractionalToCartesian(vectors, u, v, w) {
  return [
    u * vectors[0][0] + v * vectors[1][0] + w * vectors[2][0],
    u * vectors[0][1] + v * vectors[1][1] + w * vectors[2][1],
    u * vectors[0][2] + v * vectors[1][2] + w * vectors[2][2]
  ];
}

// node_modules/@danielsimonjr/sciengjs/dist/molecule/read-cif.js
var MAX_CIF_LOOP_ROWS = 1e5;
var MAX_CIF_LOOP_COLUMNS = 64;
var MAX_CIF_TEXT_CHARS = 65536;
var isBlank = (char) => char === " " || char === "	";
function* cifTokens(source) {
  const lines = lineReader(source);
  let field;
  let fieldLine = 0;
  let fieldChars = 0;
  for (let text = lines.next(); text !== void 0; text = lines.next()) {
    const line = lines.line;
    let at = 0;
    if (field !== void 0) {
      if (!text.startsWith(";")) {
        fieldChars += text.length + 1;
        if (fieldChars > MAX_CIF_TEXT_CHARS) {
          throw new RenderError("E_LIMIT", `line ${fieldLine}: a text field has more than ${MAX_CIF_TEXT_CHARS} characters`, { line: fieldLine });
        }
        field.push(text);
        continue;
      }
      yield { kind: "string", text: field.join("\n"), line: fieldLine };
      field = void 0;
      at = 1;
    } else if (text.startsWith(";")) {
      fieldChars = text.length - 1;
      if (fieldChars > MAX_CIF_TEXT_CHARS) {
        throw new RenderError("E_LIMIT", `line ${line}: a text field has more than ${MAX_CIF_TEXT_CHARS} characters`, { line });
      }
      field = [text.slice(1)];
      fieldLine = line;
      continue;
    }
    while (at < text.length) {
      const char = text.charAt(at);
      if (isBlank(char)) {
        at += 1;
        continue;
      }
      if (char === "#")
        break;
      if (char === "'" || char === '"') {
        let close = text.indexOf(char, at + 1);
        while (close !== -1 && close + 1 < text.length && !isBlank(text.charAt(close + 1)))
          close = text.indexOf(char, close + 1);
        if (close === -1)
          throw inputError(line, "a string in quotes has no end on its line");
        yield { kind: "string", text: text.slice(at + 1, close), line };
        at = close + 1;
        continue;
      }
      let end = at + 1;
      while (end < text.length && !isBlank(text.charAt(end)))
        end += 1;
      const word = text.slice(at, end);
      const lower = word.toLowerCase();
      at = end;
      if (word.startsWith("_"))
        yield { kind: "tag", text: lower, line };
      else if (lower.startsWith("data_"))
        yield { kind: "data", text: word.slice(5), line };
      else if (lower === "loop_")
        yield { kind: "loop", text: "", line };
      else if (lower.startsWith("save_"))
        throw new RenderError("E_UNSUPPORTED", `line ${line}: a CIF save frame is not supported`, { line });
      else if (lower === "global_" || lower === "stop_")
        throw new RenderError("E_UNSUPPORTED", `line ${line}: the CIF word ${lower} is not supported`, { line });
      else
        yield { kind: "value", text: word, line };
    }
  }
  if (field !== void 0)
    throw inputError(fieldLine, "a text field has no end");
}
var CIF_NUMBER = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)(?:\(\d+\))?$/;
function parseCifNumber(text) {
  const match = CIF_NUMBER.exec(text);
  if (match === null)
    return void 0;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : void 0;
}
var LENGTH_TAGS = ["_cell_length_a", "_cell_length_b", "_cell_length_c"];
var ANGLE_TAGS = ["_cell_angle_alpha", "_cell_angle_beta", "_cell_angle_gamma"];
var GROUP_NAME_TAGS = ["_symmetry_space_group_name_h-m", "_space_group_name_h-m_alt"];
var GROUP_NUMBER_TAGS = ["_symmetry_int_tables_number", "_space_group_it_number"];
var OPERATION_TAGS = ["_symmetry_equiv_pos_as_xyz", "_space_group_symop_operation_xyz"];
var LABEL = "_atom_site_label";
var SYMBOL = "_atom_site_type_symbol";
var FRACT_TAGS = ["_atom_site_fract_x", "_atom_site_fract_y", "_atom_site_fract_z"];
var CARTN_TAGS = ["_atom_site_cartn_x", "_atom_site_cartn_y", "_atom_site_cartn_z"];
var SITE_TAGS = [LABEL, SYMBOL, ...FRACT_TAGS, ...CARTN_TAGS];
var KEPT_TAGS = /* @__PURE__ */ new Set([...LENGTH_TAGS, ...ANGLE_TAGS, ...GROUP_NAME_TAGS, ...GROUP_NUMBER_TAGS, ...OPERATION_TAGS, ...SITE_TAGS]);
var MMCIF = "_atom_site.";
function isAbsent(value) {
  return value === void 0 || value.bare && (value.text === "?" || value.text === ".");
}
function elementOfText(text) {
  const match = /^[A-Za-z]{1,2}/.exec(text);
  if (match === null)
    return void 0;
  const two = normalizeSymbol(match[0]);
  const first = two.charAt(0);
  return isKnownElement(two) || !isKnownElement(first) ? two : first;
}
function numberOf(value, tag, line) {
  const number = isAbsent(value) ? void 0 : parseCifNumber(value.text);
  if (number === void 0)
    throw inputError(line, `the value "${value?.text ?? ""}" of ${tag} is not a number`);
  return number;
}
function readCif(source) {
  const warnings = [];
  const items = /* @__PURE__ */ new Map();
  const seen = /* @__PURE__ */ new Set();
  let name;
  let pending;
  let loop;
  let sites;
  let otherOperation = false;
  let lastLine = 1;
  const addTag = (tag, line) => {
    if (tag.startsWith(MMCIF))
      throw new RenderError("E_UNSUPPORTED", `line ${line}: the tag ${tag} is mmCIF; the engine reads the core CIF dictionary only`, { line });
    if (seen.has(tag))
      throw inputError(line, `the tag ${tag} is in the block two times`);
    seen.add(tag);
  };
  const noteOperation = (value) => {
    if (value.text.replace(/\s+/g, "").toLowerCase() !== "x,y,z")
      otherOperation = true;
  };
  const closeLoop = () => {
    if (loop === void 0)
      return;
    if (loop.tags.length === 0)
      throw inputError(loop.line, "a loop has no tag");
    if (loop.values === 0)
      throw inputError(loop.line, "a loop has no value");
    if (loop.values % loop.tags.length !== 0) {
      throw inputError(loop.lastLine, `a loop with ${loop.tags.length} tags has ${loop.values} values; the count is not a multiple of the tags`);
    }
    if (loop.rowLines !== void 0)
      sites = loop;
    loop = void 0;
  };
  for (const token of cifTokens(source)) {
    lastLine = token.line;
    if (token.kind === "data") {
      if (name !== void 0) {
        warnings.push(`line ${token.line}: the file has a second data block; the engine reads the first block only`);
        break;
      }
      name = token.text;
      continue;
    }
    if (name === void 0)
      throw inputError(token.line, "a CIF file starts with a data_ block header");
    if (token.kind === "tag") {
      if (pending !== void 0)
        throw inputError(pending.line, `the tag ${pending.tag} has no value`);
      addTag(token.text, token.line);
      if (loop !== void 0 && loop.values === 0) {
        if (loop.tags.length === MAX_CIF_LOOP_COLUMNS) {
          throw new RenderError("E_LIMIT", `line ${token.line}: a loop has more than ${MAX_CIF_LOOP_COLUMNS} columns`, { line: token.line });
        }
        loop.tags.push(token.text);
        loop.columns.push(KEPT_TAGS.has(token.text) ? [] : void 0);
        if (SITE_TAGS.includes(token.text)) {
          if (sites !== void 0)
            throw inputError(token.line, "the block has two loops of atom sites");
          loop.rowLines ??= [];
        }
      } else {
        closeLoop();
        pending = { tag: token.text, line: token.line };
      }
    } else if (token.kind === "loop") {
      if (pending !== void 0)
        throw inputError(pending.line, `the tag ${pending.tag} has no value`);
      closeLoop();
      loop = { tags: [], columns: [], rowLines: void 0, values: 0, line: token.line, lastLine: token.line };
    } else {
      const kept = { text: token.text, line: token.line, bare: token.kind === "value" };
      if (pending !== void 0) {
        if (KEPT_TAGS.has(pending.tag))
          items.set(pending.tag, kept);
        if (OPERATION_TAGS.includes(pending.tag))
          noteOperation(kept);
        pending = void 0;
      } else if (loop !== void 0) {
        const column = loop.values % loop.tags.length;
        if (column === 0) {
          if (loop.values / loop.tags.length === MAX_CIF_LOOP_ROWS) {
            throw new RenderError("E_LIMIT", `line ${token.line}: a loop has more than ${MAX_CIF_LOOP_ROWS} rows`, { line: token.line });
          }
          loop.rowLines?.push(token.line);
        }
        if (OPERATION_TAGS.includes(loop.tags[column]))
          noteOperation(kept);
        else
          loop.columns[column]?.push(kept);
        loop.values += 1;
        loop.lastLine = token.line;
      } else {
        throw inputError(token.line, `the value "${cutText(token.text)}" has no tag`);
      }
    }
  }
  if (name === void 0)
    throw inputError(lastLine, "a CIF file starts with a data_ block header");
  if (pending !== void 0)
    throw inputError(pending.line, `the tag ${pending.tag} has no value`);
  closeLoop();
  let cell;
  const lengths = LENGTH_TAGS.map((tag) => items.get(tag));
  if (lengths.every((value) => !isAbsent(value))) {
    const [a, b, c] = LENGTH_TAGS.map((tag, i) => {
      const value = numberOf(lengths[i], tag, lengths[i].line);
      if (!(value > 0))
        throw inputError(lengths[i].line, `the cell length ${tag.slice(-1)} must be above 0`);
      return value;
    });
    let angleLine = lengths[0].line;
    const [alpha, beta, gamma] = ANGLE_TAGS.map((tag) => {
      const item = items.get(tag);
      if (isAbsent(item))
        return 90;
      angleLine = item.line;
      const value = numberOf(item, tag, item.line);
      if (!(value > 0 && value < 180))
        throw inputError(item.line, `the cell angle ${tag.slice(12)} must be above 0 and under 180 degrees`);
      return value;
    });
    const vectors = cellVectors(a, b, c, alpha, beta, gamma);
    if (vectors === void 0)
      throw inputError(angleLine, `the cell angles ${alpha}, ${beta} and ${gamma} make no cell`);
    cell = { a, b, c, alpha, beta, gamma, vectors };
  }
  const found = sites;
  if (found === void 0)
    throw inputError(lastLine, "the block has no loop of atom sites");
  const columnOf = (tag) => found.columns[found.tags.indexOf(tag)];
  const labels = columnOf(LABEL);
  const symbols = columnOf(SYMBOL);
  const fract = FRACT_TAGS.map(columnOf);
  const cartn = CARTN_TAGS.map(columnOf);
  const rowLines = found.rowLines;
  const useFract = fract.every((column) => column !== void 0);
  if (!useFract && !cartn.every((column) => column !== void 0)) {
    throw inputError(found.line, "the loop of atom sites has no position: it needs the three fract tags or the three Cartn tags");
  }
  if (useFract && cell === void 0)
    throw inputError(rowLines[0], "fractional positions need the three cell lengths");
  const tags = useFract ? FRACT_TAGS : CARTN_TAGS;
  const positions = useFract ? fract : cartn;
  const atoms = [];
  for (let row = 0; row < rowLines.length; row++) {
    const line = rowLines[row];
    const symbol = symbols?.[row];
    const label = labels?.[row];
    const element = (isAbsent(symbol) ? void 0 : elementOfText(symbol.text)) ?? (isAbsent(label) ? void 0 : elementOfText(label.text));
    if (element === void 0) {
      if (isAbsent(symbol) && isAbsent(label))
        throw inputError(line, "the atom site has no type symbol and no label");
      throw inputError(line, `the atom site "${cutText((isAbsent(label) ? symbol : label).text)}" gives no element`);
    }
    const [u, v, w] = tags.map((tag, i) => numberOf(positions[i][row], TAG_NAMES[tag], positions[i][row].line));
    const [x, y, z] = useFract ? fractionalToCartesian(cell.vectors, u, v, w) : [u, v, w];
    for (const value of [x, y, z]) {
      if (!(Math.abs(value) <= MAX_COORDINATE)) {
        throw new RenderError("E_LIMIT", `line ${line}: the position of the atom site is over the limit of ${MAX_COORDINATE}`, { line });
      }
    }
    atoms.push({ element, x, y, z, ...isAbsent(label) || label.text === "" ? {} : { label: cutText(label.text) } });
  }
  const groupName = GROUP_NAME_TAGS.some((tag) => {
    const item = items.get(tag);
    return !isAbsent(item) && item.text.replace(/\s+/g, "").toLowerCase() !== "p1";
  });
  const groupNumber = GROUP_NUMBER_TAGS.some((tag) => {
    const item = items.get(tag);
    return !isAbsent(item) && item.text.trim() !== "1";
  });
  if (groupName || groupNumber || otherOperation) {
    warnings.push("the file has a space group other than P 1 or a list of symmetry operations; the engine applies no symmetry operation and draws only the atoms that the file lists");
  }
  warnings.push(...unknownElementWarnings(atoms));
  const title = cutText(name);
  return { type: "cif", ...title === "" ? {} : { title }, atoms, explicitBonds: [], ...cell === void 0 ? {} : { cell }, warnings };
}
var TAG_NAMES = {
  _atom_site_fract_x: "_atom_site_fract_x",
  _atom_site_fract_y: "_atom_site_fract_y",
  _atom_site_fract_z: "_atom_site_fract_z",
  _atom_site_cartn_x: "_atom_site_Cartn_x",
  _atom_site_cartn_y: "_atom_site_Cartn_y",
  _atom_site_cartn_z: "_atom_site_Cartn_z"
};

// node_modules/@danielsimonjr/sciengjs/dist/molecule/read-pdb.js
var MAX_EXPLICIT_BONDS_PER_ATOM = 16;
var SERIAL = /^\d+$/;
var ELEMENT = /^[A-Za-z]{1,2}$/;
var isLetter = (char) => char >= "A" && char <= "Z" || char >= "a" && char <= "z";
function elementOf(text, hetero, line) {
  const field = text.slice(76, 78).trim();
  if (field !== "") {
    if (!ELEMENT.test(field))
      throw inputError(line, `the element "${field}" in the columns 77 and 78 is not a symbol`);
    return normalizeSymbol(field);
  }
  const first = text.charAt(12);
  const second = text.charAt(13);
  if (isLetter(first)) {
    const two = normalizeSymbol(first + second);
    return hetero && isLetter(second) && isKnownElement(two) ? two : first.toUpperCase();
  }
  if ((first === " " || first >= "0" && first <= "9") && isLetter(second))
    return second.toUpperCase();
  throw inputError(line, `the atom name "${text.slice(12, 16)}" gives no element, and the columns 77 and 78 are blank`);
}
function readPdb(source) {
  const lines = lineReader(source);
  const atoms = [];
  const bySerial = /* @__PURE__ */ new Map();
  const pending = [];
  const warnings = [];
  const titles = [];
  let titleChars = 0;
  let models = 0;
  let pastModel = false;
  for (let text = lines.next(); text !== void 0; text = lines.next()) {
    const line = lines.line;
    const record = text.slice(0, 6).trimEnd();
    if (record === "END")
      break;
    if (record === "ATOM" || record === "HETATM") {
      if (pastModel)
        continue;
      if (text.length < 54)
        throw inputError(line, `${record === "ATOM" ? "an" : "a"} ${record} record needs 54 columns; the line has ${text.length}`);
      const location = text.charAt(16);
      if (location !== " " && location !== "A")
        continue;
      checkAtomCount(atoms.length + 1, line);
      const x = readCoordinate(text.slice(30, 38).trim(), "x", line);
      const y = readCoordinate(text.slice(38, 46).trim(), "y", line);
      const z = readCoordinate(text.slice(46, 54).trim(), "z", line);
      const element = elementOf(text, record === "HETATM", line);
      const label = text.slice(12, 16).trim();
      const residue = text.slice(17, 20).trim();
      const serial = text.slice(6, 11).trim();
      if (SERIAL.test(serial) && !bySerial.has(Number(serial)))
        bySerial.set(Number(serial), atoms.length);
      atoms.push({ element, x, y, z, ...label === "" ? {} : { label }, ...residue === "" ? {} : { residue } });
    } else if (record === "CONECT") {
      if (text.length < 11)
        throw inputError(line, `a CONECT record needs 11 columns; the line has ${text.length}`);
      const serials = [];
      for (let start = 6; start < 31; start += 5) {
        const field = text.slice(start, start + 5).trim();
        if (field === "" && start > 6)
          continue;
        if (!SERIAL.test(field))
          throw inputError(line, `the serial number "${field}" of a CONECT record is not an integer`);
        serials.push(Number(field));
      }
      for (let i = 1; i < serials.length; i++)
        pending.push([serials[0], serials[i], line]);
      if (pending.length > MAX_EXPLICIT_BONDS_PER_ATOM * MAX_ATOMS) {
        throw new RenderError("E_LIMIT", `line ${line}: the source has more than ${MAX_EXPLICIT_BONDS_PER_ATOM * MAX_ATOMS} bonds in its CONECT records`, { line });
      }
    } else if (record === "MODEL") {
      models += 1;
      if (models === 2)
        warnings.push(`line ${line}: the file has more than one model; the engine reads the first model only`);
      if (models > 1)
        pastModel = true;
    } else if (record === "ENDMDL") {
      pastModel = true;
    } else if (record === "TITLE" && titleChars < MAX_TEXT_CHARS) {
      const part = text.slice(10).trim();
      if (part !== "") {
        titles.push(part);
        titleChars += part.length + 1;
      }
    }
  }
  if (atoms.length === 0)
    throw inputError(Math.max(1, lines.line), "the source has no ATOM or HETATM record that the engine reads");
  const seen = /* @__PURE__ */ new Set();
  const explicitBonds = [];
  let unknown = false;
  for (const [from, to, line] of pending) {
    const a = bySerial.get(from);
    const b = bySerial.get(to);
    if (a === void 0 || b === void 0) {
      if (!unknown) {
        warnings.push(`line ${line}: a CONECT record names the serial number ${a === void 0 ? from : to}, which is no atom that the engine read; the engine ignores each such bond`);
      }
      unknown = true;
      continue;
    }
    if (a === b)
      continue;
    const key = Math.min(a, b) * atoms.length + Math.max(a, b);
    if (seen.has(key))
      continue;
    seen.add(key);
    explicitBonds.push([Math.min(a, b), Math.max(a, b)]);
  }
  if (explicitBonds.length > MAX_EXPLICIT_BONDS_PER_ATOM * atoms.length) {
    throw new RenderError("E_LIMIT", `the CONECT records give more than ${MAX_EXPLICIT_BONDS_PER_ATOM} bonds for each atom`);
  }
  explicitBonds.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  warnings.push(...unknownElementWarnings(atoms));
  const title = cutText(titles.join(" "));
  return { type: "pdb", ...title === "" ? {} : { title }, atoms, explicitBonds, warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/molecule/read-xyz.js
var COUNT = /^\d+$/;
var AXES = ["x", "y", "z"];
function elementOf2(field, line) {
  if (COUNT.test(field)) {
    const symbol2 = symbolOfNumber(Number(field));
    if (symbol2 === void 0)
      throw inputError(line, `the element table has no atomic number ${field}`);
    return symbol2;
  }
  const symbol = symbolOf(field);
  if (symbol === void 0)
    throw inputError(line, `"${field}" is not an element symbol or an atomic number`);
  return symbol;
}
function readXyz(source) {
  const lines = lineReader(source);
  const first = lines.next();
  if (first === void 0)
    throw inputError(1, "the source is empty; line 1 holds the atom count");
  const countText = first.trim();
  if (!COUNT.test(countText))
    throw inputError(1, `the atom count "${countText}" is not an integer`);
  const count = Number(countText);
  if (count === 0)
    throw inputError(1, "the atom count is 0; a molecule has one atom or more");
  checkAtomCount(count, 1);
  const comment = lines.next();
  if (comment === void 0)
    throw inputError(2, "the source ends before the comment line");
  const title = cutText(comment.trim());
  const atoms = [];
  while (atoms.length < count) {
    const text = lines.next();
    const line = text === void 0 ? lines.line + 1 : lines.line;
    if (text === void 0 || text.trim() === "") {
      throw inputError(line, `the atom count is ${count}, but the source has ${atoms.length} atom lines`);
    }
    const fields = text.trim().split(/\s+/);
    if (fields.length < 4)
      throw inputError(line, "an atom line needs an element and the x, y and z values");
    const element = elementOf2(fields[0], line);
    const [x, y, z] = AXES.map((axis, i) => readCoordinate(fields[i + 1], axis, line));
    atoms.push({ element, x, y, z });
  }
  const warnings = unknownElementWarnings(atoms);
  for (let rest = lines.next(); rest !== void 0; rest = lines.next()) {
    if (rest.trim() === "")
      continue;
    warnings.push(`line ${lines.line}: the source has text after the first frame; the engine reads the first frame only`);
    break;
  }
  return { type: "xyz", ...title === "" ? {} : { title }, atoms, explicitBonds: [], warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/molecule/read.js
var READERS = { xyz: readXyz, pdb: readPdb, cif: readCif };
function isMoleculeType(type) {
  return MOLECULE_TYPES.includes(type);
}
function readMolecule(type, source) {
  return READERS[type](source);
}
function readMoleculeRequest(request) {
  if (typeof request.source !== "string")
    throw new RenderError("E_INPUT", `${request.type} takes text, not bytes`);
  return readMolecule(request.type, request.source);
}

export {
  elementData,
  isMoleculeType,
  readMolecule,
  readMoleculeRequest
};
