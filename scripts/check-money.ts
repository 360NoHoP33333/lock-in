/**
 * Money discipline gate.
 *
 * The lint rule catches parseFloat in the app; this catches the patterns lint
 * cannot see: float parsing inside the engine, and money-shaped fields typed as
 * number. Money is integer micros or a decimal string, never a float.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SCAN = [
  join(ROOT, "apps/web/app"),
  join(ROOT, "apps/web/components"),
  join(ROOT, "apps/web/lib"),
  join(ROOT, "packages/cost-engine/src"),
  join(ROOT, "packages/db/src"),
];

const BANNED: Array<{ pattern: RegExp; reason: string; allow?: (file: string) => boolean }> = [
  { pattern: /\bparseFloat\s*\(/, reason: "parseFloat on a money value" },
  { pattern: /Number\.parseFloat\s*\(/, reason: "Number.parseFloat on a money value" },
  { pattern: /Math\.round\([^)]*\*\s*100\s*\)\s*\/\s*100/, reason: "float cents rounding" },
  {
    pattern: /\b(total|cost|spend|savings|estimate|amount)[A-Za-z]*\s*:\s*number\b/i,
    reason: "money-shaped field typed as number",
  },
  {
    // Chart geometry and ratios legitimately use toFixed. A money-shaped name on
    // the same line does not get to.
    pattern: /\b(cost|total|spend|savings|amount|price|revenue)[A-Za-z]*\b[^\n]*toFixed\(/i,
    reason: "toFixed on money (use formatMoney)",
    allow: (file) => file.endsWith("fixtures.ts") || file.includes("/scripts/"),
  },
];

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
    if (!/\.tsx?$/.test(file)) continue;
    if (/\.test\.tsx?$/.test(file)) continue;
    const rel = relative(ROOT, file).replaceAll("\\", "/");
    if (rel.includes("/lib/money.ts")) continue;

    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, index) => {
        const trimmed = line.trimStart();
        if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;

        for (const rule of BANNED) {
          if (rule.allow && rule.allow(rel)) continue;
          if (rule.pattern.test(line)) {
            findings.push({ file: rel, line: index + 1, text: trimmed, reason: rule.reason });
          }
        }
      });
  }
}

if (findings.length > 0) {
  for (const finding of findings) {
    console.error(`${finding.file}:${finding.line}  ${finding.reason}\n    ${finding.text}`);
  }
  console.error(
    `\n${findings.length} money violation(s). Use toMicros()/formatMoney() from @lockin/cost-engine.`,
  );
  process.exit(1);
}

console.log("Money: no float parsing or money-shaped numbers found.");
