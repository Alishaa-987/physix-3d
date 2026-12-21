export type WireMaterialId = 'steel' | 'brass' | 'copper' | 'iron';

export interface WireMaterial {
  id: WireMaterialId;
  name: string;
  formulaNote: string;
  youngsModulusGPa: number; // Textbook Y in GPa (10^9 Pa)
  proportionalLimitMPa: number; // Elastic / proportional limit
  ultimateStrengthMPa: number; // Wire breaks above this
  densityKgM3: number;
  colorHex: string;
  roughness: number;
  metalness: number;
}

export const WIRE_MATERIALS: Record<WireMaterialId, WireMaterial> = {
  steel: {
    id: 'steel',
    name: 'Steel Wire',
    formulaNote: 'Standard FSc lab wire (Y ≈ 2.0 × 10¹¹ N/m²)',
    youngsModulusGPa: 200,
    proportionalLimitMPa: 340,
    ultimateStrengthMPa: 490,
    densityKgM3: 7850,
    colorHex: '#cfd6de',
    roughness: 0.24,
    metalness: 0.96,
  },
  iron: {
    id: 'iron',
    name: 'Soft Iron Wire',
    formulaNote: 'Annealed iron wire (Y ≈ 1.9 × 10¹¹ N/m²)',
    youngsModulusGPa: 190,
    proportionalLimitMPa: 260,
    ultimateStrengthMPa: 380,
    densityKgM3: 7870,
    colorHex: '#9fa6ae',
    roughness: 0.34,
    metalness: 0.92,
  },
  copper: {
    id: 'copper',
    name: 'Copper Wire',
    formulaNote: 'Annealed copper wire (Y ≈ 1.1 × 10¹¹ N/m²)',
    youngsModulusGPa: 110,
    proportionalLimitMPa: 190,
    ultimateStrengthMPa: 280,
    densityKgM3: 8960,
    colorHex: '#d38a5e',
    roughness: 0.26,
    metalness: 0.95,
  },
  brass: {
    id: 'brass',
    name: 'Brass Wire',
    formulaNote: 'Yellow brass wire (Y ≈ 1.0 × 10¹¹ N/m²)',
    youngsModulusGPa: 100,
    proportionalLimitMPa: 230,
    ultimateStrengthMPa: 340,
    densityKgM3: 8500,
    colorHex: '#d8ba6c',
    roughness: 0.24,
    metalness: 0.94,
  },
};

export const GRAVITY_MS2 = 9.8; // Standard PTB / FSc value in Pakistan
export const HANGER_MASS_KG = 0.5; // Dead weight of experimental hanger
export const DEAD_WEIGHT_KG = 1.0; // Dead weight on reference frame B
export const WEIGHT_STEP_KG = 0.5; // Each slotted brass disc
export const MAX_SLOTTED_WEIGHTS = 12; // Up to 6.0 kg added (6.5 kg total)
export const MICROMETER_PITCH_MM = 1.0; // 1.0 mm per revolution
export const MICROMETER_CIRCULAR_DIVS = 100; // L.C. = 0.01 mm
export const MICROMETER_LC_MM = MICROMETER_PITCH_MM / MICROMETER_CIRCULAR_DIVS; // 0.01 mm
export const MICROMETER_MIN_MM = -2.0;
export const MICROMETER_MAX_MM = 8.0;

export interface LabConfig {
  materialId: WireMaterialId;
  wireLengthM: number; // 1.0 to 2.5 m
  wireDiameterMm: number; // 0.25 to 0.55 mm
  slottedCount: number; // 0..12 discs of 0.5 kg
  realLabMode: boolean; // enables backlash, zero error, slight thermal/draft jitter, plastic yield
  zeroErrorDivs: number; // micrometer initial offset in 0.01 mm divisions
  screwGaugeZeroErrorMm: number; // wire-diameter screw gauge zero error
}

export interface WirePhysicsResult {
  addedMassKg: number; // slotted weights only
  totalMassKg: number; // hanger + slotted
  forceN: number; // added force relative to dead hanger load
  totalForceN: number;
  areaM2: number;
  stressMPa: number; // relative to zero-load hanger baseline
  totalStressMPa: number;
  elasticExtensionMm: number;
  totalExtensionMm: number; // elastic + permanent plastic set
  strainPercent: number;
  pastProportionalLimit: boolean;
  isSnapped: boolean;
}

export interface MicrometerReadout {
  rawMm: number; // actual screw position
  displayedMm: number; // with zero error applied if realLabMode
  pitchScaleMm: number; // integer mm mark
  circularDiv: number; // 0..99
  totalReadingMm: number; // pitch + circular * LC
}

export interface ObservationRow {
  id: number;
  massKg: number;
  loadingMm: number | null;
  unloadingMm: number | null;
  meanMm: number | null;
  extensionFromZeroMm: number | null;
  stressMPa: number;
  note?: string;
}

export function computeAreaM2(diameterMm: number): number {
  const r = (diameterMm * 1e-3) / 2;
  return Math.PI * r * r;
}

export function computeWirePhysics(
  config: LabConfig,
  permanentSetMm: number,
  snapped: boolean,
): WirePhysicsResult {
  const mat = WIRE_MATERIALS[config.materialId];
  const areaM2 = computeAreaM2(config.wireDiameterMm);
  const addedMassKg = config.slottedCount * WEIGHT_STEP_KG;
  const totalMassKg = HANGER_MASS_KG + addedMassKg;
  const forceN = addedMassKg * GRAVITY_MS2;
  const totalForceN = totalMassKg * GRAVITY_MS2;

  const stressMPa = forceN / areaM2 / 1e6;
  const totalStressMPa = totalForceN / areaM2 / 1e6;

  // Elastic elongation due to added load above initial 0.5 kg hanger dead-load
  const youngsPa = mat.youngsModulusGPa * 1e9;
  const elasticExtensionMm = ((forceN * config.wireLengthM) / (areaM2 * youngsPa)) * 1e3;

  // Optional plastic creep past proportional limit when realLabMode is enabled
  let extraPlasticMm = 0;
  const pastProportionalLimit = totalStressMPa > mat.proportionalLimitMPa;
  if (config.realLabMode && pastProportionalLimit) {
    const excessRatio =
      (totalStressMPa - mat.proportionalLimitMPa) /
      Math.max(10, mat.ultimateStrengthMPa - mat.proportionalLimitMPa);
    extraPlasticMm = Math.pow(excessRatio, 2.2) * 1.65 * config.wireLengthM;
  }

  const totalExtensionMm = snapped
    ? 12.0
    : elasticExtensionMm + Math.max(permanentSetMm, extraPlasticMm);
  const strainPercent = (totalExtensionMm / (config.wireLengthM * 1e3)) * 100;
  const isSnapped =
    snapped || (config.realLabMode && totalStressMPa >= mat.ultimateStrengthMPa);

  return {
    addedMassKg,
    totalMassKg,
    forceN,
    totalForceN,
    areaM2,
    stressMPa,
    totalStressMPa,
    elasticExtensionMm,
    totalExtensionMm,
    strainPercent,
    pastProportionalLimit,
    isSnapped,
  };
}

/**
 * Returns the bubble offset in [-1, 1] inside the glass spirit level vial.
 * 0.0 means dead center between the two black reference index lines.
 * Positive = frame A (right) is lower than the micrometer tip correction,
 * wait: if the experimental wire stretches MORE than the micrometer screw lifts,
 * the right end drops -> bubble floats LEFT (negative X, toward the higher end!).
 */
export function computeBubbleOffset(
  micrometerMm: number,
  wireExtensionMm: number,
  jitterMm = 0,
): { offset: number; diffMm: number; isBalanced: boolean } {
  const diffMm = micrometerMm - (wireExtensionMm + jitterMm);
  // Real high-sensitivity Searle spirit level shows noticeable bubble shift for ~0.015 mm!
  // Map ~0.35 mm mismatch to full end-of-vial travel smoothly with tanh.
  const offset = Math.tanh(diffMm / 0.14);
  const isBalanced = Math.abs(diffMm) <= 0.012;
  return { offset, diffMm, isBalanced };
}

export function decodeMicrometer(rawMm: number): MicrometerReadout {
  // Clamp to safe precision
  const rounded = Math.round(rawMm * 100) / 100;
  const totalDivs = Math.round(rounded / MICROMETER_LC_MM);
  const pitchScaleMm = Math.floor(totalDivs / MICROMETER_CIRCULAR_DIVS);
  let circularDiv = totalDivs - pitchScaleMm * MICROMETER_CIRCULAR_DIVS;
  if (circularDiv < 0) circularDiv += MICROMETER_CIRCULAR_DIVS;
  return {
    rawMm: rounded,
    displayedMm: rounded,
    pitchScaleMm,
    circularDiv,
    totalReadingMm: totalDivs * MICROMETER_LC_MM,
  };
}

export interface YoungsCalculation {
  slopeMassPerMm: number; // kg / mm from linear fit
  calculatedYGPa: number;
  textbookYGPa: number;
  percentError: number;
  validPoints: number;
  rSquared: number;
}

export function calculateYoungsModulus(
  rows: ObservationRow[],
  config: LabConfig,
): YoungsCalculation | null {
  const pts: Array<{ m: number; ext: number }> = [];
  for (const r of rows) {
    if (r.meanMm !== null && r.extensionFromZeroMm !== null) {
      pts.push({ m: r.massKg, ext: r.extensionFromZeroMm });
    }
  }
  if (pts.length < 2) return null;

  // Compute least-squares fit of ext = a + b * m (avoiding division by near-zero)
  const n = pts.length;
  const sumM = pts.reduce((acc, p) => acc + p.m, 0);
  const sumE = pts.reduce((acc, p) => acc + p.ext, 0);
  const meanM = sumM / n;
  const meanE = sumE / n;

  let sMM = 0;
  let sME = 0;
  let sEE = 0;
  for (const p of pts) {
    const dm = p.m - meanM;
    const de = p.ext - meanE;
    sMM += dm * dm;
    sME += dm * de;
    sEE += de * de;
  }
  if (sMM < 1e-8 || sME <= 1e-8) return null;

  const extPerKgMm = sME / sMM; // mm / kg
  const intercept = meanE - extPerKgMm * meanM;
  let ssRes = 0;
  for (const p of pts) {
    const pred = intercept + extPerKgMm * p.m;
    ssRes += (p.ext - pred) * (p.ext - pred);
  }
  const rSquared = sEE > 1e-12 ? Math.max(0, 1 - ssRes / sEE) : 1;

  // Y = (4 * g * L) / (pi * d^2 * (extPerKg_m))
  const dM = config.wireDiameterMm * 1e-3;
  const extPerKgM = extPerKgMm * 1e-3;
  const yPa = (4 * GRAVITY_MS2 * config.wireLengthM) / (Math.PI * dM * dM * extPerKgM);
  const calculatedYGPa = yPa / 1e9;
  const textbookYGPa = WIRE_MATERIALS[config.materialId].youngsModulusGPa;
  const percentError = ((calculatedYGPa - textbookYGPa) / textbookYGPa) * 100;

  return {
    slopeMassPerMm: 1 / extPerKgMm,
    calculatedYGPa,
    textbookYGPa,
    percentError,
    validPoints: n,
    rSquared,
  };
}

export function formatSci(valueGPa: number): { mantissa: string; exp: number } {
  const pa = valueGPa * 1e9;
  if (!Number.isFinite(pa) || pa === 0) return { mantissa: '0.00', exp: 11 };
  const exp = Math.floor(Math.log10(Math.abs(pa)));
  const mantissa = (pa / Math.pow(10, exp)).toFixed(2);
  return { mantissa, exp };
}
