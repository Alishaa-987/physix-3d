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
  VENTURI_FLUIDS,
  type VenturiConfig,
  type VenturiFluidId,
  computeVenturi,
} from '../physics/venturiPhysics';
import {
  type VenturiCameraPreset,
  type VenturiProjectedLabel,
  VenturiSceneController,
} from '../three/buildVenturiScene';
import { type ExperimentId, ExperimentSwitcher } from './ExperimentSwitcher';

const DEFAULT_CONFIG: VenturiConfig = {
  fluidId: 'water',
  r1Cm: 5.0,
  r2Cm: 2.6,
  v1Ms: 1.2,
  p1KPa: 110,
};

interface VenturiLabProps {
  onSwitchExperiment: (id: ExperimentId) => void;
}

export const VenturiLab: React.FC<VenturiLabProps> = ({ onSwitchExperiment }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<VenturiSceneController | null>(null);

  const [config, setConfig] = useState<VenturiConfig>(DEFAULT_CONFIG);
  const [playing, setPlaying] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [activeCam, setActiveCam] = useState<VenturiCameraPreset>('textbook');
  const [mobileOpen, setMobileOpen] = useState(true);
  const [showDerivation, setShowDerivation] = useState(false);
  const [labels, setLabels] = useState<VenturiProjectedLabel[]>([]);
  const [promptIdx, setPromptIdx] = useState(0);

  const res = useMemo(() => computeVenturi(config), [config]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new VenturiSceneController(
      el,
      config,
      { playing, showLabels, showVectors },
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
    ctrlRef.current?.update(config, { playing, showLabels, showVectors });
  }, [config, playing, showLabels, showVectors]);

  const handleCam = (id: VenturiCameraPreset) => {
    setActiveCam(id);
    ctrlRef.current?.setCameraPreset(id);
  };

  const prompts = [
    {
      title: 'Predict → Test → Verify (1/3)',
      prompt: 'Double Fluid Speed (v₁) from 1.2 to 2.4 m/s. Watch Δh and ΔP quadruple (ΔP ∝ v₁²)!',
      done: config.v1Ms >= 2.4,
      verifiedText: 'Verified! Because P₁ − P₂ = ½ρ(v₂² − v₁²), doubling speed multiplies Δh by 4×!',
    },
    {
      title: 'Predict → Test → Verify (2/3)',
      prompt: 'Narrow the Throat Radius (r₂) below 2.1 cm. Watch the throat manometer column plunge sharply!',
      done: config.r2Cm <= 2.1,
      verifiedText: 'Verified! A smaller throat area forces faster flow (v₂ = v₁·A₁/A₂), dropping static pressure P₂.',
    },
    {
      title: 'Predict → Test → Verify (3/3)',
      prompt: 'Switch fluid to Glycerine (1260 kg/m³) or Oil (850 kg/m³) and check how ΔP = ρgΔh responds.',
      done: config.fluidId !== 'water',
      verifiedText: 'Verified! Higher density scales ΔP proportionally while Δh depends purely on (v₂²−v₁²)/(2g)!',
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
            <h1 className="brand-title">Venturi Relation — Flow Meter 3D</h1>
            <div className="brand-sub">
              Wide (A₁) → Throat (A₂) → Wide · Q = {res.flowRateLs.toFixed(1)} L/s · Δh ={' '}
              {res.deltaHCm.toFixed(1)} cm
            </div>
          </div>

          <div className="top-actions">
            <ExperimentSwitcher active="venturi" onChange={onSwitchExperiment} />
            <button
              type="button"
              className={`icon-pill ${playing ? 'active' : ''}`}
              onClick={() => setPlaying((p) => !p)}
              title={playing ? 'Pause flow' : 'Play flow'}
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
              title="Venturi Relation Derivation"
            >
              <BookOpen size={15} />
              <span className="hide-sm">Derivation</span>
            </button>
          </div>
        </div>

        {res.lowPressureWarning && (
          <div className="snap-banner">
            <span>
              Throat pressure near vacuum (P₂ = {res.p2KPa.toFixed(1)} kPa) — lower v₁ or widen r₂!
            </span>
          </div>
        )}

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
          <div className="formula-hud-eyebrow">Live Venturi Relation (Horizontal Pipe: h₁ = h₂)</div>
          <div className="formula-line">
            <span>P₁ − P₂ = ½ρ(v₂² − v₁²) =</span>
            <span className="f-chip f-energy">{res.deltaPKPa.toFixed(2)} kPa</span>
          </div>
          <div className="formula-line" style={{ marginTop: 4, fontSize: 12.5 }}>
            <span className="f-chip f-ext">v₁ = {res.v1Ms.toFixed(1)}</span>
            <span className="f-chip f-force">v₂ = {res.v2Ms.toFixed(1)} m/s</span>
            <span>· ΔP = ρg</span>
            <span className="f-chip f-energy">Δh = {res.deltaHCm.toFixed(1)} cm</span>
          </div>
        </div>

        <div className="camera-bar">
          {(
            [
              ['textbook', 'Book View'],
              ['throat', 'Throat A₂'],
              ['manometers', 'Manometers'],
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
          {mobileOpen ? 'Hide Controls' : 'Open Venturi Controls'}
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
              <span>Live Manometer Readout</span>
              <span className="mono">A₁/A₂ = {res.areaRatio.toFixed(2)}×</span>
            </div>
            <div className="readout-grid">
              <div className="readout-box">
                <div className="readout-label">Wide Speed (v₁)</div>
                <div className="readout-val" style={{ color: '#5B1A03' }}>
                  {res.v1Ms.toFixed(2)} m/s
                </div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Throat Speed (v₂)</div>
                <div className="readout-val bad">{res.v2Ms.toFixed(2)} m/s</div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Pressure Drop (ΔP)</div>
                <div className="readout-val good">{res.deltaPKPa.toFixed(2)} kPa</div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Column Drop (Δh)</div>
                <div className="readout-val accent">{res.deltaHCm.toFixed(1)} cm</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <SlidersHorizontal size={12} /> Flow &amp; Throat Controls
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
                <span style={{ color: '#5B1A03' }}>Fluid Speed (v₁)</span>
                <span className="mono">{config.v1Ms.toFixed(2)} m/s</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={3.2}
                step={0.1}
                value={config.v1Ms}
                onChange={(e) => setConfig((p) => ({ ...p, v1Ms: parseFloat(e.target.value) }))}
              />
            </div>

            <div className="field">
              <div className="field-head">
                <span style={{ color: '#9e1c1c' }}>Throat Radius (r₂)</span>
                <span className="mono">{config.r2Cm.toFixed(1)} cm</span>
              </div>
              <input
                type="range"
                min={1.8}
                max={4.3}
                step={0.1}
                value={config.r2Cm}
                onChange={(e) => setConfig((p) => ({ ...p, r2Cm: parseFloat(e.target.value) }))}
              />
            </div>

            <div className="field">
              <div className="field-head">
                <span>Inlet Pressure (P₁)</span>
                <span className="mono">{config.p1KPa.toFixed(0)} kPa</span>
              </div>
              <input
                type="range"
                min={50}
                max={170}
                step={5}
                value={config.p1KPa}
                onChange={(e) => setConfig((p) => ({ ...p, p1KPa: parseFloat(e.target.value) }))}
              />
            </div>

            <div className="mat-pills" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 6 }}>
              {(Object.keys(VENTURI_FLUIDS) as VenturiFluidId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`mat-pill ${config.fluidId === id ? 'active' : ''}`}
                  onClick={() => setConfig((p) => ({ ...p, fluidId: id }))}
                >
                  {VENTURI_FLUIDS[id].name}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span>Overlays</span>
            </div>
            <label className="toggle-line">
              <span>Velocity Arrows (v₁, v₂)</span>
              <input
                type="checkbox"
                checked={showVectors}
                onChange={(e) => setShowVectors(e.target.checked)}
              />
            </label>
          </div>
        </div>
      </aside>

      {showDerivation && (
        <div className="modal-backdrop" onClick={() => setShowDerivation(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Venturi Relation (Horizontal Pipe)</h2>
              <button type="button" className="icon-pill" onClick={() => setShowDerivation(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.55, marginTop: 0 }}>
              In a horizontal Venturi meter, both the wide section and narrow throat lie at the
              same height (<strong>h₁ = h₂</strong>), so gravitational terms cancel out of
              Bernoulli&apos;s equation:
            </p>
            <div className="formula-box">
              <strong>P₁ + ½ρv₁² = P₂ + ½ρv₂²</strong>
            </div>
            <div className="formula-box" style={{ background: '#fcf6e8' }}>
              <strong>P₁ − P₂ = ½ρ(v₂² − v₁²)</strong>
            </div>
            <div className="formula-box">
              Manometer Column Difference: <strong>ΔP = ρ g Δh</strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
