# Feature Flag Architecture, Percentage Rollouts, and Kill Switches (Kiến trúc Feature Flag, Triển khai Theo Tỷ lệ và Kill Switches)

> **Category / Danh mục:** Backend & API Architecture | **Repository:** `vbc-official/api-feature-flags-gradual-rollout` | **License:** MIT

- **EN:** Designs low-latency feature flag evaluation systems supporting deterministic percentage rollouts, targeted user/tenant overrides, kill switches, and flag lifecycle hygiene.
- **VI:** **Kiến trúc Feature Flag, Triển khai Theo Tỷ lệ và Kill Switches** - Thiết kế hệ thống đánh giá feature flag độ trễ thấp hỗ trợ rollout theo phần trăm tất định, ghi đè theo người dùng/tenant, kill switch tức thì và quản lý vòng đời flag.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Feature Flag Architecture, Percentage Rollouts, and Kill Switches** (**Kiến trúc Feature Flag, Triển khai Theo Tỷ lệ và Kill Switches**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Decoupling code deployment from feature release so dark-launched features can be enabled safely.
- Running gradual percentage rollouts (1% -> 10% -> 50% -> 100%) or beta-tenant opt-ins.
- Adding instant kill switches around risky integrations, heavy queries, or third-party dependencies.

**Sample Prompts (EN / VI):**
- *"Use `api-feature-flags-gradual-rollout` to execute Feature Flag Architecture, Percentage Rollouts, and Kill Switches for my current project."*
- *"Áp dụng skill `api-feature-flags-gradual-rollout` (Kiến trúc Feature Flag, Triển khai Theo Tỷ lệ và Kill Switches) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Feature Flag Architecture, Percentage Rollouts, and Kill Switches."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Evaluate locally in memory: sync flag rules via streaming/polling to local memory so flag checks take microseconds and never block on network calls.
- Deterministic sticky bucketing: hash (flag_key + targeting_key) consistently so a user stays in the same cohort across requests.
- Temporary by default: every release flag must have an owner and expiration date so dead flags are cleaned up.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Flag Platform** | OpenFeature SDK + LaunchDarkly, Flagsmith, Unleash, or custom Redis/DB-backed evaluator. |
| **Targeting Context** | Evaluation attributes (user_id, tenant_id, plan_tier, region, app_version). |
| **Flag Categories** | Release toggles (short-lived), Ops/Kill switches (long-lived), or Experiment flags. |
| **Fallback Defaults** | Safe default value when the flag store is unreachable or context is missing. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Flag Platform": "<OpenFeature SDK + LaunchDarkly, Flagsmith, Unlea>",
  "Targeting Context": "<Evaluation attributes (user_id, tenant_id, plan_>",
  "Flag Categories": "<Release toggles (short-lived), Ops/Kill switches>",
  "Fallback Defaults": "<Safe default value when the flag store is unreac>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Standardize Flag Interface (OpenFeature / Wrapper)
  - Wrap flag evaluation behind a typed interface or OpenFeature client so application code is decoupled from the vendor.
  - Define explicit safe default values for every flag evaluation call.

### Step 2: Implement Deterministic Bucketing
  - Compute bucket = murmurhash3_or_sha256(`${flagKey}:${subjectKey}`) % 10000 (0.01% granularity) for percentage rollouts.
  - Evaluate rules in strict precedence: explicit kill-switch off -> tenant/user allowlist -> segment rules -> percentage rollout -> default.

### Step 3: Build Low-Latency Local Cache & Streaming Sync
  - Keep active flag rulesets in process memory refreshed via SSE/WebSocket or background polling (for example, every 15-30s) with ETag.
  - Never make a synchronous HTTP/DB query per flag check inside hot request loops.

### Step 4: Instrument Flag Evaluations & Kill Switches
  - Attach evaluated flag variants to telemetry/traces when debugging incidents.
  - Verify kill switches for non-essential features (for example, disable_ai_recommendations) take effect within seconds without redeploying.

### Step 5: Enforce Flag Lifecycle and Cleanup
  - Tag every release flag with created_at, owner, and target_removal_date.
  - Schedule cleanup PRs once a flag reaches 100% rollout and stabilizes, removing dead branches and tests.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Deterministic bucket: bucket_0_to_99 = uint32(hash(flag_key + ':' + entity_id)) % 100; enabled if bucket < percentage.
- Always include flag_key in the hash input so different flags do not correlate the exact same 5% of users.
- Test both flag=true and flag=false paths in automated tests for critical flows.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Using Math.random() for percentage rollouts, causing users to flip randomly between old and new behavior on every request.
- [!] Using the same entity_id hash without flag_key salt, causing the exact same 10% of users to receive every beta feature simultaneously.
- [!] Accumulating hundreds of stale, never-removed flags that make codebases unreadable and untestable.

### Verification Checklist
- [ ] Typed feature flag client/OpenFeature wrapper with safe defaults.
- [ ] Deterministic hashing bucketing function salted by flag_key.
- [ ] In-memory rule sync with kill-switch verification.
- [ ] Flag metadata registry with owner and cleanup tracking.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/api-feature-flags-gradual-rollout.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\api-feature-flags-gradual-rollout` (Windows) or `~/.gemini/config/plugins/api-feature-flags-gradual-rollout` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/api-feature-flags-gradual-rollout/` into `.agents/skills/api-feature-flags-gradual-rollout` or `.claude/skills/api-feature-flags-gradual-rollout`.

### Repository Layout / Cấu trúc tệp
```text
api-feature-flags-gradual-rollout/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/api-feature-flags-gradual-rollout/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
