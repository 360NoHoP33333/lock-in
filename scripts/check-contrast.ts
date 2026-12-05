/**
 * Measured proof for the glass, not a vibe check.
 *
 * Parses the real token file, composites each glass tier over the brightest and
 * the plainest backdrop the mesh can produce, and computes WCAG 2.2 contrast
 * for every text token on every tier. Fails the build below 4.5:1 (3:1 for
 * large text and non-text UI), and writes lib/design/contrast.json so /design
 * can display the same numbers a reviewer is checking.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const TOKENS_PATH = join(ROOT, "apps/web/styles/tokens.css");
const OUT_PATH = join(ROOT, "apps/web/lib/design/contrast.json");

type RGB = { r: number; g: number; b: number };

function parseColor(raw: string): RGB & { a: number } {
  const value = raw.trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const int = Number.parseInt(hex[1]!, 16);
    return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255, a: 1 };
  }
  const rgba = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i.exec(value);
  if (rgba) {
    return {
      r: Number(rgba[1]),
      g: Number(rgba[2]),
      b: Number(rgba[3]),
      a: rgba[4] === undefined ? 1 : Number(rgba[4]),
    };
  }
  throw new Error(`Unsupported colour in tokens.css: ${value}`);
}

function composite(over: RGB, layer: RGB, alpha: number): RGB {
  return {
    r: layer.r * alpha + over.r * (1 - alpha),
    g: layer.g * alpha + over.g * (1 - alpha),
    b: layer.b * alpha + over.b * (1 - alpha),
  };
}

function channelLuminance(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(color: RGB): number {
  return (
    0.2126 * channelLuminance(color.r) +
    0.7152 * channelLuminance(color.g) +
    0.0722 * channelLuminance(color.b)
  );
}

function contrast(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

function hex(color: RGB): string {
  const to = (value: number) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, "0");
  return `#${to(color.r)}${to(color.g)}${to(color.b)}`.toUpperCase();
}

/* ------------------------------------------------------------------ tokens */

function extractBlock(css: string, selector: string): string {
  const start = css.indexOf(selector);
  if (start === -1) throw new Error(`Selector not found: ${selector}`);
  const open = css.indexOf("{", start);
  const close = css.indexOf("}", open);
  return css.slice(open + 1, close);
}

function parseVars(block: string): Map<string, string> {
  const vars = new Map<string, string>();
  for (const line of block.split("\n")) {
    const match = /^\s*(--[a-z0-9-]+)\s*:\s*([^;]+);/i.exec(line);
    if (match) vars.set(match[1]!, match[2]!.trim());
  }
  return vars;
}

const css = readFileSync(TOKENS_PATH, "utf8");
const themes = [
  { name: "dark", vars: parseVars(extractBlock(css, ":root {\n  /* ---- Canvas")) },
  // The light block is identified by its first token rather than by guessing indices.
  { name: "light", vars: parseVars(extractBlock(css, '[data-theme="light"] {')) },
];

// `:root` in extractBlock above starts at the canvas comment; re-parse the whole
// root block so every token is captured.
const rootVars = parseVars(extractBlock(css, ":root {"));
themes[0]!.vars = rootVars;

/* ------------------------------------------------------------------ pairs */

interface Pair {
  label: string;
  fg: string;
  backdrop: "plain" | "tier1" | "tier2" | "tier3";
  tint?: string;
  threshold: number;
}

const PAIRS: Pair[] = [
  { label: "Body text on canvas (worst backdrop)", fg: "--fg", backdrop: "plain", threshold: 4.5 },
  { label: "Body text on glass-1", fg: "--fg", backdrop: "tier1", threshold: 4.5 },
  { label: "Body text on glass-2", fg: "--fg", backdrop: "tier2", threshold: 4.5 },
  { label: "Body text on glass-3", fg: "--fg", backdrop: "tier3", threshold: 4.5 },
  { label: "Muted text on glass-2", fg: "--fg-muted", backdrop: "tier2", threshold: 4.5 },
  { label: "Muted text on glass-3", fg: "--fg-muted", backdrop: "tier3", threshold: 4.5 },
  { label: "Subtle text on glass-3", fg: "--fg-subtle", backdrop: "tier3", threshold: 4.5 },
  { label: "Subtle text on canvas (worst backdrop)", fg: "--fg-subtle", backdrop: "plain", threshold: 4.5 },
  { label: "Brand text on glass-2", fg: "--brand-text", backdrop: "tier2", threshold: 4.5 },
  { label: "Brand text on brand tint", fg: "--brand-text", backdrop: "tier2", tint: "--brand-soft", threshold: 4.5 },
  { label: "Accent text on glass-2", fg: "--accent-text", backdrop: "tier2", threshold: 4.5 },
  { label: "Accent text on accent tint", fg: "--accent-text", backdrop: "tier2", tint: "--accent-soft", threshold: 4.5 },
  { label: "Danger text on danger tint", fg: "--danger-text", backdrop: "tier2", tint: "--danger-soft", threshold: 4.5 },
  { label: "Warning text on warning tint", fg: "--warn-text", backdrop: "tier2", tint: "--warn-soft", threshold: 4.5 },
  { label: "Info text on info tint", fg: "--info-text", backdrop: "tier2", tint: "--info-soft", threshold: 4.5 },
  { label: "Primary button label", fg: "--accent-ink", backdrop: "plain", tint: "--accent", threshold: 4.5 },
  { label: "Focus ring against glass-3", fg: "--focus-ring", backdrop: "tier3", threshold: 3 },
];

interface Row {
  theme: string;
  pair: string;
  foreground: string;
  background: string;
  ratio: number;
  threshold: number;
  pass: boolean;
}

const rows: Row[] = [];
let failures = 0;

for (const theme of themes) {
  const vars = theme.vars;
  const get = (name: string): string => {
    const value = vars.get(name);
    if (!value) throw new Error(`Missing token ${name} in ${theme.name}`);
    return value;
  };

  const canvas = parseColor(get("--canvas"));
  const meshLayers = [
    parseColor(get("--mesh-emerald")),
    parseColor(get("--mesh-indigo")),
    parseColor(get("--mesh-sky")),
  ];

  // Full-strength mesh: every layer at its peak over the same point. This is the
  // worst case for each glass tier in both themes.
  let mesh: RGB = { r: canvas.r, g: canvas.g, b: canvas.b };
  for (const layer of meshLayers) {
    mesh = composite(mesh, layer, layer.a);
  }

  const glass = (tier: 1 | 2 | 3, base: RGB): RGB => {
    const fill = parseColor(get(`--glass-${tier}-fill`));
    return composite(base, fill, fill.a);
  };

  for (const pair of PAIRS) {
    const fg = parseColor(get(pair.fg));

    // Evaluate against both the plainest and the busiest backdrop, then keep the
    // worst ratio. A number that only passes in the calm corner is not a pass.
    const candidates: RGB[] = [];
    for (const base of [canvas, mesh] as RGB[]) {
      if (pair.backdrop === "plain") candidates.push(base);
      else candidates.push(glass(Number(pair.backdrop.slice(-1)) as 1 | 2 | 3, base));
    }

    if (pair.tint) {
      const tint = parseColor(get(pair.tint));
      candidates.forEach((candidate, index) => {
        candidates[index] = composite(candidate, tint, tint.a);
      });
    }

    const ratios = candidates.map((background) => ({
      background,
      ratio: contrast(fg, background),
    }));
    const worst = ratios.reduce((min, current) => (current.ratio < min.ratio ? current : min));

    const pass = worst.ratio >= pair.threshold;
    if (!pass) failures += 1;

    rows.push({
      theme: theme.name,
      pair: pair.label,
      foreground: hex(fg),
      background: hex(worst.background),
      ratio: Number(worst.ratio.toFixed(2)),
      threshold: pair.threshold,
      pass,
    });
  }
}

rows.sort((a, b) => a.theme.localeCompare(b.theme) || a.pair.localeCompare(b.pair));

mkdirSync(join(ROOT, "apps/web/lib/design"), { recursive: true });
writeFileSync(
  OUT_PATH,
  `${JSON.stringify({ generatedBy: "scripts/check-contrast.ts", rows }, null, 2)}\n`,
  "utf8",
);

const width = Math.max(...rows.map((row) => row.pair.length));
for (const row of rows) {
  const mark = row.pass ? "PASS" : "FAIL";
  // eslint-disable-next-line no-console
  console.log(
    `${mark}  ${row.theme.padEnd(5)}  ${row.pair.padEnd(width)}  ${row.ratio.toFixed(2)}:1 (min ${row.threshold})  ${row.foreground} on ${row.background}`,
  );
}

if (failures > 0) {
  // eslint-disable-next-line no-console
  console.error(`\n${failures} contrast pair(s) below threshold.`);
  process.exit(1);
}
// eslint-disable-next-line no-console
console.log(`\n${rows.length} pairs at or above threshold in both themes.`);
