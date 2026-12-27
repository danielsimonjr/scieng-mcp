import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { INPUT_TYPES, OUTPUT_FORMATS } from "@danielsimonjr/sciengjs";
import { dispatchTool, makeHandlers, TOOLS } from "../src/tools.ts";

const source = JSON.stringify({
  scieng: { version: "0.1", minVersion: "0.1" },
  root: { type: "core:comment", props: { text: "λ and Ω" } },
});
const signature = Buffer.from("8953434e470d0a1a", "hex");
const handlers = makeHandlers();
const convert = async (args: unknown) => JSON.parse(await handlers.convert_model(args));

function folder(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "scng-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("the dedicated model tool leaves the render input and output lists unchanged", () => {
  const tool = TOOLS.find(t => t.name === "convert_model");
  assert.ok(tool);
  assert.deepEqual(Object.keys(tool.inputSchema.properties!).sort(), ["format", "input_path", "output_path", "source"]);
  assert.equal(tool.inputSchema.additionalProperties, false);
  assert.match(tool.description!, /\.scng\.json/);
  for (const name of ["model", "scng"]) {
    assert.ok(!(INPUT_TYPES as readonly string[]).includes(name));
    assert.ok(!(OUTPUT_FORMATS as readonly string[]).includes(name));
  }
});

test("inline JSON becomes a real container and a checked text file", async t => {
  const binary = join(folder(t), "nested", "sensor.v2.scng");
  const result = await convert({ source, output_path: binary });
  const bytes = readFileSync(binary);
  assert.deepEqual(bytes.subarray(0, signature.length), signature);
  assert.deepEqual(result, {
    path: binary, bytes: bytes.length, mime: "application/vnd.scieng.model", format: "scng", warnings: [],
  });
  const text = await convert({ input_path: binary });
  const path = binary + ".json";
  assert.deepEqual(text, {
    path, bytes: readFileSync(path).length, mime: "application/vnd.scieng.model+json", format: "model", warnings: [],
  });
  assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), JSON.parse(source));
});

test("file conversion replaces the full suffix and respects an explicit destination", async t => {
  const dir = folder(t);
  const input = join(dir, "example.1.SCNG.JSON");
  writeFileSync(input, source);
  const binary = await convert({ input_path: input });
  assert.equal(binary.path, join(dir, "example.1.scng"));
  const output = join(dir, "renamed.scng.json");
  const text = await convert({ input_path: binary.path, output_path: output, format: "model" });
  assert.equal(text.path, output);
  assert.deepEqual(JSON.parse(readFileSync(output, "utf8")), JSON.parse(source));
  assert.equal(readFileSync(input, "utf8"), source);
});

test("invalid arguments, ordinary JSON names and suffix conflicts never write files", async t => {
  const dir = folder(t);
  const input_path = join(dir, "source.json");
  const output_path = join(dir, "result.scng");
  writeFileSync(input_path, source);
  for (const args of [
    {}, { source }, { source, input_path, output_path }, { source, output_path, extra: true },
    { input_path, output_path }, { source, output_path: join(dir, "other.json") },
    { source, output_path, format: "model" }, { source, output_path, format: "json" },
    { source: signature, output_path },
  ]) await assert.rejects(() => convert(args));
  assert.deepEqual(readdirSync(dir), ["source.json"]);
});

test("the codec rejects invalid input before a write and reports the engine code over MCP", async t => {
  const dir = folder(t);
  const input_path = join(dir, "wrong.scng");
  writeFileSync(input_path, source);
  const error = await dispatchTool(handlers, "convert_model", { input_path });
  assert.equal(error.isError, true);
  assert.equal(JSON.parse(error.content[0].text).code, "E_INPUT");
  const output_path = join(dir, "result.scng");
  await assert.rejects(() => convert({ source: '{"root":1,"root":2}', output_path }), { code: "E_INPUT" });
  assert.deepEqual(readdirSync(dir), ["wrong.scng"]);
});

test("the model tool never replaces a source or existing destination", async t => {
  const dir = folder(t);
  const input_path = join(dir, "keep.scng.json");
  const output_path = join(dir, "keep.scng");
  writeFileSync(input_path, source);
  writeFileSync(output_path, "keep");
  await assert.rejects(() => convert({ input_path, output_path: input_path }), { code: "E_INPUT" });
  await assert.rejects(() => convert({ input_path }), { code: "E_INPUT" });
  assert.equal(readFileSync(output_path, "utf8"), "keep");
  assert.equal(readFileSync(input_path, "utf8"), source);
  assert.deepEqual(readdirSync(dir).sort(), ["keep.scng", "keep.scng.json"]);
});

test("the configured input limit counts bytes for inline text and files", async t => {
  const dir = folder(t);
  const input_path = join(dir, "large.scng.json");
  writeFileSync(input_path, source);
  const previous = process.env.SCIENG_MAX_SOURCE_BYTES;
  try {
    process.env.SCIENG_MAX_SOURCE_BYTES = String(source.length);
    assert.ok(Buffer.byteLength(source) > source.length);
    await assert.rejects(() => convert({ source, output_path: join(dir, "large.scng") }), { code: "E_LIMIT" });
    await assert.rejects(() => convert({ input_path }), { code: "E_LIMIT" });
    assert.deepEqual(readdirSync(dir), ["large.scng.json"]);
  } finally {
    if (previous === undefined) delete process.env.SCIENG_MAX_SOURCE_BYTES;
    else process.env.SCIENG_MAX_SOURCE_BYTES = previous;
  }
});

test("a conversion timeout leaves no output", async t => {
  const dir = folder(t);
  const previous = process.env.SCIENG_TIMEOUT_MS;
  try {
    process.env.SCIENG_TIMEOUT_MS = "1";
    await assert.rejects(() => convert({ source, output_path: join(dir, "slow.scng") }), { code: "E_TIMEOUT" });
    assert.deepEqual(readdirSync(dir), []);
  } finally {
    if (previous === undefined) delete process.env.SCIENG_TIMEOUT_MS;
    else process.env.SCIENG_TIMEOUT_MS = previous;
  }
});

test("only one concurrent conversion can publish a file", async t => {
  const dir = folder(t);
  const output_path = join(dir, "shared.scng.json");
  const results = await Promise.allSettled([convert({ source, output_path }), convert({ source, output_path })]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  const failure = results.find(r => r.status === "rejected");
  assert.equal(failure?.reason.code, "E_INPUT");
  assert.equal(readFileSync(output_path, "utf8"), source);
  assert.deepEqual(readdirSync(dir), ["shared.scng.json"]);
});
