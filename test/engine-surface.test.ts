// The guard of the engine surface. The tools of the adapter must expose what the engine reports:
// its routes (Capability.routes) and its typed render options (OPTION_TABLE). A new engine route or option
// that no tool exposes fails here. A tool option that the engine does not know fails here too.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, mkdtempSync, readFileSync as read } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BINARY_INPUT_TYPES, OPTION_TABLE, capabilities, type Capability, type CapabilityRoute, type OptionSpec } from "@danielsimonjr/sciengjs";
import { TOOLS, makeHandlers } from "../src/tools.ts";
import { engineConfig, engineVersion } from "../src/engine-config.ts";
import { NON_OPTION_ARGS, TOOL_OPTIONS, RENDER_OPTIONS_SCHEMA, parseRenderOptions, routeAccess } from "../src/engine-options.ts";

const MIN_ENGINE = [1, 1, 0] as const;

/** Reads "1.2.3" as [1, 2, 3]. A pre-release suffix is dropped. */
const parseVersion = (v: string): number[] => v.replace(/^[^\d]*/, "").split("-")[0].split(".").map(Number);
const atLeast = (v: string, min: readonly number[]): boolean => {
  const have = parseVersion(v);
  for (let i = 0; i < min.length; i++) {
    if ((have[i] ?? 0) !== min[i]) return (have[i] ?? 0) > min[i];
  }
  return true;
};

type Schema = { type?: string; properties?: Record<string, Schema>; additionalProperties?: unknown; enum?: unknown[] };
const toolSchema = (name: string): Schema => {
  const tool = TOOLS.find((t) => t.name === name);
  assert.ok(tool, `no tool named ${name}`);
  return tool.inputSchema as Schema;
};
/** Finds the schema of a tool argument. The argument `options.x` is the property x of the options of the render tool. */
const argumentSchema = (toolName: string, argument: string): Schema | undefined => {
  const [head, ...rest] = argument.split(".");
  let node = toolSchema(toolName).properties?.[head];
  for (const part of rest) node = node?.properties?.[part];
  return node;
};

/** Every option of the engine table, with the pairs that list it. */
const engineOptions = (): Map<string, { spec: OptionSpec; pairs: string[] }> => {
  const out = new Map<string, { spec: OptionSpec; pairs: string[] }>();
  for (const [pair, row] of Object.entries(OPTION_TABLE) as [string, Record<string, OptionSpec>][]) {
    for (const [name, spec] of Object.entries(row)) {
      const seen = out.get(name);
      if (seen) seen.pairs.push(pair);
      else out.set(name, { spec, pairs: [pair] });
    }
  }
  return out;
};

/** A value that the option accepts, taken from its spec. */
const sampleValue = (spec: OptionSpec): unknown => {
  switch (spec.kind) {
    case "boolean": return true;
    case "enum": return spec.values[0];
    case "string": return "x".repeat(spec.minLength ?? 1);
    case "number": return spec.integer ? Math.ceil((spec.min ?? 0) + 1) : (spec.min ?? 0) + 0.5;
  }
};

test("check 1: every route that the engine reports is reachable from a tool", async () => {
  const caps = await capabilities(engineConfig());
  const routed = caps.flatMap((cap) => (cap.routes ?? []).map((route) => ({ cap, route })));
  assert.ok(routed.length >= 8, `the engine reports ${routed.length} routes; this release reports at least 8`);
  for (const { cap, route } of routed) {
    const label = `${cap.type}:${cap.format} route ${route.route}`;
    const access = routeAccess(cap, route);
    assert.ok(access, `${label} has no tool`);
    assert.ok(TOOLS.some((t) => t.name === access.tool), `${label} names the unknown tool ${access.tool}`);
    if (route.option) {
      assert.ok(access.argument, `${label} starts with option ${route.option.name}, and its tool gives no argument`);
      const schema = argumentSchema(access.tool, access.argument);
      assert.ok(schema, `${label}: ${access.tool} has no argument ${access.argument}`);
      assert.equal(schema.type, typeof route.option.value, `${label}: the argument type differs from the option value`);
    }
  }
});

test("check 1: the guard fails for a route or a pair that no tool exposes", () => {
  const html: Pick<Capability, "type" | "format"> = { type: "html", format: "md" };
  const unknownOption: CapabilityRoute = { route: "browser", stage: "browser", ready: false, option: { name: "zoom", value: true } };
  assert.equal(routeAccess(html, unknownOption), undefined);
  // A route with no option is chosen by the engine from the source. Its pair is served by a tool.
  assert.deepEqual(routeAccess({ type: "mermaid", format: "pdf" }, { route: "browser", stage: "browser", ready: true }), { tool: "render_mermaid" });
  // A pair with no dedicated tool is served by the generic tool, and an option of its row goes in the options argument.
  assert.deepEqual(routeAccess({ type: "plot", format: "svg" }, { route: "browser", stage: "browser", ready: true, option: { name: "lenient", value: true } }), { tool: "render", argument: "options.lenient" });
});

test("the capabilities tool gives each route its tool, and the version of the engine", async () => {
  const res = JSON.parse(await makeHandlers().capabilities({}));
  assert.equal(res.engine_version, engineVersion());
  const find = (type: string, format: string) => res.capabilities.find((c: Capability) => c.type === type && c.format === format);
  const mermaid = find("mermaid", "svg");
  assert.deepEqual(mermaid.routes.map((r: { route: string }) => r.route), ["native", "browser"]);
  for (const route of mermaid.routes) assert.deepEqual(route.via, { tool: "render_mermaid" });
  const md = find("html", "md");
  const browser = md.routes.find((r: { route: string }) => r.route === "browser");
  assert.deepEqual(browser.via, { tool: "html_to_markdown", argument: "browser" });
  assert.deepEqual(md.routes.find((r: { route: string }) => r.route === "native").via, { tool: "html_to_markdown" });
});

test("check 2: every option of the engine table is accepted by the render tool", () => {
  const properties = (toolSchema("render").properties?.options as Schema).properties ?? {};
  for (const [name, { spec, pairs }] of engineOptions()) {
    const prop = properties[name];
    assert.ok(prop, `the options of the render tool omit ${name} (pairs ${pairs.join(", ")})`);
    const jsonType = { boolean: "boolean", number: spec.kind === "number" && spec.integer ? "integer" : "number", string: "string", enum: "string" }[spec.kind];
    assert.equal(prop.type, jsonType, `${name}: the schema type differs from the engine kind ${spec.kind}`);
    assert.doesNotThrow(() => parseRenderOptions({ [name]: sampleValue(spec) }), `the validator refuses a valid value of ${name}`);
  }
});

test("check 3: no tool schema accepts an option that the engine does not know", () => {
  const known = engineOptions();
  // The options of the render tool are closed, and each one is in the table.
  const options = toolSchema("render").properties?.options as Schema;
  assert.equal(options.additionalProperties, false, "the options of the render tool are open");
  assert.deepEqual(Object.keys(options.properties ?? {}).sort(), [...known.keys()].sort());
  assert.throws(() => parseRenderOptions({ bogus: 1 }));
  assert.throws(() => parseRenderOptions({ scale: "2" }));
  // Each other tool takes only its input and output arguments, and the options that it maps to the engine.
  for (const tool of TOOLS) {
    const mapped = TOOL_OPTIONS[tool.name as keyof typeof TOOL_OPTIONS];
    const allowed = new Set<string>([...NON_OPTION_ARGS, ...Object.keys(mapped?.options ?? {}), ...Object.keys(mapped?.aliases ?? {}), ...(tool.name === "render" ? ["options"] : [])]);
    const extra = Object.keys(tool.inputSchema.properties ?? {}).filter((p) => !allowed.has(p));
    assert.deepEqual(extra, [], `${tool.name} accepts arguments that are neither an input, an output nor a mapped engine option`);
  }
  // Each mapped option is in the row of a pair that its tool renders.
  for (const [tool, map] of Object.entries(TOOL_OPTIONS)) {
    const props = toolSchema(tool).properties ?? {};
    for (const [arg, engineName] of Object.entries(map.options)) {
      assert.ok(props[arg], `${tool} lacks the argument ${arg}`);
      const pairs = known.get(engineName)?.pairs ?? [];
      assert.ok(map.formats.some((f) => pairs.includes(`${map.type}:${f}`)), `${tool}.${arg} maps to ${engineName}, and no pair of ${tool} lists it`);
    }
    for (const [alias, target] of Object.entries(map.aliases ?? {})) {
      assert.ok(props[alias] && target in map.options, `${tool}: the alias ${alias} has no target`);
    }
  }
});

test("check 4: the engine version that the adapter reads is 1.1.0 or later", () => {
  const installed = (createRequire(import.meta.url)("@danielsimonjr/sciengjs/package.json") as { version: string }).version;
  assert.ok(atLeast(installed, MIN_ENGINE), `the installed engine is ${installed}`);
  assert.equal(engineVersion(), installed);
  const range = (JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf-8")) as { dependencies: Record<string, string> }).dependencies["@danielsimonjr/sciengjs"];
  assert.ok(atLeast(range, MIN_ENGINE), `the declared range ${range} allows an engine before 1.1.0`);
});

test("the render tool refuses an unknown option, and the engine refuses an option that the pair does not list", async () => {
  const out = join(mkdtempSync(join(tmpdir(), "surface-")), "o.svg");
  const render = makeHandlers().render;
  const base = { type: "dot", format: "svg", source: "digraph { a -> b }", output_path: out };
  await assert.rejects(() => render({ ...base, options: { bogus: 1 } }), /bogus/);
  // lenient is an option of Mermaid, not of dot:svg. The engine names the option and the pair.
  await assert.rejects(() => render({ ...base, options: { lenient: true } }), (err: Error & { code?: string }) => err.code === "E_INPUT");
  const png = join(mkdtempSync(join(tmpdir(), "surface-")), "o.png");
  const res = JSON.parse(await render({ type: "dot", format: "png", source: "digraph { a -> b }", output_path: png, options: { scale: 2 } }));
  assert.deepEqual([...read(res.path).subarray(0, 4)], [137, 80, 78, 71]);
});

test("render_mermaid and render_dot pass the typed options to the engine", async () => {
  const dir = mkdtempSync(join(tmpdir(), "surface-"));
  const h = makeHandlers();
  const one = JSON.parse(await h.render_mermaid({ source: "classDiagram\nclass A", output_path: join(dir, "a.png"), format: "png", scale: 1 }));
  const two = JSON.parse(await h.render_mermaid({ source: "classDiagram\nclass A", output_path: join(dir, "b.png"), format: "png", scale: 2 }));
  assert.ok(two.bytes > one.bytes, "a larger scale gives a larger PNG");
  await h.render_mermaid({ source: "classDiagram\nclass A", output_path: join(dir, "c.svg"), lenient: true });
  await assert.rejects(() => h.render_mermaid({ source: "classDiagram\nclass A", output_path: join(dir, "d.svg"), scale: 2 }), (err: Error & { code?: string }) => err.code === "E_INPUT");
  const dot = JSON.parse(await h.render_dot({ source: "digraph { a -> b }", output_path: join(dir, "e.png"), format: "png", scale: 2 }));
  assert.ok(dot.bytes > 0);
  await assert.rejects(() => h.render_dot({ source: "digraph { a -> b }", output_path: join(dir, "f.png"), format: "png", bogus: 1 }));
});

test("the render tool and the README name each binary input type of the engine", () => {
  const tool = TOOLS.find((t) => t.name === "render");
  assert.ok(tool);
  const sentence = `These types are binary: ${BINARY_INPUT_TYPES.join(", ")}.`;
  const description = tool.description ?? "";
  assert.ok(description.includes(sentence), description);
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  for (const type of BINARY_INPUT_TYPES) assert.ok(new RegExp(`These types take \`input_path\` only:[^.|]*\`${type}\``).test(readme), type);
});
