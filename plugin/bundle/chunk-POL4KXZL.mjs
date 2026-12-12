import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  timeoutSignal
} from "./chunk-GV4YAMIC.mjs";
import {
  RENDER_ERROR_CODES,
  RenderError,
  isRenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/tex/bundles.js
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

// node_modules/@danielsimonjr/sciengjs/dist/tex/bundles.json
var bundles_default = [
  {
    name: "core",
    file: "scieng-tex-core.sctb",
    sha256: "2c5fa50ec02599dce699524ea9d1617cb60fa929124b5d00b2455d9440ff9420",
    bytes: 9385399
  },
  {
    name: "diagrams",
    file: "scieng-tex-diagrams.sctb",
    sha256: "d11be2a1c7931c0d37496852adebe9b3de3deda4bcad98e5396e7eab9c56f2f7",
    bytes: 71534
  },
  {
    name: "science",
    file: "scieng-tex-science.sctb",
    sha256: "38990ecd718cf5c670c7661418b2a0e427100a8f6b1bb0fc95f21faed0bb45df",
    bytes: 90196
  },
  {
    name: "math",
    file: "scieng-tex-math.sctb",
    sha256: "ffb760bdb04aa35d4ee56e8bf9ae6a628dd7d204c6aac55d147e651f1854343e",
    bytes: 721870
  },
  {
    name: "tikzlibs",
    file: "scieng-tex-tikzlibs.sctb",
    sha256: "13ed903a781f7f2c24309f1ce966a0a9310c88bcbdf70636f86c93a7e5cdca38",
    bytes: 122816
  },
  {
    name: "tikzlibs-extra",
    file: "scieng-tex-tikzlibs-extra.sctb",
    sha256: "f4f5eae97de08a1ee1eddb2e2fb1670b5865937897cad98313463a7c36f92764",
    bytes: 110441
  },
  {
    name: "color",
    file: "scieng-tex-color.sctb",
    sha256: "7424634c4b6e8e69a8226eea6477f6657a9ac4c13d826369d005709f997f79c1",
    bytes: 5406
  },
  {
    name: "lmodern",
    file: "scieng-tex-lmodern.sctb",
    sha256: "35f7181d7166e55fc491345609ae0184933faf40c0fb24afa48bfb5b1ff912cb",
    bytes: 7578899
  }
];

// node_modules/@danielsimonjr/sciengjs/dist/tex/bundles.js
var BUNDLES = bundles_default;
var CACHE_SUBFOLDER = "tex-bundles";
var MAGIC = "SCTB1\0\0\0";
var sha256 = (b) => createHash("sha256").update(b).digest("hex");
function cachePath(entry, settings) {
  return path.join(settings.cacheDir, CACHE_SUBFOLDER, entry.file);
}
function bundleUrl(entry, settings) {
  const base = settings.texBundleUrl;
  return `${base.endsWith("/") ? base : `${base}/`}${entry.file}`;
}
function findBundle(name, bundles = BUNDLES) {
  const entry = bundles.find((b) => b.name === name);
  if (entry === void 0)
    throw new RenderError("E_INTERNAL", `the build has no TeX bundle named ${name}`);
  return entry;
}
async function readIfThere(file) {
  try {
    return new Uint8Array(await readFile(file));
  } catch (e) {
    if (e.code === "ENOENT")
      return void 0;
    throw e;
  }
}
async function download(url, settings, entry) {
  const fail = (why) => new RenderError("E_STAGE_MISSING", `the TeX bundle ${entry.name} is not available at ${url}: ${why}`);
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new RenderError("E_CONFIG", `texBundleUrl gives the URL ${url} for the TeX bundle ${entry.name}, and it is not a URL`);
  }
  const tooBig = (size) => new RenderError("E_INTEGRITY", `the TeX bundle ${entry.name} from ${url} is ${size} bytes, and the pin says ${entry.bytes}`);
  if (parsed.protocol === "file:") {
    let size;
    try {
      size = (await stat(fileURLToPath(parsed))).size;
    } catch (e) {
      throw fail(e instanceof Error ? e.message : String(e));
    }
    if (size > entry.bytes)
      throw tooBig(size);
    try {
      return new Uint8Array(await readFile(fileURLToPath(parsed)));
    } catch (e) {
      throw fail(e instanceof Error ? e.message : String(e));
    }
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
    throw fail(`the protocol ${parsed.protocol} is not supported`);
  try {
    const res = await fetch(parsed, { redirect: "follow", signal: timeoutSignal(settings.timeoutMs) });
    if (!res.ok)
      throw fail(`the server answered ${res.status}`);
    const length = Number(res.headers.get("content-length") ?? 0);
    if (length > entry.bytes) {
      await res.body?.cancel().catch(() => void 0);
      throw tooBig(length);
    }
    const out = new Uint8Array(entry.bytes);
    let got = 0;
    const reader = res.body?.getReader();
    if (reader !== void 0) {
      for (; ; ) {
        const { done, value } = await reader.read();
        if (done)
          break;
        if (got + value.length > entry.bytes) {
          await reader.cancel().catch(() => void 0);
          throw tooBig(`more than ${entry.bytes}`);
        }
        out.set(value, got);
        got += value.length;
      }
    }
    return out.subarray(0, got);
  } catch (e) {
    if (e instanceof RenderError)
      throw e;
    throw fail(e instanceof Error ? e.message : String(e));
  }
}
function loadBundleBytes(entry, settings) {
  const key = `${cachePath(entry, settings)}\0${entry.sha256}\0${bundleUrl(entry, settings)}`;
  const running = inFlight.get(key);
  if (running !== void 0)
    return running;
  const load = loadOnce(entry, settings).finally(() => inFlight.delete(key));
  inFlight.set(key, load);
  return load;
}
var inFlight = /* @__PURE__ */ new Map();
async function loadOnce(entry, settings) {
  const target = cachePath(entry, settings);
  const cached = await readIfThere(target);
  if (cached !== void 0) {
    if (sha256(cached) === entry.sha256)
      return cached;
    await rm(target, { force: true });
  }
  const url = bundleUrl(entry, settings);
  if (settings.allowNetwork === "none") {
    throw new RenderError("E_STAGE_MISSING", `the TeX bundle ${entry.name} is not in the cache (${target}), and the configuration does not allow the download of ${url}. Set allowNetwork to tex-bundles, or put the file ${entry.file} in the cache folder.`);
  }
  const bytes = await download(url, settings, entry);
  if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256) {
    throw new RenderError("E_INTEGRITY", `the TeX bundle ${entry.name} from ${url} does not match its pin (sha256 ${entry.sha256}, ${entry.bytes} bytes). The download is not kept.`);
  }
  await mkdir(path.dirname(target), { recursive: true });
  const temp = `${target}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
  try {
    await writeFile(temp, bytes);
    await rename(temp, target);
  } catch (e) {
    await rm(temp, { force: true });
    throw e;
  }
  return bytes;
}
function unpackBundle(bytes) {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
  if (buf.length < 8 || buf.toString("latin1", 0, 8) !== MAGIC)
    throw new RenderError("E_INTEGRITY", "a TeX bundle is not an SCTB1 container");
  let body;
  try {
    body = inflateRawSync(buf.subarray(8));
  } catch (e) {
    throw new RenderError("E_INTEGRITY", `a TeX bundle does not inflate: ${e instanceof Error ? e.message : String(e)}`);
  }
  const out = /* @__PURE__ */ new Map();
  let at = 4;
  const count = body.readUInt32LE(0);
  for (let i = 0; i < count; i++) {
    const nameLength = body.readUInt16LE(at);
    at += 2;
    const name = body.toString("utf8", at, at + nameLength);
    at += nameLength;
    const size = body.readUInt32LE(at);
    at += 4;
    out.set(name, new Uint8Array(body.buffer, body.byteOffset + at, size));
    at += size;
  }
  return out;
}
var loadBundleFiles = async (settings, name) => unpackBundle(await loadBundleBytes(findBundle(name), settings));
var processFiles = /* @__PURE__ */ new Map();
function texBundleFiles(name, settings, load = loadBundleFiles) {
  const sha2562 = findBundle(name).sha256;
  const source = JSON.stringify([settings.texBundleUrl, settings.cacheDir]);
  const kept = processFiles.get(name);
  if (kept?.sha256 === sha2562 && kept.load === load && kept.source === source)
    return kept.files;
  const files = load(settings, name);
  processFiles.set(name, { sha256: sha2562, load, source, files });
  files.catch(() => {
    if (processFiles.get(name)?.files === files)
      processFiles.delete(name);
  });
  return files;
}
function texCoreFiles(settings, load = loadBundleFiles) {
  return texBundleFiles("core", settings, load);
}
function readRequest(message) {
  if (typeof message !== "object" || message === null)
    return void 0;
  const { id, names } = message;
  if (typeof id !== "number" || !Array.isArray(names))
    return void 0;
  const known = BUNDLES.map((b) => b.name);
  if (!names.every((n) => typeof n === "string" && known.includes(n)))
    return void 0;
  return { id, names };
}
function replyError(id, err) {
  return isRenderError(err) ? { id, error: { code: err.code, message: err.message } } : { id, error: { code: "E_INTERNAL", message: `the TeX bundle service failed: ${err instanceof Error ? err.message : String(err)}` } };
}
function serveBundles(settings, load = loadBundleFiles, channel = new MessageChannel()) {
  const { port1, port2 } = channel;
  const answer = async (message) => {
    const id = message?.id;
    const replyId = typeof id === "number" ? id : void 0;
    try {
      const request = readRequest(message);
      if (request === void 0)
        throw new RenderError("E_INTERNAL", "a request of the TeX bundle service has a wrong shape");
      const loaded = await Promise.all(request.names.map((name) => texBundleFiles(name, settings, load)));
      return { id: request.id, files: new Map(request.names.map((name, i) => [name, loaded[i]])) };
    } catch (err) {
      return replyError(replyId, err);
    }
  };
  port1.addEventListener("message", (event) => void answer(event.data).then((reply) => port1.postMessage(reply)));
  port1.start();
  return { port: port2, close: () => port1.close() };
}
var lastRequestId = 0;
function requestBundles(port, names) {
  lastRequestId += 1;
  const id = lastRequestId;
  return new Promise((resolve, reject) => {
    const done = () => {
      port.removeEventListener("message", onMessage);
      port.removeEventListener("close", onClose);
    };
    const onMessage = (event) => {
      const reply = event.data;
      if (reply?.id !== id)
        return;
      done();
      if (reply.error !== void 0) {
        const code = RENDER_ERROR_CODES.includes(reply.error.code) ? reply.error.code : "E_INTERNAL";
        reject(new RenderError(code, reply.error.message));
      } else if (reply.files === void 0) {
        reject(new RenderError("E_INTERNAL", "an answer of the TeX bundle service holds no files"));
      } else {
        resolve(reply.files);
      }
    };
    const onClose = () => {
      done();
      reject(new RenderError("E_INTERNAL", "the TeX bundle service ended before it answered"));
    };
    port.addEventListener("message", onMessage);
    port.addEventListener("close", onClose);
    port.start();
    port.postMessage({ id, names });
  });
}
async function loadBundles(names, settings, bundles = BUNDLES) {
  const out = /* @__PURE__ */ new Map();
  for (const name of names) {
    if (out.has(name))
      continue;
    out.set(name, unpackBundle(await loadBundleBytes(findBundle(name, bundles), settings)));
  }
  return out;
}

export {
  findBundle,
  loadBundleBytes,
  unpackBundle,
  texCoreFiles,
  serveBundles,
  requestBundles,
  loadBundles
};
