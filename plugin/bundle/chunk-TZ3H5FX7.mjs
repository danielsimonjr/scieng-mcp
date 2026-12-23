import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readBrowserRecords,
  removeProfile
} from "./chunk-FVSIYCRW.mjs";
import {
  describeThrown
} from "./chunk-JOADKYUH.mjs";
import {
  sleep
} from "./chunk-GV4YAMIC.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/browser/processes.js
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
var IS_WINDOWS = process.platform === "win32";
var LIST_TIMEOUT_MS = 3e4;
var GUARD_TIMEOUT_MS = 15e3;
var GROUP_POLL_MS = 50;
function listProcesses() {
  const result = IS_WINDOWS ? spawnSync("powershell", [
    "-NoProfile",
    "-NonInteractive",
    "-Command",
    'Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId) $($_.CommandLine)" }'
  ], { encoding: "utf8", windowsHide: true, timeout: LIST_TIMEOUT_MS }) : spawnSync("ps", ["-axww", "-o", "pid=,args="], { encoding: "utf8", timeout: LIST_TIMEOUT_MS });
  if (result.error !== void 0 || result.status !== 0) {
    throw new Error(`cannot list the processes: ${result.error?.message ?? result.stderr}`);
  }
  const entries = [];
  for (const line of result.stdout.split(/\r?\n/)) {
    const match = /^\s*(\d+) ?(.*)$/.exec(line);
    if (match === null || match[2].trim() === "")
      continue;
    entries.push({ pid: Number(match[1]), commandLine: match[2] });
  }
  return entries;
}
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function holdsFolder(commandLine, folder) {
  return new RegExp(`${escapeRegExp(folder)}(?![A-Za-z0-9_-])`).test(commandLine);
}
function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === "EPERM";
  }
}
function processesHoldingFolder(folder) {
  return listProcesses().filter((entry) => holdsFolder(entry.commandLine, folder) && !entry.commandLine.includes("Get-CimInstance") && isRunning(entry.pid));
}
function isRecordedBrowser(record, folder) {
  if (process.platform === "linux") {
    let raw;
    try {
      raw = readFileSync(`/proc/${record.pid}/cmdline`, "utf8");
    } catch (err) {
      return err.code === "ENOENT" ? false : void 0;
    }
    return holdsFolder(raw.replaceAll(String.fromCharCode(0), " "), folder);
  }
  const result = IS_WINDOWS ? spawnSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", `(Get-CimInstance Win32_Process -Filter "ProcessId=${record.pid}").CommandLine`], { encoding: "utf8", windowsHide: true, timeout: GUARD_TIMEOUT_MS }) : spawnSync("ps", ["-p", String(record.pid), "-o", "args="], { encoding: "utf8", timeout: GUARD_TIMEOUT_MS });
  if (result.error !== void 0)
    return void 0;
  const text = result.stdout.trim();
  if (text === "")
    return result.status === (IS_WINDOWS ? 0 : 1) ? false : void 0;
  if (result.status !== 0)
    return void 0;
  return holdsFolder(text, folder);
}
function killProcessTrees(pids) {
  if (pids.length === 0)
    return;
  if (IS_WINDOWS) {
    spawnSync("taskkill", ["/T", "/F", ...pids.flatMap((pid) => ["/PID", String(pid)])], { stdio: "ignore", windowsHide: true });
    return;
  }
  for (const pid of pids) {
    try {
      process.kill(-pid, "SIGKILL");
    } catch (err) {
      const code = err.code;
      if (code !== "ESRCH" && code !== "EPERM")
        throw err;
    }
    try {
      process.kill(pid, "SIGKILL");
    } catch (err) {
      if (err.code !== "ESRCH")
        throw err;
    }
  }
}
function parseProcStat(text) {
  const end = text.lastIndexOf(")");
  if (end < 0)
    return void 0;
  const fields = text.slice(end + 1).trim().split(" ");
  const pgrp = Number(fields[2]);
  if (fields.length < 3 || fields[0] === "" || !Number.isInteger(pgrp))
    return void 0;
  return { state: fields[0], pgrp };
}
var REAL_PROC = {
  names: () => readdirSync("/proc"),
  read: (name) => readFileSync(`/proc/${name}/stat`, "utf8")
};
function liveInGroup(pgid, proc = REAL_PROC) {
  for (const name of proc.names()) {
    if (!/^\d+$/.test(name))
      continue;
    let text;
    try {
      text = proc.read(name);
    } catch {
      continue;
    }
    const stat = parseProcStat(text);
    if (stat !== void 0 && stat.pgrp === pgid && stat.state !== "Z" && stat.state !== "X")
      return true;
  }
  return false;
}
function groupHasLiveProcess(pgid) {
  if (IS_WINDOWS)
    return false;
  if (process.platform === "linux") {
    try {
      return liveInGroup(pgid);
    } catch {
    }
  }
  try {
    process.kill(-pgid, 0);
    return true;
  } catch (err) {
    const code = err.code;
    if (code === "ESRCH" || code === "EPERM")
      return false;
    throw err;
  }
}
async function waitForGroupsGone(pids, deadline) {
  let alive = pids.filter(groupHasLiveProcess);
  while (alive.length > 0 && Date.now() < deadline) {
    await sleep(GROUP_POLL_MS);
    alive = alive.filter(groupHasLiveProcess);
  }
  return alive;
}

// node_modules/@danielsimonjr/sciengjs/dist/browser/reap.js
import { readdirSync as readdirSync2, rmdirSync } from "node:fs";
var REAP_POLL_MS = 200;
var SWEEP_POLL_MS = REAP_POLL_MS;
var DEFAULT_REAP_DEPS = {
  listHolding: processesHoldingFolder,
  killTrees: killProcessTrees,
  waitForGroups: waitForGroupsGone,
  isRecordedBrowser,
  removeFolder: removeProfile,
  mustSweep: false
};
async function reapJob(jobDir, waitMs, deps = {}) {
  const call = { ...DEFAULT_REAP_DEPS, ...deps };
  const deadline = Date.now() + waitMs;
  if (readdirSync2(jobDir).length === 0) {
    const problems2 = call.mustSweep ? await sweepHolding(jobDir, deadline, call) : [];
    rmdirSync(jobDir);
    return problems2;
  }
  const problems = [];
  const sweepAt = Date.now() + waitMs / 2;
  try {
    const { records, unreadable } = readBrowserRecords(jobDir);
    for (const entry of unreadable)
      problems.push(`the record ${entry.file} cannot be read: ${entry.reason}`);
    const checks = records.map((record) => ({ pid: record.pid, owned: call.isRecordedBrowser(record, jobDir) }));
    const ids = checks.filter((check) => check.owned === true).map((check) => check.pid);
    if (checks.some((check) => check.owned === void 0)) {
      try {
        ids.push(...call.listHolding(jobDir).map((entry) => entry.pid).filter((pid) => !ids.includes(pid)));
      } catch (listErr) {
        problems.push(`cannot find the processes that hold the job folder ${jobDir}: ${messageOf(listErr)}`);
      }
    }
    if (ids.length > 0) {
      call.killTrees(ids);
      const alive = await call.waitForGroups(ids, deadline);
      if (alive.length > 0)
        problems.push(`the process groups ${alive.join(", ")} still hold a running process after the kill`);
    }
    if (call.mustSweep)
      problems.push(...await sweepHolding(jobDir, deadline, call));
  } catch (err) {
    problems.push(`cannot kill the recorded browsers of the job folder ${jobDir}: ${messageOf(err)}`);
  }
  let swept = false;
  for (; ; ) {
    try {
      await call.removeFolder(jobDir, 0);
      return problems;
    } catch (err) {
      if (Date.now() >= deadline) {
        problems.push(messageOf(err));
        return problems;
      }
      if (!swept && Date.now() >= sweepAt) {
        swept = true;
        try {
          const held = call.listHolding(jobDir);
          const order = [...held].sort((a, b) => Number(/--type=/.test(a.commandLine)) - Number(/--type=/.test(b.commandLine)));
          if (order.length > 0)
            call.killTrees(order.map((entry) => entry.pid));
        } catch (listErr) {
          problems.push(`cannot find the processes that hold the job folder ${jobDir}: ${messageOf(listErr)}`);
        }
      }
    }
    await sleep(REAP_POLL_MS);
  }
}
async function sweepHolding(jobDir, deadline, call) {
  const killed = /* @__PURE__ */ new Set();
  for (; ; ) {
    let held;
    try {
      held = call.listHolding(jobDir).map((entry) => entry.pid);
    } catch (err) {
      return [`cannot find the processes that hold the job folder ${jobDir}: ${messageOf(err)}`];
    }
    if (held.length === 0)
      return [];
    if (Date.now() >= deadline)
      return [`the processes that name the job folder ${jobDir} still run after the kill: ${held.join(", ")}`];
    const fresh = held.filter((pid) => !killed.has(pid));
    if (fresh.length > 0) {
      call.killTrees(fresh);
      for (const pid of fresh)
        killed.add(pid);
    }
    await sleep(SWEEP_POLL_MS);
  }
}
function messageOf(err) {
  return describeThrown(err);
}

export {
  isRecordedBrowser,
  groupHasLiveProcess,
  waitForGroupsGone,
  reapJob
};
