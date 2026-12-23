import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  sampleToDiagram,
  sampleVcd
} from "./chunk-R5HLRI25.mjs";
import {
  renderWaveDiagramSvg
} from "./chunk-6SAGKRTU.mjs";
import {
  readVcd
} from "./chunk-A6TTJBHP.mjs";
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/vcd/render.js
function readTime(options, name, min) {
  const value = options[name];
  if (value === void 0)
    return void 0;
  if (!Number.isSafeInteger(value) || value < min) {
    throw new RenderError("E_INPUT", `option ${name} must be a whole number from ${min} to ${Number.MAX_SAFE_INTEGER}`);
  }
  return value;
}
function readVcdOptions(options) {
  const out = {};
  if (options.signals !== void 0) {
    if (typeof options.signals !== "string")
      throw new RenderError("E_INPUT", "option signals must be a string");
    out.signals = options.signals;
  }
  const from = readTime(options, "from", 0);
  const to = readTime(options, "to", 1);
  const step = readTime(options, "step", 1);
  if (from !== void 0)
    out.from = from;
  if (to !== void 0)
    out.to = to;
  if (step !== void 0)
    out.step = step;
  return out;
}
function renderVcdSvg(source, options) {
  return renderWaveDiagramSvg(sampleToDiagram(sampleVcd(readVcd(source, options))));
}

export {
  readVcdOptions,
  renderVcdSvg
};
