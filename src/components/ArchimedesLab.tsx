import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  RotateCcw,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import {
  ARCHIMEDES_FLUIDS,
  type ArchimedesConfig,
  computeArchimedes,
} from '../physics/archimedesPhysics';
import {
  type ArchimedesCameraPreset,
  type ArchimedesProjectedLabel,
  ArchimedesSceneController,
} from '../three/buildArchimedesScene';
import { type ExperimentId, ExperimentSwitcher } from './ExperimentSwitcher';

const DEFAULT_CONFIG: ArchimedesConfig = {
  objectDensityKgM3: 650,
  fluidDensityKgM3: 1000,
  objectVolumeLiters: 1.0,
};

interface ArchimedesLabProps {
  onSwitchExperiment: (id: ExperimentId) => void;
}

export const ArchimedesLab: React.FC<ArchimedesLabProps> = ({ onSwitchExperiment }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<ArchimedesSceneController | null>(null);

  const [config, setConfig] = useState<ArchimedesConfig>(DEFAULT_CONFIG);
  const [showLabels, setShowLabels] = useState(true);
  const [showVectors, setShowVectors] = useState(true);
  const [activeCam, setActiveCam] = useState<ArchimedesCameraPreset>('textbook');
  const [mobileOpen, setMobileOpen] = useState(true);
  const [showDerivation, setShowDerivation] = useState(false);
  const [labels, setLabels] = useState<ArchimedesProjectedLabel[]>([]);
  const [promptIdx, setPromptIdx] = useState(0);

  const res = useMemo(() => computeArchimedes(config), [config]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new ArchimedesSceneController(
      el,
      config,
      { showLabels, showVectors },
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
    ctrlRef.current?.update(config, { showLabels, showVectors });
  }, [config, showLabels, showVectors]);

  const handleCam = (id: ArchimedesCameraPreset) => {
    setActiveCam(id);
    ctrlRef.current?.setCameraPreset(id);
  };

  const prompts = [
    {
      title: 'Predict → Test → Verify (1/3)',
      prompt: 'Raise Object Density above Fluid Density (e.g., 1400 kg/m³). Watch W exceed Fᵦ and the block sink!',
      done: res.state === 'sinks',
      verifiedText: 'Verified! When ρₒᵦⱼ > ρfₗᵤᵢd, W > Fᵦ, so the object sinks and displaces its full volume.',
    },
    {
      title: 'Predict → Test → Verify (2/3)',
      prompt: 'Set Object Density near 1150 kg/m³, then switch Fluid to Brine (1250). Watch it float back up!',
      done: res.state === 'floats' && config.fluidDensityKgM3 >= 1200,
      verifiedText: 'Verified! Denser fluid increases Fᵦ = ρfₗᵤᵢd · V · g, allowing heavier objects to float.',
    },
    {
      title: 'Predict → Test → Verify (3/3)',
      prompt: 'Match Object Density to Fluid Density (≈1000 kg/m³). See neutral buoyancy where W = Fᵦ!',
      done: res.state === 'neutral',
      verifiedText: 'Verified! At ρₒᵦⱼ = ρfₗᵤᵢd, Fᵦ exactly equals W at 100% submersion.',
    },
  ];
  const activePrompt = prompts[promptIdx % prompts.length];

  const statusLabel =
    res.state === 'floats' ? 'FLOATS' : res.state === 'neutral' ? 'NEUTRAL' : 'SINKS';
  const statusClass =
    res.state === 'floats' ? 'badge-ok' : res.state === 'neutral' ? 'badge-tilt' : 'badge-warn';

  return (
    <div className="app-shell">
      <div className="viewport" ref={mountRef}>
        <div className="top-bar">
          <div className="brand-card">
            <div className="brand-eyebrow">
              PCTB Class 11 Physics · Fluid Mechanics
            </div>
            <h1 className="brand-title">Archimedes&apos; Principle of Floatation</h1>
            <div className="brand-sub">
              {res.materialLabel} · Submerged: {(res.submergedFraction * 100).toFixed(0)}% · Scale:{' '}
              {res.displacedMassGrams.toFixed(0)} g
            </div>
          </div>

          <div className="top-actions">
            <ExperimentSwitcher active="archimedes" onChange={onSwitchExperiment} />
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
              title="Archimedes' Principle Theory"
            >
              <BookOpen size={15} />
              <span className="hide-sm">Theory</span>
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
          <div className="formula-hud-eyebrow" style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
            <span>Live Buoyancy Equation</span>
            <span className={statusClass}>{statusLabel}</span>
          </div>
          <div className="formula-line">
            <span className="f-chip f-energy">F<sub>b</sub> = {res.buoyantForceN.toFixed(2)} N</span>
            <span>=</span>
            <span className="f-chip f-ext">{config.fluidDensityKgM3} kg/m³</span>
            <span>·</span>
            <span className="f-chip f-mat">{res.displacedVolumeLiters.toFixed(2)} L</span>
            <span>· 9.8</span>
          </div>
          <div className="formula-line" style={{ marginTop: 4, fontSize: 12.5 }}>
            <span>Compare:</span>
            <span className="f-chip f-force">W = {res.weightN.toFixed(2)} N</span>
            <span>{res.state === 'sinks' ? '>' : '='}</span>
            <span className="f-chip f-energy">F<sub>b</sub> = {res.buoyantForceN.toFixed(2)} N</span>
          </div>
        </div>

        <div className="camera-bar">
          {(
            [
              ['textbook', 'Book View'],
              ['object', 'Eureka Tank'],
              ['scale', 'Digital Scale'],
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
          {mobileOpen ? 'Hide Controls' : 'Open Archimedes Controls'}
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

          {/* W vs F_b Comparison Card */}
          <div className="card">
            <div className="card-title">
              <span>Force Balance (W vs F<sub>b</sub>)</span>
              <span className={statusClass}>{statusLabel}</span>
            </div>
            <div className="readout-grid">
              <div className="readout-box">
                <div className="readout-label">Weight (W)</div>
                <div className="readout-val bad">{res.weightN.toFixed(2)} N</div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Buoyancy (F<sub>b</sub>)</div>
                <div className="readout-val good">{res.buoyantForceN.toFixed(2)} N</div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Displaced Fluid</div>
                <div className="readout-val" style={{ color: '#5B1A03' }}>
                  {res.displacedMassGrams.toFixed(0)} g
                </div>
              </div>
              <div className="readout-box">
                <div className="readout-label">Apparent Weight</div>
                <div className="readout-val accent">{res.apparentWeightN.toFixed(2)} N</div>
              </div>
            </div>
          </div>

          {/* Sliders */}
          <div className="card">
            <div className="card-title">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <SlidersHorizontal size={12} /> Density Controls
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
                <span style={{ color: '#9e1c1c' }}>Object Density (ρ<sub>obj</sub>)</span>
                <span className="mono">{config.objectDensityKgM3} kg/m³</span>
              </div>
              <input
                type="range"
                min={200}
                max={3000}
                step={25}
                value={config.objectDensityKgM3}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, objectDensityKgM3: parseFloat(e.target.value) }))
                }
              />
            </div>

            <div className="field">
              <div className="field-head">
                <span style={{ color: '#5B1A03' }}>Fluid Density (ρ<sub>fluid</sub>)</span>
                <span className="mono">{config.fluidDensityKgM3} kg/m³</span>
              </div>
              <input
                type="range"
                min={650}
                max={1500}
                step={10}
                value={config.fluidDensityKgM3}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, fluidDensityKgM3: parseFloat(e.target.value) }))
                }
              />
            </div>

            <div className="mat-pills" style={{ marginTop: 4, marginBottom: 10 }}>
              {ARCHIMEDES_FLUIDS.map((fl) => (
                <button
                  key={fl.id}
                  type="button"
                  className={`mat-pill ${config.fluidDensityKgM3 === fl.densityKgM3 ? 'active' : ''}`}
                  onClick={() => setConfig((p) => ({ ...p, fluidDensityKgM3: fl.densityKgM3 }))}
                >
                  {fl.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="field">
              <div className="field-head">
                <span>Object Volume (V<sub>obj</sub>)</span>
                <span className="mono">{config.objectVolumeLiters.toFixed(2)} L</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1.5}
                step={0.05}
                value={config.objectVolumeLiters}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, objectVolumeLiters: parseFloat(e.target.value) }))
                }
              />
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <span>Overlays</span>
            </div>
            <label className="toggle-line">
              <span>Show 3D Force Arrows (W, F<sub>b</sub>)</span>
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
              <h2>Archimedes&apos; Principle of Floatation</h2>
              <button type="button" className="icon-pill" onClick={() => setShowDerivation(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.55, marginTop: 0 }}>
              When a body is totally or partially immersed in a fluid, it experiences an upward
              buoyant force equal to the weight of the fluid it displaces:
            </p>
            <div className="formula-box">
              <strong>F<sub>b</sub> = m<sub>displaced</sub> · g = ρ<sub>fluid</sub> · V<sub>displaced</sub> · g</strong>
            </div>
            <div className="formula-box">
              <strong>W = ρ<sub>obj</sub> · V<sub>obj</sub> · g</strong>
            </div>
            <ul style={{ fontSize: 12.5, lineHeight: 1.65, paddingLeft: 20, color: 'var(--ink-muted)' }}>
              <li><strong>Floats:</strong> ρ<sub>obj</sub> &lt; ρ<sub>fluid</sub> → submerged fraction = ρ<sub>obj</sub> / ρ<sub>fluid</sub>, and F<sub>b</sub> = W.</li>
              <li><strong>Neutral:</strong> ρ<sub>obj</sub> = ρ<sub>fluid</sub> → fully immersed in equilibrium (F<sub>b</sub> = W).</li>
              <li><strong>Sinks:</strong> ρ<sub>obj</sub> &gt; ρ<sub>fluid</sub> → W &gt; F<sub>b</sub>, rests on tank floor with normal force N = W − F<sub>b</sub>.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
