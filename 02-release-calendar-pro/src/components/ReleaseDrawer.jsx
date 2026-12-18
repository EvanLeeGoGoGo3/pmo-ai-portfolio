import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  GitBranch,
  Copy,
  Check,
  AlertTriangle,
  Link2,
  Activity,
  CalendarClock,
  Trash2,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { TRACK_MAP } from '../data/mockReleases';
import { getPhaseLabel } from '../i18n/translations';
import {
  addDaysYMD,
  getActivePhaseKey,
  getMergeGuidance,
  resolveDeliveryChain,
} from '../utils/releaseLogic';

export default function ReleaseDrawer({
  t,
  lang,
  release,
  allReleases,
  todayYMD,
  risks,
  chainFocusId,
  onToggleChainFocus,
  onSelectRelease,
  onUpdateRelease,
  onDeleteRelease,
  onClose,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    if (!release) {
      setDraft(null);
      setEditing(false);
      return;
    }
    setDraft(JSON.parse(JSON.stringify(release)));
  }, [release]);

  const track = release ? TRACK_MAP[release.trackId] : null;

  const chain = useMemo(
    () => resolveDeliveryChain(release, allReleases),
    [release, allReleases],
  );

  if (!release || !track) return null;

  const activePhase = getActivePhaseKey(release, todayYMD);
  const guidance = getMergeGuidance(release, todayYMD);
  const guidanceCopy = t.guidance[guidance.state];

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback skipped silently in non-HTTPS environments
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const shiftDraftByDays = (delta) => {
    setDraft((prev) => ({
      ...prev,
      branchCutDate: addDaysYMD(prev.branchCutDate, delta),
      segments: prev.segments.map((s) => ({
        ...s,
        start: addDaysYMD(s.start, delta),
        end: addDaysYMD(s.end, delta),
      })),
    }));
  };

  const updateSegmentDate = (segId, field, value) => {
    if (!value) return;
    setDraft((prev) => {
      const nextSegments = prev.segments.map((s) => {
        if (s.id !== segId) return s;
        const updated = { ...s, [field]: value };
        if (updated.end < updated.start) {
          if (field === 'start') updated.end = value;
          else updated.start = value;
        }
        return updated;
      });
      const freezeSeg = nextSegments.find((s) => s.phase === 'freeze');
      return {
        ...prev,
        branchCutDate: freezeSeg ? freezeSeg.start : prev.branchCutDate,
        segments: nextSegments,
      };
    });
  };

  const renderBufferBadge = (delta) => {
    if (delta < 0) {
      return <span className="buffer-badge conflict">{t.drawer.bufferConflict(delta)}</span>;
    }
    if (delta === 0) {
      return <span className="buffer-badge tight">{t.drawer.bufferTight}</span>;
    }
    return <span className="buffer-badge safe">{t.drawer.bufferSafe(delta)}</span>;
  };

  const committed = release.metrics?.committed || 1;
  const devPct = Math.round(((release.metrics?.devReady || 0) / committed) * 100);
  const qaPct = Math.round(((release.metrics?.qaVerified || 0) / committed) * 100);

  return (
    <aside className="release-drawer">
      <div className="drawer-header">
        <div className="drawer-title-row">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: 999,
                  backgroundColor: track.tint,
                  color: track.text,
                }}
              >
                {lang === 'zh' ? track.nameZh : track.nameEn}
              </span>
              <span className="mono-code">{getPhaseLabel(activePhase, lang)}</span>
            </div>
            <h2 className="drawer-version-title">{release.version}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close drawer">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-actions-row">
          <button
            type="button"
            className={`soft-btn ${chainFocusId === release.id ? 'primary' : ''}`}
            onClick={() => onToggleChainFocus(release.id)}
          >
            <Link2 size={14} />
            <span>
              {chainFocusId === release.id
                ? t.drawer.unfocusChain
                : t.drawer.focusChain}
            </span>
          </button>

          <button
            type="button"
            className="soft-btn"
            onClick={() => setEditing((v) => !v)}
          >
            <CalendarClock size={14} />
            <span>{editing ? t.drawer.closeEdit : t.drawer.editSchedule}</span>
          </button>
        </div>
      </div>

      <div className="drawer-body">
        {risks.length > 0 && (
          <div
            className="risk-item-card high"
            style={{ cursor: 'default' }}
          >
            <div className="risk-item-title">
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{t.drawer.riskBannerTitle}</span>
            </div>
            {risks.map((r) => (
              <div key={r.id} style={{ fontSize: 12, marginTop: 4 }}>
                <div style={{ fontWeight: 600 }}>
                  • {lang === 'zh' ? r.titleZh : r.titleEn}
                </div>
                <div className="risk-item-advice">
                  {lang === 'zh' ? r.adviceZh : r.adviceEn}
                </div>
              </div>
            ))}
          </div>
        )}

        {editing && draft && (
          <div className="schedule-edit-panel">
            <div style={{ fontSize: 12, fontWeight: 600, color: '#174ea6' }}>
              {t.drawer.shiftLabel}
            </div>
            <div className="btn-row">
              {[-3, -2, -1, 1, 2, 3].map((delta) => (
                <button
                  type="button"
                  key={delta}
                  className="soft-btn"
                  onClick={() => shiftDraftByDays(delta)}
                >
                  {delta > 0 ? `+${delta}d` : `${delta}d`}
                </button>
              ))}
            </div>

            {draft.segments.map((seg) => (
              <div key={seg.id} className="segment-edit-row">
                <span style={{ fontWeight: 500 }}>
                  {lang === 'zh' ? seg.nameZh : seg.nameEn}
                </span>
                <input
                  type="date"
                  className="date-input"
                  value={seg.start}
                  onChange={(e) => updateSegmentDate(seg.id, 'start', e.target.value)}
                />
                <input
                  type="date"
                  className="date-input"
                  value={seg.end}
                  onChange={(e) => updateSegmentDate(seg.id, 'end', e.target.value)}
                />
              </div>
            ))}

            <div className="btn-row" style={{ justifyContent: 'space-between', marginTop: 4 }}>
              <button
                type="button"
                className="soft-btn danger"
                onClick={() => {
                  onDeleteRelease(release.id);
                }}
              >
                <Trash2 size={13} />
                <span>{t.drawer.deleteRelease}</span>
              </button>
              <button
                type="button"
                className="soft-btn primary"
                onClick={() => {
                  onUpdateRelease(draft);
                  setEditing(false);
                }}
              >
                {t.drawer.saveChanges}
              </button>
            </div>
          </div>
        )}

        {/* 1. Git Branch & Merge Guidance */}
        <section className="drawer-card">
          <div className="drawer-card-title">
            <GitBranch size={14} />
            <span>{t.drawer.branchSection}</span>
          </div>

          <div className={`guidance-banner ${guidance.state}`}>
            <span style={{ fontSize: 11, fontWeight: 700 }}>{guidanceCopy.badge}</span>
            <strong style={{ fontSize: 13 }}>{guidanceCopy.title}</strong>
            <span style={{ fontSize: 12, opacity: 0.92 }}>{guidanceCopy.desc}</span>
          </div>

          <div className="kv-grid">
            <span className="kv-label">{t.drawer.repoLabel}</span>
            <span className="kv-value mono-code">{track.repo}</span>

            <span className="kv-label">{t.drawer.branchLabel}</span>
            <span className="kv-value mono-code">{release.branch}</span>

            <span className="kv-label">{t.drawer.cutDateLabel}</span>
            <span className="kv-value">{guidance.cutDate}</span>

            <span className="kv-label">{t.drawer.ownersLabel}</span>
            <span className="kv-value">
              {release.releaseCaptain} · {release.qaLead}
            </span>
          </div>

          <div className="btn-row">
            <button
              type="button"
              className="soft-btn"
              onClick={() => handleCopy(release.branch, 'branch')}
            >
              {copiedKey === 'branch' ? <Check size={13} /> : <Copy size={13} />}
              <span>
                {copiedKey === 'branch' ? t.drawer.copied : t.drawer.copyBranch}
              </span>
            </button>

            <button
              type="button"
              className="soft-btn"
              onClick={() => handleCopy(guidance.cherryPickCmd, 'cp')}
            >
              {copiedKey === 'cp' ? <Check size={13} /> : <Copy size={13} />}
              <span>
                {copiedKey === 'cp' ? t.drawer.copied : t.drawer.copyCherryPick}
              </span>
            </button>
          </div>
        </section>

        {/* 2. Cross-Track Version Mapping */}
        <section className="drawer-card">
          <div className="drawer-card-title">
            <Link2 size={14} />
            <span>{t.drawer.mappingSection}</span>
          </div>

          {chain.upstream.length === 0 && chain.downstream.length === 0 ? (
            <div style={{ fontSize: 12.5, color: '#5f6368' }}>{t.drawer.noMappings}</div>
          ) : (
            <>
              {chain.upstream.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: '#5f6368' }}>
                    {t.drawer.upstreamLabel}
                  </span>
                  {chain.upstream.map((item) => {
                    const upTrack = TRACK_MAP[item.release.trackId];
                    return (
                      <div
                        key={item.release.id}
                        className="mapping-chip-row"
                        onClick={() => onSelectRelease(item.release.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 9,
                              height: 9,
                              borderRadius: '50%',
                              background: upTrack?.color,
                            }}
                          />
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>
                              {item.release.version}
                            </div>
                            <div style={{ fontSize: 11, color: '#5f6368' }}>
                              Publish {item.upRelease} <ArrowRight size={10} style={{ display: 'inline' }} /> Freeze {item.targetFreeze}
                            </div>
                          </div>
                        </div>
                        {renderBufferBadge(item.handoffDelta)}
                      </div>
                    );
                  })}
                </div>
              )}

              {chain.downstream.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: '#5f6368' }}>
                    {t.drawer.downstreamLabel}
                  </span>
                  {chain.downstream.map((item) => {
                    const downTrack = TRACK_MAP[item.release.trackId];
                    return (
                      <div
                        key={item.release.id}
                        className="mapping-chip-row"
                        onClick={() => onSelectRelease(item.release.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              width: 9,
                              height: 9,
                              borderRadius: '50%',
                              background: downTrack?.color,
                            }}
                          />
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>
                              {item.release.version}
                            </div>
                            <div style={{ fontSize: 11, color: '#5f6368' }}>
                              SDK {item.selfRelease} <ArrowRight size={10} style={{ display: 'inline' }} /> Freeze {item.hostFreeze}
                            </div>
                          </div>
                        </div>
                        {renderBufferBadge(item.handoffDelta)}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>

        {/* 3. PMO Delivery Health & Delay Attribution */}
        <section className="drawer-card">
          <div
            className="drawer-card-title"
            style={{ justifyContent: 'space-between' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Activity size={14} />
              <span>{t.drawer.healthSection}</span>
            </span>
            {release.metrics?.baselineLocked && (
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: '#137333',
                  background: '#e6f4ea',
                  padding: '2px 7px',
                  borderRadius: 999,
                  textTransform: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Lock size={10} />
                <span>{t.drawer.rbacLocked}</span>
              </span>
            )}
          </div>

          <div className="health-bars">
            <div className="health-bar-row">
              <div className="health-bar-labels">
                <span>{t.drawer.devReady}</span>
                <strong>
                  {release.metrics?.devReady ?? 0} / {committed} ({devPct}%)
                </strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${devPct}%`, backgroundColor: '#1a73e8' }}
                />
              </div>
            </div>

            <div className="health-bar-row">
              <div className="health-bar-labels">
                <span>{t.drawer.qaVerified}</span>
                <strong>
                  {release.metrics?.qaVerified ?? 0} / {committed} ({qaPct}%)
                </strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${qaPct}%`, backgroundColor: '#1e8e3e' }}
                />
              </div>
            </div>

            <div className="health-bar-labels" style={{ marginTop: 2 }}>
              <span style={{ color: '#5f6368' }}>{t.drawer.dorCompliance}</span>
              <strong style={{ color: '#137333' }}>
                {release.metrics?.dorCompliance ?? 0}%
              </strong>
            </div>
          </div>

          <div style={{ fontSize: 11.5, fontWeight: 600, color: '#5f6368', marginTop: 2 }}>
            {t.drawer.delayAttribution}
          </div>
          <div className="delay-pills-grid">
            <div className="delay-stat-box">
              <div className="delay-stat-num">
                {release.metrics?.delays?.devDelay ?? 0}
              </div>
              <div className="delay-stat-label">{t.drawer.devDelay}</div>
            </div>
            <div className="delay-stat-box">
              <div className="delay-stat-num" style={{ color: '#b06000' }}>
                {release.metrics?.delays?.qaBottleneck ?? 0}
              </div>
              <div className="delay-stat-label">{t.drawer.qaBottleneck}</div>
            </div>
            <div className="delay-stat-box">
              <div className="delay-stat-num" style={{ color: '#d93025' }}>
                {release.metrics?.delays?.dependencyBlocked ?? 0}
              </div>
              <div className="delay-stat-label">{t.drawer.depBlocked}</div>
            </div>
          </div>
        </section>

        {/* 4. Milestone Schedule List */}
        <section className="drawer-card">
          <div className="drawer-card-title">
            <span>{t.drawer.milestonesSection}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(release.segments || []).map((seg) => (
              <div
                key={seg.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 12.5,
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: '#f8fafd',
                }}
              >
                <span style={{ fontWeight: 500 }}>
                  {lang === 'zh' ? seg.nameZh : seg.nameEn}
                </span>
                <span className="mono-code">
                  {seg.start === seg.end
                    ? seg.start
                    : `${seg.start.slice(5)} ~ ${seg.end.slice(5)}`}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}
