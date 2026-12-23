import { createRequire as __createRequire } from 'node:module';import { fileURLToPath as __fileURLToPath } from 'node:url';import { dirname as __dirnameOf } from 'node:path';const require = __createRequire(import.meta.url);const __filename = __fileURLToPath(import.meta.url);const __dirname = __dirnameOf(__filename);
import {
  buildNotebook
} from "../chunk-74FM7WHF.mjs";
import {
  readNotebookOptions
} from "../chunk-R33MHLNW.mjs";
import "../chunk-MQRMXB27.mjs";
import "../chunk-V4RSKZAZ.mjs";
import "../chunk-4RXHFECK.mjs";
import "../chunk-CW455UDL.mjs";
import {
  withAddedWarnings
} from "../chunk-3RWKINJV.mjs";
import "../chunk-M6UYHGQQ.mjs";
import {
  renderHtmlPage
} from "../chunk-Z7Y2KJDW.mjs";
import {
  SVG_PAGE_POLICY
} from "../chunk-JMDXZXTH.mjs";
import "../chunk-TZ3H5FX7.mjs";
import "../chunk-FVSIYCRW.mjs";
import "../chunk-JOADKYUH.mjs";
import "../chunk-NLA5H3K4.mjs";
import {
  blockedWarnings,
  browserPathOf
} from "../chunk-PKXHKCPH.mjs";
import "../chunk-WFPHQFV4.mjs";
import "../chunk-GV4YAMIC.mjs";
import {
  sourceText
} from "../chunk-XZ2F7JX4.mjs";
import "../chunk-RMJ3GGDT.mjs";
import "../chunk-JNR7TRZQ.mjs";
import "../chunk-OP543J2H.mjs";

// node_modules/@danielsimonjr/sciengjs/dist/ipynb/backend-pdf.js
async function render(request) {
  const options = readNotebookOptions(request.options, "pdf");
  const browser = browserPathOf(request.settings.browser);
  const page = await buildNotebook(sourceText(request.source), options, request.settings);
  const out = await renderHtmlPage({
    html: page.html,
    policy: SVG_PAGE_POLICY,
    format: "pdf",
    browser,
    timeoutMs: request.settings.timeoutMs,
    profileRemoveMs: request.settings.profileRemoveMs
  });
  return { bytes: out.bytes, warnings: withAddedWarnings(page.warnings, blockedWarnings(out.blocked, out.blockedCount)) };
}
export {
  render
};
