# Product Design & PMO Governance Specification

> **Document Scope**: This specification explains the product architecture, PMO governance rules, deterministic calculation formulas, and frontend layout engineering behind **ReleaseCalendar Pro** (`https://evanleegogogo3.github.io/ReleaseCalendar/`).

---

## 1. Multi-Tier Release Train Model

Complex multimedia client ecosystems ship on staggered cadences across three architectural tiers:

| Tier | Tracks | Train Duration | Standard Phase Sequence |
| :--- | :--- | :--- | :--- |
| **Upstream Engine** | `Prism Engine` | 13 days (Day 0..12) | `kickoff` (0..1) -> `dev` (2..7) -> `freeze` (8) -> `qa` (9..11) -> `release` (12) |
| **Midstream SDK** | `Nova Effects SDK`, `Orbit AI SDK` | 13 days (Day 0..12) | `kickoff` (0..1) -> `dev` (2..7) -> `freeze` (8) -> `qa` (9..11) -> `release` (12) |
| **Downstream Host App** | `Pulse Global App`, `Aura Domestic App` | 18 days (Day 0..17) | `dev` (0..7) -> `freeze` (8..9) -> `qa` (10..12) -> `rollout` (13..16) -> `release` (17) |

### Visual Encoding Rules
- **Execution Phases (`kickoff`, `dev`, `qa`, `rollout`)**: Tinted background fill with a `3px` left accent border in the track color, keeping dense multi-track weeks visually calm.
- **Hard Governance Gates (`freeze`, `release`)**: High-contrast solid fill in the track color with white text so freeze cutoffs and publish/launch dates stand out immediately.
- **Change Freeze Windows**: Diagonal amber hatched day cells (`rgba(251, 188, 4, 0.08)` / `rgba(254, 247, 224, 0.32)`) paired with a `Freeze` / `封版保护` chip.

---

## 2. Cross-Track Dependency & Handoff Buffer Engine

Implemented in `resolveDeliveryChain` (`src/utils/releaseLogic.js`).

### 2.1 Explicit & Auto-Matched Linkage
- Releases maintain bidirectional links (`upstreamIds` and `targetHostIds`).
- If a midstream SDK or upstream engine release has no explicit `targetHostIds`, the engine falls back to finding the earliest downstream host release (`Pulse Global App` / `Aura Domestic App`) whose `Code Freeze` starts on or after the SDK's `Publish` date (`autoMatched: true`).

### 2.2 Buffer Calculation Formula
For every `(upstream, downstream)` pair:

```text
handoffDelta = diffDaysYMD(downstreamHostFreezeStart, upstreamPublishEnd)
```

| `handoffDelta` | Status Badge (`EN`) | Status Badge (`中文`) | PMO Interpretation |
| :--- | :--- | :--- | :--- |
| `>= +1` days | `+Nd buffer · Safe` | `交接缓冲 +N 天 · 安全` | Upstream ships at least 1 day before host freeze cutoff. |
| `0` days | `0d handoff · Tight` | `同日压线交接 · 紧缓冲` | Same-day handoff leaves zero integration slack. |
| `< 0` days | `Nd after freeze · Conflict` | `晚于宿主封版 N 天 · 冲突` | Upstream ships after host freeze; integration slips unless shifted. |

### 2.3 Delivery Chain Focus (2-Hop Isolation)
Clicking **`Focus Delivery Chain`** computes a `chainIds` set covering:
1. The inspected release itself.
2. Direct upstream dependencies (`upstream`) and their upstream parents (`2-hop` ancestors).
3. Direct downstream host apps (`downstream`) and sibling upstream dependencies feeding into those same host releases.

Activating Chain Focus dims/filters out unrelated versions across **Month**, **Gantt**, and **Search**, letting PMOs inspect one delivery lineage in isolation.

---

## 3. PMO Risk Radar Engine

Implemented in `analyzeRisks` (`src/utils/releaseLogic.js`), executed reactively whenever releases change (on train shift, milestone edit, creation, or deletion).

| Rule ID | Condition | Severity | Demo Example (`2026-12-17`) | Automated Advice |
| :--- | :--- | :--- | :--- | :--- |
| `handoff_slip` | Upstream `release` end > target Host App `freeze` start (`delta < 0`) | **High** | `Orbit-3.2.0` (`2026-12-20`) vs. `Pulse-45.3.0` Code Freeze (`2026-12-19`, `-1d`) | Shift upstream train earlier by `|delta| + 1` days or extend host freeze. |
| `tight_buffer` | Upstream `release` end == target Host App `freeze` start (`delta === 0`) | **Medium** | Zero-day boundary handoff | Reserve at least `+1d` integration buffer. |
| `freeze_collision` | Host App `release` segment overlaps any Change Freeze Window `[fw.start, fw.end]` | **Medium** | `Aura-32.7.0` Full Launch (`2026-12-23`) inside `Peak Campaign Code Freeze` (`2026-12-22 ~ 2026-12-25`) | Move Full Launch after freeze window end or pull ahead of window start. |

---

## 4. Git Branch Lifecycle & Merge Guidance

Implemented in `getMergeGuidance` (`src/utils/releaseLogic.js`), comparing `DEMO_TODAY_YMD` (`2026-12-17`) against `branchCutDate` and the `release` milestone end date:

```mermaid
stateDiagram-v2
  [*] --> PreCut: Today < branchCutDate
  PreCut --> CodeFrozen: Today >= branchCutDate
  CodeFrozen --> Shipped: Today > releaseDate

  PreCut: Merge features & fixes directly into main
  CodeFrozen: Freeze active -> cherry-pick -x P0/P1 fixes to release/*
  Shipped: Branch sealed -> cut hotfix/* from release tag
```

Inside the Inspector Drawer, engineers get instant status badges, direct target-branch advice, and one-click copy buttons for both the branch name (e.g., `release/orbit-3.2.0`) and `git cherry-pick -x <commit-sha>` workflow.

---

## 5. Delivery Health & Decoupled Delay Attribution

Each release carries a normalized governance telemetry model (`metrics`):
- **Funnel Metrics**: `Committed`, `Dev Ready`, and `QA Verified` scope counts — preventing blind percentage averages from hiding late QA handoffs.
- **Compliance & Guardrails**: `DoR Compliance` (Definition of Ready adherence) and `RBAC Baseline Locked` indicator.
- **Decoupled Delay Attribution**: Separately classifies slipped items across `Dev Delay`, `QA Capacity Bottleneck`, and `Dependency Blocked` so post-mortems target the true bottleneck.

---

## 6. Calendar Layout & Interaction Engineering

1. **Locked Demo Window with Continuous Vertical Scroll**:
   - `buildContinuousWeeks(DEMO_TODAY_DATE, 1, 1)` builds a 14-week Monday-first grid covering `Nov 2026 – Jan 2027` (`2026-10-26` to `2027-01-31`), with `Today` pinned to `2026-12-17` so demo interactions never drift with wall-clock time.
   - `.month-scroll-viewport` uses `scroll-snap-type: y mandatory`, displaying 5 equal-height rows (`baseRowHeight = viewportHeight / 5`) at once and updating the top bar month label via majority-day visibility during scroll.
2. **Same-Version Horizontal Track Alignment (`layoutWeekSegments`)**:
   - All segments belonging to the same `release.id` within a week row are grouped together and assigned to a shared horizontal slot (`gridRow`) whenever columns do not conflict, eliminating visual "stair-stepping" across milestones of the same version.
3. **Dynamic Track-Hugging Expanded Row Height**:
   - `MonthView.jsx` derives capacity from exact CSS row metrics (`top: 34px`, `22px` bar height + `2px` gap = `24px` stride):
     - `fullFitSlots = Math.max(1, Math.floor((baseRowHeight - 38) / 24))`
     - `foldedVisibleSlots = Math.max(1, Math.min(fullFitSlots, Math.floor((baseRowHeight - 57) / 24)))`
   - Clicking blank space inside an overflowing week row expands its height to `Math.max(baseRowHeight, 40 + totalSlots * 24)` — hugging the exact track count visible under current filters with zero trailing dead whitespace.
