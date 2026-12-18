import { TRACK_MAP, toLocalYMD } from '../data/mockReleases';
import { getPhaseLabel } from '../i18n/translations';

export function parseLocalYMD(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysYMD(ymd, delta) {
  const dt = parseLocalYMD(ymd);
  return toLocalYMD(new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + delta));
}

export function diffDaysYMD(aYMD, bYMD) {
  const a = parseLocalYMD(aYMD);
  const b = parseLocalYMD(bYMD);
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

export function getReleaseBounds(release) {
  if (!release.segments || release.segments.length === 0) {
    return { start: release.branchCutDate, end: release.branchCutDate };
  }
  let start = release.segments[0].start;
  let end = release.segments[0].end;
  for (const s of release.segments) {
    if (s.start < start) start = s.start;
    if (s.end > end) end = s.end;
  }
  return { start, end };
}

export function getGateDate(release, phase) {
  const match = release.segments?.find((s) => s.phase === phase);
  return match ? match.start : null;
}

export function getReleaseEndGateDate(release, phase) {
  const match = release.segments?.find((s) => s.phase === phase);
  return match ? match.end : null;
}

/**
 * Generates a 6-week (or 5-week) Monday-first grid for the given month Date.
 */
export function buildMonthWeeks(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);

  const firstWeekdayMon0 = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - firstWeekdayMon0);

  const lastWeekdayMon0 = (lastOfMonth.getDay() + 6) % 7;
  const gridEnd = new Date(year, month, lastOfMonth.getDate() + (6 - lastWeekdayMon0));

  const weeks = [];
  let cursor = new Date(gridStart.getTime());
  while (cursor <= gridEnd) {
    const days = [];
    for (let i = 0; i < 7; i += 1) {
      days.push({
        date: new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()),
        ymd: toLocalYMD(cursor),
        inMonth: cursor.getMonth() === month,
        isWeekend: i >= 5,
      });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    }
    weeks.push({
      weekStartYMD: days[0].ymd,
      weekEndYMD: days[6].ymd,
      days,
    });
  }
  return weeks;
}

/**
 * Generates a continuous multi-month Monday-first week stream for vertical scrolling.
 */
export function buildContinuousWeeks(centerDate, monthsBefore = 18, monthsAfter = 18) {
  const baseYear = centerDate.getFullYear();
  const baseMonth = centerDate.getMonth();
  const rangeStart = new Date(baseYear, baseMonth - monthsBefore, 1);
  const rangeEnd = new Date(baseYear, baseMonth + monthsAfter + 1, 0);

  const firstWeekdayMon0 = (rangeStart.getDay() + 6) % 7;
  const gridStart = new Date(
    rangeStart.getFullYear(),
    rangeStart.getMonth(),
    rangeStart.getDate() - firstWeekdayMon0,
  );

  const lastWeekdayMon0 = (rangeEnd.getDay() + 6) % 7;
  const gridEnd = new Date(
    rangeEnd.getFullYear(),
    rangeEnd.getMonth(),
    rangeEnd.getDate() + (6 - lastWeekdayMon0),
  );

  const weeks = [];
  let cursor = new Date(gridStart.getTime());
  let weekIndex = 0;
  while (cursor <= gridEnd) {
    const days = [];
    for (let i = 0; i < 7; i += 1) {
      const y = cursor.getFullYear();
      const m = cursor.getMonth();
      const dayNum = cursor.getDate();
      days.push({
        date: new Date(y, m, dayNum),
        ymd: toLocalYMD(cursor),
        year: y,
        month: m,
        dayNum,
        isFirstOfMonth: dayNum === 1,
        isWeekend: i >= 5,
      });
      cursor = new Date(y, m, dayNum + 1);
    }
    weeks.push({
      weekIndex,
      weekStartYMD: days[0].ymd,
      weekEndYMD: days[6].ymd,
      days,
    });
    weekIndex += 1;
  }
  return weeks;
}

/**
 * Slices multi-day segments across each 7-day week row and keeps all segments of the
 * same release version aligned on a single horizontal track (slot) within that week.
 */
export function layoutWeekSegments(week, visibleItems) {
  const { weekStartYMD, weekEndYMD } = week;
  const spans = [];

  for (const item of visibleItems) {
    if (item.end < weekStartYMD || item.start > weekEndYMD) continue;
    const clampedStart = item.start < weekStartYMD ? weekStartYMD : item.start;
    const clampedEnd = item.end > weekEndYMD ? weekEndYMD : item.end;
    const startCol = diffDaysYMD(clampedStart, weekStartYMD);
    const endCol = diffDaysYMD(clampedEnd, weekStartYMD);
    spans.push({
      ...item,
      startCol,
      spanCols: endCol - startCol + 1,
      continuesLeft: item.start < weekStartYMD,
      continuesRight: item.end > weekEndYMD,
    });
  }

  const groupMap = new Map();
  for (const span of spans) {
    const rid = span.release.id;
    if (!groupMap.has(rid)) {
      groupMap.set(rid, {
        release: span.release,
        spans: [],
      });
    }
    groupMap.get(rid).spans.push(span);
  }

  const groups = Array.from(groupMap.values()).map((g) => {
    g.spans.sort((a, b) => {
      if (a.startCol !== b.startCol) return a.startCol - b.startCol;
      return b.spanCols - a.spanCols;
    });
    const minCol = Math.min(...g.spans.map((s) => s.startCol));
    const maxCol = Math.max(...g.spans.map((s) => s.startCol + s.spanCols - 1));
    return {
      ...g,
      minCol,
      maxCol,
      totalSpanCols: maxCol - minCol + 1,
      continuesLeft: g.spans.some((s) => s.continuesLeft),
    };
  });

  groups.sort((a, b) => {
    if (a.minCol !== b.minCol) return a.minCol - b.minCol;
    if (a.continuesLeft !== b.continuesLeft) return a.continuesLeft ? -1 : 1;
    if (b.totalSpanCols !== a.totalSpanCols) return b.totalSpanCols - a.totalSpanCols;
    return a.release.version.localeCompare(b.release.version);
  });

  const rows = [];
  const isRangeFree = (slotIdx, startCol, endCol) => {
    if (!rows[slotIdx]) return true;
    for (let c = startCol; c <= endCol; c += 1) {
      if (rows[slotIdx][c]) return false;
    }
    return true;
  };

  for (const group of groups) {
    let baseSlot = 0;
    while (!isRangeFree(baseSlot, group.minCol, group.maxCol)) {
      baseSlot += 1;
    }

    for (const span of group.spans) {
      const spanEndCol = span.startCol + span.spanCols - 1;
      let slot = baseSlot;
      while (!isRangeFree(slot, span.startCol, spanEndCol)) {
        slot += 1;
      }
      if (!rows[slot]) rows[slot] = [false, false, false, false, false, false, false];
      for (let c = span.startCol; c <= spanEndCol; c += 1) {
        rows[slot][c] = true;
      }
      span.slot = slot;
    }
  }

  return spans;
}

/**
 * Resolves connected upstream/downstream releases and handoff buffer days.
 */
export function resolveDeliveryChain(targetRelease, allReleases) {
  if (!targetRelease) {
    return {
      upstream: [],
      downstream: [],
      chainIds: new Set(),
    };
  }

  const byId = Object.fromEntries(allReleases.map((r) => [r.id, r]));
  const upstream = [];
  const downstream = [];
  const seenUp = new Set();
  const seenDown = new Set();

  const targetTrack = TRACK_MAP[targetRelease.trackId];

  // Upstream links: explicit upstreamIds + releases whose targetHostIds include targetRelease.id
  const explicitUpIds = new Set(targetRelease.upstreamIds || []);
  for (const r of allReleases) {
    if (r.id === targetRelease.id) continue;
    if (explicitUpIds.has(r.id) || (r.targetHostIds || []).includes(targetRelease.id)) {
      if (!seenUp.has(r.id)) {
        seenUp.add(r.id);
        const targetFreeze = getGateDate(targetRelease, 'freeze') || getReleaseBounds(targetRelease).start;
        const upRelease = getReleaseEndGateDate(r, 'release') || getReleaseBounds(r).end;
        upstream.push({
          release: r,
          handoffDelta: diffDaysYMD(targetFreeze, upRelease),
          targetFreeze,
          upRelease,
        });
      }
    }
  }

  // Downstream links: explicit targetHostIds + releases whose upstreamIds include targetRelease.id
  const explicitDownIds = new Set(targetRelease.targetHostIds || []);
  for (const r of allReleases) {
    if (r.id === targetRelease.id) continue;
    if (explicitDownIds.has(r.id) || (r.upstreamIds || []).includes(targetRelease.id)) {
      if (!seenDown.has(r.id)) {
        seenDown.add(r.id);
        const hostFreeze = getGateDate(r, 'freeze') || getReleaseBounds(r).start;
        const selfRelease = getReleaseEndGateDate(targetRelease, 'release') || getReleaseBounds(targetRelease).end;
        downstream.push({
          release: r,
          handoffDelta: diffDaysYMD(hostFreeze, selfRelease),
          hostFreeze,
          selfRelease,
        });
      }
    }
  }

  // Timestamp-based automatic host fallback if an SDK has no explicit targetHostIds
  if (
    targetTrack?.role !== 'host-app' &&
    downstream.length === 0
  ) {
    const selfRelease = getReleaseEndGateDate(targetRelease, 'release') || getReleaseBounds(targetRelease).end;
    const hostTracks = ['pulse-global', 'aura-cn'];
    for (const hTrackId of hostTracks) {
      const candidates = allReleases
        .filter((r) => r.trackId === hTrackId)
        .map((r) => ({
          release: r,
          hostFreeze: getGateDate(r, 'freeze') || getReleaseBounds(r).start,
        }))
        .sort((a, b) => a.hostFreeze.localeCompare(b.hostFreeze));
      const matched = candidates.find((c) => c.hostFreeze >= selfRelease);
      if (matched && byId[matched.release.id]) {
        downstream.push({
          release: matched.release,
          handoffDelta: diffDaysYMD(matched.hostFreeze, selfRelease),
          hostFreeze: matched.hostFreeze,
          selfRelease,
          autoMatched: true,
        });
      }
    }
  }

  // Also include 2-hop chain IDs for full Focus Chain mode
  const chainIds = new Set([targetRelease.id]);
  for (const item of upstream) {
    chainIds.add(item.release.id);
    for (const up2 of item.release.upstreamIds || []) {
      if (byId[up2]) chainIds.add(up2);
    }
  }
  for (const item of downstream) {
    chainIds.add(item.release.id);
    for (const upSibling of item.release.upstreamIds || []) {
      if (byId[upSibling]) chainIds.add(upSibling);
    }
  }

  return {
    upstream: upstream.sort((a, b) => a.upRelease.localeCompare(b.upRelease)),
    downstream: downstream.sort((a, b) => a.hostFreeze.localeCompare(b.hostFreeze)),
    chainIds,
  };
}

/**
 * PMO Risk Engine: scans cross-track handoff slippages and freeze window collisions.
 */
export function analyzeRisks(releases, freezeWindows = []) {
  const risks = [];
  const riskMap = {};

  const pushRisk = (risk) => {
    risks.push(risk);
    if (!riskMap[risk.releaseId]) riskMap[risk.releaseId] = [];
    riskMap[risk.releaseId].push(risk);
    if (risk.relatedReleaseId) {
      if (!riskMap[risk.relatedReleaseId]) riskMap[risk.relatedReleaseId] = [];
      riskMap[risk.relatedReleaseId].push(risk);
    }
  };

  // 1. Cross-track handoff slippage / tight buffer
  const seenPairs = new Set();
  for (const rel of releases) {
    const track = TRACK_MAP[rel.trackId];
    if (!track || track.role === 'host-app') continue;
    const sdkPublish = getReleaseEndGateDate(rel, 'release') || getReleaseBounds(rel).end;

    for (const hostId of rel.targetHostIds || []) {
      const host = releases.find((r) => r.id === hostId);
      if (!host) continue;
      const pairKey = `${rel.id}->${host.id}`;
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const hostFreeze = getGateDate(host, 'freeze') || getReleaseBounds(host).start;
      const delta = diffDaysYMD(hostFreeze, sdkPublish);

      if (delta < 0) {
        pushRisk({
          id: `risk-slip-${rel.id}-${host.id}`,
          severity: 'high',
          type: 'handoff_slip',
          releaseId: rel.id,
          relatedReleaseId: host.id,
          daysDelta: delta,
          focusDate: sdkPublish,
          titleZh: `${rel.version} 交付晚于 ${host.version} 封版 (${Math.abs(delta)} 天)`,
          titleEn: `${rel.version} ships ${Math.abs(delta)}d after ${host.version} Code Freeze`,
          adviceZh: `建议将 ${rel.version} 排期提前至少 ${Math.abs(delta) + 1} 天，或与宿主 PMO 协调延后 ${host.version} 封版窗口。`,
          adviceEn: `Shift ${rel.version} earlier by ${Math.abs(delta) + 1}d+ or coordinate a freeze extension for ${host.version}.`,
        });
      } else if (delta === 0) {
        pushRisk({
          id: `risk-tight-${rel.id}-${host.id}`,
          severity: 'medium',
          type: 'tight_buffer',
          releaseId: rel.id,
          relatedReleaseId: host.id,
          daysDelta: delta,
          focusDate: sdkPublish,
          titleZh: `${rel.version} 与 ${host.version} 封版同日压线交接`,
          titleEn: `${rel.version} has 0-day handoff buffer before ${host.version} Freeze`,
          adviceZh: `零缓冲交接风险较高，建议预留至少 1 天集成验证缓冲。`,
          adviceEn: `0-day buffer leaves no room for integration failures; aim for at least +1d buffer.`,
        });
      }
    }
  }

  // 2. Host app launch colliding with Freeze Windows
  for (const rel of releases) {
    const track = TRACK_MAP[rel.trackId];
    if (!track || track.role !== 'host-app') continue;
    const launchSeg = rel.segments?.find((s) => s.phase === 'release');
    if (!launchSeg) continue;

    for (const fw of freezeWindows) {
      if (launchSeg.start <= fw.end && launchSeg.end >= fw.start) {
        pushRisk({
          id: `risk-fw-${rel.id}-${fw.id}`,
          severity: 'medium',
          type: 'freeze_collision',
          releaseId: rel.id,
          relatedReleaseId: null,
          freezeWindowId: fw.id,
          daysDelta: 0,
          focusDate: launchSeg.start,
          titleZh: `${rel.version} 全量发版落入「${fw.nameZh}」`,
          titleEn: `${rel.version} Full Launch falls inside ${fw.nameEn}`,
          adviceZh: `建议将 ${rel.version} 全量发版日后移至 ${addDaysYMD(fw.end, 1)} 或提前至保护窗口前。`,
          adviceEn: `Move ${rel.version} Full Launch after ${fw.end} or pull ahead of the freeze window.`,
        });
      }
    }
  }

  risks.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'high' ? -1 : 1));
  return { risks, riskMap };
}

/**
 * Git branch lifecycle guidance relative to Today.
 */
export function getMergeGuidance(release, todayYMD) {
  const cutDate = release.branchCutDate || getGateDate(release, 'freeze') || getReleaseBounds(release).start;
  const releaseDate = getReleaseEndGateDate(release, 'release') || getReleaseBounds(release).end;

  let state = 'pre_cut';
  if (todayYMD > releaseDate) {
    state = 'released';
  } else if (todayYMD >= cutDate) {
    state = 'frozen';
  }

  const cherryPickCmd = `git fetch origin && git checkout ${release.branch} && git cherry-pick -x <commit-sha>`;
  return {
    state,
    cutDate,
    releaseDate,
    cherryPickCmd,
  };
}

export function getActivePhaseKey(release, todayYMD) {
  const active = release.segments?.find((s) => todayYMD >= s.start && todayYMD <= s.end);
  if (active) return active.phase;
  const bounds = getReleaseBounds(release);
  if (todayYMD < bounds.start) return 'kickoff';
  if (todayYMD > bounds.end) return 'release';
  return release.segments?.[0]?.phase || 'dev';
}

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportICS(releases, lang) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ReleaseCalendar Pro//PMO Governance//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const rel of releases) {
    const track = TRACK_MAP[rel.trackId];
    const trackName = lang === 'zh' ? track?.nameZh : track?.nameEn;
    for (const seg of rel.segments || []) {
      const dtStart = seg.start.replaceAll('-', '');
      const dtEndExclusive = addDaysYMD(seg.end, 1).replaceAll('-', '');
      const segLabel = lang === 'zh' ? seg.nameZh : seg.nameEn;
      lines.push(
        'BEGIN:VEVENT',
        `UID:${seg.id}@releasecalendar.pro`,
        `DTSTART;VALUE=DATE:${dtStart}`,
        `DTEND;VALUE=DATE:${dtEndExclusive}`,
        `SUMMARY:${rel.version} · ${segLabel}`,
        `DESCRIPTION:Track: ${trackName} | Branch: ${rel.branch} | Phase: ${getPhaseLabel(seg.phase, lang)}`,
        'END:VEVENT',
      );
    }
  }
  lines.push('END:VCALENDAR');
  triggerDownload('release-calendar-schedule.ics', lines.join('\r\n'), 'text/calendar;charset=utf-8');
}

export function exportCSV(releases, riskMap, lang) {
  const headers = [
    'Track',
    'Version',
    'Branch',
    'BranchCutDate',
    'StartDate',
    'EndDate',
    'ReleaseCaptain',
    'QALead',
    'Committed',
    'DevReady',
    'QAVerified',
    'DoRCompliance%',
    'RiskCount',
  ];
  const rows = [headers.join(',')];
  for (const rel of releases) {
    const track = TRACK_MAP[rel.trackId];
    const trackName = lang === 'zh' ? track?.nameZh : track?.nameEn;
    const bounds = getReleaseBounds(rel);
    const riskCount = riskMap[rel.id]?.length || 0;
    const cols = [
      `"${trackName}"`,
      `"${rel.version}"`,
      `"${rel.branch}"`,
      rel.branchCutDate,
      bounds.start,
      bounds.end,
      `"${rel.releaseCaptain}"`,
      `"${rel.qaLead}"`,
      rel.metrics?.committed ?? 0,
      rel.metrics?.devReady ?? 0,
      rel.metrics?.qaVerified ?? 0,
      rel.metrics?.dorCompliance ?? 0,
      riskCount,
    ];
    rows.push(cols.join(','));
  }
  triggerDownload('pmo-release-schedule.csv', `\uFEFF${rows.join('\n')}`, 'text/csv;charset=utf-8');
}

export function exportJSON(releases, freezeWindows) {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'ReleaseCalendar Pro v2.0',
    anonymized: true,
    freezeWindows,
    releases,
  };
  triggerDownload(
    'release-calendar-snapshot.json',
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8',
  );
}
