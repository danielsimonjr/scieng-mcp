import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_DOCUMENT_WARNINGS
} from "./chunk-4RXHFECK.mjs";
import {
  count
} from "./chunk-CW455UDL.mjs";
import {
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError,
  isRenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/ipynb/ansi.js
var BEL = 7;
var TAB = 9;
var LF = 10;
var CR = 13;
var ESC = 27;
var C1_CSI = 155;
var C1_ST = 156;
var STRING_STARTS = [93, 80, 88, 94, 95];
function controlEnd(text, from) {
  let at = from;
  while (text.charCodeAt(at) >= 48 && text.charCodeAt(at) <= 63)
    at += 1;
  while (text.charCodeAt(at) >= 32 && text.charCodeAt(at) <= 47)
    at += 1;
  const final = text.charCodeAt(at);
  count(at - from + 1);
  return final >= 64 && final <= 126 ? at : at - 1;
}
function stringEnd(text, from) {
  let at = from;
  for (; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    if (code === BEL || code === C1_ST)
      break;
    if (code === ESC && text.charCodeAt(at + 1) === 92) {
      at += 1;
      break;
    }
    if (code === LF) {
      at -= 1;
      break;
    }
  }
  count(at - from + 1);
  return Math.min(at, text.length - 1);
}
function escapeEnd(text, at) {
  const next = text.charCodeAt(at + 1);
  if (next === 91 || STRING_STARTS.includes(next)) {
    count(1);
    return next === 91 ? controlEnd(text, at + 2) : stringEnd(text, at + 2);
  }
  let end = at + 1;
  while (text.charCodeAt(end) >= 32 && text.charCodeAt(end) <= 47)
    end += 1;
  const final = text.charCodeAt(end);
  count(end - at);
  return final >= 48 && final <= 126 ? end : end - 1;
}
function stripAnsi(text) {
  let out = "";
  let line = "";
  let from = 0;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    count(1);
    if (code >= 32 && code < 127)
      continue;
    if (code === TAB || code > C1_ST + 3)
      continue;
    line += text.slice(from, at);
    if (code === LF) {
      out += `${line}
`;
      line = "";
    } else if (code === CR) {
      const next = text.charCodeAt(at + 1);
      if (next !== LF && at + 1 < text.length)
        line = "";
    } else if (code === ESC) {
      at = escapeEnd(text, at);
    } else if (code === C1_CSI) {
      at = controlEnd(text, at + 1);
    }
    from = at + 1;
  }
  return out + line + text.slice(from);
}

// node_modules/@danielsimonjr/sciengjs/dist/ipynb/image.js
var MAX_IMAGE_BYTES = 4194304;
var MAX_IMAGE_SIDE = 8192;
var MAX_IMAGE_PIXELS = 16777216;
var fault = (message) => new RenderError("E_INPUT", message);
function sextet(code) {
  if (code >= 65 && code <= 90)
    return code - 65;
  if (code >= 97 && code <= 122)
    return code - 71;
  if (code >= 48 && code <= 57)
    return code + 4;
  if (code === 43)
    return 62;
  if (code === 47)
    return 63;
  return -1;
}
function readBase64(text, maxBytes, limitName) {
  const limit = `the limit is ${maxBytes}${limitName === void 0 ? "" : ` (${limitName})`}`;
  const mostCharacters = Math.ceil(maxBytes / 3) * 4 + 4;
  let characters = 0;
  let padding = 0;
  let last = 0;
  let breaks = false;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    if (code === 10 || code === 13) {
      breaks = true;
    } else if (code === 61) {
      padding += 1;
    } else {
      const bits = sextet(code);
      if (bits < 0)
        throw fault(`the character U+${code.toString(16).toUpperCase().padStart(4, "0")} at offset ${at} is not base64`);
      if (padding > 0)
        throw fault(`a base64 character follows the padding at offset ${at}`);
      characters += 1;
      last = bits;
      if (characters > mostCharacters) {
        count(at);
        throw new RenderError("E_LIMIT", `the image has more than ${maxBytes} bytes; ${limit}`);
      }
    }
  }
  count(text.length);
  if (characters === 0 && padding === 0)
    throw fault("the base64 text is empty");
  if (padding > 2 || (characters + padding) % 4 !== 0)
    throw fault("the base64 text has more than 2 padding characters or a bad length");
  if (padding === 1 && (last & 3) !== 0 || padding === 2 && (last & 15) !== 0)
    throw fault("the last base64 character has bits that are not zero");
  const size = (characters + padding) / 4 * 3 - padding;
  if (size > maxBytes)
    throw new RenderError("E_LIMIT", `the image has ${size} bytes; ${limit}`);
  const base64 = breaks ? text.replace(/[\r\n]/g, "") : text;
  return { base64, bytes: Buffer.from(base64, "base64") };
}
var PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
var PNG_FIRST_CHUNK = [0, 0, 0, 13, 73, 72, 68, 82];
function holds(bytes, from, expected) {
  return expected.every((value, index) => bytes[from + index] === value);
}
function u32(bytes, at) {
  return bytes[at] * 16777216 + bytes[at + 1] * 65536 + bytes[at + 2] * 256 + bytes[at + 3];
}
function pngSize(bytes) {
  if (!holds(bytes, 0, PNG_SIGNATURE))
    throw fault("the bytes do not start with the PNG signature");
  if (bytes.length < 24)
    throw fault("the PNG ends before the end of its header");
  if (!holds(bytes, 8, PNG_FIRST_CHUNK))
    throw fault("the first chunk of the PNG is not an IHDR chunk of 13 bytes");
  return { width: u32(bytes, 16), height: u32(bytes, 20) };
}
function isFrameMarker(marker) {
  return marker >= 192 && marker <= 207 && marker !== 196 && marker !== 200 && marker !== 204;
}
function jpegSize(bytes) {
  if (!holds(bytes, 0, [255, 216, 255]))
    throw fault("the bytes do not start with the JPEG signature");
  let at = 2;
  for (; ; ) {
    count(1);
    if (at >= bytes.length)
      throw fault("the JPEG ends before a frame header");
    const start = at;
    if (bytes[at] !== 255)
      throw fault(`the JPEG has no marker at offset ${start}`);
    while (bytes[at + 1] === 255)
      at += 1;
    count(at - start);
    const marker = bytes[at + 1];
    if (marker === void 0)
      throw fault("the JPEG ends before a frame header");
    if (marker === 0)
      throw fault(`the JPEG has no marker at offset ${start}`);
    at += 2;
    if (marker === 1 || marker >= 208 && marker <= 215)
      continue;
    if (marker === 216 || marker === 217 || marker === 218)
      throw fault("the JPEG has no frame header before its image data");
    if (at + 2 > bytes.length)
      throw fault("the JPEG ends inside a segment");
    const length = bytes[at] * 256 + bytes[at + 1];
    if (length < 2)
      throw fault("the JPEG has a segment with a length under 2");
    if (at + length > bytes.length)
      throw fault("the JPEG ends inside a segment");
    if (isFrameMarker(marker)) {
      if (length < 7)
        throw fault("the frame header of the JPEG is too short");
      return { height: bytes[at + 3] * 256 + bytes[at + 4], width: bytes[at + 5] * 256 + bytes[at + 6] };
    }
    at += length;
  }
}
function checkImage(mime, text) {
  const decoded = readBase64(text, MAX_IMAGE_BYTES, "MAX_IMAGE_BYTES");
  const { width, height } = mime === "image/png" ? pngSize(decoded.bytes) : jpegSize(decoded.bytes);
  const size = `the image has a size of ${width} by ${height} pixels`;
  if (width < 1 || height < 1)
    throw fault(size);
  if (width > MAX_IMAGE_SIDE || height > MAX_IMAGE_SIDE)
    throw new RenderError("E_LIMIT", `${size}; the limit of a side is ${MAX_IMAGE_SIDE} (MAX_IMAGE_SIDE)`);
  if (width * height > MAX_IMAGE_PIXELS)
    throw new RenderError("E_LIMIT", `the image has ${width * height} pixels; the limit is ${MAX_IMAGE_PIXELS} (MAX_IMAGE_PIXELS)`);
  return { mime, base64: decoded.base64, bytes: decoded.bytes.length, width, height };
}

// node_modules/@danielsimonjr/sciengjs/dist/ipynb/plan.js
var MAX_NOTEBOOK_IMAGES = 256;
var MAX_NOTEBOOK_IMAGE_BYTES = 16777216;
function warningList(first = []) {
  const kept = [];
  let hidden = 0;
  const list = {
    warn(text) {
      if (kept.length < MAX_DOCUMENT_WARNINGS)
        kept.push(text);
      else
        hidden += 1;
    },
    hide(more) {
      hidden += more;
    },
    done() {
      return hidden > 0 ? [...kept, `${hidden} more warning${hidden === 1 ? " is" : "s are"} not shown`] : [...kept];
    }
  };
  for (const text of first)
    list.warn(text);
  return list;
}
var NOT_SHOWN = "output not shown";
var IMAGE_NOT_SHOWN = "image output not shown";
function formulaOf(latex) {
  const text = latex.trim();
  let body;
  if (text.startsWith("$$") && text.endsWith("$$"))
    body = text.slice(2, -2);
  else if (text.startsWith("\\[") && text.endsWith("\\]"))
    body = text.slice(2, -2);
  else if (text.startsWith("$") && text.endsWith("$"))
    body = text.slice(1, -1);
  if (body === void 0 || body.includes("$") || body.trim() === "")
    return void 0;
  return body.trim();
}
function errorText(output) {
  if (output.traceback.length > 0)
    return output.traceback.join("\n");
  if (output.ename === "" && output.evalue === "")
    return "error";
  return `${output.ename}: ${output.evalue}`;
}
var IMAGE_MIMES = ["image/png", "image/jpeg"];
function planNotebook(notebook, options, images) {
  const parts = [];
  const warnings = warningList(notebook.warnings);
  const unused = /* @__PURE__ */ new Map();
  const tally = (kind) => void unused.set(kind, (unused.get(kind) ?? 0) + 1);
  let imageCount = 0;
  let imageBytes = 0;
  const admit = (bytes) => {
    if (imageCount >= MAX_NOTEBOOK_IMAGES)
      throw new RenderError("E_LIMIT", `the notebook holds more than ${MAX_NOTEBOOK_IMAGES} images (MAX_NOTEBOOK_IMAGES)`);
    if (imageBytes + bytes > MAX_NOTEBOOK_IMAGE_BYTES) {
      throw new RenderError("E_LIMIT", `the images of the notebook are more than ${MAX_NOTEBOOK_IMAGE_BYTES} bytes (MAX_NOTEBOOK_IMAGE_BYTES)`);
    }
    imageCount += 1;
    imageBytes += bytes;
  };
  const planResult = (output, cell, place) => {
    const { data, count: count2 } = output;
    const reasons = [];
    const attempt = (mime, run) => {
      try {
        return run();
      } catch (error) {
        if (!isRenderError(error) || error.code !== "E_INPUT" && error.code !== "E_LIMIT")
          throw error;
        if (options.strict)
          throw new RenderError(error.code, `${place}: the ${mime} output failed its checks: ${error.message}`);
        warnings.warn(`${place}: the ${mime} output is not shown: ${error.message}`);
        reasons.push(`${mime}: ${error.message}`);
        return void 0;
      }
    };
    const svg = data["image/svg+xml"];
    if (!images && (data["image/png"] !== void 0 || data["image/jpeg"] !== void 0 || svg !== void 0)) {
      parts.push({ kind: "note", cell, text: IMAGE_NOT_SHOWN, reasons });
      return;
    }
    for (const mime of IMAGE_MIMES) {
      const text = data[mime];
      if (text === void 0)
        continue;
      const part = attempt(mime, () => {
        const image = checkImage(mime, text);
        admit(image.bytes);
        return { kind: "image", cell, image, count: count2 };
      });
      if (part !== void 0)
        return void parts.push(part);
    }
    if (svg !== void 0) {
      const part = attempt("image/svg+xml", () => {
        const bytes = Buffer.byteLength(svg);
        if (bytes > MAX_IMAGE_BYTES)
          throw new RenderError("E_LIMIT", `the image has ${bytes} bytes; the limit is ${MAX_IMAGE_BYTES} (MAX_IMAGE_BYTES)`);
        const clean = sanitizeSvg(svg);
        admit(bytes);
        for (const warning of clean.warnings)
          warnings.warn(`${place}: the image/svg+xml output: ${warning}`);
        return { kind: "svg", cell, svg: clean.svg, count: count2 };
      });
      if (part !== void 0)
        return void parts.push(part);
    }
    const plain = data["text/plain"];
    const latex = data["text/latex"];
    const shown = plain ?? latex;
    const tex = latex === void 0 ? void 0 : formulaOf(latex);
    if (tex !== void 0) {
      parts.push({ kind: "formula", cell, tex, fallback: stripAnsi(shown), count: count2 });
    } else if (shown !== void 0) {
      parts.push({ kind: "text", cell, role: "result", text: stripAnsi(shown), count: count2 });
    } else if (reasons.length > 0) {
      parts.push({ kind: "note", cell, text: IMAGE_NOT_SHOWN, reasons });
    } else if (output.other.length > 0) {
      for (const mime of output.other)
        tally(`the type ${mime}`);
      parts.push({ kind: "note", cell, text: NOT_SHOWN, reasons });
    }
  };
  for (const [index, cell] of notebook.cells.entries()) {
    const number = index + 1;
    if (cell.kind !== "code") {
      if (cell.source.trim() !== "")
        parts.push({ kind: cell.kind, cell: number, source: cell.source });
      continue;
    }
    if (options.code && cell.source.trim() !== "")
      parts.push({ kind: "code", cell: number, source: cell.source, count: cell.count });
    if (!options.outputs)
      continue;
    for (const [at, output] of cell.outputs.entries()) {
      const place = `cell ${number}, output ${at + 1}`;
      if (output.kind === "result") {
        planResult(output, number, place);
      } else if (output.kind === "unknown") {
        tally(`the output_type ${output.type}`);
        parts.push({ kind: "note", cell: number, text: NOT_SHOWN, reasons: [] });
      } else {
        const text = stripAnsi(output.kind === "stream" ? output.text : errorText(output));
        if (text !== "")
          parts.push({ kind: "text", cell: number, role: output.kind === "stream" ? output.name : "error", text, count: null });
      }
    }
  }
  for (const [kind, outputs] of unused) {
    warnings.warn(`${outputs} output${outputs === 1 ? " is" : "s are"} not shown; the engine does not use ${kind}`);
  }
  return { parts, warnings };
}
function readNotebookOptions(options, format) {
  const keys = format === "md" ? ["outputs", "code"] : ["strict", "outputs", "code"];
  for (const key of Object.keys(options)) {
    if (!keys.includes(key))
      throw new RenderError("E_INPUT", `ipynb to ${format} takes no option ${key}`);
    if (options[key] !== void 0 && typeof options[key] !== "boolean")
      throw new RenderError("E_INPUT", `option ${key} must be true or false`);
  }
  return { strict: options.strict === true, outputs: options.outputs !== false, code: options.code !== false };
}

export {
  IMAGE_NOT_SHOWN,
  planNotebook,
  readNotebookOptions
};
