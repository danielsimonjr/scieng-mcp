import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  RenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/network/options.js
var NETWORK_LAYOUTS = ["dot", "neato", "fdp", "circo", "twopi"];
var RANK_DIRECTIONS = ["TB", "LR", "BT", "RL"];
var LABEL_OPTION_MAX = 256;
var LAYOUT_LIMITS = {
  dot: { nodes: 300, edges: 400 },
  neato: { nodes: 1e3, edges: 2e3 },
  fdp: { nodes: 250, edges: 1e3 },
  circo: { nodes: 150, edges: 300 },
  twopi: { nodes: 2e3, edges: 5e3 }
};
function readNetworkOptions(options, drawing = true) {
  const out = { layout: "dot" };
  for (const [key, value] of Object.entries(options)) {
    if (value === void 0)
      continue;
    if (key === "label") {
      if (typeof value !== "string" || value.length < 1 || value.length > LABEL_OPTION_MAX) {
        throw new RenderError("E_INPUT", `option label must be a string of 1 to ${LABEL_OPTION_MAX} characters`);
      }
      out.label = value;
    } else if (drawing && key === "layout") {
      const layout = NETWORK_LAYOUTS.find((one) => one === value);
      if (layout === void 0)
        throw new RenderError("E_INPUT", `option layout must be one of ${NETWORK_LAYOUTS.join(", ")}`);
      out.layout = layout;
    } else if (drawing && key === "rankdir") {
      const rankdir = RANK_DIRECTIONS.find((one) => one === value);
      if (rankdir === void 0)
        throw new RenderError("E_INPUT", `option rankdir must be one of ${RANK_DIRECTIONS.join(", ")}`);
      out.rankdir = rankdir;
    } else {
      throw new RenderError("E_INPUT", `this output takes no option ${key}`);
    }
  }
  if (out.rankdir !== void 0 && out.layout !== "dot")
    throw new RenderError("E_INPUT", "the option rankdir is only for the layout dot");
  return out;
}
function checkLayoutLimits(nodes, edges, layout) {
  const limit = LAYOUT_LIMITS[layout];
  if (nodes <= limit.nodes && edges <= limit.edges)
    return;
  const others = NETWORK_LAYOUTS.filter((one) => nodes <= LAYOUT_LIMITS[one].nodes && edges <= LAYOUT_LIMITS[one].edges);
  const hint = others.length === 0 ? "no layout takes a graph of this size" : `the layouts that take this graph: ${others.join(", ")}`;
  throw new RenderError("E_LIMIT", `the graph has ${nodes} nodes and ${edges} edges; the layout ${layout} takes ${limit.nodes} nodes and ${limit.edges} edges; ${hint}`);
}

export {
  NETWORK_LAYOUTS,
  RANK_DIRECTIONS,
  LABEL_OPTION_MAX,
  readNetworkOptions,
  checkLayoutLimits
};
