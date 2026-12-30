import { wireNote } from './learning/results';
import { LabDesk } from './learning/LabDesk';
import { Parameter, LiveNote } from './learning/Controls';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Gauge,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Table2,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  type LabConfig,
  MAX_SLOTTED_WEIGHTS,
  MICROMETER_LC_MM,
  MICROMETER_MAX_MM,
  MICROMETER_MIN_MM,
  type ObservationRow,
  WIRE_MATERIALS,
  type WireMaterialId,
  computeBubbleOffset,
  computeWirePhysics,
  decodeMicrometer,
} from './physics/searlePhysics';
import {
  type CameraPresetId,
  type ProjectedCallout,
  SearleSceneController,
} from './three/buildSearleScene';
import { labAudio } from './three/audio';
import { SpiritLevelHUD } from './components/SpiritLevelHUD';
import { ObservationPanel } from './components/ObservationPanel';
import { ScrewGaugeModal } from './components/ScrewGaugeModal';
import { TheoryModal } from './components/TheoryModal';
import { BernoulliLab } from './components/BernoulliLab';
import { VenturiLab } from './components/VenturiLab';
import { TorricelliLab } from './components/TorricelliLab';
import { ArchimedesLab } from './components/ArchimedesLab';
import { SolidsLab } from './components/SolidsLab';
import { type ExperimentId, ExperimentSwitcher } from './components/ExperimentSwitcher';

const INITIAL_CONFIG: LabConfig = {
  materialId: 'steel',
  wireLengthM: 1.5,
  wireDiameterMm: 0.36,
  slottedCount: 0,
  realLabMode: false,
  zeroErrorDivs: 2,
  screwGaugeZeroErrorMm: 0.02,
};

function SearleLab({ onSwitchExperiment }: { onSwitchExperiment: (id: ExperimentId) => void }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SearleSceneController | null>(null);
  const prevBalancedRef = useRef(true);
  const prevTickDivRef = useRef(0);

  const [config, setConfig] = useState<LabConfig>(INITIAL_CONFIG);
  const [micrometerMm, setMicrometerMm] = useState(0);
  const [permanentSetMm, setPermanentSetMm] = useState(0);
  const [snapped, setSnapped] = useState(false);
  const [jitterMm, setJitterMm] = useState(0);
  const [activeCam, setActiveCam] = useState<CameraPresetId>('full');
  const [tab, setTab] = useState<'lab' | 'table'>('lab');
  const [mobileOpen, setMobileOpen] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [showVectors, setShowVectors] = useState(false);
  const [showStressHeatmap, setShowStressHeatmap] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [showTheory, setShowTheory] = useState(false);
  const [showScrewGauge, setShowScrewGauge] = useState(false);
  const [callouts, setCallouts] = useState<ProjectedCallout[]>([]);
  const [rows, setRows] = useState<ObservationRow[]>([]);
  const [phaseMode, setPhaseMode] = useState<'loading' | 'unloading'>('loading');
  const [toast, setToast] = useState<string | null>(null);

  const physics = useMemo(
    () => computeWirePhysics(config, permanentSetMm, snapped),
    [config, permanentSetMm, snapped],
  );

  // Track permanent plastic set when Real Lab Mode pushes past proportional limit
  useEffect(() => {
    if (physics.isSnapped && !snapped) {
      setSnapped(true);
      labAudio.playSnap();
    }
    if (config.realLabMode && physics.pastProportionalLimit && !physics.isSnapped) {
      const mat = WIRE_MATERIALS[config.materialId];
      const excessRatio =
        (physics.totalStressMPa - mat.proportionalLimitMPa) /
        Math.max(10, mat.ultimateStrengthMPa - mat.proportionalLimitMPa);
      const nextSet = Math.pow(excessRatio, 2.2) * 1.65 * config.wireLengthM;
      setPermanentSetMm((prev) => Math.max(prev, nextSet));
    }
  }, [physics, config.realLabMode, config.materialId, config.wireLengthM, snapped]);

  // Subtle room draft / thermal drift jitter in Real Lab Mode
  useEffect(() => {
    if (!config.realLabMode) {
      setJitterMm(0);
      return;
    }
    const id = window.setInterval(() => {
      const t = performance.now() * 0.001;
      setJitterMm(Math.sin(t * 1.7) * 0.004 + Math.sin(t * 4.3) * 0.002);
    }, 120);
    return () => window.clearInterval(id);
  }, [config.realLabMode]);

  useEffect(() => {
    labAudio.enabled = soundOn;
  }, [soundOn]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  const handleAdjustMicrometer = useCallback((nextVal: number) => {
    const clamped = Math.max(MICROMETER_MIN_MM, Math.min(MICROMETER_MAX_MM, nextVal));
    const rounded = Math.round(clamped * 100) / 100;
    const divNow = Math.round(rounded / MICROMETER_LC_MM);
    if (divNow !== prevTickDivRef.current) {
      prevTickDivRef.current = divNow;
      labAudio.playTick(1 + (divNow % 5) * 0.02);
    }
    setMicrometerMm(rounded);
  }, []);

  const handleAddWeight = useCallback(() => {
    if (snapped) return;
    setPhaseMode('loading');
    setConfig((prev) => {
      if (prev.slottedCount >= MAX_SLOTTED_WEIGHTS) return prev;
      labAudio.playWeightClink(true);
      return { ...prev, slottedCount: prev.slottedCount + 1 };
    });
  }, [snapped]);

  const handleRemoveWeight = useCallback(() => {
    if (snapped) return;
    setPhaseMode('unloading');
    setConfig((prev) => {
      if (prev.slottedCount <= 0) return prev;
      labAudio.playWeightClink(false);
      return { ...prev, slottedCount: prev.slottedCount - 1 };
    });
  }, [snapped]);

  // Mount Three.js scene once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new SearleSceneController(
      el,
      {
        materialId: config.materialId,
        wireDiameterMm: config.wireDiameterMm,
        wireLengthM: config.wireLengthM,
        slottedCount: config.slottedCount,
        micrometerMm,
        wireExtensionMm: physics.totalExtensionMm,
        jitterMm,
        stressRatio:
          physics.totalStressMPa /
          Math.max(1, WIRE_MATERIALS[config.materialId].ultimateStrengthMPa),
        pastProportionalLimit: physics.pastProportionalLimit,
        isSnapped: physics.isSnapped,
        showVectors,
        showLabels,
        showStressHeatmap,
      },
      {
        onCallouts: setCallouts,
        onMicrometerDrag: (deltaMm) => {
          setMicrometerMm((curr) => {
            const next = Math.max(
              MICROMETER_MIN_MM,
              Math.min(MICROMETER_MAX_MM, curr + deltaMm),
            );
            return Math.round(next * 100) / 100;
          });
        },
        onHangerTap: () => handleAddWeight(),
      },
    );
    controllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push live state updates into Three.js controller
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    const mat = WIRE_MATERIALS[config.materialId];
    ctrl.updateState({
      materialId: config.materialId,
      wireDiameterMm: config.wireDiameterMm,
      wireLengthM: config.wireLengthM,
      slottedCount: config.slottedCount,
      micrometerMm,
      wireExtensionMm: physics.totalExtensionMm,
      jitterMm,
      stressRatio: physics.totalStressMPa / Math.max(1, mat.ultimateStrengthMPa),
      pastProportionalLimit: physics.pastProportionalLimit,
      isSnapped: physics.isSnapped,
      showVectors,
      showLabels,
      showStressHeatmap,
    });

    const { isBalanced } = computeBubbleOffset(micrometerMm, physics.totalExtensionMm, jitterMm);
    if (isBalanced && !prevBalancedRef.current && !physics.isSnapped) {
      labAudio.playNullLocked();
    }
    prevBalancedRef.current = isBalanced;
  }, [config, micrometerMm, physics, jitterMm, showVectors, showLabels, showStressHeatmap]);

  const handleSelectCamera = (id: CameraPresetId) => {
    setActiveCam(id);
    controllerRef.current?.setCameraPreset(id);
  };

  const handleAutoBalance = () => {
    if (physics.isSnapped) return;
    const target = Math.round(physics.totalExtensionMm * 100) / 100;
    handleAdjustMicrometer(target);
    showToast(`Spirit level centered at ${target.toFixed(2)} mm`);
  };

  const handleResetRig = () => {
    setSnapped(false);
    setPermanentSetMm(0);
    setMicrometerMm(0);
    setConfig((prev) => ({ ...prev, slottedCount: 0 }));
    setRows([]);
    setPhaseMode('loading');
    showToast('Apparatus reset with fresh wire');
  };

  const handleMaterialChange = (id: WireMaterialId) => {
    setConfig((prev) => ({ ...prev, materialId: id, slottedCount: 0 }));
    setSnapped(false);
    setPermanentSetMm(0);
    setMicrometerMm(0);
    setRows([]);
    setPhaseMode('loading');
    showToast(`Switched to ${WIRE_MATERIALS[id].name}`);
  };

  const handleRecordReading = () => {
    if (physics.isSnapped) return;
    const { isBalanced } = computeBubbleOffset(micrometerMm, physics.totalExtensionMm, jitterMm);
    if (!isBalanced) {
      showToast('Level the spirit bubble between black lines first!');
      return;
    }

    const backlash = config.realLabMode && phaseMode === 'unloading' ? 0.015 : 0;
    const zeroOffset = config.realLabMode ? config.zeroErrorDivs * 0.01 : 0;
    const recordedMm = Math.round((micrometerMm + zeroOffset + backlash) * 100) / 100;
    const massKg = physics.addedMassKg;

    setRows((prev) => {
      const next = [...prev];
      const existingIdx = next.findIndex((r) => Math.abs(r.massKg - massKg) < 0.01);
      if (existingIdx >= 0) {
        const updated = { ...next[existingIdx] };
        if (phaseMode === 'loading') updated.loadingMm = recordedMm;
        else updated.unloadingMm = recordedMm;
        next[existingIdx] = updated;
      } else {
        next.push({
          id: Date.now(),
          massKg,
          loadingMm: phaseMode === 'loading' ? recordedMm : null,
          unloadingMm: phaseMode === 'unloading' ? recordedMm : null,
          meanMm: recordedMm,
          extensionFromZeroMm: 0,
          stressMPa: physics.stressMPa,
        });
      }
      next.sort((a, b) => a.massKg - b.massKg);
      // Recompute means & extensions from lowest recorded mass baseline
      const zeroRow = next.find((r) => r.massKg === 0);
      const baselineMm = zeroRow
        ? ((zeroRow.loadingMm ?? zeroRow.unloadingMm ?? 0) +
            (zeroRow.unloadingMm ?? zeroRow.loadingMm ?? 0)) /
          2
        : 0;
      return next.map((r) => {
        const vals = [r.loadingMm, r.unloadingMm].filter((v): v is number => v !== null);
        const meanMm = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
        return {
          ...r,
          meanMm,
          extensionFromZeroMm: meanMm !== null ? meanMm - baselineMm : null,
        };
      });
    });
    showToast(`Recorded ${massKg.toFixed(1)} kg → ${recordedMm.toFixed(2)} mm (${phaseMode})`);
  };

  const handleLoadSampleCurve = () => {
    const sampleLoads = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
    const zeroOffset = config.realLabMode ? config.zeroErrorDivs * 0.01 : 0;
    const generated: ObservationRow[] = sampleLoads.map((m, idx) => {
      const fakeCfg: LabConfig = { ...config, slottedCount: Math.round(m / 0.5) };
      const res = computeWirePhysics(fakeCfg, 0, false);
      const loadNoise = config.realLabMode ? ((idx % 2 === 0 ? 1 : -1) * 0.008) : 0;
      const unloadNoise = config.realLabMode ? 0.012 : 0;
      const loadingMm = Math.round((res.elasticExtensionMm + zeroOffset + loadNoise) * 100) / 100;
      const unloadingMm = Math.round((res.elasticExtensionMm + zeroOffset + unloadNoise) * 100) / 100;
      const meanMm = (loadingMm + unloadingMm) / 2;
      return {
        id: idx + 1,
        massKg: m,
        loadingMm,
        unloadingMm,
        meanMm,
        extensionFromZeroMm: 0,
        stressMPa: res.stressMPa,
      };
    });
    const base = generated[0].meanMm ?? 0;
    setRows(
      generated.map((r) => ({
        ...r,
        extensionFromZeroMm: (r.meanMm ?? 0) - base,
      })),
    );
    showToast('Loaded full sample loading/unloading readings');
  };

  const microInfo = decodeMicrometer(
    micrometerMm + (config.realLabMode ? config.zeroErrorDivs * 0.01 : 0),
  );
  const bubbleStatus = computeBubbleOffset(micrometerMm, physics.totalExtensionMm, jitterMm);
  const mat = WIRE_MATERIALS[config.materialId];

  const controls = {
    realLabMode: <label className="toggle-line">
      <span>Real Lab Mode (Zero error, creep &amp; snap)</span>
      <input
        type="checkbox"
        checked={config.realLabMode}
        onChange={(e) =>
          setConfig((p) => ({ ...p, realLabMode: e.target.checked }))
        }
      />
    </label>,
    addedDiscs: <Parameter integer name="Added discs" unit="discs" min={0} max={MAX_SLOTTED_WEIGHTS} step={1}
      value={config.slottedCount} disabled={snapped} onChange={value => {
        const count = value;
        setPhaseMode(count < config.slottedCount ? 'unloading' : 'loading');
        setConfig(p => ({ ...p, slottedCount: count }));
      }} />,
    micrometer: <Parameter name="Micrometer" unit="mm"
      min={MICROMETER_MIN_MM}
      max={MICROMETER_MAX_MM}
      step={0.01}
      value={micrometerMm}
      onChange={value => handleAdjustMicrometer(value)}
    />,
    materials: <div className="mat-pills" style={{ marginBottom: 10 }}>
      {(Object.keys(WIRE_MATERIALS) as WireMaterialId[]).map((id) => (
        <button
          key={id}
          type="button"
          className={`mat-pill ${config.materialId === id ? 'active' : ''}`}
          onClick={() => handleMaterialChange(id)}
        >
          {id.charAt(0).toUpperCase() + id.slice(1)}
        </button>
      ))}
    </div>,
    wireLength: <Parameter name="Wire length" unit="m"
      min={1.0}
      max={2.5}
      step={0.1}
      value={config.wireLengthM}
      onChange={value =>
        setConfig((p) => ({ ...p, wireLengthM: value }))
      }
    />,
    wireDiameter: <Parameter name="Wire diameter" unit="mm"
      min={0.26}
      max={0.54}
      step={0.02}
      value={config.wireDiameterMm}
      onChange={value =>
        setConfig((p) => ({ ...p, wireDiameterMm: value }))
      }
    />,
  };

  return (
    <LabDesk id="searle" host={mountRef} controller={controllerRef}
      controls={controls}
      restoreSetup={() => {
        setConfig(config); setMicrometerMm(micrometerMm); setSnapped(snapped);
        setPermanentSetMm(permanentSetMm); setPhaseMode(phaseMode); setTab(tab); setRows(rows);
      }}
      onTry={(values, keepView) => {
        const { micrometerMm, ...setup } = values;
        setSnapped(false); setPermanentSetMm(0); setMicrometerMm(Number(micrometerMm));
        setConfig({ ...INITIAL_CONFIG, ...setup }); setTab('lab'); setPhaseMode('loading');
        if (!keepView) handleSelectCamera('full');
        setMobileOpen(true);
      }}>
      {/* Main Interactive 3D Viewport */}
      <div className="viewport" ref={mountRef}>
        {/* Floating Header */}
        <div className="top-bar">
          <div className="brand-card">
            <div className="brand-eyebrow">
              FSc Part 1 Physics · Practical Lab 3D
            </div>
            <h1 className="brand-title">Searle&apos;s Apparatus — Young&apos;s Modulus</h1>
            <div className="brand-sub">
              {mat.name} · L = {config.wireLengthM.toFixed(2)} m · d = {config.wireDiameterMm.toFixed(2)} mm
            </div>
          </div>

          <div className="top-actions">
            <ExperimentSwitcher active="searle" onChange={onSwitchExperiment} />
            <button
              type="button"
              className="icon-pill"
              onClick={() => setShowScrewGauge(true)}
              title="Check wire diameter with Screw Gauge"
            >
              <Ruler size={15} />
              <span className="hide-sm">Screw Gauge</span>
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
              className={`icon-pill ${soundOn ? 'active' : ''}`}
              onClick={() => setSoundOn((v) => !v)}
              title="Toggle lab audio cues"
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <button
              type="button"
              className="icon-pill"
              onClick={() => setShowTheory(true)}
              title="Theory & Gaps Solved"
            >
              <BookOpen size={15} />
              <span className="hide-sm">Theory</span>
            </button>
          </div>
        </div>

        {/* Spirit Level Magnifier HUD */}
        <SpiritLevelHUD
          micrometerMm={micrometerMm}
          wireExtensionMm={physics.totalExtensionMm}
          jitterMm={jitterMm}
          isSnapped={physics.isSnapped}
          onQuickBalance={handleAutoBalance}
        />

        {/* Wire Snap Alert */}
        {physics.isSnapped && (
          <div className="snap-banner">
            <span>Wire snapped past Ultimate Strength ({mat.ultimateStrengthMPa} MPa)!</span>
            <button type="button" onClick={handleResetRig}>
              Replace Wire
            </button>
          </div>
        )}

        {/* Toast feedback */}
        {toast && (
          <div
            style={{
              position: 'absolute',
              top: 162,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(30,27,22,0.9)',
              color: '#fcf9f2',
              padding: '7px 14px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              zIndex: 30,
              boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
              whiteSpace: 'nowrap',
            }}
          >
            {toast}
          </div>
        )}

        {/* Crisp HTML-Projected Textbook Callout Pins */}
        <div className="callout-layer">
          {callouts
            .filter((c) => c.visible)
            .map((c) => (
              <div
                key={c.id} data-part={c.id}
                className="callout-pin"
                data-align={c.id === 'level' ? 'above' : c.align}
                style={{ left: `${c.x}px`, top: `${c.y}px` }}
              >
                <span className="callout-dot" />
                <div className="callout-tag">
                  {c.label}
                  {c.sublabel && <span>{c.sublabel}</span>}
                </div>
              </div>
            ))}
        </div>

        <div className="drag-tip">
          Orbit with drag · Scroll/pinch to zoom · Drag knurled wheel to turn micrometer
        </div>

        {/* Camera Preset Bar */}
        <div className="camera-bar">
          {(
            [
              ['full', 'Full Rig'],
              ['level', 'Spirit Level'],
              ['micrometer', 'Micrometer'],
              ['weights', 'Weights'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`cam-btn ${activeCam === id ? 'active' : ''}`}
              onClick={() => handleSelectCamera(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Right Control Inspector / Mobile Collapsible Bottom Sheet */}
      <aside className={`side-panel ${mobileOpen ? '' : 'collapsed'}`}>
        <button
          type="button"
          className="mobile-drawer-toggle"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          {mobileOpen ? 'Hide Lab Controls' : 'Open Lab Controls & Readings'}
        </button>

        <div className="panel-tabs">
          <button
            type="button"
            className={`panel-tab ${tab === 'lab' ? 'active' : ''}`}
            onClick={() => setTab('lab')}
          >
            <SlidersHorizontal size={14} /> Lab Controls
          </button>
          <button
            type="button"
            className={`panel-tab ${tab === 'table' ? 'active' : ''}`}
            onClick={() => setTab('table')}
          >
            <Table2 size={14} /> Table &amp; Graph ({rows.length})
          </button>
        </div>

        <div className="panel-body">
          <LiveNote text={wireNote(physics, bubbleStatus.isBalanced)} />
          {tab === 'lab' ? (
            <>
              {/* Live Instrument Readout */}
              <div className="card">
                <div className="card-title">
                  <span>Micrometer Reading</span>
                  <span className="mono">L.C. = 0.01 mm</span>
                </div>
                <div className="readout-grid">
                  <div className="readout-box">
                    <div className="readout-label">Total Scale</div>
                    <div className="readout-val accent">
                      {microInfo.totalReadingMm.toFixed(2)} mm
                    </div>
                  </div>
                  <div className="readout-box">
                    <div className="readout-label">Added Load (m)</div>
                    <div className="readout-val">{physics.addedMassKg.toFixed(1)} kg</div>
                  </div>
                  <div className="readout-box">
                    <div className="readout-label">Pitch / Circular</div>
                    <div className="readout-val" style={{ fontSize: 13.5 }}>
                      {microInfo.pitchScaleMm} mm · {microInfo.circularDiv} div
                    </div>
                  </div>
                  <div className="readout-box">
                    <div className="readout-label">Tensile Stress</div>
                    <div
                      className={`readout-val ${
                        physics.pastProportionalLimit ? 'bad' : 'good'
                      }`}
                      style={{ fontSize: 14 }}
                    >
                      {physics.totalStressMPa.toFixed(0)} MPa
                    </div>
                  </div>
                </div>
              </div>

              {/* Load Weights & Record */}
              <div className="card">
                <div className="card-title">
                  <span>Slotted Brass Weights (0.5 kg each)</span>
                </div>
                {controls.addedDiscs}
                <div className="btn-row" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={handleRemoveWeight}
                    disabled={config.slottedCount <= 0 || snapped}
                  >
                    <Minus size={15} /> Remove 0.5 kg
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleAddWeight}
                    disabled={config.slottedCount >= MAX_SLOTTED_WEIGHTS || snapped}
                  >
                    <Plus size={15} /> Add 0.5 kg
                  </button>
                </div>

                <div className="btn-row">
                  <button
                    type="button"
                    className={`btn ${bubbleStatus.isBalanced ? 'btn-emerald' : 'btn-dark'}`}
                    onClick={handleRecordReading}
                    disabled={snapped}
                  >
                    <Gauge size={14} /> Record ({phaseMode === 'loading' ? 'Load' : 'Unload'})
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={handleResetRig}
                    style={{ flex: 0.48 }}
                    title="Reset wire and table"
                  >
                    <RotateCcw size={14} /> Reset
                  </button>
                </div>
              </div>

              {/* Micrometer Fine Control */}
              <div className="card">
                <div className="card-title">
                  <span>Turn Micrometer Screw</span>
                  <span className="mono">
                    {bubbleStatus.isBalanced ? 'NULL ✓' : 'LEVEL BUBBLE'}
                  </span>
                </div>
                {controls.micrometer}
                <div className="micro-nudge">
                  <button type="button" onClick={() => handleAdjustMicrometer(micrometerMm - 0.1)}>
                    −0.10
                  </button>
                  <button type="button" onClick={() => handleAdjustMicrometer(micrometerMm - 0.01)}>
                    −0.01
                  </button>
                  <button type="button" onClick={() => handleAdjustMicrometer(micrometerMm + 0.01)}>
                    +0.01
                  </button>
                  <button type="button" onClick={() => handleAdjustMicrometer(micrometerMm + 0.1)}>
                    +0.10
                  </button>
                </div>
              </div>

              {/* Wire Material & Dimensions */}
              <div className="card">
                <div className="card-title">
                  <span>Wire Properties</span>
                </div>
                {controls.materials}
                <div className="field">
                  {controls.wireLength}
                </div>
                <div className="field">
                  {controls.wireDiameter}
                </div>
              </div>

              {/* Lab Realism & Visual Overlays */}
              <div className="card">
                <div className="card-title">
                  <span>Realism &amp; Overlays</span>
                  <Activity size={13} />
                </div>
                {controls.realLabMode}
                <label className="toggle-line">
                  <span>Show Force &amp; Extension Vectors</span>
                  <input
                    type="checkbox"
                    checked={showVectors}
                    onChange={(e) => setShowVectors(e.target.checked)}
                  />
                </label>
                <label className="toggle-line">
                  <span>Stress Heatmap on Test Wire</span>
                  <input
                    type="checkbox"
                    checked={showStressHeatmap}
                    onChange={(e) => setShowStressHeatmap(e.target.checked)}
                  />
                </label>
              </div>
            </>
          ) : (
            <ObservationPanel
              rows={rows}
              config={config}
              onClear={() => setRows([])}
              onLoadSampleCurve={handleLoadSampleCurve}
            />
          )}
        </div>
      </aside>

      {showScrewGauge && (
        <ScrewGaugeModal
          wireDiameterMm={config.wireDiameterMm}
          zeroErrorMm={config.realLabMode ? config.screwGaugeZeroErrorMm : 0}
          onClose={() => setShowScrewGauge(false)}
        />
      )}

      {showTheory && <TheoryModal onClose={() => setShowTheory(false)} />}
    </LabDesk>
  );
}

export default function App({ startAt: exp, setExp }: {
  startAt: ExperimentId;
  setExp: (id: ExperimentId) => void;
}) {
  if (exp === 'solids') {
    return <SolidsLab onSwitchExperiment={setExp} />;
  }
  if (exp === 'bernoulli') {
    return <BernoulliLab onSwitchExperiment={setExp} />;
  }
  if (exp === 'venturi') {
    return <VenturiLab onSwitchExperiment={setExp} />;
  }
  if (exp === 'torricelli') {
    return <TorricelliLab onSwitchExperiment={setExp} />;
  }
  if (exp === 'archimedes') {
    return <ArchimedesLab onSwitchExperiment={setExp} />;
  }
  return <SearleLab onSwitchExperiment={setExp} />;
}
