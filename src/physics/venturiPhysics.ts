export const VENTURI_G = 9.8; // m/s^2 (PTB standard)

export type VenturiFluidId = 'water' | 'oil' | 'glycerine';

export interface VenturiFluid {
  id: VenturiFluidId;
  name: string;
  densityKgM3: number;
  colorHex: string;
}

export const VENTURI_FLUIDS: Record<VenturiFluidId, VenturiFluid> = {
  water: { id: 'water', name: 'Water', densityKgM3: 1000, colorHex: '#EE7022' },
  oil: { id: 'oil', name: 'Oil', densityKgM3: 850, colorHex: '#c7972b' },
  glycerine: { id: 'glycerine', name: 'Glycerine', densityKgM3: 1260, colorHex: '#A3481F' },
};

export interface VenturiConfig {
  fluidId: VenturiFluidId;
  r1Cm: number; // Wide section radius (fixed or adjustable, default 5.0 cm)
  r2Cm: number; // Narrow throat radius (1.8..4.4 cm)
  v1Ms: number; // Fluid speed at wide section A₁ (0.4..3.5 m/s)
  p1KPa: number; // Inlet static pressure P₁ (50..180 kPa)
}

export interface VenturiResult {
  rho: number;
  a1M2: number;
  a2M2: number;
  a1Cm2: number;
  a2Cm2: number;
  areaRatio: number; // A₁ / A₂
  flowRateM3S: number;
  flowRateLs: number;
  v1Ms: number;
  v2Ms: number;
  p1Pa: number;
  p2Pa: number;
  p1KPa: number;
  p2KPa: number;
  deltaPPa: number; // P₁ - P₂ = ½ρ(v₂² - v₁²)
  deltaPKPa: number;
  head1M: number; // P₁ / (ρg)
  head2M: number; // P₂ / (ρg)
  deltaHM: number; // Δh = ΔP / (ρg)
  deltaHCm: number;
  lowPressureWarning: boolean;
}

export function computeVenturi(cfg: VenturiConfig): VenturiResult {
  const rho = VENTURI_FLUIDS[cfg.fluidId].densityKgM3;
  const r1M = cfg.r1Cm * 0.01;
  const r2M = Math.min(cfg.r1Cm - 0.3, cfg.r2Cm) * 0.01;
  const a1M2 = Math.PI * r1M * r1M;
  const a2M2 = Math.PI * r2M * r2M;
  const areaRatio = a1M2 / a2M2;

  const v1Ms = cfg.v1Ms;
  const flowRateM3S = a1M2 * v1Ms;
  const v2Ms = flowRateM3S / a2M2;

  const deltaPPa = 0.5 * rho * (v2Ms * v2Ms - v1Ms * v1Ms);
  const p1Pa = cfg.p1KPa * 1000;
  const p2Pa = p1Pa - deltaPPa;

  const head1M = p1Pa / (rho * VENTURI_G);
  const head2M = Math.max(0, p2Pa / (rho * VENTURI_G));
  const deltaHM = deltaPPa / (rho * VENTURI_G);

  return {
    rho,
    a1M2,
    a2M2,
    a1Cm2: a1M2 * 1e4,
    a2Cm2: a2M2 * 1e4,
    areaRatio,
    flowRateM3S,
    flowRateLs: flowRateM3S * 1000,
    v1Ms,
    v2Ms,
    p1Pa,
    p2Pa,
    p1KPa: cfg.p1KPa,
    p2KPa: p2Pa / 1000,
    deltaPPa,
    deltaPKPa: deltaPPa / 1000,
    head1M,
    head2M,
    deltaHM,
    deltaHCm: deltaHM * 100,
    lowPressureWarning: p2Pa < 5000,
  };
}
