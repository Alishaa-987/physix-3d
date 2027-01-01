import type { ArchimedesConfig, ArchimedesResult } from '../archimedesPhysics';
import { numeric, term, type DerivationStep, type DerivationTeachingStep } from './types';

const fullEquation = [term('force', 'F_b'), '=', term('density', '\\rho_{fluid}'), '\\cdot', term('gravity', 'g'), '\\cdot', term('volume', 'V_{disp}')].join(' ');

export function buildDerivationSteps(params: ArchimedesConfig, result: ArchimedesResult): DerivationStep[] {
  const steps: DerivationTeachingStep[] = [
    { termId: 'force', termLabel: 'Fᵦ — upward buoyant force', value: numeric(result.buoyantForceN), unit: 'N', sceneTargetId: 'buoyancy', simpleExplanation: 'This is the upward push made by the water.', calculationLatex: `F_b = ${numeric(result.buoyantForceN)}\\,\\mathrm{N}` },
    { termId: 'density', termLabel: 'ρfluid — density of the liquid', value: numeric(params.fluidDensityKgM3), unit: 'kg/m³', sceneTargetId: 'liquid', simpleExplanation: 'Density tells us how much mass fits inside one cubic metre of liquid.', calculationLatex: `\\rho_{fluid} = ${numeric(params.fluidDensityKgM3)}\\,\\mathrm{kg/m^3}` },
    { termId: 'gravity', termLabel: 'g — strength of gravity', value: 9.8, unit: 'm/s²', sceneTargetId: 'liquid', simpleExplanation: 'Gravity turns the displaced liquid mass into an upward weight.', calculationLatex: 'g = 9.8\\,\\mathrm{m/s^2}' },
    { termId: 'volume', termLabel: 'Vdisp — volume of liquid pushed aside', value: numeric(result.displacedVolumeM3, 5), unit: 'm³', sceneTargetId: 'object', simpleExplanation: 'Only the part of the object under water pushes liquid aside.', calculationLatex: `V_{disp} = ${numeric(result.displacedVolumeM3, 5)}\\,\\mathrm{m^3}` },
  ];
  return steps.map(step => ({ ...step, latex: fullEquation, narration: `${step.simpleExplanation} The object currently ${result.state}.` }));
}
