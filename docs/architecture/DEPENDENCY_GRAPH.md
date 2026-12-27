<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `repo-tools map`. -->

# scieng-mcp - Dependency Graph

**Version**: 1.3.0

This document provides a comprehensive dependency graph of all files, components, imports, functions, and variables in the codebase.

---

## Table of Contents

1. [Overview](#overview)
2. [Plugin/skills Dependencies](#plugin-skills-dependencies)
3. [Smoke Dependencies](#smoke-dependencies)
4. [Root Dependencies](#root-dependencies)
5. [Entry Dependencies](#entry-dependencies)
6. [Vendor Dependencies](#vendor-dependencies)
7. [Dependency Matrix](#dependency-matrix)
8. [Circular Dependency Analysis](#circular-dependency-analysis)
9. [Visual Dependency Graph](#visual-dependency-graph)
10. [Summary Statistics](#summary-statistics)

---

<a id="overview"></a>
## Overview

The codebase is organized into the following modules:

- **plugin/skills**: 2 files
- **smoke**: 1 file
- **root**: 13 files
- **entry**: 1 file
- **vendor**: 1 file

---

<a id="plugin-skills-dependencies"></a>

## Plugin/skills Dependencies

### `plugin/skills/scieng/engineering-patterns.ts` - ENGINEERING DOCX PATTERNS - TypeScript Reference

**External Dependencies:**
| Package | Import |
|---------|--------|
| `docx` | `Paragraph, TextRun, Table, TableRow, TableCell, Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType, PageNumber, ShadingType, VerticalAlign, TableOfContents, Bookmark, InternalHyperlink, ImageRun, StyleLevel` |

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `fs` | `*` |

**Exports:**

---

### `plugin/skills/scieng/stubs/docx.d.ts` - Minimal ambient stub for the `docx` npm package so engineering-patterns.ts

**Exports:**
- Classes:

  ```text
  Paragraph, TextRun, Header, Footer, Table, TableRow, TableCell, TableOfContents, ImageRun, Bookmark,
  InternalHyperlink, StyleLevel
  ```

- Constants: `HeadingLevel`, `AlignmentType`, `WidthType`, `BorderStyle`, `PageNumber`, `ShadingType`, `VerticalAlign`

---

<a id="smoke-dependencies"></a>

## Smoke Dependencies

### `smoke/render.smoke.ts` - Live-API smoke test — NOT part of the `node --test` unit suite.

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `fs` | `mkdtempSync, readFileSync, writeFileSync` |
| `os` | `tmpdir` |
| `path` | `join` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../src/render-dot.ts` | `renderDotSource` | Import |
| `../src/render-mermaid.ts` | `renderMermaidSource` | Import |
| `../src/render-latex.ts` | `renderLatex` | Import |

---

<a id="root-dependencies"></a>

## Root Dependencies

### `src/convert-model.ts` - Read from the same handle that supplied the size. A growing file cannot increase the allocation.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/sciengjs` | `loadConfig, RenderError, SciengConfig` |
| `zod` | `z` |

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `crypto` | `randomUUID` |
| `fs` | `constants` |
| `fs/promises` | `link, mkdir, open, unlink` |
| `path` | `dirname, join` |
| `worker_threads` | `Worker` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../vendor/model-files.mjs` | `modelFileName, modelFormatFromPath` | Import |
| `./engine-config.ts` | `engineConfig` | Import |
| `./model-worker.ts` | `ModelReply` | Import (type-only) |

**Exports:**
- Functions: `convertModel`

---

### `src/engine-config.ts` - Returns the version of the sciengjs engine that the adapter runs.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/sciengjs` | `SciengConfig` |

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `module` | `createRequire` |

**Exports:**
- Functions: `engineVersion`, `bundledEngineConfig`, `engineConfig`

---

### `src/engine-options.ts` - The dedicated tools that take engine options, and the map from their arguments to the engine option names.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `zod` | `z` |
| `@danielsimonjr/sciengjs` | `OPTION_TABLE, Capability, CapabilityRoute, InputType, NumberSpec, OptionSpec, OutputFormat, PairKey` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./render-mermaid.ts` | `MERMAID_FORMATS` | Import |
| `./render-latex.ts` | `LATEX_FORMATS` | Import |

**Exports:**
- Interfaces: `ToolOptions`, `RouteAccess`
- Types: `JsonSchema`, `RouteWithAccess`
- Functions: `mergeSpecs`, `specSchema`, `parseRenderOptions`, `toolOptionProperties`, `toolOptionValidators`, `engineOptionsOf`, `routeAccess`, `withRouteAccess`
- Constants: `TOOL_OPTIONS`, `NON_OPTION_ARGS`, `RENDER_OPTIONS_SCHEMA`, `RENDER_OPTIONS`

---

### `src/model-worker.ts` - Type definitions (0 interfaces, 1 type aliases)

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/sciengjs` | `RenderErrorCode` |

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `worker_threads` | `parentPort, workerData` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `../vendor/model-files.mjs` | `convertModelFile` | Import |

**Exports:**
- Types: `ModelReply`

---

### `src/ooxml-edit.ts` - Decodes the XML entities of a text node. An unknown named entity, or a numeric reference that

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `fs` | `readFileSync` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./render-lib.ts` | `writeOutput` | Import |

**Exports:**
- Interfaces: `EditResult`
- Functions: `assertNoDoctype`, `replaceInRuns`, `applyEdits`

---

### `src/render-any.ts` - Renders any input type and output format that the sciengjs engine supports, and writes the bytes to disk.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/sciengjs` | `render, InputType, OutputFormat, RenderOptions` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./render-lib.ts` | `writeOutput` | Import |
| `./engine-config.ts` | `engineConfig` | Import |

**Exports:**
- Interfaces: `AnyRenderResult`
- Functions: `renderPlotSvg`, `renderAny`

---

### `src/render-dot.ts` - Renders DOT graph sources through the sciengjs engine and writes the image to disk.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/sciengjs` | `RenderOptions` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./render-any.ts` | `renderAny` | Import |

**Exports:**
- Functions: `renderDotSource`

---

### `src/render-html.ts` - Builds one HTML page from the blocks, in the order given.

**Exports:**
- Interfaces: `HtmlBlock`
- Types: `BlockType`
- Functions: `buildHtml`, `resolveStaticBlocks`

---

### `src/render-latex.ts` - Splits a LaTeX source into blocks.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/sciengjs` | `render, RenderError` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./render-lib.ts` | `readInput, writeOutput` | Import |
| `./engine-config.ts` | `engineConfig` | Import |

**Exports:**
- Interfaces: `Block`, `LatexFailure`
- Types: `LatexFormat`
- Functions: `extractBlocks`, `combineSvgs`, `renderLatexSource`, `renderLatex`
- Constants: `LATEX_FORMATS`

---

### `src/render-lib.ts` - Sends an HTTP request and returns the response text.

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `fs` | `readFileSync, writeFileSync, renameSync, statSync, mkdirSync, rmSync` |
| `crypto` | `randomUUID` |
| `path` | `dirname, join, basename, extname` |

**Exports:**
- Interfaces: `HttpOptions`
- Types: `FetchLike`
- Functions: `httpText`, `readInput`, `readInputBytes`, `deriveOutputPath`, `writeOutput`, `mapLimit`
- Constants: `RETRY_AFTER_CAP_MS`

---

### `src/render-markdown.ts` - Returns the path of an asset in the folder dir. Throws when the name is empty, holds a separator, "..", ":" or NUL,

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/sciengjs` | `render, RenderError` |

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `fs` | `existsSync, linkSync, mkdirSync, unlinkSync, writeFileSync` |
| `crypto` | `randomUUID` |
| `path` | `basename, dirname, extname, isAbsolute, join` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./render-lib.ts` | `readInput` | Import |
| `./engine-config.ts` | `engineConfig` | Import |

**Exports:**
- Interfaces: `MarkdownResult`, `HtmlToMarkdownArgs`, `MarkdownFs`
- Functions: `assetFilePath`, `uniquePath`, `rewriteImageLinks`, `htmlToMarkdownFile`

---

### `src/render-mermaid.ts` - Draws a Mermaid source to an SVG, PNG or PDF file and returns the written byte count and any engine warnings.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@danielsimonjr/sciengjs` | `RenderOptions` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./render-any.ts` | `renderAny` | Import |

**Exports:**
- Types: `MermaidFormat`
- Functions: `renderMermaidSource`
- Constants: `MERMAID_FORMATS`

---

### `src/tools.ts` - Runs the handler of the named tool, and returns the MCP result.

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@modelcontextprotocol/server` | `Tool` |
| `zod` | `z` |
| `@danielsimonjr/sciengjs` | `RENDER_ERROR_CODES, INPUT_TYPES, OUTPUT_FORMATS, BINARY_INPUT_TYPES, loadConfig, capabilities` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./render-lib.ts` | `readInput, readInputBytes, deriveOutputPath, writeOutput` | Import |
| `./render-mermaid.ts` | `renderMermaidSource, MERMAID_FORMATS` | Import |
| `./render-any.ts` | `renderAny, renderPlotSvg` | Import |
| `./convert-model.ts` | `convertModel` | Import |
| `./render-dot.ts` | `renderDotSource` | Import |
| `./engine-config.ts` | `engineConfig, engineVersion` | Import |
| `./engine-options.ts` | `RENDER_OPTIONS, RENDER_OPTIONS_SCHEMA, toolOptionProperties, toolOptionValidators, engineOptionsOf, withRouteAccess` | Import |
| `./render-latex.ts` | `renderLatexSource, LATEX_FORMATS` | Import |
| `./render-html.ts` | `buildHtml, resolveStaticBlocks, HtmlBlock` | Import |
| `./ooxml-edit.ts` | `applyEdits` | Import |
| `./render-markdown.ts` | `htmlToMarkdownFile` | Import |

**Exports:**
- Interfaces: `ToolResult`
- Types: `ToolHandler`
- Functions: `dispatchTool`, `makeHandlers`
- Constants: `TOOLS`

---

<a id="entry-dependencies"></a>

## Entry Dependencies

### `src/index.ts` - MCP 2.0 registers by SPEC METHOD NAME, not by a schema object. The v1 form

**External Dependencies:**
| Package | Import |
|---------|--------|
| `@modelcontextprotocol/server` | `Server` |
| `@modelcontextprotocol/server/stdio` | `serveStdio` |

**Internal Dependencies:**
| File | Imports | Type |
|------|---------|------|
| `./tools.ts` | `TOOLS, makeHandlers, dispatchTool` | Import |

---

<a id="vendor-dependencies"></a>

## Vendor Dependencies

### `vendor/model-files.mjs` - Generated by scripts/sync-model.mjs from SciengJS. See model-files.LICENSE.

**Node.js Built-in Dependencies:**
| Module | Import |
|--------|--------|
| `crypto` | `createHash` |
| `zlib` | `inflateSync` |

**Exports:**

---

<a id="dependency-matrix"></a>
## Dependency Matrix

### File Import/Export Matrix

| File | Imports From | Exports To |
|------|--------------|------------|
| `src/tools` | 11 files | 1 file |
| `src/engine-config` | 0 files | 5 files |
| `src/render-any` | 2 files | 3 files |
| `src/render-latex` | 2 files | 3 files |
| `src/render-lib` | 0 files | 5 files |
| `src/convert-model` | 3 files | 1 file |
| `src/render-mermaid` | 1 file | 3 files |
| `smoke/render.smoke` | 3 files | 0 files |
| `src/engine-options` | 2 files | 1 file |
| `src/render-dot` | 1 file | 2 files |
| `src/render-markdown` | 2 files | 1 file |
| `src/model-worker` | 1 file | 1 file |
| `src/ooxml-edit` | 1 file | 1 file |
| `vendor/model-files.mjs` | 0 files | 2 files |
| `src/index` | 1 file | 0 files |
| `src/render-html` | 0 files | 1 file |
| `plugin/skills/scieng/engineering-patterns` | 0 files | 0 files |
| `plugin/skills/scieng/stubs/docx.d` | 0 files | 0 files |

---

<a id="circular-dependency-analysis"></a>
## Circular Dependency Analysis

**No circular dependencies detected.**
---

<a id="visual-dependency-graph"></a>
## Visual Dependency Graph

```mermaid
graph TD
    subgraph Plugin/skills
        N0[engineering-patterns]
        N1[docx.d]
    end

    subgraph Smoke
        N2[render.smoke]
    end

    subgraph Root
        N3[convert-model]
        N4[engine-config]
        N5[engine-options]
        N6[model-worker]
        N7[ooxml-edit]
        N8[render-any]
        N9[render-dot]
        N10[render-html]
        N11[render-latex]
        N12[render-lib]
        N13[...3 more]
    end

    subgraph Entry
        N14[index]
    end

    subgraph Vendor
        N15[model-files.mjs]
    end

    N2 --> N9
    N2 --> N11
    N3 --> N15
    N3 --> N4
    N3 --> N6
    N5 --> N11
    N6 --> N15
    N7 --> N12
    N8 --> N12
    N8 --> N4
    N9 --> N8
    N11 --> N12
    N11 --> N4
```

---

<a id="summary-statistics"></a>
## Summary Statistics

| Category | Count |
|----------|-------|
| Total Source Files | 40 |
| Subsystems | 5 |
| Total Lines of Code | 7675 |
| Total Exports | 119 |
| Total Re-exports | 0 |
| Total Classes | 12 |
| Total Interfaces | 12 |
| Total Functions | 37 |
| Total Type Guards | 0 |
| Total Enums | 0 |
| Type-only Imports | 1 |
| Runtime Cyclic Components | 0 |
| Type-only Cyclic Components | 0 |
| Files in Runtime Cycles | 0 |
| Files in Type-only Cycles | 0 |

---

*Version*: 1.3.0
