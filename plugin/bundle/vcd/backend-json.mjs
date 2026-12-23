import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  readVcdOptions
} from "../chunk-GN7SMXQJ.mjs";
import {
  sampleVcd,
  waveText
} from "../chunk-R5HLRI25.mjs";
import "../chunk-6SAGKRTU.mjs";
import "../chunk-INMI64TA.mjs";
import {
  joinWarnings,
  writeStructure
} from "../chunk-KVG6IIUM.mjs";
import {
  readVcd
} from "../chunk-A6TTJBHP.mjs";
import "../chunk-CW455UDL.mjs";
import {
  STRUCTURE_VERSION
} from "../chunk-SJ36Y2OS.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/vcd/structure.js
function vcdToStructure(dump, sample, signals) {
  return {
    schema: "waveform",
    version: STRUCTURE_VERSION,
    source: "vcd",
    ...dump.timescale === void 0 ? {} : { timescale: dump.timescale },
    start: dump.start,
    end: dump.end,
    scopes: dump.scopes,
    variables: dump.variables,
    window: dump.window,
    ...signals === void 0 ? {} : { selection: signals.split(",").map((item) => item.trim()) },
    signals: sample.rows.map((row) => ({ name: row.name, path: row.path, size: row.size, ...waveText(row) }))
  };
}

// node_modules/@danielsimonjr/sciengjs/dist/vcd/backend-json.js
async function render(request) {
  const options = readVcdOptions(request.options);
  const dump = readVcd(sourceText(request.source), options);
  const sample = sampleVcd(dump);
  const out = writeStructure(vcdToStructure(dump, sample, options.signals), request.settings.maxMemoryMb);
  return { bytes: out.bytes, warnings: joinWarnings(sample.warnings, out.warnings) };
}
export {
  render
};
