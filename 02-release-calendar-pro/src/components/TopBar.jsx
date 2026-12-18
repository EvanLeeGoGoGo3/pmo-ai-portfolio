import React, { useState, useRef, useEffect } from 'react';
import {
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  Search,
  X,
  GitCompareArrows,
  ShieldAlert,
  ShieldCheck,
  Download,
  CalendarDays,
  GanttChart,
  HelpCircle,
  Globe,
} from 'lucide-react';
import { PHASES, formatMonthHeading, getPhaseLabel } from '../i18n/translations';
import { DEMO_MONTHS, TRACK_MAP } from '../data/mockReleases';
import { getReleaseBounds } from '../utils/releaseLogic';

export default function TopBar({
  t,
  lang,
  onToggleLang,
  sidebarOpen,
  onToggleSidebar,
  currentDate,
  onToday,
  onJumpMonth,
  viewMode,
  onChangeView,
  searchQuery,
  onSearchChange,
  allReleases,
  onSelectReleaseAndJump,
  phaseFilter,
  onPhaseFilterChange,
  riskCount,
  onOpenRiskFocus,
  onOpenMatrix,
  onOpenGuide,
  onExport,
}) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const searchWrapRef = useRef(null);
  const exportWrapRef = useRef(null);
  const monthPickerWrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
      if (exportWrapRef.current && !exportWrapRef.current.contains(e.target)) {
        setExportOpen(false);
      }
      if (monthPickerWrapRef.current && !monthPickerWrapRef.current.contains(e.target)) {
        setMonthPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const searchMatches = q
    ? allReleases
        .filter((rel) => {
          const track = TRACK_MAP[rel.trackId];
          const haystack = [
            rel.version,
            rel.branch,
            track?.nameZh,
            track?.nameEn,
            ...(rel.segments || []).map((s) => `${s.nameZh} ${s.nameEn}`),
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        })
        .slice(0, 8)
    : [];

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className={`icon-btn ${!sidebarOpen ? 'sidebar-toggle-collapsed' : ''}`}
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? t.collapseSidebar : t.expandSidebar}
          title={sidebarOpen ? t.collapseSidebar : t.expandSidebar}
        >
          {sidebarOpen ? <PanelLeftClose size={19} /> : <PanelLeftOpen size={19} />}
        </button>

        <div className="brand-group">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="brand-logo" />
          <span className="brand-title">{t.appName}</span>
          <span className="brand-badge">PMO</span>
        </div>

        <button type="button" className="today-btn" onClick={onToday}>
          {t.today}
        </button>

        <div className="dropdown-wrap" ref={monthPickerWrapRef}>
          <button
            type="button"
            className="month-picker-btn"
            onClick={() => setMonthPickerOpen((v) => !v)}
          >
            <h1 className="current-month-label">{formatMonthHeading(currentDate, lang)}</h1>
            <ChevronDown size={16} color="#5f6368" />
          </button>

          {monthPickerOpen && (
            <div className="month-picker-popover">
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#5f6368',
                  marginBottom: 8,
                }}
              >
                {t.demoHorizonLabel}
              </div>
              <div className="month-picker-grid">
                {DEMO_MONTHS.map(({ year, month }) => {
                  const isActive =
                    year === currentDate.getFullYear() &&
                    month === currentDate.getMonth();
                  const label =
                    lang === 'zh'
                      ? `${year}.${month + 1}`
                      : new Date(year, month, 1).toLocaleDateString('en-US', {
                          month: 'short',
                          year: 'numeric',
                        });
                  return (
                    <button
                      type="button"
                      key={`${year}-${month}`}
                      className={`month-picker-cell ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        onJumpMonth(year, month);
                        setMonthPickerOpen(false);
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="topbar-center">
        <div className="search-wrap" ref={searchWrapRef}>
          <div className="search-input-box">
            <Search size={16} color="#5f6368" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setSearchFocused(true);
              }}
              placeholder={t.searchPlaceholder}
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {searchFocused && q && (
            <div className="search-dropdown">
              {searchMatches.length === 0 ? (
                <div style={{ padding: '10px 12px', fontSize: 13, color: '#5f6368' }}>
                  {t.noSearchResults}
                </div>
              ) : (
                searchMatches.map((rel) => {
                  const track = TRACK_MAP[rel.trackId];
                  const bounds = getReleaseBounds(rel);
                  return (
                    <button
                      type="button"
                      key={rel.id}
                      className="search-result-item"
                      onClick={() => {
                        onSelectReleaseAndJump(rel);
                        setSearchFocused(false);
                      }}
                    >
                      <div className="search-result-main">
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            background: track?.color,
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div className="search-result-title">{rel.version}</div>
                          <div className="search-result-sub">
                            {(lang === 'zh' ? track?.nameZh : track?.nameEn)} · {rel.branch}
                          </div>
                        </div>
                      </div>
                      <span className="mono-code">
                        {bounds.start.slice(5)} → {bounds.end.slice(5)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <select
          className="phase-select"
          value={phaseFilter}
          onChange={(e) => onPhaseFilterChange(e.target.value)}
          aria-label="Filter by phase"
        >
          <option value="all">{t.allPhases}</option>
          {Object.keys(PHASES).map((key) => (
            <option key={key} value={key}>
              {getPhaseLabel(key, lang)}
            </option>
          ))}
        </select>
      </div>

      <div className="topbar-right">
        <button type="button" className="tool-pill-btn" onClick={onOpenMatrix}>
          <GitCompareArrows size={15} />
          <span>{t.versionMatrix}</span>
        </button>

        <button
          type="button"
          className={`tool-pill-btn risk-pill-btn ${riskCount > 0 ? 'alert' : 'healthy'}`}
          onClick={onOpenRiskFocus}
        >
          {riskCount > 0 ? <ShieldAlert size={15} /> : <ShieldCheck size={15} />}
          <span>{riskCount > 0 ? t.riskCount(riskCount) : t.riskZero}</span>
        </button>

        <div className="dropdown-wrap" ref={exportWrapRef}>
          <button
            type="button"
            className="tool-pill-btn"
            onClick={() => setExportOpen((v) => !v)}
          >
            <Download size={15} />
            <span>{t.exportBtn}</span>
          </button>
          {exportOpen && (
            <div className="dropdown-menu">
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  onExport('ics');
                  setExportOpen(false);
                }}
              >
                <CalendarDays size={15} />
                <span>{t.exportIcs}</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  onExport('csv');
                  setExportOpen(false);
                }}
              >
                <Download size={15} />
                <span>{t.exportCsv}</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  onExport('json');
                  setExportOpen(false);
                }}
              >
                <Download size={15} />
                <span>{t.exportJson}</span>
              </button>
            </div>
          )}
        </div>

        <div className="segmented-control">
          <button
            type="button"
            className={`segmented-btn ${viewMode === 'month' ? 'active' : ''}`}
            onClick={() => onChangeView('month')}
          >
            <CalendarDays size={14} />
            <span>{t.monthView}</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${viewMode === 'gantt' ? 'active' : ''}`}
            onClick={() => onChangeView('gantt')}
          >
            <GanttChart size={14} />
            <span>{t.ganttView}</span>
          </button>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenGuide}
          title={t.guideBtn}
          aria-label={t.guideBtn}
        >
          <HelpCircle size={19} />
        </button>

        <button type="button" className="lang-switch" onClick={onToggleLang}>
          <Globe size={14} />
          <span>{lang === 'zh' ? 'EN' : '中文'}</span>
        </button>
      </div>
    </header>
  );
}
