import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  IMAGE_NOT_SHOWN,
  planNotebook,
  readNotebookOptions
} from "../chunk-R33MHLNW.mjs";
import {
  readNotebook
} from "../chunk-MQRMXB27.mjs";
import "../chunk-4RXHFECK.mjs";
import "../chunk-CW455UDL.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/ipynb/markdown.js
function fenced(language, text) {
  let longest = 0;
  let run = 0;
  for (let at = 0; at < text.length; at += 1) {
    run = text.charCodeAt(at) === 96 ? run + 1 : 0;
    if (run > longest)
      longest = run;
  }
  const fence = "`".repeat(Math.max(3, longest + 1));
  return `${fence}${language}
${text}${text.endsWith("\n") || text === "" ? "" : "\n"}${fence}
`;
}
function notebookMarkdown(source, options) {
  const notebook = readNotebook(source);
  const { parts, warnings } = planNotebook(notebook, { ...options, strict: false }, false);
  const chunks = parts.map((part) => {
    switch (part.kind) {
      case "markdown":
        return `${part.source.replace(/\n+$/, "")}
`;
      case "code":
        return fenced(notebook.language, part.source);
      case "raw":
        return fenced("", part.source);
      case "text":
        return fenced("text", part.text);
      case "formula":
        return fenced("math", part.tex);
      case "note":
        return `[${part.text}]
`;
      default:
        return `[${IMAGE_NOT_SHOWN}]
`;
    }
  });
  return { markdown: chunks.join("\n"), warnings: warnings.done() };
}

// node_modules/@danielsimonjr/sciengjs/dist/ipynb/backend-md.js
async function render(request) {
  const options = readNotebookOptions(request.options, "md");
  const out = notebookMarkdown(sourceText(request.source), options);
  return { bytes: new TextEncoder().encode(out.markdown), warnings: out.warnings };
}
export {
  render
};
