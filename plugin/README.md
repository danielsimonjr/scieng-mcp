# scieng-mcp plugin

Diagram, math and engineering-document tools for Claude Code.

## Commands

| Command | Makes |
|---|---|
| `/scieng-mcp:mermaid` | a Mermaid diagram: flowchart, sequence, class, state, ER, gantt, mindmap, timeline |
| `/scieng-mcp:dot` | a Graphviz graph |
| `/scieng-mcp:latex` | LaTeX math |
| `/scieng-mcp:wavedrom` | a digital timing diagram |
| `/scieng-mcp:plot` | a Plotly chart: data, Bode, step response, pole-zero, FFT |
| `/scieng-mcp:circuit` | a circuit schematic as SVG; with `--tikz`, a circuitikz picture in SVG, PNG or PDF |
| `/scieng-mcp:tikz` | a TikZ picture (plain TikZ, circuitikz, tikz-cd, chemfig, mhchem, bussproofs) in SVG, PNG or PDF. The first render downloads the TeX bundles (about 10 MB) into the cache |
| `/scieng-mcp:playground` | one HTML page with several blocks |
| `/scieng-mcp:markdown` | GitHub Flavored Markdown from an HTML file or HTML text |
| `/scieng-mcp:sysml` | a SysML v2 model from a description or a `.sysml` file, as a block definition, internal block or requirements view in SVG, PNG or PDF |
| `/scieng-mcp:cad` | a CAD part from a description or a CSG document, as an STL file, a 3MF file, a DXF drawing, a PDF drawing in third-angle projection, a report of the design for manufacture, a glb file, a viewer page or a PNG image |
| `/scieng-mcp:step` | a CAD model from a STEP, IGES or BREP file, as a viewer page, a glb file, a PNG image or a DXF drawing |

Give each command a description or the path of a source file. Example:

```
/scieng-mcp:mermaid a sequence diagram of an OAuth login with a browser, an app and an identity provider
/scieng-mcp:dot --local the module graph of src/
/scieng-mcp:plot the Bode plot of G(s) = 10 / (s (s + 1) (s + 10))
```

## Scieng Universal Model files

Call the `convert_model` tool to convert a local model file. Use `.scng` for the binary container.
Use `.scng.json` for the UTF-8 text. For example, these arguments write `sensor.scng` in the same folder.

```json
{"input_path":"sensor.scng.json"}
```

Give `output_path` to select another name or format. Use a new path for each file.
For inline input, give the model JSON text in `source` and set `output_path`.
The conversion uses no network service. A container with a binary payload stays in binary form.
The tool refuses a text conversion that would lose the payload.

## Where the source goes

- `mermaid` renders the source on your machine, with the sciengjs engine, and saves an SVG file. Class, state and sequence diagrams need no browser. Other diagram types need `SCIENG_BROWSER`. Add `--local` to make an HTML page that renders in your browser.
- `latex` draws the source on your machine through the sciengjs engine and saves an SVG file. Add `--local` to make an HTML page that renders in your browser.
- `dot` renders the graph on your machine, with the Graphviz engine, and saves an SVG file. Add `--local` to make an HTML page that renders in your browser.
- `markdown` and `step` run on your machine, with the sciengjs engine. A `step` PNG needs `SCIENG_BROWSER`. The `step` viewer page loads six pinned Three.js files from a CDN, each with an integrity hash.
- `tikz`, `sysml` and `cad` run on your machine, with the sciengjs engine. A PDF file or a `cad` PNG needs `SCIENG_BROWSER`. The first `tikz` render downloads the TeX bundles from the release of the engine. The download sends no source.
- `wavedrom`, `plot`, `circuit` and `playground` always run on your machine. A page loads its renderer from a CDN, with a pinned version and an integrity hash.

## Set the browser

Some renders need Chrome, Chromium or Edge. They are PDF files, WebP and JPEG images, PNG images of 3D models, and most Mermaid diagram types. The plugin does not search for a browser. Without one, these renders end with `E_STAGE_MISSING`.

1. Open the settings file of Claude Code, `~/.claude/settings.json`.
2. Add the full path of the browser to the `env` block:

   ```json
   { "env": { "SCIENG_BROWSER": "/usr/bin/google-chrome" } }
   ```

   On Windows, write the path with forward slashes. An example is `C:/Program Files/Google/Chrome/Application/chrome.exe`.
3. Start a new session.
4. Ask for the `capabilities` of the engine. A pair of the browser stage then has `"ready": true`.

## Output

Files go to the `--out` folder, else the folder in `SCIENG_OUT_DIR`, else `./diagrams`. Each output keeps its source file next to it. A command never overwrites a file.

The `scieng` skill holds the syntax references and the rules that the commands use.

## Requirements

The plugin needs Node.js 24 or later. The engine declares Node.js 22 or later. The repository tests the plugin on Node.js 24.

## Limits

- An inline `source` must fit in a request line of less than 10,485,760 bytes (10 MiB), not counting the line feed. The JSON escaping of the source counts in the line. A request line of 10,485,760 bytes or more, not counting the line feed, makes the server stop answering requests. The server writes `scieng-mcp: ReadBuffer exceeded maximum size of 10485760 bytes` to standard error. The process stays alive until the client closes standard input. The process then exits with code 0. The tool does not run.
- The `convert_model` tool and binary inputs of `render` use the engine limit `maxSourceBytes` (10 MiB by default). The model tool counts inline text in UTF-8 bytes.
- The other tools that use `input_path` have a file limit of 512 KiB (524,288 bytes). A larger file gives an error that starts with `input too large`.

## Third-party assets

The bundle ships the engine assets in `plugin/bundle/assets/`. Each asset keeps the licence of its own project.

| Asset | Licence | Licence text |
|---|---|---|
| `fonts/LiberationSerif-Regular.ttf`: Liberation Serif Regular 2.1.5 | SIL Open Font License 1.1 | `fonts/LiberationSerif-Regular.LICENSE.txt` |
| `index_bg.wasm`: the WASM file of `@resvg/resvg-wasm` 2.6.2 (resvg, raster stage) | Mozilla Public License 2.0 (MPL-2.0) | `licenses/MPL-2.0.txt` |
| Graphviz, inside `@viz-js/viz` 3.32.0 (graph stage) | Eclipse Public License 2.0 (EPL-2.0) | `licenses/EPL-2.0.txt` |
| `@viz-js/viz` 3.32.0, the JavaScript wrapper | MIT | `licenses/MIT-viz-js.txt` |
| `mermaid.min.js`: the pinned Mermaid build, with the packages that it bundles | MIT, and the licences in the bundle text | `licenses/MIT-mermaid.txt`, `licenses/mermaid-bundle.txt` |
| `three.module.js`, `three.core.js`, `three.OrbitControls.js`, `three.GLTFLoader.js`, `three.BufferGeometryUtils.js`, `three.SkeletonUtils.js`: the six pinned files of Three.js 0.187.0 (mesh viewer page) | MIT | `licenses/MIT-three.txt` |
| `occt-import-js.wasm` (beside `index.mjs`): the WASM file of `occt-import-js` 0.0.23, which holds OCCT (mesh stage) | GNU LGPL 2.1 | `occt-import-js.LICENSE.txt`, `occt.LICENSE.txt` (beside `index.mjs`) |
| `manifold.wasm` (beside `index.mjs`): the WASM file of `manifold-3d` 4.0.0 (the solid operations of CAD documents) | Apache License 2.0 | `manifold-3d.LICENSE.txt` (beside `index.mjs`) |

The licence texts of the first six rows are in `plugin/bundle/assets/`. The licence texts of the occt row are beside `index.mjs`.

The JavaScript of the bundle holds code of npm packages, for example OpenChemLib and MathJax. The file `plugin/bundle/THIRD_PARTY_LICENSES.txt` has the name, the version and the licence text of each package.
