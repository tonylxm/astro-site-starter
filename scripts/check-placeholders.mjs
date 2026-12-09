// Stops a production deploy that would ship starter or placeholder content.
// Runs on the built HTML, so it catches text from any source (content files, components, business.ts).
// Override for a deliberate launch with placeholders: ALLOW_PLACEHOLDERS=1 pnpm run deploy
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "dist/client";
const patterns = [
  /\bplaceholder\b/i,
  /\breplace (with|this)\b/i,
  /\blorem ipsum\b/i,
  /\bexample co\b/i,
  /\bexample\.com\b/i,
];

const htmlFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });

// Visible text plus head metadata, without markup: form `placeholder=` attributes and Tailwind's `placeholder:` classes are fine.
const readable = (html) => {
  const meta = [...html.matchAll(/<(?:meta|link)\b[^>]*>/gi)]
    .map(([tag]) => tag.match(/(?:content|href)="([^"]*)"/i)?.[1] ?? "")
    .join(" ");
  const text = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return `${meta} ${text}`.replace(/\s+/g, " ");
};

const hits = [];
for (const file of htmlFiles(root)) {
  const text = readable(readFileSync(file, "utf8"));
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const at = match.index ?? 0;
    hits.push(`${file}: …${text.slice(Math.max(0, at - 40), at + 60).trim()}…`);
    break;
  }
}

if (hits.length === 0) {
  console.log("Placeholder check passed.");
} else if (process.env.ALLOW_PLACEHOLDERS === "1") {
  console.warn(
    `Placeholder check: ${hits.length} page(s) still have placeholder text, deploying anyway (ALLOW_PLACEHOLDERS=1).`,
  );
} else {
  console.error(
    `Placeholder check failed on ${hits.length} page(s):\n${hits.join("\n")}\n\nReplace the text, or deploy on purpose with ALLOW_PLACEHOLDERS=1 pnpm run deploy.`,
  );
  process.exit(1);
}
