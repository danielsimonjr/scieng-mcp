import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  convertModelFile
} from "./chunk-H4QV3P7R.mjs";
import "./chunk-OP543J2H.mjs";

// src/model-worker.ts
import { parentPort, workerData } from "node:worker_threads";
var { inputPath, source, format } = workerData;
try {
  const result = convertModelFile(inputPath, source, format);
  const { bytes } = result;
  const data = !Buffer.isBuffer(bytes) && bytes.buffer instanceof ArrayBuffer && bytes.byteLength === bytes.buffer.byteLength ? bytes : new Uint8Array(bytes);
  parentPort.postMessage({ ok: true, result: { ...result, bytes: data } }, [data.buffer]);
} catch (err) {
  if (!(err instanceof Error && err.name === "RenderError" && "code" in err)) throw err;
  parentPort.postMessage({ ok: false, code: err.code, message: err.message });
}
