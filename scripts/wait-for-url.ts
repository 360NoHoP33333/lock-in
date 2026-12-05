export {};

const url = process.env.WAIT_FOR_URL ?? "http://127.0.0.1:3000/";
const deadline = Date.now() + 60_000;

while (Date.now() < deadline) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1_500) });
    if (response.ok) {
      console.log(`Ready: ${url}`);
      process.exit(0);
    }
  } catch {
    // The server is still booting.
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}

console.error(`Timed out waiting for ${url}`);
process.exit(1);
