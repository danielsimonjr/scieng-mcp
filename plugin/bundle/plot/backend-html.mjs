import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  plotlyPageHtml
} from "../chunk-JMDXZXTH.mjs";
import {
  PLOTLY_CDN_URL,
  PLOTLY_SRI
} from "../chunk-WKEI7PO3.mjs";
import {
  plotInput
} from "../chunk-C7TASSAH.mjs";
import "../chunk-C4PLRLQU.mjs";
import "../chunk-XM3NNCXG.mjs";
import "../chunk-IOXKHPU7.mjs";
import "../chunk-M7ZXHFE6.mjs";
import "../chunk-ZUYNBD2C.mjs";
import "../chunk-HS5GHDOQ.mjs";
import "../chunk-BM4YN4FG.mjs";
import {
  readPlotFigure
} from "../chunk-3HL2AKFT.mjs";
import {
  FORBIDDEN_CHAR_WARNING,
  holdsForbiddenChar
} from "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/plot/backend-html.js
async function render(request) {
  const { source, lenient, warnings: first } = plotInput(request, ["lenient"]);
  const { figure, warnings } = readPlotFigure(source, { lenient });
  const title = figure.layout.title?.text;
  const html = plotlyPageHtml(figure, PLOTLY_CDN_URL, PLOTLY_SRI, typeof title === "string" && title !== "" ? title : "plot");
  const chars = holdsForbiddenChar(title) ? [FORBIDDEN_CHAR_WARNING] : [];
  return { bytes: new TextEncoder().encode(html), warnings: [...first, ...warnings, ...chars] };
}
export {
  render
};
