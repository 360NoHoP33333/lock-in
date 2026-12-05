import { z } from "zod";

const serverSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DATABASE_URL: z.string().url().refine((value) => /^postgres(?:ql)?:\/\//.test(value), {
    message: "must be a PostgreSQL URL",
  }),
  NEXT_PUBLIC_ANALYZER_ENABLED: z.enum(["true", "false"]).default("false"),
});

export type ServerEnv = z.infer<typeof serverSchema>;
export type EnvInput = Record<string, string | undefined>;

const REQUIRED_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "DATABASE_URL",
] as const;

const PLACEHOLDER = /(?:<[^>]+>|\b(?:your|replace[-_ ]?me|changeme|placeholder|example)\b)/i;

/**
 * Validate a supplied snapshot, never process.env by itself, so callers and tests
 * cannot accidentally expose values through thrown Zod errors.
 */
export function validateServerEnv(input: EnvInput, mode: "development" | "production" = "development"): ServerEnv {
  const issues: string[] = [];
  const parsed = serverSchema.safeParse(input);

  if (!parsed.success) {
    const seen = new Set<string>();
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] ? String(issue.path[0]) : "environment";
      if (seen.has(key)) continue;
      seen.add(key);
      issues.push(`${key}: ${input[key] === undefined ? "is missing" : "is malformed"}`);
    }
  }

  if (mode === "production") {
    for (const key of REQUIRED_KEYS) {
      const value = input[key];
      if (value && PLACEHOLDER.test(value) && !issues.some((issue) => issue.startsWith(`${key}:`))) {
        issues.push(`${key}: placeholder value is not allowed in production`);
      }
    }
  }

  if (issues.length > 0) {
    throw new Error(`Invalid server environment:\n${issues.map((issue) => `- ${issue}`).join("\n")}`);
  }

  if (!parsed.success) {
    // The detailed, value-free issue list above is the public diagnostic.
    throw new Error("Invalid server environment.");
  }
  return parsed.data;
}

export function validateRuntimeEnv(): void {
  validateServerEnv(process.env, process.env.NODE_ENV === "production" ? "production" : "development");
}
