import { describe, expect, it } from "vitest";

import { validateServerEnv, type EnvInput } from "@/lib/env";

const validEnv: EnvInput = {
  NEXT_PUBLIC_SUPABASE_URL: "https://lockin-test.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYW5vbiIsImlhdCI6MTcwMDAwMDAwMH0.signature",
  SUPABASE_SERVICE_ROLE_KEY:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIiwiaWF0IjoxNzAwMDAwMDAwfQ.signature",
  DATABASE_URL: "postgresql://lockin:secret@localhost:5432/lockin",
  NEXT_PUBLIC_ANALYZER_ENABLED: "false",
};

describe("server environment validation", () => {
  it("reports each missing key by name and never includes values", () => {
    expect(() => validateServerEnv({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL: is missing/);
    try {
      validateServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "sensitive-service-secret" });
    } catch (error) {
      const message = String(error);
      expect(message).toContain("DATABASE_URL: is missing");
      expect(message).not.toContain("sensitive-service-secret");
    }
  });

  it("names malformed URLs without echoing the malformed value", () => {
    expect(() => validateServerEnv({ ...validEnv, NEXT_PUBLIC_SUPABASE_URL: "private-not-a-url" }))
      .toThrow(/NEXT_PUBLIC_SUPABASE_URL: is malformed/);
  });

  it("rejects placeholders in production", () => {
    expect(() => validateServerEnv({
      ...validEnv,
      SUPABASE_SERVICE_ROLE_KEY: "<your-service-role-key>",
    }, "production")).toThrow(/SUPABASE_SERVICE_ROLE_KEY: placeholder value is not allowed in production/);
  });

  it("accepts a valid fixture and defaults the analyzer off", () => {
    const { NEXT_PUBLIC_ANALYZER_ENABLED: _flag, ...withoutFlag } = validEnv;
    const parsed = validateServerEnv(withoutFlag, "production");
    expect(parsed.NEXT_PUBLIC_SUPABASE_URL).toBe(validEnv.NEXT_PUBLIC_SUPABASE_URL);
    expect(parsed.NEXT_PUBLIC_ANALYZER_ENABLED).toBe("false");
  });
});
