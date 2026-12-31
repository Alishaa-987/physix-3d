export type FluidId = 'water' | 'oil' | 'glycerine';

export interface FluidPreset {
  id: FluidId;
  name: string;
  densityKgM3: number;
  colorHex: string;
  highlightHex: string;
  note: string;
}

export const FLUID_PRESETS: Record<FluidId, FluidPreset> = {
  water: {
    id: 'water',
    name: 'Ideal Water',
    densityKgM3: 1000,
    colorHex: '#90a4ae',
    highlightHex: '#cfd8dc',
    note: 'Standard textbook fluid (ρ = 1000 kg/m³)',
  },
  oil: {
    id: 'oil',
    name: 'Light Oil',
    densityKgM3: 850,
    colorHex: '#c7972b',
    highlightHex: '#ebd070',
    note: 'Lower density (ρ = 850 kg/m³)',
  },
  glycerine: {
    id: 'glycerine',
    name: 'Glycerine (Idealized)',
    densityKgM3: 1260,
    colorHex: '#A3481F',
    highlightHex: '#F19455',
    note: 'Higher density (ρ = 1260 kg/m³)',
  },
};

export const BERNOULLI_G = 9.8; // m/s^2 (PTB / PCTB Class 11 standard)

export interface BernoulliConfig {
  fluidId: FluidId;
  d1Cm: number; // Lower/inlet diameter (cm)
  d2Cm: number; // Upper/outlet diameter (cm)
  h1M: number; // Height of End 1 centerline above reference datum (m)
  h2M: number; // Height of End 2 centerline above reference datum (m)
  v1Ms: number; // Inlet fluid velocity v1 (m/s)
  p1KPa: number; // Inlet static pressure P1 (kPa)
  dtSec: number; // Time interval Δt for fluid packet (s)
}

export interface BernoulliResult {
  rho: number;
  a1M2: number;
  a2M2: number;
  v1Ms: number;
  v2Ms: number;
  flowRateM3S: number; // Q = A1*v1 = A2*v2
  flowRateLs: number; // Liters / second
  p1Pa: number;
  p2Pa: number;
  p1KPa: number;
  p2KPa: number;
  // Energy densities (J/m^3 = Pa)
  ke1: number;
  ke2: number;
  pe1: number;
  pe2: number;
  total1: number;
  total2: number;
  // Work-energy derivation quantities in time Δt
  dx1M: number;
  dx2M: number;
  volumeM3: number;
  massKg: number;
  f1N: number;
  f2N: number;
  w1J: number;
  w2J: number;
  netWorkJ: number;
  deltaKEJ: number;
  deltaPEJ: number;
  lowPressureWarning: boolean; // P2 <= 0 (vacuum/cavitation limit in real pipe)
  // Static pressure heads (m) for piezometer standpipe columns
  head1M: number;
  head2M: number;
}

export function computeBernoulli(cfg: BernoulliConfig): BernoulliResult {
  const fluid = FLUID_PRESETS[cfg.fluidId];
  const rho = fluid.densityKgM3;
  const g = BERNOULLI_G;

  const r1 = (cfg.d1Cm * 0.01) / 2;
  const r2 = (cfg.d2Cm * 0.01) / 2;
  const a1M2 = Math.PI * r1 * r1;
  const a2M2 = Math.PI * r2 * r2;

  const v1Ms = cfg.v1Ms;
  // Equation of continuity: A1 * v1 = A2 * v2
  const flowRateM3S = a1M2 * v1Ms;
  const v2Ms = flowRateM3S / a2M2;
  const flowRateLs = flowRateM3S * 1000;

  const p1Pa = cfg.p1KPa * 1000;
  const ke1 = 0.5 * rho * v1Ms * v1Ms;
  const ke2 = 0.5 * rho * v2Ms * v2Ms;
  const pe1 = rho * g * cfg.h1M;
  const pe2 = rho * g * cfg.h2M;

  const total1 = p1Pa + ke1 + pe1;
  // Bernoulli's equation: P2 = total1 - (1/2)ρv2² - ρgh2
  const p2Pa = total1 - ke2 - pe2;
  const total2 = p2Pa + ke2 + pe2;

  // Fluid packet moved in Δt
  const dx1M = v1Ms * cfg.dtSec;
  const dx2M = v2Ms * cfg.dtSec;
  const volumeM3 = a1M2 * dx1M; // equals a2M2 * dx2M
  const massKg = rho * volumeM3;

  // Forces & Work done
  const f1N = p1Pa * a1M2;
  const f2N = p2Pa * a2M2;
  const w1J = f1N * dx1M;
  const w2J = -f2N * dx2M;
  const netWorkJ = w1J + w2J;
  const deltaKEJ = 0.5 * massKg * (v2Ms * v2Ms - v1Ms * v1Ms);
  const deltaPEJ = massKg * g * (cfg.h2M - cfg.h1M);

  return {
    rho,
    a1M2,
    a2M2,
    v1Ms,
    v2Ms,
    flowRateM3S,
    flowRateLs,
    p1Pa,
    p2Pa,
    p1KPa: cfg.p1KPa,
    p2KPa: p2Pa / 1000,
    ke1,
    ke2,
    pe1,
    pe2,
    total1,
    total2,
    dx1M,
    dx2M,
    volumeM3,
    massKg,
    f1N,
    f2N,
    w1J,
    w2J,
    netWorkJ,
    deltaKEJ,
    deltaPEJ,
    lowPressureWarning: p2Pa < 5000,
    head1M: Math.max(0, p1Pa / (rho * g)),
    head2M: Math.max(0, p2Pa / (rho * g)),
  };
}
