# Scieng Universal Model files in scieng-mcp

The local MCP tool `convert_model` uses the [SciengJS file specification](https://github.com/danielsimonjr/SciengJS/blob/9b6ca3d901dedc819219b8a2b65b8b6514f5625d/docs/superpowers/specs/scng-files.md).
[Issue 339](https://github.com/danielsimonjr/SciengJS/issues/339) tracks both projects.
File conversion has no render stage. The list of render pairs stays the same.

## Request

Use exactly one of `source` and `input_path`. Each argument is a string.

| Argument | Meaning |
|---|---|
| `input_path` | A local regular file. The complete extension selects the reader. |
| `source` | A nonempty string of model JSON. Inline data requires an output path. |
| `output_path` | A new file. The complete extension selects the writer. |
| `format` | Optional. Use `scng` for a binary container or `model` for UTF-8 text. |

Use `.scng` for storage and exchange. Use `.scng.json` to edit a model.
The tool accepts mixed case. The extension of a given output path must agree with the format.
With a file as input and no output path, the tool changes the full extension in the same folder.
The default output then uses the other format. A copy in the same format needs a different file name.
An existing file stays unchanged.

For example, this call writes `sensor.1.scng` from `sensor.1.scng.json`.

```json
{"input_path":"sensor.1.scng.json"}
```

To keep the original text and get a second copy, use a new path.

```json
{"input_path":"sensor.1.scng","output_path":"copy.scng.json","format":"model"}
```

## Result and errors

The JSON result has `path`, `bytes` (the byte count), `format`, `mime` and `warnings`.

| Extension | Format | Media type |
|---|---|---|
| `.scng` | `scng` | `application/vnd.scieng.model` |
| `.scng.json` | `model` | `application/vnd.scieng.model+json` |

The worker checks the file and the version before a write.
The server applies `maxSourceBytes` to the input, `timeoutMs` to the conversion and `maxMemoryMb` to the worker heap.
A bad file gives `E_INPUT`. A binary payload without a text representation gives `E_UNSUPPORTED` on a request for text.
A time limit gives `E_TIMEOUT`. A size above the input limit gives `E_LIMIT`.
The server writes a temporary file in the output folder. A hard link gives the file its final name.
The file system must support hard links. The operation uses no network service.

## Engine source

The rendering dependency at version 1.3.4 predates the file API.
The plugin includes a separate build of the file code from
[SciengJS revision 9b6ca3d](https://github.com/danielsimonjr/SciengJS/commit/9b6ca3d901dedc819219b8a2b65b8b6514f5625d).
The [licence](../vendor/model-files.LICENSE) also ships in the bundle with the SciengJS licence.
The [source digest](../vendor/model-files.sha256) covers the sorted names and contents of the source files.
The build script normalizes line endings and separates the names and contents with zero bytes.

Use a local checkout of that revision in `../SciengJS`.
Run `node scripts/sync-model.mjs ../SciengJS --check` to check the code, licence and digest.
For a change of revision, run the same command without `--check`.
Check the types in `vendor/model-files.d.mts` against the new API. Update the revision here.
Run `bun run bundle`, `bun run typecheck`, `bun run test` and `bun run smoke`.
