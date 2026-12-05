/** Validate secrets when the Next server starts, never during next build. */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const { validateRuntimeEnv } = await import("./lib/env");
  validateRuntimeEnv();
}
