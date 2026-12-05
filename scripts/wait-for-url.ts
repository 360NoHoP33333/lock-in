export {};

const url = process.env.WAIT_FOR_URL ?? "http://127.0.0.1:3000/";

async function main(): Promise<void> {
  const deadline = Date.now() + 60_000;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1_500) });
      if (response.ok) {
        console.log(`Ready: ${url}`);
        return;
      }
    } catch {
      // The server is still booting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(`Timed out waiting for ${url}`);
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
