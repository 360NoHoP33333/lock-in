/** Run Next's production build and enforce its printed First Load JS route budget. */
import { spawn } from "node:child_process";

const LIMIT_KB = 150;
const child = spawn("pnpm", ["--filter", "@lockin/web", "build"], {
  stdio: ["inherit", "pipe", "pipe"],
  env: process.env,
});

let output = "";
child.stdout.on("data", (chunk: Buffer) => {
  const text = chunk.toString();
  output += text;
  process.stdout.write(text);
});
child.stderr.on("data", (chunk: Buffer) => {
  const text = chunk.toString();
  output += text;
  process.stderr.write(text);
});

child.on("error", (error) => {
  console.error(error);
  process.exitCode = 1;
});

child.on("close", (code) => {
  if (code !== 0) {
    process.exitCode = code ?? 1;
    return;
  }

  const routes: Array<{ route: string; firstLoadKb: number }> = [];
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^\s*[├└┌] [○ƒ●] (\S+)\s+[\d.]+\s+(?:B|kB)\s+([\d.]+)\s+kB\s*$/);
    if (match) routes.push({ route: match[1]!, firstLoadKb: Number(match[2]) });
  }

  if (routes.length === 0) {
    console.error("Bundle budget failed: could not parse the Next.js route-size table.");
    process.exitCode = 1;
    return;
  }

  let failures = 0;
  for (const { route, firstLoadKb } of routes) {
    const pass = firstLoadKb <= LIMIT_KB;
    console.log(`${pass ? "PASS" : "FAIL"} First Load JS ${route}: ${firstLoadKb} kB / ${LIMIT_KB} kB`);
    if (!pass) failures += 1;
  }
  if (failures > 0) {
    console.error(`${failures} route(s) exceed the ${LIMIT_KB} kB First Load JS budget.`);
    process.exitCode = 1;
  }
});
