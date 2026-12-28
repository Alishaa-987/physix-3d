import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import {
  type TorricelliConfig,
  computeTorricelli,
} from '../physics/torricelliPhysics';
import {
  type TorricelliCameraPreset,
  type TorricelliProjectedLabel,
  TorricelliSceneController,
} from '../three/buildTorricelliScene';
import { type ExperimentId, ExperimentSwitcher } from './ExperimentSwitcher';

const DEFAULT_CONFIG: TorricelliConfig = {
  h1M: 2.8,
  h2M: 1.0,
  fluidDensityKgM3: 1000,
};

interface TorricelliLabProps {
  onSwitchExperiment: (id: ExperimentId) => void;
}

export const TorricelliLab: React.FC<TorricelliLabProps> = ({ onSwitchExperiment }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<TorricelliSceneController | null>(null);

  const [config, setConfig] = useState<TorricelliConfig>(DEFAULT_CONFIG);
  const [playing, setPlaying] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [showSymmetricArc, setShowSymmetricArc] = useState(false);
  const [activeCam, setActiveCam] = useState<TorricelliCameraPreset>('textbook');
  const [mobileOpen, setMobileOpen] = useState(true);
  const [showDerivation, setShowDerivation] = useState(false);
  const [labels, setLabels] = useState<TorricelliProjectedLabel[]>([]);
  const [promptIdx, setPromptIdx] = useState(0);

  const res = useMemo(() => computeTorricelli(config), [config]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new TorricelliSceneController(
      el,
      config,
      { playing, showLabels, showVectors, showSymmetricArc },
      setLabels,
    );
    ctrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      ctrlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    ctrlRef.current?.update(config, { playing, showLabels, showVectors, showSymmetricArc });
  }, [config, playing, showLabels, showVectors, showSymmetricArc]);

  const handleCam = (id: TorricelliCameraPreset) => {
    setActiveCam(id);
    ctrlRef.current?.setCameraPreset(id);
  };

  const prompts = [
    {
      title: 'Predict → Test → Verify (1/3)',
      prompt: `Place the hole exactly halfway down (h₂ ≈ ${(config.h1M / 2).toFixed(2)} m). Watch range R hit its maximum!`,
      done: res.isMaxRange,
      verifiedText: `Verified! At h₂ = h₁/2, horizontal range R reaches maximum = h₁ (${res.maxPossibleRangeM.toFixed(2)} m)!`,
    },
    {
      title: 'Predict → Test → Verify (2/3)',
      prompt: 'Turn on "Symmetric Hole Arc" below and see a second hole at height (h₁ − h₂) hit the exact same spot!',
      done: showSymmetricArc,
      verifiedText: 'Verified! Because R = 2√(h₂(h₁ − h₂)), swapping h₂ and (h₁ − h₂) produces the exact same range.',
    },
    {
      title: 'Predict → Test → Verify (3/3)',
      prompt: 'Raise Top Water Level (h₁) above 3.2 m and watch efflux speed v₂ increase by √(2g(h₁ − h₂)).',
      done: config.h1M >= 3.2,
      verifiedText: 'Verified! Deeper water above the orifice builds higher head and shoots fluid faster horizontally.',
    },
  ];
  const activePrompt = prompts[promptIdx % prompts.length];

  return (
    <div className="app-shell">
      <div className="viewport" ref={mountRef}>
        <div className="top-bar">
          <div className="brand-card">
            <div className="brand-eyebrow">
              PCTB Class 11 Physics · Section 5.12
            </div>
            <h1 className="brand-title">Torricelli&apos;s Theorem — Efflux Speed</h1>
            <div className="brand-sub">
              v₂ = √(2g(h₁ − h₂)) = {res.effluxSpeedMs.toFixed(2)} m/s · Range R = {res.rangeRM.toFixed(2)} m
            </div>
          </div>

          <div className="top-actions">
            <ExperimentSwitcher active="torricelli" onChange={onSwitchExperiment} />
            <button
              type="button"
              className={`icon-pill ${playing ? 'active' : ''}`}
              onClick={() => setPlaying((p) => !p)}
              title={playing ? 'Pause jet' : 'Play jet'}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              <span className="hide-sm">{playing ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              className={`icon-pill ${showLabels ? 'active' : ''}`}
              onClick={() => setShowLabels((v) => !v)}
              title="Toggle textbook labels"
            >
              <Tag size={15} />
              <span className="hide-sm">Labels</span>
            </button>
            <button
              type="button"
              className="icon-pill"
              onClick={() => setShowDerivation(true)}
              title="Exact PTB Derivation"
            >
              <BookOpen size={15} />
              <span className="hide-sm">Derivation</span>
            </button>
          </div>
        </div>

        {/* Minimal textbook symbol labels */}
        <div className="callout-layer">
          {labels
            .filter((l) => l.visible)
            .map((l) => (
              <div
                key={l.id}
                className={`book-label ${l.tone ?? 'default'}`}
                style={{ left: `${l.x}px`, top: `${l.y}px` }}
              >
                {l.label}
              </div>
            ))}
        </div>

        {/* Live Color-Coded Formula HUD */}
        <div className="formula-hud">
          <div className="formula-hud-eyebrow">Live Torricelli Equation (P₁ = P₂ = P₀, v₁ ≈ 0)</div>
          <div className="formula-line">
            <span className="f-chip f-force">v₂ = {res.effluxSpeedMs.toFixed(2)} m/s</span>
            <span>= √(2 · 9.8 ·</span>
            <span className="f-chip f-ext">{res.depthHM.toFixed(2)} m</span>
            <span>)</span>
          </div>
          <div className="formula-line" style={{ marginTop: 4, fontSize: 12.5 }}>
            <span>Range: R = 2√(h₂ · h) =</span>
            <span className="f-chip f-energy">{res.rangeRM.toFixed(2)} m</span>
            {res.isMaxRange && <span className="badge-ok">MAX!</span>}
          </div>
        </div>

        <div className="camera-bar">
          {(
            [
              ['textbook', 'Book View'],
              ['orifice', 'Orifice v₂'],
              ['range', 'Range R'],
              ['angle', '3D Angle'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`cam-btn ${activeCam === id ? 'active' : ''}`}
              onClick={() => handleCam(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Right Control Inspector / Mobile Drawer */}
      <aside className={`side-panel ${mobileOpen ? '' : 'collapsed'}`}>
        <button
          type="button"
          className="mobile-drawer-toggle"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          {mobileOpen ? 'Hide Controls' : 'Open Torricelli Controls'}
        </button>

        <div className="panel-body">
          {/* Predict → Test → Verify */}
          <div className={`predict-card ${activePrompt.done ? 'verified' : ''}`}>
            <div className="predict-head">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                {activePrompt.done ? <CheckCircle2 size={13} /> : <Lightbulb size={13} />}
                {activePrompt.done ? 'Verified!' : activePrompt.title}
              </span>
              <button
                type="button"
                className="predict-step-btn"
                onClick={() => setPromptIdx((i) => (i + 1) % prompts.length)}
              >
                Next →
              </button>
            </div>
            <p className="predict-text">
              {activePrompt.done ? activePrompt.verifiedText : activePrompt.prompt}
            </p>
          </div>

          <div className="card">
            <div className="card-title">
              <span>Live Efflux Readout</span>
              <span className="mono">t = {res.flightTimeS.toFixed(2)} s</span>
            </div>
            <div className="readout-grid">
              <div className="readout-box">
                <div className="readout-label">Efflux Speed (v₂)</div>
                <div className="readout-val bad">{res.effluxSpeedMs.toFixed(2)} m/s</div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Head (h₁ − h₂)</div>
                <div className="readout-val" style={{ color: '#5B1A03' }}>
                  {res.depthHM.toFixed(2)} m
                </div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Range (R)</div>
                <div className="readout-val good">{res.rangeRM.toFixed(2)} m</div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Max Range (h₁)</div>
                <div className="readout-val accent">{res.maxPossibleRangeM.toFixed(2)} m</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <SlidersHorizontal size={12} /> Tank Heights
              </span>
              <button
                type="button"
                onClick={() => setConfig(DEFAULT_CONFIG)}
                style={{
                  border: '1px solid var(--border-strong)',
                  background: '#faf7f0',
                  borderRadius: 6,
                  padding: '2px 7px',
                  fontSize: '10px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <RotateCcw size={10} /> Reset
              </button>
            </div>

            <div className="field">
              <div className="field-head">
                <span style={{ color: '#7c3512' }}>Top Water Level (h₁)</span>
                <span className="mono">{config.h1M.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min={1.4}
                max={3.5}
                step={0.05}
                value={config.h1M}
                onChange={(e) => {
                  const nextH1 = parseFloat(e.target.value);
                  setConfig((p) => ({
                    ...p,
                    h1M: nextH1,
                    h2M: Math.min(p.h2M, nextH1 - 0.25),
                  }));
                }}
              />
            </div>

            <div className="field">
              <div className="field-head">
                <span style={{ color: '#5B1A03' }}>Orifice Height (h₂)</span>
                <span className="mono">{config.h2M.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={Math.max(0.3, config.h1M - 0.25)}
                step={0.05}
                value={config.h2M}
                onChange={(e) => setConfig((p) => ({ ...p, h2M: parseFloat(e.target.value) }))}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span>Textbook Overlays</span>
            </div>
            <label className="toggle-line">
              <span>Dimension Lines &amp; v₂ Arrow</span>
              <input
                type="checkbox"
                checked={showVectors}
                onChange={(e) => setShowVectors(e.target.checked)}
              />
            </label>
            <label className="toggle-line">
              <span>Symmetric Hole Arc (h₁ − h₂)</span>
              <input
                type="checkbox"
                checked={showSymmetricArc}
                onChange={(e) => setShowSymmetricArc(e.target.checked)}
              />
            </label>
          </div>
        </div>
      </aside>

      {showDerivation && (
        <div className="modal-backdrop" onClick={() => setShowDerivation(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Torricelli&apos;s Theorem — Derivation</h2>
              <button type="button" className="icon-pill" onClick={() => setShowDerivation(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.55, marginTop: 0 }}>
              Apply Bernoulli&apos;s Equation between the open top surface (1) and the small
              orifice (2):
            </p>
            <div className="formula-box">
              P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂
            </div>
            <div className="formula-box">
              Both open to air: <strong>P₁ = P₂ = P₀</strong> &nbsp;and wide tank: <strong>v₁ ≈ 0</strong>
            </div>
            <div className="formula-box" style={{ background: '#fcf6e8' }}>
              <strong>v₂ = √(2g(h₁ − h₂)) = √(2gh)</strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
