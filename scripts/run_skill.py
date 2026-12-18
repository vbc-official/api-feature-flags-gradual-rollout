#!/usr/bin/env python3
"""Python runner and input validator for api-feature-flags-gradual-rollout."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
