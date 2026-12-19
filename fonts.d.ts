/** Base64 woff2 bytes keyed by file name, e.g. "newsreader-400.woff2". */
export declare const FONT_FILES: Readonly<Record<string, string | undefined>>;
/** Every font file name, sorted. */
export declare const FONT_NAMES: readonly string[];
/** Decoded woff2 bytes for a font file name, or null for an unknown name. */
export declare function designFont(name: string): Uint8Array<ArrayBuffer> | null;
