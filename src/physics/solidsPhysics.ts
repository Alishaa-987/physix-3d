export type SolidClassId = 'crystalline' | 'amorphous' | 'polymeric';

export interface SolidClassSpec {
  id: SolidClassId;
  name: string;
  shortName: string;
  examples: string;
  orderLabel: string;
  meltingType: string;
  meltingStartC: number;
  meltingEndC: number; // sharp if equal to meltingStartC
  unitCellNote: string;
  isotropy: string;
  accentHex: string;
}

export const SOLID_CLASSES: Record<SolidClassId, SolidClassSpec> = {
  crystalline: {
    id: 'crystalline',
    name: 'Crystalline Solids',
    shortName: 'Crystalline',
    examples: 'NaCl, Quartz, Diamond, Copper (Cu)',
    orderLabel: 'Strict Long-Range 3D Periodic Order',
    meltingType: 'Sharp & Definite Melting Point (Tₘ = 801 °C)',
    meltingStartC: 801,
    meltingEndC: 801,
    unitCellNote: 'Repeating Unit Cell (a = 0.564 nm)',
    isotropy: 'Anisotropic (cleavage planes)',
    accentHex: '#5B1A03',
  },
  amorphous: {
    id: 'amorphous',
    name: 'Amorphous (Glassy) Solids',
    shortName: 'Amorphous',
    examples: 'Glass (SiO₂), Plastics, Tar, Wax',
    orderLabel: 'No Long-Range Order (Random Network)',
    meltingType: 'No Sharp Tₘ — Softens Gradually (550–950 °C)',
    meltingStartC: 550,
    meltingEndC: 950,
    unitCellNote: 'Short-range order only (frozen liquid)',
    isotropy: 'Isotropic',
    accentHex: '#9e1c1c',
  },
  polymeric: {
    id: 'polymeric',
    name: 'Polymeric Solids',
    shortName: 'Polymeric',
    examples: 'Polythene, Nylon, Rubber, Cellulose',
    orderLabel: 'Intermediate (Crystallites + Amorphous Chains)',
    meltingType: 'Softening Range (110–185 °C)',
    meltingStartC: 110,
    meltingEndC: 185,
    unitCellNote: 'Long monomer chains [–CH₂–CH₂–]ₙ',
    isotropy: 'Semi-crystalline / Elastic',
    accentHex: '#A44612',
  },
};

export interface SolidsConfig {
  solidClass: SolidClassId;
  temperatureC: number; // 25..1050 °C
}

export type SolidPhaseState = 'Rigid Solid' | 'Softening (Viscoelastic)' | 'Molten Liquid';

export interface SolidsResult {
  spec: SolidClassSpec;
  phase: SolidPhaseState;
  orderIndex: number; // 1.0 = perfect lattice, 0.0 = liquid
  vibrationAmp: number; // relative atomic thermal agitation (0.01..0.38)
  fluidity: number; // 0 = rigid, 1 = freely flowing melt
  thermalEnergyEv: number; // k_B * T in meV
  heatingCurve: Array<{ heatQ: number; tempC: number }>;
}

export function computeSolidState(cfg: SolidsConfig): SolidsResult {
  const spec = SOLID_CLASSES[cfg.solidClass];
  const t = cfg.temperatureC;
  const tK = t + 273.15;
  // k_B * T in meV (k_B = 8.617e-5 eV/K = 0.08617 meV/K)
  const thermalEnergyEv = tK * 0.08617;

  let phase: SolidPhaseState = 'Rigid Solid';
  let fluidity = 0;
  let orderIndex = 1.0;

  if (cfg.solidClass === 'crystalline') {
    if (t < spec.meltingStartC) {
      phase = 'Rigid Solid';
      fluidity = 0;
      orderIndex = Math.max(0.88, 1.0 - (t / spec.meltingStartC) * 0.1);
    } else {
      phase = 'Molten Liquid';
      fluidity = 1.0;
      orderIndex = 0.05;
    }
  } else if (cfg.solidClass === 'amorphous') {
    if (t < spec.meltingStartC) {
      phase = 'Rigid Solid';
      fluidity = 0;
      orderIndex = 0.22;
    } else if (t <= spec.meltingEndC) {
      phase = 'Softening (Viscoelastic)';
      const f = (t - spec.meltingStartC) / (spec.meltingEndC - spec.meltingStartC);
      fluidity = f * 0.85;
      orderIndex = 0.22 * (1 - f * 0.8);
    } else {
      phase = 'Molten Liquid';
      fluidity = 1.0;
      orderIndex = 0.03;
    }
  } else {
    if (t < spec.meltingStartC) {
      phase = 'Rigid Solid';
      fluidity = 0;
      orderIndex = 0.56;
    } else if (t <= spec.meltingEndC) {
      phase = 'Softening (Viscoelastic)';
      const f = (t - spec.meltingStartC) / (spec.meltingEndC - spec.meltingStartC);
      fluidity = f * 0.88;
      orderIndex = 0.56 * (1 - f * 0.85);
    } else {
      phase = 'Molten Liquid';
      fluidity = 1.0;
      orderIndex = 0.06;
    }
  }

  const vibrationAmp = 0.014 + Math.sqrt(Math.max(0, t - 20) / 1000) * 0.14 + fluidity * 0.18;

  // Textbook Heating Curve (Temp vs Heat Added Q):
  // Crystalline has a crisp horizontal plateau at T_m; Amorphous & Polymeric curve smoothly!
  const heatingCurve: Array<{ heatQ: number; tempC: number }> = [];
  if (cfg.solidClass === 'crystalline') {
    heatingCurve.push({ heatQ: 0.0, tempC: 25 });
    heatingCurve.push({ heatQ: 0.45, tempC: spec.meltingStartC });
    heatingCurve.push({ heatQ: 0.72, tempC: spec.meltingStartC }); // Flat latent-heat plateau!
    heatingCurve.push({ heatQ: 1.0, tempC: 1050 });
  } else if (cfg.solidClass === 'amorphous') {
    for (let i = 0; i <= 20; i++) {
      const q = i / 20;
      // Smooth sigmoidal softening without a flat plateau
      const tempC = 25 + q * 1025 - Math.sin(q * Math.PI * 2) * 38;
      heatingCurve.push({ heatQ: q, tempC });
    }
  } else {
    for (let i = 0; i <= 20; i++) {
      const q = i / 20;
      const tempC = 25 + q * 320 - Math.sin(q * Math.PI * 2) * 14;
      heatingCurve.push({ heatQ: q, tempC });
    }
  }

  return {
    spec,
    phase,
    orderIndex,
    vibrationAmp,
    fluidity,
    thermalEnergyEv,
    heatingCurve,
  };
}
