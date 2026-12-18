#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
