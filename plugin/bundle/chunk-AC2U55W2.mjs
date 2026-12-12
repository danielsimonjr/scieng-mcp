import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  sleep,
  startTimer
} from "./chunk-GV4YAMIC.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/worker/thrown.js
var MAX_THROWN_TEXT = 1e3;
function describeThrown(value) {
  return cut(describe(value));
}
function describe(value) {
  if (value instanceof Error)
    return value.message !== "" ? value.message : value.name;
  if (value === null || value === void 0)
    return `a thrown ${String(value)}`;
  if (typeof value === "object") {
    const name = value.constructor?.name;
    const kind = typeof name === "string" && name !== "" && name !== "Object" ? name : "object";
    return `a thrown ${kind}: ${toJson(value)}`;
  }
  if (typeof value === "symbol")
    return `a thrown symbol: ${value.description ?? ""}`;
  return `a thrown ${typeof value}: ${String(value)}`;
}
function toJson(value) {
  const open = [];
  try {
    return JSON.stringify(value, function(_key, field) {
      while (open.length > 0 && open[open.length - 1] !== this)
        open.pop();
      if (typeof field === "bigint")
        return field.toString();
      if (typeof field === "symbol")
        return field.toString();
      if (typeof field === "object" && field !== null) {
        if (open.includes(field))
          return "[cycle]";
        open.push(field);
      }
      return field;
    }) ?? String(value);
  } catch {
    return Object.prototype.toString.call(value);
  }
}
function cut(text) {
  return text.length <= MAX_THROWN_TEXT ? text : `${text.slice(0, MAX_THROWN_TEXT - 3)}...`;
}

// node_modules/@danielsimonjr/sciengjs/dist/browser/profile.js
import { mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
var JOB_PREFIX = "sciengjs-job-";
var PROFILE_PREFIX = "sciengjs-browser-";
var HOLD_CODES = /* @__PURE__ */ new Set(["EBUSY", "EPERM", "ENOTEMPTY"]);
var RETRY_MS = 250;
var profileRoot;
function setProfileRoot(folder) {
  profileRoot = folder;
}
function hasProfileRoot() {
  return profileRoot !== void 0;
}
function makeOwnJobFolder() {
  return mkdtempSync(join(tmpdir(), JOB_PREFIX));
}
function makeProfile(root = profileRoot) {
  return mkdtempSync(join(root ?? tmpdir(), PROFILE_PREFIX));
}
var RECORD_NAME = /^browser-\d+\.pid$/;
var recordName = (pid) => `browser-${pid}.pid`;
function recordBrowser(pid, image, root = profileRoot) {
  if (root === void 0)
    return;
  writeFileSync(join(root, recordName(pid)), JSON.stringify({ pid, image }));
}
function forgetBrowser(pid, root = profileRoot) {
  if (root === void 0)
    return;
  rmSync(join(root, recordName(pid)), { force: true });
}
function readBrowserRecords(folder) {
  let names;
  try {
    names = readdirSync(folder);
  } catch (err) {
    if (err.code === "ENOENT")
      return { records: [], unreadable: [] };
    throw err;
  }
  const records = [];
  const unreadable = [];
  for (const file of names.filter((name) => RECORD_NAME.test(name))) {
    try {
      const value = JSON.parse(readFileSync(join(folder, file), "utf8"));
      if (!Number.isInteger(value.pid) || value.pid <= 0)
        throw new Error("the id is not a positive whole number");
      if (typeof value.image !== "string" || value.image === "")
        throw new Error("the image name is missing");
      records.push({ pid: value.pid, image: value.image });
    } catch (err) {
      unreadable.push({ file, reason: err.message });
    }
  }
  return { records, unreadable };
}
function singletonFolder(profile) {
  let target;
  try {
    target = readlinkSync(join(profile, "SingletonSocket"));
  } catch {
    return void 0;
  }
  return isAbsolute(target) ? dirname(target) : void 0;
}
async function removeProfile(profile, windowMs, remove = (path) => rmSync(path, { recursive: true, force: true })) {
  if (!Number.isFinite(windowMs) || windowMs < 0) {
    throw new RenderError("E_CONFIG", `the removal window of the browser profile must be a number of milliseconds, got ${String(windowMs)}`);
  }
  const singleton = singletonFolder(profile);
  if (singleton !== void 0)
    rmSync(singleton, { recursive: true, force: true });
  const deadline = Date.now() + windowMs;
  for (; ; ) {
    try {
      remove(profile);
      return;
    } catch (err) {
      const code = err.code;
      if (code === void 0 || !HOLD_CODES.has(code) || Date.now() >= deadline) {
        throw new RenderError("E_INTERNAL", `cannot remove the browser profile ${profile}: ${err.message}`);
      }
      await sleep(RETRY_MS);
    }
  }
}

// node_modules/@danielsimonjr/sciengjs/dist/browser/launcher.js
import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
var spawnHere = (file, args, options) => {
  try {
    return Promise.resolve(spawn(file, [...args], options));
  } catch (err) {
    return Promise.reject(err);
  }
};
var launcher = spawnHere;
function setBrowserLauncher(next) {
  launcher = next;
}
function launchBrowser(file, args, options) {
  return launcher(file, args, options);
}
function isLaunchRequest(message) {
  return typeof message === "object" && message !== null && message.kind === "launch";
}
var RemoteProcess = class extends EventEmitter {
  exitCode = null;
  signalCode = null;
  pid;
  constructor(pid) {
    super();
    this.pid = pid;
  }
};
function parentLauncher(port) {
  let next = 0;
  const waiting = /* @__PURE__ */ new Map();
  const running = /* @__PURE__ */ new Map();
  port.on("message", (event) => {
    if (event.kind === "launched") {
      const child = new RemoteProcess(event.pid);
      running.set(event.id, child);
      waiting.get(event.id)?.resolve(child);
      waiting.delete(event.id);
    } else if (event.kind === "launch-error") {
      waiting.get(event.id)?.reject(new Error(event.message));
      waiting.delete(event.id);
    } else if (event.kind === "exit") {
      const child = running.get(event.id);
      running.delete(event.id);
      if (child === void 0)
        return;
      child.exitCode = event.code;
      child.signalCode = event.signal;
      child.emit("exit", event.code, event.signal);
    }
  });
  port.unref();
  return (file, args, options) => new Promise((resolve, reject) => {
    const id = next++;
    waiting.set(id, { resolve, reject });
    port.postMessage({ kind: "launch", id, file, args: [...args], options });
  });
}
function serveLaunch(request, send) {
  let child;
  try {
    child = spawn(request.file, request.args, request.options);
  } catch (err) {
    send({ kind: "launch-error", id: request.id, message: err.message });
    return void 0;
  }
  child.once("error", (err) => {
    if (child.pid === void 0)
      send({ kind: "launch-error", id: request.id, message: err.message });
  });
  child.once("exit", (code, signal) => send({ kind: "exit", id: request.id, code, signal }));
  if (child.pid !== void 0)
    send({ kind: "launched", id: request.id, pid: child.pid });
  return child;
}
async function waitForExits(children, deadline) {
  const open = children.filter((child) => child.exitCode === null && child.signalCode === null && child.pid !== void 0);
  await Promise.all(open.map((child) => new Promise((resolve) => {
    const timer = startTimer(resolve, Math.max(0, Math.ceil(deadline - Date.now())));
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
  })));
  return open.filter((child) => child.exitCode === null && child.signalCode === null).map((child) => child.pid);
}
function parentRecordCheck(children, fallback) {
  return (record, folder) => {
    const child = children.find((entry) => entry.pid === record.pid);
    if (child === void 0)
      return fallback(record, folder);
    return child.exitCode === null && child.signalCode === null;
  };
}

export {
  describeThrown,
  JOB_PREFIX,
  setProfileRoot,
  hasProfileRoot,
  makeOwnJobFolder,
  makeProfile,
  recordBrowser,
  forgetBrowser,
  readBrowserRecords,
  removeProfile,
  setBrowserLauncher,
  launchBrowser,
  isLaunchRequest,
  parentLauncher,
  serveLaunch,
  waitForExits,
  parentRecordCheck
};
