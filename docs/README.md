# Documentation index

Active documents:

| Document | Content |
|---|---|
| [scng-files.md](scng-files.md) | Scieng Universal Model files and the `convert_model` tool. |
| [architecture/OVERVIEW.md](architecture/OVERVIEW.md) | The purpose, the layout and the key numbers of the server. |
| [architecture/ARCHITECTURE.md](architecture/ARCHITECTURE.md) | The design principles, the context and the key decisions. |
| [architecture/COMPONENTS.md](architecture/COMPONENTS.md) | Each module, with its exported signatures. |
| [architecture/DATAFLOW.md](architecture/DATAFLOW.md) | The path of one tool call, from the request to the result. |
| [architecture/API.md](architecture/API.md) | The tools, their arguments and results, and the exports of each module. |
| [architecture/FILE_INVENTORY.md](architecture/FILE_INVENTORY.md) | Each source file, with its disposition. |
| [architecture/TEST_COVERAGE.md](architecture/TEST_COVERAGE.md) | The test files, and the source files that they cover. |
| [architecture/DEPENDENCY_GRAPH.md](architecture/DEPENDENCY_GRAPH.md) | The dependency graph of the code files. |
| [architecture/unused-analysis.md](architecture/unused-analysis.md) | The files and exports with no importer. |
| [architecture/duplicate-symbols.md](architecture/duplicate-symbols.md) | The names that more than one file defines. |

The JSON files in `architecture/` are the machine-readable companions of the documents above.

The repository documents live one level up: [../README.md](../README.md), [../CHANGELOG.md](../CHANGELOG.md),
[../AGENTS.md](../AGENTS.md) and [../TODO.md](../TODO.md).

## Archive

[archive/](archive/) holds completed plans and specifications. A file moves there with `git mv` when its work
ships, and keeps its file name. No file has been archived yet.

## Checks

`repo-tools check . --docs=docs/architecture` compares the Verification blocks with the code.
`repo-tools docs check src` checks the doc comments of `src/`.
