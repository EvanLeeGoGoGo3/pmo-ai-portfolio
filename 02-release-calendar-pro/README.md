# ReleaseCalendarPro | 跨系列版本发布日历原型系统

> **Module Status | 模块状态**：Under active refactoring in a dedicated workspace (anonymized web application & screenshots to be merged here).  
> 正在独立开发会话中重构升级（完成后将合入全脱敏 Web 应用源码与交互截图）。

---

## Product Vision & Core Capabilities | 产品定位与核心能力

**ReleaseCalendarPro** is a cross-series release visualization and dependency-tracking web prototype designed to eliminate context-switching across fragmented spreadsheets, PMIS release logs, and Git repositories.

**ReleaseCalendarPro** 是一款面向多版本列车产研团队的跨系列发布可视化原型系统，旨在解决版本信息分散在多张表格、项目管理平台与代码仓库之间造成的协同低效痛点：

1. **Multi-Series Combined Calendar View | 跨系列版本组合日历视图**  
   Filter and overlay multiple product/SDK release trains (e.g., *App Core Series* + *Atlas SDK Series*) on a unified timeline to spot overlapping code-freeze or QA crunch windows immediately.
2. **Release Gantt Timeline Focus | 聚焦甘特图时间线**  
   Inspect phase-by-phase milestones (PRD Review, Code Freeze, Integration, Regression, Phased Rollout) for specific target releases without visual clutter.
3. **Git Branch-Merge & Metadata Integration | 代码分支合入与版本元数据联动**  
   Surface repository merge statuses, release deliverables, and PMIS ticket states side-by-side inside each calendar event card.
4. **Cross-Platform Version Mapping & Search | 跨端版本号自动换算与快速检索**  
   Automatically resolve equivalent version numbers across platforms/clients and locate exact release dates in one search bar.
