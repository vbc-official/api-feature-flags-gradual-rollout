#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="048"
SKILL_SLUG="api-feature-flags-gradual-rollout"
REPO_URL="https://github.com/vbc-official/api-feature-flags-gradual-rollout.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Flag Platform" "OpenFeature SDK + LaunchDarkly, Flagsmith, Unleash, or custom Redis/DB-backed evaluator."
  printf '  - %s: %s\n' "Targeting Context" "Evaluation attributes (user_id, tenant_id, plan_tier, region, app_version)."
  printf '  - %s: %s\n' "Flag Categories" "Release toggles (short-lived), Ops/Kill switches (long-lived), or Experiment flags."
  printf '  - %s: %s\n' "Fallback Defaults" "Safe default value when the flag store is unreachable or context is missing."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Typed feature flag client/OpenFeature wrapper with safe defaults."
  printf '%s\n' "2. [ ] Deterministic hashing bucketing function salted by flag_key."
  printf '%s\n' "3. [ ] In-memory rule sync with kill-switch verification."
  printf '%s\n' "4. [ ] Flag metadata registry with owner and cleanup tracking."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
