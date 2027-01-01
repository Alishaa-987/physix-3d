import type { VenturiConfig, VenturiResult } from '../venturiPhysics';
import { numeric, term, type DerivationStep, type DerivationTeachingStep } from './types';

const fullEquation = [
  term('p1', 'P_1'), '+',
  term('ke1', '\\frac{1}{2}\\rho v_1^2'), '+',
  term('pe1', '\\rho g h_1'), '=',
  term('p2', 'P_2'), '+',
  term('ke2', '\\frac{1}{2}\\rho v_2^2'), '+',
  term('pe2', '\\rho g h_2'),
].join(' ');

export function buildDerivationSteps(params: VenturiConfig, result: VenturiResult): DerivationStep[] {
  const steps: DerivationTeachingStep[] = [
    {
      termId: 'p1', termLabel: 'P₁ — pressure at the wide inlet',
      value: numeric(result.p1Pa / 1000), unit: 'kPa', sceneTargetId: 'inlet',
      simpleExplanation: 'This tells us how hard the water pushes at the wide entrance.',
      simpleExplanationRoman: 'Ye batata hai ke wide entrance par pani kitna push kar raha hai.',
      why: 'Pressure is one way a moving fluid stores energy, so we write it first.',
      whyRoman: 'Pressure fluid ki energy ka aik hissa hai, is liye hum isay pehle likhte hain.',
      commonTrap: 'Do not confuse P (pressure) with p (density); pressure is measured in pascals or kilopascals.',
      calculationLatex: `P_1 = ${numeric(result.p1Pa / 1000)}\\,\\mathrm{kPa}`,
    },
    {
      termId: 'ke1', termLabel: '½ρv₁² — motion energy at the inlet',
      value: numeric(0.5 * result.rho * result.v1Ms * result.v1Ms), unit: 'J/m³', sceneTargetId: 'inlet',
      simpleExplanation: 'Moving water carries energy. Faster water makes this number larger.',
      simpleExplanationRoman: 'Pani move kare to energy carry karta hai. Speed barhe to ye number bhi barhta hai.',
      why: 'The ½ and the square are both required by kinetic-energy physics.',
      whyRoman: 'Half aur square dono formula ka zaroori hissa hain.',
      commonTrap: 'Keep the ½ and square the speed; dropping either changes the answer.',
      calculationLatex: `\\frac{1}{2}\\rho v_1^2 = ${numeric(0.5 * result.rho * result.v1Ms * result.v1Ms)}\\,\\mathrm{J/m^3}`,
    },
    {
      termId: 'pe1', termLabel: 'ρgh₁ — height energy at the inlet',
      value: 0, unit: 'J/m³', sceneTargetId: 'inlet',
      simpleExplanation: 'The pipe is level, so we choose the inlet height as zero. This term is zero.',
      simpleExplanationRoman: 'Pipe level hai, is liye inlet height ko zero lete hain. Ye term zero hai.',
      why: 'Equal heights cancel, but we still show the term so the assumption is visible.',
      whyRoman: 'Dono heights same hain, lekin assumption ko visible rakhne ke liye term show karte hain.',
      calculationLatex: '\\rho g h_1 = 0',
    },
    {
      termId: 'p2', termLabel: 'P₂ — pressure at the narrow throat',
      value: numeric(result.p2Pa / 1000), unit: 'kPa', sceneTargetId: 'throat',
      simpleExplanation: 'This is the push left after the water speeds up in the narrow part.',
      simpleExplanationRoman: 'Narrow part me speed barhne ke baad yahan bacha hua push ye hai.',
      why: 'Bernoulli says the total energy at the start must match the total energy at the throat.',
      whyRoman: 'Bernoulli ke mutabiq start ki total energy throat ki total energy ke barabar hoti hai.',
      calculationLatex: `P_2 = ${numeric(result.p2Pa / 1000)}\\,\\mathrm{kPa}`,
    },
    {
      termId: 'ke2', termLabel: '½ρv₂² — motion energy at the throat',
      value: numeric(0.5 * result.rho * result.v2Ms * result.v2Ms), unit: 'J/m³', sceneTargetId: 'throat',
      simpleExplanation: 'The throat is narrower, so the water moves faster and carries more motion energy.',
      simpleExplanationRoman: 'Throat narrow hai, is liye pani tez move karta hai aur motion energy zyada hoti hai.',
      why: 'Continuity links a smaller area to a larger speed: A₁v₁ = A₂v₂.',
      whyRoman: 'Choti area par speed barhti hai: A₁v₁ = A₂v₂.',
      commonTrap: 'Do not swap A₁ and A₂. The narrow throat has the smaller area and larger speed.',
      calculationLatex: `\\frac{1}{2}\\rho v_2^2 = ${numeric(0.5 * result.rho * result.v2Ms * result.v2Ms)}\\,\\mathrm{J/m^3}`,
    },
    {
      termId: 'pe2', termLabel: 'ρgh₂ — height energy at the throat',
      value: 0, unit: 'J/m³', sceneTargetId: 'throat',
      simpleExplanation: 'The throat is at the same height as the inlet, so this term is also zero.',
      simpleExplanationRoman: 'Throat bhi same height par hai, is liye ye term bhi zero hai.',
      why: 'The horizontal-pipe assumption removes height as a changing part of the comparison.',
      whyRoman: 'Horizontal pipe me height change nahi hoti, is liye comparison me ye zero rehti hai.',
      calculationLatex: '\\rho g h_2 = 0',
    },
  ];
  return steps.map(step => ({
    ...step,
    latex: fullEquation,
    narration: `${step.simpleExplanation} We use an inlet speed of ${numeric(params.v1Ms, 1)} m/s.`,
  }));
}
