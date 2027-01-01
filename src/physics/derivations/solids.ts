import type { SolidsConfig, SolidsResult } from '../solidsPhysics';
import { numeric, term, type DerivationStep, type DerivationTeachingStep } from './types';

const fullEquation = [term('energy', 'E_{\\mathrm{th}}'), '=', term('kb', 'k_B'), '\\cdot', term('temperature', 'T')].join(' ');

export function buildDerivationSteps(params: SolidsConfig, result: SolidsResult): DerivationStep[] {
  const steps: DerivationTeachingStep[] = [
    { termId: 'energy', termLabel: 'Eₜₕ — thermal energy', value: numeric(result.thermalEnergyEv), unit: 'meV', sceneTargetId: 'lattice', simpleExplanation: 'This is the amount of microscopic energy inside the solid because of heat.', calculationLatex: `E_{\\mathrm{th}} = ${numeric(result.thermalEnergyEv)}\\,\\mathrm{meV}` },
    { termId: 'kb', termLabel: 'kᵦ — Boltzmann constant', value: 0.08617, unit: 'meV/K', sceneTargetId: 'lattice', simpleExplanation: 'This small constant tells us how much thermal energy belongs to one kelvin.', calculationLatex: 'k_B = 0.08617\\,\\mathrm{meV/K}' },
    { termId: 'temperature', termLabel: 'T — absolute temperature', value: numeric(params.temperatureC + 273.15), unit: 'K', sceneTargetId: 'lattice', simpleExplanation: `We change ${params.temperatureC} °C into kelvin because this formula uses absolute temperature.`, calculationLatex: `T = ${params.temperatureC} + 273.15 = ${numeric(params.temperatureC + 273.15)}\\,\\mathrm{K}` },
  ];
  return steps.map(step => ({ ...step, latex: fullEquation, narration: step.simpleExplanation ?? step.termLabel ?? step.termId }));
}
