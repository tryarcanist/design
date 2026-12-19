# @arcanist/design

The Arcanist design language in one package: CSS tokens, self-hosted fonts, plain CSS components, and a Tailwind bridge.

## What is in it

| File | What it is |
| --- | --- |
| `base.css`, `primitives.css`, `color.css`, `radius.css`, `border.css` | Token sheets: CSS custom properties only. |
| `fonts.css` + `fonts/*.woff2` | `@font-face` rules for Newsreader, Geist, and JetBrains Mono (OFL 1.1, see `fonts/NOTICE.md`). |
| `components.css` | Base document layer and `arc-` classes (`.arc-btn`, `.arc-card`, `.arc-topbar`, `.arc-nav`, `.arc-badge`, `.arc-field`, ...). Reads tokens only. |
| `tailwind.css` | Tailwind v4 bridge: imports the token sheets and maps roles to utilities. |
| `css.js` / `fonts.js` | Generated JS modules with the same CSS and font bytes, for consumers without a CSS bundler. |

## CSS and Tailwind consumers (`code-review`)

Pin the package to a commit SHA, then import the sheets from your CSS:

```css
@import "tailwindcss";
@import "@arcanist/design/tailwind.css";
@import "@arcanist/design/fonts.css";
@import "@arcanist/design/components.css" layer(components); /* optional; layered so Tailwind utilities win */
```

Font URLs in `fonts.css` are relative (`./fonts/...`), so the bundler copies the woff2 files.

## SSR and bundled consumers (`tokenomics`)

Use the JS modules to inline CSS and serve the fonts yourself:

```js
import { designCss } from "@arcanist/design/css.js";
import { FONT_NAMES, designFont } from "@arcanist/design/fonts.js";

// <style> contents. Font URLs become `${fontBasePath}<name>`.
const css = designCss({ fontBasePath: "/assets/fonts/", includeComponents: true });

// Route handler for GET /assets/fonts/:name
const bytes = designFont(name); // Uint8Array, or null for an unknown name
if (bytes) return new Response(bytes, { headers: { "content-type": "font/woff2" } });
```

`FONTS_CSS`, `TOKENS_CSS`, and `COMPONENTS_CSS` are also exported if you need the pieces.

## Making a change

1. Edit the `.css` files or `fonts/`. Never edit `css.js` or `fonts.js` by hand.
2. Regenerate and test:

   ```sh
   npm run sync && npm test
   ```

   The tests fail if `css.js` or `fonts.js` is stale, a component reads an undefined token, or a raw hex color appears in `components.css`.
3. Commit the CSS and the regenerated files together and merge.
4. In each consumer repo (`code-review`, `tokenomics`), bump the pinned `@arcanist/design` SHA to the merged commit and reinstall.
