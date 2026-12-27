/** The subset of @danielsimonjr/sciengjs/model that the plugin uses. */
export type ModelFileFormat = "scng" | "model";
export const MODEL_FILE_FORMATS: Readonly<Record<ModelFileFormat, {
  readonly extension: string;
  readonly mime: string;
  readonly binary: boolean;
}>>;
export function modelFormatFromPath(path: string): ModelFileFormat | undefined;
export function modelFileName(path: string, format?: ModelFileFormat): string;
export function convertModelFile(path: string, source: string | Uint8Array, format?: ModelFileFormat): {
  format: ModelFileFormat;
  bytes: Uint8Array<ArrayBuffer>;
  mime: string;
  warnings: string[];
};
