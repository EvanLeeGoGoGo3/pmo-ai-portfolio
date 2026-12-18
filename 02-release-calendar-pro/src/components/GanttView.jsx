import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import {
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Link2,
  Crosshair,
} from 'lucide-react';
import { TRACK_MAP, toLocalYMD } from '../data/mockReleases';
import { formatShortMonth, getPhaseLabel } from '../i18n/translations';
import {
  diffDaysYMD,
  getReleaseBounds,
} from '../utils/releaseLogic';

export default function GanttView({
  t,
  lang,
  activeMonth,
  onActiveMonthChange,
  scrollCommand,
  todayYMD,
  releases,
  phaseFilter,
  freezeWindows,
  showFreezeWindows,
  riskMap,
  selectedReleaseId,
  chainFocusId,
  onSelectRelease,
  onToggleChainFocus,
}) {
  const [expandedMode, setExpandedMode] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});
  const [dayWidth, setDayWidth] = useState(32);
  const scrollRef = useRef(null);
  const initialScrolledRef = useRef(false);
  const lastCommandNonceRef = useRef(-1);
  const programmaticUntilRef = useRef(0);
  const rafScrollRef = useRef(0);

  // Lock timeline strictly to Nov 2026 – Jan 2027 demo window
  const timeline = useMemo(() => {
    const start = new Date(2026, 10, 1);
    const end = new Date(2027, 1, 0);

    const days = [];
    const months = [];
    let cursor = new Date(start.getTime());
    while (cursor <= end) {
      const ymd = toLocalYMD(cursor);
      const dayOfWeek = cursor.getDay();
      days.push({
        ymd,
        dateNum: cursor.getDate(),
        weekdayLabel: t.weekdaysShort[(dayOfWeek + 6) % 7],
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        year: cursor.getFullYear(),
        month: cursor.getMonth(),
      });

      const lastMonth = months[months.length - 1];
      if (
        !lastMonth ||
        lastMonth.year !== cursor.getFullYear() ||
        lastMonth.month !== cursor.getMonth()
      ) {
        months.push({
          key: `${cursor.getFullYear()}-${cursor.getMonth()}`,
          year: cursor.getFullYear(),
          month: cursor.getMonth(),
          count: 1,
        });
      } else {
        lastMonth.count += 1;
      }

      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    }

    return {
      startYMD: toLocalYMD(start),
      endYMD: toLocalYMD(end),
      days,
      months,
      totalWidth: days.length * dayWidth,
    };
  }, [dayWidth, t.weekdaysShort]);

  const sortedReleases = useMemo(() => {
    return [...releases]
      .filter((rel) => {
        const bounds = getReleaseBounds(rel);
        return bounds.end >= timeline.startYMD && bounds.start <= timeline.endYMD;
      })
      .sort((a, b) => {
        const ba = getReleaseBounds(a);
        const bb = getReleaseBounds(b);
        return ba.start.localeCompare(bb.start) || a.version.localeCompare(b.version);
      });
  }, [releases, timeline.startYMD, timeline.endYMD]);

  const todayOffsetPx = useMemo(() => {
    if (todayYMD < timeline.startYMD || todayYMD > timeline.endYMD) return null;
    const idx = diffDaysYMD(todayYMD, timeline.startYMD);
    return idx * dayWidth + Math.floor(dayWidth / 2);
  }, [todayYMD, timeline.startYMD, timeline.endYMD, dayWidth]);

  const scrollToToday = useCallback(() => {
    if (!scrollRef.current) return;
    if (todayOffsetPx !== null) {
      programmaticUntilRef.current = Date.now() + 500;
      scrollRef.current.scrollTo({
        left: Math.max(0, todayOffsetPx - 240),
        behavior: 'smooth',
      });
    }
  }, [todayOffsetPx]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const needsInitial = !initialScrolledRef.current;
    const needsCommand =
      scrollCommand && scrollCommand.nonce !== lastCommandNonceRef.current;

    if (!needsInitial && !needsCommand) return;

    const targetYMD = scrollCommand?.targetYMD || todayYMD;
    const clampedTarget =
      targetYMD < timeline.startYMD
        ? timeline.startYMD
        : targetYMD > timeline.endYMD
          ? timeline.endYMD
          : targetYMD;
    const idx = diffDaysYMD(clampedTarget, timeline.startYMD);
    const targetLeft = Math.max(0, idx * dayWidth - 220);

    if (needsInitial) {
      el.scrollLeft = targetLeft;
      initialScrolledRef.current = true;
      lastCommandNonceRef.current = scrollCommand?.nonce ?? 0;
    } else if (needsCommand) {
      if (scrollCommand.smooth) {
        programmaticUntilRef.current = Date.now() + 500;
      }
      el.scrollTo({
        left: targetLeft,
        behavior: scrollCommand.smooth ? 'smooth' : 'auto',
      });
      lastCommandNonceRef.current = scrollCommand.nonce;
    }
  }, [scrollCommand, todayYMD, timeline.startYMD, timeline.endYMD, dayWidth]);

  useEffect(() => {
    return () => {
      if (rafScrollRef.current) cancelAnimationFrame(rafScrollRef.current);
    };
  }, []);

  const handleGanttScroll = () => {
    if (Date.now() < programmaticUntilRef.current) return;
    if (rafScrollRef.current) return;
    rafScrollRef.current = requestAnimationFrame(() => {
      rafScrollRef.current = 0;
      const el = scrollRef.current;
      if (!el || timeline.days.length === 0) return;
      const idx = Math.max(
        0,
        Math.min(
          timeline.days.length - 1,
          Math.floor((el.scrollLeft + 240) / dayWidth),
        ),
      );
      const day = timeline.days[idx];
      if (
        day &&
        (day.year !== activeMonth.year || day.month !== activeMonth.month)
      ) {
        onActiveMonthChange(day.year, day.month);
      }
    });
  };

  const toggleRowExpand = (id, e) => {
    e.stopPropagation();
    setExpandedRows((prev) => ({ ...prev, [id]: !(prev[id] ?? expandedMode) }));
  };

  const renderSegmentStyle = (track, phase) => {
    if (phase === 'freeze') {
      return {
        backgroundColor: track.color,
        color: '#ffffff',
        border: `1px solid ${track.color}`,
      };
    }
    if (phase === 'release') {
      return {
        backgroundColor: '#1f1f1f',
        color: '#ffffff',
        border: `2px solid ${track.color}`,
      };
    }
    return {
      backgroundColor: track.tint,
      color: track.text,
      border: `1px solid ${track.color}55`,
      borderLeft: `3px solid ${track.color}`,
    };
  };

  return (
    <div className="gantt-view">
      <div className="gantt-toolbar">
        <div className="gantt-toolbar-group">
          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn ${!expandedMode ? 'active' : ''}`}
              onClick={() => {
                setExpandedMode(false);
                setExpandedRows({});
              }}
            >
              {t.compactTrains}
            </button>
            <button
              type="button"
              className={`segmented-btn ${expandedMode ? 'active' : ''}`}
              onClick={() => {
                setExpandedMode(true);
                setExpandedRows({});
              }}
            >
              {t.expandedMilestones}
            </button>
          </div>
        </div>

        <div className="gantt-toolbar-group">
          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn ${dayWidth === 24 ? 'active' : ''}`}
              onClick={() => setDayWidth(24)}
            >
              {t.zoomCompact}
            </button>
            <button
              type="button"
              className={`segmented-btn ${dayWidth === 32 ? 'active' : ''}`}
              onClick={() => setDayWidth(32)}
            >
              {t.zoomComfort}
            </button>
          </div>

          <button type="button" className="soft-btn" onClick={scrollToToday}>
            <Crosshair size={14} />
            <span>{t.scrollToToday}</span>
          </button>
        </div>
      </div>

      <div className="gantt-scroll" ref={scrollRef} onScroll={handleGanttScroll}>
        <div className="gantt-canvas">
          <div className="gantt-header-row">
            <div className="gantt-left-corner">
              <span>{t.ganttTrackCol}</span>
              <span>{sortedReleases.length}</span>
            </div>
            <div className="gantt-timeline-header" style={{ width: timeline.totalWidth }}>
              <div className="gantt-month-band">
                {timeline.months.map((m) => (
                  <div
                    key={m.key}
                    className="gantt-month-cell"
                    style={{ width: m.count * dayWidth }}
                  >
                    {formatShortMonth(m.year, m.month, lang)}
                  </div>
                ))}
              </div>
              <div className="gantt-day-band">
                {timeline.days.map((d) => (
                  <div
                    key={d.ymd}
                    className={`gantt-day-cell ${d.isWeekend ? 'weekend' : ''} ${
                      d.ymd === todayYMD ? 'is-today' : ''
                    }`}
                    style={{ width: dayWidth }}
                  >
                    <span>{d.dateNum}</span>
                    <span style={{ fontSize: 9.5, opacity: 0.75 }}>{d.weekdayLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="gantt-body-rows">
            {sortedReleases.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', color: '#5f6368' }}>
                {t.ganttEmpty}
              </div>
            ) : (
              sortedReleases.map((rel) => {
                const track = TRACK_MAP[rel.trackId];
                const isExpanded = expandedRows[rel.id] ?? expandedMode;
                const hasRisk = Boolean(riskMap[rel.id]?.length);
                const visibleSegments = (rel.segments || []).filter(
                  (s) => phaseFilter === 'all' || s.phase === phaseFilter,
                );
                const bounds = getReleaseBounds(rel);
                const clampedStart =
                  bounds.start < timeline.startYMD ? timeline.startYMD : bounds.start;
                const clampedEnd =
                  bounds.end > timeline.endYMD ? timeline.endYMD : bounds.end;
                const spanStartIdx = diffDaysYMD(clampedStart, timeline.startYMD);
                const spanDays = diffDaysYMD(clampedEnd, clampedStart) + 1;

                return (
                  <React.Fragment key={rel.id}>
                    <div className="gantt-row">
                      <div
                        className={`gantt-left-cell ${
                          selectedReleaseId === rel.id ? 'selected' : ''
                        }`}
                        onClick={() => onSelectRelease(rel.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 22, height: 22 }}
                            onClick={(e) => toggleRowExpand(rel.id, e)}
                            aria-label="Toggle milestones"
                          >
                            {isExpanded ? (
                              <ChevronDown size={14} />
                            ) : (
                              <ChevronRight size={14} />
                            )}
                          </button>
                          <span
                            style={{
                              width: 9,
                              height: 9,
                              borderRadius: '50%',
                              background: track?.color,
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div className="gantt-row-title">
                              <span>{rel.version}</span>
                              {hasRisk && <AlertTriangle size={13} color="#d93025" />}
                            </div>
                            <div className="gantt-row-branch">{rel.branch}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="icon-btn"
                          style={{
                            width: 26,
                            height: 26,
                            background:
                              chainFocusId === rel.id ? '#e8f0fe' : 'transparent',
                            color: chainFocusId === rel.id ? '#1a73e8' : '#5f6368',
                          }}
                          title={t.drawer.focusChain}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleChainFocus(rel.id);
                          }}
                        >
                          <Link2 size={14} />
                        </button>
                      </div>

                      <div
                        className="gantt-track-area"
                        style={{ width: timeline.totalWidth }}
                      >
                        {timeline.days.map((d) => (
                          <div
                            key={d.ymd}
                            className={`gantt-day-bg ${d.isWeekend ? 'weekend' : ''}`}
                            style={{ width: dayWidth }}
                          />
                        ))}

                        {showFreezeWindows &&
                          freezeWindows.map((fw) => {
                            if (
                              fw.end < timeline.startYMD ||
                              fw.start > timeline.endYMD
                            ) {
                              return null;
                            }
                            const fStart =
                              fw.start < timeline.startYMD ? timeline.startYMD : fw.start;
                            const fEnd =
                              fw.end > timeline.endYMD ? timeline.endYMD : fw.end;
                            const left = diffDaysYMD(fStart, timeline.startYMD) * dayWidth;
                            const width = (diffDaysYMD(fEnd, fStart) + 1) * dayWidth;
                            return (
                              <div
                                key={`${rel.id}-${fw.id}`}
                                className="gantt-freeze-overlay"
                                style={{ left, width }}
                              />
                            );
                          })}

                        {todayOffsetPx !== null && (
                          <div
                            className="gantt-today-line"
                            style={{ left: todayOffsetPx }}
                          />
                        )}

                        {!isExpanded ? (
                          visibleSegments.map((seg) => {
                            if (
                              seg.end < timeline.startYMD ||
                              seg.start > timeline.endYMD
                            ) {
                              return null;
                            }
                            const sStart =
                              seg.start < timeline.startYMD
                                ? timeline.startYMD
                                : seg.start;
                            const sEnd =
                              seg.end > timeline.endYMD ? timeline.endYMD : seg.end;
                            const left = diffDaysYMD(sStart, timeline.startYMD) * dayWidth + 1;
                            const width = Math.max(
                              dayWidth - 2,
                              (diffDaysYMD(sEnd, sStart) + 1) * dayWidth - 2,
                            );
                            const label =
                              width >= 72
                                ? lang === 'zh'
                                  ? seg.nameZh
                                  : seg.nameEn
                                : getPhaseLabel(seg.phase, lang, true);

                            return (
                              <div
                                key={seg.id}
                                className="gantt-segment-pill"
                                style={{
                                  left,
                                  width,
                                  ...renderSegmentStyle(track, seg.phase),
                                }}
                                title={`${rel.version} · ${
                                  lang === 'zh' ? seg.nameZh : seg.nameEn
                                } (${seg.start} ~ ${seg.end})`}
                                onClick={() => onSelectRelease(rel.id)}
                              >
                                {label}
                              </div>
                            );
                          })
                        ) : (
                          <div
                            className="gantt-segment-pill"
                            style={{
                              left: spanStartIdx * dayWidth + 2,
                              width: Math.max(dayWidth, spanDays * dayWidth - 4),
                              backgroundColor: track.tint,
                              color: track.text,
                              border: `1px solid ${track.color}`,
                              height: 22,
                              fontWeight: 700,
                            }}
                            onClick={() => onSelectRelease(rel.id)}
                          >
                            {rel.version} ({bounds.start.slice(5)} → {bounds.end.slice(5)})
                          </div>
                        )}
                      </div>
                    </div>

                    {isExpanded &&
                      visibleSegments.map((seg) => {
                        if (
                          seg.end < timeline.startYMD ||
                          seg.start > timeline.endYMD
                        ) {
                          return null;
                        }
                        const sStart =
                          seg.start < timeline.startYMD ? timeline.startYMD : seg.start;
                        const sEnd =
                          seg.end > timeline.endYMD ? timeline.endYMD : seg.end;
                        const left = diffDaysYMD(sStart, timeline.startYMD) * dayWidth + 1;
                        const width = Math.max(
                          dayWidth - 2,
                          (diffDaysYMD(sEnd, sStart) + 1) * dayWidth - 2,
                        );
                        const segName = lang === 'zh' ? seg.nameZh : seg.nameEn;

                        return (
                          <div key={seg.id} className="gantt-row child-row">
                            <div
                              className="gantt-left-cell"
                              style={{ paddingLeft: 38 }}
                              onClick={() => onSelectRelease(rel.id)}
                            >
                              <span style={{ fontSize: 12, color: '#5f6368' }}>
                                {segName}
                              </span>
                              <span className="mono-code">
                                {seg.start.slice(5)}
                              </span>
                            </div>

                            <div
                              className="gantt-track-area"
                              style={{ width: timeline.totalWidth }}
                            >
                              {timeline.days.map((d) => (
                                <div
                                  key={d.ymd}
                                  className={`gantt-day-bg ${d.isWeekend ? 'weekend' : ''}`}
                                  style={{ width: dayWidth }}
                                />
                              ))}
                              {todayOffsetPx !== null && (
                                <div
                                  className="gantt-today-line"
                                  style={{ left: todayOffsetPx }}
                                />
                              )}
                              <div
                                className="gantt-segment-pill"
                                style={{
                                  left,
                                  width,
                                  height: 22,
                                  ...renderSegmentStyle(track, seg.phase),
                                }}
                                onClick={() => onSelectRelease(rel.id)}
                              >
                                {segName}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </React.Fragment>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
