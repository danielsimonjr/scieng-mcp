// Renders DOT graph sources through the sciengjs engine and writes the image to disk.
// Engine errors, including code-carrying validation failures, propagate unchanged.
import type { RenderOptions } from "@danielsimonjr/sciengjs";
import { renderAny } from "./render-any.ts";

/** Draws a DOT source to an SVG or PNG file and returns the written byte count plus any engine warnings. The options are the engine options of the pair (scale of png). */
export async function renderDotSource(
  source: string,
  output: string,
  format: "svg" | "png",
  options?: RenderOptions,
): Promise<{ bytes: number; warnings: string[] }> {
  const { bytes, warnings } = await renderAny("dot", format, source, output, options);
  return { bytes, warnings };
}
