import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { link, mkdir, open, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Worker } from "node:worker_threads";
import { loadConfig, RenderError, type SciengConfig } from "@danielsimonjr/sciengjs";
import { z } from "zod";
import { modelFileName, modelFormatFromPath } from "../vendor/model-files.mjs";
import { engineConfig } from "./engine-config.ts";
import type { ModelReply } from "./model-worker.ts";

const modelArgs = z.object({
  source: z.string().min(1).optional(),
  input_path: z.string().min(1).optional(),
  output_path: z.string().min(1).optional(),
  format: z.enum(["model", "scng"]).optional(),
}).strict();

function formatOf(path: string) {
  const format = modelFormatFromPath(path);
  if (!format) throw new RenderError("E_INPUT", "The model file must end in .scng or .scng.json");
  return format;
}

function checkSize(size: number, max: number) {
  if (size > max) throw new RenderError("E_LIMIT", `Model input has ${size} bytes (max ${max})`);
}

// Read from the same handle that supplied the size. A growing file cannot increase the allocation.
async function readSource(path: string, max: number) {
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile()) throw new RenderError("E_INPUT", "input_path must name a regular file");
    checkSize(stat.size, max);
    const source = new Uint8Array(stat.size);
    let offset = 0;
    while (offset < source.length) {
      const { bytesRead } = await file.read(source, offset, source.length - offset);
      if (!bytesRead) break;
      offset += bytesRead;
    }
    if (offset !== source.length || (await file.stat()).size !== offset) {
      throw new RenderError("E_INPUT", "The size of the model file changed during the read");
    }
    return source;
  } finally {
    await file.close();
  }
}

// A link publishes only a complete file. It cannot replace an input, an alias or a concurrent output.
async function writeNew(path: string, bytes: Uint8Array) {
  const dir = dirname(path);
  await mkdir(dir, { recursive: true });
  const tmp = join(dir, `.${randomUUID()}.tmp`);
  const file = await open(tmp, "wx", 0o600);
  try {
    try {
      await file.writeFile(bytes);
    } finally {
      await file.close();
    }
    await link(tmp, path);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "EEXIST") throw new RenderError("E_INPUT", "output_path already exists");
    throw err;
  } finally {
    await unlink(tmp);
  }
}

function convert(inputPath: string, source: string | Uint8Array<ArrayBuffer>, format: "model" | "scng", config: SciengConfig) {
  const entry = new URL(import.meta.url.endsWith(".ts") ? "./model-worker.ts" : "./model-worker.mjs", import.meta.url);
  return new Promise<Extract<ModelReply, { ok: true }>["result"]>((resolve, reject) => {
    // Inherit the process preloads, including the offline checks of the installed bundle.
    const worker = new Worker(entry, {
      workerData: { inputPath, source, format },
      transferList: typeof source === "string" ? [] : [source.buffer],
      resourceLimits: { maxOldGenerationSizeMb: config.maxMemoryMb },
    });
    let replied = false;
    const timer = setTimeout(() => {
      reject(new RenderError("E_TIMEOUT", "Model conversion timed out"));
      void worker.terminate();
    }, config.timeoutMs);
    worker.once("message", (reply: ModelReply) => {
      replied = true;
      if (reply.ok) resolve(reply.result);
      else reject(new RenderError(reply.code, reply.message));
    });
    worker.once("error", (err: NodeJS.ErrnoException) => {
      reject(new RenderError(err.code === "ERR_WORKER_OUT_OF_MEMORY" ? "E_LIMIT" : "E_INTERNAL", err.message));
    });
    worker.once("exit", () => {
      clearTimeout(timer);
      if (!replied) reject(new RenderError("E_INTERNAL", "Model worker exited without a result"));
    });
  });
}

/** Convert a local Scieng model and write a new file only after validation. */
export async function convertModel(raw: unknown) {
  const args = modelArgs.parse(raw);
  if ((args.source === undefined) === (args.input_path === undefined)) {
    throw new RenderError("E_INPUT", "Provide exactly one of source or input_path");
  }
  if (args.source !== undefined && !args.output_path) {
    throw new RenderError("E_INPUT", "An inline model requires output_path");
  }
  const input = args.input_path ?? "input.scng.json";
  const from = formatOf(input);
  const format = args.output_path ? formatOf(args.output_path) : args.format ?? (from === "model" ? "scng" : "model");
  if (args.format && args.format !== format) throw new RenderError("E_INPUT", "format and output_path disagree");
  const path = args.output_path ?? modelFileName(input, format);
  if (path === args.input_path) throw new RenderError("E_INPUT", "output_path must differ from input_path");
  const config = await loadConfig(engineConfig());
  if (args.source !== undefined) checkSize(Buffer.byteLength(args.source), config.maxSourceBytes);
  const source = args.source ?? await readSource(input, config.maxSourceBytes);
  const result = await convert(input, source, format, config);
  await writeNew(path, result.bytes);
  return { path, bytes: result.bytes.byteLength, format: result.format, mime: result.mime, warnings: result.warnings };
}
