import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  planNotebook
} from "./chunk-R33MHLNW.mjs";
import {
  readNotebook
} from "./chunk-MQRMXB27.mjs";
import {
  BLOCK_ERROR_CODES,
  MAX_DIAGRAM_BLOCKS,
  MAX_DOCUMENT_BYTES,
  bodyHtml,
  diagramBlocks,
  drawBlock,
  inlineSvg,
  pageHtml,
  sourceAttributes
} from "./chunk-V4RSKZAZ.mjs";
import {
  readMarkdown
} from "./chunk-4RXHFECK.mjs";
import {
  stackOverflowError
} from "./chunk-M6UYHGQQ.mjs";
import {
  escapeXml
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError,
  isRenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/ipynb/document.js
var NOTEBOOK_STYLE = ".cell-label{margin:1em 0 0;color:#666;font:.8em ui-monospace,monospace}.cell-label+pre{margin-top:.2em}pre.cell,pre.raw,pre.output{white-space:pre-wrap}.output{margin:.5em 0 1em}pre.output{background:#fff;border-left:.25em solid #ccc}pre.stderr{background:#fff4f4}pre.error{background:#fdecea;border-left-color:#b00020}.image img,.image svg{max-width:100%;height:auto}.note{color:#666;font-style:italic}";
function placeholder() {
  return { kind: "code", language: "", text: "", line: 0 };
}
function label(prefix, count) {
  return count === null ? "" : `<div class="cell-label">${prefix}[${count}]:</div>
`;
}
function textHtml(role, text, count) {
  return `${label("Out", count)}<pre class="output ${role}">${escapeXml(text)}</pre>`;
}
function partHtml(part, language, index) {
  switch (part.kind) {
    case "code":
      return `${label("In ", part.count)}<pre class="cell"><code${language === "" ? "" : ` class="language-${escapeXml(language)}"`}>${escapeXml(part.source)}</code></pre>`;
    case "raw":
      return `<pre class="raw">${escapeXml(part.source)}</pre>`;
    case "text":
      return textHtml(part.role, part.text, part.count);
    case "image": {
      const { mime, base64, width, height } = part.image;
      return `${label("Out", part.count)}<div class="output image"><img alt="image output" width="${width}" height="${height}" src="data:${mime};base64,${base64}"></div>`;
    }
    case "svg":
      return `${label("Out", part.count)}<div class="output image">${inlineSvg(part.svg, `sciengjs-o${index + 1}-`)}</div>`;
    case "note":
      if (part.reasons.length === 0)
        return `<p class="output note">${escapeXml(part.text)}</p>`;
      return `<div class="diagram-error" role="note"><p><strong>${escapeXml(part.text)}</strong></p>
<pre>${escapeXml(part.reasons.join("\n"))}</pre></div>`;
  }
}
function limitError(bytes) {
  return new RenderError("E_LIMIT", `the page is more than ${bytes} bytes; the limit is ${MAX_DOCUMENT_BYTES} (MAX_DOCUMENT_BYTES)`);
}
async function buildNotebook(source, options, settings, draw = drawBlock) {
  const notebook = readNotebook(source);
  const { parts, warnings } = planNotebook(notebook, options, true);
  const blocks = [];
  const drawn = /* @__PURE__ */ new Map();
  const jobs = [];
  for (const [index, part] of parts.entries()) {
    if (part.kind === "markdown") {
      let document;
      try {
        document = readMarkdown(part.source);
      } catch (error) {
        if (!isRenderError(error))
          throw error;
        throw new RenderError(error.code, `cell ${part.cell}: ${error.message}`);
      }
      for (const warning of document.warnings)
        warnings.warn(`cell ${part.cell}: ${warning}`);
      warnings.hide(document.hidden);
      blocks.push(...document.blocks);
      for (const { block: block2, language } of diagramBlocks(document.blocks))
        jobs.push({ cell: part.cell, language, source: block2.text, block: block2 });
      continue;
    }
    const block = placeholder();
    blocks.push(block);
    if (part.kind === "formula")
      jobs.push({ cell: part.cell, language: "math", source: part.tex, block, formula: part });
    else
      drawn.set(block, partHtml(part, notebook.language, index));
  }
  if (jobs.length > MAX_DIAGRAM_BLOCKS) {
    const over = jobs[MAX_DIAGRAM_BLOCKS].cell;
    throw new RenderError("E_LIMIT", `cell ${over}: the notebook holds ${jobs.length} diagram blocks and formulas; the limit is ${MAX_DIAGRAM_BLOCKS} (MAX_DIAGRAM_BLOCKS)`);
  }
  let bytes = 0;
  for (const html of drawn.values())
    bytes += Buffer.byteLength(html);
  if (bytes > MAX_DOCUMENT_BYTES)
    throw limitError(bytes);
  for (const [index, job] of jobs.entries()) {
    const { formula, language } = job;
    const where = formula === void 0 ? `cell ${job.cell}, line ${job.block.line}: the ${language} block` : `cell ${job.cell}: the formula`;
    let html;
    try {
      const out = await draw(language, job.source, settings);
      for (const warning of out.warnings)
        warnings.warn(`${where}: ${warning}`);
      html = `${label("Out", formula?.count ?? null)}<div class="diagram" ${sourceAttributes(language, job.source)}>${inlineSvg(out.svg, `sciengjs-${index + 1}-`)}</div>`;
    } catch (thrown) {
      const err = stackOverflowError(thrown) ?? thrown;
      if (!isRenderError(err) || !BLOCK_ERROR_CODES.includes(err.code))
        throw err;
      if (options.strict)
        throw new RenderError(err.code, `${where} failed: ${err.message}`);
      warnings.warn(`${where} failed: ${err.code}: ${err.message}`);
      html = formula !== void 0 ? textHtml("result", formula.fallback, formula.count) : `<div class="diagram-error" role="alert" ${sourceAttributes(language, job.source)}><p><strong>${language} block, cell ${job.cell}, line ${job.block.line}: ${err.code}</strong></p>
<pre>${escapeXml(err.message)}</pre></div>`;
    }
    bytes += Buffer.byteLength(html);
    if (bytes > MAX_DOCUMENT_BYTES)
      throw limitError(bytes);
    drawn.set(job.block, html);
  }
  const page = pageHtml(bodyHtml(blocks, (block) => drawn.get(block)), NOTEBOOK_STYLE);
  const size = Buffer.byteLength(page);
  if (size > MAX_DOCUMENT_BYTES)
    throw limitError(size);
  return { html: page, warnings: warnings.done() };
}

export {
  buildNotebook
};
