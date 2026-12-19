/** Raw fonts.css: @font-face rules with `url("./fonts/<name>")` sources. */
export declare const FONTS_CSS: string;
/** base.css, primitives.css, color.css, radius.css, border.css joined by "\n". */
export declare const TOKENS_CSS: string;
/** Raw components.css: the base document layer and `arc-` classes. */
export declare const COMPONENTS_CSS: string;

export interface DesignCssOptions {
  /** URL prefix the font files are served from. Default "/assets/fonts/". A trailing "/" is added if missing. */
  fontBasePath?: string;
  /** Include components.css. Default true. */
  includeComponents?: boolean;
}

/** Full design CSS (fonts, tokens, and optionally components) with font URLs rewritten to `fontBasePath`. */
export declare function designCss(options?: DesignCssOptions): string;
