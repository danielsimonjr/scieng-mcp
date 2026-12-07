// Renders Mermaid sources through the sciengjs engine and writes the image to disk.
// Engine errors, including the E_STAGE_MISSING error of a type that needs the browser, pass through unchanged.
import type { RenderOptions } from "@danielsimonjr/sciengjs";
import { renderAny } from "./render-any.ts";

export const MERMAID_FORMATS = ["svg", "png", "pdf"] as const;
/** The output formats of a Mermaid render. */
export type MermaidFormat = (typeof MERMAID_FORMATS)[number];

/**
 * Draws a Mermaid source to an SVG, PNG or PDF file and returns the written byte count and any engine warnings.
 * Class, state and sequence diagrams need no browser. Other diagram types need SCIENG_BROWSER.
 * The options are the engine options of the pair (lenient, scale). The engine checks them.
 */
export async function renderMermaidSource(
  source: string,
  output: string,
  format: MermaidFormat,
  options?: RenderOptions,
): Promise<{ bytes: number; warnings: string[] }> {
  const { bytes, warnings } = await renderAny("mermaid", format, source, output, options);
  return { bytes, warnings };
}
