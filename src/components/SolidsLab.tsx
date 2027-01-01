import { sampleNote } from '../learning/results';
import { LabDesk } from '../learning/LabDesk';
import { Parameter, LiveNote } from '../learning/Controls';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Lightbulb,
  RotateCcw,
  Tag,
  X,
} from 'lucide-react';
import {
  SOLID_CLASSES,
  type SolidClassId,
  type SolidsConfig,
  computeSolidState,
} from '../physics/solidsPhysics';
import {
  type SolidsCameraPreset,
  type SolidsProjectedLabel,
  SolidsSceneController,
} from '../three/buildSolidsScene';
import { type ExperimentId, ExperimentSwitcher } from './ExperimentSwitcher';

const DEFAULT_CONFIG: SolidsConfig = {
  solidClass: 'crystalline',
  temperatureC: 25,
};

interface SolidsLabProps {
  onSwitchExperiment: (id: ExperimentId) => void;
}

export const SolidsLab: React.FC<SolidsLabProps> = ({ onSwitchExperiment }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<SolidsSceneController | null>(null);

  const [config, setConfig] = useState<SolidsConfig>(DEFAULT_CONFIG);
  const [showLabels, setShowLabels] = useState(false);
  const [showBonds, setShowBonds] = useState(true);
  const [showUnitCell, setShowUnitCell] = useState(true);
  const [activeCam, setActiveCam] = useState<SolidsCameraPreset>('textbook');
  const [mobileOpen, setMobileOpen] = useState(true);
  const [showTheory, setShowTheory] = useState(false);
  const [labels, setLabels] = useState<SolidsProjectedLabel[]>([]);
  const [promptIdx, setPromptIdx] = useState(0);

  const res = useMemo(() => computeSolidState(config), [config]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new SolidsSceneController(
      el,
      config,
      { showLabels, showBonds, showUnitCell },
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
    ctrlRef.current?.update(config, { showLabels, showBonds, showUnitCell });
  }, [config, showLabels, showBonds, showUnitCell]);

  const handleCam = (id: SolidsCameraPreset) => {
    setActiveCam(id);
    ctrlRef.current?.setCameraPreset(id);
  };

  const prompts = [
    {
      title: 'Predict → Test → Verify (1/3)',
      prompt: 'Heat Crystalline NaCl up to 810 °C. Watch the lattice stay rigid until it suddenly melts at Tₘ = 801 °C!',
      done: config.solidClass === 'crystalline' && config.temperatureC >= 801,
      verifiedText: 'Verified! Crystalline solids have a sharp, definite melting point (flat plateau on the heating curve).',
    },
    {
      title: 'Predict → Test → Verify (2/3)',
      prompt: 'Switch to Amorphous (Glass) and heat between 550–900 °C. Notice there is NO sharp melting point!',
      done: config.solidClass === 'amorphous' && config.temperatureC >= 600,
      verifiedText: 'Verified! Amorphous solids have no long-range order and soften gradually over a wide temperature range.',
    },
    {
      title: 'Predict → Test → Verify (3/3)',
      prompt: 'Switch to Polymeric (Polythene/Nylon) and inspect the aligned Crystallite Region inside the tangled chains!',
      done: config.solidClass === 'polymeric',
      verifiedText: 'Verified! Polymeric solids lie between crystalline and amorphous states (semi-crystalline long chains).',
    },
  ];
  const activePrompt = prompts[promptIdx % prompts.length];

  const phaseBadge =
    res.phase === 'Rigid Solid'
      ? 'badge-ok'
      : res.phase === 'Softening (Viscoelastic)'
        ? 'badge-tilt'
        : 'badge-warn';

  // Build Heating Curve SVG (Temperature vs Heat Added)
  const svgW = 316;
  const svgH = 165;
  const padL = 40;
  const padR = 14;
  const padT = 14;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const maxTemp = config.solidClass === 'polymeric' ? 360 : 1100;
  const sx = (q: number) => padL + q * plotW;
  const sy = (t: number) => padT + plotH - (Math.min(maxTemp, t) / maxTemp) * plotH;

  const curvePath = res.heatingCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.heatQ).toFixed(1)} ${sy(pt.tempC).toFixed(1)}`)
    .join(' ');
  const curvePathRef = useRef<SVGPathElement | null>(null);
  const [curveLength, setCurveLength] = useState(1);
  const currentCurvePoint = useMemo(() => {
    return res.heatingCurve.reduce((closest, point) =>
      Math.abs(point.tempC - config.temperatureC) < Math.abs(closest.tempC - config.temperatureC) ? point : closest,
    res.heatingCurve[0] ?? { heatQ: 0, tempC: config.temperatureC });
  }, [res.heatingCurve, config.temperatureC]);

  useLayoutEffect(() => {
    const path = curvePathRef.current;
    if (path) setCurveLength(Math.max(1, path.getTotalLength()));
  }, [curvePath]);

  const controls = {
    materials: <div className="mat-pills" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 8 }}>
      {(Object.keys(SOLID_CLASSES) as SolidClassId[]).map((id) => (
        <button
          key={id}
          type="button"
          className={`mat-pill ${config.solidClass === id ? 'active' : ''}`}
          onClick={() => setConfig((p) => ({ ...p, solidClass: id, temperatureC: 25 }))}
        >
          {SOLID_CLASSES[id].shortName}
        </button>
      ))}
    </div>,
    temperature: <Parameter integer name="Temperature" unit="°C"
      min={25}
      max={1050}
      step={5}
      value={config.temperatureC}
      onChange={value => setConfig((p) => ({ ...p, temperatureC: value }))}
    />,
  };

  return (
    <LabDesk id="solids" host={mountRef} controller={ctrlRef} solid={config.solidClass}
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
              PCTB Class 11 Physics · Chapter 5
            </div>
            <h1 className="brand-title">Classification of Solids — 3D Structure</h1>
            <div className="brand-sub">
              {res.spec.name} · {res.spec.examples}
            </div>
          </div>

          <div className="top-actions">
            <ExperimentSwitcher active="solids" onChange={onSwitchExperiment} />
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
              onClick={() => setShowTheory(true)}
              title="Exam Comparison Table"
            >
              <BookOpen size={15} />
              <span className="hide-sm">Comparison</span>
            </button>
          </div>
        </div>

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

        {/* Live Color-Coded Concept & Thermal Formula HUD */}
        <div className="formula-hud">
          <div className="formula-hud-eyebrow" style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
            <span>Atomic Order &amp; Thermal State</span>
            <span className={phaseBadge}>{res.phase}</span>
          </div>
          <div className="formula-line">
            <span>Order (S) =</span>
            <span className="f-chip f-ext">{(res.orderIndex * 100).toFixed(0)}%</span>
            <span>· E<sub>th</sub> ≈ k<sub>B</sub>T =</span>
            <span className="f-chip f-force">{res.thermalEnergyEv.toFixed(1)} meV</span>
          </div>
          <div className="formula-line" style={{ marginTop: 4, fontSize: 12.5 }}>
            <span className="f-chip f-mat">{res.spec.meltingType}</span>
          </div>
        </div>

        <div className="camera-bar">
          {(
            [
              ['textbook', 'Book View'],
              ['unitcell', 'Unit Cell'],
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
          {mobileOpen ? 'Hide Controls' : 'Open Solid Controls'}
        </button>

        <div className="panel-body">
          <LiveNote text={sampleNote(res, config.temperatureC)} />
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

          {/* Class Selector */}
          <div className="card">
            <div className="card-title">
              <span>Select Solid Type</span>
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
            {controls.materials}
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
              <div><strong>Order:</strong> {res.spec.orderLabel}</div>
              <div><strong>Isotropy:</strong> {res.spec.isotropy}</div>
            </div>
          </div>

          {/* Temperature / Melting Behavior */}
          <div className="card">
            <div className="card-title">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Flame size={12} color="#b45309" /> Heating &amp; Melting Test
              </span>
              <span className={phaseBadge}>{res.phase}</span>
            </div>
            <div className="field">
              {controls.temperature}
            </div>

            {/* Textbook Heating Curve SVG */}
            <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', height: 'auto', display: 'block', marginTop: 6 }}>
              <rect x={padL} y={padT} width={plotW} height={plotH} fill="#fcfaf5" stroke="rgba(58,45,24,0.16)" />
              <path d={curvePath} fill="none" stroke={res.spec.accentHex} strokeWidth="2.4" opacity=".2" />
              <path
                ref={curvePathRef}
                d={curvePath}
                fill="none"
                stroke={res.spec.accentHex}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray={curveLength}
                strokeDashoffset={curveLength * (1 - currentCurvePoint.heatQ)}
                className="heating-curve-active"
                style={{ transition: 'stroke-dashoffset 180ms cubic-bezier(.2,.7,.23,1)' }}
              />
              <circle
                cx={sx(currentCurvePoint.heatQ)}
                cy={sy(currentCurvePoint.tempC)}
                r="4.5"
                fill={res.spec.accentHex}
                stroke="#f4f1ec"
                strokeWidth="2"
                className="heating-curve-dot"
                style={{ transition: 'cx 180ms ease, cy 180ms ease' }}
              />
              {/* Current temperature horizontal line */}
              <line
                x1={padL}
                y1={sy(config.temperatureC)}
                x2={padL + plotW}
                y2={sy(config.temperatureC)}
                stroke="#b45309"
                strokeWidth="1.3"
                strokeDasharray="4 3"
              />
              <text x={padL + plotW / 2} y={svgH - 6} fontSize="10" textAnchor="middle" fill="#5d5649" fontWeight="600">
                Heat Added (Q) →
              </text>
              <text
                x="11"
                y={padT + plotH / 2}
                fontSize="10"
                textAnchor="middle"
                fill="#5d5649"
                fontWeight="600"
                transform={`rotate(-90 11 ${padT + plotH / 2})`}
              >
                Temp (°C)
              </text>
              <text x={padL + 6} y={padT + 14} fontSize="9.5" fontWeight="700" fill={res.spec.accentHex}>
                {config.solidClass === 'crystalline' ? 'Flat Tₘ plateau = sharp melting!' : 'No flat plateau = gradual softening'}
              </text>
            </svg>
          </div>

          <div className="card">
            <div className="card-title">
              <span>Structure Overlays</span>
            </div>
            <label className="toggle-line">
              <span>Show Atomic Bonds</span>
              <input
                type="checkbox"
                checked={showBonds}
                onChange={(e) => setShowBonds(e.target.checked)}
              />
            </label>
            <label className="toggle-line">
              <span>Highlight Unit Cell / Crystallite</span>
              <input
                type="checkbox"
                checked={showUnitCell}
                onChange={(e) => setShowUnitCell(e.target.checked)}
              />
            </label>
          </div>
        </div>
      </aside>

      {showTheory && (
        <div className="modal-backdrop" onClick={() => setShowTheory(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Classification of Solids — Exam Table</h2>
              <button type="button" className="icon-pill" onClick={() => setShowTheory(false)}>
                <X size={16} />
              </button>
            </div>
            <table className="obs-table" style={{ textAlign: 'left' }}>
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Crystalline</th>
                  <th>Amorphous</th>
                  <th>Polymeric</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Order</strong></td>
                  <td>Long-range 3D</td>
                  <td>Random (short-range)</td>
                  <td>Semi-crystalline chains</td>
                </tr>
                <tr>
                  <td><strong>Melting</strong></td>
                  <td>Sharp T<sub>m</sub></td>
                  <td>Softens gradually</td>
                  <td>Softens over range</td>
                </tr>
                <tr>
                  <td><strong>Examples</strong></td>
                  <td>NaCl, Quartz, Cu</td>
                  <td>Glass, Tar, Wax</td>
                  <td>Nylon, Polythene</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </LabDesk>
  );
};
