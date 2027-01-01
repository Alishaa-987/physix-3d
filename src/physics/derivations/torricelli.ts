import type { TorricelliConfig, TorricelliResult } from '../torricelliPhysics';
import { numeric, term, type DerivationStep, type DerivationTeachingStep } from './types';

const fullEquation = [term('speed', 'v_2'), '=', '\\sqrt{', term('gravity', '2g'), term('head', '(h_1-h_2)'), '}'].join(' ');

export function buildDerivationSteps(params: TorricelliConfig, result: TorricelliResult): DerivationStep[] {
  const steps: DerivationTeachingStep[] = [
    { termId: 'speed', termLabel: 'v₂ — speed leaving the hole', value: numeric(result.effluxSpeedMs), unit: 'm/s', sceneTargetId: 'orifice', simpleExplanation: 'This is the answer: how fast the water leaves the tank.', calculationLatex: `v_2 = ${numeric(result.effluxSpeedMs)}\\,\\mathrm{m/s}` },
    { termId: 'gravity', termLabel: '2g — gravity part', value: 19.6, unit: 'm/s²', sceneTargetId: 'orifice', simpleExplanation: 'Gravity pulls the water down. The number 9.8 is the usual strength of gravity near Earth.', calculationLatex: '2g = 2\\times 9.8 = 19.6\\,\\mathrm{m/s^2}' },
    { termId: 'head', termLabel: 'h₁ − h₂ — water depth above the hole', value: numeric(result.depthHM), unit: 'm', sceneTargetId: 'surface', simpleExplanation: `We subtract the hole height from the water-surface height: ${numeric(params.h1M, 2)} − ${numeric(params.h2M, 2)} metres.`, calculationLatex: `h_1-h_2 = ${numeric(result.depthHM)}\\,\\mathrm{m}` },
  ];
  return steps.map(step => ({ ...step, latex: fullEquation, narration: step.simpleExplanation ?? step.termLabel ?? step.termId }));
}
