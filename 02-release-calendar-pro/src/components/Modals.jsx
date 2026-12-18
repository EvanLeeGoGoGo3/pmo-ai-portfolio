import React, { useState, useMemo } from 'react';
import { X, Link2, ArrowRight, Eye } from 'lucide-react';
import {
  DEMO_TODAY_YMD,
  TRACKS,
  TRACK_MAP,
  buildStandardSegments,
} from '../data/mockReleases';
import {
  getGateDate,
  getReleaseBounds,
  getReleaseEndGateDate,
  resolveDeliveryChain,
} from '../utils/releaseLogic';

export function VersionMatrixModal({
  t,
  lang,
  releases,
  onClose,
  onFocusChain,
  onInspectRelease,
}) {
  const rows = useMemo(() => {
    const sorted = [...releases].sort((a, b) => {
      const ba = getReleaseBounds(a);
      const bb = getReleaseBounds(b);
      return ba.start.localeCompare(bb.start);
    });
    return sorted.map((rel) => {
      const track = TRACK_MAP[rel.trackId];
      const chain = resolveDeliveryChain(rel, releases);
      const gateDate =
        track?.role === 'host-app'
          ? getGateDate(rel, 'freeze') || getReleaseBounds(rel).start
          : getReleaseEndGateDate(rel, 'release') || getReleaseBounds(rel).end;
      return { rel, track, chain, gateDate };
    });
  }, [releases]);

  const renderDeltaBadge = (delta) => {
    if (delta < 0) {
      return <span className="buffer-badge conflict">{delta}d</span>;
    }
    if (delta === 0) {
      return <span className="buffer-badge tight">0d</span>;
    }
    return <span className="buffer-badge safe">+{delta}d</span>;
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{t.modals.matrixTitle}</h2>
            <p>{t.modals.matrixSubtitle}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <table className="matrix-table">
            <thead>
              <tr>
                <th>{t.modals.colTrain}</th>
                <th>{t.modals.colVersion}</th>
                <th>{t.modals.colPublish}</th>
                <th>{t.modals.colTargets}</th>
                <th>{t.modals.colBranch}</th>
                <th>{t.modals.colAction}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ rel, track, chain, gateDate }) => {
                const links =
                  track?.role === 'host-app' ? chain.upstream : chain.downstream;
                return (
                  <tr key={rel.id}>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontWeight: 500,
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: track?.color,
                          }}
                        />
                        {lang === 'zh' ? track?.nameZh : track?.nameEn}
                      </span>
                    </td>
                    <td>
                      <strong>{rel.version}</strong>
                    </td>
                    <td>
                      <span className="mono-code">{gateDate}</span>
                    </td>
                    <td>
                      {links.length === 0 ? (
                        <span style={{ color: '#80868b' }}>—</span>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {links.map((item) => (
                            <span
                              key={item.release.id}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: '#f8fafd',
                                border: '1px solid #e8eaed',
                                borderRadius: 999,
                                padding: '2px 8px',
                                fontSize: 11.5,
                              }}
                            >
                              {track?.role === 'host-app' ? (
                                <>
                                  <span>{item.release.version}</span>
                                  <ArrowRight size={10} />
                                </>
                              ) : (
                                <>
                                  <ArrowRight size={10} />
                                  <span>{item.release.version}</span>
                                </>
                              )}
                              {renderDeltaBadge(item.handoffDelta)}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="mono-code">{rel.branch}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="soft-btn"
                          onClick={() => {
                            onFocusChain(rel);
                            onClose();
                          }}
                        >
                          <Link2 size={12} />
                          <span>{t.modals.focusBtn}</span>
                        </button>
                        <button
                          type="button"
                          className="soft-btn"
                          onClick={() => {
                            onInspectRelease(rel);
                            onClose();
                          }}
                        >
                          <Eye size={12} />
                          <span>{t.modals.inspectBtn}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function suggestNextVersion(trackId, releases) {
  const track = TRACK_MAP[trackId];
  const existing = releases.filter((r) => r.trackId === trackId);
  if (trackId === 'prism-engine') {
    const nums = existing
      .map((r) => parseInt(r.version.replace(/\D/g, ''), 10))
      .filter((n) => !Number.isNaN(n));
    const maxNum = nums.length ? Math.max(...nums) : 2440;
    return `${track.defaultPrefix}${maxNum + 10}`;
  }
  const semvers = existing
    .map((r) => {
      const m = r.version.match(/(\d+)\.(\d+)\.(\d+)/);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
    })
    .filter(Boolean);
  if (semvers.length === 0) return `${track.defaultPrefix}1.0.0`;
  semvers.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const last = semvers[semvers.length - 1];
  return `${track.defaultPrefix}${last[0]}.${last[1] + 1}.0`;
}

export function CreateReleaseModal({
  t,
  lang,
  releases,
  onClose,
  onCreate,
}) {
  const [trackId, setTrackId] = useState('orbit-ai');
  const [version, setVersion] = useState(() => suggestNextVersion('orbit-ai', releases));
  const [kickoffDate, setKickoffDate] = useState(DEMO_TODAY_YMD);
  const [captain, setCaptain] = useState('Mingyang Li');
  const [qaLead, setQaLead] = useState('Daniel Park');
  const [targetHostIds, setTargetHostIds] = useState([]);

  const selectedTrack = TRACK_MAP[trackId];
  const hostReleases = useMemo(
    () => releases.filter((r) => TRACK_MAP[r.trackId]?.role === 'host-app'),
    [releases],
  );

  const previewSegments = useMemo(
    () => buildStandardSegments(trackId, kickoffDate),
    [trackId, kickoffDate],
  );

  const handleTrackChange = (nextTrackId) => {
    setTrackId(nextTrackId);
    setVersion(suggestNextVersion(nextTrackId, releases));
    setTargetHostIds([]);
  };

  const toggleHostTarget = (hostId) => {
    setTargetHostIds((prev) =>
      prev.includes(hostId) ? prev.filter((id) => id !== hostId) : [...prev, hostId],
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanVersion = version.trim();
    if (!cleanVersion || !kickoffDate) return;
    const freezeSeg = previewSegments.find((s) => s.phase === 'freeze');
    const slug = cleanVersion.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');

    const newRelease = {
      id: `${slug}-${Date.now()}`,
      trackId,
      version: cleanVersion,
      branch: `release/${slug}`,
      branchCutDate: freezeSeg ? freezeSeg.start : kickoffDate,
      baseCommit: 'pending-cut',
      releaseCaptain: captain.trim() || 'PMO Owner',
      qaLead: qaLead.trim() || 'QA PoC',
      upstreamIds: [],
      targetHostIds: selectedTrack?.role === 'host-app' ? [] : targetHostIds,
      metrics: {
        committed: 24,
        devReady: 8,
        qaVerified: 0,
        dorCompliance: 96,
        baselineLocked: false,
        delays: { devDelay: 0, qaBottleneck: 0, dependencyBlocked: 0 },
      },
      segments: previewSegments,
    };

    onCreate(newRelease);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card narrow" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{t.modals.createTitle}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field">
                <label>{t.modals.trackLabel}</label>
                <select
                  className="form-input"
                  value={trackId}
                  onChange={(e) => handleTrackChange(e.target.value)}
                >
                  {TRACKS.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {lang === 'zh' ? tr.nameZh : tr.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>{t.modals.versionLabel}</label>
                <input
                  type="text"
                  className="form-input"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label>{t.modals.kickoffLabel}</label>
                <input
                  type="date"
                  className="form-input"
                  value={kickoffDate}
                  onChange={(e) => setKickoffDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label>{t.modals.captainLabel}</label>
                <input
                  type="text"
                  className="form-input"
                  value={captain}
                  onChange={(e) => setCaptain(e.target.value)}
                />
              </div>

              <div className="form-field full">
                <label>{t.modals.qaLabel}</label>
                <input
                  type="text"
                  className="form-input"
                  value={qaLead}
                  onChange={(e) => setQaLead(e.target.value)}
                />
              </div>

              {selectedTrack?.role !== 'host-app' && (
                <div className="form-field full">
                  <label>{t.modals.targetHostsLabel}</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {hostReleases.map((host) => {
                      const active = targetHostIds.includes(host.id);
                      return (
                        <button
                          type="button"
                          key={host.id}
                          className={`soft-btn ${active ? 'primary' : ''}`}
                          onClick={() => toggleHostTarget(host.id)}
                        >
                          {host.version}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="form-field full">
                <label>{t.modals.previewLabel}</label>
                <div
                  style={{
                    border: '1px solid #e8eaed',
                    borderRadius: 10,
                    padding: 10,
                    background: '#fbfcfe',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  {previewSegments.map((seg) => (
                    <div
                      key={seg.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                      }}
                    >
                      <span>{lang === 'zh' ? seg.nameZh : seg.nameEn}</span>
                      <span className="mono-code">
                        {seg.start} ~ {seg.end}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="soft-btn" onClick={onClose}>
              {t.modals.cancel}
            </button>
            <button type="submit" className="soft-btn primary">
              {t.modals.createConfirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function GuideModal({ t, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{t.modals.guideTitle}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="guide-grid">
            {t.modals.guideCards.map((card) => (
              <div key={card.title} className="guide-card">
                <h4>{card.title}</h4>
                <p>{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
