import { parentPort, workerData } from "node:worker_threads";
import type { RenderErrorCode } from "@danielsimonjr/sciengjs";
import { convertModelFile } from "../vendor/model-files.mjs";

/** The server keeps file access. The worker returns bytes or a model error. */
export type ModelReply =
  | { ok: true; result: ReturnType<typeof convertModelFile> }
  | { ok: false; code: RenderErrorCode; message: string };

const { inputPath, source, format } = workerData;
try {
  const result = convertModelFile(inputPath, source, format);
  const { bytes } = result;
  // Only transfer storage owned by this result. A Buffer can use a shared Node pool.
  const data = !Buffer.isBuffer(bytes) && bytes.buffer instanceof ArrayBuffer && bytes.byteLength === bytes.buffer.byteLength
    ? bytes : new Uint8Array(bytes);
  parentPort!.postMessage({ ok: true, result: { ...result, bytes: data } } satisfies ModelReply, [data.buffer as ArrayBuffer]);
} catch (err) {
  if (!(err instanceof Error && err.name === "RenderError" && "code" in err)) throw err;
  parentPort!.postMessage({ ok: false, code: err.code as RenderErrorCode, message: err.message } satisfies ModelReply);
}
