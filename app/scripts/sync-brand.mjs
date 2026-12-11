#!/usr/bin/env node
/**
 * Copies Langtrain's design tokens (colours, fonts, radii) from the website,
 * where design/tokens.json is their one source, into the app and the engine's
 * built-in web page. The "Sync design" workflow runs it weekly and opens a
 * pull request when the design has changed; the app never fetches at runtime.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const SITE = "https://www.langtrain.dev/brand";

const get = async (file) => {
  const res = await fetch(`${SITE}/${file}`);
  if (!res.ok) throw new Error(`${SITE}/${file}: ${res.status}`);
  return res.text();
};

const css = await get("tokens.css");
const { dark } = JSON.parse(await get("tokens.json"));
const COLOUR = /^#[0-9a-fA-F]{6}$/;
if (!css.includes("--lt-bg:") || !Object.values(dark).every((v) => COLOUR.test(v))) throw new Error("Unexpected design tokens; nothing written.");

fs.writeFileSync(path.join(ROOT, "app/src/styles/brand.css"), css);

// The engine page has its own names for the same colours. Only its first
// :root (the dark palette) is updated.
const NAMES = { "bg-page": "bg", "bg-inset": "inset", "bg-panel": "panel", "bg-raised": "raised", "bg-selected": "selected", line: "line", "line-strong": "line-strong", fg: "fg", "fg-strong": "fg-strong", "fg-muted": "fg-muted", "fg-faint": "fg-faint", signal: "signal", "signal-300": "signal-300", "signal-700": "signal-700", "signal-ink": "signal-ink", mint: "mint", sky: "sky", amber: "amber", rose: "rose" };
const file = path.join(ROOT, "engine/crates/web/assets/app.css");
const page = fs.readFileSync(file, "utf8");
const start = page.indexOf(":root {");
const end = page.indexOf("}", start);
let block = page.slice(start, end);
for (const [name, token] of Object.entries(NAMES)) block = block.replace(new RegExp(`(--${name}: )#[0-9a-fA-F]{6};`), `$1${dark[token]};`);
fs.writeFileSync(file, page.slice(0, start) + block + page.slice(end));
console.log("Design tokens synced.");
