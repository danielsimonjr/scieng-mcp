# scieng-mcp

scieng-mcp is an MCP server for science and engineering authoring. scieng-mcp exposes nine tools over stdio through the Model Context Protocol. The tools render diagram and math sources (Mermaid, DOT, LaTeX) to SVG. The tools convert Scieng Universal Model files. The tools assemble self-contained HTML playgrounds from mixed content blocks. The tools apply run-preserving find and replace edits to unpacked Word (OOXML) documents.

## Tools

| Tool | Inputs | Behavior |
|---|---|---|
| `render_mermaid` | `source` \| `input_path`, `output_path`, `format`, `lenient`, `scale` | Renders Mermaid diagram source to an SVG file (`format` `svg`, the default), a PNG file or a PDF file on this machine, with the sciengjs engine. Class, state and sequence diagrams need no browser; other types need `SCIENG_BROWSER`. `lenient` and `scale` are engine options. `scale` applies to png only, and the engine refuses an option that the format does not list with `E_INPUT`. Returns `{path, bytes, warnings}`. |
| `render` | `type`, `format`, `options`, `source` \| `input_path`, `output_path` | Renders any input type and output format that the local engine supports. `options` holds the typed options of the pair. The option table of the engine lists them, the tool refuses an unknown name, and the engine checks each value against the pair. These types take `input_path` only: `step`, `iges`, `brep`, `stl`, `glb`, `3mf`, `usdz`, `fits` and `cdf`. Returns `{path, bytes, mime, backend, warnings}`. An engine error returns its code. |
| `convert_model` | `source` or `input_path`, `output_path`, `format` | Checks a Scieng Universal Model and writes a new file on this machine. Returns `{path, bytes, format, mime, warnings}`. |
| `render_dot` | `source` \| `input_path`, `output_path`, `format`, `scale` | Renders Graphviz DOT source to an SVG file (`format` `svg`, the default) or a PNG file (`format` `png`) on this machine, with the sciengjs engine. `scale` applies to png only. Returns `{path, bytes, warnings}`. |
| `render_latex` | `source` \| `input_path`, `output_path`, `format`, `scale`, `dpi` (deprecated) | Renders LaTeX (bare math or a document's equation/align/display blocks) to an SVG, PNG or PDF file, drawn on this machine by the sciengjs engine. A PNG or PDF takes one block. `scale` applies to png only. `dpi` is a deprecated alias: for png with no `scale`, the scale is `dpi`/100. For png or pdf, an `output_path` that ends in `.svg` gets the new extension. The tool keeps any other extension. The tool reports partial failures in a `failures` array instead of throwing them. Returns `{path, bytes, failures, warnings}`. |
| `render_html` | `blocks` (typed `mermaid`/`dot`/`latex`/`plotly`/`wavedrom`/`raw-html`), `title`, `output_path` | Assembles a self-contained HTML playground from the given blocks, emitting only the CDN imports the present block types require. `plotly` source must be JSON `{data, layout}`; a `plotly` block with `static: true` is drawn by the engine as inline SVG with no Plotly script; `raw-html` passes through verbatim. Returns `{path, bytes}`. |
| `ooxml_replace` | `document_xml_path`, `replacements`, `preserve_space` | Run-preserving batch find/replace on an unpacked Word document's `word/document.xml`, leaving `<w:rPr>` formatting untouched. Replaces the first matching run per pair. Returns per-pair results and `replaced_count`. |
| `html_to_markdown` | `html` or `input_path` (an `.html` file), `output_path`, `download_images`, `browser` | Converts HTML to GitHub Flavored Markdown locally, through the sciengjs engine. Writes each asset into the folder of `output_path` under its asset name. An existing file is never overwritten; a new name gets `-2`, `-3`. `download_images` fetches remote images only when the engine config allows images. Returns `{path, bytes, assets, warnings}`. |
| `capabilities` | none | Lists the render pairs of the engine (type and format, for example `dot` and `svg`) with the stage and the readiness of each pair. A pair whose inputs need different stages (Mermaid, and HTML to Markdown) lists its routes. Each route gives its stage, its readiness and `via`: the tool, and the argument when the route starts with an engine option. Read-only. Returns `{engine_version, capabilities}`. |

## Scieng Universal Model files

Use `convert_model` for version 0.1 of the Scieng Universal Model. Use `.scng` for binary storage and `.scng.json` for UTF-8 text.
See the [file and tool specification](docs/scng-files.md). The pairs of `render` and `capabilities` stay the same.

To make `sensor.scng` from a text file, call `convert_model` with these arguments.

```json
{"input_path": "sensor.scng.json"}
```

To get an editable copy, give the new file a different name.

```json
{"input_path": "sensor.scng", "output_path": "copy.scng.json"}
```

For inline input, put the model JSON text in `source` and give an `output_path`.

```json
{"source":"{\"scieng\":{\"version\":\"0.1\",\"minVersion\":\"0.1\"},\"root\":{\"type\":\"core:comment\",\"props\":{\"text\":\"Sensor A\"}}}","output_path":"sensor.scng"}
```

- Give exactly one of `input_path` and `source`. A file name must have the full model extension. Plain `.json` files have no model format.
- With only `input_path`, the tool replaces the full extension with the other model extension. A given `output_path` selects the format. Optional `format` must agree with the file name. Use `scng` for binary or `model` for text.
- The tool validates the input before it writes a file. It never replaces an existing file. A new path with the same format gives a checked copy.
- A container with a binary payload cannot become a text file. The tool returns `E_UNSUPPORTED` to prevent loss of data.
- The tool uses the engine input limit `maxSourceBytes` (10 MiB by default), the time limit `timeoutMs` and the worker heap limit `maxMemoryMb`. The model reader also checks its own limits. The conversion does not use the network.

## Commands

The plugin adds one slash command per diagram type: `/scieng-mcp:mermaid`, `dot`, `latex`, `wavedrom`, `plot`, `circuit`, `playground`, `markdown`, `step`, `cad`, `sysml` and `tikz`. `plugin/README.md` gives the arguments and tells where each command sends its source.

## Development

```bash
bun run test      # unit tests and plugin-content tests
bun run typecheck # tsc --noEmit
bun run bundle    # writes plugin/bundle/ (index.mjs, the engine worker, its backends, assets/)
bun run smoke     # spawn the bundle, send an MCP initialize handshake, expect serverInfo
```

The committed `plugin/bundle/` folder is what the plugin actually launches. After changing anything under `src/`, re-run `bun run bundle`. Commit the regenerated files alongside the source change.

## Quick Start

1. Add the marketplace in Claude Code:

   ```
   /plugin marketplace add danielsimonjr/skills
   ```

2. Enable `scieng-mcp` in the plugin list.
3. Run one command. Example:

   ```
   /scieng-mcp:mermaid a sequence diagram of an OAuth login with a browser, an app and an identity provider
   ```

The command writes an SVG file to `./diagrams`. `plugin/README.md` lists the other commands and their arguments.

## Plugin install

Add the marketplace and enable the plugin, as in Quick Start. The plugin also ships with the
`scieng` authoring skill, which guides Claude in using these tools together.

## License

The MIT License applies to scieng-mcp. See [LICENSE](LICENSE).

The bundled engine assets keep the licence of their own projects. The Third-party assets table in `plugin/README.md` lists each asset and its licence.

## Documentation

The documentation index is [docs/README.md](docs/README.md). The architecture documents are in `docs/architecture/`. Each of the five hand-written documents ends with a `## Verification` block. The `repo-tools check` command compares the numbers in that block with the code.

| Document | Content |
|---|---|
| [OVERVIEW.md](docs/architecture/OVERVIEW.md) | The purpose, the layout and the key numbers of the server. |
| [ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) | The design principles, the context and the key decisions. |
| [COMPONENTS.md](docs/architecture/COMPONENTS.md) | Each module, with its exported signatures. |
| [DATAFLOW.md](docs/architecture/DATAFLOW.md) | The path of one tool call, from the request to the result. |
| [API.md](docs/architecture/API.md) | The tools, their arguments and results, and the exports of each module. |
| [FILE_INVENTORY.md](docs/architecture/FILE_INVENTORY.md) | Each source file, with its disposition. |
| [TEST_COVERAGE.md](docs/architecture/TEST_COVERAGE.md) | The test files, and the source files that they cover. |
| [DEPENDENCY_GRAPH.md](docs/architecture/DEPENDENCY_GRAPH.md) | The dependency graph of the code files. |
| [unused-analysis.md](docs/architecture/unused-analysis.md) | The files and exports with no importer. |
| [duplicate-symbols.md](docs/architecture/duplicate-symbols.md) | The names that more than one file defines. |
| [CHANGELOG.md](CHANGELOG.md) | The changes, by version. |
| [CLAUDE.md](CLAUDE.md) | The instructions for Claude Code in this repository. |
| [AGENTS.md](AGENTS.md) | The rules for an agent that works in this repository. |
