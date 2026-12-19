import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ROOT, TOKEN_SHEETS, fontFileNames, generate } from "../scripts/sync.mjs";
import { designCss } from "../css.js";
import { FONT_FILES, FONT_NAMES, designFont } from "../fonts.js";

const read = (name) => readFileSync(join(ROOT, name), "utf8");
const fontsCss = read("fonts.css");
const componentsCss = read("components.css");

test("generated css.js, fonts.js, css.d.ts, and fonts.d.ts match scripts/sync.mjs output", () => {
  const generated = generate();
  assert.deepEqual(Object.keys(generated).sort(), ["css.d.ts", "css.js", "fonts.d.ts", "fonts.js"]);
  for (const [name, contents] of Object.entries(generated)) {
    assert.equal(read(name), contents, `${name} is stale; run npm run sync`);
  }
});

test("FONT_FILES matches fonts/*.woff2 byte-for-byte and designFont guards names", () => {
  const files = fontFileNames();
  assert.deepEqual(Object.keys(FONT_FILES), files);
  assert.ok(files.length > 0);
  for (const name of files) {
    const bytes = readFileSync(join(ROOT, "fonts", name));
    const decoded = Buffer.from(FONT_FILES[name], "base64");
    assert.ok(decoded.equals(bytes), `${name} differs from fonts/${name}`);
    assert.equal(decoded.subarray(0, 4).toString("latin1"), "wOF2", `${name} is not woff2`);
    const font = designFont(name);
    assert.ok(font instanceof Uint8Array);
    assert.ok(Buffer.from(font).equals(bytes));
  }
  assert.equal(designFont("__proto__"), null);
  assert.equal(designFont("toString"), null);
  assert.equal(designFont("nope.woff2"), null);
  assert.equal(Object.getPrototypeOf(FONT_FILES), null);
  assert.equal(FONT_FILES.toString, undefined);
});

test("designFont returns an independent copy on each call", () => {
  for (const name of FONT_NAMES) {
    const first = designFont(name);
    const original = first[0];
    first[0] = original ^ 0xff;
    const second = designFont(name);
    assert.notEqual(first, second);
    assert.notEqual(first.buffer, second.buffer);
    assert.equal(second[0], original);
  }
});

test("FONT_NAMES equals the fonts.css url targets and every face swaps", () => {
  const targets = [...fontsCss.matchAll(/url\("\.\/fonts\/([^"]+)"\)/g)].map((m) => m[1]);
  assert.deepEqual([...targets].sort(), [...FONT_NAMES].sort());
  assert.equal(new Set(targets).size, targets.length);
  const faces = fontsCss.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  assert.equal(faces.length, FONT_NAMES.length);
  for (const face of faces) assert.match(face, /font-display:\s*swap;/);
});

test("designCss rewrites font URLs and includes tokens and components", () => {
  const css = designCss({ fontBasePath: "/assets/fonts/" });
  assert.ok(!css.includes('url("./fonts/'));
  const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.equal(urls.length, 3);
  assert.deepEqual([...urls].sort(), FONT_NAMES.map((name) => `/assets/fonts/${name}`).sort());
  assert.match(css, /--[\w-]+\s*:/);
  for (const cls of [".arc-btn", ".arc-card", ".arc-topbar", ".arc-nav", ".arc-badge", ".arc-field"]) {
    assert.ok(css.includes(cls), `missing ${cls}`);
  }
  assert.ok(designCss({ fontBasePath: "/cdn" }).includes('url("/cdn/newsreader-400.woff2")'));
  assert.ok(designCss({ fontBasePath: "" }).includes('url("newsreader-400.woff2")'));
  const bare = designCss({ includeComponents: false });
  assert.ok(!bare.includes(".arc-btn"));
  assert.ok(bare.includes('url("/assets/fonts/newsreader-400.woff2")'));
  for (const bad of ['"/x', "')}", "</style>", "/a\nb"]) {
    assert.throws(() => designCss({ fontBasePath: bad }), RangeError);
  }
});

test("components.css only reads defined tokens and has no raw hex colors", () => {
  const tokens = TOKEN_SHEETS.map(read).join("\n");
  const defined = new Set([...tokens.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  const used = new Set([...componentsCss.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]));
  assert.ok(used.size > 0);
  const missing = [...used].filter((name) => !defined.has(name));
  assert.deepEqual(missing, [], `undefined tokens: ${missing.join(", ")}`);
  assert.doesNotMatch(componentsCss, /#[0-9a-fA-F]{3,8}/);
});

test("Newsreader ships its OFL license", () => {
  assert.ok(read("fonts/newsreader.license").includes("SIL Open Font License, Version 1.1"));
});
