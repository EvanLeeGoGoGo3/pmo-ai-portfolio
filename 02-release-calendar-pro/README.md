[← Back to Portfolio Home | 返回作品集首页](../README.md) · [Product Design Spec](./docs/PRODUCT_DESIGN.md) · [User Guide | 使用指南](./docs/USER_GUIDE.md)

# ReleaseCalendar Pro

**Cross-Track Release Train & PMO Governance Console**  
**跨端版本列车与研发交付治理工作台**

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-1A73E8?style=for-the-badge&logo=github)](https://evanleegogogo3.github.io/ReleaseCalendar/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=fff)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-1E8E3E?style=for-the-badge)](./LICENSE)

> **Live Interactive Demo / 在线交互演示地址**:  
> **https://evanleegogogo3.github.io/ReleaseCalendar/**  
> *(Defaults to English with a one-click `中文 / EN` toggle in the top-right corner — 默认英文界面，右上角可一键切换中文)*  
> **Standalone Deployment Repo / 独立部署仓库**: https://github.com/EvanLeeGoGoGo3/ReleaseCalendar

> **Portfolio & NDA Disclaimer / 脱敏声明**:  
> All product names (`Prism Engine`, `Nova Effects SDK`, `Orbit AI SDK`, `Pulse Global App`, `Aura Domestic App`), repository URLs (`git.nebula.dev`), release schedules, and delivery metrics in this repository are **100% anonymized mock data** created solely to demonstrate PMO product architecture and frontend engineering.

---

## Why ReleaseCalendar Pro? / 业务痛点与设计初衷

In multi-tier client engineering organizations (rendering engine -> feature SDKs -> regional host apps), release schedules traditionally live across disconnected spreadsheets, wiki pages, and chat threads. **ReleaseCalendar Pro** turns fragmented dates into an interactive governance console:

- **Eliminate multi-tab schedule checking**: Overlay upstream engines, midstream SDKs, and downstream host apps inside one Google Calendar / Material 3 Month Grid or Release Train Gantt view.
- **Prevent silent cross-track handoff slips**: Automatically compute exact handoff buffer days (`Host Code Freeze - Upstream Publish`) and isolate 2-hop dependency chains on click.
- **Stop wrong-branch code merges during freeze**: Surface real-time Git branch lifecycle state (`Pre-Cut`, `Code Frozen`, `Shipped`) with copyable branch and `git cherry-pick -x` commands.
- **Decouple engineering delay vs. QA bottlenecks**: Break down release health (`Committed` / `Dev Ready` / `QA Verified`, `DoR Compliance`, `RBAC Baseline Lock`) and separate `Dev Delay`, `QA Capacity Bottleneck`, and `Dependency Blocked`.

---

## 3-Tier Product Matrix / 三层产品矩阵与列车架构

```mermaid
flowchart LR
  Prism["Prism Engine (Upstream Rendering Engine)"]
  Nova["Nova Effects SDK (Midstream SDK)"]
  Orbit["Orbit AI SDK (Midstream AI SDK)"]
  Pulse["Pulse Global App (Host App)"]
  Aura["Aura Domestic App (Host App)"]

  Prism -->|SDK Freeze Gate| Nova
  Prism -->|SDK Freeze Gate| Orbit
  Nova -->|Publish before App Code Freeze| Pulse
  Nova -->|Publish before App Code Freeze| Aura
  Orbit -->|Publish before App Code Freeze| Pulse
  Orbit -->|Publish before App Code Freeze| Aura
```

| Track | Tier | Role | Mock Repository | Standard Cadence |
| :--- | :--- | :--- | :--- | :--- |
| **Prism Engine** | Upstream Engine | Core rendering & shader pipeline | `git.nebula.dev/core/prism-engine` | 13-day train (`Tech Review` -> `Core Dev` -> `SDK Freeze` -> `QA` -> `Publish`) |
| **Nova Effects SDK** | Midstream SDK | Filters, stickers & effect templates | `git.nebula.dev/sdk/nova-effects` | 13-day train |
| **Orbit AI SDK** | Midstream SDK | On-device inference & AI agent tools | `git.nebula.dev/ai/orbit-agent-sdk` | 13-day train |
| **Pulse Global App** | Host App | International flagship client | `git.nebula.dev/mobile/pulse-global` | 18-day train (`Feature Dev` -> `Code Freeze` -> `Integration & QA` -> `Rollout` -> `Launch`) |
| **Aura Domestic App** | Host App | Domestic flagship client | `git.nebula.dev/mobile/aura-client` | 18-day train |

---

## 60-Second Interactive Walkthrough / 60 秒快速体验路径

1. **Pinned Demo Horizon (`Nov 2026 – Jan 2027`)**: Opens directly on **`Today` (`2026-12-17`)** in the middle of active Wave 2 sprints, with macOS-Calendar-style vertical month scrolling (`scroll-snap-type: y mandatory`) and quick month switching in the header.
2. **Inspect Live Schedule Risks**: Click **`2 Schedule Risks`** in the top bar (or the PMO Risk Radar cards in the sidebar) to jump straight to two intentional demo conflicts:
   - `Orbit-3.2.0` shipping **1 day after** `Pulse-45.3.0` Code Freeze (`handoff_slip`, High).
   - `Aura-32.7.0` Full Launch landing inside **`Peak Campaign Code Freeze`** (`freeze_collision`, Medium).
3. **Resolve a Conflict in Real Time**: Open `Orbit-3.2.0`, click **`Edit Schedule`** in the right inspector drawer, click **`-2d`** under *Quick-shift entire release train*, and click **`Save & Re-check Risks`** — the Risk Radar updates immediately and the handoff badge flips to **`+1d buffer · Safe`**.
4. **Test Dynamic Week Expansion & Version Alignment**: Scroll through Month View; note how all segments of the same release share a single horizontal track per week, and clicking blank space on an overflowing week row expands/collapses it smoothly to hug the exact visible track count.
5. **Explore Gantt, Version Matrix & Exports**: Switch between **`Month`** and **`Gantt`** (`Compact Trains` / `Expanded Milestones`), open **`Version Matrix`** for the full cross-track buffer table, click **`Create Release`**, or export schedules via **`Export`** (`.ics`, `.csv`, `.json`).

---

## Core Capabilities / 核心能力

- **Unified Month & Release Train Gantt Views**: Synchronized track, phase, search, and freeze-window filters across both calendar visualizations.
- **Cross-Track Version Mapping Matrix & Delivery Chain Focus**: Pre-computes handoff buffer days and filters the entire workspace down to a release's 2-hop dependency chain.
- **Git Branch Lifecycle & Merge Guidance**: Automatically classifies releases as `Pre-Cut`, `Code Frozen`, or `Shipped` relative to `Today` (`2026-12-17`) with one-click copy helpers.
- **Live PMO Risk Radar**: Continuously evaluates cross-track handoffs (`handoff_slip`, `tight_buffer`) and freeze-window collisions (`freeze_collision`) after every edit or new release creation.
- **Interactive Schedule Sandbox (`localStorage`)**: Shift whole trains (`±1d`, `±2d`, `±3d`), adjust individual milestone dates, create new trains with auto-generated phase templates, and restore defaults anytime via **`Reset Demo Data`**.
- **Zero-Bloat Engineering**: Built cleanly with `React 19`, `Vite 7`, and `lucide-react` — zero third-party calendar or Gantt library lock-in.

---

## Documentation / 项目说明文档

- **[Product Design & PMO Governance Spec (`docs/PRODUCT_DESIGN.md`)](./docs/PRODUCT_DESIGN.md)** — Architecture, buffer formulas, risk rules, Git branch state machine, and layout engineering notes.
- **[User Guide & Walkthrough (`docs/USER_GUIDE.md`)](./docs/USER_GUIDE.md)** — Bilingual (`EN` / `中文`) feature-by-feature reference for reviewers and end users.
- **[MIT License](./LICENSE)** — Open-source license.

---

## Local Development / 本地运行

```bash
cd 02-release-calendar-pro
npm install
npm run dev
```

Verify lint and production build:

```bash
npm run lint
npm run build
```
