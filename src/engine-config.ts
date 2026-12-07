import { createRequire } from "node:module";
import type { SciengConfig } from "@danielsimonjr/sciengjs";

// scripts/bundle.mjs defines this flag as true. An unbundled run leaves `__SCIENG_BUNDLED__` undefined.
declare const __SCIENG_BUNDLED__: boolean | undefined;
// scripts/bundle.mjs defines this flag as the version of the engine package that it bundles.
declare const __ENGINE_VERSION__: string | undefined;

/**
 * Returns the version of the sciengjs engine that the adapter runs.
 * The bundle holds the version that the build read. An unbundled run reads the package of the engine.
 */
export function engineVersion(): string {
  if (typeof __ENGINE_VERSION__ !== "undefined") return __ENGINE_VERSION__;
  return (createRequire(import.meta.url)("@danielsimonjr/sciengjs/package.json") as { version: string }).version;
}

/**
 * Returns the engine config that reads the assets from the folder beside the given module.
 * Pass the import.meta.url of the module as moduleUrl.
 */
export function bundledEngineConfig(moduleUrl: string): Partial<SciengConfig> {
  return { assetsUrl: new URL("./assets/", moduleUrl).href };
}

/**
 * Returns the engine config for every engine call.
 * The bundle sends its assets folder. An unbundled run sends no assets key, so the engine uses its own assets folder.
 */
export function engineConfig(): Partial<SciengConfig> {
  if (typeof __SCIENG_BUNDLED__ !== "undefined" && __SCIENG_BUNDLED__) {
    return bundledEngineConfig(import.meta.url);
  }
  return {};
}
