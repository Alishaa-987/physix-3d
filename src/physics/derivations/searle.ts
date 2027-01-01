import type { LabConfig, WirePhysicsResult } from '../searlePhysics';
import { numeric, term, type DerivationStep, type DerivationTeachingStep } from './types';

const fullEquation = [term('youngs', 'Y'), '=', '\\frac{', term('force', 'F'), '\\cdot', term('length', 'L'), '}{', term('area', 'A'), '\\cdot', term('extension', '\\Delta L'), '}'].join(' ');

export function buildDerivationSteps(params: LabConfig, result: WirePhysicsResult): DerivationStep[] {
  const steps: DerivationTeachingStep[] = [
    { termId: 'youngs', termLabel: 'Y — Young’s modulus', value: numeric(result.stressMPa / Math.max(result.strainPercent / 100, 0.000001) / 1000), unit: 'GPa', sceneTargetId: 'wire', simpleExplanation: 'This is the stiffness of the wire: how hard it is to stretch.', calculationLatex: 'Y = \\text{stiffness of the wire}' },
    { termId: 'force', termLabel: 'F — pulling force', value: numeric(result.forceN), unit: 'N', sceneTargetId: 'hanger', simpleExplanation: 'The added weights pull down on the wire.', calculationLatex: `F = ${numeric(result.forceN)}\\,\\mathrm{N}` },
    { termId: 'length', termLabel: 'L — original wire length', value: numeric(params.wireLengthM), unit: 'm', sceneTargetId: 'wire', simpleExplanation: 'This is how long the wire was before we added weight.', calculationLatex: `L = ${numeric(params.wireLengthM)}\\,\\mathrm{m}` },
    { termId: 'area', termLabel: 'A — cross-section of the wire', value: numeric(result.areaM2, 7), unit: 'm²', sceneTargetId: 'wire', simpleExplanation: 'A thicker wire has more area and is harder to stretch.', calculationLatex: `A = ${numeric(result.areaM2, 7)}\\,\\mathrm{m^2}` },
    { termId: 'extension', termLabel: 'ΔL — how much the wire grew', value: numeric(result.totalExtensionMm, 4), unit: 'mm', sceneTargetId: 'micrometer', simpleExplanation: 'This is the extra length measured by the micrometer.', calculationLatex: `\\Delta L = ${numeric(result.totalExtensionMm, 4)}\\,\\mathrm{mm}` },
  ];
  return steps.map(step => ({ ...step, latex: fullEquation, narration: step.simpleExplanation ?? step.termLabel ?? step.termId }));
}
