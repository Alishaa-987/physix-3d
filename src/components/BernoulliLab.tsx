import { flowNote } from '../learning/results';
import { LabDesk } from '../learning/LabDesk';
import { Parameter, LiveNote } from '../learning/Controls';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  Tag,
  X,
} from 'lucide-react';
import {
  type BernoulliConfig,
  FLUID_PRESETS,
  type FluidId,
  computeBernoulli,
} from '../physics/bernoulliPhysics';
import {
  type BernoulliCameraPreset,
  type BernoulliProjectedLabel,
  BernoulliSceneController,
} from '../three/buildBernoulliScene';
import { type ExperimentId, ExperimentSwitcher } from './ExperimentSwitcher';

const DEFAULT_CONFIG: BernoulliConfig = {
  fluidId: 'water',
  d1Cm: 10,
  d2Cm: 5.5,
  h1M: 0.9,
  h2M: 2.2,
  v1Ms: 1.8,
  p1KPa: 120,
  dtSec: 0.4,
};

interface BernoulliLabProps {
  onSwitchExperiment: (id: ExperimentId) => void;
}

export const BernoulliLab: React.FC<BernoulliLabProps> = ({ onSwitchExperiment }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<BernoulliSceneController | null>(null);

  const [config, setConfig] = useState<BernoulliConfig>(DEFAULT_CONFIG);

  const [showLabels, setShowLabels] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showStandpipes, setShowStandpipes] = useState(false);
  const [showPacket, setShowPacket] = useState(true);
  const [continuousSlug, setContinuousSlug] = useState(false);
  const [activeCam, setActiveCam] = useState<BernoulliCameraPreset>('textbook');
  const [tab, setTab] = useState<'controls' | 'proof'>('controls');
  const [mobileOpen, setMobileOpen] = useState(true);
  const [showDerivation, setShowDerivation] = useState(false);
  const [labels, setLabels] = useState<BernoulliProjectedLabel[]>([]);

  const res = useMemo(() => computeBernoulli(config), [config]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new BernoulliSceneController(
      el,
      config,
      { playing: true, showLabels, showVectors, showStandpipes, showPacket, continuousSlug },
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
    ctrlRef.current?.update(config, {
      playing: true,
      showLabels,
      showVectors,
      showStandpipes,
      showPacket,
      continuousSlug,
    });
  }, [config, showLabels, showVectors, showStandpipes, showPacket, continuousSlug]);

  const handleCam = (id: BernoulliCameraPreset) => {
    setActiveCam(id);
    ctrlRef.current?.setCameraPreset(id);
  };

  // Stacked Energy-per-Unit-Volume bar normalization (Pa)
  const maxTotal = Math.max(1, res.total1, res.total2);
  const pct = (val: number) => `${Math.max(0, (val / maxTotal) * 100).toFixed(1)}%`;

  const controls = {
    interval: <Parameter name="Flow sample time" unit="s" min={0.1} max={1} step={0.1}
      value={config.dtSec} onChange={dtSec => setConfig(p => ({...p, dtSec}))} />,
    inletDiameter: <Parameter name="Inlet diameter" unit="cm"
      min={6}
      max={14}
      step={0.5}
      value={config.d1Cm}
      onChange={value => setConfig((p) => ({ ...p, d1Cm: value }))}
    />,
    outletDiameter: <Parameter name="Outlet diameter" unit="cm"
      min={3.5}
      max={11}
      step={0.5}
      value={config.d2Cm}
      onChange={value => setConfig((p) => ({ ...p, d2Cm: value }))}
    />,
    inletHeight: <Parameter name="Inlet height" unit="m"
      min={0.5}
      max={1.8}
      step={0.05}
      value={config.h1M}
      onChange={value => setConfig((p) => ({ ...p, h1M: value }))}
    />,
    outletHeight: <Parameter name="Outlet height" unit="m"
      min={0.8}
      max={3.0}
      step={0.05}
      value={config.h2M}
      onChange={value => setConfig((p) => ({ ...p, h2M: value }))}
    />,
    inletSpeed: <Parameter name="Inlet speed" unit="m/s"
      min={0.4}
      max={3.8}
      step={0.1}
      value={config.v1Ms}
      onChange={value => setConfig((p) => ({ ...p, v1Ms: value }))}
    />,
    inletPressure: <Parameter name="Inlet pressure" unit="kPa"
      min={40}
      max={200}
      step={2}
      value={config.p1KPa}
      onChange={value => setConfig((p) => ({ ...p, p1KPa: value }))}
    />,
    materials: <div className="mat-pills" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 6 }}>
      {(Object.keys(FLUID_PRESETS) as FluidId[]).map((id) => (
        <button
          key={id}
          type="button"
          className={`mat-pill ${config.fluidId === id ? 'active' : ''}`}
          onClick={() => setConfig((p) => ({ ...p, fluidId: id }))}
        >
          {id.charAt(0).toUpperCase() + id.slice(1)}
        </button>
      ))}
    </div>,
  };

  return (
    <LabDesk id="bernoulli" host={mountRef} controller={ctrlRef}
      controls={controls}
      restoreSetup={() => { setConfig(config); setTab(tab); }}
      onTry={(values, keepView) => {
        setConfig({ ...DEFAULT_CONFIG, ...values });
        if (!keepView) handleCam('textbook');
        setTab('controls');
        setMobileOpen(true);
      }}>
      <div className="viewport" ref={mountRef}>
        {/* Top Floating Header */}
        <div className="top-bar">
          <div className="brand-card">
            <div className="brand-eyebrow">
              PCTB Class 11 Physics · Fig. 5.17
            </div>
            <h1 className="brand-title">Bernoulli&apos;s Equation — Flow Pipe 3D</h1>
            <div className="brand-sub">
              P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂ = {(res.total1 / 1000).toFixed(2)} kPa
            </div>
          </div>

          <div className="top-actions">
            <ExperimentSwitcher active="bernoulli" onChange={onSwitchExperiment} />
            <button
              type="button"
              className={`icon-pill ${showLabels ? 'active' : ''}`}
              onClick={() => setShowLabels((v) => !v)}
              title="Toggle Fig. 5.17 labels"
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

        {/* Low Pressure Warning if student cranks velocity/height past vacuum */}
        {res.lowPressureWarning && (
          <div className="snap-banner">
            <span>
              Low outlet pressure (P₂ = {res.p2KPa.toFixed(1)} kPa) — raise P₁ or lower v₁ / h₂!
            </span>
          </div>
        )}

        {/* Clean minimal Fig. 5.17 textbook symbol labels */}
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

        {/* Camera Presets */}
        <div className="camera-bar">
          {(
            [
              ['textbook', 'Fig. 5.17 View'],
              ['inlet', 'End 1 (Inlet)'],
              ['outlet', 'End 2 (Outlet)'],
              ['angle', '3D Perspective'],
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

      {/* Right Control Panel / Mobile Bottom Drawer */}
      <aside className={`side-panel ${mobileOpen ? '' : 'collapsed'}`}>
        <button
          type="button"
          className="mobile-drawer-toggle"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          {mobileOpen ? 'Hide Controls' : 'Open Bernoulli Controls'}
        </button>

        <div className="panel-tabs">
          <button
            type="button"
            className={`panel-tab ${tab === 'controls' ? 'active' : ''}`}
            onClick={() => setTab('controls')}
          >
            <SlidersHorizontal size={14} /> Pipe Parameters
          </button>
          <button
            type="button"
            className={`panel-tab ${tab === 'proof' ? 'active' : ''}`}
            onClick={() => setTab('proof')}
          >
            <Table2 size={14} /> Energy Proof
          </button>
        </div>

        <div className="panel-body">
          <LiveNote text={flowNote(res)} />
          {tab === 'controls' ? (
            <>
              {/* Live Summary Readout */}
              <div className="card">
                <div className="card-title">
                  <span>Continuity &amp; Pressure</span>
                  <span className="mono">Q = {res.flowRateLs.toFixed(1)} L/s</span>
                </div>
                <div className="readout-grid">
                  <div className="readout-box">
                    <div className="readout-label">Inlet Speed (v₁)</div>
                    <div className="readout-val">{res.v1Ms.toFixed(2)} m/s</div>
                  </div>
                  <div className="readout-box">
                    <div className="readout-label">Outlet Speed (v₂)</div>
                    <div className="readout-val accent">{res.v2Ms.toFixed(2)} m/s</div>
                  </div>
                  <div className="readout-box">
                    <div className="readout-label">Inlet Pressure (P₁)</div>
                    <div className="readout-val good">{res.p1KPa.toFixed(1)} kPa</div>
                  </div>
                  <div className="readout-box">
                    <div className="readout-label">Outlet Pressure (P₂)</div>
                    <div className={`readout-val ${res.lowPressureWarning ? 'bad' : 'good'}`}>
                      {res.p2KPa.toFixed(1)} kPa
                    </div>
                  </div>
                </div>
              </div>

              {/* Exact Fig 5.17 Dimensions */}
              <div className="card">
                <div className="card-title">
                  <span>Pipe Geometry (End 1 → End 2)</span>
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
                  {controls.inletDiameter}
                </div>

                <div className="field">
                  {controls.outletDiameter}
                </div>

                <div className="field">
                  {controls.inletHeight}
                </div>

                <div className="field">
                  {controls.outletHeight}
                </div>
              </div>

              {/* Flow & Pressure Controls */}
              <div className="card">
                <div className="card-title">
                  <span>Flow &amp; Pressure</span>
                </div>

                <div className="field">
                  {controls.inletSpeed}
                </div>

                <div className="field">
                  {controls.inletPressure}
                  {controls.interval}
                </div>

                {controls.materials}
              </div>

              {/* Textbook Diagram Overlays */}
              <div className="card">
                <div className="card-title">
                  <span>Fig. 5.17 Elements</span>
                </div>
                <label className="toggle-line">
                  <span>Force Arrows (F₁, F₂, v₁, v₂)</span>
                  <input
                    type="checkbox"
                    checked={showVectors}
                    onChange={(e) => setShowVectors(e.target.checked)}
                  />
                </label>
                <label className="toggle-line">
                  <span>Fluid Slices (Δx₁, Δx₂)</span>
                  <input
                    type="checkbox"
                    checked={showPacket}
                    onChange={(e) => setShowPacket(e.target.checked)}
                  />
                </label>
                <label className="toggle-line">
                  <span>Animate Single Volume Slug</span>
                  <input
                    type="checkbox"
                    checked={continuousSlug}
                    onChange={(e) => setContinuousSlug(e.target.checked)}
                    disabled={!showPacket}
                  />
                </label>
                <label className="toggle-line">
                  <span>Optional Pressure Standpipes</span>
                  <input
                    type="checkbox"
                    checked={showStandpipes}
                    onChange={(e) => setShowStandpipes(e.target.checked)}
                  />
                </label>
              </div>
            </>
          ) : (
            <>
              {/* Live Conservation Banner */}
              <div className="result-banner">
                <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--flame)' }}>
                  Total Energy / Unit Volume (Constant)
                </div>
                <div className="result-big">
                  {(res.total1 / 1000).toFixed(2)} kPa
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--soft-ink)', marginTop: 2 }}>
                  End 1: {(res.total1 / 1000).toFixed(2)} kPa · End 2: {(res.total2 / 1000).toFixed(2)} kPa ✓
                </div>
              </div>

              {/* Stacked Bar Comparison */}
              <div className="card">
                <div className="card-title">
                  <span>Energy Balance (End 1 vs End 2)</span>
                </div>
                {[
                  { name: 'End 1', p: res.p1Pa, ke: res.ke1, pe: res.pe1 },
                  { name: 'End 2', p: Math.max(0, res.p2Pa), ke: res.ke2, pe: res.pe2 },
                ].map((e) => (
                  <div key={e.name} style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 600, marginBottom: 4 }}>
                      <span>{e.name}</span>
                      <span className="mono">{((e.p + e.ke + e.pe) / 1000).toFixed(1)} kPa</span>
                    </div>
                    <div style={{ display: 'flex', height: 22, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)' }}>
                      <div style={{ width: pct(e.p), background: '#90a4ae' }} title="Pressure P" />
                      <div style={{ width: pct(e.ke), background: '#cfd8dc' }} title="Kinetic ½ρv²" />
                      <div style={{ width: pct(e.pe), background: '#37474f' }} title="Potential ρgh" />
                    </div>
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 10, fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 6 }}>
                  <span>■ <strong style={{ color: '#90a4ae' }}>P</strong> Pressure</span>
                  <span>■ <strong style={{ color: '#cfd8dc' }}>½ρv²</strong> K.E.</span>
                  <span>■ <strong style={{ color: '#37474f' }}>ρgh</strong> P.E.</span>
                </div>
              </div>

              {/* Exact Textbook Derivation Table */}
              <div className="card">
                <div className="card-title">
                  <span>Per Unit Volume (kPa = kJ/m³)</span>
                </div>
                <table className="obs-table">
                  <thead>
                    <tr>
                      <th>Term</th>
                      <th>End 1</th>
                      <th>End 2</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Pressure (P)</td>
                      <td>{(res.p1Pa / 1000).toFixed(2)}</td>
                      <td>{(res.p2Pa / 1000).toFixed(2)}</td>
                    </tr>
                    <tr>
                      <td>K.E. (½ρv²)</td>
                      <td>{(res.ke1 / 1000).toFixed(2)}</td>
                      <td>{(res.ke2 / 1000).toFixed(2)}</td>
                    </tr>
                    <tr>
                      <td>P.E. (ρgh)</td>
                      <td>{(res.pe1 / 1000).toFixed(2)}</td>
                      <td>{(res.pe2 / 1000).toFixed(2)}</td>
                    </tr>
                    <tr style={{ fontWeight: 700, color: 'var(--brass)' }}>
                      <td>Total Sum</td>
                      <td>{(res.total1 / 1000).toFixed(2)}</td>
                      <td>{(res.total2 / 1000).toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Work-Energy Theorem Proof in Δt */}
              <div className="card">
                <div className="card-title">
                  <span>Work–Energy Theorem (Δt = {config.dtSec.toFixed(1)} s)</span>
                </div>
                <div style={{ fontSize: 12, lineHeight: 1.65, fontFamily: 'var(--font-mono)' }}>
                  <div>W₁ = F₁·Δx₁ = <strong>+{res.w1J.toFixed(1)} J</strong></div>
                  <div>W₂ = −F₂·Δx₂ = <strong>{res.w2J.toFixed(1)} J</strong></div>
                  <div>Net W = (P₁−P₂)V = <strong>{res.netWorkJ.toFixed(1)} J</strong></div>
                  <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '6px 0' }} />
                  <div>ΔK.E. = <strong>{res.deltaKEJ.toFixed(1)} J</strong></div>
                  <div>ΔP.E. = <strong>{res.deltaPEJ.toFixed(1)} J</strong></div>
                  <div style={{ color: 'var(--emerald)', fontWeight: 700 }}>
                    ΔK.E. + ΔP.E. = {(res.deltaKEJ + res.deltaPEJ).toFixed(1)} J ✓
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>

      {showDerivation && (
        <div className="modal-backdrop" onClick={() => setShowDerivation(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Fig. 5.17 — Bernoulli&apos;s Equation Derivation</h2>
              <button type="button" className="icon-pill" onClick={() => setShowDerivation(false)}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.55, marginTop: 0 }}>
              Consider an <strong>ideal fluid</strong> (incompressible, non-viscous, steady
              streamline flow) moving through a non-uniform pipe from lower End 1 to upper End 2:
            </p>
            <div className="formula-box">
              1. Continuity: <strong>A₁ Δx₁ = A₂ Δx₂ = V</strong> &nbsp;→&nbsp; <strong>A₁v₁ = A₂v₂</strong>
            </div>
            <div className="formula-box">
              2. Net Work: <strong>W = F₁Δx₁ − F₂Δx₂ = (P₁ − P₂)V</strong>
            </div>
            <div className="formula-box">
              3. Energy Change: <strong>W = ΔK.E. + ΔP.E.</strong>
            </div>
            <div className="formula-box">
              (P₁ − P₂)(m/ρ) = ½m(v₂² − v₁²) + mg(h₂ − h₁)
            </div>
            <div className="formula-box" style={{ background: 'var(--tint)' }}>
              <strong>P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂ = Constant</strong>
            </div>
            <p style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 0 }}>
              Try raising <strong>v₁</strong> or shrinking <strong>d₂</strong> in the 3D view and
              watch the fluid packet stretch (<code>Δx₂ &gt; Δx₁</code>), particles speed up, and the
              static pressure column <strong>P₂</strong> drop inside the outlet standpipe.
            </p>
          </div>
        </div>
      )}
    </LabDesk>
  );
};
