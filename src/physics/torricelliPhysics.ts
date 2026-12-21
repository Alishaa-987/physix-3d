export const TORRICELLI_G = 9.8; // m/s^2 (PTB standard)

export interface TorricelliConfig {
  h1M: number; // Height of top free liquid surface above reference ground (m), 1.4..3.6
  h2M: number; // Height of small orifice above reference ground (m), 0.25..(h1M - 0.25)
  fluidDensityKgM3: number; // 1000 water (note: v₂ is independent of ρ!)
}

export interface TorricelliResult {
  h1M: number;
  h2M: number;
  depthHM: number; // h = h₁ - h₂ (head above orifice)
  effluxSpeedMs: number; // v₂ = √(2 g (h₁ - h₂))
  flightTimeS: number; // t = √(2 h₂ / g)
  rangeRM: number; // R = v₂ · t = 2 √(h₂ (h₁ - h₂))
  maxPossibleRangeM: number; // R_max = h₁ when h₂ = h₁ / 2
  symmetricHoleH2M: number; // h₁ - h₂ (hits exact same R!)
  isMaxRange: boolean;
  trajectory: Array<{ x: number; y: number }>;
  symTrajectory: Array<{ x: number; y: number }>;
}

function buildParabolicArc(v: number, yStart: number, steps = 36): Array<{ x: number; y: number }> {
  const tMax = Math.sqrt((2 * Math.max(0.01, yStart)) / TORRICELLI_G);
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tMax;
    const x = v * t;
    const y = Math.max(0, yStart - 0.5 * TORRICELLI_G * t * t);
    pts.push({ x, y });
  }
  return pts;
}

export function computeTorricelli(cfg: TorricelliConfig): TorricelliResult {
  const h1M = cfg.h1M;
  const h2M = Math.max(0.2, Math.min(h1M - 0.2, cfg.h2M));
  const depthHM = h1M - h2M;
  const effluxSpeedMs = Math.sqrt(2 * TORRICELLI_G * depthHM);
  const flightTimeS = Math.sqrt((2 * h2M) / TORRICELLI_G);
  const rangeRM = effluxSpeedMs * flightTimeS; // = 2 * sqrt(h2 * (h1 - h2))
  const maxPossibleRangeM = h1M;
  const symmetricHoleH2M = h1M - h2M;
  const symSpeed = Math.sqrt(2 * TORRICELLI_G * (h1M - symmetricHoleH2M));

  return {
    h1M,
    h2M,
    depthHM,
    effluxSpeedMs,
    flightTimeS,
    rangeRM,
    maxPossibleRangeM,
    symmetricHoleH2M,
    isMaxRange: Math.abs(h2M - h1M / 2) <= 0.12,
    trajectory: buildParabolicArc(effluxSpeedMs, h2M),
    symTrajectory: buildParabolicArc(symSpeed, symmetricHoleH2M),
  };
}
