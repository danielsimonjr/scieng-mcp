import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);

// node_modules/@danielsimonjr/sciengjs/dist/vcd/sample.js
var HEX_DIGITS = "0123456789abcdef";
function hexOf(bits) {
  let out = "";
  for (let end = bits.length % 4 || 4; end <= bits.length; end += 4) {
    const digit = bits.slice(Math.max(0, end - 4), end);
    if (digit.includes("x"))
      out += "x";
    else if (digit.includes("z"))
      out += "z";
    else
      out += HEX_DIGITS.charAt(Number.parseInt(digit, 2));
  }
  return out;
}
function sampleSignal(signal, window) {
  const { times, values } = signal;
  const cells = [];
  let hidden;
  let value = signal.initial;
  let next = 0;
  for (let start = window.from; start < window.to; start += window.step) {
    while (next < times.length && times[next] <= start) {
      value = values[next];
      next += 1;
    }
    cells.push(value);
    if (hidden === void 0 && next + 1 < times.length && times[next + 1] <= start + window.step)
      hidden = start;
  }
  return { cells, hidden };
}
function sampleVcd(dump) {
  const warnings = [...dump.warnings];
  const rows = dump.signals.map((signal) => {
    const { cells, hidden } = sampleSignal(signal, dump.window);
    if (hidden !== void 0) {
      warnings.push(`signal ${signal.variable.path}: 2 or more changes in one cell, first in the cell at time ${hidden}; a smaller step shows each value`);
    }
    return { name: signal.name, path: signal.variable.path, size: signal.variable.size, cells };
  });
  return { window: dump.window, rows, warnings };
}
function levelOf(value) {
  return value ?? "x";
}
function waveText(row) {
  const data = [];
  let wave = "";
  let lastKey;
  for (const value of row.cells) {
    const bus = row.size > 1 && value !== void 0;
    const char = bus ? "=" : levelOf(value);
    const key = bus ? `=${value}` : char;
    if (key === lastKey) {
      wave += ".";
    } else {
      wave += char;
      if (bus)
        data.push(hexOf(value));
    }
    lastKey = key;
  }
  return row.size === 1 ? { wave } : { wave, data };
}
var LEVEL_KINDS = { "0": "low", "1": "high", x: "unknown", z: "highZ" };
function runsOf(row) {
  const runs = [];
  let last;
  let lastValue;
  row.cells.forEach((value, index) => {
    const bus = row.size > 1 && value !== void 0;
    const kind = bus ? "bus" : LEVEL_KINDS[levelOf(value)];
    if (last !== void 0 && last.kind === kind && (!bus || value === lastValue)) {
      last.length += 1;
    } else {
      last = { kind, start: index, length: 1, gaps: [], fill: bus ? 2 : 0, arrow: false, ...bus ? { label: hexOf(value) } : {} };
      runs.push(last);
    }
    lastValue = value;
  });
  return runs;
}
function sampleToDiagram(sample) {
  const rows = sample.rows.map((row) => ({ type: "signal", name: row.name, runs: runsOf(row), cells: row.cells.length, period: 1, phase: 0 }));
  const { from, to, step } = sample.window;
  return { rows, columns: Math.ceil((to - from) / step), groupDepth: 0, warnings: sample.warnings };
}

export {
  hexOf,
  sampleVcd,
  waveText,
  sampleToDiagram
};
