export const ARCHIMEDES_G = 9.8; // m/s^2 (PTB standard)

export interface FluidPreset {
  id: string;
  name: string;
  densityKgM3: number;
  colorHex: string;
}

export const ARCHIMEDES_FLUIDS: FluidPreset[] = [
  { id: 'oil', name: 'Oil (850)', densityKgM3: 850, colorHex: '#d4a63a' },
  { id: 'water', name: 'Water (1000)', densityKgM3: 1000, colorHex: '#EE7022' },
  { id: 'seawater', name: 'Sea (1030)', densityKgM3: 1030, colorHex: '#D15C1C' },
  { id: 'brine', name: 'Brine (1250)', densityKgM3: 1250, colorHex: '#A3481F' },
];

export interface ArchimedesConfig {
  objectDensityKgM3: number; // 200..4000 kg/m^3
  fluidDensityKgM3: number; // 600..1500 kg/m^3
  objectVolumeLiters: number; // 0.4..1.6 L (1 L = 0.001 m^3)
}

export type FloatState = 'floats' | 'neutral' | 'sinks';

export interface ArchimedesResult {
  objectVolumeM3: number;
  objectMassKg: number;
  weightN: number; // W = ρ_obj · V_obj · g
  maxBuoyantN: number; // F_b,max = ρ_fluid · V_obj · g
  submergedFraction: number; // 0..1
  displacedVolumeM3: number; // V_disp
  displacedVolumeLiters: number;
  displacedMassKg: number; // m_disp = ρ_fluid · V_disp
  displacedMassGrams: number;
  buoyantForceN: number; // F_b = ρ_fluid · V_disp · g
  displacedWeightN: number; // equals F_b (Archimedes' principle)
  normalForceN: number; // floor reaction when sinking (W - F_b)
  apparentWeightN: number; // scale reading if hung from spring balance (W - F_b)
  state: FloatState;
  materialLabel: string;
  objectColorHex: string;
}

export function getObjectAppearance(rho: number): { label: string; colorHex: string } {
  if (rho < 450) return { label: 'Cork / Balsa', colorHex: '#c8a675' };
  if (rho < 750) return { label: 'Pine Wood', colorHex: '#a97946' };
  if (rho < 980) return { label: 'HDPE Plastic / Ice', colorHex: '#FFE7B6' };
  if (rho <= 1050) return { label: 'Neutral Polymer', colorHex: '#D8914A' };
  if (rho < 1800) return { label: 'Rubber / Acrylic', colorHex: '#4f5a66' };
  if (rho < 2900) return { label: 'Aluminium Block', colorHex: '#c6cdd6' };
  return { label: 'Iron / Brass Block', colorHex: '#b88e3d' };
}

export function computeArchimedes(cfg: ArchimedesConfig): ArchimedesResult {
  const g = ARCHIMEDES_G;
  const vObjM3 = cfg.objectVolumeLiters * 1e-3;
  const objectMassKg = cfg.objectDensityKgM3 * vObjM3;
  const weightN = objectMassKg * g;
  const maxBuoyantN = cfg.fluidDensityKgM3 * vObjM3 * g;

  const diff = cfg.objectDensityKgM3 - cfg.fluidDensityKgM3;
  let state: FloatState = 'neutral';
  let submergedFraction = 1.0;

  if (diff < -12) {
    state = 'floats';
    submergedFraction = Math.max(0.08, Math.min(1, cfg.objectDensityKgM3 / cfg.fluidDensityKgM3));
  } else if (diff > 12) {
    state = 'sinks';
    submergedFraction = 1.0;
  }

  const displacedVolumeM3 = vObjM3 * submergedFraction;
  const displacedVolumeLiters = displacedVolumeM3 * 1e3;
  const displacedMassKg = cfg.fluidDensityKgM3 * displacedVolumeM3;
  const displacedMassGrams = displacedMassKg * 1e3;
  const buoyantForceN = displacedMassKg * g;
  const normalForceN = state === 'sinks' ? Math.max(0, weightN - buoyantForceN) : 0;
  const apparentWeightN = Math.max(0, weightN - buoyantForceN);

  const app = getObjectAppearance(cfg.objectDensityKgM3);

  return {
    objectVolumeM3: vObjM3,
    objectMassKg,
    weightN,
    maxBuoyantN,
    submergedFraction,
    displacedVolumeM3,
    displacedVolumeLiters,
    displacedMassKg,
    displacedMassGrams,
    buoyantForceN,
    displacedWeightN: buoyantForceN,
    normalForceN,
    apparentWeightN,
    state,
    materialLabel: app.label,
    objectColorHex: app.colorHex,
  };
}
