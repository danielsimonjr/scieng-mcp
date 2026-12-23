import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  count
} from "./chunk-CW455UDL.mjs";
import {
  MAX_NESTING,
  nestingError
} from "./chunk-M6UYHGQQ.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/ipynb/reader.js
var MAX_NOTEBOOK_CELLS = 2e3;
var MAX_CELL_OUTPUTS = 200;
var MAX_NOTEBOOK_TEXT = 8388608;
var MAX_NAME_CHARS = 64;
var LANGUAGE = /^[A-Za-z0-9_+#.-]{1,32}$/;
var USED_MIME_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "text/latex", "text/plain"];
var TEXT_MIME_TYPES = ["text/latex", "text/plain"];
var fault = (message) => new RenderError("E_INPUT", message);
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function own(record, key) {
  return Object.hasOwn(record, key) ? record[key] : void 0;
}
function cut(name) {
  return name.length > MAX_NAME_CHARS ? `${name.slice(0, MAX_NAME_CHARS)}...` : name;
}
function checkNesting(text) {
  let depth = 0;
  let inString = false;
  let line = 1;
  let lineStart = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code === 10) {
      line += 1;
      lineStart = index + 1;
    } else if (inString) {
      if (code === 92)
        index += 1;
      else if (code === 34)
        inString = false;
    } else if (code === 34) {
      inString = true;
    } else if (code === 91 || code === 123) {
      depth += 1;
      if (depth > MAX_NESTING)
        throw nestingError("notebook JSON", line, index - lineStart + 1);
    } else if (code === 93 || code === 125) {
      depth -= 1;
    }
  }
  count(text.length);
}
function jsonPosition(message, source) {
  const match = /at position (\d{1,15})/.exec(message);
  if (match === null)
    return void 0;
  const position = Number(match[1]);
  if (position > source.length)
    return void 0;
  let line = 1;
  let lineStart = 0;
  for (let index = source.indexOf("\n"); index >= 0 && index < position; index = source.indexOf("\n", index + 1)) {
    line += 1;
    lineStart = index + 1;
  }
  count(position);
  return { line, column: position - lineStart + 1 };
}
function readText(value, place, what, state, counted = true) {
  const parts = typeof value === "string" ? [value] : value;
  if (!Array.isArray(parts) || parts.some((part) => typeof part !== "string"))
    throw fault(`${place}: ${what} must be a string or a list of strings`);
  if (counted) {
    for (const part of parts)
      state.text += part.length;
    if (state.text > MAX_NOTEBOOK_TEXT)
      throw new RenderError("E_LIMIT", `${place}: the text of the notebook is more than ${MAX_NOTEBOOK_TEXT} characters (MAX_NOTEBOOK_TEXT)`);
  }
  return parts.join("");
}
function readCount(value, place) {
  if (value === void 0 || value === null)
    return null;
  if (typeof value !== "number" || !Number.isInteger(value))
    throw fault(`${place}: the execution_count must be a whole number or null`);
  return value;
}
function readName(value, place, key, state) {
  if (value === void 0)
    return "";
  if (typeof value !== "string")
    throw fault(`${place}: the ${key} must be a string`);
  return readText(value, place, `the ${key}`, state);
}
function readOutput(value, place, state) {
  if (!isRecord(value))
    throw fault(`${place}: an output must be an object`);
  const type = own(value, "output_type");
  if (typeof type !== "string")
    throw fault(`${place}: the output_type must be a string`);
  if (type === "stream") {
    const name = own(value, "name");
    if (name !== "stdout" && name !== "stderr")
      throw fault(`${place}: the name of a stream must be stdout or stderr`);
    return { kind: "stream", name, text: readText(own(value, "text"), place, "the text", state) };
  }
  if (type === "error") {
    const ename = readName(own(value, "ename"), place, "ename", state);
    const evalue = readName(own(value, "evalue"), place, "evalue", state);
    const lines = Object.hasOwn(value, "traceback") ? value.traceback : [];
    if (!Array.isArray(lines) || lines.some((line) => typeof line !== "string"))
      throw fault(`${place}: the traceback must be a list of strings`);
    readText(lines, place, "the traceback", state);
    return { kind: "error", ename, evalue, traceback: lines };
  }
  if (type === "execute_result" || type === "display_data") {
    const data = own(value, "data");
    if (!isRecord(data))
      throw fault(`${place}: the data of a result must be an object`);
    const used = {};
    const other = [];
    for (const key of Object.keys(data)) {
      const mime = USED_MIME_TYPES.find((name) => name === key);
      if (mime === void 0)
        other.push(cut(key));
      else
        used[mime] = readText(data[key], place, `the value of ${mime}`, state, TEXT_MIME_TYPES.includes(mime));
    }
    return { kind: "result", count: type === "execute_result" ? readCount(own(value, "execution_count"), place) : null, data: used, other };
  }
  return { kind: "unknown", type: cut(type) };
}
function readCell(value, number, state) {
  const place = `cell ${number}`;
  if (!isRecord(value))
    throw fault(`${place}: a cell must be an object`);
  const type = own(value, "cell_type");
  if (type !== "markdown" && type !== "code" && type !== "raw")
    throw fault(`${place}: the cell_type must be markdown, code or raw`);
  const source = readText(own(value, "source"), place, "the source", state);
  if (type !== "code")
    return { kind: type, source };
  const outputs = Object.hasOwn(value, "outputs") ? value.outputs : [];
  if (!Array.isArray(outputs))
    throw fault(`${place}: the outputs must be a list`);
  if (outputs.length > MAX_CELL_OUTPUTS) {
    throw new RenderError("E_LIMIT", `${place}: the cell holds ${outputs.length} outputs; the limit is ${MAX_CELL_OUTPUTS} (MAX_CELL_OUTPUTS)`);
  }
  const count2 = readCount(own(value, "execution_count"), place);
  return { kind: "code", source, count: count2, outputs: outputs.map((output, index) => readOutput(output, `${place}, output ${index + 1}`, state)) };
}
function languageOf(metadata) {
  const kernel = own(metadata, "kernelspec");
  const info = own(metadata, "language_info");
  const names = [isRecord(kernel) ? own(kernel, "language") : void 0, isRecord(info) ? own(info, "name") : void 0];
  return names.find((name) => typeof name === "string" && name !== "");
}
function readNotebook(source, parse = JSON.parse) {
  checkNesting(source);
  let parsed;
  try {
    parsed = parse(source);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new RenderError("E_INPUT", `the notebook source must be JSON: ${detail}`, jsonPosition(detail, source) ?? {});
  }
  if (!isRecord(parsed))
    throw fault("the notebook source must be a JSON object");
  const format = own(parsed, "nbformat");
  if (typeof format !== "number" || !Number.isInteger(format))
    throw fault("the key nbformat of the notebook must be a whole number");
  if (format !== 4)
    throw new RenderError("E_UNSUPPORTED", `the notebook has format ${format}; the engine reads format 4 only`);
  const minor = Object.hasOwn(parsed, "nbformat_minor") ? parsed.nbformat_minor : 0;
  if (typeof minor !== "number" || !Number.isInteger(minor))
    throw fault("the key nbformat_minor of the notebook must be a whole number");
  const metadata = Object.hasOwn(parsed, "metadata") ? parsed.metadata : {};
  if (!isRecord(metadata))
    throw fault("the key metadata of the notebook must be an object");
  const cells = own(parsed, "cells");
  if (!Array.isArray(cells))
    throw fault("the key cells of the notebook must be a list");
  if (cells.length > MAX_NOTEBOOK_CELLS) {
    throw new RenderError("E_LIMIT", `the notebook holds ${cells.length} cells; the limit is ${MAX_NOTEBOOK_CELLS} (MAX_NOTEBOOK_CELLS)`);
  }
  const warnings = [];
  const named = languageOf(metadata);
  const plain = named !== void 0 && LANGUAGE.test(named);
  if (named !== void 0 && !plain)
    warnings.push("the language of the notebook is not a plain name; the code blocks get no language");
  const state = { text: 0 };
  return { minor, language: plain ? named : "", cells: cells.map((cell, index) => readCell(cell, index + 1, state)), warnings };
}

export {
  MAX_NOTEBOOK_CELLS,
  MAX_CELL_OUTPUTS,
  MAX_NOTEBOOK_TEXT,
  USED_MIME_TYPES,
  jsonPosition,
  readNotebook
};
