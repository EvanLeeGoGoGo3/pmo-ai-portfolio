# User Guide / 使用指南

**Live Demo / 在线演示**: **https://evanleegogogo3.github.io/ReleaseCalendar/**

---

## Quick Navigation / 页面布局总览

1. **Top Navigation Bar (顶部工具栏)**
   - **Sidebar Toggle (`Collapse sidebar` / `Expand sidebar`)**: Expand or collapse the left PMO control panel for maximum calendar canvas width.
   - **`Today` / `今天`**: Immediately scrolls back to the pinned demo anchor date (**`2026-12-17`**).
   - **Month Picker (`November 2026` / `December 2026` / `January 2027`)**: Locked 3-month demo horizon matching the vertical scroll viewport.
   - **Live Search**: Search by version name (e.g., `Orbit-3.2.0`), Git branch (`release/pulse-45.3`), or milestone keyword.
   - **Phase Filter (`All Phases` / `全部阶段`)**: Filter both Month and Gantt views to specific gates (`Kickoff`, `Dev & Integration`, `Code Freeze`, `Integration & QA`, `Staged Rollout`, `Full Launch`).
   - **`Version Matrix` / `版本换算表`**: Opens the cross-track handoff buffer table across all active trains.
   - **`Risk Radar` / `风险雷达` Pill**: Shows live conflict count (`2 Schedule Risks` initially); clicking jumps straight to the first flagged release.
   - **`Export` / `导出`**: Downloads current filtered/edited schedules as `.ics` (iCalendar), `.csv` (PMO table), or `.json` snapshot.
   - **`Month | Gantt` Switcher & `中文 / EN` Toggle**: Switch visualization modes or UI language instantly.

2. **Left Sidebar (左侧控制台)**
   - **`Create Release` / `新建版本排期`**: Pick a track, enter version name and kickoff date, optionally select target host releases, preview the auto-generated 5-stage milestone timeline, and add it directly to the calendar.
   - **Release Trains (`All` / `Apps Only` / `Engines & SDKs`)**: Toggle visibility per product track or switch roles in one click.
   - **Guardrails & Filters**: Toggle Change Freeze Window shading (`Show Freeze Windows`) or isolate problematic trains (`At-Risk Releases Only`).
   - **PMO Risk Radar Cards**: Click any risk card to scroll to the conflicted date and open the Inspector Drawer.
   - **`Reset Demo Data` / `重置示例数据`**: Restores original demo data (`localStorage` key `releaseCalendarPro.v2.2.state`).

3. **Month View Interactions (月历视图交互)**
   - **Vertical Month Scroll**: Scroll vertically like macOS Calendar to transition smoothly across `Nov 2026`, `Dec 2026`, and `Jan 2027`.
   - **Expand / Collapse Week Rows**: Click empty whitespace inside any week row showing `+N more` / `+N 项` to expand that row dynamically to fit every track in the current view; click whitespace again to collapse.
   - **Inspect a Release**: Click any colored milestone bar to open the right-hand Inspector Drawer.

4. **Gantt View Interactions (甘特图视图交互)**
   - **`Compact Trains` / `单行列车视图`**: Shows each release train as a single horizontal span with embedded freeze and launch markers.
   - **`Expanded Milestones` / `展开阶段明细`**: Stacks every lifecycle stage on its own sub-row for granular timeline inspection.
   - **`Compact` / `Comfortable` Zoom & `Scroll to Today`**: Adjust day column density or snap to the blue `2026-12-17` Today marker line.

5. **Inspector Drawer (右侧详情与排期编辑抽屉)**
   - **`Focus Delivery Chain` / `聚焦交付链路`**: Isolates the selected version along with all linked upstream engines/SDKs and downstream host apps.
   - **`Copy Branch` / `Copy Cherry-Pick Cmd`**: Copies exact branch names or `git cherry-pick -x <commit-sha>` commands based on live freeze state.
   - **`Edit Schedule` / `调整排期`**: Shift the whole train (`-3d`, `-2d`, `-1d`, `+1d`, `+2d`, `+3d`) or edit individual milestone start/end dates, then click **`Save & Re-check Risks`** to trigger immediate PMO risk recalculation.
