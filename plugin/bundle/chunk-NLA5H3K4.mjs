import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  inRange
} from "./chunk-WFPHQFV4.mjs";
import {
  MAX_TIMER_MS
} from "./chunk-GV4YAMIC.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/assets.js
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
var BUNDLED_FONT_FILE = "fonts/LiberationSerif-Regular.ttf";
var RESVG_WASM_FILE = "index_bg.wasm";
function checkAssetsUrl(value, label) {
  if (typeof value !== "string") {
    throw new RenderError("E_CONFIG", label + " must be a string holding a file: URL, but got " + typeof value);
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new RenderError("E_CONFIG", label + " is not a valid URL: " + JSON.stringify(value));
  }
  if (url.protocol !== "file:") {
    throw new RenderError("E_CONFIG", label + " must be a file: URL, but got protocol " + url.protocol);
  }
  if (url.hostname !== "") {
    throw new RenderError("E_CONFIG", label + " must be a file: URL with no host or with the host localhost: " + JSON.stringify(value));
  }
  if (/[?#]/.test(value)) {
    throw new RenderError("E_CONFIG", label + " must be a folder URL with no query and no fragment: " + JSON.stringify(value));
  }
  if (/%2F|%5C/i.test(url.pathname)) {
    throw new RenderError("E_CONFIG", label + " must not hold an encoded slash or backslash in its path: " + JSON.stringify(value));
  }
  if (!url.pathname.endsWith("/"))
    url.pathname += "/";
  return url.href;
}
function assetFile(assetsUrl, file) {
  const base = checkAssetsUrl(assetsUrl, "assetsUrl");
  try {
    return fileURLToPath(new URL(file, base));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new RenderError("E_CONFIG", "assetsUrl cannot be opened as a folder on this system: " + JSON.stringify(assetsUrl) + ": " + message);
  }
}
function bundledFontPathIn(assetsUrl) {
  return assetFile(assetsUrl, BUNDLED_FONT_FILE);
}
function readAsset(assetsUrl, file) {
  const path2 = assetFile(assetsUrl, file);
  try {
    return readFileSync(path2);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new RenderError("E_STAGE_MISSING", file + " cannot be read: " + path2 + ": " + message);
  }
}

// node_modules/@danielsimonjr/sciengjs/dist/config.js
import { homedir as osHomedir } from "node:os";
import { readFile as fsReadFile } from "node:fs/promises";
import path from "node:path";

// node_modules/@danielsimonjr/sciengjs/dist/version.js
var ENGINE_VERSION = "1.3.4";

// node_modules/@danielsimonjr/sciengjs/dist/config.js
var DEFAULT_ASSETS_URL = new URL("../assets/", import.meta.url).href;
var ENV = {
  configFile: "SCIENG_CONFIG",
  browser: "SCIENG_BROWSER",
  cacheDir: "SCIENG_CACHE_DIR",
  texBundleUrl: "SCIENG_TEX_BUNDLE_URL",
  timeoutMs: "SCIENG_TIMEOUT_MS",
  maxSourceBytes: "SCIENG_MAX_SOURCE_BYTES",
  maxMemoryMb: "SCIENG_MAX_MEMORY_MB",
  allowNetwork: "SCIENG_ALLOW_NETWORK",
  assetsUrl: "SCIENG_ASSETS_URL",
  rasterFont: "SCIENG_RASTER_FONT",
  imageTimeoutMs: "SCIENG_IMAGE_TIMEOUT_MS",
  profileRemoveMs: "SCIENG_PROFILE_REMOVE_MS",
  maxImageBytes: "SCIENG_MAX_IMAGE_BYTES",
  maxCadNodes: "SCIENG_MAX_CAD_NODES",
  maxCadFacets: "SCIENG_MAX_CAD_FACETS",
  maxChemChars: "SCIENG_MAX_CHEM_CHARS",
  maxMathChars: "SCIENG_MAX_MATH_CHARS",
  maxDrawingFacets: "SCIENG_MAX_DRAWING_FACETS",
  maxBatchRequests: "SCIENG_MAX_BATCH_REQUESTS",
  batchConcurrency: "SCIENG_BATCH_CONCURRENCY"
};
var RELEASE_URL_BASE = "https://github.com/danielsimonjr/sciengjs/releases/download";
var NETWORK_POLICIES = ["none", "tex-bundles", "tex-bundles,images"];
var CONFIG_FILE_NAME = "config.json";
var APP_FOLDER = "scieng";
var BASE_DIRS = {
  config: { windowsVar: "APPDATA", macOs: ["Library", "Application Support"], xdgVar: "XDG_CONFIG_HOME", xdgFallback: ".config" },
  cache: { windowsVar: "LOCALAPPDATA", macOs: ["Library", "Caches"], xdgVar: "XDG_CACHE_HOME", xdgFallback: ".cache" }
};
function platformBaseDir(d, kind) {
  const rule = BASE_DIRS[kind];
  if (d.platform === "win32")
    return requireVar(d.env, rule.windowsVar, "Windows");
  if (d.platform === "darwin")
    return path.posix.join(d.homedir, ...rule.macOs);
  return nonEmpty(d.env[rule.xdgVar]) ?? path.posix.join(d.homedir, rule.xdgFallback);
}
function requireVar(env, name, platform) {
  const value = nonEmpty(env[name]);
  if (value === void 0) {
    throw new RenderError("E_CONFIG", `${name} is not set; ${platform} needs it for the default folders`);
  }
  return value;
}
function nonEmpty(value) {
  return value === void 0 || value === "" ? void 0 : value;
}
function defaultTexBundleUrl(engineVersion) {
  return `${RELEASE_URL_BASE}/v${engineVersion}/`;
}
var DEFAULT_PROFILE_REMOVE_MS = 15e3;
function defaults(engineVersion) {
  return {
    texBundleUrl: defaultTexBundleUrl(engineVersion),
    timeoutMs: 6e4,
    maxSourceBytes: 10485760,
    maxMemoryMb: 2048,
    allowNetwork: "tex-bundles",
    assetsUrl: DEFAULT_ASSETS_URL,
    imageTimeoutMs: 15e3,
    profileRemoveMs: DEFAULT_PROFILE_REMOVE_MS,
    maxImageBytes: 10485760,
    maxCadNodes: 1e4,
    maxCadFacets: 2e6,
    maxChemChars: 1e3,
    maxMathChars: 8e3,
    maxDrawingFacets: 1e5,
    maxBatchRequests: 100,
    batchConcurrency: 4
  };
}
function defaultConfigPath(d) {
  const p = d.platform === "win32" ? path.win32 : path.posix;
  return p.join(platformBaseDir(d, "config"), APP_FOLDER, CONFIG_FILE_NAME);
}
var MIN_MAX_MEMORY_MB = 16;
var MAX_BATCH_REQUESTS = 1e4;
var MAX_BATCH_CONCURRENCY = 64;
var NUMBER_RANGES = {
  timeoutMs: [1, MAX_TIMER_MS],
  imageTimeoutMs: [1, MAX_TIMER_MS],
  profileRemoveMs: [1, MAX_TIMER_MS],
  maxMemoryMb: [MIN_MAX_MEMORY_MB, Number.MAX_SAFE_INTEGER],
  maxSourceBytes: [1, Number.MAX_SAFE_INTEGER],
  maxImageBytes: [1, Number.MAX_SAFE_INTEGER],
  maxCadNodes: [1, Number.MAX_SAFE_INTEGER],
  maxCadFacets: [1, Number.MAX_SAFE_INTEGER],
  maxChemChars: [1, Number.MAX_SAFE_INTEGER],
  maxMathChars: [1, Number.MAX_SAFE_INTEGER],
  maxDrawingFacets: [1, Number.MAX_SAFE_INTEGER],
  maxBatchRequests: [1, MAX_BATCH_REQUESTS],
  batchConcurrency: [1, MAX_BATCH_CONCURRENCY]
};
function checkValue(key, value, source) {
  const fail = (why) => {
    throw new RenderError("E_CONFIG", `${source}: ${key} ${why}`);
  };
  switch (key) {
    case "browser":
    case "cacheDir":
    case "texBundleUrl":
    case "rasterFont":
      if (typeof value !== "string" || value === "")
        return fail("must be a non-empty string");
      return value;
    case "timeoutMs":
    case "maxSourceBytes":
    case "maxMemoryMb":
    case "imageTimeoutMs":
    case "profileRemoveMs":
    case "maxImageBytes":
    case "maxCadNodes":
    case "maxCadFacets":
    case "maxChemChars":
    case "maxMathChars":
    case "maxDrawingFacets":
    case "maxBatchRequests":
    case "batchConcurrency": {
      const [low, high] = NUMBER_RANGES[key];
      if (!inRange(value, { min: low, max: high, integer: true })) {
        return fail(`must be a whole number from ${low} to ${high}, got ${String(value)}`);
      }
      return value;
    }
    case "allowNetwork":
      if (typeof value !== "string" || !NETWORK_POLICIES.includes(value)) {
        return fail(`must be one of ${NETWORK_POLICIES.join(", ")}`);
      }
      return value;
    case "assetsUrl":
      return checkAssetsUrl(value, `${source}: ${key}`);
  }
}
function fromEnvText(key, text, envName) {
  if (key in NUMBER_RANGES) {
    if (!/^\d+$/.test(text)) {
      const [low, high] = NUMBER_RANGES[key];
      throw new RenderError("E_CONFIG", `${envName}: ${key} must be a whole number from ${low} to ${high}, got "${text}"`);
    }
    return checkValue(key, Number(text), envName);
  }
  return checkValue(key, text, envName);
}
var ENV_KEYS = {
  browser: ENV.browser,
  cacheDir: ENV.cacheDir,
  texBundleUrl: ENV.texBundleUrl,
  timeoutMs: ENV.timeoutMs,
  maxSourceBytes: ENV.maxSourceBytes,
  maxMemoryMb: ENV.maxMemoryMb,
  allowNetwork: ENV.allowNetwork,
  assetsUrl: ENV.assetsUrl,
  rasterFont: ENV.rasterFont,
  imageTimeoutMs: ENV.imageTimeoutMs,
  profileRemoveMs: ENV.profileRemoveMs,
  maxImageBytes: ENV.maxImageBytes,
  maxCadNodes: ENV.maxCadNodes,
  maxCadFacets: ENV.maxCadFacets,
  maxChemChars: ENV.maxChemChars,
  maxMathChars: ENV.maxMathChars,
  maxDrawingFacets: ENV.maxDrawingFacets,
  maxBatchRequests: ENV.maxBatchRequests,
  batchConcurrency: ENV.batchConcurrency
};
async function readConfigFile(filePath, explicit, d) {
  let text;
  try {
    text = await d.readFile(filePath);
  } catch (err) {
    const code = err.code;
    if (code === "ENOENT" && !explicit)
      return {};
    throw new RenderError("E_CONFIG", `cannot read config file ${filePath}: ${err.message}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new RenderError("E_CONFIG", `config file ${filePath} is not valid JSON: ${err.message}`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new RenderError("E_CONFIG", `config file ${filePath} must hold a JSON object`);
  }
  const known = new Set(Object.keys(ENV_KEYS));
  for (const key of Object.keys(parsed)) {
    if (!known.has(key))
      throw new RenderError("E_CONFIG", `config file ${filePath} has an unknown key: ${key}`);
  }
  return parsed;
}
async function loadConfig(options = {}, deps = {}) {
  const d = {
    env: process.env,
    platform: process.platform,
    homedir: osHomedir(),
    readFile: (p) => fsReadFile(p, "utf8"),
    engineVersion: ENGINE_VERSION,
    ...deps
  };
  if (typeof options !== "object" || options === null || Array.isArray(options)) {
    throw new RenderError("E_CONFIG", "the configuration must be an object");
  }
  for (const key of Object.keys(options)) {
    if (!(key in ENV_KEYS))
      throw new RenderError("E_CONFIG", `call option: unknown key ${key}`);
  }
  const explicitPath = nonEmpty(d.env[ENV.configFile]);
  const filePath = explicitPath ?? defaultConfigPath(d);
  const fromFile = await readConfigFile(filePath, explicitPath !== void 0, d);
  const base = defaults(d.engineVersion);
  const resolved = { ...base };
  for (const key of Object.keys(ENV_KEYS)) {
    const fileValue = fromFile[key];
    if (fileValue !== void 0)
      resolved[key] = checkValue(key, fileValue, filePath);
  }
  for (const key of Object.keys(ENV_KEYS)) {
    const envName = ENV_KEYS[key];
    const text = nonEmpty(d.env[envName]);
    if (text !== void 0)
      resolved[key] = fromEnvText(key, text, envName);
  }
  for (const key of Object.keys(options)) {
    const value = options[key];
    if (value !== void 0)
      resolved[key] = checkValue(key, value, "call option");
  }
  if (resolved.cacheDir === void 0) {
    const p = d.platform === "win32" ? path.win32 : path.posix;
    resolved.cacheDir = p.join(platformBaseDir(d, "cache"), APP_FOLDER);
  }
  return resolved;
}

export {
  RESVG_WASM_FILE,
  bundledFontPathIn,
  readAsset,
  DEFAULT_ASSETS_URL,
  DEFAULT_PROFILE_REMOVE_MS,
  loadConfig
};
