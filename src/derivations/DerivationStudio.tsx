import 'katex/dist/katex.min.css';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import katex from 'katex';
import type { DerivationStep } from '../physics/derivations/types';
import { buildDerivationSteps as buildVenturiSteps } from '../physics/derivations/venturi';
import { buildDerivationSteps as buildBernoulliSteps } from '../physics/derivations/bernoulli';
import { buildDerivationSteps as buildTorricelliSteps } from '../physics/derivations/torricelli';
import { buildDerivationSteps as buildArchimedesSteps } from '../physics/derivations/archimedes';
import { buildDerivationSteps as buildSearleSteps } from '../physics/derivations/searle';
import { buildDerivationSteps as buildSolidsSteps } from '../physics/derivations/solids';
import { computeVenturi, type VenturiConfig } from '../physics/venturiPhysics';
import { computeBernoulli, type BernoulliConfig } from '../physics/bernoulliPhysics';
import { computeTorricelli, type TorricelliConfig } from '../physics/torricelliPhysics';
import { computeArchimedes, type ArchimedesConfig } from '../physics/archimedesPhysics';
import { computeWirePhysics, type LabConfig } from '../physics/searlePhysics';
import { computeSolidState, type SolidsConfig } from '../physics/solidsPhysics';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import './studio.css';

type StudioId = 'venturi' | 'bernoulli' | 'torricelli' | 'archimedes' | 'searle' | 'solids';

type StudioEntry = {
  id: StudioId;
  experiment: ExperimentId;
  chapter: string;
  title: string;
  question: string;
  formula: string;
  intro: string;
  note: string;
  build: () => DerivationStep[];
};

const venturiConfig: VenturiConfig = { fluidId: 'water', r1Cm: 5, r2Cm: 2.6, v1Ms: 1.2, p1KPa: 110 };
const bernoulliConfig: BernoulliConfig = { fluidId: 'water', d1Cm: 10, d2Cm: 7, h1M: 1, h2M: 1.4, v1Ms: 1.2, p1KPa: 120, dtSec: 0.4 };
const torricelliConfig: TorricelliConfig = { h1M: 2.4, h2M: 0.8, fluidDensityKgM3: 1000 };
const archimedesConfig: ArchimedesConfig = { objectDensityKgM3: 650, fluidDensityKgM3: 1000, objectVolumeLiters: 1 };
const searleConfig: LabConfig = { materialId: 'steel', wireLengthM: 1.5, wireDiameterMm: 0.36, slottedCount: 3, realLabMode: false, zeroErrorDivs: 2, screwGaugeZeroErrorMm: 0.02 };
const solidsConfig: SolidsConfig = { solidClass: 'crystalline', temperatureC: 480 };

const studioEntries: StudioEntry[] = [
  {
    id: 'venturi', experiment: 'venturi', chapter: 'Chapter 5 / Fluid dynamics', title: 'Why does pressure fall in a narrow pipe?',
    question: 'Water enters a wide section and passes through a narrow throat. Where does the energy go?',
    formula: 'P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂',
    intro: 'We compare the same water at two points. First we name the push, motion, and height energy. Then we watch the narrow throat make the water move faster.',
    note: 'This is the textbook Bernoulli relation connected to a Venturi meter.',
    build: () => buildVenturiSteps(venturiConfig, computeVenturi(venturiConfig)),
  },
  {
    id: 'bernoulli', experiment: 'bernoulli', chapter: 'Chapter 5 / Fluid dynamics', title: 'How is Bernoulli energy shared?',
    question: 'A moving fluid can trade pressure energy, motion energy, and height energy.',
    formula: 'P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂',
    intro: 'Think of one small packet of water. It does not create energy; it moves the same total energy between pressure, speed, and height.',
    note: 'Use this derivation when the pipe changes width, height, or speed.',
    build: () => buildBernoulliSteps(bernoulliConfig, computeBernoulli(bernoulliConfig)),
  },
  {
    id: 'torricelli', experiment: 'torricelli', chapter: 'Chapter 5 / Fluid dynamics', title: 'Why does water shoot from a tank?',
    question: 'The water above a hole provides the height that becomes exit speed.',
    formula: 'v₂ = √(2g(h₁ − h₂))',
    intro: 'We start with the depth of water above the hole. Gravity pulls the water down, and that height becomes the speed of the jet.',
    note: 'The density cancels here, so the ideal exit speed does not depend on the liquid density.',
    build: () => buildTorricelliSteps(torricelliConfig, computeTorricelli(torricelliConfig)),
  },
  {
    id: 'archimedes', experiment: 'archimedes', chapter: 'Chapter 5 / Properties of matter', title: 'Where does buoyancy come from?',
    question: 'Why can water push an object upward?',
    formula: 'Fᵦ = ρfluid g Vdisplaced',
    intro: 'Water pressure is stronger deeper down. The bottom push wins over the top push, creating one upward force.',
    note: 'Only the volume under water counts as displaced volume.',
    build: () => buildArchimedesSteps(archimedesConfig, computeArchimedes(archimedesConfig)),
  },
  {
    id: 'searle', experiment: 'searle', chapter: 'Chapter 5 / Elasticity', title: 'How do we measure stiffness?',
    question: 'How can a tiny extension tell us how stiff a wire is?',
    formula: 'Y = FL / AΔL',
    intro: 'We pull a known force, measure the wire length and thickness, and watch the micrometer measure the tiny extension.',
    note: 'A larger Young\'s modulus means the material resists stretching more strongly.',
    build: () => buildSearleSteps(searleConfig, computeWirePhysics(searleConfig, 0, false)),
  },
  {
    id: 'solids', experiment: 'solids', chapter: 'Chapter 4 / Solids', title: 'What does heating do inside a solid?',
    question: 'Why do particles vibrate more when temperature rises?',
    formula: 'Eth = kB T',
    intro: 'Temperature is not just a number on a thermometer. It is a measure of microscopic energy moving through the particles.',
    note: 'The heating curve draws the material changing as the temperature slider moves.',
    build: () => buildSolidsSteps(solidsConfig, computeSolidState(solidsConfig)),
  },
];

function formatValue(value: number | string) {
  return typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 4 }) : value;
}

function DerivationVisual({ id, step }: { id: StudioId; step: DerivationStep }) {
  const target = step.sceneTargetId;
  if (id === 'venturi' || id === 'bernoulli') {
    return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Animated pipe showing pressure and speed changing">
      <defs><linearGradient id="studio-water" x1="0" x2="1"><stop offset="0" stopColor="#90a4ae"/><stop offset="1" stopColor="#cfd8dc"/></linearGradient></defs>
      <path className="studio-pipe" d="M42 82 H205 C255 82 270 132 318 132 C366 132 385 82 435 82 H598 V218 H435 C385 218 366 168 318 168 C270 168 255 218 205 218 H42 Z" />
      <path className="studio-water" d="M42 103 H205 C248 103 267 153 318 153 C369 153 388 103 435 103 H598 V197 H435 C388 197 369 147 318 147 C267 147 248 197 205 197 H42 Z" />
      {Array.from({ length: 10 }, (_, index) => <circle key={index} className="studio-flow-dot" cx={70 + index * 55} cy={150} r="4" style={{ animationDelay: `${index * -0.24}s` }} />)}
      <g className={target === 'inlet' ? 'studio-callout is-active' : 'studio-callout'}><line x1="120" y1="65" x2="120" y2="35"/><text x="92" y="25">wide inlet</text><text x="105" y="55">v₁</text></g>
      <g className={target === 'throat' || target === 'outlet' ? 'studio-callout is-active' : 'studio-callout'}><line x1="318" y1="118" x2="318" y2="35"/><text x="286" y="25">narrow throat</text><text x="305" y="108">v₂</text></g>
      <text className="studio-caption" x="28" y="274">same water • smaller area → faster flow → less pressure</text>
    </svg>;
  }
  if (id === 'torricelli') {
    return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Tank with water jet leaving an orifice">
      <path className="studio-tank" d="M140 38 V238 H390 V38"/><path className="studio-fluid" d="M143 92 H387 V238 H143 Z"/>
      <path className="studio-jet" d="M390 206 C470 208 520 236 588 263"/><circle className="studio-orifice" cx="390" cy="206" r="7"/>
      <line className={target === 'surface' ? 'studio-measure is-active' : 'studio-measure'} x1="112" y1="92" x2="112" y2="206"/><text x="72" y="155">h₁ − h₂</text>
      <text className={target === 'orifice' ? 'studio-label is-active' : 'studio-label'} x="400" y="195">hole / v₂</text><text className="studio-caption" x="28" y="274">height above the hole becomes jet speed</text>
    </svg>;
  }
  if (id === 'archimedes') {
    return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Block floating in water with upward buoyant force">
      <path className="studio-tank" d="M110 42 V242 H530 V42"/><path className="studio-fluid" d="M113 110 H527 V242 H113 Z"/>
      <rect className={target === 'object' ? 'studio-object is-active' : 'studio-object'} x="276" y="89" width="88" height="88" rx="8"/><line className={target === 'buoyancy' || target === 'liquid' ? 'studio-force is-active' : 'studio-force'} x1="320" y1="215" x2="320" y2="176"/><polygon className="studio-arrow" points="320,162 311,180 329,180"/><text x="335" y="185">Fᵦ up</text><text className="studio-caption" x="28" y="274">deeper water pushes harder → one net force upward</text>
    </svg>;
  }
  if (id === 'searle') {
    return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Wire stretching under a hanging load">
      <line className="studio-frame" x1="180" y1="36" x2="460" y2="36"/><line className="studio-frame" x1="230" y1="36" x2="230" y2="66"/><line className="studio-frame" x1="410" y1="36" x2="410" y2="66"/>
      <line className={target === 'wire' ? 'studio-wire is-active' : 'studio-wire'} x1="230" y1="66" x2="230" y2="206"/><line className="studio-reference" x1="410" y1="66" x2="410" y2="194"/><rect className={target === 'hanger' ? 'studio-object is-active' : 'studio-object'} x="204" y="206" width="52" height="28" rx="4"/><line className={target === 'micrometer' ? 'studio-measure is-active' : 'studio-measure'} x1="206" y1="257" x2="252" y2="257"/><text x="267" y="262">ΔL</text><text className="studio-caption" x="28" y="274">force pulls down • micrometer measures the tiny change in length</text>
    </svg>;
  }
  return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Particles vibrating as temperature rises">
    <g className={target === 'lattice' ? 'studio-lattice is-active' : 'studio-lattice'}>{Array.from({ length: 20 }, (_, index) => { const x = 190 + (index % 5) * 64; const y = 66 + Math.floor(index / 5) * 44; return <circle key={index} cx={x} cy={y} r="11" style={{ animationDelay: `${index * -0.12}s` }}/>; })}</g>
    <path className="studio-curve" d="M110 235 C185 220 205 206 280 200 S390 168 500 105"/><circle className="studio-curve-dot" cx="500" cy="105" r="7"/><text className="studio-caption" x="28" y="274">more thermal energy → larger particle motion</text>
  </svg>;
}

const termNames: Record<string, string> = {
  p1: 'P₁: inlet pressure', ke1: '½ρv₁²: inlet motion', pe1: 'ρgh₁: inlet height',
  p2: 'P₂: throat pressure', ke2: '½ρv₂²: throat motion', pe2: 'ρgh₂: throat height',
  speed: 'v₂: exit speed', gravity: '2g: gravity', head: 'h₁ − h₂: water depth',
  force: 'Fᵦ: upward force', density: 'ρ: liquid density', volume: 'Vdisp: pushed-aside volume',
  youngs: 'Y: wire stiffness', length: 'L: original length', area: 'A: wire area', extension: 'ΔL: extension',
  energy: 'Eth: thermal energy', kb: 'kB: energy per kelvin', temperature: 'T: temperature',
};

function StudioTermBadge({ x, y, label, active }: { x: number; y: number; label: string; active: boolean }) {
  return <g className={`studio-live-label ${active ? 'is-active' : ''}`} transform={`translate(${x} ${y})`}>
    <rect width="174" height="27" rx="5" />
    <text x="10" y="18">{label}</text>
  </g>;
}

function SynchronizedVisual({ id, step, index, total }: { id: StudioId; step: DerivationStep; index: number; total: number }) {
  const target = step.sceneTargetId;
  const progress = Math.min(1, (index + 1) / Math.max(total, 1));
  const label = termNames[step.termId] ?? step.termLabel ?? step.termId;
  const stageClass = `studio-visual studio-synced studio-progress-${index + 1}`;
  if (id === 'venturi' || id === 'bernoulli') {
    const inletActive = target === 'inlet';
    const throatActive = target === 'throat' || target === 'outlet';
    const scale = 0.88 + progress * 0.12;
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. Wide inlet and narrow throat are linked to this equation step.`}>
      <defs><linearGradient id="studio-water-synced" x1="0" x2="1"><stop offset="0" stopColor="#90a4ae"/><stop offset="1" stopColor="#cfd8dc"/></linearGradient></defs>
      <g className="studio-apparatus" style={{ transform: `scale(${scale})`, transformOrigin: '320px 150px' }}>
        <path className="studio-pipe" d="M42 82 H205 C255 82 270 132 318 132 C366 132 385 82 435 82 H598 V218 H435 C385 218 366 168 318 168 C270 168 255 218 205 218 H42 Z" />
        <path className="studio-water" d="M42 103 H205 C248 103 267 153 318 153 C369 153 388 103 435 103 H598 V197 H435 C388 197 369 147 318 147 C267 147 248 197 205 197 H42 Z" />
        {Array.from({ length: 10 }, (_, dot) => <circle key={dot} className="studio-flow-dot" cx={70 + dot * 55} cy={150} r="4" style={{ animationDelay: `${dot * -0.24}s`, animationDuration: `${Math.max(0.8, 2.7 - progress * 1.6)}s` }} />)}
      </g>
      <g className={`studio-physics-overlay ${step.termId === 'p1' ? 'is-visible' : ''}`}><line x1="76" y1="128" x2="170" y2="128"/><polygon points="170,128 154,120 154,136"/><text x="76" y="118">pressure push P₁</text></g>
      <g className={`studio-physics-overlay ${step.termId === 'p2' ? 'is-visible' : ''}`}><line x1="560" y1="128" x2="470" y2="128"/><polygon points="470,128 486,120 486,136"/><text x="448" y="118">pressure push P₂</text></g>
      <g className={`studio-physics-overlay ${step.termId === 'ke1' || step.termId === 'ke2' ? 'is-visible studio-speed-overlay' : ''}`}><line x1={step.termId === 'ke1' ? 78 : 290} y1="177" x2={step.termId === 'ke1' ? 174 : 356} y2="177"/><polygon points={step.termId === 'ke1' ? '174,177 158,169 158,185' : '356,177 340,169 340,185'}/><text x={step.termId === 'ke1' ? 80 : 286} y="197">motion energy</text></g>
      <g className={`studio-physics-overlay ${step.termId === 'pe1' || step.termId === 'pe2' ? 'is-visible' : ''}`}><line x1="205" y1="82" x2="205" y2="218"/><line x1="197" y1="82" x2="213" y2="82"/><line x1="197" y1="218" x2="213" y2="218"/><text x="216" y="154">height h</text></g>
      <StudioTermBadge x={42} y={12} label="wide inlet: A₁ / v₁" active={inletActive} />
      <StudioTermBadge x={424} y={12} label="throat: A₂ / v₂" active={throatActive} />
      <StudioTermBadge x={232} y={246} label={label} active />
      <text className="studio-caption" x="28" y="294">same water • smaller area → faster flow → less pressure</text>
    </svg>;
  }
  if (id === 'torricelli') {
    const surface = 207 - progress * 112;
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. The water depth and jet are animated for this step.`}>
      <path className="studio-tank" d="M140 38 V238 H390 V38"/><path className="studio-fluid studio-apparatus" style={{ transition: 'd 800ms ease' }} d={`M143 ${surface} H387 V238 H143 Z`} />
      <path className="studio-jet studio-apparatus" style={{ opacity: step.termId === 'speed' ? 1 : Math.max(.15, progress * .35) }} d="M390 206 C470 208 520 236 588 263"/><circle className="studio-orifice" cx="390" cy="206" r="7"/>
      <g className={`studio-physics-overlay ${step.termId === 'gravity' ? 'is-visible' : ''}`}><line x1="430" y1="82" x2="430" y2="132"/><polygon points="430,148 421,130 439,130"/><text x="442" y="116">gravity g</text></g>
      <line className={`studio-measure ${target === 'surface' ? 'is-active' : ''}`} x1="112" y1={surface} x2="112" y2="206"/><StudioTermBadge x={32} y={12} label="tank surface: h₁" active={target === 'surface'} /><StudioTermBadge x={400} y={12} label="hole: h₂ / v₂" active={target === 'orifice'} /><StudioTermBadge x={232} y={246} label={label} active /><text className="studio-caption" x="28" y="294">height above the hole becomes jet speed</text>
    </svg>;
  }
  if (id === 'archimedes') {
    const objectY = 38 + progress * 53;
    const arrowY = objectY + 87;
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. The block enters the water and the upward force appears.`}>
      <path className="studio-tank" d="M110 42 V242 H530 V42"/><path className="studio-fluid" d="M113 110 H527 V242 H113 Z"/>
      <rect className={`studio-object studio-apparatus ${target === 'object' ? 'is-active' : ''}`} style={{ transition: 'y 850ms ease' }} x="276" y={objectY} width="88" height="88" rx="8"/>
      <line className={`studio-force ${target === 'buoyancy' || target === 'liquid' ? 'is-active' : ''}`} x1="320" y1={arrowY} x2="320" y2={arrowY - 38}/><polygon className="studio-arrow" points={`320,${arrowY - 52} 311,${arrowY - 34} 329,${arrowY - 34}`}/>
      <g className={`studio-physics-overlay ${step.termId === 'density' ? 'is-visible' : ''}`}><line x1="170" y1="122" x2="170" y2="190"/><polygon points="170,204 161,186 179,186"/><text x="184" y="166">pressure grows with depth</text></g>
      <g className={`studio-physics-overlay ${step.termId === 'gravity' ? 'is-visible' : ''}`}><line x1="420" y1="66" x2="420" y2="112"/><polygon points="420,128 411,110 429,110"/><text x="433" y="95">weight</text></g>
      <StudioTermBadge x={36} y={12} label="liquid: ρ" active={target === 'liquid'} /><StudioTermBadge x={430} y={12} label="object: Vdisp" active={target === 'object'} /><StudioTermBadge x={232} y={246} label={label} active /><text className="studio-caption" x="28" y="294">deeper water pushes harder → one net force upward</text>
    </svg>;
  }
  if (id === 'searle') {
    const wireEnd = 88 + progress * 118;
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. The wire extends as force and measurement terms appear.`}>
      <line className="studio-frame" x1="180" y1="36" x2="460" y2="36"/><line className="studio-frame" x1="230" y1="36" x2="230" y2="66"/><line className="studio-frame" x1="410" y1="36" x2="410" y2="66"/>
      <line className={`studio-wire studio-apparatus ${target === 'wire' ? 'is-active' : ''}`} style={{ transition: 'y2 850ms ease' }} x1="230" y1="66" x2="230" y2={wireEnd}/><line className="studio-reference" x1="410" y1="66" x2="410" y2="194"/><rect className={`studio-object ${target === 'hanger' ? 'is-active' : ''}`} x="204" y={wireEnd} width="52" height="28" rx="4"/><line className={`studio-measure ${target === 'micrometer' ? 'is-active' : ''}`} x1="206" y1="257" x2="252" y2="257"/>
      <g className={`studio-physics-overlay ${step.termId === 'force' ? 'is-visible' : ''}`}><line x1="180" y1={wireEnd - 12} x2="180" y2={wireEnd + 25}/><polygon points={`180,${wireEnd + 38} 171,${wireEnd + 20} 189,${wireEnd + 20}`}/><text x="80" y={wireEnd + 22}>pulling force F</text></g>
      <StudioTermBadge x={36} y={12} label="wire: L / A" active={target === 'wire'} /><StudioTermBadge x={430} y={12} label="load: F" active={target === 'hanger'} /><StudioTermBadge x={232} y={246} label={label} active /><text className="studio-caption" x="28" y="294">force pulls down • micrometer measures ΔL</text>
    </svg>;
  }
  const dotX = 158 + progress * 340;
  const dotY = 225 - progress * 120;
  return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. Particles vibrate while the heating curve advances.`}>
    <g className={`studio-lattice studio-apparatus ${target === 'lattice' ? 'is-active' : ''}`} style={{ transform: `scale(${1 + progress * .08})`, transformOrigin: '320px 125px', animationDuration: `${Math.max(.45, 1.55 - progress)}s` }}>{Array.from({ length: 20 }, (_, dot) => { const x = 190 + (dot % 5) * 64; const y = 66 + Math.floor(dot / 5) * 44; return <circle key={dot} cx={x} cy={y} r="11" style={{ animationDelay: `${dot * -.12}s` }}/>; })}</g>
    <path className="studio-curve" d="M110 235 C185 220 205 206 280 200 S390 168 500 105"/><circle className="studio-curve-dot studio-apparatus" style={{ transition: 'cx 900ms ease, cy 900ms ease' }} cx={dotX} cy={dotY} r="7"/><StudioTermBadge x={36} y={12} label="solid particles" active={target === 'lattice'} /><StudioTermBadge x={430} y={12} label="heating curve" active /><StudioTermBadge x={232} y={246} label={label} active /><text className="studio-caption" x="28" y="294">more thermal energy → larger particle motion</text>
  </svg>;
}

function StepEquation({ step, index }: { step: DerivationStep; index: number }) {
  const html = useMemo(() => katex.renderToString(step.latex, {
    displayMode: true,
    throwOnError: false,
    strict: 'ignore',
    trust: context => context.command === '\\htmlClass' || context.command === '\\htmlId',
  }), [step.latex]);
  return <div className="studio-equation" data-active-term={step.termId} aria-label={`Equation step ${index + 1}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function DerivationStudio() {
  const [selectedId, setSelectedId] = useState<StudioId>('venturi');
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const entry = studioEntries.find(item => item.id === selectedId) ?? studioEntries[0];
  const steps = useMemo(() => entry.build(), [entry]);
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const complete = stepIndex >= steps.length - 1;

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update(); query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  useEffect(() => { setStepIndex(0); setPlaying(false); setWhyOpen(false); }, [selectedId]);
  useEffect(() => {
    if (!playing || reducedMotion || complete) return;
    const timer = window.setTimeout(() => setStepIndex(current => Math.min(current + 1, steps.length - 1)), 2400);
    return () => window.clearTimeout(timer);
  }, [playing, reducedMotion, complete, steps.length, stepIndex]);

  const select = (id: StudioId) => setSelectedId(id);
  const next = () => { if (complete) setPlaying(false); else setStepIndex(current => Math.min(current + 1, steps.length - 1)); };
  const previous = () => setStepIndex(current => Math.max(0, current - 1));
  const replay = () => { setStepIndex(0); setPlaying(!reducedMotion); };

  return <main className="studio-page">
    <section className="studio-hero margin">
      <div><span className="studio-kicker"><Sparkles size={15}/> Derivation Studio / learn by seeing</span><h1>Make the equation<br/><em>move.</em></h1><p>Choose a textbook derivation. Learn every symbol in plain words, watch the physical cause change, and build the formula one step at a time.</p></div>
      <div className="studio-hero-note"><BookOpen size={18}/><b>Not another lab mode</b><span>This is a quiet practice room for the mathematics behind selected experiments.</span></div>
    </section>
    <div className="studio-layout margin">
      <aside className="studio-library" aria-label="Derivation library"><div className="studio-library-head"><span>Textbook derivations</span><small>{studioEntries.length} visual lessons</small></div>{studioEntries.map(item => <button type="button" key={item.id} className={`studio-library-item ${item.id === selectedId ? 'is-selected' : ''}`} onClick={() => select(item.id)}><span className="studio-index">{String(studioEntries.indexOf(item) + 1).padStart(2, '0')}</span><span><b>{item.title}</b><small>{item.chapter}</small></span><ArrowRight size={15}/></button>)}<div className="studio-library-foot">Each lesson is tied to the equation used in its chapter. The related 3D experiment stays separate.</div></aside>
      <section className="studio-workbench" aria-live="polite">
        <header className="studio-workbench-head"><div><span className="studio-kicker">{entry.chapter}</span><h2>{entry.title}</h2><p>{entry.question}</p></div><a className="studio-open-experiment" href={`/lab?experiment=${entry.experiment}`}>Open experiment <ArrowRight size={16}/></a></header>
        <div className="studio-intro"><span>Before the symbols</span><p>{entry.intro}</p><small>{entry.note}</small></div>
        <div className="studio-stage"><div className="studio-stage-head"><span>Cause → change → result</span><strong>Step {stepIndex + 1} of {steps.length}</strong></div><SynchronizedVisual id={entry.id} step={step} index={stepIndex} total={steps.length}/><div className="studio-stage-reading"><b>{step.termLabel ?? step.termId}</b><span>{step.simpleExplanation ?? step.narration}</span></div></div>
        <div className="studio-equation-card"><div className="studio-equation-head"><span>Build the formula</span><small>Active term is highlighted in the picture and equation</small></div><StepEquation step={step} index={stepIndex}/><div className="studio-value"><b>{formatValue(step.value)}</b><span>{step.unit}</span></div></div>
        <div className="studio-step-strip" aria-label="Derivation steps">{steps.map((item, index) => <button type="button" key={item.termId} className={index === stepIndex ? 'is-active' : index < stepIndex ? 'is-done' : ''} onClick={() => { setStepIndex(index); setPlaying(false); }}><span>{index + 1}</span><b>{item.termId}</b><small>{item.termLabel?.split(' — ')[0] ?? item.termId}</small></button>)}</div>
        <div className="studio-learning"><div><button type="button" className="studio-why-button" onClick={() => setWhyOpen(open => !open)}>Why did this step happen? {whyOpen ? '−' : '+'}</button>{whyOpen && <p>{step.why ?? 'This step names one physical quantity before we combine it with the others.'}</p>}</div><div className="studio-controls"><button type="button" onClick={previous} disabled={stepIndex === 0}><ChevronLeft size={16}/> Previous</button><button type="button" className="studio-play" onClick={() => { if (complete) replay(); else setPlaying(active => !active); }}>{playing ? <Pause size={16}/> : <Play size={16}/>} {playing ? 'Pause story' : complete ? 'Replay story' : 'Play story'}</button><button type="button" onClick={next} disabled={complete}>Next <ChevronRight size={16}/></button><button type="button" onClick={replay} aria-label="Reset derivation"><RotateCcw size={15}/></button></div></div>
        {complete && <div className="studio-complete"><strong>You have seen the whole chain.</strong><span>Now open the experiment and change one parameter to see the same relationship respond in 3D.</span><a href={`/lab?experiment=${entry.experiment}`}>Try it in the lab <ArrowRight size={16}/></a></div>}
      </section>
    </div>
  </main>;
}
