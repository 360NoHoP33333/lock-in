/**
 * Token discipline gate.
 *
 * Components may not contain a literal colour, radius, shadow, duration or
 * easing. Everything comes from styles/tokens.css, so re-theming is a data
 * change rather than a code hunt.
 *
 * Allowed exceptions, each with a reason:
 *  - styles/tokens.css and app/globals.css own the values
 *  - app/layout.tsx theme-color metadata needs literal hex (the browser reads it
 *    before any CSS exists)
 *  - *.json fixture data
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SCAN = [join(ROOT, "apps/web/components"), join(ROOT, "apps/web/app")];
const ALLOW_FILES = new Set([
  "apps/web/styles/tokens.css",
  "apps/web/app/globals.css",
  "apps/web/app/layout.tsx",
]);

const HEX = /#[0-9a-fA-F]{3,8}\b/;
const RGBA = /\brgba?\(/;
const RAW_DURATION = /(^|[\s"'])transition-duration:\s*\d+m?s/;

interface Finding {
  file: string;
  line: number;
  text: string;
  reason: string;
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const findings: Finding[] = [];

for (const dir of SCAN) {
  for (const file of walk(dir)) {
    if (!/\.(tsx?|css)$/.test(file)) continue;
    const rel = relative(ROOT, file).replaceAll("\\", "/");
    if (ALLOW_FILES.has(rel)) continue;

    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, index) => {
      if (line.trimStart().startsWith("//") || line.trimStart().startsWith("*")) return;

      if (HEX.test(line)) {
        findings.push({ file: rel, line: index + 1, text: line.trim(), reason: "literal hex colour" });
      }
      if (RGBA.test(line)) {
        findings.push({ file: rel, line: index + 1, text: line.trim(), reason: "literal rgba colour" });
      }
      if (RAW_DURATION.test(line)) {
        findings.push({ file: rel, line: index + 1, text: line.trim(), reason: "raw duration" });
      }
    });
  }
}

if (findings.length > 0) {
  for (const finding of findings) {
    console.error(`${finding.file}:${finding.line}  ${finding.reason}\n    ${finding.text}`);
  }
  console.error(
    `\n${findings.length} token violation(s). Add the value to styles/tokens.css and reference it with var().`,
  );
  process.exit(1);
}

console.log("Tokens: no literal colours or durations outside tokens.css.");
