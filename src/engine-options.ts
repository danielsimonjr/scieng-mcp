// Reads the option table and the routes of the sciengjs engine, and builds what the tools expose.
// The engine owns the options. This module copies no option name, no range and no value list: each schema comes from OPTION_TABLE.
import { z } from "zod";
import { OPTION_TABLE, type Capability, type CapabilityRoute, type InputType, type NumberSpec, type OptionSpec, type OutputFormat, type PairKey } from "@danielsimonjr/sciengjs";
import { MERMAID_FORMATS } from "./render-mermaid.ts";
import { LATEX_FORMATS } from "./render-latex.ts";

/** A JSON value. */
type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/** A JSON Schema object of one tool argument. */
export type JsonSchema = { [key: string]: JsonValue };

/** How a tool maps its arguments to the options of one input type of the engine. */
export interface ToolOptions {
  /** The input type that the tool renders. */
  type: InputType;
  /** The output formats that the tool renders. */
  formats: readonly OutputFormat[];
  /** The options of the tool. Each key is a tool argument, and its value is the name of the engine option. */
  options: Readonly<Record<string, string>>;
  /** The arguments that the tool keeps for older callers. Each key is an alias, and its value is a key of `options`. */
  aliases?: Readonly<Record<string, string>>;
}

/**
 * The dedicated tools that take engine options, and the map from their arguments to the engine option names.
 * The `render` tool is not in this map: it takes every option of the table in its `options` argument.
 */
export const TOOL_OPTIONS: Readonly<Record<string, ToolOptions>> = {
  render_mermaid: { type: "mermaid", formats: MERMAID_FORMATS, options: { lenient: "lenient", scale: "scale" } },
  render_dot: { type: "dot", formats: ["svg", "png"], options: { scale: "scale" } },
  render_latex: { type: "math", formats: LATEX_FORMATS, options: { scale: "scale" }, aliases: { dpi: "scale" } },
  html_to_markdown: { type: "html", formats: ["md"], options: { browser: "browser", download_images: "downloadImages" } },
};

/** The arguments of the tools that are not engine options: the source, the files, the format and the page data. */
export const NON_OPTION_ARGS: readonly string[] = [
  "source", "input_path", "output_path", "format", "type",
  "html", "blocks", "title", "document_xml_path", "replacements", "preserve_space",
];

type Row = Readonly<Record<string, OptionSpec>>;
const ROWS = Object.entries(OPTION_TABLE) as [PairKey, Row][];

/** The specs of one option name, and the pairs that list it. The pairs come from the rows of the given keys, or from every row. */
function collect(name: string, keys?: readonly string[]): { specs: OptionSpec[]; pairs: string[] } {
  const specs: OptionSpec[] = [];
  const pairs: string[] = [];
  for (const [pair, row] of ROWS) {
    if (keys && !keys.includes(pair)) continue;
    if (Object.hasOwn(row, name)) {
      specs.push(row[name]);
      pairs.push(pair);
    }
  }
  return { specs, pairs };
}

/** The specs of one kind, from a list of specs. */
const ofKind = <K extends OptionSpec["kind"]>(specs: readonly OptionSpec[], kind: K): Extract<OptionSpec, { kind: K }>[] =>
  specs.filter((s): s is Extract<OptionSpec, { kind: K }> => s.kind === kind);

/** The loosest bound of the number specs. A spec with no bound makes the merged bound open. */
function looseBound(specs: NumberSpec[], side: "min" | "max"): { value?: number; exclusive: boolean } {
  const exclusiveKey = side === "min" ? "minExclusive" : "maxExclusive";
  if (specs.some((s) => s[side] === undefined)) return { exclusive: false };
  const values = specs.map((s) => s[side] as number);
  const value = side === "min" ? Math.min(...values) : Math.max(...values);
  return { value, exclusive: specs.filter((s) => s[side] === value).every((s) => s[exclusiveKey] === true) };
}

/**
 * Merges the specs of one option name, which several pairs list, to one spec that accepts every value that any of them accepts.
 * The engine still checks the exact range of the pair at each call.
 * Specs of different kinds throw: the table gives one name one kind.
 */
export function mergeSpecs(name: string, specs: readonly OptionSpec[]): OptionSpec {
  const first = specs[0];
  if (!first) throw new Error(`the engine option table has no option ${name}`);
  if (specs.some((s) => s.kind !== first.kind)) throw new Error(`the engine option ${name} has more than one kind`);
  switch (first.kind) {
    case "boolean":
      return first;
    case "enum": {
      const values = [...new Set(ofKind(specs, "enum").flatMap((s) => s.values))];
      return { kind: "enum", values, doc: first.doc };
    }
    case "string": {
      const all = ofKind(specs, "string");
      const lengths = (key: "minLength" | "maxLength") => (all.some((s) => s[key] === undefined) ? undefined : all.map((s) => s[key] as number));
      const min = lengths("minLength");
      const max = lengths("maxLength");
      return { kind: "string", ...(min ? { minLength: Math.min(...min) } : {}), ...(max ? { maxLength: Math.max(...max) } : {}), doc: first.doc };
    }
    case "number": {
      const all = ofKind(specs, "number");
      const lower = looseBound(all, "min");
      const upper = looseBound(all, "max");
      return {
        kind: "number",
        ...(lower.value !== undefined ? { min: lower.value, ...(lower.exclusive ? { minExclusive: true } : {}) } : {}),
        ...(upper.value !== undefined ? { max: upper.value, ...(upper.exclusive ? { maxExclusive: true } : {}) } : {}),
        ...(all.every((s) => s.integer === true) ? { integer: true } : {}),
        doc: first.doc,
      };
    }
  }
}

/** The JSON Schema of one option spec. A description is added by the caller. */
export function specSchema(spec: OptionSpec): JsonSchema {
  switch (spec.kind) {
    case "boolean":
      return { type: "boolean" };
    case "enum":
      return { type: "string", enum: [...spec.values] };
    case "string":
      return { type: "string", ...(spec.minLength !== undefined ? { minLength: spec.minLength } : {}), ...(spec.maxLength !== undefined ? { maxLength: spec.maxLength } : {}) };
    case "number":
      return {
        type: spec.integer ? "integer" : "number",
        ...(spec.min !== undefined ? { [spec.minExclusive ? "exclusiveMinimum" : "minimum"]: spec.min } : {}),
        ...(spec.max !== undefined ? { [spec.maxExclusive ? "exclusiveMaximum" : "maximum"]: spec.max } : {}),
      };
  }
}

/** The zod schema of one option spec. It checks the kind and the value list. The engine checks the range of the pair. */
function specValidator(spec: OptionSpec): z.ZodType {
  switch (spec.kind) {
    case "boolean":
      return z.boolean();
    case "enum":
      return z.enum(spec.values as [string, ...string[]]);
    case "string": {
      const s = z.string();
      return spec.minLength !== undefined || spec.maxLength !== undefined ? s.min(spec.minLength ?? 0).max(spec.maxLength ?? Infinity) : s;
    }
    case "number":
      return z.number();
  }
}

/** The names of the options that any row of the table lists, in order of first use. */
function optionNames(keys?: readonly string[]): string[] {
  return [...new Set(ROWS.filter(([pair]) => !keys || keys.includes(pair)).flatMap(([, row]) => Object.keys(row)))];
}

/** The pair keys of one input type and a list of output formats. */
const pairKeys = (type: string, formats: readonly string[]): string[] => formats.map((f) => `${type}:${f}`);

/** The schema and the validator of each option in the rows of the given pairs, or of every pair. */
function buildOptions(keys?: readonly string[]): { properties: Record<string, JsonSchema>; shape: Record<string, z.ZodType> } {
  const properties: Record<string, JsonSchema> = {};
  const shape: Record<string, z.ZodType> = {};
  for (const name of optionNames(keys)) {
    const { specs, pairs } = collect(name, keys);
    const merged = mergeSpecs(name, specs);
    properties[name] = { ...specSchema(merged), description: `${merged.doc} Pairs: ${pairs.join(", ")}.` };
    shape[name] = specValidator(merged).optional();
  }
  return { properties, shape };
}

const ALL = buildOptions();

/**
 * The schema of the `options` argument of the `render` tool. It holds each option of the engine table, with its kind,
 * its loosest range and the pairs that list it. The schema is closed: an option that the table does not list is refused.
 * The engine checks each option against the pair of the request.
 */
export const RENDER_OPTIONS_SCHEMA: JsonSchema = {
  type: "object",
  description: "Options of the pair. Each option names the pairs that take it. The engine refuses an option that the pair does not list with E_INPUT, and a value outside the range of the pair.",
  properties: ALL.properties,
  additionalProperties: false,
};

/** The validator of the `options` argument of the `render` tool. It refuses a name that the engine table does not list. */
export const RENDER_OPTIONS = z.strictObject(ALL.shape);

/** Checks the `options` argument of the `render` tool and returns it. A name outside the table or a value of the wrong kind throws. */
export function parseRenderOptions(value: unknown): z.infer<typeof RENDER_OPTIONS> {
  return RENDER_OPTIONS.parse(value);
}

/** The pair keys that one dedicated tool renders. */
function toolPairs(tool: string): string[] {
  const map = TOOL_OPTIONS[tool];
  if (!map) throw new Error(`no engine options are mapped for the tool ${tool}`);
  return pairKeys(map.type, map.formats);
}

/**
 * The JSON Schema of the engine options of one dedicated tool, keyed by the tool argument.
 * The range of an argument is the loosest range of the pairs that the tool renders.
 * A note replaces the generated description of its argument.
 */
export function toolOptionProperties(tool: string, notes: Readonly<Record<string, string>> = {}): Record<string, JsonSchema> {
  const out: Record<string, JsonSchema> = {};
  const keys = toolPairs(tool);
  for (const [arg, name] of Object.entries(TOOL_OPTIONS[tool].options)) {
    const { specs, pairs } = collect(name, keys);
    const merged = mergeSpecs(name, specs);
    out[arg] = { ...specSchema(merged), description: notes[arg] ?? `${merged.doc} Pairs: ${pairs.join(", ")}.` };
  }
  return out;
}

/** The validators of the engine options of one dedicated tool, keyed by the tool argument. */
export function toolOptionValidators(tool: string): Record<string, z.ZodType> {
  const out: Record<string, z.ZodType> = {};
  const keys = toolPairs(tool);
  for (const [arg, name] of Object.entries(TOOL_OPTIONS[tool].options)) {
    out[arg] = specValidator(mergeSpecs(name, collect(name, keys).specs)).optional();
  }
  return out;
}

/** The engine options of one call of a dedicated tool: each argument that the caller gave, under its engine name. Undefined when it gave none. */
export function engineOptionsOf(tool: string, args: Readonly<Record<string, unknown>>): Record<string, unknown> | undefined {
  const entries = Object.entries(TOOL_OPTIONS[tool].options).flatMap(([arg, name]) => (args[arg] === undefined ? [] : [[name, args[arg]] as const]));
  return entries.length === 0 ? undefined : Object.fromEntries(entries);
}

/** The tool and the argument that start one route of the engine. */
export interface RouteAccess {
  /** The name of the tool. */
  tool: string;
  /** The argument that starts the route, when the route starts with an engine option. `options.name` is the option `name` in the `options` argument of `render`. */
  argument?: string;
}

/**
 * Finds the tool that reaches one route of one pair.
 * A route with no option is chosen by the engine from the source, for example from the header of a Mermaid diagram. A tool reaches it when the tool renders the pair.
 * A route with an option starts when the call sets that option to the value of the route. The dedicated tool of the pair maps the option to an argument, or else `render` takes it in `options`.
 * The result is undefined when no tool exposes the route.
 */
export function routeAccess(cap: Pick<Capability, "type" | "format">, route: CapabilityRoute): RouteAccess | undefined {
  const dedicated = Object.entries(TOOL_OPTIONS).find(([, m]) => m.type === cap.type && m.formats.includes(cap.format));
  if (!route.option) return { tool: dedicated?.[0] ?? "render" };
  const { name } = route.option;
  const argument = dedicated && Object.entries(dedicated[1].options).find(([, engineName]) => engineName === name)?.[0];
  if (dedicated && argument) return { tool: dedicated[0], argument };
  const row = (OPTION_TABLE as Record<string, Row>)[`${cap.type}:${cap.format}`];
  return row !== undefined && Object.hasOwn(row, name) ? { tool: "render", argument: `options.${name}` } : undefined;
}

/** One route of the engine with the tool that reaches it. */
export type RouteWithAccess = CapabilityRoute & { via?: RouteAccess };

/** The capabilities of the engine, where each route also gives the tool that reaches it (`via`). A route that no tool reaches has no `via`. */
export function withRouteAccess(caps: readonly Capability[]): (Omit<Capability, "routes"> & { routes?: RouteWithAccess[] })[] {
  return caps.map((cap) => {
    if (!cap.routes) return cap;
    return { ...cap, routes: cap.routes.map((route) => ({ ...route, via: routeAccess(cap, route) })) };
  });
}
