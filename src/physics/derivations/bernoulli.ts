import type { BernoulliConfig, BernoulliResult } from '../bernoulliPhysics';
import { numeric, term, type DerivationStep, type DerivationTeachingStep } from './types';

const fullEquation = [term('p1', 'P_1'), '+', term('ke1', '\\frac{1}{2}\\rho v_1^2'), '+', term('pe1', '\\rho g h_1'), '=', term('p2', 'P_2'), '+', term('ke2', '\\frac{1}{2}\\rho v_2^2'), '+', term('pe2', '\\rho g h_2')].join(' ');

export function buildDerivationSteps(params: BernoulliConfig, result: BernoulliResult): DerivationStep[] {
  const steps: DerivationTeachingStep[] = [
    { termId: 'p1', termLabel: 'P₁ — pressure at the starting point', value: numeric(result.p1Pa / 1000), unit: 'kPa', sceneTargetId: 'inlet', simpleExplanation: 'This is the push of the fluid at the first point.', calculationLatex: `P_1 = ${numeric(result.p1Pa / 1000)}\\,\\mathrm{kPa}` },
    { termId: 'ke1', termLabel: '½ρv₁² — motion energy at the start', value: numeric(result.ke1), unit: 'J/m³', sceneTargetId: 'inlet', simpleExplanation: 'This is the energy carried by the fluid because it is moving.', calculationLatex: `\\frac{1}{2}\\rho v_1^2 = ${numeric(result.ke1)}\\,\\mathrm{J/m^3}` },
    { termId: 'pe1', termLabel: 'ρgh₁ — height energy at the start', value: numeric(result.pe1), unit: 'J/m³', sceneTargetId: 'inlet', simpleExplanation: 'This is the energy the fluid has because it is raised above our zero level.', calculationLatex: `\\rho g h_1 = ${numeric(result.pe1)}\\,\\mathrm{J/m^3}` },
    { termId: 'p2', termLabel: 'P₂ — pressure at the ending point', value: numeric(result.p2Pa / 1000), unit: 'kPa', sceneTargetId: 'outlet', simpleExplanation: 'This is the pressure left after the fluid changes speed or height.', calculationLatex: `P_2 = ${numeric(result.p2Pa / 1000)}\\,\\mathrm{kPa}` },
    { termId: 'ke2', termLabel: '½ρv₂² — motion energy at the end', value: numeric(result.ke2), unit: 'J/m³', sceneTargetId: 'outlet', simpleExplanation: 'The ending speed tells us how much motion energy the fluid has now.', calculationLatex: `\\frac{1}{2}\\rho v_2^2 = ${numeric(result.ke2)}\\,\\mathrm{J/m^3}` },
    { termId: 'pe2', termLabel: 'ρgh₂ — height energy at the end', value: numeric(result.pe2), unit: 'J/m³', sceneTargetId: 'outlet', simpleExplanation: 'The ending height tells us how much height energy remains.', calculationLatex: `\\rho g h_2 = ${numeric(result.pe2)}\\,\\mathrm{J/m^3}` },
  ];
  return steps.map(step => ({ ...step, latex: fullEquation, narration: `${step.simpleExplanation} We are adding one kind of energy at a time.` }));
}
