import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { AlertTriangle } from 'lucide-react';
import { DEMO_TODAY_DATE, TRACK_MAP, toLocalYMD } from '../data/mockReleases';
import {
  buildContinuousWeeks,
  layoutWeekSegments,
  parseLocalYMD,
} from '../utils/releaseLogic';

export default function MonthView({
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
  onSelectRelease,
}) {
  const [expandedWeeks, setExpandedWeeks] = useState({});
  const [viewportHeight, setViewportHeight] = useState(0);
  const scrollViewportRef = useRef(null);
  const initialScrolledRef = useRef(false);
  const lastCommandNonceRef = useRef(-1);
  const lastViewportHeightRef = useRef(0);
  const topWeekIdxRef = useRef(0);
  const rafScrollRef = useRef(0);

  const weeks = useMemo(() => buildContinuousWeeks(DEMO_TODAY_DATE, 1, 1), []);

  useEffect(() => {
    const el = scrollViewportRef.current;
    if (!el) return undefined;

    const updateHeight = () => {
      if (el.clientHeight > 0) {
        setViewportHeight(el.clientHeight);
      }
    };
    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const baseRowHeight = viewportHeight > 0 ? viewportHeight / 5 : 156;
  const fullFitSlots = Math.max(1, Math.floor((baseRowHeight - 38) / 24));
  const foldedVisibleSlots = Math.max(
    1,
    Math.min(fullFitSlots, Math.floor((baseRowHeight - 57) / 24)),
  );

  const visibleItems = useMemo(() => {
    const items = [];
    for (const rel of releases) {
      const track = TRACK_MAP[rel.trackId];
      if (!track) continue;
      const hasRisk = Boolean(riskMap[rel.id]?.length);
      for (const seg of rel.segments || []) {
        if (phaseFilter !== 'all' && seg.phase !== phaseFilter) continue;
        items.push({
          id: seg.id,
          release: rel,
          segment: seg,
          track,
          start: seg.start,
          end: seg.end,
          hasRisk,
        });
      }
    }
    return items;
  }, [releases, phaseFilter, riskMap]);

  const weekLayouts = useMemo(
    () => weeks.map((week) => layoutWeekSegments(week, visibleItems)),
    [weeks, visibleItems],
  );

  const weekSlotCounts = useMemo(
    () =>
      weekLayouts.map((spans) =>
        (spans || []).reduce((m, s) => Math.max(m, s.slot + 1), 0),
      ),
    [weekLayouts],
  );

  const getRowHeight = useCallback(
    (week, wIdx) => {
      const totalSlots = weekSlotCounts[wIdx] || 0;
      const hasOverflow = totalSlots > fullFitSlots;
      if (!hasOverflow || !expandedWeeks[week.weekStartYMD]) {
        return baseRowHeight;
      }
      return Math.max(baseRowHeight, 40 + totalSlots * 24);
    },
    [expandedWeeks, baseRowHeight, weekSlotCounts, fullFitSlots],
  );

  const getWeekOffsetTop = useCallback(
    (targetIdx) => {
      let top = 0;
      for (let i = 0; i < targetIdx && i < weeks.length; i += 1) {
        top += getRowHeight(weeks[i], i);
      }
      return top;
    },
    [weeks, getRowHeight],
  );

  const findWeekIndexForCommand = useCallback(
    (cmd) => {
      if (!cmd?.targetYMD) return 0;
      if (cmd.mode === 'month') {
        const dt = parseLocalYMD(cmd.targetYMD);
        const firstYMD = toLocalYMD(new Date(dt.getFullYear(), dt.getMonth(), 1));
        const idx = weeks.findIndex(
          (w) => w.weekStartYMD <= firstYMD && w.weekEndYMD >= firstYMD,
        );
        return idx >= 0 ? idx : 0;
      }
      const idx = weeks.findIndex(
        (w) => w.weekStartYMD <= cmd.targetYMD && w.weekEndYMD >= cmd.targetYMD,
      );
      return idx >= 0 ? Math.max(0, idx - 1) : 0;
    },
    [weeks],
  );

  useEffect(() => {
    const el = scrollViewportRef.current;
    if (!el || viewportHeight <= 0) return;

    const needsInitial = !initialScrolledRef.current;
    const needsCommand =
      scrollCommand && scrollCommand.nonce !== lastCommandNonceRef.current;
    const viewportChanged = lastViewportHeightRef.current !== viewportHeight;
    lastViewportHeightRef.current = viewportHeight;

    if (needsInitial) {
      const targetWeekIdx = findWeekIndexForCommand(scrollCommand);
      topWeekIdxRef.current = targetWeekIdx;
      el.scrollTo({ top: getWeekOffsetTop(targetWeekIdx), behavior: 'auto' });
      initialScrolledRef.current = true;
      lastCommandNonceRef.current = scrollCommand?.nonce ?? 0;
    } else if (needsCommand) {
      const targetWeekIdx = findWeekIndexForCommand(scrollCommand);
      topWeekIdxRef.current = targetWeekIdx;
      el.scrollTo({
        top: getWeekOffsetTop(targetWeekIdx),
        behavior: scrollCommand.smooth ? 'smooth' : 'auto',
      });
      lastCommandNonceRef.current = scrollCommand.nonce;
    } else if (viewportChanged) {
      el.scrollTo({
        top: getWeekOffsetTop(topWeekIdxRef.current),
        behavior: 'auto',
      });
    }
  }, [viewportHeight, scrollCommand, findWeekIndexForCommand, getWeekOffsetTop]);

  useEffect(() => {
    return () => {
      if (rafScrollRef.current) cancelAnimationFrame(rafScrollRef.current);
    };
  }, []);

  const handleScroll = () => {
    if (rafScrollRef.current) return;
    rafScrollRef.current = requestAnimationFrame(() => {
      rafScrollRef.current = 0;
      const el = scrollViewportRef.current;
      if (!el || baseRowHeight <= 0) return;

      const probeY = el.scrollTop + baseRowHeight * 0.45;
      let acc = 0;
      let topIdx = 0;
      for (let i = 0; i < weeks.length; i += 1) {
        const h = getRowHeight(weeks[i], i);
        if (acc + h > probeY) {
          topIdx = i;
          break;
        }
        acc += h;
        topIdx = i;
      }

      topWeekIdxRef.current = topIdx;
      const visibleSlice = weeks.slice(topIdx, topIdx + 5);
      const counts = new Map();
      for (const w of visibleSlice) {
        for (const day of w.days) {
          const key = `${day.year}-${day.month}`;
          counts.set(key, (counts.get(key) || 0) + 1);
        }
      }

      let bestKey = null;
      let bestCount = -1;
      for (const [key, count] of counts.entries()) {
        if (count > bestCount) {
          bestCount = count;
          bestKey = key;
        }
      }

      if (bestKey) {
        const [yStr, mStr] = bestKey.split('-');
        const nextYear = Number(yStr);
        const nextMonth = Number(mStr);
        if (nextYear !== activeMonth.year || nextMonth !== activeMonth.month) {
          onActiveMonthChange(nextYear, nextMonth);
        }
      }
    });
  };

  const toggleWeekExpand = (weekStartYMD, hasOverflow) => {
    setExpandedWeeks((prev) => {
      if (!hasOverflow) {
        if (!prev[weekStartYMD]) return prev;
        return { ...prev, [weekStartYMD]: false };
      }
      return {
        ...prev,
        [weekStartYMD]: !prev[weekStartYMD],
      };
    });
  };

  const freezeByDay = useMemo(() => {
    if (!showFreezeWindows) return {};
    const map = {};
    for (const fw of freezeWindows) {
      let cur = parseLocalYMD(fw.start);
      const endDt = parseLocalYMD(fw.end);
      while (cur <= endDt) {
        map[toLocalYMD(cur)] = fw;
        cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
      }
    }
    return map;
  }, [freezeWindows, showFreezeWindows]);

  const formatDayBadge = (day) => {
    if (!day.isFirstOfMonth || day.ymd === todayYMD) {
      return day.dayNum;
    }
    if (lang === 'zh') {
      return `${day.month + 1}月1日`;
    }
    const shortMonth = day.date.toLocaleDateString('en-US', { month: 'short' });
    return `${shortMonth} 1`;
  };

  return (
    <div className="month-view">
      <div className="month-weekdays">
        {t.weekdays.map((dayName, idx) => (
          <div
            key={dayName}
            className={`month-weekday-cell ${idx >= 5 ? 'weekend' : ''}`}
          >
            {dayName}
          </div>
        ))}
      </div>

      <div
        className="month-scroll-viewport"
        ref={scrollViewportRef}
        onScroll={handleScroll}
      >
        <div className="month-weeks-grid">
          {weeks.map((week, wIdx) => {
            const totalSlots = weekSlotCounts[wIdx] || 0;
            const hasOverflow = totalSlots > fullFitSlots;
            const isExpanded =
              hasOverflow && Boolean(expandedWeeks[week.weekStartYMD]);
            const rowH = getRowHeight(week, wIdx);
            const spans = weekLayouts[wIdx] || [];
            const visibleSpans =
              !hasOverflow || isExpanded
                ? spans
                : spans.filter((s) => s.slot < foldedVisibleSlots);

            const overflowByCol =
              !hasOverflow || isExpanded
                ? []
                : Array.from({ length: 7 }, (_, col) => {
                    const dayYMD = week.days[col].ymd;
                    const hiddenCount = spans.filter(
                      (s) =>
                        s.slot >= foldedVisibleSlots &&
                        col >= s.startCol &&
                        col < s.startCol + s.spanCols,
                    ).length;
                    return { dayYMD, hiddenCount };
                  });

            return (
              <div
                key={week.weekStartYMD}
                className={`month-week-row ${hasOverflow ? 'expandable' : ''} ${
                  isExpanded ? 'expanded' : ''
                }`}
                style={{
                  height: `${rowH}px`,
                  minHeight: `${rowH}px`,
                  maxHeight: `${rowH}px`,
                }}
                onClick={() => toggleWeekExpand(week.weekStartYMD, hasOverflow)}
              >
                {week.days.map((day) => {
                  const fw = freezeByDay[day.ymd];
                  const isFirstFreezeDay = fw && day.ymd === fw.start;
                  const isOutside =
                    day.year !== activeMonth.year || day.month !== activeMonth.month;

                  return (
                    <div
                      key={day.ymd}
                      className={`month-day-bg ${day.isWeekend ? 'weekend' : ''} ${
                        isOutside ? 'outside' : ''
                      } ${fw ? 'freeze-day' : ''}`}
                    >
                      <div className="month-day-header">
                        <span
                          className={`day-num-badge ${
                            day.ymd === todayYMD ? 'is-today' : ''
                          } ${day.isFirstOfMonth ? 'is-month-first' : ''}`}
                        >
                          {formatDayBadge(day)}
                        </span>
                        {fw && (
                          <span
                            className="freeze-chip"
                            title={lang === 'zh' ? fw.reasonZh : fw.reasonEn}
                          >
                            {isFirstFreezeDay
                              ? lang === 'zh'
                                ? fw.nameZh
                                : fw.nameEn
                              : lang === 'zh'
                                ? '封版保护'
                                : 'Freeze'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                <div className="month-week-events-layer">
                  {visibleSpans.map((span) => {
                    const isSolidGate =
                      span.segment.phase === 'freeze' ||
                      span.segment.phase === 'release';
                    const isSelected = selectedReleaseId === span.release.id;
                    const segName =
                      lang === 'zh' ? span.segment.nameZh : span.segment.nameEn;

                    return (
                      <button
                        type="button"
                        key={`${week.weekStartYMD}-${span.id}`}
                        className={`month-event-bar ${
                          span.continuesLeft ? 'continues-left' : ''
                        } ${span.continuesRight ? 'continues-right' : ''} ${
                          isSelected ? 'selected' : ''
                        }`}
                        style={{
                          gridColumn: `${span.startCol + 1} / span ${span.spanCols}`,
                          gridRow: span.slot + 1,
                          backgroundColor: isSolidGate
                            ? span.track.color
                            : span.track.tint,
                          color: isSolidGate ? '#ffffff' : span.track.text,
                          borderLeft: isSolidGate
                            ? 'none'
                            : `3px solid ${span.track.color}`,
                        }}
                        title={`${span.release.version} · ${segName} (${span.start} ~ ${span.end})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRelease(span.release.id);
                        }}
                      >
                        <span className="month-event-bar-text">
                          {span.continuesLeft ? '← ' : ''}
                          <strong>{span.release.version}</strong> · {segName}
                        </span>
                        {span.hasRisk && (
                          <AlertTriangle
                            size={12}
                            style={{
                              flexShrink: 0,
                              color: isSolidGate ? '#fff3cd' : '#d93025',
                            }}
                          />
                        )}
                      </button>
                    );
                  })}

                  {overflowByCol.map((info, col) =>
                    info.hiddenCount > 0 ? (
                      <span
                        key={`more-${info.dayYMD}`}
                        className="month-more-badge"
                        style={{
                          gridColumn: `${col + 1} / span 1`,
                          gridRow: foldedVisibleSlots + 1,
                        }}
                      >
                        {t.moreEvents(info.hiddenCount)}
                      </span>
                    ) : null,
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
