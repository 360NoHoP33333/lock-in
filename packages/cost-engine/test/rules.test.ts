import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  checkRuleCapabilities,
  downgradeConfidence,
  listRules,
  registeredRuleCount,
  registerRule,
  RULE_PLAN,
} from "../src/rules/registry.js";
import { bundleFromJson } from "../src/serialize.js";

const load = (name: string) =>
  bundleFromJson(readFileSync(join(process.cwd(), "fixtures", name), "utf8"));

describe("rule plan", () => {
  it("lists exactly the five v1 rules", () => {
    expect(RULE_PLAN.map((rule) => rule.id).sort()).toEqual([
      "ebs-gp2",
      "idle-eip",
      "nat-data",
      "prev-gen-ec2",
      "s3-cold",
    ]);
  });

  it("registers nothing in M0 — rule logic lands in M1 with fixtures", () => {
    expect(registeredRuleCount()).toBe(0);
    expect(listRules()).toEqual([]);
  });

  it("every planned rule can be satisfied by a rich bundle", () => {
    const reports = checkRuleCapabilities(load("bundle-messy.json"));
    expect(reports.filter((report) => !report.satisfied)).toEqual([]);
  });

  it("flags truncation on a capped bundle so confidence can drop", () => {
    const reports = checkRuleCapabilities(load("bundle-capped.json"));
    const s3 = reports.find((report) => report.ruleId === "s3-cold")!;
    expect(s3.truncated).toBe(true);
    expect(s3.note).toMatch(/truncated/i);
  });

  it("degrades confidence one step, and never below low", () => {
    expect(downgradeConfidence("high")).toBe("medium");
    expect(downgradeConfidence("medium")).toBe("low");
    expect(downgradeConfidence("low")).toBe("low");
  });

  it("rejects duplicate rule ids instead of silently overwriting", () => {
    const rule = {
      id: "test-only",
      version: 1,
      title: "test",
      requires: [],
      detect: () => ({ findings: [] }),
    };
    registerRule(rule);
    expect(() => registerRule(rule)).toThrow(/Duplicate rule id/);
    expect(registeredRuleCount()).toBe(1);
  });
});
