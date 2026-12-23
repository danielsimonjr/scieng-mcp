import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError,
  isRenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/chem/source.js
var MAX_SMILES_CHARS = 4e3;
var MAX_CHEM_ATOMS = 500;
var MAX_ATOM_BONDS = 8;
var MAX_CHEM_RINGS = 32;
var ORGANIC = "BCNOPSFIbcnops*";
var BOND_SYMBOLS = "-=#$:/\\";
var BRACKET_CONTENT = /^[A-Za-z0-9@+\-:*]+$/;
var COORDINATE = /^ *[+-]?(?:\d+\.?\d*|\.\d+) *$/;
var COUNT = /^ *\d+ *$/;
var SYMBOL = /^[A-Za-z]{1,3}$/;
function codeName(code) {
  return "U+" + code.toString(16).toUpperCase().padStart(4, "0");
}
function rejectControlChars(text, what) {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 10 || code === 13)
      continue;
    if (code < 32 || code >= 127 && code <= 159) {
      throw new RenderError("E_INPUT", `the ${what} holds the control character ${codeName(code)} at position ${i + 1}`);
    }
  }
}
function checkChemGraph(atoms, bonds) {
  const degree = new Array(atoms).fill(0);
  const parent = Array.from({ length: atoms }, (_, i) => i);
  const find = (start) => {
    let root = start;
    while (parent[root] !== root)
      root = parent[root];
    let node = start;
    while (parent[node] !== root) {
      const next = parent[node];
      parent[node] = root;
      node = next;
    }
    return root;
  };
  let fragments = atoms;
  for (const [a, b] of bonds) {
    for (const atom of [a, b]) {
      degree[atom] = degree[atom] + 1;
      if (degree[atom] > MAX_ATOM_BONDS) {
        throw new RenderError("E_LIMIT", `atom ${atom + 1} of the structure has more than ${MAX_ATOM_BONDS} bonds`);
      }
    }
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) {
      parent[rootA] = rootB;
      fragments--;
    }
  }
  const rings = bonds.length - atoms + fragments;
  if (rings > MAX_CHEM_RINGS) {
    throw new RenderError("E_LIMIT", `the structure has ${rings} rings; the limit is ${MAX_CHEM_RINGS} rings`);
  }
}
function isBlank(ch) {
  return ch === " " || ch === "\r" || ch === "\n";
}
function trimBlanks(source) {
  let start = 0;
  let end = source.length;
  while (start < end && isBlank(source.charAt(start)))
    start++;
  while (end > start && isBlank(source.charAt(end - 1)))
    end--;
  return source.slice(start, end);
}
function smilesError(message, index) {
  return new RenderError("E_INPUT", `SMILES: ${message} at position ${index + 1}`);
}
function checkSmiles(source) {
  const text = trimBlanks(source);
  if (text.length > MAX_SMILES_CHARS) {
    throw new RenderError("E_LIMIT", `the SMILES text has ${text.length} characters; the limit is ${MAX_SMILES_CHARS} characters`);
  }
  rejectControlChars(text, "SMILES text");
  let atoms = 0;
  const bonds = [];
  let previous = -1;
  const branches = [];
  const open = /* @__PURE__ */ new Map();
  const addAtom = () => {
    const atom = atoms++;
    if (atoms > MAX_CHEM_ATOMS) {
      throw new RenderError("E_LIMIT", `the SMILES text has more than ${MAX_CHEM_ATOMS} atoms`);
    }
    if (previous >= 0)
      bonds.push([previous, atom]);
    previous = atom;
  };
  let i = 0;
  while (i < text.length) {
    const ch = text.charAt(i);
    if (ch === "[") {
      const end = text.indexOf("]", i);
      if (end < 0)
        throw smilesError("the bracket atom does not close", i);
      if (!BRACKET_CONTENT.test(text.slice(i + 1, end)))
        throw smilesError("the bracket atom is not valid", i);
      addAtom();
      i = end + 1;
    } else if (ch === "C" && text.charAt(i + 1) === "l" || ch === "B" && text.charAt(i + 1) === "r") {
      addAtom();
      i += 2;
    } else if (ORGANIC.includes(ch)) {
      addAtom();
      i++;
    } else if (BOND_SYMBOLS.includes(ch)) {
      i++;
    } else if (ch === ".") {
      previous = -1;
      i++;
    } else if (ch === "(") {
      if (previous < 0)
        throw smilesError("a branch has no atom before it", i);
      branches.push(previous);
      if (branches.length > MAX_NESTING)
        throw nestingError("SMILES branch");
      i++;
    } else if (ch === ")") {
      const before = branches.pop();
      if (before === void 0)
        throw smilesError("a branch closes with no open branch", i);
      previous = before;
      i++;
    } else if (ch === "%" || ch >= "0" && ch <= "9") {
      const label = ch === "%" ? text.slice(i + 1, i + 3) : ch;
      if (ch === "%" && !/^\d\d$/.test(label))
        throw smilesError("a ring bond label needs two digits after %", i);
      if (previous < 0)
        throw smilesError("a ring bond label has no atom before it", i);
      const first = open.get(label);
      if (first === void 0) {
        open.set(label, { atom: previous, index: i });
      } else {
        if (first.atom === previous)
          throw smilesError("a ring bond joins an atom to itself", i);
        open.delete(label);
        bonds.push([first.atom, previous]);
      }
      i += ch === "%" ? 3 : 1;
    } else if (ch === ">") {
      throw smilesError("a reaction is not supported", i);
    } else {
      throw smilesError(`the character ${JSON.stringify(ch)} is not SMILES`, i);
    }
  }
  if (branches.length > 0)
    throw new RenderError("E_INPUT", "SMILES: a branch does not close");
  const unclosed = open.values().next().value;
  if (unclosed !== void 0)
    throw smilesError("the ring bond label does not close", unclosed.index);
  if (atoms === 0)
    throw new RenderError("E_INPUT", "the SMILES text has no atom");
  checkChemGraph(atoms, bonds);
  return { text, atoms, bonds: bonds.length };
}
function molError(message, lineIndex, place) {
  return new RenderError("E_INPUT", `Molfile line ${lineIndex + 1}: ${message}`, place === void 0 ? {} : { line: place + lineIndex });
}
function readCount(line, start, lineIndex, what, place) {
  const field = line.slice(start, start + 3);
  if (!COUNT.test(field))
    throw molError(`${what} is not a number`, lineIndex, place);
  return Number.parseInt(field, 10);
}
function checkMolfile(source, firstLine) {
  rejectControlChars(source, "Molfile");
  const lines = source.split(/\r\n|\n|\r/);
  const counts = lines[3];
  if (counts === void 0)
    throw new RenderError("E_INPUT", "a Molfile needs a counts line on line 4");
  if (counts.includes("V3000"))
    throw molError("a V3000 Molfile is not supported", 3, firstLine);
  if (!counts.trimEnd().endsWith("V2000"))
    throw molError("the counts line does not end with V2000", 3, firstLine);
  const atoms = readCount(counts, 0, 3, "the atom count", firstLine);
  const bondCount = readCount(counts, 3, 3, "the bond count", firstLine);
  if (atoms === 0)
    throw molError("the Molfile has no atom", 3, firstLine);
  if (atoms > MAX_CHEM_ATOMS) {
    throw new RenderError("E_LIMIT", `the Molfile has ${atoms} atoms; the limit is ${MAX_CHEM_ATOMS} atoms`);
  }
  const firstBond = 4 + atoms;
  const afterBonds = firstBond + bondCount;
  if (lines.length < afterBonds) {
    throw new RenderError("E_INPUT", `the Molfile ends before its ${atoms} atom lines and ${bondCount} bond lines`);
  }
  for (let index = 4; index < firstBond; index++) {
    const line = lines[index];
    for (const start of [0, 10, 20]) {
      if (!COORDINATE.test(line.slice(start, start + 10)))
        throw molError("an atom coordinate is not a number", index, firstLine);
    }
    if (!SYMBOL.test(line.slice(31, 34).trim()))
      throw molError("the atom symbol is not one to three letters", index, firstLine);
  }
  const bonds = [];
  for (let index = firstBond; index < afterBonds; index++) {
    const line = lines[index];
    const a = readCount(line, 0, index, "the first atom of the bond", firstLine);
    const b = readCount(line, 3, index, "the second atom of the bond", firstLine);
    if (a < 1 || a > atoms || b < 1 || b > atoms)
      throw molError("the bond names an atom outside the atom block", index, firstLine);
    if (a === b)
      throw molError("the bond joins an atom to itself", index, firstLine);
    bonds.push([a - 1, b - 1]);
  }
  let end = afterBonds;
  while (end < lines.length && lines[end].trimEnd() !== "M  END")
    end++;
  if (end === lines.length)
    throw new RenderError("E_INPUT", "the Molfile has no line M  END");
  checkChemGraph(atoms, bonds);
  return { text: lines.slice(0, end + 1).join("\n") + "\n", atoms, bonds: bonds.length };
}

// node_modules/@danielsimonjr/sciengjs/dist/chem/sdf.js
var MAX_SDF_RECORDS = 1e3;
var MAX_SDF_FIELDS = 64;
var MAX_SDF_NAME_CHARS = 80;
var MAX_SDF_VALUE_CHARS = 1e3;
var MAX_SDF_GRID = 64;
var MAX_SDF_COLUMNS = 8;
function sdfError(code, lineIndex, message) {
  return new RenderError(code, `SDF line ${lineIndex + 1}: ${message}`, { line: lineIndex + 1 });
}
function isRecordEnd(line) {
  return line.trimEnd() === "$$$$";
}
function isEmpty(line) {
  return line.trim() === "";
}
function checkRecordCount(lines) {
  let count = 0;
  let open = false;
  for (const line of lines) {
    if (isRecordEnd(line)) {
      count++;
      open = false;
    } else if (!isEmpty(line)) {
      open = true;
    }
  }
  if (count + (open ? 1 : 0) > MAX_SDF_RECORDS) {
    throw new RenderError("E_LIMIT", `the SD file has more than ${MAX_SDF_RECORDS} records`);
  }
}
function fieldName(line, lineIndex) {
  const open = line.indexOf("<");
  const close = line.indexOf(">", open + 1);
  if (close <= open + 1)
    throw sdfError("E_INPUT", lineIndex, "the data header has no field name in angle brackets");
  const name = line.slice(open + 1, close);
  if (name.length > MAX_SDF_NAME_CHARS) {
    throw sdfError("E_LIMIT", lineIndex, `the field name has ${name.length} characters; the limit is ${MAX_SDF_NAME_CHARS} characters`);
  }
  return name;
}
function readSdf(source) {
  rejectControlChars(source, "SD file");
  const lines = source.split(/\r\n|\n|\r/);
  checkRecordCount(lines);
  const records = [];
  let index = 0;
  while (index < lines.length) {
    const start = index;
    const number = records.length + 1;
    let blank = true;
    while (index < lines.length && !isRecordEnd(lines[index]) && lines[index].trimEnd() !== "M  END") {
      if (!isEmpty(lines[index]))
        blank = false;
      index++;
    }
    if (index === lines.length && blank)
      break;
    if (index === lines.length || isRecordEnd(lines[index])) {
      throw sdfError("E_INPUT", start, blank ? `record ${number} holds no Molfile` : `record ${number} has no line M  END`);
    }
    const name = lines[start].trim();
    if (name.length > MAX_SDF_NAME_CHARS) {
      throw sdfError("E_LIMIT", start, `the first line of record ${number} has ${name.length} characters; the limit is ${MAX_SDF_NAME_CHARS} characters`);
    }
    const molfile = lines.slice(start, index + 1).join("\n") + "\n";
    index++;
    const fields = [];
    const names = /* @__PURE__ */ new Set();
    while (index < lines.length && !isRecordEnd(lines[index])) {
      const header = lines[index];
      if (isEmpty(header)) {
        index++;
        continue;
      }
      if (!header.startsWith(">"))
        throw sdfError("E_INPUT", index, "the line is not a data header, an empty line or $$$$");
      const field = fieldName(header, index);
      if (names.has(field))
        throw sdfError("E_INPUT", index, `record ${number} has two data fields with the name ${field}`);
      if (fields.length === MAX_SDF_FIELDS)
        throw sdfError("E_LIMIT", index, `record ${number} has more than ${MAX_SDF_FIELDS} data fields`);
      names.add(field);
      const headerIndex = index++;
      const value = [];
      let length = 0;
      while (index < lines.length && !isEmpty(lines[index]) && !isRecordEnd(lines[index])) {
        length += lines[index].length + (value.length > 0 ? 1 : 0);
        if (length > MAX_SDF_VALUE_CHARS) {
          throw sdfError("E_LIMIT", index, `the value of the field ${field} has more than ${MAX_SDF_VALUE_CHARS} characters`);
        }
        value.push(lines[index]);
        index++;
      }
      fields.push({ name: field, value: value.join("\n"), line: headerIndex + 1 });
    }
    index++;
    records.push({ number, line: start + 1, ...name === "" ? {} : { name }, molfile, fields });
  }
  if (records.length === 0)
    throw new RenderError("E_INPUT", "the SD file holds no record");
  return records;
}
function selectSdfRecord(records, number) {
  const record = records[number - 1];
  if (record === void 0) {
    throw new RenderError("E_INPUT", `the option record is ${number}; the SD file has ${records.length} ${records.length === 1 ? "record" : "records"}`);
  }
  return record;
}
function checkSdfRecord(record) {
  try {
    return checkMolfile(record.molfile, record.line);
  } catch (error) {
    if (!isRenderError(error))
      throw error;
    throw new RenderError(error.code, `SDF record ${record.number}: ${error.message}`, { line: error.line ?? record.line });
  }
}

export {
  checkSmiles,
  checkMolfile,
  MAX_SDF_RECORDS,
  MAX_SDF_FIELDS,
  MAX_SDF_NAME_CHARS,
  MAX_SDF_VALUE_CHARS,
  MAX_SDF_GRID,
  MAX_SDF_COLUMNS,
  readSdf,
  selectSdfRecord,
  checkSdfRecord
};
