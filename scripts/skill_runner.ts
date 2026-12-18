import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "048",
  "slug": "api-feature-flags-gradual-rollout",
  "title": "Feature Flag Architecture, Percentage Rollouts, and Kill Switches",
  "description": "Designs low-latency feature flag evaluation systems supporting deterministic percentage rollouts, targeted user/tenant overrides, kill switches, and flag lifecycle hygiene.",
  "category": "Backend & API Architecture",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Flag Platform",
      "detail": "OpenFeature SDK + LaunchDarkly, Flagsmith, Unleash, or custom Redis/DB-backed evaluator."
    },
    {
      "field": "Targeting Context",
      "detail": "Evaluation attributes (user_id, tenant_id, plan_tier, region, app_version)."
    },
    {
      "field": "Flag Categories",
      "detail": "Release toggles (short-lived), Ops/Kill switches (long-lived), or Experiment flags."
    },
    {
      "field": "Fallback Defaults",
      "detail": "Safe default value when the flag store is unreachable or context is missing."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Standardize Flag Interface (OpenFeature / Wrapper)",
      "actions": [
        "Wrap flag evaluation behind a typed interface or OpenFeature client so application code is decoupled from the vendor.",
        "Define explicit safe default values for every flag evaluation call."
      ]
    },
    {
      "stepTitle": "Implement Deterministic Bucketing",
      "actions": [
        "Compute bucket = murmurhash3_or_sha256(`${flagKey}:${subjectKey}`) % 10000 (0.01% granularity) for percentage rollouts.",
        "Evaluate rules in strict precedence: explicit kill-switch off -> tenant/user allowlist -> segment rules -> percentage rollout -> default."
      ]
    },
    {
      "stepTitle": "Build Low-Latency Local Cache & Streaming Sync",
      "actions": [
        "Keep active flag rulesets in process memory refreshed via SSE/WebSocket or background polling (for example, every 15-30s) with ETag.",
        "Never make a synchronous HTTP/DB query per flag check inside hot request loops."
      ]
    },
    {
      "stepTitle": "Instrument Flag Evaluations & Kill Switches",
      "actions": [
        "Attach evaluated flag variants to telemetry/traces when debugging incidents.",
        "Verify kill switches for non-essential features (for example, disable_ai_recommendations) take effect within seconds without redeploying."
      ]
    },
    {
      "stepTitle": "Enforce Flag Lifecycle and Cleanup",
      "actions": [
        "Tag every release flag with created_at, owner, and target_removal_date.",
        "Schedule cleanup PRs once a flag reaches 100% rollout and stabilizes, removing dead branches and tests."
      ]
    }
  ],
  "rules": [
    "Deterministic bucket: bucket_0_to_99 = uint32(hash(flag_key + ':' + entity_id)) % 100; enabled if bucket < percentage.",
    "Always include flag_key in the hash input so different flags do not correlate the exact same 5% of users.",
    "Test both flag=true and flag=false paths in automated tests for critical flows."
  ],
  "pitfalls": [
    "Using Math.random() for percentage rollouts, causing users to flip randomly between old and new behavior on every request.",
    "Using the same entity_id hash without flag_key salt, causing the exact same 10% of users to receive every beta feature simultaneously.",
    "Accumulating hundreds of stale, never-removed flags that make codebases unreadable and untestable."
  ],
  "checklist": [
    "Typed feature flag client/OpenFeature wrapper with safe defaults.",
    "Deterministic hashing bucketing function salted by flag_key.",
    "In-memory rule sync with kill-switch verification.",
    "Flag metadata registry with owner and cleanup tracking."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
