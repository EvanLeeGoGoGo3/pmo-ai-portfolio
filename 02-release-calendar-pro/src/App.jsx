import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { PanelLeftOpen } from 'lucide-react';
import { TEXT } from './i18n/translations';
import {
  DEMO_TODAY_DATE,
  DEMO_TODAY_YMD,
  TRACKS,
  createInitialDemoData,
  toLocalYMD,
} from './data/mockReleases';
import {
  analyzeRisks,
  exportCSV,
  exportICS,
  exportJSON,
  getReleaseBounds,
  resolveDeliveryChain,
} from './utils/releaseLogic';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import MonthView from './components/MonthView';
import GanttView from './components/GanttView';
import ReleaseDrawer from './components/ReleaseDrawer';
import {
  CreateReleaseModal,
  GuideModal,
  VersionMatrixModal,
} from './components/Modals';

const STORAGE_KEY = 'releaseCalendarPro.v2.2.state';
const LANG_KEY = 'releaseCalendarPro.v2.1.lang';

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed.releases) &&
        parsed.releases.length > 0 &&
        Array.isArray(parsed.freezeWindows)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fallback to freshly anchored demo data
  }
  return createInitialDemoData(DEMO_TODAY_DATE);
}

export default function App() {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'zh' ? 'zh' : 'en';
    } catch {
      return 'en';
    }
  });
  const [scheduleData, setScheduleData] = useState(loadInitialState);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewMode, setViewMode] = useState('month');
  const todayYMD = DEMO_TODAY_YMD;
  const [activeMonth, setActiveMonth] = useState({
    year: DEMO_TODAY_DATE.getFullYear(),
    month: DEMO_TODAY_DATE.getMonth(),
  });
  const [scrollCommand, setScrollCommand] = useState(() => ({
    targetYMD: DEMO_TODAY_YMD,
    mode: 'month',
    nonce: 0,
    smooth: false,
  }));
  const currentDate = useMemo(
    () => new Date(activeMonth.year, activeMonth.month, 1),
    [activeMonth],
  );
  const [selectedTrackIds, setSelectedTrackIds] = useState(() =>
    TRACKS.map((tr) => tr.id),
  );
  const [phaseFilter, setPhaseFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFreezeWindows, setShowFreezeWindows] = useState(true);
  const [onlyAtRisk, setOnlyAtRisk] = useState(false);
  const [selectedReleaseId, setSelectedReleaseId] = useState(null);
  const [chainFocusId, setChainFocusId] = useState(null);

  const [showMatrixModal, setShowMatrixModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [toast, setToast] = useState(null);

  const t = TEXT[lang];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(scheduleData));
    } catch {
      // Ignore storage quota issues
    }
  }, [scheduleData]);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore storage quota issues
    }
  }, [lang]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const { risks, riskMap } = useMemo(
    () => analyzeRisks(scheduleData.releases, scheduleData.freezeWindows),
    [scheduleData],
  );

  const chainFocusRelease = useMemo(
    () => scheduleData.releases.find((r) => r.id === chainFocusId) || null,
    [scheduleData.releases, chainFocusId],
  );

  const activeChainIds = useMemo(() => {
    if (!chainFocusRelease) return null;
    return resolveDeliveryChain(chainFocusRelease, scheduleData.releases).chainIds;
  }, [chainFocusRelease, scheduleData.releases]);

  const visibleReleases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scheduleData.releases.filter((rel) => {
      if (activeChainIds) {
        if (!activeChainIds.has(rel.id)) return false;
      } else if (!selectedTrackIds.includes(rel.trackId)) {
        return false;
      }

      if (onlyAtRisk && !(riskMap[rel.id]?.length > 0)) {
        return false;
      }

      if (q) {
        const match =
          rel.version.toLowerCase().includes(q) ||
          rel.branch.toLowerCase().includes(q) ||
          (rel.segments || []).some(
            (s) =>
              s.nameZh.toLowerCase().includes(q) ||
              s.nameEn.toLowerCase().includes(q),
          );
        if (!match) return false;
      }

      return true;
    });
  }, [
    scheduleData.releases,
    activeChainIds,
    selectedTrackIds,
    onlyAtRisk,
    riskMap,
    searchQuery,
  ]);

  const selectedRelease = useMemo(
    () => scheduleData.releases.find((r) => r.id === selectedReleaseId) || null,
    [scheduleData.releases, selectedReleaseId],
  );

  const handleToggleTrack = (trackId) => {
    setSelectedTrackIds((prev) =>
      prev.includes(trackId)
        ? prev.filter((id) => id !== trackId)
        : [...prev, trackId],
    );
  };

  const handleQuickTrackPreset = (preset) => {
    if (preset === 'all') {
      setSelectedTrackIds(TRACKS.map((tr) => tr.id));
    } else if (preset === 'apps') {
      setSelectedTrackIds(
        TRACKS.filter((tr) => tr.role === 'host-app').map((tr) => tr.id),
      );
    } else {
      setSelectedTrackIds(
        TRACKS.filter((tr) => tr.role !== 'host-app').map((tr) => tr.id),
      );
    }
  };

  const handleActiveMonthChange = useCallback((year, month) => {
    setActiveMonth((prev) =>
      prev.year === year && prev.month === month ? prev : { year, month },
    );
  }, []);

  const issueScroll = useCallback((targetYMD, mode = 'month', smooth = true) => {
    setScrollCommand((prev) => ({
      targetYMD,
      mode,
      nonce: prev.nonce + 1,
      smooth,
    }));
  }, []);

  const handleToday = () => {
    setActiveMonth({
      year: DEMO_TODAY_DATE.getFullYear(),
      month: DEMO_TODAY_DATE.getMonth(),
    });
    issueScroll(DEMO_TODAY_YMD, 'month', true);
  };

  const handleJumpMonth = (year, month) => {
    setActiveMonth({ year, month });
    const ymd = toLocalYMD(new Date(year, month, 1));
    issueScroll(ymd, 'month', true);
  };

  const jumpToRelease = (rel) => {
    if (!selectedTrackIds.includes(rel.trackId)) {
      setSelectedTrackIds((prev) => [...prev, rel.trackId]);
    }
    const bounds = getReleaseBounds(rel);
    issueScroll(bounds.start, 'release', true);
    setSelectedReleaseId(rel.id);
  };

  const handleSelectRisk = (risk) => {
    const target = scheduleData.releases.find((r) => r.id === risk.releaseId);
    if (!target) return;
    const ensureTracks = new Set(selectedTrackIds);
    ensureTracks.add(target.trackId);
    if (risk.relatedReleaseId) {
      const related = scheduleData.releases.find(
        (r) => r.id === risk.relatedReleaseId,
      );
      if (related) ensureTracks.add(related.trackId);
    }
    setSelectedTrackIds(Array.from(ensureTracks));
    if (risk.focusDate) {
      issueScroll(risk.focusDate, 'release', true);
    }
    setSelectedReleaseId(target.id);
  };

  const handleOpenRiskFocus = () => {
    if (risks.length === 0) {
      setOnlyAtRisk(false);
      showToast(t.riskRadarEmpty);
      return;
    }
    handleSelectRisk(risks[0]);
  };

  const handleToggleChainFocus = (releaseId) => {
    setChainFocusId((prev) => (prev === releaseId ? null : releaseId));
  };

  const handleUpdateRelease = (updatedRelease) => {
    setScheduleData((prev) => ({
      ...prev,
      releases: prev.releases.map((r) =>
        r.id === updatedRelease.id ? updatedRelease : r,
      ),
    }));
    showToast(t.drawer.savedToast);
  };

  const handleDeleteRelease = (releaseId) => {
    setScheduleData((prev) => ({
      ...prev,
      releases: prev.releases
        .filter((r) => r.id !== releaseId)
        .map((r) => ({
          ...r,
          upstreamIds: (r.upstreamIds || []).filter((id) => id !== releaseId),
          targetHostIds: (r.targetHostIds || []).filter((id) => id !== releaseId),
        })),
    }));
    if (selectedReleaseId === releaseId) setSelectedReleaseId(null);
    if (chainFocusId === releaseId) setChainFocusId(null);
  };

  const handleCreateRelease = (newRelease) => {
    setScheduleData((prev) => ({
      ...prev,
      releases: [...prev.releases, newRelease],
    }));
    jumpToRelease(newRelease);
  };

  const handleResetDemo = () => {
    const fresh = createInitialDemoData(DEMO_TODAY_DATE);
    setScheduleData(fresh);
    setSelectedTrackIds(TRACKS.map((tr) => tr.id));
    setPhaseFilter('all');
    setSearchQuery('');
    setOnlyAtRisk(false);
    setChainFocusId(null);
    setSelectedReleaseId(null);
    handleToday();
    showToast(t.resetDemo);
  };

  const handleExport = (format) => {
    if (format === 'ics') exportICS(visibleReleases, lang);
    else if (format === 'csv') exportCSV(visibleReleases, riskMap, lang);
    else exportJSON(visibleReleases, scheduleData.freezeWindows);
  };

  return (
    <div className="app-shell">
      <TopBar
        t={t}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'zh' ? 'en' : 'zh'))}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        currentDate={currentDate}
        onToday={handleToday}
        onJumpMonth={handleJumpMonth}
        viewMode={viewMode}
        onChangeView={setViewMode}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        allReleases={scheduleData.releases}
        onSelectReleaseAndJump={jumpToRelease}
        phaseFilter={phaseFilter}
        onPhaseFilterChange={setPhaseFilter}
        riskCount={risks.length}
        onOpenRiskFocus={handleOpenRiskFocus}
        onOpenMatrix={() => setShowMatrixModal(true)}
        onOpenGuide={() => setShowGuideModal(true)}
        onExport={handleExport}
      />

      <div className="workspace-body">
        <div
          className={`sidebar-shell ${sidebarOpen ? 'open' : 'collapsed'}`}
          aria-hidden={!sidebarOpen}
        >
          <Sidebar
            t={t}
            lang={lang}
            allReleases={scheduleData.releases}
            selectedTrackIds={selectedTrackIds}
            onToggleTrack={handleToggleTrack}
            onQuickTrackPreset={handleQuickTrackPreset}
            showFreezeWindows={showFreezeWindows}
            onToggleFreezeWindows={() => setShowFreezeWindows((v) => !v)}
            onlyAtRisk={onlyAtRisk}
            onToggleOnlyAtRisk={() => setOnlyAtRisk((v) => !v)}
            chainFocusRelease={chainFocusRelease}
            chainSize={activeChainIds ? activeChainIds.size : 0}
            onClearChainFocus={() => setChainFocusId(null)}
            risks={risks}
            onSelectRisk={handleSelectRisk}
            onOpenCreate={() => setShowCreateModal(true)}
            onResetDemo={handleResetDemo}
            onCollapseSidebar={() => setSidebarOpen(false)}
          />
        </div>

        <main className={`main-canvas ${!sidebarOpen ? 'sidebar-collapsed' : ''}`}>
          {!sidebarOpen && (
            <button
              type="button"
              className="sidebar-expand-tab"
              onClick={() => setSidebarOpen(true)}
              aria-label={t.expandSidebar}
              title={t.expandSidebar}
            >
              <PanelLeftOpen size={15} />
            </button>
          )}
          {viewMode === 'month' ? (
            <MonthView
              t={t}
              lang={lang}
              activeMonth={activeMonth}
              onActiveMonthChange={handleActiveMonthChange}
              scrollCommand={scrollCommand}
              todayYMD={todayYMD}
              releases={visibleReleases}
              phaseFilter={phaseFilter}
              freezeWindows={scheduleData.freezeWindows}
              showFreezeWindows={showFreezeWindows}
              riskMap={riskMap}
              selectedReleaseId={selectedReleaseId}
              onSelectRelease={setSelectedReleaseId}
            />
          ) : (
            <GanttView
              t={t}
              lang={lang}
              activeMonth={activeMonth}
              onActiveMonthChange={handleActiveMonthChange}
              scrollCommand={scrollCommand}
              todayYMD={todayYMD}
              releases={visibleReleases}
              phaseFilter={phaseFilter}
              freezeWindows={scheduleData.freezeWindows}
              showFreezeWindows={showFreezeWindows}
              riskMap={riskMap}
              selectedReleaseId={selectedReleaseId}
              chainFocusId={chainFocusId}
              onSelectRelease={setSelectedReleaseId}
              onToggleChainFocus={handleToggleChainFocus}
            />
          )}
        </main>

        {selectedRelease && (
          <ReleaseDrawer
            t={t}
            lang={lang}
            release={selectedRelease}
            allReleases={scheduleData.releases}
            todayYMD={todayYMD}
            risks={riskMap[selectedRelease.id] || []}
            chainFocusId={chainFocusId}
            onToggleChainFocus={handleToggleChainFocus}
            onSelectRelease={jumpToRelease}
            onUpdateRelease={handleUpdateRelease}
            onDeleteRelease={handleDeleteRelease}
            onClose={() => setSelectedReleaseId(null)}
          />
        )}
      </div>

      {showMatrixModal && (
        <VersionMatrixModal
          t={t}
          lang={lang}
          releases={scheduleData.releases}
          onClose={() => setShowMatrixModal(false)}
          onFocusChain={(rel) => {
            setChainFocusId(rel.id);
            jumpToRelease(rel);
          }}
          onInspectRelease={jumpToRelease}
        />
      )}

      {showCreateModal && (
        <CreateReleaseModal
          t={t}
          lang={lang}
          releases={scheduleData.releases}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateRelease}
        />
      )}

      {showGuideModal && (
        <GuideModal t={t} onClose={() => setShowGuideModal(false)} />
      )}

      {toast && <div className="toast-pill">{toast}</div>}
    </div>
  );
}
