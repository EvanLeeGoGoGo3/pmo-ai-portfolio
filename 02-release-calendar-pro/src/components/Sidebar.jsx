import React from 'react';
import {
  Plus,
  Check,
  AlertTriangle,
  ShieldCheck,
  Link2,
  RotateCcw,
  Lock,
  PanelLeftClose,
} from 'lucide-react';
import { TRACKS } from '../data/mockReleases';

export default function Sidebar({
  t,
  lang,
  allReleases,
  selectedTrackIds,
  onToggleTrack,
  onQuickTrackPreset,
  showFreezeWindows,
  onToggleFreezeWindows,
  onlyAtRisk,
  onToggleOnlyAtRisk,
  chainFocusRelease,
  chainSize,
  onClearChainFocus,
  risks,
  onSelectRisk,
  onOpenCreate,
  onResetDemo,
  onCollapseSidebar,
}) {
  const countsByTrack = {};
  for (const rel of allReleases) {
    countsByTrack[rel.trackId] = (countsByTrack[rel.trackId] || 0) + 1;
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-top-row">
        <button type="button" className="create-fab" onClick={onOpenCreate}>
          <span className="create-fab-icon">
            <Plus size={18} />
          </span>
          <span>{t.createRelease}</span>
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onCollapseSidebar}
          aria-label={t.collapseSidebar}
          title={t.collapseSidebar}
        >
          <PanelLeftClose size={18} />
        </button>
      </div>

      {chainFocusRelease && (
        <div className="chain-focus-banner">
          <h4>
            <Link2 size={14} />
            <span>{t.chainFocusTitle}</span>
          </h4>
          <p>{t.chainFocusDesc(chainFocusRelease.version, chainSize)}</p>
          <button type="button" className="clear-focus-btn" onClick={onClearChainFocus}>
            {t.clearFocus}
          </button>
        </div>
      )}

      <section className="sidebar-card">
        <div className="sidebar-card-header">
          <span className="sidebar-section-title">{t.releaseTrains}</span>
          <div className="mini-chips">
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() => onQuickTrackPreset('all')}
            >
              {t.selectAll}
            </button>
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() => onQuickTrackPreset('apps')}
            >
              {t.appsOnly}
            </button>
            <button
              type="button"
              className="mini-chip-btn"
              onClick={() => onQuickTrackPreset('sdks')}
            >
              {t.sdksOnly}
            </button>
          </div>
        </div>

        <div className="track-list">
          {TRACKS.map((track) => {
            const checked = selectedTrackIds.includes(track.id);
            return (
              <div
                key={track.id}
                className="track-item"
                role="button"
                tabIndex={0}
                onClick={() => onToggleTrack(track.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleTrack(track.id);
                  }
                }}
              >
                <div className="track-item-left">
                  <span
                    className="track-checkbox"
                    style={{
                      borderColor: track.color,
                      backgroundColor: checked ? track.color : '#ffffff',
                      color: '#ffffff',
                    }}
                  >
                    {checked && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className="track-name">
                    {lang === 'zh' ? track.nameZh : track.nameEn}
                  </span>
                </div>
                <span className="track-count">{countsByTrack[track.id] || 0}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="sidebar-card">
        <span className="sidebar-section-title">{t.guardrails}</span>

        <label className="toggle-row" onClick={onToggleFreezeWindows}>
          <span>{t.showFreezeWindows}</span>
          <span className={`switch-track ${showFreezeWindows ? 'on' : ''}`}>
            <span className="switch-thumb" />
          </span>
        </label>

        <label className="toggle-row" onClick={onToggleOnlyAtRisk}>
          <span>{t.onlyAtRisk}</span>
          <span className={`switch-track ${onlyAtRisk ? 'on' : ''}`}>
            <span className="switch-thumb" />
          </span>
        </label>
      </section>

      <section className="sidebar-card">
        <div className="sidebar-card-header">
          <span className="sidebar-section-title">{t.riskRadarTitle}</span>
          <span className="track-count">{risks.length}</span>
        </div>

        {risks.length === 0 ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12.5,
              color: '#137333',
              background: '#e6f4ea',
              padding: '9px 10px',
              borderRadius: 8,
            }}
          >
            <ShieldCheck size={16} style={{ flexShrink: 0 }} />
            <span>{t.riskRadarEmpty}</span>
          </div>
        ) : (
          <div className="risk-card-list">
            {risks.map((risk) => (
              <button
                type="button"
                key={risk.id}
                className={`risk-item-card ${risk.severity}`}
                onClick={() => onSelectRisk(risk)}
              >
                <div className="risk-item-title">
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{lang === 'zh' ? risk.titleZh : risk.titleEn}</span>
                </div>
                <div className="risk-item-advice">
                  {lang === 'zh' ? risk.adviceZh : risk.adviceEn}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="sidebar-footer">
        <div className="nda-badge">
          <Lock size={13} />
          <span>{t.ndaSafeBadge}</span>
        </div>
        <button type="button" className="reset-demo-btn" onClick={onResetDemo}>
          <RotateCcw size={13} />
          <span>{t.resetDemo}</span>
        </button>
      </div>
    </aside>
  );
}
