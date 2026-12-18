---
name: api-feature-flags-gradual-rollout
description: >-
  Use when: Decoupling code deployment from feature release so dark-launched features can be enabled safely. Designs low-latency feature flag evaluation systems supporting deterministic percentage rollouts, targeted user/tenant overrides, kill switches, and flag lifecycle hygiene. Produces: Typed feature flag client/OpenFeature wrapper with safe defaults. | Kích hoạt khi cần: Kiến trúc Feature Flag, Triển khai Theo Tỷ lệ và Kill Switches - Thiết kế hệ thống đánh giá feature flag độ trễ thấp hỗ trợ rollout theo phần trăm tất định, ghi đè theo người dùng/tenant, kill switch tức thì và quản lý vòng đời flag..
---

# Feature Flag Architecture, Percentage Rollouts, and Kill Switches (Kiến trúc Feature Flag, Triển khai Theo Tỷ lệ và Kill Switches)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Backend & API Architecture | **Repository:** `vbc-official/api-feature-flags-gradual-rollout`
> **VI Summary:** Thiết kế hệ thống đánh giá feature flag độ trễ thấp hỗ trợ rollout theo phần trăm tất định, ghi đè theo người dùng/tenant, kill switch tức thì và quản lý vòng đời flag.

## 1. When to Use / Khi nào kích hoạt
- Decoupling code deployment from feature release so dark-launched features can be enabled safely.
- Running gradual percentage rollouts (1% -> 10% -> 50% -> 100%) or beta-tenant opt-ins.
- Adding instant kill switches around risky integrations, heavy queries, or third-party dependencies.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Evaluate locally in memory: sync flag rules via streaming/polling to local memory so flag checks take microseconds and never block on network calls.
- Deterministic sticky bucketing: hash (flag_key + targeting_key) consistently so a user stays in the same cohort across requests.
- Temporary by default: every release flag must have an owner and expiration date so dead flags are cleaned up.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Flag Platform** | OpenFeature SDK + LaunchDarkly, Flagsmith, Unleash, or custom Redis/DB-backed evaluator. |
| **Targeting Context** | Evaluation attributes (user_id, tenant_id, plan_tier, region, app_version). |
| **Flag Categories** | Release toggles (short-lived), Ops/Kill switches (long-lived), or Experiment flags. |
| **Fallback Defaults** | Safe default value when the flag store is unreachable or context is missing. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Deterministic bucket: bucket_0_to_99 = uint32(hash(flag_key + ':' + entity_id)) % 100; enabled if bucket < percentage.
- Always include flag_key in the hash input so different flags do not correlate the exact same 5% of users.
- Test both flag=true and flag=false paths in automated tests for critical flows.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Using Math.random() for percentage rollouts, causing users to flip randomly between old and new behavior on every request.
- [!] Using the same entity_id hash without flag_key salt, causing the exact same 10% of users to receive every beta feature simultaneously.
- [!] Accumulating hundreds of stale, never-removed flags that make codebases unreadable and untestable.

### Verification Checklist
- [ ] Typed feature flag client/OpenFeature wrapper with safe defaults.
- [ ] Deterministic hashing bucketing function salted by flag_key.
- [ ] In-memory rule sync with kill-switch verification.
- [ ] Flag metadata registry with owner and cleanup tracking.
