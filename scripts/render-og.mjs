// Renders public/og.png, the 1200x630 share image, with the site's own fonts and colors.
// Fonts are inlined as data URLs: a page built with setContent can't load file:// URLs.
// Edit `og` below for each project, then run: pnpm og
// Needs Playwright's Chromium (pnpm exec playwright install chromium) and Node 23.6+ to import business.ts.
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { business } from "../src/business.ts";

const site = readFileSync("astro.config.mjs", "utf8").match(
  /site:\s*["']([^"']+)["']/,
)?.[1];

const og = {
  // Small label above the headline, or "" for none.
  wordmark: "",
  headline: business.name,
  // Word(s) of the headline drawn in the accent color, or "" for none.
  accent: "",
  subline: business.description,
  domain: site ? new URL(site).hostname : "",
  // Match the site's palette (src/styles/global.css).
  colors: { background: "#1c1917", text: "#fafaf9", accent: "#f59e0b" },
  // woff2 paths from the project root, e.g. from @fontsource; null falls back to system fonts.
  fonts: { heading: null, body: null, mono: null },
};

if (!og.domain || og.domain === "example.com") {
  console.error(
    "Set `site` in astro.config.mjs to the production domain first.",
  );
  process.exit(1);
}

const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const face = (family, path) =>
  path
    ? `@font-face{font-family:"${family}";font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(path).toString("base64")}) format("woff2")}`
    : "";
const headline = og.accent
  ? escape(og.headline).replace(
      escape(og.accent),
      `<span>${escape(og.accent)}</span>`,
    )
  : escape(og.headline);

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${face("OG Heading", og.fonts.heading)}${face("OG Body", og.fonts.body)}${face("OG Mono", og.fonts.mono)}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;position:relative;padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between;
  background:${og.colors.background};color:${og.colors.text};font-family:"OG Body",system-ui,sans-serif}
.glow{position:absolute;right:-220px;top:-260px;width:760px;height:760px;border-radius:50%;
  background:radial-gradient(circle,color-mix(in srgb,${og.colors.accent} 55%,transparent) 0%,color-mix(in srgb,${og.colors.accent} 18%,transparent) 40%,transparent 70%)}
.mark{position:relative;font-family:"OG Mono",ui-monospace,monospace;font-size:26px;font-weight:500;letter-spacing:.32em}
h1{position:relative;font-family:"OG Heading",Georgia,serif;font-weight:400;font-size:150px;line-height:.95;letter-spacing:-.01em;max-width:1040px}
h1 span{color:${og.colors.accent}}
.foot{position:relative;display:flex;justify-content:space-between;align-items:flex-end;gap:40px}
.foot p{font-size:28px;line-height:1.35;opacity:.75;max-width:640px}
.url{font-family:"OG Mono",ui-monospace,monospace;font-size:24px;opacity:.6}
</style></head><body>
<div class="glow"></div>
${og.wordmark ? `<div class="mark">${escape(og.wordmark)}</div>` : "<div></div>"}
<h1>${headline}</h1>
<div class="foot"><p>${escape(og.subline || business.description)}</p><div class="url">${escape(og.domain)}</div></div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
});
await page.setContent(html);
// String expressions run in the page, where `document` exists; ESLint lints this file as Node.
await page.evaluate("document.fonts.ready");
const failed = await page.evaluate(
  '[...document.fonts].filter((f) => f.status !== "loaded").map((f) => f.family)',
);
if (failed.length)
  console.warn(`Fonts not loaded, using fallbacks: ${failed.join(", ")}`);
await page.screenshot({ path: "public/og.png" });
await browser.close();
console.log("Wrote public/og.png (1200x630). Long headlines: check it fits.");
