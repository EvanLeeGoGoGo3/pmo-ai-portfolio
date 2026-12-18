[简体中文](./README.zh-CN.md) | **English** | [CSV Data Dictionary](./metrics-dictionary.csv)

# R&D Delivery Efficiency & Agile Governance Playbook

A standardized, psychology-aware engineering delivery measurement and workflow governance framework integrating **PMI PMBOK® 7th Edition (Measurement & Delivery Performance Domains)**, **Lean/Agile Flow Metrics**, and **Role-Based Access Control (RBAC)** data hygiene.

---

## 1. Governance Philosophy & Behavioral Guardrails

Metrics in large-scale R&D organizations fail when they become vanity scoreboards. Grounded in **PMI Measurement Performance Domain** principles and **Goodhart's Law** (*"When a measure becomes a target, it ceases to be a good measure"*), this playbook enforces three design rules:

1. **System Diagnostics Over Individual Ranking**: Metrics measure workflow bottlenecks, queueing friction, and requirement complexity—never individual developer output rankings.
2. **Paired Counter-Metrics**: Every velocity or volume metric is paired with a quality, granularity, or utilization guardrail (e.g., *Throughput Ratio* paired with *Work-Item Granularity* and *Workload Utilization*).
3. **Immutable Workflow Anchors**: Timestamps and baseline fields are governed by state-transition rules and RBAC permissions inside the Enterprise PMIS (Project Management Information System) and Enterprise R&D BI Platform to prevent optimistic bias or silent scope drift.

---

## 2. End-to-End Requirement Lifecycle & Measurement Anchors

Every product requirement traverses seven governed states and three explicit control gates before reaching production.

```mermaid
flowchart LR
    S1["1. Product Internal Review"] --> G1{"Gate 1: DoR & Initial Triage"}
    G1 -->|"Qualified Intake"| G2{"Gate 2: Capacity Commitment Lock"}
    G2 -->|"Baseline Scoped"| S2["2. Detailed PRD & Tech Architecture Review (Schedule Baseline Locked)"]
    S2 --> S3["3. Active Dev & Cross-Team Integration"]
    S3 --> G3{"Gate 3: Dev-Ready Milestone (RBAC-Protected)"}
    G3 --> S4["4. QA Verification & Pre-Release Staging"]
    S4 --> S5["5. Production Release"]

    S1 -.->|"Intake Volume & P0 Ratio"| M1["Intake & Alignment Metrics"]
    G2 -.->|"Committed vs. Released"| M2["Post-Commitment Lead Time"]
    S2 -.->|"Tech Review Start to Release"| M3["Engineering Execution Cycle Time"]
    S3 -.->|"Stage-by-Stage Dwell"| M4["6-Stage Dwell-Time Breakdown"]
```

- **Gate 1 (Definition of Ready, DoR)**: Filters out ambiguous or ad-hoc verbal requests before engineering triage.
- **Gate 2 (Capacity Commitment Lock)**: Separates *Intake Demand* from *Committed Scope Baseline*, anchoring **Capacity Commitment Rate** and **Post-Commitment Lead Time**.
- **Gate 3 (Dev-Ready Milestone)**: Separates engineering code completion from QA testing capacity, enabling objective **Delay Root-Cause Attribution**.

---

## 3. Standardized 6-Dimension, 23-Indicator Metric Taxonomy

### 3.1 Demand & Backlog Characteristics (Product Intake Efficiency)

| ID | Indicator | Formula & Operational Definition | Data Hygiene & Scope Rules | Healthy Band / Threshold | Diagnostic Signal & Anti-Gaming Guardrail |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M01** | **Work-Item Granularity (PD)** | `Sum(Estimated Effort across Tech Review, Dev, Integration & QA in PD) / Count(Scoped Product Items)` | Covers Full-Stack/Frontend/Backend, ML/Algorithm, and Data Warehouse roles; outlier trimming applied for missing/extreme estimates. | Team-specific baseline (monitor MoM trend; vertical slicing target `<= 4 PD` for fast-track work) | Rising granularity explains longer cycle times; **Guardrail**: prevent artificial ticket splitting solely to inflate throughput counts. |
| **M02** | **Qualified Intake Backlog Volume** | `Count(Product Items passing Internal Product Review and entering Initial Triage)` | DoR-qualified demand inflow only; excludes unvetted drafts and duplicate tickets. | Aligned with historical capacity band | Sustained surge above team capacity signals upstream prioritization gaps or scope creep. |

### 3.2 Strategic Priority Alignment & Capacity Commitment

| ID | Indicator | Formula & Operational Definition | Data Hygiene & Scope Rules | Healthy Band / Threshold | Diagnostic Signal & Anti-Gaming Guardrail |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M03** | **Qualified P0 Demand Volume** | `Count(DoR-Qualified P0 Product Items entering Initial Triage)` | Triage-stage snapshot of top-priority business initiatives. | Aligned with quarterly OKR capacity | Tracks absolute top-priority demand pressure entering engineering triage. |
| **M04** | **P0 Intake Concentration Ratio** | `Qualified P0 Items at Triage / All Qualified Product Items at Triage` | Computed at identical triage snapshot boundary. | `20%–45%` (contextual) | **Guardrail**: `> 50%–60%` signals *priority inflation* ("if everything is P0, nothing is P0"). |
| **M05** | **Capacity Commitment Rate (Overall & P0)** | `Committed Items / Qualified Intake Items` (point-in-time weekly slice; monthly/quarterly rollups = arithmetic mean of constituent weeks, e.g., 5-week average) | Measured separately for Overall Intake and `P0` Intake; excludes withdrawn items prior to triage. | **`>= 80%`** threshold (`~90%` healthy steady state) | `< 80%` reveals poor DoR quality, missing dependencies, or severe capacity shortage; `100%` every week risks zero buffer for emergent risk. |

### 3.3 Flow Velocity, Stage Cycle Time & Schedule Predictability

| ID | Indicator | Formula & Operational Definition | Data Hygiene & Scope Rules | Healthy Band / Threshold | Diagnostic Signal & Anti-Gaming Guardrail |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M06** | **Post-Commitment Lead Time (Committed -> Released)** | `Sum(Working Days from Capacity Lock to Production Release) / Count(Released Product Items)` | Uses **Actual PMIS State-Transition Timestamps**; trims dirty-data outliers (`< 1 working day` hotfix/backfill tickets and `> 60 working days` dormant/zombie epics). | Downward or stable YoY/MoM trend | Captures end-to-end organizational responsiveness after engineering commits. |
| **M07** | **Flow Overhead Ratio (Lead Time / Granularity PD)** | `Post-Commitment Lead Time (Working Days) / Work-Item Granularity (PD)` | Outlier-trimmed cohort matching M01 and M06 definitions. | `1.2x–2.0x` smooth flow | `> 3.0x` exposes queueing wait time, cross-team handoff friction, or excessive WIP context switching. |
| **M08** | **Engineering Execution Cycle Time (Tech Review -> Released)** | `Sum(Working Days from Tech Review Start to Production Release) / Count(Released Product Items)` | Enforces **Actual State-Transition Mode** over **Scheduled Baseline Mode** to avoid optimistic planning bias; outlier-trimmed. | Stable or improving vs. historical baseline | Isolates execution speed once technical design begins. |
| **M09** | **Detailed PRD Review Cycle Time** | `Sum(Dwell Days in Detailed PRD Review) / Count(Released Product Items in Period)` | Evaluated on released cohort in window; tracks YoY/MoM drift. | Stable band | Spikes indicate unclear product specs or unresolved stakeholder sign-off. |
| **M10** | **Technical Architecture Review Cycle Time** | `Sum(Dwell Days in Tech Review) / Count(Released Product Items in Period)` | Evaluated on released cohort in window. | Stable band | Spikes reflect architectural ambiguity, legacy tech debt, or cross-domain schema disputes. |
| **M11** | **Active Development Cycle Time** | `Sum(Dwell Days in Active Development) / Count(Released Product Items in Period)` | Evaluated on released cohort in window. | Proportional to M01 Granularity | Disproportionate growth relative to Granularity signals blocked environments or mid-sprint scope changes. |
| **M12** | **Cross-Team Integration Cycle Time** | `Sum(Dwell Days in Integration) / Count(Released Product Items in Period)` | Applicable to multi-service / multi-client features. | Minimal wait time | Prime indicator of cross-team dependency bottlenecks and interface contract misalignment. |
| **M13** | **QA Verification Cycle Time** | `Sum(Dwell Days in QA Testing) / Count(Released Product Items in Period)` | Evaluated on released cohort in window. | Proportional to scope | Spikes indicate either high defect escape rates or QA staffing bottlenecks. |
| **M14** | **Pre-Release Staging Lead Time** | `Sum(Dwell Days from QA Sign-off to Production Release) / Count(Released Product Items in Period)` | Captures release-train wait & code-freeze queuing. | Aligned with release cadence | Long dwell times suggest infrequent release trains or manual rollout gates. |
| **M15** | **Schedule Delay Rate (>20% Variance Threshold)** | `Count(Released Items where (Actual Release - Planned Baseline) / Planned Duration > 20%) / Count(Released Product Items)` | Planned Baseline locked at Tech Review milestone. | `< 15%` (contextual) | **Operational Pitfall**: Distinguish **Operational Logging Lag** (manual PMIS updates where AI/non-code tasks lack Git webhook automation) from **True Schedule Slippage**. |
| **M16** | **Micro-Item 2-Week Fast-Track SLA Attainment (`<= 2 PD`)** | `Count(Micro Items Delivered <= 10 Working Days) / Count(All Delivered Micro Items)` | **Classification Rule**: Tiered strictly by **pre-execution estimated effort (`<= 2 PD`)**, excluding cross-team integration items. | `>= 85%` | Prevents small, non-integration tasks from stalling in large-batch release queues. |
| **M17** | **Small-Item 2-Week Fast-Track SLA Attainment (`2 < PD <= 4`)** | `Count(Small Items Delivered <= 10 Working Days) / Count(All Delivered Small Items)` | **Classification Rule**: Tiered strictly by **pre-execution estimated effort (`2 < PD <= 4`)**, excluding cross-team integration items. | `>= 75%` | Locking tier by estimated PD prevents delayed small items from silently migrating out of the denominator. |

### 3.4 Throughput & Value Delivery Output

| ID | Indicator | Formula & Operational Definition | Data Hygiene & Scope Rules | Healthy Band / Threshold | Diagnostic Signal & Anti-Gaming Guardrail |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M18** | **Delivery-to-Commitment Throughput Ratio** | `Released Product Items in Period / Capacity-Committed Items in Period` (paired with *Intake-to-Release Throughput Ratio* secondary view) | Both numerator and denominator drawn from standardized PMIS state transitions. | **`90%–120%`** | `< 90%` signals WIP accumulation or multi-sprint complexity carryover; `100%–120%` reflects healthy legacy backlog burn-down. |
| **M19** | **Completed Product Throughput** | `Count(Product Requirements reaching Production Release in Period)` | Excludes cancelled/duplicate tickets. | Consistent with team capacity | Raw volume must always be interpreted alongside M01 (Granularity) and M18 (Throughput Ratio). |

### 3.5 Strategic Resource Allocation

| ID | Indicator | Formula & Operational Definition | Data Hygiene & Scope Rules | Healthy Band / Threshold | Diagnostic Signal & Anti-Gaming Guardrail |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M20** | **Product Feature Investment Ratio** | `Eng/QA PD on Product Requirements / Total Eng/QA PD across All Work Types` | **Hygiene**: Excludes Team Leads/Managers and Interns to reflect core delivery FTE allocation accurately. | `60%–80%` (leaves 20%–40% for tech debt/infra) | `> 90%` sustained starves architectural health; `< 50%` indicates heavy operational firefighting or maintenance drag. |
| **M21** | **P0 Resource Concentration Ratio** | `Eng/QA PD on P0 Product Requirements / Total Eng/QA PD on All Product Requirements` | Same FTE exclusion rule (`core delivery FTEs`). | Aligned with strategic roadmap | Audits whether actual engineering hours match declared `P0` priorities (closes the say-do gap). |

### 3.6 Capacity Utilization & Engineering Health Guardrails

| ID | Indicator | Formula & Operational Definition | Data Hygiene & Scope Rules | Healthy Band / Threshold | Diagnostic Signal & Anti-Gaming Guardrail |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M22** | **Core FTE Workload Utilization Rate** | `Scheduled & Active Effort (PD) in Window / Available Core FTE Working Days` | Real-time + periodic monitoring; excludes Team Leads/Managers and Interns. | **`75%–85%`** | Per queueing theory, `> 95%` triggers exponential cycle-time spikes and burnout; `< 65%` flags demand starvation or shadow work. |
| **M23** | **Merged Effective Code Volume (LoC / PD)** | `Net Merged Effective Code Lines / Developer Person-Days` | Language-normalized effective lines (excluding generated/vendor code). | Reference band only | **Strict Non-KPI Guardrail**: NEVER used to rank developers or teams. Used solely by PMO as an auxiliary signal to detect *PMIS Shadow Work* (high repo merge activity paired with near-zero PMIS ticket updates). |

---

## 4. Diagnostic Playbook A: Throughput Drop & Complexity Variance Root-Cause Analysis

A drop in **Delivery-to-Commitment Throughput Ratio (M18 < 90%)** does not automatically mean an engineering team is underperforming. Without multi-variable drill-down, management reviews risk misdiagnosing architectural complexity as low effort.

```mermaid
flowchart TD
    A["Trigger: Delivery-to-Commitment Throughput Ratio Drops (< 90%)"] --> B{"Check Committed Volume vs. Prior Period"}
    B -->|"Committed Volume Spiked"| C["Diagnosis: Over-Commitment or Scope Creep"]
    C --> C1["Action: Enforce Gate 1 DoR & Cap Sprint Commitment"]
    B -->|"Committed Volume Stable, Delivered Count Dropped"| D{"Inspect Work-Item Granularity (M01) MoM"}
    D -->|"Granularity Surged + Stage Cycle Times Expanded"| E["Diagnosis: Cross-Cycle High-Complexity Carryover Pressure"]
    E --> E1["Action: Vertically Slice Items (<= 4 PD), Set Milestone Checkpoints, Protect Team from False Underperformance Blame"]
    D -->|"Granularity Stable"| F{"Inspect 6-Stage Dwell Times (M09–M14)"}
    F -->|"Integration (M12) or QA (M13) Spiked"| G["Diagnosis: Localized Flow Bottleneck / Dependency Block"]
    G --> G1["Action: Escalate Cross-Team Interfaces or Rebalance QA Capacity"]
    F -->|"All Stages Uniformly Slower + High Utilization (>95%)"| H["Diagnosis: WIP Overload & Context-Switching Tax"]
    H --> H1["Action: Enforce WIP Limits & Defer Lower-Priority Backlog"]
```

**Real-World Governance Outcome**: Applying this drill-down during monthly/quarterly reviews shifts leadership conversations from blame (*"Why did output drop?"*) to structural problem-solving (*"This team absorbed multi-sprint architectural items this month; let's slice upcoming phases into verifiable increments"*).

---

## 5. Diagnostic Playbook B: Delay Root-Cause Decoupling & RBAC Schema Governance

### The Legacy Governance Failure
In a traditional two-field PMIS setup—where Engineering fills `Estimated Release` and QA fills `Actual Release` with open edit permissions—two fundamentally different failure modes collapse into the same metric:
1. **Engineering Execution Delay**: Code missed its planned development completion window.
2. **QA Capacity Bottleneck Deferral**: Code was dev-ready on schedule, but QA lacked testing bandwidth in the target release train, forcing a rollover to the next train.

Additionally, permissive write access allowed silent overwriting of initial estimates, destroying baseline auditability.

### The Redesigned 3-Milestone & RBAC Schema

```mermaid
flowchart TB
    subgraph Legacy["Before: Conflated Attribution & Open Permissions"]
        L1["Estimated Release (Dev Editable)"] --> L3["Comparison"]
        L2["Actual Release (QA Editable)"] --> L3
        L3 --> L4["Ambiguous Delay: Dev Slippage or QA Bottleneck?"]
    end

    subgraph Redesigned["After: 3-Field Attribution & RBAC Lock"]
        R1["1. Planned Release Baseline (Locked at Tech Review by PM / Tech Lead)"] --> R4["Automated Attribution Logic"]
        R2["2. Dev-Ready Release Milestone (Written by Dev / Git Webhook Only)"] --> R4
        R3["3. Actual Release Version (Written by QA PoC Only)"] --> R4
        R4 --> R5["Clean Attribution: On-Time vs. Dev Delay vs. QA Capacity Deferral"]
    end
```

### Automated Attribution Matrix

| Planned Release Baseline (PM / TL Locked) | Dev-Ready Release Milestone (Dev / Webhook) | Actual Release Version (QA PoC) | Attributed Outcome | Governance Action |
| :--- | :--- | :--- | :--- | :--- |
| `v1.10` | `v1.10` (on/before cutoff) | `v1.10` | **On-Time Delivery** | Standard retrospective |
| `v1.10` | `v1.11` (missed cutoff) | `v1.11` | **Engineering Execution Delay** | Drill into M01 Granularity, M11 Dev Cycle, or unflagged dependencies |
| `v1.10` | `v1.10` (on/before cutoff) | `v1.11` | **QA Capacity Bottleneck Deferral** | Rebalance QA capacity, tighten code-freeze cutoffs, or automate regression suites |

---

## 6. Stakeholder Reporting Cadence

| Cadence | Primary Audience | Core Metrics Reviewed | Decision Objective |
| :--- | :--- | :--- | :--- |
| **Weekly** | Squad PMs, Tech Leads, QA PoCs | M05 (Commitment), M18 (Throughput), Gate 1 DoR compliance | Unblock active impediments, manage sprint scope creep, verify RBAC ticket hygiene |
| **Biweekly / Release** | Release Train Leads, Cross-Team PoCs | M15 (Delay Rate), M16–M17 (2-Week SLAs), Delay Attribution Matrix | Separate Dev vs. QA bottlenecks; adjust next release-train intake |
| **Monthly / Quarterly** | Engineering Directors (N-1) & Business Leads | M01 (Granularity), M06–M14 (Lead/Cycle Times), M20–M22 (Investment & Utilization) | Strategic resource rebalancing, multi-quarter roadmap alignment, structural bottleneck removal |
