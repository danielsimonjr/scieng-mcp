# scieng-mcp Data Flow

This document traces one tool call from the request to the result. This document names each step, each file that the call reads or writes, each network request, and each failure path. The tool arguments are in [API.md](API.md). The modules are described in [COMPONENTS.md](COMPONENTS.md).

## Common path

1. The client writes one JSON request line to standard input. The request method is `tools/call`. The request holds `name` and `arguments`.
2. The MCP SDK reads the line. A line of 10,485,760 bytes or more, not counting the line feed, makes the server stop answering requests. The server writes `scieng-mcp: ReadBuffer exceeded maximum size of 10485760 bytes` to standard error. The process stays alive until the client closes standard input. The process then exits with code 0. [plugin/README.md](../../plugin/README.md) states this limit.
3. The `tools/call` handler in `src/index.ts` passes `name` and `arguments` to `dispatchTool`.
4. `dispatchTool` checks that `name` is an own property of the handler table. An unknown name returns an error result at once. The error text is `unknown tool '<name>'`.
5. `dispatchTool` calls the handler with `arguments`. A missing argument becomes an empty object.
6. The handler checks its arguments with a strict schema. A key that the schema does not declare fails the call.
7. The handler does its work. The sections below list the work of each tool.
8. On success, `dispatchTool` returns one text item that holds the handler text.
9. On failure, `dispatchTool` writes one line to standard error. `dispatchTool` returns an error result with `isError` set to `true`.
10. The SDK writes one response line to standard output.

## Tool flows

### render_mermaid

1. `resolveRenderIo` checks the arguments. The function requires exactly one of `source` and `input_path`. `format` selects the extension of the default output path.
2. With `input_path`, `readInput` reads the file. A file of more than 524288 bytes fails with `input too large`.
3. `renderMermaidSource` calls the sciengjs engine with `render` and the Mermaid type, the format and the source. The engine draws the file on this machine.
4. A diagram type that needs the browser stage fails with `E_STAGE_MISSING` when `SCIENG_BROWSER` has no value. The engine error passes through unchanged.
5. `writeOutput` writes `<output>.tmp` and renames it to `<output>`.
6. The result holds the path, the byte count and the engine warnings.

### render

1. The handler checks `type` and `format` against the engine lists. It then runs the steps of `render_mermaid` for the source.
2. `renderAny` calls `render` of the engine, with `options` when they are given.
3. `writeOutput` writes the bytes as above. The result holds the engine `mime` and `backend`.

### convert_model

1. The server checks the source arguments and resolves the two file extensions.
2. The server checks the input byte count. A worker validates and converts the model.
3. The server writes a new file and returns its path, size, format, media type and warnings.
   See the [tool specification](../scng-files.md).

### render_dot

1. The handler reads `format`. The value is `svg` or `png`. The default is `svg`. Another value fails the call.
2. `resolveRenderIo` works as in step 1 of `render_mermaid`. With `input_path`, the output extension is `.svg` or `.png`.
3. `renderDotSource` calls the engine with `render({ type: "dot", format, source }, engineConfig())`.
4. The engine starts a worker thread from its worker entry. In a bundled run, the entry is `plugin/bundle/entry.mjs`. The SVG backend lays out the graph with the viz library. The PNG backend uses the WASM file of the raster stage.
5. The engine removes each `image` and `stylesheet` attribute from the source. The engine returns one warning for each removal.
6. `writeOutput` writes the bytes.
7. The result is `{"path", "bytes", "warnings"}`.

This flow makes no network request.

### render_latex

1. The handler reads `format`, `scale` and the deprecated `dpi`. For png with no `scale`, the scale is `dpi`/100. svg and pdf ignore `scale` and `dpi`. svg and pdf add a warning. For png or pdf, an `output_path` that ends in `.svg` gets the `.png` or `.pdf` extension. The handler keeps any other extension.
2. `resolveRenderIo` works as in step 1 of `render_mermaid`.
3. `renderLatexSource` calls `extractBlocks`. The rules are in [COMPONENTS.md](COMPONENTS.md).
4. `renderLatexSource` calls the sciengjs engine for each block, on this machine.
5. A block fails when its engine request throws. The failure goes into `failures`. Each entry holds the block index, the label, the message and the engine code.
6. When every block fails, the call rejects with the engine error of the first block.
7. When one block renders, its SVG is the output. When more blocks render, `combineSvgs` stacks them.
8. `writeOutput` writes the SVG, or the png or pdf bytes of the one block.
9. The result is `{"path", "bytes", "failures", "warnings"}`. The `failures` list holds the failures in block order.

### render_html

1. The handler checks the arguments with a strict schema. `blocks` holds one or more objects. Each object holds `type`, `source` and an optional `title`. `output_path` is required.
2. `buildHtml` builds the page. `buildHtml` throws for a `plotly` source that is not valid JSON. `buildHtml` throws for a `wavedrom` source that holds `</script`.
3. `writeOutput` writes the page.
4. The result is `{"path", "bytes"}`.

This flow makes no network request. The browser requests the pinned CDN files when the page opens.

### ooxml_replace

1. The handler checks `document_xml_path`, `replacements` and `preserve_space`. `replacements` holds one or more pairs.
2. `applyEdits` reads the file as UTF-8 text. The file has no size limit.
3. `assertNoDoctype` fails when the text holds a DOCTYPE or ENTITY declaration.
4. `applyEdits` fails when the text holds no `<w:document` element.
5. For each pair, in order, `replaceInRuns` changes the matched text of the first matching run. `replaceInRuns` reports whether a run changed.
6. `writeFileSync` writes the whole file in place when at least one pair changed a run. The write uses no temporary file.
7. The result is `{"results", "replaced_count", "written"}`. Each entry in `results` holds `find` and `replaced`. The result holds no `path`.

An interrupted write can leave a partly written `word/document.xml`.

### capabilities

1. The handler calls `capabilities(engineConfig())` from the engine.
2. The result is `{"capabilities": [...]}`. Each entry holds `type`, `format`, `stage` and `ready`. An entry that is not ready also holds `reason`.
3. The handler reads no argument. The handler accepts any argument that the client sends.

## Error results

An error result has the shape `{"content": [{"type": "text", "text": "<JSON body>"}], "isError": true}`.

The JSON body has these fields:

| Field | Present | Content |
|---|---|---|
| `status` | Always | The value `error`. |
| `error` | Always | The message. For an argument error, the message is the list of issues from the schema, as JSON text. |
| `code` | For an engine error | The engine error code. [API.md](API.md) lists the codes. |
| `line` | For an engine error with a line | The line of the error in the DOT source. |
| `column` | For an engine error with a column | The column of the error in the DOT source. |

For an engine error, the message has the form `[<code>] <engine message>`. For the code `E_INTERNAL`, the message names the engine: `sciengjs engine: <message>`.

For each handler error, `dispatchTool` writes one line to standard error. The line has the form `scieng-mcp: handler '<name>' threw: <message>`.

## Network requests

| Tool | Host | Path or query | Data sent | Attempts and timeout |
|---|---|---|---|---|
| `render_latex` | none | none | Nothing leaves the machine. | None: the engine runs in process. |

No other tool sends a request. The browser requests the pinned files of a generated page when the page opens. The hosts are `cdn.jsdelivr.net`, `cdnjs.cloudflare.com` and `cdn.plot.ly`.

## File access

| Tool | Reads | Writes |
|---|---|---|
| `render_mermaid` | `input_path`, at most 524288 bytes | `output_path`, through `<output_path>.tmp` |
| `render` | `input_path`, at most 524288 bytes | `output_path`, through `<output_path>.tmp` |
| `convert_model` | Local model file or inline JSON up to `maxSourceBytes` | A new file through a temporary file in the same folder |
| `render_dot` | `input_path`, at most 524288 bytes | `output_path`, through `<output_path>.tmp` |
| `render_latex` | `input_path`, at most 524288 bytes | `output_path`, through `<output_path>.tmp` |
| `render_html` | None | `output_path`, through `<output_path>.tmp` |
| `ooxml_replace` | `document_xml_path`, with no size limit | `document_xml_path`, in place |
| `capabilities` | None | None |

## Timing

- A `render_latex` request makes up to four attempts. Each attempt has a timeout of 20000 ms.
- The waits between attempts are 500 ms, 1000 ms and 2000 ms.

- A body read that fails leaves its timer armed until the timer fires. The process does not exit before then.

## Verification

Generated 2026-11-03 by `repo-tools map`.
Regenerate: `repo-tools map . --out=docs/architecture` · Check: `repo-tools check . --docs=docs/architecture`

| Claim | Value | Source |
|---|---|---|
| totalSourceFiles | 40 | dependency-graph.json |
| runtimeCircularDeps | 0 | dependency-graph.json |
