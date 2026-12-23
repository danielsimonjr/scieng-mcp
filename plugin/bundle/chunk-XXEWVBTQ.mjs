import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readUsda
} from "./chunk-DTHFLPJE.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/unzip.js
import { inflateRawSync } from "node:zlib";

// node_modules/@danielsimonjr/sciengjs/dist/mesh/zip.js
var DOS_DATE = 33;
var ZIP_VERSION = 20;
var LOCAL_BYTES = 30;
var CENTRAL_BYTES = 46;
var END_BYTES = 22;
var PADDING_ID = 6534;
var EXTRA_HEADER_BYTES = 4;
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++)
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(data) {
  let crc = 4294967295;
  for (const byte of data)
    crc = CRC_TABLE[(crc ^ byte) & 255] ^ crc >>> 8;
  return (crc ^ 4294967295) >>> 0;
}
function paddingLength(at, nameLength, align) {
  const gap = (align - (at + LOCAL_BYTES + nameLength) % align) % align;
  return gap === 0 || gap >= EXTRA_HEADER_BYTES ? gap : gap + align;
}
function writeStoredZip(entries, align = 1) {
  const encoder = new TextEncoder();
  const plan = [];
  let localSize = 0;
  let centralSize = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const extra = paddingLength(localSize, name.length, align);
    plan.push({ name, data: entry.data, offset: localSize, extra });
    localSize += LOCAL_BYTES + name.length + extra + entry.data.length;
    centralSize += CENTRAL_BYTES + name.length;
  }
  const bytes = new Uint8Array(localSize + centralSize + END_BYTES);
  const view = new DataView(bytes.buffer);
  const crcs = [];
  for (const { name, data, offset: at2, extra } of plan) {
    const crc = crc32(data);
    crcs.push(crc);
    view.setUint32(at2, 67324752, true);
    view.setUint16(at2 + 4, ZIP_VERSION, true);
    view.setUint16(at2 + 12, DOS_DATE, true);
    view.setUint32(at2 + 14, crc, true);
    view.setUint32(at2 + 18, data.length, true);
    view.setUint32(at2 + 22, data.length, true);
    view.setUint16(at2 + 26, name.length, true);
    view.setUint16(at2 + 28, extra, true);
    bytes.set(name, at2 + LOCAL_BYTES);
    if (extra > 0) {
      view.setUint16(at2 + LOCAL_BYTES + name.length, PADDING_ID, true);
      view.setUint16(at2 + LOCAL_BYTES + name.length + 2, extra - EXTRA_HEADER_BYTES, true);
    }
    bytes.set(data, at2 + LOCAL_BYTES + name.length + extra);
  }
  let at = localSize;
  for (const [n, { name, data, offset }] of plan.entries()) {
    view.setUint32(at, 33639248, true);
    view.setUint16(at + 4, ZIP_VERSION, true);
    view.setUint16(at + 6, ZIP_VERSION, true);
    view.setUint16(at + 14, DOS_DATE, true);
    view.setUint32(at + 16, crcs[n], true);
    view.setUint32(at + 20, data.length, true);
    view.setUint32(at + 24, data.length, true);
    view.setUint16(at + 28, name.length, true);
    view.setUint32(at + 42, offset, true);
    bytes.set(name, at + CENTRAL_BYTES);
    at += CENTRAL_BYTES + name.length;
  }
  view.setUint32(at, 101010256, true);
  view.setUint16(at + 8, plan.length, true);
  view.setUint16(at + 10, plan.length, true);
  view.setUint32(at + 12, centralSize, true);
  view.setUint32(at + 16, localSize, true);
  return bytes;
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/unzip.js
var ZIP_LIMITS = { maxEntries: 1024, maxNameBytes: 512, maxTotalBytes: 1073741824 };
var LOCAL_SIGNATURE = 67324752;
var CENTRAL_SIGNATURE = 33639248;
var END_SIGNATURE = 101010256;
var ZIP64_LOCATOR_SIGNATURE = 117853008;
var DESCRIPTOR_SIGNATURE = 134695760;
var LOCAL_BYTES2 = 30;
var CENTRAL_BYTES2 = 46;
var END_BYTES2 = 22;
var ZIP64_LOCATOR_BYTES = 20;
var MAX_COMMENT_BYTES = 65535;
var DESCRIPTOR_BYTES = 12;
var MARK16 = 65535;
var MARK32 = 4294967295;
var ENCRYPTED_FLAGS = 8257;
var DESCRIPTOR_FLAG = 8;
var ZIP64_EXTRA_ID = 1;
var EXTRA_HEADER_BYTES2 = 4;
var MAX_SHOWN = 64;
function shown(name) {
  return JSON.stringify(name.length > MAX_SHOWN ? `${name.slice(0, MAX_SHOWN)}...` : name);
}
var input = (message) => new RenderError("E_INPUT", message);
var zip64 = () => new RenderError("E_UNSUPPORTED", "the ZIP archive uses ZIP64; the reader reads no ZIP64 archive");
var encrypted = (name) => new RenderError("E_UNSUPPORTED", `the entry ${shown(name)} of the ZIP archive is encrypted; the reader reads no encrypted entry`);
function nameFault(name) {
  if (/[\u0000-\u001f\u007f]/.test(name))
    return "has a control character";
  if (name.includes("\\"))
    return "has a backslash";
  if (name.startsWith("/"))
    return "starts with a slash";
  if (/^[A-Za-z]:/.test(name))
    return "starts with a drive letter";
  if (name.split("/").includes(".."))
    return "has a .. segment";
  return void 0;
}
function findEndRecord(view) {
  const length = view.byteLength;
  const lowest = Math.max(0, length - END_BYTES2 - MAX_COMMENT_BYTES);
  for (let at = length - END_BYTES2; at >= lowest; at--) {
    if (view.getUint32(at, true) === END_SIGNATURE && at + END_BYTES2 + view.getUint16(at + 20, true) === length)
      return at;
  }
  throw input(`the ZIP archive has no end record in its last ${END_BYTES2 + MAX_COMMENT_BYTES} bytes`);
}
function hasZip64Field(view, from, to) {
  let at = from;
  while (at + EXTRA_HEADER_BYTES2 <= to) {
    if (view.getUint16(at, true) === ZIP64_EXTRA_ID)
      return true;
    at += EXTRA_HEADER_BYTES2 + view.getUint16(at + 2, true);
  }
  return false;
}
function sameBytes(bytes, at, name) {
  for (let k = 0; k < name.length; k++)
    if (bytes[at + k] !== name[k])
      return false;
  return true;
}
function checkLocal(bytes, view, entry, nameBytes, directoryOffset) {
  const { name, offset: at } = entry;
  const label = `the entry ${shown(name)} of the ZIP archive`;
  if (at + LOCAL_BYTES2 > directoryOffset || view.getUint32(at, true) !== LOCAL_SIGNATURE)
    throw input(`${label} has no local header at the offset ${at}`);
  const flags = view.getUint16(at + 6, true);
  const method = view.getUint16(at + 8, true);
  const crc = view.getUint32(at + 14, true);
  const compressedSize = view.getUint32(at + 18, true);
  const size = view.getUint32(at + 22, true);
  const nameLength = view.getUint16(at + 26, true);
  const extraLength = view.getUint16(at + 28, true);
  if (nameLength !== nameBytes.length || !sameBytes(bytes, at + LOCAL_BYTES2, nameBytes))
    throw input(`the local header of ${label} has another name`);
  const descriptor = (entry.flags & DESCRIPTOR_FLAG) !== 0;
  const agrees = (local, central) => local === central || descriptor && local === 0;
  if (flags !== entry.flags || method !== entry.method || !agrees(crc, entry.crc) || !agrees(compressedSize, entry.compressedSize) || !agrees(size, entry.size)) {
    throw input(`the local header of ${label} does not agree with the central directory`);
  }
  const start = at + LOCAL_BYTES2 + nameLength + extraLength;
  const stop = start + entry.compressedSize;
  if (stop > directoryOffset)
    throw input(`the data of ${label} is outside the data of the archive`);
  entry.dataOffset = start;
  if (!descriptor)
    return stop;
  if (stop + DESCRIPTOR_BYTES > directoryOffset)
    throw input(`the data descriptor of ${label} is outside the data of the archive`);
  const holds = (from) => from + DESCRIPTOR_BYTES <= directoryOffset && view.getUint32(from, true) === entry.crc && view.getUint32(from + 4, true) === entry.compressedSize && view.getUint32(from + 8, true) === entry.size;
  if (view.getUint32(stop, true) === DESCRIPTOR_SIGNATURE && holds(stop + 4))
    return stop + 4 + DESCRIPTOR_BYTES;
  if (holds(stop))
    return stop + DESCRIPTOR_BYTES;
  throw input(`the data descriptor of ${label} does not agree with the central directory`);
}
function readZipDirectory(bytes, limits = ZIP_LIMITS) {
  const length = bytes.byteLength;
  if (length < END_BYTES2)
    throw input(`the ZIP archive has ${length} bytes; an archive has ${END_BYTES2} bytes or more`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, length);
  const end = findEndRecord(view);
  if (end >= ZIP64_LOCATOR_BYTES && view.getUint32(end - ZIP64_LOCATOR_BYTES, true) === ZIP64_LOCATOR_SIGNATURE)
    throw zip64();
  const disk = view.getUint16(end + 4, true);
  const directoryDisk = view.getUint16(end + 6, true);
  const here = view.getUint16(end + 8, true);
  const count = view.getUint16(end + 10, true);
  const directorySize = view.getUint32(end + 12, true);
  const directoryOffset = view.getUint32(end + 16, true);
  if (disk === MARK16 || directoryDisk === MARK16 || here === MARK16 || count === MARK16 || directorySize === MARK32 || directoryOffset === MARK32)
    throw zip64();
  const disks = () => new RenderError("E_UNSUPPORTED", "the ZIP archive has more than one disk; the reader reads one file only");
  if (disk !== 0 || directoryDisk !== 0 || here !== count)
    throw disks();
  if (count > limits.maxEntries)
    throw new RenderError("E_LIMIT", `the ZIP archive has ${count} entries; the limit is ${limits.maxEntries}`);
  if (count === 0)
    throw input("the ZIP archive has no entry");
  const directoryEnd = directoryOffset + directorySize;
  if (directoryEnd !== end) {
    throw input(`the central directory of the ZIP archive (${directorySize} bytes at the offset ${directoryOffset}) does not end at the end record at the offset ${end}`);
  }
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const entries = /* @__PURE__ */ new Map();
  let total = 0;
  let freeFrom = 0;
  let at = directoryOffset;
  for (let n = 1; n <= count; n++) {
    if (at + CENTRAL_BYTES2 > directoryEnd)
      throw input(`the central directory of the ZIP archive ends before its entry ${n}`);
    if (view.getUint32(at, true) !== CENTRAL_SIGNATURE)
      throw input(`the entry ${n} of the central directory of the ZIP archive has no central header`);
    const flags = view.getUint16(at + 8, true);
    const method = view.getUint16(at + 10, true);
    const crc = view.getUint32(at + 16, true);
    const compressedSize = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const entryDisk = view.getUint16(at + 34, true);
    const offset = view.getUint32(at + 42, true);
    if (nameLength === 0)
      throw input(`the entry ${n} of the ZIP archive has no name`);
    if (nameLength > limits.maxNameBytes) {
      throw new RenderError("E_LIMIT", `the name of the entry ${n} of the ZIP archive has ${nameLength} bytes; the limit is ${limits.maxNameBytes}`);
    }
    const nameStart = at + CENTRAL_BYTES2;
    const next = nameStart + nameLength + extraLength + commentLength;
    if (next > directoryEnd)
      throw input(`the central directory of the ZIP archive ends before the name of its entry ${n}`);
    const nameBytes = bytes.subarray(nameStart, nameStart + nameLength);
    let name;
    try {
      name = decoder.decode(nameBytes);
    } catch {
      throw input(`the name of the entry ${n} of the ZIP archive is not UTF-8 text`);
    }
    const fault = nameFault(name);
    if (fault !== void 0)
      throw input(`the entry name ${shown(name)} of the ZIP archive ${fault}`);
    if ((flags & ENCRYPTED_FLAGS) !== 0)
      throw encrypted(name);
    if (compressedSize === MARK32 || size === MARK32 || offset === MARK32 || entryDisk === MARK16)
      throw zip64();
    if (hasZip64Field(view, nameStart + nameLength, nameStart + nameLength + extraLength))
      throw zip64();
    if (entryDisk !== 0)
      throw disks();
    if (method !== 0 && method !== 8) {
      throw new RenderError("E_UNSUPPORTED", `the entry ${shown(name)} of the ZIP archive has the compression method ${method}; the reader reads stored and deflated entries only`);
    }
    if (method === 0 && compressedSize !== size) {
      throw input(`the stored entry ${shown(name)} of the ZIP archive has ${compressedSize} bytes of data and the declared size ${size}`);
    }
    if (entries.has(name))
      throw input(`the ZIP archive has two entries with the name ${shown(name)}`);
    if (offset < freeFrom)
      throw input(`the entry ${shown(name)} of the ZIP archive starts at the offset ${offset}, before the end of the entry before it at the offset ${freeFrom}`);
    total += size;
    if (total > limits.maxTotalBytes) {
      throw new RenderError("E_LIMIT", `the entries of the ZIP archive expand to more than ${limits.maxTotalBytes} bytes; the limit is ${limits.maxTotalBytes}`);
    }
    const entry = { name, method, flags, crc, compressedSize, size, offset, dataOffset: 0 };
    freeFrom = checkLocal(bytes, view, entry, nameBytes, directoryOffset);
    entries.set(name, entry);
    at = next;
  }
  if (at !== directoryEnd)
    throw input(`the central directory of the ZIP archive has ${directoryEnd - at} bytes after its last entry`);
  return { entries, directoryOffset };
}
function readZipEntry(bytes, directory, name, maxBytes) {
  const entry = directory.entries.get(name);
  if (entry === void 0)
    throw input(`the ZIP archive has no entry ${shown(name)}`);
  const label = `the entry ${shown(name)} of the ZIP archive`;
  if (entry.size > maxBytes)
    throw new RenderError("E_LIMIT", `${label} expands to ${entry.size} bytes; the limit is ${maxBytes}`);
  const data = bytes.subarray(entry.dataOffset, entry.dataOffset + entry.compressedSize);
  let out = data;
  if (entry.method === 8) {
    try {
      out = inflateRawSync(data, { maxOutputLength: Math.max(1, entry.size) });
    } catch (error) {
      if (error.code === "ERR_BUFFER_TOO_LARGE") {
        throw input(`the deflated entry ${shown(name)} of the ZIP archive expands to more than its declared size of ${entry.size} bytes`);
      }
      throw input(`the deflate data of ${label} is damaged`);
    }
  }
  if (out.length !== entry.size)
    throw input(`${label} has ${out.length} bytes; the central directory gives ${entry.size}`);
  const found = crc32(out);
  if (found !== entry.crc) {
    const hex = (value) => value.toString(16).padStart(8, "0");
    throw input(`the data of ${label} has the CRC-32 ${hex(found)}; the central directory gives ${hex(entry.crc)}`);
  }
  return out;
}

// node_modules/@danielsimonjr/sciengjs/dist/mesh/usdz-read.js
var USDC_MAGIC = "PXR-USDC";
var input2 = (message) => new RenderError("E_INPUT", `the usdz file ${message}`);
var unsupported = (message) => new RenderError("E_UNSUPPORTED", `the usdz file ${message}`);
function startsWith(data, text) {
  for (let i = 0; i < text.length; i++)
    if (data[i] !== text.charCodeAt(i))
      return false;
  return true;
}
function readUsdzEntries(bytes) {
  const directory = readZipDirectory(bytes);
  const entries = [];
  for (const { name, method, flags, crc, size, dataOffset } of directory.entries.values()) {
    const entry = `the entry ${shown(name)}`;
    if (name.includes(":"))
      throw input2(`has the entry name ${shown(name)}; an entry name of a package has no colon`);
    if ((flags & DESCRIPTOR_FLAG) !== 0)
      throw unsupported(`has ${entry} with a data descriptor`);
    if (method !== 0)
      throw unsupported(`has ${entry} with the compression method ${method}; a USD package holds stored entries only`);
    entries.push({ name, data: bytes.subarray(dataOffset, dataOffset + size), crc });
  }
  return entries;
}
function readUsdzLayer(bytes) {
  const entries = readUsdzEntries(bytes);
  const first = entries[0];
  const entry = `the first entry ${shown(first.name)}`;
  const lower = first.name.toLowerCase();
  const { data } = first;
  const binary = unsupported(`has ${entry}, which is a usdc file; the reader does not read the binary form of USD`);
  if (lower.endsWith(".usdc") || startsWith(data, USDC_MAGIC))
    throw binary;
  if (!lower.endsWith(".usda") && !lower.endsWith(".usd"))
    throw input2(`has ${entry}, which is not a USD file; the first entry must be a usda file`);
  const found = crc32(data);
  if (found !== first.crc) {
    throw input2(`has ${entry} with the CRC-32 ${found.toString(16).padStart(8, "0")}, but the directory gives ${first.crc.toString(16).padStart(8, "0")}`);
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data);
  } catch {
    throw input2(`has ${entry} with text that is not valid UTF-8`);
  }
  return { name: first.name, text: text.charCodeAt(0) === 65279 ? text.slice(1) : text, others: entries.length - 1 };
}
function readUsdz(bytes, maxFacets, maxTokens) {
  const layer = readUsdzLayer(bytes);
  const { meshes, warnings } = readUsda(layer.text, maxFacets, maxTokens);
  if (layer.others > 0) {
    warnings.push(`the package holds ${layer.others === 1 ? "1 other entry" : `${layer.others} other entries`}; the reader reads the first entry only`);
  }
  return { meshes, warnings };
}

export {
  writeStoredZip,
  ZIP_LIMITS,
  readZipDirectory,
  readZipEntry,
  readUsdzEntries,
  readUsdzLayer,
  readUsdz
};
