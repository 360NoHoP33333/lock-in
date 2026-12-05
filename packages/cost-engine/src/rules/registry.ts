import type { AggregateBundle, Confidence } from "../types";

/**
 * Capabilities a rule needs from the aggregate bundle. The client's parser must
 * emit all of them; anything it truncated is a capability gap, and a rule that
 * depends on a truncated input drops one confidence step (never silently keeps
 * the same confidence).
 */
export const CAPABILITIES = [
  "serviceTotals",
  "dailyRollups",
  "series",
  "resourceIdentity",
  "evidenceRows",
  "commitmentSplit",
] as const;

export type Capability = (typeof CAPABILITIES)[number];

export interface FindingDraft {
  ruleId: string;
  ruleVersion: number;
  resourceKey: string;
  service: string;
  usageType: string;
  region: string | null;
  monthlyEstimateMicros: string;
  confidence: Confidence;
  /** Human-readable reason for the current confidence, shown in the drawer. */
  confidenceRationale: string;
  notes: readonly string[];
}

export interface RuleContext {
  bundle: AggregateBundle;
  /** Injected so rule tests never depend on the wall clock. */
  nowIso: string;
}

export interface RuleOutcome {
  findings: readonly FindingDraft[];
  notes?: readonly string[];
}

export interface RulePlugin {
  id: string;
  version: number;
  title: string;
  requires: readonly Capability[];
  detect(context: RuleContext): RuleOutcome;
}

/**
 * The five v1 rules, and exactly what each one needs before M1 writes code.
 * This table is the contract: if the bundle cannot carry a column here, the
 * rule cannot be built, and we find out now rather than in the parser.
 */
export interface PlannedRule {
  id: string;
  title: string;
  requires: readonly Capability[];
  /** What happens when a required capability is missing or truncated. */
  degradation: string;
  /** Confidence ceiling before any degradation is applied. */
  ceiling: Confidence;
}

export const RULE_PLAN: readonly PlannedRule[] = [
  {
    id: "ebs-gp2",
    title: "gp2 volumes to gp3",
    requires: ["dailyRollups", "series", "resourceIdentity", "evidenceRows", "commitmentSplit"],
    degradation: "Without ResourceId, aggregate to account+usage-type and cap at medium.",
    ceiling: "high",
  },
  {
    id: "idle-eip",
    title: "Idle Elastic IP addresses",
    requires: ["dailyRollups", "series", "resourceIdentity", "evidenceRows"],
    degradation: "Without ResourceId, report the charge total only and cap at medium.",
    ceiling: "high",
  },
  {
    id: "prev-gen-ec2",
    title: "Previous-generation EC2 families",
    requires: ["dailyRollups", "commitmentSplit", "evidenceRows"],
    degradation: "Usage-type granularity is mandatory; without it the rule must not run.",
    ceiling: "medium",
  },
  {
    id: "nat-data",
    title: "NAT Gateway data-processing hotspots",
    requires: ["dailyRollups", "series", "resourceIdentity", "evidenceRows"],
    degradation:
      "With fewer than 3 NAT resources, use the $50/mo and 5%-of-spend floor instead of the median test.",
    ceiling: "medium",
  },
  {
    id: "s3-cold",
    title: "Cold S3 buckets with no request activity",
    requires: ["dailyRollups", "series", "resourceIdentity", "evidenceRows"],
    degradation:
      "Without bucket identity, aggregate to account+usage-type, cap at low and label 'confirm access pattern'.",
    ceiling: "low",
  },
];

const registry = new Map<string, RulePlugin>();

export function registerRule(rule: RulePlugin): void {
  if (registry.has(rule.id)) {
    throw new Error(`Duplicate rule id: ${rule.id}`);
  }
  registry.set(rule.id, rule);
}

export function getRule(id: string): RulePlugin | undefined {
  return registry.get(id);
}

export function listRules(): readonly RulePlugin[] {
  return [...registry.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}

/**
 * Empty in M0 by design: rule logic lands in M1 with fixtures. The registry,
 * the plan and the capability check ship first so M1 cannot invent inputs.
 */
export function registeredRuleCount(): number {
  return registry.size;
}

export interface CapabilityReport {
  ruleId: string;
  satisfied: boolean;
  missing: readonly Capability[];
  /** True when the bundle had to fold or cap the data this rule needs. */
  truncated: boolean;
  note: string;
}

export function checkRuleCapabilities(bundle: AggregateBundle): CapabilityReport[] {
  const truncated =
    bundle.meta.truncated.seriesFolded > 0 ||
    bundle.meta.truncated.seriesCapped > 0 ||
    bundle.meta.truncated.evidenceDropped > 0;

  const identityPresent = bundle.series.some((series) => series.resourceId !== null);
  const hasRollups = bundle.dailyRollups.length > 0;
  const hasEvidence = Object.keys(bundle.evidence).length > 0;

  return RULE_PLAN.map<CapabilityReport>((rule) => {
    const missing: Capability[] = [];
    for (const capability of rule.requires) {
      switch (capability) {
        case "serviceTotals":
          if (Object.keys(bundle.meta.serviceTotals).length === 0) missing.push(capability);
          break;
        case "dailyRollups":
          if (!hasRollups) missing.push(capability);
          break;
        case "series":
          if (bundle.series.length === 0) missing.push(capability);
          break;
        case "resourceIdentity":
          if (!identityPresent) missing.push(capability);
          break;
        case "evidenceRows":
          if (!hasEvidence) missing.push(capability);
          break;
        case "commitmentSplit":
          // The split is part of every rollup row the parser emits; if there are
          // no rollups at all, it is missing. A truncated series does not remove it.
          if (!hasRollups) missing.push(capability);
          break;
      }
    }

    return {
      ruleId: rule.id,
      satisfied: missing.length === 0,
      missing,
      truncated,
      note: missing.length > 0 ? rule.degradation : truncated ? "Inputs truncated; confidence drops one step." : "Complete inputs.",
    };
  });
}

export function downgradeConfidence(confidence: Confidence): Confidence {
  return confidence === "high" ? "medium" : "low";
}
