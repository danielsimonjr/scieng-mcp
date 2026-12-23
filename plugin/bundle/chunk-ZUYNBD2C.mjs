import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/cdf/records.js
var MAX_FILE_RECORDS = 1e5;
var MAX_VARIABLES = 4096;
var MAX_ATTRIBUTES = 4096;
var MAX_DIMS = 10;
var MAX_INDEX_DEPTH = 8;
var MAX_ENTRY_ELEMENTS = 65536;
var TYPE_ROWS = [
  [1, "CDF_INT1", 1, "int"],
  [2, "CDF_INT2", 2, "int"],
  [4, "CDF_INT4", 4, "int"],
  [8, "CDF_INT8", 8, "int64"],
  [11, "CDF_UINT1", 1, "uint"],
  [12, "CDF_UINT2", 2, "uint"],
  [14, "CDF_UINT4", 4, "uint"],
  [21, "CDF_REAL4", 4, "float"],
  [22, "CDF_REAL8", 8, "float"],
  [31, "CDF_EPOCH", 8, "epoch"],
  [32, "CDF_EPOCH16", 16, "epoch16"],
  [33, "CDF_TIME_TT2000", 8, "tt2000"],
  [41, "CDF_BYTE", 1, "int"],
  [44, "CDF_FLOAT", 4, "float"],
  [45, "CDF_DOUBLE", 8, "float"],
  [51, "CDF_CHAR", 1, "char"],
  [52, "CDF_UCHAR", 1, "char"]
];
var CDF_TYPES = new Map(TYPE_ROWS.map(([code, name, bytes, kind]) => [code, { code, name, bytes, kind }]));
var COMPRESSIONS = { 0: "none", 1: "rle", 2: "huffman", 3: "adaptive-huffman", 5: "gzip", 16: "zstd" };
var BIG_ENDIAN = [1, 2, 5, 7, 9, 11, 12, 18];
var LITTLE_ENDIAN = [4, 6, 13, 16, 17, 19];
var VAX = [3, 14, 15, 20, 21];
var RECORD_NAMES = { 1: "CDR", 2: "GDR", 3: "rVDR", 4: "ADR", 5: "AgrEDR", 6: "VXR", 7: "VVR", 8: "zVDR", 9: "AzEDR", 10: "CCR", 11: "CPR", 12: "SPR", 13: "CVVR" };
var MIN_SIZES = { 1: 56, 2: 84, 3: 340, 4: 324, 5: 56, 6: 28, 7: 12, 8: 340, 9: 56, 11: 16, 12: 12, 13: 24 };
var CDR = 1;
var GDR = 2;
var R_VDR = 3;
var ADR = 4;
var AGR_EDR = 5;
var VXR = 6;
var VVR = 7;
var Z_VDR = 8;
var AZ_EDR = 9;
var CPR = 11;
var SPR = 12;
var CVVR = 13;
function input(message) {
  return new RenderError("E_INPUT", message);
}
function limit(message) {
  return new RenderError("E_LIMIT", message);
}
function unsupported(message) {
  return new RenderError("E_UNSUPPORTED", message);
}
function namesOf(types) {
  const names = types.map((type) => RECORD_NAMES[type]);
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;
}
var CONTROL_PATTERN = /[\u0000-\u001f\u007f-\u009f]/;
function readCdf(bytes) {
  const total = bytes.byteLength;
  if (total < 8)
    throw input(`a CDF file has 8 bytes or more; the source has ${total}`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, total);
  const magic = view.getUint32(0);
  const second = view.getUint32(4);
  if (magic === 3455213570 || magic === 65535)
    throw unsupported("the file is a CDF file of version 2; the reader reads version 3");
  if (magic === 3455254529 && second === 3435921409)
    throw unsupported("the file has compression of the whole file; the reader reads a file with no such compression");
  if (magic !== 3455254529 || second !== 65535) {
    const hex = (value) => value.toString(16).padStart(8, "0");
    throw input(`the source is not a CDF file: it starts with ${hex(magic)} ${hex(second)}`);
  }
  const seen = /* @__PURE__ */ new Set();
  const warnings = [];
  const open = (offset2, types, from2) => {
    if (offset2 + 12 > total)
      throw input(`${from2}: the offset ${offset2} is outside the source of ${total} bytes`);
    if (seen.has(offset2))
      throw input(`${from2}: the record at offset ${offset2} comes a second time; the file has a loop of records`);
    if (seen.size >= MAX_FILE_RECORDS)
      throw limit(`the file has more than ${MAX_FILE_RECORDS} records`);
    seen.add(offset2);
    const type = view.getInt32(offset2 + 8);
    if (!types.includes(type)) {
      const name = RECORD_NAMES[type];
      throw input(`${from2}: the record at offset ${offset2} has the type ${type}${name === void 0 ? "" : ` (${name})`}; the reader needs ${namesOf(types)}`);
    }
    const size = view.getBigInt64(offset2);
    const min = MIN_SIZES[type];
    if (size < BigInt(min))
      throw input(`the ${RECORD_NAMES[type]} record at offset ${offset2} has the size ${size}; the smallest size is ${min}`);
    if (size > BigInt(total - offset2))
      throw input(`the ${RECORD_NAMES[type]} record at offset ${offset2} has the size ${size}; the source has ${total} bytes`);
    return { at: offset2, size: Number(size), type };
  };
  const need = (record, count) => {
    if (count > record.size)
      throw input(`the ${RECORD_NAMES[record.type]} record at offset ${record.at} has the size ${record.size}; its fields need ${count} bytes`);
  };
  const offsetAt = (at, from2) => {
    const value = view.getBigInt64(at);
    if (value !== 0n && !(value >= 8n && value + 12n <= BigInt(total)))
      throw input(`${from2}: the offset ${value} is outside the source of ${total} bytes`);
    return Number(value);
  };
  const nameAt = (at, owner) => {
    let end = at;
    while (end < at + 256 && bytes[end] !== 0)
      end += 1;
    const name = new TextDecoder().decode(bytes.subarray(at, end));
    if (name === "")
      throw input(`${owner} has a name with no character`);
    if (CONTROL_PATTERN.test(name))
      throw input(`${owner} has a name with a control character`);
    return name;
  };
  const cdr = open(8, [CDR], "the file start");
  const version = view.getInt32(cdr.at + 20);
  if (version !== 3)
    throw unsupported(`the CDR gives the version ${version}; the reader reads version 3`);
  const encoding = view.getInt32(cdr.at + 28);
  const flags = view.getInt32(cdr.at + 32);
  if ((flags & 2) === 0)
    throw unsupported("the file is a part of a multi-file CDF; the reader reads a CDF in one file");
  if (VAX.includes(encoding))
    throw unsupported(`the encoding ${encoding} uses the VAX number format`);
  const littleEndian = LITTLE_ENDIAN.includes(encoding);
  if (!littleEndian && !BIG_ENDIAN.includes(encoding))
    throw input(`the CDR gives the unknown encoding ${encoding}`);
  if ((flags & 4) !== 0)
    warnings.push("the file has a checksum; the reader does not check it");
  const gdr = open(offsetAt(cdr.at + 12, "the CDR"), [GDR], "the CDR");
  const rCount = view.getInt32(gdr.at + 44);
  const attributeCount = view.getInt32(gdr.at + 48);
  const rDimCount = view.getInt32(gdr.at + 56);
  const zCount = view.getInt32(gdr.at + 60);
  if (rCount < 0)
    throw input(`the GDR gives the count ${rCount} of rVariables`);
  if (attributeCount < 0)
    throw input(`the GDR gives the count ${attributeCount} of attributes`);
  if (zCount < 0)
    throw input(`the GDR gives the count ${zCount} of zVariables`);
  if (rCount > MAX_VARIABLES)
    throw limit(`the GDR gives ${rCount} rVariables; the limit is ${MAX_VARIABLES} variables`);
  if (zCount > MAX_VARIABLES)
    throw limit(`the GDR gives ${zCount} zVariables; the limit is ${MAX_VARIABLES} variables`);
  if (rCount + zCount > MAX_VARIABLES)
    throw limit(`the GDR gives ${rCount + zCount} variables; the limit is ${MAX_VARIABLES} variables`);
  if (attributeCount > MAX_ATTRIBUTES)
    throw limit(`the GDR gives ${attributeCount} attributes; the limit is ${MAX_ATTRIBUTES}`);
  const dimsAt = (record, count, sizesAt, owner) => {
    if (count < 0)
      throw input(`${owner} gives the dimension count ${count}`);
    if (count > MAX_DIMS)
      throw limit(`${owner} gives ${count} dimensions; the limit is ${MAX_DIMS}`);
    need(record, sizesAt - record.at + 4 * count);
    const sizes = [];
    for (let k = 0; k < count; k++) {
      const size = view.getInt32(sizesAt + 4 * k);
      if (size < 1)
        throw input(`${owner} gives the dimension size ${size}`);
      sizes.push(size);
    }
    return sizes;
  };
  const rDims = dimsAt(gdr, rDimCount, gdr.at + 84, "the GDR");
  const readIndex = (head, depth, variable, from2) => {
    if (depth > MAX_INDEX_DEPTH)
      throw limit(`the index of the variable ${variable.name} has more than ${MAX_INDEX_DEPTH} levels`);
    let offset2 = head;
    while (offset2 !== 0) {
      const vxr = open(offset2, [VXR], from2);
      const owner = `${from2}: the VXR at offset ${vxr.at}`;
      const entries = view.getInt32(vxr.at + 20);
      const used = view.getInt32(vxr.at + 24);
      if (entries < 0)
        throw input(`${owner} gives the entry count ${entries}`);
      need(vxr, 28 + 16 * entries);
      if (used < 0 || used > entries)
        throw input(`${owner} gives ${used} used entries of ${entries}`);
      for (let k = 0; k < used; k++) {
        const first = view.getInt32(vxr.at + 28 + 4 * k);
        const last = view.getInt32(vxr.at + 28 + 4 * entries + 4 * k);
        if (first < 0 || first > last || last >= variable.records) {
          throw input(`${owner} gives the records ${first} to ${last}; the variable has the records 0 to ${variable.records - 1}`);
        }
        const target = offsetAt(vxr.at + 28 + 8 * entries + 8 * k, from2);
        const record = open(target, [VXR, VVR, CVVR], from2);
        if (record.type === VXR) {
          seen.delete(target);
          readIndex(target, depth + 1, variable, from2);
        } else if (record.type === VVR) {
          variable.segments.push({ first, last, offset: record.at + 12, bytes: record.size - 12, compressed: false });
        } else {
          const room = record.size - 24;
          const packed = view.getBigInt64(record.at + 16);
          if (packed < 0n || packed > BigInt(room))
            throw input(`the CVVR at offset ${record.at} gives the compressed size ${packed}; the record has room for ${room} bytes`);
          variable.segments.push({ first, last, offset: record.at + 24, bytes: Number(packed), compressed: true });
        }
      }
      offset2 = offsetAt(vxr.at + 12, from2);
    }
  };
  const variables = [];
  const names = /* @__PURE__ */ new Set();
  const readVariables = (head, kind, count) => {
    const type = kind === "r" ? R_VDR : Z_VDR;
    const numbers = /* @__PURE__ */ new Set();
    let offset2 = head;
    let from2 = "the GDR";
    while (offset2 !== 0) {
      const vdr = open(offset2, [type], from2);
      const owner = `the ${kind}VDR at offset ${vdr.at}`;
      if (numbers.size >= count)
        throw input(`the list of the ${kind}VDR records has more than ${count} record(s), the count of the GDR`);
      const dataType = CDF_TYPES.get(view.getInt32(vdr.at + 20));
      if (dataType === void 0)
        throw input(`${owner} gives the unknown data type ${view.getInt32(vdr.at + 20)}`);
      const maxRecord = view.getInt32(vdr.at + 24);
      if (maxRecord < -1)
        throw input(`${owner} gives the last record ${maxRecord}`);
      const variableFlags = view.getInt32(vdr.at + 44);
      const elements = view.getInt32(vdr.at + 64);
      if (elements < 1)
        throw input(`${owner} gives the element count ${elements}`);
      const number = view.getInt32(vdr.at + 68);
      if (number < 0)
        throw input(`${owner} gives the variable number ${number}`);
      if (numbers.has(number))
        throw input(`${owner} gives the variable number ${number} a second time`);
      numbers.add(number);
      const name = nameAt(vdr.at + 84, owner);
      if (names.has(name))
        throw input(`${owner} gives the name ${name}, which another variable has`);
      names.add(name);
      let dims = rDims;
      let varysAt = vdr.at + 340;
      if (kind === "z") {
        need(vdr, 344);
        dims = dimsAt(vdr, view.getInt32(vdr.at + 340), vdr.at + 344, owner);
        varysAt = vdr.at + 344 + 4 * dims.length;
      }
      need(vdr, varysAt - vdr.at + 4 * dims.length);
      const variable = {
        name,
        kind,
        number,
        type: dataType,
        elements,
        dims: [...dims],
        dimVarys: dims.map((_size, k) => view.getInt32(varysAt + 4 * k) !== 0),
        records: maxRecord + 1,
        recordVariance: (variableFlags & 1) !== 0,
        compression: "none",
        sparse: view.getInt32(vdr.at + 48) !== 0,
        segments: [],
        attributes: []
      };
      const here = `the variable ${name}`;
      if ((variableFlags & 4) !== 0) {
        const cpr = open(offsetAt(vdr.at + 72, here), [CPR], here);
        variable.compression = COMPRESSIONS[view.getInt32(cpr.at + 12)] ?? "unknown";
      } else if (variable.sparse && view.getBigInt64(vdr.at + 72) > 0n) {
        open(offsetAt(vdr.at + 72, here), [SPR], here);
      }
      readIndex(offsetAt(vdr.at + 28, here), 1, variable, `the index of the variable ${name}`);
      variables.push(variable);
      from2 = owner;
      offset2 = offsetAt(vdr.at + 12, owner);
    }
    if (numbers.size < count)
      throw input(`the list of the ${kind}VDR records has ${numbers.size} record(s); the GDR gives the count ${count}`);
  };
  readVariables(offsetAt(gdr.at + 12, "the GDR"), "r", rCount);
  readVariables(offsetAt(gdr.at + 20, "the GDR"), "z", zCount);
  const valueAt = (type, at, count) => {
    if (type.kind === "char") {
      let end = at + count;
      while (end > at && bytes[end - 1] === 0)
        end -= 1;
      return new TextDecoder().decode(bytes.subarray(at, end));
    }
    const shown = (value) => Number.isFinite(value) ? value : String(value);
    const out = [];
    for (let k = 0; k < count; k++) {
      const p = at + k * type.bytes;
      if (type.kind === "int64" || type.kind === "tt2000")
        out.push(view.getBigInt64(p, littleEndian).toString());
      else if (type.kind === "epoch16")
        out.push(shown(view.getFloat64(p, littleEndian)), shown(view.getFloat64(p + 8, littleEndian)));
      else if (type.kind === "float" || type.kind === "epoch")
        out.push(shown(type.bytes === 4 ? view.getFloat32(p, littleEndian) : view.getFloat64(p, littleEndian)));
      else if (type.bytes === 1)
        out.push(type.kind === "int" ? view.getInt8(p) : view.getUint8(p));
      else if (type.bytes === 2)
        out.push(type.kind === "int" ? view.getInt16(p, littleEndian) : view.getUint16(p, littleEndian));
      else
        out.push(type.kind === "int" ? view.getInt32(p, littleEndian) : view.getUint32(p, littleEndian));
    }
    return out;
  };
  const readEntries = (head, type, name) => {
    const from2 = `the attribute ${name}`;
    const entries = [];
    let offset2 = head;
    while (offset2 !== 0) {
      const aedr = open(offset2, [type], from2);
      const dataType = CDF_TYPES.get(view.getInt32(aedr.at + 24));
      if (dataType === void 0)
        throw input(`an entry of ${from2} gives the unknown data type ${view.getInt32(aedr.at + 24)}`);
      const elements = view.getInt32(aedr.at + 32);
      if (elements < 1)
        throw input(`an entry of ${from2} gives the element count ${elements}`);
      if (elements > MAX_ENTRY_ELEMENTS)
        throw limit(`an entry of ${from2} has ${elements} elements; the limit is ${MAX_ENTRY_ELEMENTS}`);
      need(aedr, 56 + elements * dataType.bytes);
      entries.push({ entry: view.getInt32(aedr.at + 28), type: dataType.name, value: valueAt(dataType, aedr.at + 56, elements) });
      offset2 = offsetAt(aedr.at + 12, from2);
    }
    return entries;
  };
  const attributes = [];
  const byNumber = { r: /* @__PURE__ */ new Map(), z: /* @__PURE__ */ new Map() };
  for (const variable of variables)
    byNumber[variable.kind].set(variable.number, variable);
  let strays = 0;
  let firstStray = "";
  let walked = 0;
  let offset = offsetAt(gdr.at + 28, "the GDR");
  let from = "the GDR";
  while (offset !== 0) {
    const adr = open(offset, [ADR], from);
    const owner = `the ADR at offset ${adr.at}`;
    if (walked >= attributeCount)
      throw input(`the list of the ADR records has more than ${attributeCount} record(s), the count of the GDR`);
    walked += 1;
    const scope = view.getInt32(adr.at + 28);
    if (scope < 1 || scope > 4)
      throw input(`${owner} gives the unknown scope ${scope}`);
    const name = nameAt(adr.at + 68, owner);
    const lists = { r: readEntries(offsetAt(adr.at + 20, `the attribute ${name}`), AGR_EDR, name), z: readEntries(offsetAt(adr.at + 48, `the attribute ${name}`), AZ_EDR, name) };
    if (scope === 1 || scope === 3) {
      attributes.push({ name, entries: [...lists.r, ...lists.z] });
    } else {
      for (const kind of ["r", "z"]) {
        for (const entry of lists[kind]) {
          const variable = byNumber[kind].get(entry.entry);
          if (variable !== void 0) {
            variable.attributes.push({ name, type: entry.type, value: entry.value });
            continue;
          }
          if (strays === 0)
            firstStray = `an entry of the attribute ${name} for the ${kind}Variable ${entry.entry}`;
          strays += 1;
        }
      }
    }
    from = owner;
    offset = offsetAt(adr.at + 12, owner);
  }
  if (walked < attributeCount)
    throw input(`the list of the ADR records has ${walked} record(s); the GDR gives the count ${attributeCount}`);
  if (strays > 0)
    warnings.push(`${strays} entries of variable attributes name a variable that the file does not have; the first is ${firstStray}`);
  return { version, release: view.getInt32(cdr.at + 24), increment: view.getInt32(cdr.at + 44), littleEndian, rowMajority: (flags & 1) !== 0, attributes, variables, warnings };
}

export {
  MAX_FILE_RECORDS,
  MAX_VARIABLES,
  MAX_ATTRIBUTES,
  MAX_DIMS,
  MAX_INDEX_DEPTH,
  MAX_ENTRY_ELEMENTS,
  CDF_TYPES,
  readCdf
};
