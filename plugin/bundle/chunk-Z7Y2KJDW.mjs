import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  groupHasLiveProcess,
  isRecordedBrowser,
  reapJob,
  waitForGroupsGone
} from "./chunk-TZ3H5FX7.mjs";
import {
  forgetBrowser,
  hasProfileRoot,
  launchBrowser,
  makeOwnJobFolder,
  makeProfile,
  parentRecordCheck,
  recordBrowser,
  removeProfile
} from "./chunk-FVSIYCRW.mjs";
import {
  DEFAULT_PROFILE_REMOVE_MS
} from "./chunk-NLA5H3K4.mjs";
import {
  DEFAULT_QUALITY,
  MAX_DEVICE_PIXELS,
  MAX_SIDE,
  checkImageSize
} from "./chunk-PKXHKCPH.mjs";
import {
  sleep,
  startTimer
} from "./chunk-GV4YAMIC.mjs";
import {
  RenderError,
  withCleanupFailure
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/browser/render.js
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { basename, join } from "node:path";

// node_modules/@danielsimonjr/sciengjs/dist/browser/cdp.js
var SOCKET_CLOSED_MESSAGE = "the DevTools socket closed";
function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return void 0;
  }
}
function errorText(error) {
  if (typeof error === "object" && error !== null) {
    const message = error.message;
    if (typeof message === "string") {
      return message;
    }
  }
  return JSON.stringify(error);
}
var CdpConnection = class {
  socket;
  closed = false;
  nextId = 1;
  pending = /* @__PURE__ */ new Map();
  eventHandlers = [];
  deadline;
  constructor(socket) {
    this.socket = socket;
    socket.addEventListener("message", (ev) => {
      this.handleMessageData(ev.data);
    });
    socket.addEventListener("close", () => {
      this.handleSocketClose();
    });
  }
  /** Sets the default deadline (a Date.now() time) of each later request that names no deadline of its own. */
  setDeadline(deadline) {
    this.deadline = deadline;
  }
  /** The count of requests that wait for a reply. */
  pendingCount() {
    return this.pending.size;
  }
  /**
   * Sends one request. A request with no reply before its deadline rejects with E_TIMEOUT, and its pending entry
   * is removed, so that a late reply is ignored.
   */
  send(method, params, sessionId, deadline = this.deadline) {
    if (this.closed) {
      return Promise.reject(new Error(SOCKET_CLOSED_MESSAGE));
    }
    const id = this.nextId++;
    const payload = {
      id,
      method,
      params: params ?? {}
    };
    if (sessionId !== void 0) {
      payload.sessionId = sessionId;
    }
    return new Promise((resolve, reject) => {
      const timer = deadline === void 0 ? void 0 : startTimer(() => {
        this.pending.delete(id);
        reject(new RenderError("E_TIMEOUT", `the browser did not answer ${method} in time`));
      }, Math.max(0, Math.ceil(deadline - Date.now())));
      this.pending.set(id, { resolve, reject, timer });
      this.socket.send(JSON.stringify(payload));
    });
  }
  on(method, sessionId, handler) {
    this.eventHandlers.push({ method, sessionId, handler });
  }
  close() {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.rejectAllPending();
    this.socket.close();
  }
  handleMessageData(data) {
    if (typeof data !== "string") {
      return;
    }
    const parsed = safeJsonParse(data);
    if (parsed === null || typeof parsed !== "object") {
      return;
    }
    const message = parsed;
    if (typeof message.id === "number") {
      const pending = this.pending.get(message.id);
      if (pending === void 0) {
        return;
      }
      this.pending.delete(message.id);
      clearTimeout(pending.timer);
      if (message.error !== void 0 && message.error !== null) {
        pending.reject(new Error(errorText(message.error)));
      } else {
        pending.resolve(message.result);
      }
      return;
    }
    if (typeof message.method !== "string") {
      return;
    }
    const eventSessionId = typeof message.sessionId === "string" ? message.sessionId : void 0;
    for (const entry of this.eventHandlers) {
      if (entry.method === message.method && entry.sessionId === eventSessionId) {
        entry.handler(message.params);
      }
    }
  }
  handleSocketClose() {
    this.closed = true;
    this.rejectAllPending();
  }
  rejectAllPending() {
    for (const pending of Array.from(this.pending.values())) {
      clearTimeout(pending.timer);
      pending.reject(new Error(SOCKET_CLOSED_MESSAGE));
    }
    this.pending.clear();
  }
};
function runtimeSocket(address) {
  return new WebSocket(address);
}
function connectCdp(address, deadline, makeSocket = runtimeSocket, context) {
  const started = Date.now();
  const socket = makeSocket(address);
  return new Promise((resolve, reject) => {
    let settled = false;
    const settle = (fn) => {
      if (settled)
        return;
      settled = true;
      clearTimeout(timer);
      fn();
    };
    const timer = startTimer(() => {
      settle(() => {
        socket.close();
        const waited = ((Date.now() - started) / 1e3).toFixed(1);
        const more = context === void 0 ? "" : `; ${context()}`;
        reject(new RenderError("E_TIMEOUT", `the DevTools socket ${address} did not open in time: it waited ${waited} s${more}`));
      });
    }, Math.max(0, Math.ceil(deadline - Date.now())));
    socket.addEventListener("open", () => settle(() => resolve(new CdpConnection(socket))));
    const fail = () => settle(() => reject(new RenderError("E_STAGE_MISSING", `cannot open the DevTools socket ${address}`)));
    socket.addEventListener("error", fail);
    socket.addEventListener("close", fail);
  });
}

// node_modules/@danielsimonjr/sciengjs/dist/browser/element.js
var ELEMENT_FINDER = "function (selector) { let found; try { found = this.querySelectorAll(selector); } catch (err) { return { invalid: String(err && err.message ? err.message : err) }; } if (found.length === 0) return { count: 0 }; const box = found[0].getBoundingClientRect(); return { count: found.length, x: box.x + window.scrollX, y: box.y + window.scrollY, width: box.width, height: box.height }; }";
var MAX_REASON_CHARS = 200;
function isNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}
function plainReason(text) {
  const flat = text.replace(/[\x00-\x1f\x7f-\x9f]/g, " ").replace(new RegExp("\\p{Zl}|\\p{Zp}", "gu"), " ");
  return flat.length > MAX_REASON_CHARS ? `${flat.slice(0, MAX_REASON_CHARS)}...` : flat;
}
function checkElementReport(selector, report, scale) {
  const quoted = JSON.stringify(selector);
  if (typeof report !== "object" || report === null) {
    throw new RenderError("E_INTERNAL", "the page gave no report for the element");
  }
  const found = report;
  if (typeof found.invalid === "string") {
    throw new RenderError("E_INPUT", `the selector ${quoted} is not a valid CSS selector: ${plainReason(found.invalid)}`);
  }
  if (found.count === 0) {
    throw new RenderError("E_INPUT", `no element matches the selector ${quoted}`);
  }
  const { count, x, y, width, height } = found;
  if (!isNumber(count) || !Number.isInteger(count) || count < 1 || !isNumber(x) || !isNumber(y) || !isNumber(width) || !isNumber(height)) {
    throw new RenderError("E_INTERNAL", "the page gave a report for the element that has no box");
  }
  if (width <= 0 || height <= 0) {
    throw new RenderError("E_INPUT", `the element for the selector ${quoted} has no size`);
  }
  if (x < 0 || y < 0) {
    throw new RenderError("E_INPUT", `the element for the selector ${quoted} starts outside the page, at x ${x} and y ${y}`);
  }
  const clip = { x, y, width: Math.ceil(width), height: Math.ceil(height) };
  if (clip.width > MAX_SIDE || clip.height > MAX_SIDE) {
    throw new RenderError("E_LIMIT", `the element for the selector ${quoted} is ${clip.width} by ${clip.height} CSS pixels; a side must not be more than ${MAX_SIDE}`);
  }
  if (clip.width * scale * (clip.height * scale) > MAX_DEVICE_PIXELS) {
    throw new RenderError("E_LIMIT", `the png of the element for the selector ${quoted} must not have more than ${MAX_DEVICE_PIXELS} device pixels; the element is ${clip.width} by ${clip.height} CSS pixels at scale ${scale}`);
  }
  const warnings = count > 1 ? [`the selector ${quoted} matches ${count} elements; the png shows the first one`] : [];
  return { clip, warnings };
}

// node_modules/@danielsimonjr/sciengjs/dist/browser/flags.js
var SOFTWARE_GL_FLAGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
function forcedBrowserFlags(input) {
  return [
    "--headless=new",
    // The DevTools port is an ephemeral loopback port. Another local process of the same user can reach it while the
    // render runs. A pipe (--remote-debugging-pipe) closes that route, but it needs extra file descriptors and
    // replaces the port file, so the client keeps the port. The port lives only for one render.
    "--remote-debugging-port=0",
    `--user-data-dir=${input.profileDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--do-not-de-elevate",
    "--disable-breakpad",
    "--disable-crash-reporter",
    `--proxy-server=http://127.0.0.1:${input.proxyPort}`,
    "--proxy-bypass-list=<-loopback>",
    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
    // WebRTC sends no UDP datagram. The tested build reads the first name; an older build reads the second.
    "--webrtc-ip-handling-policy=disable_non_proxied_udp",
    "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
    // No QUIC: no HTTP/3 and no WebTransport session uses UDP.
    "--disable-quic",
    // The browser makes no request of its own: no background service, no component update, no sync, no ping.
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-sync",
    "--no-pings",
    "--disable-component-extensions-with-background-pages",
    // Linux containers often have a small /dev/shm. The browser then writes its shared memory to the temp folder.
    "--disable-dev-shm-usage",
    ...input.softwareGl === true ? SOFTWARE_GL_FLAGS : []
  ];
}

// node_modules/@danielsimonjr/sciengjs/dist/browser/proxy.js
import { once } from "node:events";
import { createServer as createHttpServer } from "node:http";
function hostOf(target) {
  if (/^https?:\/\//i.test(target)) {
    try {
      return new URL(target).hostname;
    } catch {
      return target;
    }
  }
  const colon = target.lastIndexOf(":");
  return colon > 0 ? target.slice(0, colon) : target;
}
var REFUSED = "HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n";
async function startRefusingProxy() {
  const log = [];
  const sockets = /* @__PURE__ */ new Set();
  const server = createHttpServer((req, res) => {
    log.push(hostOf(req.url ?? ""));
    res.writeHead(403, { Connection: "close", "Content-Length": "0" });
    res.end();
  });
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("error", () => {
    });
    socket.on("close", () => sockets.delete(socket));
  });
  server.on("connect", (req, socket) => {
    log.push(hostOf(req.url ?? ""));
    socket.on("error", () => {
    });
    socket.end(REFUSED);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("the refusing proxy has no TCP address");
  }
  return {
    port: address.port,
    attempts: () => [...log],
    close: () => closeServer(server, sockets)
  };
}
function closeServer(server, sockets) {
  for (const socket of sockets)
    socket.destroy();
  return new Promise((resolve, reject) => {
    server.close((err) => err ? reject(err) : resolve());
  });
}

// node_modules/@danielsimonjr/sciengjs/dist/browser/render.js
var MAX_BLOCKED_URLS = 1e3;
var MAX_BLOCKED_URL_CHARS = 2048;
var PAGE_URL = "http://sciengjs-page.invalid/";
var FAVICON_URL = "http://sciengjs-page.invalid/favicon.ico";
var PAGE_SHARE = 0.8;
var POLL_MS = 100;
var PORT_FILE = "DevToolsActivePort";
var COMPAT_LAYER_VARIABLE = "__COMPAT_LAYER";
var HELD_READ_CODES = /* @__PURE__ */ new Set(["EBUSY", "EPERM", "ENOENT"]);
var IS_WINDOWS = process.platform === "win32";
function watchChild(child, browser) {
  const state = { browser, exited: false, code: null, signal: null };
  child.once("error", (err) => {
    state.error = err;
  });
  child.once("exit", (code, signal) => {
    state.exited = true;
    state.code = code;
    state.signal = signal;
  });
  return state;
}
function portTimeoutMessage(wait) {
  const file = wait.fileSeen ? `the port file existed${wait.readError === void 0 ? "" : ` (last read error ${wait.readError})`}` : "the port file never existed";
  const entries = wait.entries.length === 0 ? "none" : wait.entries.slice(0, 20).join(", ");
  return `the browser did not publish its DevTools port in time: the launch came ${(wait.launchMs / 1e3).toFixed(1)} s after the render start, the wait took ${(wait.waitedMs / 1e3).toFixed(1)} s, ${file}, the browser ${wait.running ? "is still running" : "has exited"}, and the profile holds: ${entries}`;
}
function profileEntries(profile) {
  try {
    return readdirSync(profile);
  } catch (err) {
    return [`(cannot read: ${err.code ?? "error"})`];
  }
}
async function waitForBrowser(profile, state, deadline, launchMs) {
  const file = join(profile, PORT_FILE);
  const started = Date.now();
  let fileSeen = false;
  let readError;
  for (; ; ) {
    if (state.error !== void 0) {
      throw new RenderError("E_STAGE_MISSING", `cannot start the browser at ${state.browser}: ${state.error.message}`);
    }
    if (state.exited) {
      throw new RenderError("E_STAGE_MISSING", `the browser exited with ${state.code ?? state.signal} before it published its DevTools port`);
    }
    if (existsSync(file)) {
      fileSeen = true;
      try {
        const lines = readFileSync(file, "utf8").split(/\r?\n/);
        const port = Number(lines[0]);
        if (Number.isInteger(port) && port > 0 && (lines[1] ?? "") !== "") {
          return `ws://127.0.0.1:${port}${lines[1]}`;
        }
      } catch (err) {
        readError = err.code ?? "";
        if (!HELD_READ_CODES.has(readError))
          throw err;
      }
    }
    if (Date.now() >= deadline) {
      const wait = { launchMs, waitedMs: Date.now() - started, fileSeen, running: !state.exited, entries: profileEntries(profile) };
      if (readError !== void 0)
        wait.readError = readError;
      throw new RenderError("E_TIMEOUT", portTimeoutMessage(wait));
    }
    await sleep(POLL_MS);
  }
}
async function withDeadline(work, deadline, message) {
  let timer;
  const expired = new Promise((_, reject) => {
    timer = startTimer(() => reject(new RenderError("E_TIMEOUT", typeof message === "string" ? message : message())), Math.max(0, Math.ceil(deadline - Date.now())));
  });
  try {
    return await Promise.race([work, expired]);
  } finally {
    clearTimeout(timer);
  }
}
var REMOVE_PEER_INTERFACES = '(() => { for (const name of Object.getOwnPropertyNames(globalThis)) { if (/^(webkit)?RTC[A-Za-z]*$/.test(name) || name === "WebTransport" || name === "WebTransportError") { try { delete globalThis[name]; } catch {} } } })();';
var Interceptor = class {
  blocked = [];
  blockedCount = 0;
  faults = [];
  guarded = /* @__PURE__ */ new Set();
  sessions = /* @__PURE__ */ new Map();
  failedTargets = /* @__PURE__ */ new Map();
  sessionWaiters = /* @__PURE__ */ new Map();
  cdp;
  html;
  pinned;
  policy;
  constructor(cdp, html, pinned, policy) {
    this.cdp = cdp;
    this.html = html;
    this.pinned = pinned;
    this.policy = policy;
  }
  record = (err) => {
    this.faults.push(err instanceof Error ? err : new Error(String(err)));
  };
  /**
   * Intercepts every request of the session and auto-attaches its child targets (frames in another process,
   * workers, pop-ups) paused, so that each child is guarded the same way before it runs. A dedicated worker has no
   * Fetch domain: the session of its page intercepts its requests.
   */
  async guard(sessionId, type = "page") {
    if (this.guarded.has(sessionId))
      return;
    this.guarded.add(sessionId);
    const cdp = this.cdp;
    cdp.on("Fetch.requestPaused", sessionId, (params) => this.paused(sessionId, params));
    cdp.on("Target.attachedToTarget", sessionId, (params) => this.attached(params));
    if (type !== "worker")
      await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] }, sessionId);
    if (type === "page" || type === "iframe") {
      await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: REMOVE_PEER_INTERFACES, runImmediately: true }, sessionId);
    }
    await cdp.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sessionId);
  }
  /** Guards a new child target, then lets it run. A child that cannot be guarded fails the render. */
  attached(params) {
    const { sessionId, targetInfo } = params;
    this.guard(sessionId, targetInfo.type).then(() => {
      this.sessions.set(targetInfo.targetId, sessionId);
      this.sessionWaiters.get(targetInfo.targetId)?.resolve(sessionId);
      return this.cdp.send("Runtime.runIfWaitingForDebugger", {}, sessionId);
    }).catch((err) => {
      const cause = err instanceof Error ? err : new Error(String(err));
      this.failedTargets.set(targetInfo.targetId, cause);
      this.sessionWaiters.get(targetInfo.targetId)?.reject(cause);
      this.record(err);
    });
  }
  /** The session of a target, once the target is attached and guarded. */
  sessionOf(targetId) {
    const known = this.sessions.get(targetId);
    if (known !== void 0)
      return Promise.resolve(known);
    const failed = this.failedTargets.get(targetId);
    if (failed !== void 0)
      return Promise.reject(failed);
    return new Promise((resolve, reject) => this.sessionWaiters.set(targetId, { resolve, reject }));
  }
  paused(sessionId, params) {
    const cdp = this.cdp;
    const paused = params;
    if (paused.request.url === FAVICON_URL) {
      cdp.send("Fetch.fulfillRequest", { requestId: paused.requestId, responseCode: 204, responseHeaders: [], body: "" }, sessionId).catch(this.record);
      return;
    }
    if (paused.request.url === PAGE_URL) {
      cdp.send("Fetch.fulfillRequest", {
        requestId: paused.requestId,
        responseCode: 200,
        responseHeaders: [
          { name: "Content-Type", value: "text/html; charset=utf-8" },
          ...this.policy === void 0 ? [] : [{ name: "Content-Security-Policy", value: this.policy }]
        ],
        body: Buffer.from(this.html, "utf8").toString("base64")
      }, sessionId).catch(this.record);
      return;
    }
    const asset = this.pinned.get(paused.request.url);
    if (asset !== void 0) {
      cdp.send("Fetch.fulfillRequest", {
        requestId: paused.requestId,
        responseCode: 200,
        // A module script and a script with integrity are cross-origin requests, so the reply allows any origin.
        responseHeaders: [
          { name: "Content-Type", value: asset.mime },
          { name: "Access-Control-Allow-Origin", value: "*" }
        ],
        body: Buffer.from(asset.bytes).toString("base64")
      }, sessionId).catch(this.record);
      return;
    }
    this.blockedCount++;
    if (this.blocked.length < MAX_BLOCKED_URLS)
      this.blocked.push(paused.request.url.slice(0, MAX_BLOCKED_URL_CHARS));
    cdp.send("Fetch.failRequest", { requestId: paused.requestId, errorReason: "BlockedByClient" }, sessionId).catch(this.record);
  }
};
async function capturePage(cdp, req, deadline, context) {
  const began = Date.now();
  const step = { name: "Target.setAutoAttach", at: began, began, done: [], faults: [], away: () => void 0 };
  const away = new Promise((_, reject) => {
    step.away = reject;
  });
  away.catch(() => void 0);
  return withDeadline(Promise.race([capture(cdp, req, step), away]), deadline, () => {
    const now = Date.now();
    return describeCaptureTimeout({
      step: step.name,
      stepMs: now - step.at,
      done: step.done,
      elapsedMs: now - began,
      leftAtStartMs: deadline - began,
      lateMs: now - deadline,
      fault: step.faults[0]?.message,
      context: context?.()
    });
  });
}
function describeCaptureTimeout(facts) {
  const seconds = (ms) => (Math.max(0, ms) / 1e3).toFixed(1);
  const cause = facts.fault === void 0 ? "" : `; the browser rejected a page request: ${facts.fault}`;
  const earlier = facts.done.length === 0 ? "" : `; earlier steps: ${facts.done.map((d) => `${d.name} ${seconds(d.ms)} s`).join(", ")}`;
  const budget = `; the capture ran ${seconds(facts.elapsedMs)} s of the ${seconds(facts.leftAtStartMs)} s that were left when it began`;
  const late = `; the timer fired ${Math.max(0, Math.round(facts.lateMs))} ms after the deadline`;
  const more = facts.context === void 0 ? "" : `; ${facts.context}`;
  return `the page did not load in time: the capture was at the step "${facts.step}" for ${seconds(facts.stepMs)} s${cause}${earlier}${budget}${late}${more}`;
}
function navigationCause(reason) {
  if (reason === "metaTagRefresh" || reason === "httpHeaderRefresh")
    return "a refresh";
  if (reason.startsWith("formSubmission"))
    return "a form submit";
  if (reason === "reload")
    return "a reload";
  return "a script or a link";
}
function samePage(url) {
  return url === PAGE_URL || url.startsWith(PAGE_URL + "#");
}
async function capture(cdp, req, step) {
  const enter = (name) => {
    const now = Date.now();
    step.done.push({ name: step.name, ms: now - step.at });
    step.name = name;
    step.at = now;
  };
  const guard = new Interceptor(cdp, req.html, req.pinned ?? /* @__PURE__ */ new Map(), req.policy);
  step.faults = guard.faults;
  cdp.on("Target.attachedToTarget", void 0, (params) => {
    const { sessionId, targetInfo } = params;
    if (targetInfo.type === "page") {
      guard.attached(params);
    } else {
      cdp.send("Runtime.runIfWaitingForDebugger", {}, sessionId).catch(guard.record);
    }
  });
  await cdp.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
  enter("Target.createTarget");
  const target = await cdp.send("Target.createTarget", { url: "about:blank" });
  enter("the guard of the page session");
  const s = await guard.sessionOf(target.targetId);
  let navigated = false;
  const awayFrom = (cause, url) => {
    step.away(new RenderError("E_INPUT", `the page navigated away from the document under capture by ${cause} to ${url.slice(0, 200)}; a page must not navigate`));
  };
  cdp.on("Page.frameRequestedNavigation", s, (params) => {
    const event = params;
    if (event.frameId !== target.targetId)
      return;
    if (event.reason !== "reload" && samePage(event.url))
      return;
    awayFrom(navigationCause(event.reason), event.url);
  });
  cdp.on("Page.frameNavigated", s, (params) => {
    const event = params;
    if (event.frame.parentId !== void 0 || event.frame.id !== target.targetId)
      return;
    if (!navigated) {
      if (event.frame.url === PAGE_URL)
        navigated = true;
      return;
    }
    awayFrom("a new document", event.frame.url);
  });
  const loads = /* @__PURE__ */ new Set();
  let onLoad;
  cdp.on("Page.lifecycleEvent", s, (params) => {
    const event = params;
    if (event.name === "load") {
      loads.add(event.loaderId);
      onLoad?.();
    }
  });
  enter("Page.enable");
  await cdp.send("Page.enable", {}, s);
  enter("Page.setLifecycleEventsEnabled");
  await cdp.send("Page.setLifecycleEventsEnabled", { enabled: true }, s);
  if (isScreenshot(req) && req.awaitDone !== true && req.fitToDiagram !== true) {
    enter("Emulation.setDeviceMetricsOverride");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: req.width, height: req.height, deviceScaleFactor: req.scale, mobile: false }, s);
  }
  enter("Page.navigate");
  const nav = await cdp.send("Page.navigate", { url: PAGE_URL }, s);
  if (nav.errorText !== void 0 && nav.errorText !== "") {
    throw new RenderError("E_INTERNAL", `the browser did not load the page: ${nav.errorText}`);
  }
  const loaderId = nav.loaderId ?? "";
  enter("waiting for the load event");
  if (!loads.has(loaderId)) {
    await new Promise((resolve) => {
      onLoad = () => {
        if (loads.has(loaderId))
          resolve();
      };
    });
  }
  enter("the output of the page");
  let bytes;
  let warnings;
  if (req.awaitReady === true) {
    const done = await awaitDoneReport(cdp, s);
    if (!done.ok)
      throw new RenderError(done.internal === true ? "E_INTERNAL" : "E_INPUT", done.message);
  }
  if (req.awaitDone === true) {
    const done = await awaitDoneReport(cdp, s);
    if (!done.ok)
      throw new RenderError(done.internal === true ? "E_INTERNAL" : "E_INPUT", done.message);
    if (req.format === "svg") {
      bytes = new TextEncoder().encode(done.svg);
    } else {
      bytes = await drawDiagram(cdp, s, req);
    }
  } else if (req.format === "pdf") {
    if (req.fitToDiagram === true)
      await fitPageToDiagram(cdp, s);
    bytes = await printPdf(cdp, s);
  } else if (isScreenshot(req) && req.fitToDiagram === true) {
    if (req.rasterUnits === true)
      await useRasterUnits(cdp, s);
    bytes = await drawDiagram(cdp, s, req);
  } else if (isScreenshot(req) && req.selector !== void 0) {
    const shot = await screenshotElement(cdp, s, req.selector, req);
    bytes = shot.bytes;
    warnings = shot.warnings;
  } else if (isScreenshot(req)) {
    const data = await cdp.send("Page.captureScreenshot", { ...encoding(req), captureBeyondViewport: false }, s);
    bytes = Buffer.from(data.data, "base64");
  } else if (req.format === "dom") {
    const reply = await cdp.send("Runtime.evaluate", { expression: "document.documentElement.outerHTML", returnByValue: true }, s);
    bytes = new TextEncoder().encode(typeof reply.result?.value === "string" ? reply.result.value : "");
  } else {
    throw new RenderError("E_INTERNAL", "the page format is not drawn by this stage");
  }
  if (guard.faults.length > 0) {
    throw new RenderError("E_INTERNAL", `the browser rejected a page request: ${guard.faults[0]?.message ?? "unknown"}`);
  }
  return { bytes, blocked: guard.blocked, blockedCount: guard.blockedCount, warnings };
}
function isScreenshot(req) {
  return req.format === "png" || req.format === "webp" || req.format === "jpeg";
}
function encoding(shot) {
  return shot.format === "png" ? { format: "png" } : { format: shot.format, quality: shot.quality ?? DEFAULT_QUALITY };
}
var RASTER_UNIT_FACTOR = 0.75;
var RASTER_UNITS_SCRIPT = `(() => { const e = document.querySelector("#sciengjs-diagram svg"); if (!e) return; for (const side of ["width", "height"]) { const len = e[side].baseVal; if (len.unitType >= 6 && len.unitType <= 10) len.newValueSpecifiedUnits(5, len.value * ${RASTER_UNIT_FACTOR}); } })()`;
async function useRasterUnits(cdp, s) {
  await cdp.send("Runtime.evaluate", { expression: RASTER_UNITS_SCRIPT }, s);
}
async function awaitDoneReport(cdp, s) {
  const expression = "new Promise((resolve) => { const poll = () => (window.__sciengDone ? resolve(window.__sciengDone) : setTimeout(poll, 50)); poll(); })";
  const reply = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, s);
  const value = reply.result?.value;
  if (reply.exceptionDetails !== void 0 || value === void 0) {
    throw new RenderError("E_INTERNAL", "the page did not report a result");
  }
  return value;
}
async function screenshotElement(cdp, s, selector, shot) {
  const scale = shot.scale;
  const root = await cdp.send("Runtime.evaluate", { expression: "document" }, s);
  const objectId = root.result?.objectId;
  if (objectId === void 0)
    throw new RenderError("E_INTERNAL", "the page has no document object");
  const reply = await cdp.send("Runtime.callFunctionOn", { objectId, functionDeclaration: ELEMENT_FINDER, arguments: [{ value: selector }], returnByValue: true }, s);
  if (reply.exceptionDetails !== void 0)
    throw new RenderError("E_INTERNAL", "the page did not report the element");
  const { clip, warnings } = checkElementReport(selector, reply.result?.value, scale);
  if (shot.format !== "png") {
    checkImageSize(shot.format, Math.round(clip.width * scale), Math.round(clip.height * scale), shot.maxMemoryMb ?? Number.POSITIVE_INFINITY);
  }
  const data = await cdp.send("Page.captureScreenshot", { ...encoding(shot), captureBeyondViewport: true, clip: { ...clip, scale: 1 } }, s);
  return { bytes: Buffer.from(data.data, "base64"), warnings };
}
async function diagramBox(cdp, s) {
  const expression = '(() => { const e = document.querySelector("#sciengjs-diagram svg"); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: Math.ceil(r.width), height: Math.ceil(r.height) }; })()';
  const reply = await cdp.send("Runtime.evaluate", { expression, returnByValue: true }, s);
  const box = reply.result?.value;
  return box === null || box === void 0 || box.width <= 0 || box.height <= 0 ? void 0 : box;
}
async function drawDiagram(cdp, s, req) {
  if (req.format === "svg" || req.format === "dom")
    throw new RenderError("E_INTERNAL", "an svg or dom is not drawn from a box");
  const box = await diagramBox(cdp, s);
  if (box === void 0)
    throw new RenderError("E_INPUT", "the diagram has no drawable size");
  if (req.format === "pdf") {
    await fitPageToDiagram(cdp, s);
    return printPdf(cdp, s);
  }
  if (req.format !== "png") {
    checkImageSize(req.format, Math.round(box.width * req.scale), Math.round(box.height * req.scale), req.maxMemoryMb ?? Number.POSITIVE_INFINITY);
  } else {
    if (Math.round(box.width * req.scale) < 1 || Math.round(box.height * req.scale) < 1) {
      throw new RenderError("E_INPUT", `the png of the diagram would have no pixel at scale ${req.scale}`);
    }
    if (box.width * req.scale * (box.height * req.scale) > MAX_DEVICE_PIXELS) {
      throw new RenderError("E_INPUT", `the png must not have more than ${MAX_DEVICE_PIXELS} device pixels`);
    }
  }
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: Math.ceil(box.x + box.width), height: Math.ceil(box.y + box.height), deviceScaleFactor: req.scale, mobile: false }, s);
  const fitted = await diagramBox(cdp, s) ?? box;
  const data = await cdp.send("Page.captureScreenshot", {
    ...encoding(req),
    captureBeyondViewport: false,
    clip: { x: fitted.x, y: fitted.y, width: fitted.width, height: fitted.height, scale: 1 }
  }, s);
  return Buffer.from(data.data, "base64");
}
async function fitPageToDiagram(cdp, s) {
  const box = await diagramBox(cdp, s);
  if (box === void 0)
    return;
  if (box.width > MAX_SIDE || box.height > MAX_SIDE) {
    throw new RenderError("E_LIMIT", `the diagram is ${box.width} by ${box.height} CSS pixels; a pdf page side must not be more than ${MAX_SIDE}`);
  }
  const css = `@page { size: ${box.width}px ${box.height}px; margin: 0 }`;
  await cdp.send("Runtime.evaluate", { expression: `(() => { const st = document.createElement("style"); st.textContent = ${JSON.stringify(css)}; document.head.appendChild(st); })()` }, s);
}
async function printPdf(cdp, s) {
  const data = await cdp.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true }, s);
  return Buffer.from(data.data, "base64");
}
function hasExited(child) {
  return child.exitCode !== null || child.signalCode !== null;
}
var EXIT_POLL_MS = 100;
function processGone(pid) {
  if (pid === void 0)
    return false;
  try {
    process.kill(pid, 0);
    return false;
  } catch (err) {
    return err.code === "ESRCH";
  }
}
function hasEnded(child) {
  return hasExited(child) || processGone(child.pid);
}
async function waitForExit(child, deadline) {
  if (hasEnded(child))
    return true;
  let timer;
  const exited = new Promise((resolve) => {
    child.once("exit", () => resolve(true));
    const poll = () => {
      if (processGone(child.pid))
        return resolve(true);
      const left = Math.max(0, Math.ceil(deadline - Date.now()));
      if (left === 0)
        return resolve(hasEnded(child));
      timer = startTimer(poll, Math.min(EXIT_POLL_MS, left));
    };
    poll();
  });
  const result = await exited;
  clearTimeout(timer);
  return result;
}
function killTree(child, deps = { windows: IS_WINDOWS, kill: process.kill.bind(process) }) {
  const pid = child.pid;
  if (pid === void 0)
    return;
  if (deps.windows) {
    if (hasExited(child))
      return;
    spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
    return;
  }
  try {
    deps.kill(-pid, "SIGKILL");
  } catch (err) {
    const code = err.code;
    if (code === "ESRCH" || code === "EPERM" && hasExited(child))
      return;
    throw err;
  }
}
async function stopBrowser(cdp, child, deadline) {
  cdp?.close();
  killTree(child);
  const end = Math.max(deadline, Date.now() + 1e3);
  if (!await waitForExit(child, end))
    return false;
  if (IS_WINDOWS || child.pid === void 0)
    return true;
  return (await waitForGroupsGone([child.pid], end)).length === 0;
}
function browserEnv(profile, base = process.env) {
  const env = {};
  for (const [name, value] of Object.entries(base)) {
    if (name.toUpperCase() !== COMPAT_LAYER_VARIABLE)
      env[name] = value;
  }
  env.BREAKPAD_DUMP_LOCATION = join(profile, "Crashpad");
  return env;
}
async function renderHtmlPage(req, deps = {}) {
  const profileRemoveMs = req.profileRemoveMs ?? DEFAULT_PROFILE_REMOVE_MS;
  if (!Number.isFinite(profileRemoveMs) || profileRemoveMs < 0) {
    throw new RenderError("E_CONFIG", `profileRemoveMs must be a number of milliseconds, got ${String(profileRemoveMs)}`);
  }
  const pageBudgetMs = Math.floor(req.timeoutMs * PAGE_SHARE);
  const cleanupBudgetMs = req.timeoutMs - pageBudgetMs;
  const deadline = Date.now() + pageBudgetMs;
  let proxy;
  let ownJob;
  let profile;
  let child;
  let state;
  let cdp;
  let result;
  let failed = false;
  let primary;
  try {
    proxy = await startRefusingProxy();
    if (!hasProfileRoot())
      ownJob = makeOwnJobFolder();
    profile = makeProfile(ownJob);
    req.onProfile?.(profile);
    try {
      child = await launchBrowser(req.browser, [...forcedBrowserFlags({ profileDir: profile, proxyPort: proxy.port, softwareGl: req.awaitReady === true }), "about:blank"], {
        stdio: "ignore",
        windowsHide: true,
        // On POSIX the browser leads a new process group, so that the cleanup can kill the whole tree.
        detached: !IS_WINDOWS,
        env: browserEnv(profile)
      });
    } catch (err) {
      throw new RenderError("E_STAGE_MISSING", `cannot start the browser at ${req.browser}: ${err.message}`);
    }
    if (child.pid !== void 0) {
      try {
        recordBrowser(child.pid, basename(req.browser), ownJob);
      } catch (err) {
        throw new RenderError("E_INTERNAL", `cannot record the browser id in the job folder: ${err.message}`);
      }
    }
    state = watchChild(child, req.browser);
    const launched = Date.now();
    const address = await waitForBrowser(profile, state, deadline, launched - (deadline - pageBudgetMs));
    const portMs = Date.now() - launched;
    const portSeconds = (portMs / 1e3).toFixed(1);
    const launch = state;
    const browserState = () => launch.exited ? `exited with ${launch.code ?? launch.signal}` : "is still running";
    const connecting = Date.now();
    cdp = await connectCdp(address, deadline, void 0, () => {
      const browser = launch.exited ? `exited with ${launch.code ?? launch.signal}` : "is still running";
      return `the browser published its port ${portSeconds} s after the launch, and the browser ${browser}`;
    });
    const socketSeconds = ((Date.now() - connecting) / 1e3).toFixed(1);
    cdp.setDeadline(deadline);
    result = await capturePage(cdp, req, deadline, () => `the browser published its port ${portSeconds} s after the launch, the socket opened ${socketSeconds} s later, and the browser ${browserState()}`);
  } catch (err) {
    failed = true;
    primary = err;
  }
  const cleanupDeadline = Date.now() + cleanupBudgetMs;
  let cleanupFailed = false;
  let cleanupFailure;
  const step = async (work) => {
    try {
      await work();
    } catch (err) {
      if (!cleanupFailed) {
        cleanupFailed = true;
        cleanupFailure = err;
      }
    }
  };
  const started = child;
  const mustStop = started !== void 0 && state?.error === void 0;
  let stopped = !mustStop;
  if (mustStop) {
    await step(async () => {
      stopped = await stopBrowser(cdp, started, cleanupDeadline);
      if (stopped && started.pid !== void 0)
        forgetBrowser(started.pid, ownJob);
    });
  }
  await step(async () => {
    await proxy?.close();
  });
  await step(async () => {
    if (profile !== void 0)
      await (deps.removeProfile ?? removeProfile)(profile, profileRemoveMs);
  });
  if (mustStop && !stopped) {
    await step(async () => {
      if (!hasEnded(started))
        throw new RenderError("E_INTERNAL", "the browser did not stop after it was killed");
      if (!IS_WINDOWS && started.pid !== void 0 && groupHasLiveProcess(started.pid)) {
        throw new RenderError("E_INTERNAL", "a helper process of the browser still runs after the browser was killed");
      }
      if (started.pid !== void 0)
        forgetBrowser(started.pid, ownJob);
    });
  }
  if (ownJob !== void 0) {
    const job = ownJob;
    await step(async () => {
      const problems = await (deps.reapJob ?? reapJob)(job, profileRemoveMs, {
        mustSweep: started !== void 0,
        isRecordedBrowser: parentRecordCheck(started === void 0 ? [] : [started], isRecordedBrowser)
      });
      if (problems.length > 0)
        throw new RenderError("E_INTERNAL", `cleanup of the job folder ${job} failed: ${problems.join("; ")}`);
    });
  }
  if (failed)
    throw cleanupFailed ? withCleanupFailure(primary, cleanupFailure) : primary;
  if (cleanupFailed && !hasProfileRoot())
    throw cleanupFailure;
  return result;
}

export {
  renderHtmlPage
};
