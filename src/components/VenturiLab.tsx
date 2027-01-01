import { throatNote } from '../learning/results';
import { LabDesk } from '../learning/LabDesk';
import { Parameter, LiveNote } from '../learning/Controls';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
import { DerivationOverlay } from './DerivationOverlay';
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
import { buildDerivationSteps as buildVenturiDerivationSteps } from '../physics/derivations/venturi';
import { LabMode } from '../learning/mode';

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
  const { mode } = useContext(LabMode);
  const [config, setConfig] = useState<VenturiConfig>(DEFAULT_CONFIG);

  const [showLabels, setShowLabels] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [activeCam, setActiveCam] = useState<VenturiCameraPreset>('textbook');
  const [mobileOpen, setMobileOpen] = useState(true);
  // Derivations now live in the standalone Derivation Studio route. Keep the
  // old panel disabled so an existing session never changes its lab layout.
  const [showDerivation, setShowDerivation] = useState(false);
  const [labels, setLabels] = useState<VenturiProjectedLabel[]>([]);
  const [promptIdx, setPromptIdx] = useState(0);

  const res = useMemo(() => computeVenturi(config), [config]);
  const derivationSteps = useMemo(() => buildVenturiDerivationSteps(config, res), [config, res]);
  const derivationTrigger = useMemo(() => JSON.stringify(config), [config]);
  const handleDerivationTerm = useCallback((termId: string) => {
    const target = termId === 'p1' || termId === 'ke1' || termId === 'pe1' ? 'inlet' : 'throat';
    ctrlRef.current?.highlightPart(target, 520);
    ctrlRef.current?.focusPart(target, 520);
  }, []);
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new VenturiSceneController(
      el,
      config,
      { playing: true, showLabels, showVectors },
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
    ctrlRef.current?.update(config, { playing: true, showLabels, showVectors });
  }, [config, showLabels, showVectors]);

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

  const controls = {
    inletSpeed: <Parameter name="Inlet speed" unit="m/s"
      min={0.4}
      max={3.2}
      step={0.1}
      value={config.v1Ms}
      onChange={value => setConfig((p) => ({ ...p, v1Ms: value }))}
    />,
    inletRadius: <Parameter name="Inlet radius" unit="cm" min={4.6} max={6} step={0.1} value={config.r1Cm}
      onChange={value => setConfig(p => ({ ...p, r1Cm: value }))} />,
    throatRadius: <Parameter name="Throat radius" unit="cm"
      min={1.8}
      max={4.3}
      step={0.1}
      value={config.r2Cm}
      onChange={value => setConfig((p) => ({ ...p, r2Cm: value }))}
    />,
    inletPressure: <Parameter name="Inlet pressure" unit="kPa"
      min={50}
      max={170}
      step={5}
      value={config.p1KPa}
      onChange={value => setConfig((p) => ({ ...p, p1KPa: value }))}
    />,
    materials: <div className="mat-pills" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 6 }}>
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
    </div>,
  };

  return (
    <LabDesk id="venturi" host={mountRef} controller={ctrlRef}
      controls={controls}
      restoreSetup={() => { setConfig(config); }}
      onTry={(values, keepView) => {
        setConfig({ ...DEFAULT_CONFIG, ...values });
        if (!keepView) handleCam('textbook');
        setMobileOpen(true);
      }}>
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
              className={`icon-pill ${showLabels ? 'active' : ''}`}
              onClick={() => setShowLabels((v) => !v)}
              title="Toggle textbook labels"
            >
              <Tag size={15} />
              <span className="hide-sm">Labels</span>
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
                key={l.id} data-part={l.id}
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
          <LiveNote text={throatNote(res)} />
          {/* Predict → Test → Verify */}
          <details className="practice-hint">
            <summary>Guided prompt</summary>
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
          </details>

          <div className="card">
            <div className="card-title">
              <span>Live Manometer Readout</span>
              <span className="mono">A₁/A₂ = {res.areaRatio.toFixed(2)}×</span>
            </div>
            <div className="readout-grid">
              <div className="readout-box">
                <div className="readout-label">Wide Speed (v₁)</div>
                <div className="readout-val" style={{ color: '#37474f' }}>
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
                  background: 'var(--sheet)',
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
              {controls.inletSpeed}
            </div>

            <div className="field">
              {controls.inletRadius}
              {controls.throatRadius}
            </div>

            <div className="field">
              {controls.inletPressure}
            </div>

            {controls.materials}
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

      {false && (
        <div className="modal-backdrop">
          <div className="modal-sheet">
            <p style={{ fontSize: 13, lineHeight: 1.55, marginTop: 0 }}>
              In a horizontal Venturi meter, both the wide section and narrow throat lie at the
              same height (<strong>h₁ = h₂</strong>), so gravitational terms cancel out of
              Bernoulli&apos;s equation:
            </p>
            <div className="formula-box">
              <strong>P₁ + ½ρv₁² = P₂ + ½ρv₂²</strong>
            </div>
            <div className="formula-box" style={{ background: 'var(--tint)' }}>
              <strong>P₁ − P₂ = ½ρ(v₂² − v₁²)</strong>
            </div>
            <div className="formula-box">
              Manometer Column Difference: <strong>ΔP = ρ g Δh</strong>
            </div>
          </div>
        </div>
      )}
      <DerivationOverlay
        isOpen={showDerivation}
        steps={derivationSteps}
        triggerKey={derivationTrigger}
        title="Bernoulli relation / Venturi tube"
        intro="A Venturi tube has a wide entrance and a narrow throat. We will compare the energy at the entrance with the energy at the throat."
        setupEquation="A_1v_1 = A_2v_2"
        setupText="The same amount of water must pass each section every second. If the area gets smaller, the water has to move faster."
        liveControls={<div className="derivation-control-grid">
          <label>
            Inlet speed <output>{config.v1Ms.toFixed(1)} m/s</output>
            <input type="range" min="0.4" max="3.2" step="0.1" value={config.v1Ms}
              onChange={event => {
                const v1Ms = event.currentTarget.valueAsNumber;
                setConfig(current => ({ ...current, v1Ms }));
              }} />
          </label>
          <label>
            Throat radius <output>{config.r2Cm.toFixed(1)} cm</output>
            <input type="range" min="1.8" max="4.3" step="0.1" value={config.r2Cm}
              onChange={event => {
                const r2Cm = event.currentTarget.valueAsNumber;
                setConfig(current => ({ ...current, r2Cm }));
              }} />
          </label>
        </div>}
        summary={{
          assumptions: ['The pipe is horizontal.', 'The fluid is steady and incompressible.', 'There is no meaningful friction loss in this model.'],
          finalFormula: 'P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂',
          whatChanges: 'A smaller throat area makes the water move faster, so its pressure becomes smaller.',
        }}
        onClose={() => setShowDerivation(false)}
        onActiveTermChange={handleDerivationTerm}
      />
    </LabDesk>
  );
};
