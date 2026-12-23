import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  MAX_DOCUMENT_WARNINGS,
  readMarkdown
} from "./chunk-4RXHFECK.mjs";
import {
  stackOverflowError
} from "./chunk-M6UYHGQQ.mjs";
import {
  SVG_PAGE_POLICY
} from "./chunk-JMDXZXTH.mjs";
import {
  escapeXml,
  sanitizeSvg
} from "./chunk-RMJ3GGDT.mjs";
import {
  RenderError,
  isRenderError
} from "./chunk-JNR7TRZQ.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/markdown/blocks.js
var DIAGRAM_LANGUAGES = ["dot", "mermaid", "math", "sysml", "plot", "wavedrom"];
function diagramLanguage(language) {
  const lower = language.toLowerCase();
  return DIAGRAM_LANGUAGES.includes(lower) ? lower : void 0;
}
var MATH_SOURCE_REMOVED = /^an attribute data-latex of \S+ was removed$/;
var BACKENDS = {
  dot: () => import("./graph/backend-svg.mjs"),
  mermaid: () => import("./mermaid/backend-svg.mjs"),
  math: () => import("./math/backend-svg.mjs"),
  sysml: () => import("./sysml/backend-svg.mjs"),
  plot: () => import("./plot/backend-svg.mjs"),
  wavedrom: () => import("./wavedrom/backend-svg.mjs")
};
var drawBlock = async (language, source, settings) => {
  if (language === "mermaid") {
    const { routesToBrowser } = await import("./common-KN6HMNBL.mjs");
    if (routesToBrowser(source)) {
      throw new RenderError("E_UNSUPPORTED", "a mermaid block of a document takes the class, state and sequence diagrams only");
    }
  }
  const backend = await BACKENDS[language]();
  const out = await backend.render({ type: language, format: "svg", source, options: {}, settings });
  const clean = sanitizeSvg(new TextDecoder().decode(out.bytes));
  return { svg: clean.svg, warnings: [...out.warnings ?? [], ...clean.warnings.filter((warning) => !MATH_SOURCE_REMOVED.test(warning))] };
};

// node_modules/@danielsimonjr/sciengjs/dist/markdown/inline-svg.js
function scopeUrls(value, prefix) {
  return value.replace(/url\(\s*(?:&quot;|&apos;|["'])?#/g, (match) => match + prefix);
}
function tagEnd(svg, from) {
  let quote = "";
  for (let i = from; i < svg.length; i++) {
    const ch = svg[i];
    if (quote !== "") {
      if (ch === quote)
        quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i;
    }
  }
  return svg.length - 1;
}
function scopeTag(tag, prefix) {
  return tag.replace(/([^\s=<>/"']+)(\s*=\s*)("[^"]*"|'[^']*')/g, (_, name, equals, quoted) => {
    const quote = quoted[0];
    let value = quoted.slice(1, -1);
    if (name === "id") {
      value = prefix + value;
    } else if ((name === "href" || name === "xlink:href") && value.startsWith("#")) {
      value = "#" + prefix + value.slice(1);
    } else if (name === "aria-labelledby" || name === "aria-describedby") {
      value = value.replace(/\S+/g, (id) => prefix + id);
    } else {
      value = scopeUrls(value, prefix);
    }
    return name + equals + quote + value + quote;
  });
}
function inlineSvg(svg, prefix) {
  let out = "";
  let started = false;
  let inStyle = false;
  let i = 0;
  const text = (chunk) => {
    if (started)
      out += inStyle ? scopeUrls(chunk, prefix) : chunk;
  };
  const after = (close, from) => {
    const end = svg.indexOf(close, from);
    return end === -1 ? svg.length : end + close.length;
  };
  while (i < svg.length) {
    const lt = svg.indexOf("<", i);
    if (lt === -1) {
      text(svg.slice(i));
      break;
    }
    text(svg.slice(i, lt));
    if (svg.startsWith("<!--", lt)) {
      i = after("-->", lt + 4);
    } else if (svg.startsWith("<![CDATA[", lt)) {
      const end = svg.indexOf("]]>", lt + 9);
      text(escapeXml(svg.slice(lt + 9, end === -1 ? svg.length : end)));
      i = after("]]>", lt + 9);
    } else if (svg.startsWith("<?", lt)) {
      i = after("?>", lt + 2);
    } else if (svg.startsWith("<!", lt)) {
      i = tagEnd(svg, lt) + 1;
    } else {
      const end = tagEnd(svg, lt);
      const tag = svg.slice(lt, end + 1);
      started = true;
      out += scopeTag(tag, prefix);
      if (/^<style[\s/>]/.test(tag))
        inStyle = !tag.endsWith("/>");
      else if (tag.startsWith("</style"))
        inStyle = false;
      i = end + 1;
    }
  }
  return out.trimEnd();
}

// node_modules/@danielsimonjr/sciengjs/dist/markdown/document.js
var MAX_DIAGRAM_BLOCKS = 64;
var MAX_DOCUMENT_BYTES = 33554432;
var BLOCK_ERROR_CODES = ["E_INPUT", "E_UNSUPPORTED", "E_LIMIT"];
var DOCUMENT_STYLE = "body{margin:0;background:#fff;color:#1a1a1a;font:16px/1.5 system-ui,sans-serif}main{max-width:50em;margin:0 auto;padding:1.5em}h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1.2em 0 .5em}pre{background:#f5f5f5;padding:.75em;overflow:auto}code{font-family:ui-monospace,monospace;font-size:.9em}blockquote{margin:1em 0;padding:0 1em;border-left:.25em solid #ccc;color:#555}table{border-collapse:collapse}th,td{border:1px solid #ccc;padding:.3em .6em}.left{text-align:left}.center{text-align:center}.right{text-align:right}hr{border:0;border-top:1px solid #ccc}.diagram{margin:1em 0;text-align:center;break-inside:avoid}.diagram svg{max-width:100%;height:auto}.diagram-error{margin:1em 0;padding:.5em 1em;border:2px solid #b00020;background:#fdecea;color:#b00020;text-align:left}.diagram-error pre{background:none;padding:0;white-space:pre-wrap}";
function plainText(inlines) {
  let out = "";
  for (const node of inlines) {
    if (node.kind === "text" || node.kind === "code")
      out += node.text;
    else if (node.kind === "break")
      out += " ";
    else
      out += plainText(node.children);
  }
  return out;
}
function inlineHtml(inlines) {
  let out = "";
  for (const node of inlines) {
    switch (node.kind) {
      case "text":
        out += escapeXml(node.text);
        break;
      case "code":
        out += `<code>${escapeXml(node.text)}</code>`;
        break;
      case "break":
        out += "<br>\n";
        break;
      case "link":
        out += `<a href="${escapeXml(node.url)}" rel="noreferrer">${inlineHtml(node.children)}</a>`;
        break;
      default:
        out += `<${node.kind}>${inlineHtml(node.children)}</${node.kind}>`;
    }
  }
  return out;
}
function slugOf(text) {
  const slug = text.toLowerCase().trim().replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-");
  return slug === "" ? "section" : slug;
}
function bodyHtml(blocks, diagram) {
  const used = /* @__PURE__ */ new Map();
  let title;
  const listHtml = (list) => {
    const items = list.items.map((item) => `<li>${inlineHtml(item.inlines)}${item.list === void 0 ? "" : `
${listHtml(item.list)}
`}</li>`);
    const tag = list.ordered ? "ol" : "ul";
    const start = list.ordered && list.start !== 1 ? ` start="${list.start}"` : "";
    return `<${tag}${start}>
${items.join("\n")}
</${tag}>`;
  };
  const blockHtml = (block) => {
    switch (block.kind) {
      case "heading": {
        const text = plainText(block.inlines);
        title ??= text;
        const slug = slugOf(text);
        const count = used.get(slug) ?? 0;
        used.set(slug, count + 1);
        return `<h${block.level} id="${escapeXml(count === 0 ? slug : `${slug}-${count}`)}">${inlineHtml(block.inlines)}</h${block.level}>`;
      }
      case "paragraph":
        return `<p>${inlineHtml(block.inlines)}</p>`;
      case "code": {
        const drawn = diagram(block);
        if (drawn !== void 0)
          return drawn;
        const language = block.language === "" ? "" : ` class="language-${escapeXml(block.language)}"`;
        return `<pre><code${language}>${escapeXml(block.text)}</code></pre>`;
      }
      case "quote":
        return `<blockquote>
${block.blocks.map(blockHtml).join("\n")}
</blockquote>`;
      case "list":
        return listHtml(block);
      case "rule":
        return "<hr>";
      case "table": {
        const row = (cells, tag) => `<tr>${cells.map((cell, column) => `<${tag}${block.align[column] === "" ? "" : ` class="${block.align[column]}"`}>${inlineHtml(cell)}</${tag}>`).join("")}</tr>`;
        const body = block.rows.length === 0 ? "" : `<tbody>
${block.rows.map((cells) => row(cells, "td")).join("\n")}
</tbody>
`;
        return `<table>
<thead>
${row(block.head, "th")}
</thead>
${body}</table>`;
      }
    }
  };
  const html = blocks.map(blockHtml).join("\n");
  return { html, title };
}
function pageHtml(body, style = "") {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${SVG_PAGE_POLICY}"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeXml(body.title === void 0 || body.title === "" ? "document" : body.title)}</title><style>${DOCUMENT_STYLE}${style}</style></head><body>
<main>
${body.html}
</main>
</body></html>
`;
}
function diagramBlocks(blocks, found = []) {
  for (const block of blocks) {
    if (block.kind === "quote") {
      diagramBlocks(block.blocks, found);
    } else if (block.kind === "code") {
      const language = diagramLanguage(block.language);
      if (language !== void 0)
        found.push({ block, language });
    }
  }
  return found;
}
function sourceAttributes(language, source) {
  return `data-scieng-type="${language}" data-scieng-source="${escapeXml(source.endsWith("\n") ? source.slice(0, -1) : source)}"`;
}
function limitError(bytes) {
  return new RenderError("E_LIMIT", `the page is more than ${bytes} bytes; the limit is ${MAX_DOCUMENT_BYTES} (MAX_DOCUMENT_BYTES)`);
}
async function buildDocument(source, strict, settings, draw = drawBlock) {
  const document = readMarkdown(source);
  const warnings = document.warnings;
  let hidden = document.hidden;
  const warn = (text) => {
    if (warnings.length < MAX_DOCUMENT_WARNINGS)
      warnings.push(text);
    else
      hidden++;
  };
  const diagrams = diagramBlocks(document.blocks);
  if (diagrams.length > MAX_DIAGRAM_BLOCKS) {
    const over = diagrams[MAX_DIAGRAM_BLOCKS].block.line;
    throw new RenderError("E_LIMIT", `line ${over}: the document holds ${diagrams.length} diagram blocks; the limit is ${MAX_DIAGRAM_BLOCKS} (MAX_DIAGRAM_BLOCKS)`, { line: over });
  }
  const drawn = /* @__PURE__ */ new Map();
  let bytes = 0;
  for (const [index, { block, language }] of diagrams.entries()) {
    const where = `line ${block.line}: the ${language} block`;
    let html;
    try {
      const out = await draw(language, block.text, settings);
      for (const warning of out.warnings)
        warn(`${where}: ${warning}`);
      html = `<div class="diagram" ${sourceAttributes(language, block.text)}>${inlineSvg(out.svg, `sciengjs-${index + 1}-`)}</div>`;
    } catch (thrown) {
      const err = stackOverflowError(thrown) ?? thrown;
      if (!isRenderError(err) || !BLOCK_ERROR_CODES.includes(err.code))
        throw err;
      if (strict)
        throw new RenderError(err.code, `${where} failed: ${err.message}`, { line: block.line });
      warn(`${where} failed: ${err.code}: ${err.message}`);
      html = `<div class="diagram-error" role="alert" ${sourceAttributes(language, block.text)}><p><strong>${language} block, line ${block.line}: ${err.code}</strong></p>
<pre>${escapeXml(err.message)}</pre></div>`;
    }
    bytes += Buffer.byteLength(html);
    if (bytes > MAX_DOCUMENT_BYTES)
      throw limitError(bytes);
    drawn.set(block, html);
  }
  const page = pageHtml(bodyHtml(document.blocks, (block) => drawn.get(block)));
  const size = Buffer.byteLength(page);
  if (size > MAX_DOCUMENT_BYTES)
    throw limitError(size);
  if (hidden > 0)
    warnings.push(`${hidden} more warning${hidden === 1 ? " is" : "s are"} not shown`);
  return { html: page, warnings };
}
function readStrict(options, format) {
  for (const key of Object.keys(options)) {
    if (key !== "strict")
      throw new RenderError("E_INPUT", `markdown to ${format} takes no option ${key}`);
  }
  if (options.strict !== void 0 && typeof options.strict !== "boolean") {
    throw new RenderError("E_INPUT", "option strict must be true or false");
  }
  return options.strict === true;
}

export {
  drawBlock,
  inlineSvg,
  MAX_DIAGRAM_BLOCKS,
  MAX_DOCUMENT_BYTES,
  BLOCK_ERROR_CODES,
  bodyHtml,
  pageHtml,
  diagramBlocks,
  sourceAttributes,
  buildDocument,
  readStrict
};
