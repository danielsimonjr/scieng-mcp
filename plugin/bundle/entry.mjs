import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  cappedDiagnostics,
  cappedWarnings
} from "./chunk-3RWKINJV.mjs";
import {
  stackOverflowError
} from "./chunk-M6UYHGQQ.mjs";
import {
  parentLauncher,
  setBrowserLauncher,
  setProfileRoot
} from "./chunk-FVSIYCRW.mjs";
import {
  describeThrown
} from "./chunk-JOADKYUH.mjs";
import "./chunk-GV4YAMIC.mjs";
import {
  RENDER_ERROR_CODES,
  RenderError,
  isRenderError
} from "./chunk-JNR7TRZQ.mjs";
import "./chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/worker/entry.js
import { parentPort, workerData } from "node:worker_threads";

// node_modules/@danielsimonjr/sciengjs/dist/worker/wasm-limit.js
function installWasmLimit(limitMb) {
  const limitBytes = limitMb * 2 ** 20;
  const memories = /* @__PURE__ */ new Set();
  const proto = globalThis.WebAssembly.Memory.prototype;
  const grow = proto.grow;
  let refused = false;
  proto.grow = function(delta) {
    memories.add(this);
    let total = delta * 65536;
    for (const memory of memories)
      total += memory.buffer.byteLength;
    if (total > limitBytes) {
      refused = true;
      throw new RangeError(`WebAssembly memory over the limit of ${limitMb} MB`);
    }
    return grow.call(this, delta);
  };
  return { limitMb, tripped: () => refused };
}

// node_modules/@danielsimonjr/sciengjs/dist/worker/entry.js
var __rewriteRelativeImportExtension = function(path, preserveJsx) {
  if (typeof path === "string" && /^\.\.?\//.test(path)) {
    return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function(m, tsx, d, ext, cm) {
      return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : d + ext + "." + cm.toLowerCase() + "js";
    });
  }
  return path;
};
async function run(job2, wasm2) {
  try {
    const call = job2.call === "check" ? "check" : "render";
    const mod = await import(__rewriteRelativeImportExtension(job2.moduleUrl));
    const run2 = mod[call];
    if (typeof run2 !== "function") {
      throw new RenderError("E_INTERNAL", `backend module ${job2.moduleUrl} exports no ${call} function`);
    }
    const out = await run2(job2.request);
    return {
      ok: true,
      bytes: out.bytes,
      warnings: cappedWarnings(out.warnings ?? []),
      backend: out.backend,
      assets: out.assets,
      ...out.diagnostics === void 0 ? {} : { diagnostics: cappedDiagnostics(out.diagnostics) }
    };
  } catch (err) {
    if (wasm2?.tripped()) {
      return { ok: false, code: "E_LIMIT", message: `render exceeded the WebAssembly memory limit of ${wasm2.limitMb} MB` };
    }
    const overflow = stackOverflowError(err);
    if (overflow !== void 0)
      return { ok: false, code: overflow.code, message: overflow.message };
    if (isRenderError(err)) {
      return { ok: false, code: err.code, message: err.message, line: err.line, column: err.column };
    }
    return { ok: false, code: "E_INTERNAL", message: describeThrown(err) };
  }
}
var job = workerData;
setProfileRoot(job.jobDir);
if (parentPort !== null)
  setBrowserLauncher(parentLauncher(parentPort));
var wasm = job.maxMemoryMb === void 0 ? void 0 : installWasmLimit(job.maxMemoryMb);
var message = await run(job, wasm);
if (!message.ok && !RENDER_ERROR_CODES.includes(message.code)) {
  message.code = "E_INTERNAL";
}
parentPort?.postMessage(message);
