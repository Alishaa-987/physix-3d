import 'katex/dist/katex.min.css';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import katex from 'katex';
import { term, type DerivationStep } from '../physics/derivations/types';
import { buildDerivationSteps as buildVenturiSteps } from '../physics/derivations/venturi';
import { buildDerivationSteps as buildBernoulliSteps } from '../physics/derivations/bernoulli';
import { buildDerivationSteps as buildTorricelliSteps } from '../physics/derivations/torricelli';
import { buildDerivationSteps as buildArchimedesSteps } from '../physics/derivations/archimedes';
import { buildDerivationSteps as buildSearleSteps } from '../physics/derivations/searle';
import {
  buildClassificationSteps,
  buildContinuitySteps,
  buildElasticConstantsSteps,
  buildFloatationSteps,
  buildFlowRateSteps,
  buildStrainEnergySteps,
  buildTerminalVelocitySteps,
  buildViscositySteps,
} from '../physics/derivations/chapter5';
import { computeVenturi, type VenturiConfig } from '../physics/venturiPhysics';
import { computeBernoulli, type BernoulliConfig } from '../physics/bernoulliPhysics';
import { computeTorricelli, type TorricelliConfig } from '../physics/torricelliPhysics';
import { computeArchimedes, type ArchimedesConfig } from '../physics/archimedesPhysics';
import { computeWirePhysics, type LabConfig } from '../physics/searlePhysics';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import './studio.css';

type StudioId = 'venturi' | 'bernoulli' | 'torricelli' | 'archimedes' | 'searle' | 'solids' | 'elastic' | 'strain-energy' | 'floatation' | 'flow-rate' | 'continuity' | 'viscosity' | 'terminal-velocity';

type StudioEntry = {
  id: StudioId;
  experiment: ExperimentId;
  chapter: string;
  title: string;
  question: string;
  formula: string;
  intro: string;
  note: string;
  build: () => DerivationStep[];
};

const venturiConfig: VenturiConfig = { fluidId: 'water', r1Cm: 5, r2Cm: 2.6, v1Ms: 1.2, p1KPa: 110 };
const bernoulliConfig: BernoulliConfig = { fluidId: 'water', d1Cm: 10, d2Cm: 7, h1M: 1, h2M: 1.4, v1Ms: 1.2, p1KPa: 120, dtSec: 0.4 };
const torricelliConfig: TorricelliConfig = { h1M: 2.4, h2M: 0.8, fluidDensityKgM3: 1000 };
const archimedesConfig: ArchimedesConfig = { objectDensityKgM3: 650, fluidDensityKgM3: 1000, objectVolumeLiters: 1 };
const searleConfig: LabConfig = { materialId: 'steel', wireLengthM: 1.5, wireDiameterMm: 0.36, slottedCount: 3, realLabMode: false, zeroErrorDivs: 2, screwGaugeZeroErrorMm: 0.02 };

const studioEntries: StudioEntry[] = [
  {
    id: 'venturi', experiment: 'venturi', chapter: 'Chapter 5 / Fluid dynamics', title: 'Why does pressure fall in a narrow pipe?',
    question: 'Water enters a wide section and passes through a narrow throat. Where does the energy go?',
    formula: 'P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂',
    intro: 'We compare the same water at two points. First we name the push, motion, and height energy. Then we watch the narrow throat make the water move faster.',
    note: 'This is the textbook Bernoulli relation connected to a Venturi meter.',
    build: () => buildVenturiSteps(venturiConfig, computeVenturi(venturiConfig)),
  },
  {
    id: 'bernoulli', experiment: 'bernoulli', chapter: 'Chapter 5 / Fluid dynamics', title: 'How is Bernoulli energy shared?',
    question: 'A moving fluid can trade pressure energy, motion energy, and height energy.',
    formula: 'P₁ + ½ρv₁² + ρgh₁ = P₂ + ½ρv₂² + ρgh₂',
    intro: 'Think of one small packet of water. It does not create energy; it moves the same total energy between pressure, speed, and height.',
    note: 'Use this derivation when the pipe changes width, height, or speed.',
    build: () => buildBernoulliSteps(bernoulliConfig, computeBernoulli(bernoulliConfig)),
  },
  {
    id: 'torricelli', experiment: 'torricelli', chapter: 'Chapter 5 / Fluid dynamics', title: 'Why does water shoot from a tank?',
    question: 'The water above a hole provides the height that becomes exit speed.',
    formula: 'v₂ = √(2g(h₁ − h₂))',
    intro: 'We start with the depth of water above the hole. Gravity pulls the water down, and that height becomes the speed of the jet.',
    note: 'The density cancels here, so the ideal exit speed does not depend on the liquid density.',
    build: () => buildTorricelliSteps(torricelliConfig, computeTorricelli(torricelliConfig)),
  },
  {
    id: 'archimedes', experiment: 'archimedes', chapter: 'Chapter 5 / Properties of matter', title: 'Where does buoyancy come from?',
    question: 'Why can water push an object upward?',
    formula: 'Fᵦ = ρfluid g Vdisplaced',
    intro: 'Water pressure is stronger deeper down. The bottom push wins over the top push, creating one upward force.',
    note: 'Only the volume under water counts as displaced volume.',
    build: () => buildArchimedesSteps(archimedesConfig, computeArchimedes(archimedesConfig)),
  },
  {
    id: 'searle', experiment: 'searle', chapter: 'Chapter 5 / Elasticity', title: 'How do we measure stiffness?',
    question: 'How can a tiny extension tell us how stiff a wire is?',
    formula: 'Y = FL / AΔL',
    intro: 'We pull a known force, measure the wire length and thickness, and watch the micrometer measure the tiny extension.',
    note: 'A larger Young\'s modulus means the material resists stretching more strongly.',
    build: () => buildSearleSteps(searleConfig, computeWirePhysics(searleConfig, 0, false)),
  },
  {
    id: 'solids', experiment: 'solids', chapter: 'Chapter 5 / Classification of solids', title: 'How are solids classified?',
    question: 'The arrangement of particles separates crystalline, amorphous and polymeric solids.',
    formula: '\\text{solid structure} \\rightarrow \\{\\text{crystalline, amorphous, polymer}\\}',
    intro: 'Before the chapter moves to elasticity, it explains that a solid’s behaviour begins with the way its particles are arranged.',
    note: 'The visual compares repeating crystal order, short-range glass order and linked polymer chains.',
    build: () => buildClassificationSteps(),
  },
  {
    id: 'elastic', experiment: 'searle', chapter: 'Chapter 5 / Elasticity', title: 'How are stress and strain built?',
    question: 'The book starts with force, area and deformation before defining each elastic modulus.',
    formula: 'Y = \\frac{\\sigma}{\\epsilon} = \\frac{FL}{A\\Delta L}',
    intro: 'This lesson follows the textbook order: force becomes stress, length change becomes strain, then their ratio becomes a material constant.',
    note: 'Includes tensile, volumetric and shear strain from Chapter 5, section 5.3.',
    build: () => buildElasticConstantsSteps(),
  },
  {
    id: 'strain-energy', experiment: 'searle', chapter: 'Chapter 5 / Strain energy', title: 'Where is stretching work stored?',
    question: 'A stretched wire stores the work done by the force as elastic potential energy.',
    formula: 'U = \\frac{1}{2}Fx = \\frac{1}{2}kx^2',
    intro: 'We build the triangle under the force–extension graph, then turn its area into the strain-energy formula.',
    note: 'Textbook derivation from Chapter 5, section 5.6.',
    build: () => buildStrainEnergySteps(),
  },
  {
    id: 'floatation', experiment: 'archimedes', chapter: 'Chapter 5 / Floatation', title: 'Why does a floating body settle?',
    question: 'The object stops moving when the upward upthrust equals its downward weight.',
    formula: 'F_b = \\rho_l g V_d = W = \\rho_o g V_o',
    intro: 'The book first derives upthrust from pressure, then uses force balance to explain how much of a body stays under water.',
    note: 'The final density ratio gives the submerged fraction of a floating body.',
    build: () => buildFloatationSteps(),
  },
  {
    id: 'flow-rate', experiment: 'bernoulli', chapter: 'Chapter 5 / Fluid flow', title: 'How is rate of flow found?',
    question: 'A cross-section and a speed together tell us how much fluid passes each second.',
    formula: 'Q = \\frac{V}{t} = Av',
    intro: 'Start with a small moving slice of fluid: volume equals area multiplied by the distance it travels.',
    note: 'This is the textbook foundation for continuity and Bernoulli flow.',
    build: () => buildFlowRateSteps(),
  },
  {
    id: 'continuity', experiment: 'bernoulli', chapter: 'Chapter 5 / Equation of continuity', title: 'Why does a narrow pipe speed fluid up?',
    question: 'The same volume must cross every section of a steady, incompressible flow.',
    formula: 'A_1v_1 = A_2v_2',
    intro: 'We follow one packet through two sections and cancel the common time interval.',
    note: 'This is the derivation printed before Bernoulli’s equation in section 5.9.',
    build: () => buildContinuitySteps(),
  },
  {
    id: 'viscosity', experiment: 'torricelli', chapter: 'Chapter 5 / Real fluids', title: 'Where does viscous drag come from?',
    question: 'Real fluids resist a moving sphere through a force called viscous drag.',
    formula: 'F_d = 6\\pi\\eta r v',
    intro: 'The drag depends on how sticky the fluid is, how big the sphere is, and how fast it moves.',
    note: 'Stokes’ law from section 5.13 applies to a small sphere moving slowly in a laminar fluid.',
    build: () => buildViscositySteps(),
  },
  {
    id: 'terminal-velocity', experiment: 'torricelli', chapter: 'Chapter 5 / Real fluids', title: 'How is terminal velocity derived?',
    question: 'A falling sphere stops accelerating when weight, upthrust and drag balance.',
    formula: 'v_t = \\frac{2r^2g(\\rho_s-\\rho_l)}{9\\eta}',
    intro: 'We write each force on the sphere, set the forces equal at terminal speed, and solve for vₜ.',
    note: 'Textbook derivation from section 5.14.',
    build: () => buildTerminalVelocitySteps(),
  },
];

type StoryFrame = {
  id: string;
  title: string;
  latex: string;
  explanation: string;
  why: string;
  operation?: string;
  termId: string;
  sceneTargetId: string;
  value?: number | string;
  unit?: string;
};

const finalLatex: Record<StudioId, string> = {
  venturi: 'P_1 + \\frac{1}{2}\\rho v_1^2 + \\rho g h_1 = P_2 + \\frac{1}{2}\\rho v_2^2 + \\rho g h_2',
  bernoulli: 'P_1 + \\frac{1}{2}\\rho v_1^2 + \\rho g h_1 = P_2 + \\frac{1}{2}\\rho v_2^2 + \\rho g h_2',
  torricelli: 'v_2 = \\sqrt{2g(h_1-h_2)}',
  archimedes: 'F_b = \\rho_{fluid} g V_{disp}',
  searle: 'Y = \\frac{FL}{A\\Delta L}',
  solids: '\\text{solid structure} \\rightarrow \\{\\text{crystalline},\\;\\text{amorphous},\\;\\text{polymer}\\}',
  elastic: 'Y = \\frac{\\sigma}{\\epsilon} = \\frac{FL}{A\\Delta L}',
  'strain-energy': 'U = \\frac{1}{2}Fx = \\frac{1}{2}kx^2',
  floatation: 'F_b = \\rho_l g V_d = W = \\rho_o g V_o',
  'flow-rate': 'Q = \\frac{V}{t} = Av',
  continuity: 'A_1v_1 = A_2v_2',
  viscosity: 'F_d = 6\\pi\\eta r v',
  'terminal-velocity': 'v_t = \\frac{2r^2g(\\rho_s-\\rho_l)}{9\\eta}',
};

const t = term;
const findTerm = (steps: DerivationStep[], id: string) => steps.find(step => step.termId === id);

function storyFor(id: StudioId, steps: DerivationStep[]): StoryFrame[] {
  const value = (termId: string) => {
    const step = findTerm(steps, termId);
    return step?.unit ? step.value : undefined;
  };
  const unit = (termId: string) => findTerm(steps, termId)?.unit || undefined;
  const target = (termId: string) => findTerm(steps, termId)?.sceneTargetId ?? 'apparatus';
  const full = steps[0]?.latex ?? '';
  const textbook = (items: Array<{ id: string; title: string; latex: string; explanation: string; why: string; operation?: string; termId: string }>): StoryFrame[] => items.map(item => ({ ...item, sceneTargetId: target(item.termId), value: value(item.termId), unit: unit(item.termId) }));
  if (id === 'venturi') {
    const left = `${t('p1', 'P_1')} + ${t('ke1', '\\frac{1}{2}\\rho v_1^2')} + ${t('pe1', '\\rho g h_1')}`;
    const right = `${t('p2', 'P_2')} + ${t('ke2', '\\frac{1}{2}\\rho v_2^2')} + ${t('pe2', '\\rho g h_2')}`;
    return [
      { id:'meaning', title:'Start with the question', latex:'\\text{energy at the inlet} = \\text{energy at the throat}', explanation:'We follow one packet of water from the wide inlet to the narrow throat.', why:'The same packet lets us compare what changes and what stays conserved.', termId:'p1', sceneTargetId:target('p1') },
      { id:'inlet', title:'Write the three energies at point 1', latex:left, explanation:'At the inlet, pressure, motion, and height each carry part of the fluid energy.', why:'Every term has a physical job: push, movement, or position.', termId:'p1', sceneTargetId:target('p1'), value:value('p1'), unit:unit('p1') },
      { id:'outlet', title:'Write the three energies at point 2', latex:right, explanation:'At the throat, we write the same three kinds of energy again.', why:'The formula has two sides because we compare two places in the same pipe.', termId:'p2', sceneTargetId:target('p2'), value:value('p2'), unit:unit('p2') },
      { id:'equal', title:'Set both totals equal', latex:`${left} = ${right}`, explanation:'An ideal fluid does not lose energy, so the total on the left must equal the total on the right.', why:'This is the conservation rule behind Bernoulli’s equation.', operation:'same packet → same total energy', termId:'ke1', sceneTargetId:target('ke1') },
      { id:'level', title:'Use the horizontal-pipe fact', latex:`h_1=h_2 \\Rightarrow ${t('pe1','\\rho g h_1')}=${t('pe2','\\rho g h_2')}`, explanation:'Both points are at the same height, so their height energy is equal.', why:'Equal quantities can cancel when they appear on opposite sides.', operation:'h₁ = h₂', termId:'pe1', sceneTargetId:target('pe1') },
      { id:'cancel', title:'Cancel the equal height energy', latex:`${t('p1','P_1')} + ${t('ke1','\\frac{1}{2}\\rho v_1^2')} = ${t('p2','P_2')} + ${t('ke2','\\frac{1}{2}\\rho v_2^2')}`, explanation:'Removing the matching height terms leaves pressure energy and motion energy.', why:'We are not deleting physics; we are using the fact that the two heights are equal.', operation:'equal terms cancel', termId:'pe2', sceneTargetId:target('pe2') },
      { id:'continuity', title:'Explain why the throat speed changes', latex:'A_1 v_1 = A_2 v_2', explanation:'The same volume of water must pass every section each second. A smaller area therefore needs a larger speed.', why:'This is the continuity rule, not a random extra formula.', operation:'area × speed stays the same', termId:'ke2', sceneTargetId:target('ke2') },
      { id:'pressure', title:'Move pressure to one side', latex:`${t('p1','P_1')} - ${t('p2','P_2')} = \\frac{1}{2}\\rho(v_2^2-v_1^2)`, explanation:'We subtract the inlet and throat motion terms so the pressure difference is alone on the left.', why:'Changing sides in an equation means subtracting the same quantity from both sides.', operation:'subtract the motion-energy terms', termId:'p2', sceneTargetId:target('p2') },
      { id:'height', title:'Connect pressure difference to the tubes', latex:'\\Delta P = \\rho g \\Delta h', explanation:'The pressure difference pushes the manometer liquid to two different heights.', why:'Pressure head is pressure divided by ρg, so ΔP becomes a measurable height gap.', operation:'pressure difference → column difference', termId:'pe2', sceneTargetId:target('pe2') },
      { id:'complete', title:'Final equation: all energy terms together', latex:full, explanation:'Now every term has a physical meaning: pressure, motion, and height balance from one point to the next.', why:'The equation is useful because each symbol points to something we can see or measure.', operation:'all energy terms together', termId:'ke2', sceneTargetId:target('ke2') },
    ];
  }
  if (id === 'bernoulli') {
    const left = `${t('p1','P_1')} + ${t('ke1','\\frac{1}{2}\\rho v_1^2')} + ${t('pe1','\\rho g h_1')}`;
    const right = `${t('p2','P_2')} + ${t('ke2','\\frac{1}{2}\\rho v_2^2')} + ${t('pe2','\\rho g h_2')}`;
    return [
      { id:'packet', title:'Follow one moving packet', latex:'\\text{energy at 1} = \\text{energy at 2}', explanation:'We compare a small packet of fluid before and after it travels through the pipe.', why:'One packet makes the before-and-after comparison clear.', termId:'p1', sceneTargetId:target('p1') },
      { id:'pressure', title:'Add pressure energy', latex:`${t('p1','P_1')} + ${t('p2','P_2')}`, explanation:'Pressure is a push. A stronger push means more energy per unit volume.', why:'Pressure is the first way the fluid carries energy.', termId:'p1', sceneTargetId:target('p1'), value:value('p1'), unit:unit('p1') },
      { id:'motion', title:'Add motion energy', latex:`${t('p1','P_1')} + ${t('ke1','\\frac{1}{2}\\rho v_1^2')}`, explanation:'Moving fluid carries kinetic energy, so speed appears squared.', why:'The square means doubling speed makes this part four times larger.', termId:'ke1', sceneTargetId:target('ke1'), value:value('ke1'), unit:unit('ke1') },
      { id:'height', title:'Add height energy', latex:`${t('p1','P_1')} + ${t('ke1','\\frac{1}{2}\\rho v_1^2')} + ${t('pe1','\\rho g h_1')}`, explanation:'A raised packet also has gravitational energy.', why:'Mass density ρ, gravity g, and height h multiply because each factor scales the stored energy.', termId:'pe1', sceneTargetId:target('pe1'), value:value('pe1'), unit:unit('pe1') },
      { id:'balance', title:'Write the same total at point 2', latex:`${left} = ${right}`, explanation:'At the second point, the same three energy types must add to the same total.', why:'Ideal flow conserves the sum, even when individual parts change.', operation:'pressure + motion + height = constant', termId:'p2', sceneTargetId:target('p2') },
      { id:'complete', title:'Final equation: Bernoulli is built', latex:full, explanation:'The finished equation is not a sentence to memorize: it is three visible energy ideas written at two places.', why:'If one term rises, another term must fall so the total remains balanced.', operation:'three energy stores × two positions', termId:'ke2', sceneTargetId:target('ke2') },
    ];
  }
  if (id === 'torricelli') {
    return [
      { id:'start', title:'Start with Bernoulli', latex:'P_1 + \\frac{1}{2}\\rho v_1^2 + \\rho g h_1 = P_2 + \\frac{1}{2}\\rho v_2^2 + \\rho g h_2', explanation:'The tank surface is point 1 and the hole is point 2.', why:'Torricelli’s result is a special case of Bernoulli’s equation.', termId:'head', sceneTargetId:target('head') },
      { id:'assume', title:'Use the open-tank assumptions', latex:'P_1=P_2,\\quad v_1\\approx0', explanation:'Both points feel the same air pressure, and the tank surface moves very slowly compared with the jet.', why:'Equal pressure cancels, and the wide tank makes inlet speed negligible.', operation:'same air pressure + slow surface', termId:'gravity', sceneTargetId:target('gravity') },
      { id:'cancel', title:'Cancel what is equal', latex:'\\frac{1}{2}\\rho v_2^2 = \\rho g(h_1-h_2)', explanation:'After canceling pressure and the tiny surface-speed term, height energy becomes jet motion energy.', why:'The water’s lost height energy is exactly what creates its speed.', operation:'height energy → motion energy', termId:'head', sceneTargetId:target('head'), value:value('head'), unit:unit('head') },
      { id:'divide', title:'Remove density and the half', latex:'v_2^2 = 2g(h_1-h_2)', explanation:'Divide both sides by ½ρ. Dividing both sides keeps the equation balanced.', why:'ρ appears on both sides, so it cancels; multiplying by 2 removes the one-half.', operation:'divide by ½ρ', termId:'gravity', sceneTargetId:target('gravity'), value:value('gravity'), unit:unit('gravity') },
      { id:'root', title:'Undo the square', latex:'v_2 = \\sqrt{2g(h_1-h_2)}', explanation:'Speed was squared, so we take the square root to return to speed.', why:'The square root is the inverse of squaring.', operation:'√ undoes the square', termId:'speed', sceneTargetId:target('speed'), value:value('speed'), unit:unit('speed') },
    ];
  }
  if (id === 'archimedes') {
    return [
      { id:'pressure', title:'Compare pressure at top and bottom', latex:'\\Delta P = \\rho_{fluid} g \\Delta h', explanation:'Water pressure is larger at the deeper bottom than at the top.', why:'The pressure difference is caused by the vertical depth of water.', termId:'density', sceneTargetId:target('density'), value:value('density'), unit:unit('density') },
      { id:'force', title:'Turn pressure into force', latex:'F_b = \\Delta P \\times A', explanation:'Pressure is force spread over area, so pressure difference multiplied by area gives the net upward force.', why:'This is why we multiply: pressure tells us force per square metre, and area tells us how many square metres are being pushed.', operation:'pressure difference × area', termId:'force', sceneTargetId:target('force'), value:value('force'), unit:unit('force') },
      { id:'volume', title:'Recognize the displaced volume', latex:'V_{disp}=A\\times\\Delta h', explanation:'The pushed-aside water has the shape of a column: base area A times height Δh.', why:'Area multiplied by depth is exactly the volume of the displaced column.', operation:'base area × depth = volume', termId:'volume', sceneTargetId:target('volume'), value:value('volume'), unit:unit('volume') },
      { id:'combine', title:'Substitute the volume', latex:'F_b = (\\rho g\\Delta h)A = \\rho g(A\\Delta h)', explanation:'Replace AΔh with Vdisp. The two separate measurements become one volume.', why:'Substitution keeps the same quantity but makes the physical meaning clearer.', operation:'replace AΔh with Vdisp', termId:'volume', sceneTargetId:target('volume') },
      { id:'complete', title:'Archimedes’ principle', latex:'F_b = \\rho_{fluid} g V_{disp}', explanation:'The upward force equals the weight of the liquid pushed aside.', why:'That is why a larger displaced volume or denser liquid gives more buoyancy.', operation:'density × gravity × displaced volume', termId:'force', sceneTargetId:target('force') },
    ];
  }
  if (id === 'searle') {
    return [
      { id:'stress', title:'Define stress', latex:'\\sigma = \\frac{F}{A}', explanation:'Stress is the pulling force shared across each square metre of wire.', why:'A thinner wire feels more stress from the same force because its area is smaller.', operation:'force ÷ area', termId:'force', sceneTargetId:target('force'), value:value('force'), unit:unit('force') },
      { id:'strain', title:'Define strain', latex:'\\varepsilon = \\frac{\\Delta L}{L}', explanation:'Strain compares how much longer the wire becomes with how long it was at the start.', why:'Using a ratio lets us compare wires of different starting lengths.', operation:'extension ÷ original length', termId:'extension', sceneTargetId:target('extension'), value:value('extension'), unit:unit('extension') },
      { id:'modulus', title:'Define Young’s modulus', latex:'Y=\\frac{\\sigma}{\\varepsilon}', explanation:'Stiffness is stress divided by strain: how much pull is needed for a given stretch.', why:'A large Y means the same stress produces only a small strain.', operation:'stress ÷ strain', termId:'youngs', sceneTargetId:target('youngs'), value:value('youngs'), unit:unit('youngs') },
      { id:'substitute', title:'Put the two ratios inside Y', latex:'Y=\\frac{F/A}{\\Delta L/L}', explanation:'Now substitute the stress and strain definitions into the modulus formula.', why:'We replace each short name with the measurement that created it.', operation:'replace σ and ε with their definitions', termId:'area', sceneTargetId:target('area') },
      { id:'invert', title:'Turn division by a fraction into multiplication', latex:'Y=\\frac{F}{A}\\times\\frac{L}{\\Delta L}', explanation:'Dividing by ΔL/L is the same as multiplying by its reciprocal L/ΔL.', why:'This is the algebra step that makes the final lab formula readable.', operation:'divide by a fraction → multiply by its reciprocal', termId:'length', sceneTargetId:target('length') },
      { id:'complete', title:'The Searle formula', latex:'Y=\\frac{FL}{A\\Delta L}', explanation:'The final equation connects the load, wire geometry, and measured extension to material stiffness.', why:'Every symbol now comes from a measurement made in the apparatus.', operation:'force × length ÷ (area × extension)', termId:'extension', sceneTargetId:target('extension') },
    ];
  }
  if (id === 'solids') return textbook([
    { id:'particles', title:'Start with the particles', latex:'\\text{solid} = \\text{particles held together}', explanation:'Every solid is built from particles. Their arrangement controls the solid’s behaviour.', why:'Chapter 5 begins by looking inside the material before discussing its forces.', termId:'particles' },
    { id:'crystal', title:'Crystalline: a repeating pattern', latex:'\\text{crystalline} \\Rightarrow \\text{long-range order}', explanation:'A crystal repeats the same arrangement over long distances.', why:'Repeating order gives crystals a definite shape and melting point.', operation:'same pattern repeats', termId:'order' },
    { id:'glass', title:'Amorphous: local order only', latex:'\\text{amorphous} \\Rightarrow \\text{short-range order}', explanation:'Glass has nearby neighbours but no repeating pattern across the whole solid.', why:'That is why amorphous materials soften over a range instead of melting sharply.', operation:'nearby groups, no long rows', termId:'amorphous' },
    { id:'chains', title:'Polymer: linked chains', latex:'\\text{monomers} \\rightarrow \\text{long polymer chains}', explanation:'Polymers are made from long chains that can line up, bend or tangle.', why:'Chain arrangement explains why a polymer can be flexible or strong.', operation:'small units join into chains', termId:'polymer' },
    { id:'compare', title:'Compare the three arrangements', latex:'\\text{rows} \\;|\\; \\text{local groups} \\;|\\; \\text{chains}', explanation:'The visible pattern is the reason we classify the solid.', why:'Microscopic structure is the first clue to macroscopic properties.', operation:'look at the arrangement', termId:'compare' },
    { id:'complete', title:'Chapter 5 classification', latex:'\\text{solid structure} \\rightarrow \\{\\text{crystalline},\\;\\text{amorphous},\\;\\text{polymer}\\}', explanation:'The chapter’s first derivation is a structural map: three families, three different particle arrangements.', why:'Once the arrangement is clear, the later elasticity and fluid sections are easier to understand.', operation:'complete structure map', termId:'classification' },
  ]);
  if (id === 'elastic') return textbook([
    { id:'force', title:'Start with the applied force', latex:'F', explanation:'A force is a push or pull on the sample.', why:'The book begins with the measurable cause of deformation.', termId:'force' },
    { id:'area', title:'Share the force over area', latex:'\\sigma = \\frac{F}{A}', explanation:'Stress tells us how much force acts on each square metre.', why:'Dividing by area makes samples of different thickness comparable.', operation:'force ÷ area', termId:'stress' },
    { id:'extension', title:'Measure the length change', latex:'\\Delta L = L-L_0', explanation:'Extension is the new length minus the original length.', why:'We need the change, not the final length by itself.', operation:'new length − starting length', termId:'extension' },
    { id:'strain', title:'Turn length change into a ratio', latex:'\\epsilon = \\frac{\\Delta L}{L}', explanation:'Strain compares the extension with the original length.', why:'A ratio makes a short and long wire fair to compare.', operation:'extension ÷ original length', termId:'strain' },
    { id:'volume', title:'Use the same idea for volume', latex:'\\epsilon_v = \\frac{\\Delta V}{V}', explanation:'Volumetric strain measures the fractional change in volume.', why:'Compression can change all three dimensions at once.', operation:'volume change ÷ original volume', termId:'volume' },
    { id:'shear', title:'Describe a sideways shape change', latex:'\\gamma = \\frac{\\Delta x}{y}=\\tan\\theta', explanation:'Shear strain is the sideways shift divided by the height.', why:'This measures shape change even when the volume stays almost the same.', operation:'sideways shift ÷ height', termId:'shear' },
    { id:'modulus', title:'Define an elastic modulus', latex:'Y=\\frac{\\sigma}{\\epsilon},\\quad K=-\\frac{\\Delta P}{\\Delta V/V},\\quad G=\\frac{\\tau}{\\gamma}', explanation:'Each modulus is a matching stress divided by its matching strain.', why:'A larger modulus means the material resists that kind of deformation more strongly.', operation:'stress ÷ matching strain', termId:'modulus' },
    { id:'complete', title:'Write Young’s modulus for the wire', latex:'Y=\\frac{F/A}{\\Delta L/L}=\\frac{FL}{A\\Delta L}', explanation:'Substituting stress and strain gives the Searle apparatus formula.', why:'Every symbol now maps to a measurement in the experiment.', operation:'substitute and simplify', termId:'modulus' },
  ]);
  if (id === 'strain-energy') return textbook([
    { id:'force', title:'Force grows from zero', latex:'0\\rightarrow F', explanation:'As the wire stretches, the pulling force rises from zero to F.', why:'The graph is a straight line while Hooke’s law holds.', termId:'force' },
    { id:'average', title:'Use the average force', latex:'F_{avg}=\\frac{0+F}{2}=\\frac{F}{2}', explanation:'The average height of the force graph is F/2.', why:'Work uses the average pull over the whole extension.', operation:'average of 0 and F', termId:'force' },
    { id:'extension', title:'Multiply by extension', latex:'W=F_{avg}x', explanation:'Work equals average force multiplied by the distance moved.', why:'The end of the wire moves through distance x.', operation:'force × distance', termId:'extension' },
    { id:'work', title:'See the triangle on the graph', latex:'W=\\frac{1}{2}Fx', explanation:'The triangle under the force–extension line has area ½Fx.', why:'The graph’s area is the work done by the stretching force.', operation:'area under the graph', termId:'work' },
    { id:'spring', title:'Replace force with Hooke’s law', latex:'F=kx', explanation:'For an elastic material, force is proportional to extension.', why:'This lets us rewrite the work in terms of stiffness k and extension x.', operation:'Hooke’s law', termId:'spring' },
    { id:'energy', title:'Store it as strain energy', latex:'U=W=\\frac{1}{2}Fx=\\frac{1}{2}kx^2', explanation:'The work remains stored as elastic potential energy inside the stretched material.', why:'The final equation is both the graph area and the energy stored.', operation:'work becomes stored energy', termId:'energy' },
  ]);
  if (id === 'floatation') return textbook([
    { id:'depth', title:'Compare the two pressures', latex:'P_2-P_1=\\rho_l g(h_2-h_1)', explanation:'The bottom face is deeper, so its liquid pressure is larger.', why:'Different pressures on opposite faces create a net force.', termId:'depth' },
    { id:'upthrust', title:'Turn pressure difference into force', latex:'F_b=(P_2-P_1)A=\\rho_l g(A\\Delta h)', explanation:'Pressure difference multiplied by area gives the upward force.', why:'Pressure is force per area, so multiplying by area recovers force.', operation:'pressure difference × area', termId:'upthrust' },
    { id:'displaced', title:'Recognize displaced volume', latex:'V_d=A\\Delta h', explanation:'The cylinder of liquid pushed aside has area A and height Δh.', why:'Area times height is the volume displaced by the body.', operation:'area × depth', termId:'fraction' },
    { id:'weight-liquid', title:'Use the weight of liquid', latex:'F_b=\\rho_l g V_d', explanation:'The upward force equals the weight of the displaced liquid.', why:'This is Archimedes’ principle from the textbook.', operation:'density × gravity × displaced volume', termId:'upthrust' },
    { id:'balance', title:'Set forces equal for floatation', latex:'F_b=W\\Rightarrow \\rho_l gV_d=\\rho_o gV_o', explanation:'A floating body is at rest, so upthrust equals its weight.', why:'Zero acceleration means the upward and downward forces balance.', operation:'upthrust = weight', termId:'balance' },
    { id:'complete', title:'Find the submerged fraction', latex:'\\frac{V_d}{V_o}=\\frac{\\rho_o}{\\rho_l}', explanation:'The density ratio tells us what fraction of the body stays under the liquid.', why:'A denser object needs more of its volume immersed to displace enough liquid.', operation:'cancel g and rearrange', termId:'fraction' },
  ]);
  if (id === 'flow-rate') return textbook([
    { id:'area', title:'Take one cross-section', latex:'A', explanation:'A is the area of the pipe opening.', why:'Every flow measurement begins at one chosen section.', termId:'area' },
    { id:'distance', title:'Find the distance moved', latex:'\\Delta x=vt', explanation:'In time t, fluid moving at speed v travels distance vt.', why:'Speed is distance divided by time.', operation:'speed × time', termId:'distance' },
    { id:'volume', title:'Build the moving volume', latex:'V=A\\Delta x=A(vt)', explanation:'The moving slice is area multiplied by its travelled distance.', why:'This is the volume that crosses the section during time t.', operation:'area × distance', termId:'volume' },
    { id:'rate', title:'Divide by time', latex:'Q=\\frac{V}{t}=\\frac{Avt}{t}', explanation:'Dividing the volume by the time gives volume per second.', why:'A rate always means “how much per unit time”.', operation:'volume ÷ time', termId:'rate' },
    { id:'complete', title:'Rate of flow', latex:'Q=Av', explanation:'The time cancels, leaving area multiplied by speed.', why:'This compact result is the starting line for continuity.', operation:'cancel the common time', termId:'result' },
  ]);
  if (id === 'continuity') return textbook([
    { id:'packet', title:'Follow one packet', latex:'V_1=V_2', explanation:'The same small volume enters and leaves a steady incompressible flow.', why:'No fluid is created, destroyed or stored between the two sections.', termId:'packet' },
    { id:'volume1', title:'Write the inlet volume', latex:'V_1=A_1\\Delta x_1', explanation:'At section 1, volume is area A₁ times distance Δx₁.', why:'A cross-section multiplied by a length gives volume.', operation:'area 1 × distance 1', termId:'volume1' },
    { id:'volume2', title:'Write the outlet volume', latex:'V_2=A_2\\Delta x_2', explanation:'At section 2, the same packet is area A₂ times distance Δx₂.', why:'The two expressions describe the same amount of fluid.', operation:'area 2 × distance 2', termId:'volume2' },
    { id:'speed', title:'Replace distance with speed', latex:'\\Delta x_1=v_1\\Delta t,\\quad \\Delta x_2=v_2\\Delta t', explanation:'Both distances are speed multiplied by the same time interval.', why:'Using one time interval allows it to cancel.', operation:'distance = speed × time', termId:'distance' },
    { id:'complete', title:'Equation of continuity', latex:'A_1v_1\\Delta t=A_2v_2\\Delta t\\Rightarrow A_1v_1=A_2v_2', explanation:'After the common time cancels, area times speed is equal at both sections.', why:'A smaller area must carry the same flow with a larger speed.', operation:'cancel Δt', termId:'result' },
  ]);
  if (id === 'viscosity') return textbook([
    { id:'motion', title:'Start with a sphere in a real fluid', latex:'v', explanation:'A sphere moving through a real liquid drags nearby layers of liquid.', why:'Real fluids have internal friction called viscosity.', termId:'motion' },
    { id:'viscosity', title:'Name the fluid property', latex:'\\eta', explanation:'η measures how strongly the fluid resists layers sliding past each other.', why:'Water and honey can have the same sphere and speed but different drag.', operation:'fluid stickiness', termId:'viscosity' },
    { id:'radius', title:'Include sphere size', latex:'r', explanation:'A larger sphere touches more fluid and experiences more drag.', why:'Stokes’ result is directly proportional to radius.', operation:'sphere radius', termId:'radius' },
    { id:'speed', title:'Include speed', latex:'F_d\\propto v', explanation:'Faster motion creates a larger opposing drag force.', why:'At low speed, drag grows in direct proportion to speed.', operation:'drag grows with speed', termId:'speed' },
    { id:'complete', title:'Stokes’ law', latex:'F_d=6\\pi\\eta r v', explanation:'The drag force combines viscosity, radius and speed.', why:'This is valid for a small smooth sphere in slow laminar flow.', operation:'all three causes together', termId:'drag' },
  ]);
  if (id === 'terminal-velocity') return textbook([
    { id:'weight', title:'Write the weight', latex:'W=\\frac{4}{3}\\pi r^3\\rho_s g', explanation:'The sphere’s weight pulls it down.', why:'Mass equals solid density times sphere volume.', termId:'weight' },
    { id:'upthrust', title:'Write the upthrust', latex:'U=\\frac{4}{3}\\pi r^3\\rho_l g', explanation:'The liquid pushes up with the weight of liquid displaced.', why:'This is the Archimedes force on the falling sphere.', termId:'upthrust' },
    { id:'drag', title:'Write viscous drag', latex:'F_d=6\\pi\\eta r v', explanation:'Viscous drag points upward while the sphere falls.', why:'Drag grows as speed increases.', operation:'Stokes’ law', termId:'drag' },
    { id:'balance', title:'Balance the forces', latex:'W=U+F_d', explanation:'At terminal speed, the sphere no longer accelerates.', why:'The downward weight is exactly balanced by upthrust and drag.', operation:'net force = 0', termId:'balance' },
    { id:'solve', title:'Isolate terminal speed', latex:'6\\pi\\eta r v_t=\\frac{4}{3}\\pi r^3g(\\rho_s-\\rho_l)', explanation:'Subtract upthrust from weight and replace v with vₜ.', why:'Solving the force balance reveals what controls the final speed.', operation:'weight − upthrust = drag', termId:'solve' },
    { id:'complete', title:'Terminal velocity', latex:'v_t=\\frac{2r^2g(\\rho_s-\\rho_l)}{9\\eta}', explanation:'The final speed increases with radius and density difference, but decreases with viscosity.', why:'Every symbol now comes from one of the three forces on the sphere.', operation:'simplify the balance', termId:'result' },
  ]);
  return [
    { id:'constant', title:'Start with energy per kelvin', latex:'k_B = 0.08617\\,\\mathrm{meV/K}', explanation:'The Boltzmann constant tells us how much microscopic energy belongs to each kelvin.', why:'A constant is a fixed conversion factor, like centimetres per metre.', operation:'energy for one kelvin', termId:'kb', sceneTargetId:target('kb'), value:value('kb'), unit:unit('kb') },
    { id:'temperature', title:'Use absolute temperature', latex:'T(K)=T(°C)+273.15', explanation:'The formula needs temperature measured from absolute zero, so Celsius must be converted to kelvin.', why:'Kelvin starts at the point where thermal motion is at its minimum.', operation:'Celsius + 273.15', termId:'temperature', sceneTargetId:target('temperature'), value:value('temperature'), unit:unit('temperature') },
    { id:'multiply', title:'Multiply energy per kelvin by kelvin', latex:'E_{th}=k_B\\times T', explanation:'If one kelvin gives kB energy, T kelvin gives kB multiplied by T.', why:'This is why multiplication appears: the same small energy is counted once for every kelvin.', operation:'energy per kelvin × number of kelvin', termId:'kb', sceneTargetId:target('kb') },
    { id:'result', title:'See the microscopic result', latex:'E_{th}=k_B T', explanation:'The particles now have a definite thermal-energy value, and that energy appears as vibration in the lattice.', why:'More temperature means more thermal energy and larger vibration.', operation:'more T → more particle motion', termId:'energy', sceneTargetId:target('energy'), value:value('energy'), unit:unit('energy') },
  ];
}

function formatValue(value: number | string) {
  return typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 4 }) : value;
}

function DerivationVisual({ id, step }: { id: StudioId; step: DerivationStep }) {
  const target = step.sceneTargetId;
  if (id === 'venturi' || id === 'bernoulli') {
    return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Animated pipe showing pressure and speed changing">
      <defs><linearGradient id="studio-water" x1="0" x2="1"><stop offset="0" stopColor="#90a4ae"/><stop offset="1" stopColor="#cfd8dc"/></linearGradient></defs>
      <path className="studio-pipe" d="M42 82 H205 C255 82 270 132 318 132 C366 132 385 82 435 82 H598 V218 H435 C385 218 366 168 318 168 C270 168 255 218 205 218 H42 Z" />
      <path className="studio-water" d="M42 103 H205 C248 103 267 153 318 153 C369 153 388 103 435 103 H598 V197 H435 C388 197 369 147 318 147 C267 147 248 197 205 197 H42 Z" />
      {Array.from({ length: 10 }, (_, index) => <circle key={index} className="studio-flow-dot" cx={70 + index * 55} cy={150} r="4" style={{ animationDelay: `${index * -0.24}s` }} />)}
      <g className={target === 'inlet' ? 'studio-callout is-active' : 'studio-callout'}><line x1="120" y1="65" x2="120" y2="35"/><text x="92" y="25">wide inlet</text><text x="105" y="55">v₁</text></g>
      <g className={target === 'throat' || target === 'outlet' ? 'studio-callout is-active' : 'studio-callout'}><line x1="318" y1="118" x2="318" y2="35"/><text x="286" y="25">narrow throat</text><text x="305" y="108">v₂</text></g>
      <text className="studio-caption" x="28" y="274">same water • smaller area → faster flow → less pressure</text>
    </svg>;
  }
  if (id === 'torricelli') {
    return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Tank with water jet leaving an orifice">
      <path className="studio-tank" d="M140 38 V238 H390 V38"/><path className="studio-fluid" d="M143 92 H387 V238 H143 Z"/>
      <path className="studio-jet" d="M390 206 C470 208 520 236 588 263"/><circle className="studio-orifice" cx="390" cy="206" r="7"/>
      <line className={target === 'surface' ? 'studio-measure is-active' : 'studio-measure'} x1="112" y1="92" x2="112" y2="206"/><text x="72" y="155">h₁ − h₂</text>
      <text className={target === 'orifice' ? 'studio-label is-active' : 'studio-label'} x="400" y="195">hole / v₂</text><text className="studio-caption" x="28" y="274">height above the hole becomes jet speed</text>
    </svg>;
  }
  if (id === 'archimedes') {
    return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Block floating in water with upward buoyant force">
      <path className="studio-tank" d="M110 42 V242 H530 V42"/><path className="studio-fluid" d="M113 110 H527 V242 H113 Z"/>
      <rect className={target === 'object' ? 'studio-object is-active' : 'studio-object'} x="276" y="89" width="88" height="88" rx="8"/><line className={target === 'buoyancy' || target === 'liquid' ? 'studio-force is-active' : 'studio-force'} x1="320" y1="215" x2="320" y2="176"/><polygon className="studio-arrow" points="320,162 311,180 329,180"/><text x="335" y="185">Fᵦ up</text><text className="studio-caption" x="28" y="274">deeper water pushes harder → one net force upward</text>
    </svg>;
  }
  if (id === 'searle') {
    return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Wire stretching under a hanging load">
      <line className="studio-frame" x1="180" y1="36" x2="460" y2="36"/><line className="studio-frame" x1="230" y1="36" x2="230" y2="66"/><line className="studio-frame" x1="410" y1="36" x2="410" y2="66"/>
      <line className={target === 'wire' ? 'studio-wire is-active' : 'studio-wire'} x1="230" y1="66" x2="230" y2="206"/><line className="studio-reference" x1="410" y1="66" x2="410" y2="194"/><rect className={target === 'hanger' ? 'studio-object is-active' : 'studio-object'} x="204" y="206" width="52" height="28" rx="4"/><line className={target === 'micrometer' ? 'studio-measure is-active' : 'studio-measure'} x1="206" y1="257" x2="252" y2="257"/><text x="267" y="262">ΔL</text><text className="studio-caption" x="28" y="274">force pulls down • micrometer measures the tiny change in length</text>
    </svg>;
  }
  return <svg className="studio-visual" viewBox="0 0 640 300" role="img" aria-label="Particles vibrating as temperature rises">
    <g className={target === 'lattice' ? 'studio-lattice is-active' : 'studio-lattice'}>{Array.from({ length: 20 }, (_, index) => { const x = 190 + (index % 5) * 64; const y = 66 + Math.floor(index / 5) * 44; return <circle key={index} cx={x} cy={y} r="11" style={{ animationDelay: `${index * -0.12}s` }}/>; })}</g>
    <path className="studio-curve" d="M110 235 C185 220 205 206 280 200 S390 168 500 105"/><circle className="studio-curve-dot" cx="500" cy="105" r="7"/><text className="studio-caption" x="28" y="274">more thermal energy → larger particle motion</text>
  </svg>;
}

const termNames: Record<string, string> = {
  p1: 'P₁: inlet pressure', ke1: '½ρv₁²: inlet motion', pe1: 'ρgh₁: inlet height',
  p2: 'P₂: throat pressure', ke2: '½ρv₂²: throat motion', pe2: 'ρgh₂: throat height',
  speed: 'v₂: exit speed', gravity: '2g: gravity', head: 'h₁ − h₂: water depth',
  force: 'Fᵦ: upward force', density: 'ρ: liquid density', volume: 'Vdisp: pushed-aside volume',
  youngs: 'Y: wire stiffness', length: 'L: original length', area: 'A: wire area', extension: 'ΔL: extension',
  energy: 'Eth: thermal energy', kb: 'kB: energy per kelvin', temperature: 'T: temperature',
  stress: 'σ: force per area', strain: 'ε: length ratio', shear: 'γ: sideways strain',
  modulus: 'Y/K/G: elastic modulus', work: 'W: work done', average: 'F/2: average force', spring: 'k: stiffness',
  depth: 'ΔP: pressure difference', upthrust: 'Fb: upward force', displaced: 'Vd: displaced volume', balance: 'balanced forces',
  fraction: 'Vd/Vo: submerged fraction', rate: 'Q: volume per second', result: 'final relation', packet: 'same fluid packet',
  volume1: 'A1Δx1: inlet volume', volume2: 'A2Δx2: outlet volume', distance: 'Δx: distance travelled',
  motion: 'v: moving sphere', viscosity: 'η: fluid resistance', radius: 'r: sphere radius', drag: 'Fd: viscous drag',
  weight: 'W: weight', solve: 'solve the balance',
  particles: 'particles: building blocks', order: 'long-range order', amorphous: 'short-range order', polymer: 'linked chains',
  compare: 'compare arrangements', classification: 'solid structure map',
};

function StudioTermBadge({ x, y, label, active }: { x: number; y: number; label: string; active: boolean }) {
  return <g className={`studio-live-label ${active ? 'is-active' : ''}`} transform={`translate(${x} ${y})`}>
    <rect width="174" height="27" rx="5" />
    <text x="10" y="18">{label}</text>
  </g>;
}

type VisualStep = Pick<DerivationStep, 'termId' | 'sceneTargetId' | 'termLabel'>;

function SynchronizedVisual({ id, step, index, total }: { id: StudioId; step: VisualStep; index: number; total: number }) {
  const target = step.sceneTargetId;
  const progress = Math.min(1, (index + 1) / Math.max(total, 1));
  const label = termNames[step.termId] ?? step.termLabel ?? step.termId;
  const stageClass = `studio-visual studio-synced studio-progress-${index + 1}`;
  if (id === 'venturi' || id === 'bernoulli' || id === 'flow-rate' || id === 'continuity') {
    const inletActive = target === 'inlet' || target === 'pipe' || target === 'flow' || target === 'area' || target === 'volume1';
    const throatActive = target === 'throat' || target === 'outlet' || target === 'volume2';
    const scale = 0.88 + progress * 0.12;
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. Wide inlet and narrow throat are linked to this equation step.`}>
      <defs><linearGradient id="studio-water-synced" x1="0" x2="1"><stop offset="0" stopColor="#90a4ae"/><stop offset="1" stopColor="#cfd8dc"/></linearGradient></defs>
      <g className="studio-apparatus" style={{ transform: `scale(${scale})`, transformOrigin: '320px 150px' }}>
        <path className="studio-pipe" d="M42 82 H205 C255 82 270 132 318 132 C366 132 385 82 435 82 H598 V218 H435 C385 218 366 168 318 168 C270 168 255 218 205 218 H42 Z" />
        <path className="studio-water" d="M42 103 H205 C248 103 267 153 318 153 C369 153 388 103 435 103 H598 V197 H435 C388 197 369 147 318 147 C267 147 248 197 205 197 H42 Z" />
        {Array.from({ length: 10 }, (_, dot) => <circle key={dot} className="studio-flow-dot" cx={70 + dot * 55} cy={150} r="4" style={{ animationDelay: `${dot * -0.24}s`, animationDuration: `${Math.max(0.8, 2.7 - progress * 1.6)}s` }} />)}
      </g>
      <g className={`studio-physics-overlay ${step.termId === 'p1' ? 'is-visible' : ''}`}><line x1="76" y1="128" x2="170" y2="128"/><polygon points="170,128 154,120 154,136"/><text x="76" y="118">pressure push P₁</text></g>
      <g className={`studio-physics-overlay ${step.termId === 'p2' ? 'is-visible' : ''}`}><line x1="560" y1="128" x2="470" y2="128"/><polygon points="470,128 486,120 486,136"/><text x="448" y="118">pressure push P₂</text></g>
      <g className={`studio-physics-overlay ${step.termId === 'ke1' || step.termId === 'ke2' ? 'is-visible studio-speed-overlay' : ''}`}><line x1={step.termId === 'ke1' ? 78 : 290} y1="177" x2={step.termId === 'ke1' ? 174 : 356} y2="177"/><polygon points={step.termId === 'ke1' ? '174,177 158,169 158,185' : '356,177 340,169 340,185'}/><text x={step.termId === 'ke1' ? 80 : 286} y="197">motion energy</text></g>
      <g className={`studio-physics-overlay ${step.termId === 'pe1' || step.termId === 'pe2' ? 'is-visible' : ''}`}><line x1="205" y1="82" x2="205" y2="218"/><line x1="197" y1="82" x2="213" y2="82"/><line x1="197" y1="218" x2="213" y2="218"/><text x="216" y="154">height h</text></g>
      <StudioTermBadge x={42} y={12} label="wide inlet: A₁ / v₁" active={inletActive} />
      <StudioTermBadge x={424} y={12} label="throat: A₂ / v₂" active={throatActive} />
      <StudioTermBadge x={232} y={246} label={label} active />
      <text className="studio-caption" x="28" y="294">same water • smaller area → faster flow → less pressure</text>
    </svg>;
  }
  if (id === 'torricelli') {
    const surface = 207 - progress * 112;
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. The water depth and jet are animated for this step.`}>
      <path className="studio-tank" d="M140 38 V238 H390 V38"/><path className="studio-fluid studio-apparatus" style={{ transition: 'd 800ms ease' }} d={`M143 ${surface} H387 V238 H143 Z`} />
      <path className="studio-jet studio-apparatus" style={{ opacity: step.termId === 'speed' ? 1 : Math.max(.15, progress * .35) }} d="M390 206 C470 208 520 236 588 263"/><circle className="studio-orifice" cx="390" cy="206" r="7"/>
      <g className={`studio-physics-overlay ${step.termId === 'gravity' ? 'is-visible' : ''}`}><line x1="430" y1="82" x2="430" y2="132"/><polygon points="430,148 421,130 439,130"/><text x="442" y="116">gravity g</text></g>
      <line className={`studio-measure ${target === 'surface' ? 'is-active' : ''}`} x1="112" y1={surface} x2="112" y2="206"/><StudioTermBadge x={32} y={12} label="tank surface: h₁" active={target === 'surface'} /><StudioTermBadge x={400} y={12} label="hole: h₂ / v₂" active={target === 'orifice'} /><StudioTermBadge x={232} y={246} label={label} active /><text className="studio-caption" x="28" y="294">height above the hole becomes jet speed</text>
    </svg>;
  }
  if (id === 'archimedes' || id === 'floatation') {
    const objectY = 38 + progress * 53;
    const arrowY = objectY + 87;
    const objectActive = ['object', 'fraction', 'displaced'].includes(target);
    const forceActive = ['buoyancy', 'liquid', 'upthrust', 'weight', 'balance', 'depth'].includes(target);
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. The block enters the water and the upward force appears.`}>
      <path className="studio-tank" d="M110 42 V242 H530 V42"/><path className="studio-fluid" d="M113 110 H527 V242 H113 Z"/>
      <rect className={`studio-object studio-apparatus ${objectActive ? 'is-active' : ''}`} style={{ transition: 'y 850ms ease' }} x="276" y={objectY} width="88" height="88" rx="8"/>
      <line className={`studio-force ${forceActive ? 'is-active' : ''}`} x1="320" y1={arrowY} x2="320" y2={arrowY - 38}/><polygon className="studio-arrow" points={`320,${arrowY - 52} 311,${arrowY - 34} 329,${arrowY - 34}`}/>
      <g className={`studio-physics-overlay ${step.termId === 'density' ? 'is-visible' : ''}`}><line x1="170" y1="122" x2="170" y2="190"/><polygon points="170,204 161,186 179,186"/><text x="184" y="166">pressure grows with depth</text></g>
      <g className={`studio-physics-overlay ${step.termId === 'gravity' ? 'is-visible' : ''}`}><line x1="420" y1="66" x2="420" y2="112"/><polygon points="420,128 411,110 429,110"/><text x="433" y="95">weight</text></g>
      <StudioTermBadge x={36} y={12} label="liquid: ρ" active={target === 'liquid'} /><StudioTermBadge x={430} y={12} label="object: Vdisp" active={target === 'object'} /><StudioTermBadge x={232} y={246} label={label} active /><text className="studio-caption" x="28" y="294">deeper water pushes harder → one net force upward</text>
    </svg>;
  }
  if (id === 'searle' || id === 'elastic' || id === 'strain-energy') {
    const wireEnd = 88 + progress * 118;
    const wireActive = ['wire', 'area', 'extension', 'stress', 'strain', 'shear', 'modulus', 'spring', 'energy'].includes(target);
    const loadActive = ['hanger', 'force', 'weight'].includes(target);
    const measureActive = ['micrometer', 'extension', 'work'].includes(target);
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. The wire extends as force and measurement terms appear.`}>
      <line className="studio-frame" x1="180" y1="36" x2="460" y2="36"/><line className="studio-frame" x1="230" y1="36" x2="230" y2="66"/><line className="studio-frame" x1="410" y1="36" x2="410" y2="66"/>
      <line className={`studio-wire studio-apparatus ${wireActive ? 'is-active' : ''}`} style={{ transition: 'y2 850ms ease' }} x1="230" y1="66" x2="230" y2={wireEnd}/><line className="studio-reference" x1="410" y1="66" x2="410" y2="194"/><rect className={`studio-object ${loadActive ? 'is-active' : ''}`} x="204" y={wireEnd} width="52" height="28" rx="4"/><line className={`studio-measure ${measureActive ? 'is-active' : ''}`} x1="206" y1="257" x2="252" y2="257"/>
      <g className={`studio-physics-overlay ${step.termId === 'force' ? 'is-visible' : ''}`}><line x1="180" y1={wireEnd - 12} x2="180" y2={wireEnd + 25}/><polygon points={`180,${wireEnd + 38} 171,${wireEnd + 20} 189,${wireEnd + 20}`}/><text x="80" y={wireEnd + 22}>pulling force F</text></g>
      <StudioTermBadge x={36} y={12} label="wire: L / A" active={target === 'wire'} /><StudioTermBadge x={430} y={12} label="load: F" active={target === 'hanger'} /><StudioTermBadge x={232} y={246} label={label} active /><text className="studio-caption" x="28" y="294">force pulls down • micrometer measures ΔL</text>
    </svg>;
  }
  if (id === 'viscosity' || id === 'terminal-velocity') {
    const sphereY = 58 + progress * 116;
    const arrowTop = sphereY - 42;
    const arrowBottom = sphereY + 42;
    const falling = target === 'sphere' || target === 'motion' || target === 'weight' || target === 'radius';
    const dragActive = target === 'drag' || target === 'viscosity' || target === 'balance' || target === 'solve';
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. A sphere falls through a viscous liquid while the forces are introduced.`}>
      <rect className="studio-fluid studio-apparatus" x="190" y="28" width="260" height="232" rx="16"/>
      <circle className={`studio-object studio-apparatus ${falling ? 'is-active' : ''}`} cx="320" cy={sphereY} r="27"/>
      <line className={`studio-force ${target === 'weight' ? 'is-active' : ''}`} x1="320" y1={sphereY - 28} x2="320" y2={sphereY - 58}/><polygon className="studio-arrow" points={`320,${sphereY - 70} 311,${sphereY - 52} 329,${sphereY - 52}`}/>
      <line className={`studio-force ${dragActive ? 'is-active' : ''}`} x1="320" y1={sphereY + 28} x2="320" y2={sphereY + 58}/><polygon className="studio-arrow" points={`320,${sphereY + 70} 311,${sphereY + 52} 329,${sphereY + 52}`}/>
      <StudioTermBadge x={36} y={12} label="sphere: r / ρs" active={falling} /><StudioTermBadge x={430} y={12} label="liquid: η / ρl" active={target === 'liquid' || target === 'viscosity'} /><StudioTermBadge x={232} y={246} label={label} active />
      <text className="studio-caption" x="28" y="294">weight down • buoyancy and viscous drag up</text>
    </svg>;
  }
  if (id === 'solids') {
    const crystalActive = target === 'lattice' || target === 'order' || target === 'classification';
    const amorphousActive = target === 'amorphous';
    return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. Crystal order, amorphous order and polymer chains are compared.`}>
      <g className={`studio-lattice studio-apparatus ${crystalActive ? 'is-active' : ''}`} opacity={crystalActive ? 1 : .55}>{Array.from({ length: 12 }, (_, dot) => <circle key={dot} cx={76 + (dot % 4) * 48} cy={76 + Math.floor(dot / 4) * 48} r="10"/>)}<text className="studio-caption" x="44" y="232">crystalline / repeating rows</text></g>
      <g className={`studio-apparatus ${amorphousActive ? 'is-active' : ''}`} opacity={amorphousActive ? 1 : .55}>{[ [290,70],[344,62],[315,105],[380,112],[278,145],[350,158],[410,148],[300,196],[370,202] ].map(([x,y], dot) => <circle key={dot} className="studio-object" cx={x} cy={y} r="10"/>)}<text className="studio-caption" x="268" y="232">amorphous / local groups</text></g>
      <g className="studio-apparatus" opacity={target === 'polymer' ? 1 : .55}><path className="studio-wire" d="M472 75 C515 45 558 105 508 134 S456 204 560 206"/><circle className="studio-object" cx="472" cy="75" r="8"/><circle className="studio-object" cx="515" cy="45" r="8"/><circle className="studio-object" cx="558" cy="105" r="8"/><circle className="studio-object" cx="508" cy="134" r="8"/><circle className="studio-object" cx="456" cy="204" r="8"/><circle className="studio-object" cx="560" cy="206" r="8"/><text className="studio-caption" x="466" y="232">polymer / linked chain</text></g>
      <StudioTermBadge x={36} y={12} label={label} active /><text className="studio-caption" x="28" y="274">structure first → properties later</text>
    </svg>;
  }
  const dotX = 158 + progress * 340;
  const dotY = 225 - progress * 120;
  return <svg key={`${id}-${step.termId}`} className={stageClass} viewBox="0 0 640 300" role="img" aria-label={`${label}. Particles vibrate while the heating curve advances.`}>
    <g className={`studio-lattice studio-apparatus ${target === 'lattice' ? 'is-active' : ''}`} style={{ transform: `scale(${1 + progress * .08})`, transformOrigin: '320px 125px', animationDuration: `${Math.max(.45, 1.55 - progress)}s` }}>{Array.from({ length: 20 }, (_, dot) => { const x = 190 + (dot % 5) * 64; const y = 66 + Math.floor(dot / 5) * 44; return <circle key={dot} cx={x} cy={y} r="11" style={{ animationDelay: `${dot * -.12}s` }}/>; })}</g>
    <path className="studio-curve" d="M110 235 C185 220 205 206 280 200 S390 168 500 105"/><circle className="studio-curve-dot studio-apparatus" style={{ transition: 'cx 900ms ease, cy 900ms ease' }} cx={dotX} cy={dotY} r="7"/><StudioTermBadge x={36} y={12} label="solid particles" active={target === 'lattice'} /><StudioTermBadge x={430} y={12} label="heating curve" active /><StudioTermBadge x={232} y={246} label={label} active /><text className="studio-caption" x="28" y="294">more thermal energy → larger particle motion</text>
  </svg>;
}

function StepEquation({ latex, termId, index }: { latex: string; termId: string; index: number }) {
  const html = useMemo(() => katex.renderToString(latex, {
    displayMode: true,
    throwOnError: false,
    strict: 'ignore',
    trust: context => context.command === '\\htmlClass' || context.command === '\\htmlId',
  }), [latex]);
  return <div className="studio-equation" data-active-term={termId} aria-label={`Equation step ${index + 1}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

function EquationTutor({ steps, frame, activeTermId, onActiveTermChange }: { steps: DerivationStep[]; frame: StoryFrame; activeTermId: string; onActiveTermChange: (termId: string) => void }) {
  const terms = Array.from(new Map(steps.map(step => [step.termId, step])).values());
  const active = terms.find(step => step.termId === activeTermId) ?? terms.find(step => step.termId === frame.termId) ?? terms[0];
  if (!active) return null;
  return <section className="studio-equation-tutor" aria-label="Interactive equation tutor">
    <div className="studio-tutor-head"><div><span>Touch a symbol to learn it</span><strong>What does this part mean?</strong></div><small>Selected: {active.termLabel ?? active.termId}</small></div>
    <div className="studio-term-pills">{terms.map(step => <button type="button" key={step.termId} className={step.termId === active.termId ? 'is-selected' : ''} onClick={() => onActiveTermChange(step.termId)}>{step.termLabel ?? step.termId}</button>)}</div>
    <div className="studio-tutor-body">
      <div className="studio-tutor-meaning"><span>In simple words</span><b>{active.termLabel ?? active.termId}</b><p>{active.simpleExplanation ?? frame.explanation}</p></div>
      <div className="studio-tutor-why"><span>Why is it here?</span><p>{frame.why ?? active.why ?? 'This symbol carries one piece of the physical idea into the equation.'}</p>{frame.operation && <small>Step: {frame.operation}</small>}</div>
      {active.calculationLatex && <div className="studio-tutor-calculation"><span>Small calculation</span><StepEquation latex={active.calculationLatex} termId={active.termId} index={0}/></div>}
    </div>
  </section>;
}

function LegacyDerivationStudio() {
  const [selectedId, setSelectedId] = useState<StudioId>('venturi');
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeTermId, setActiveTermId] = useState('p1');
  const entry = studioEntries.find(item => item.id === selectedId) ?? studioEntries[0];
  const steps = useMemo(() => entry.build(), [entry]);
  const frames = useMemo(() => storyFor(selectedId, steps), [selectedId, steps]);
  const frame = frames[Math.min(stepIndex, frames.length - 1)];
  const activePhysicsStep = findTerm(steps, activeTermId) ?? findTerm(steps, frame.termId) ?? steps[0];
  const visualStep: VisualStep = { termId: activePhysicsStep.termId, sceneTargetId: activePhysicsStep.sceneTargetId, termLabel: activePhysicsStep.termLabel ?? frame.title };
  const complete = stepIndex >= frames.length - 1;

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update(); query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  useEffect(() => { setStepIndex(0); setPlaying(false); setWhyOpen(false); setActiveTermId('p1'); }, [selectedId]);
  useEffect(() => { setActiveTermId(frame.termId); }, [stepIndex, frame.termId]);
  useEffect(() => {
    if (!playing || reducedMotion || complete) return;
    const timer = window.setTimeout(() => setStepIndex(current => Math.min(current + 1, frames.length - 1)), 3000);
    return () => window.clearTimeout(timer);
  }, [playing, reducedMotion, complete, frames.length, stepIndex]);

  const select = (id: StudioId) => setSelectedId(id);
  const next = () => { if (complete) setPlaying(false); else setStepIndex(current => Math.min(current + 1, frames.length - 1)); };
  const previous = () => setStepIndex(current => Math.max(0, current - 1));
  const replay = () => { setStepIndex(0); setPlaying(!reducedMotion); };

  return <main className="studio-page">
    <section className="studio-hero margin">
      <div><span className="studio-kicker"><Sparkles size={15}/> Derivation Studio / learn by seeing</span><h1>Make the equation<br/><em>move.</em></h1><p>Choose a textbook derivation. Learn every symbol in plain words, watch the physical cause change, and build the formula one step at a time.</p></div>
      <div className="studio-hero-note"><BookOpen size={18}/><b>Not another lab mode</b><span>This is a quiet practice room for the mathematics behind selected experiments.</span></div>
    </section>
    <div className="studio-layout margin">
      <aside className="studio-library" aria-label="Derivation library"><div className="studio-library-head"><span>Textbook derivations</span><small>{studioEntries.length} visual lessons</small></div>{studioEntries.map(item => <button type="button" key={item.id} className={`studio-library-item ${item.id === selectedId ? 'is-selected' : ''}`} onClick={() => select(item.id)}><span className="studio-index">{String(studioEntries.indexOf(item) + 1).padStart(2, '0')}</span><span><b>{item.title}</b><small>{item.chapter}</small></span><ArrowRight size={15}/></button>)}<div className="studio-library-foot">Each lesson is tied to the equation used in its chapter. The related 3D experiment stays separate.</div></aside>
      <section className="studio-workbench studio-whiteboard" aria-live="polite">
        <header className="studio-workbench-head"><div><span className="studio-kicker">{entry.chapter}</span><h2>{entry.title}</h2><p>{entry.question}</p></div><a className="studio-open-experiment" href={`/lab?experiment=${entry.experiment}`}>Open experiment <ArrowRight size={16}/></a></header>
        <div className="studio-intro"><span>Before the symbols</span><p>{entry.intro}</p><small>{entry.note}</small></div>
        <div className="studio-board-layout">
          <section className="studio-derivation-board" aria-label="Complete derivation whiteboard">
            <div className="studio-board-heading"><div><span>Complete derivation / written from the start</span><strong>Follow the highlighted line. Every line stays visible.</strong></div><small>Step {stepIndex + 1} of {frames.length}</small></div>
            <div className="studio-board-rows">{frames.map((item, index) => <button type="button" key={item.id} aria-current={index === stepIndex ? 'step' : undefined} title="Show this derivation step in the 3D cue" className={`studio-board-row ${index === stepIndex ? 'is-active' : index < stepIndex ? 'is-done' : 'is-upcoming'}`} onClick={() => { setStepIndex(index); setPlaying(false); }}><span className="studio-board-number">{String(index + 1).padStart(2, '0')}</span><span className="studio-board-content"><b>{item.title}</b><small>{item.operation ?? 'physical meaning'}</small><StepEquation latex={item.latex} termId={index === stepIndex ? activeTermId : item.termId} index={index}/><em>{item.explanation}</em></span></button>)}</div>
          </section>
          <aside className="studio-stage studio-mini-stage" aria-label="Supporting 3D preview"><div className="studio-stage-head"><span>3D cue / click a line</span><strong>Line {stepIndex + 1}</strong></div><SynchronizedVisual id={entry.id} step={visualStep} index={stepIndex} total={frames.length}/><div className="studio-stage-reading"><b>{frame.title}</b><span>{frame.explanation}</span></div></aside>
        </div>
        <EquationTutor steps={steps} frame={frame} activeTermId={activeTermId} onActiveTermChange={setActiveTermId}/>
        <div className="studio-equation-card studio-board-line studio-current-line"><div className="studio-equation-head"><span>Current line / live value</span><small>{frame.operation ?? 'Watch the physical meaning change with this line'}</small></div>{frame.value !== undefined && <div className="studio-value"><b>{formatValue(frame.value)}</b><span>{frame.unit}</span></div>}</div>
        {complete && <section className="studio-final-equation" aria-label="Final equation"><span>Final equation / keep this result</span><StepEquation latex={finalLatex[entry.id]} termId={frame.termId} index={stepIndex}/><p>The symbols are now connected to the physical steps above. This is the line to carry into the related experiment.</p></section>}
        <div className="studio-step-strip" aria-label="Derivation steps">{frames.map((item, index) => <button type="button" key={item.id} className={index === stepIndex ? 'is-active' : index < stepIndex ? 'is-done' : ''} onClick={() => { setStepIndex(index); setPlaying(false); }}><span>{index + 1}</span><b>{item.title}</b><small>{item.operation ?? 'physical meaning'}</small></button>)}</div>
        <div className="studio-learning"><div><button type="button" className="studio-why-button" onClick={() => setWhyOpen(open => !open)}>Why did this step happen? {whyOpen ? '−' : '+'}</button>{whyOpen && <p>{frame.why}</p>}</div><div className="studio-controls"><button type="button" onClick={previous} disabled={stepIndex === 0}><ChevronLeft size={16}/> Previous</button><button type="button" className="studio-play" onClick={() => { if (complete) replay(); else setPlaying(active => !active); }}>{playing ? <Pause size={16}/> : <Play size={16}/>} {playing ? 'Pause story' : complete ? 'Replay story' : 'Play story'}</button><button type="button" onClick={next} disabled={complete}>Next <ChevronRight size={16}/></button><button type="button" onClick={replay} aria-label="Reset derivation"><RotateCcw size={15}/></button></div></div>
        {complete && <section className="studio-story-recap" aria-label="Complete derivation story"><div className="studio-story-recap-head"><div><span>Complete story / replay the board</span><strong>See how every line led to the final equation.</strong></div><button type="button" className="studio-play" onClick={replay}><Play size={16}/> Replay complete story</button></div><ol>{frames.map((item, index) => <li key={item.id}><b>{index + 1}</b><span>{item.title}</span><small>{item.operation ?? 'physical meaning'}</small><StepEquation latex={item.latex} termId={item.termId} index={index}/></li>)}</ol><div className="studio-complete"><span>Now open the experiment and change one parameter to see the same relationship respond in 3D.</span><a href={`/lab?experiment=${entry.experiment}`}>Try it in the lab <ArrowRight size={16}/></a></div></section>}
      </section>
    </div>
  </main>;
}

function GuidedStepLanguage({ frame, step }: { frame: StoryFrame; step: DerivationStep }) {
  const label = step.termLabel ?? step.termId;
  const meaning = step.simpleExplanation ?? frame.explanation;
  return <div className="studio-guided-language">
    <div><span>Say it in normal words</span><p>{meaning}</p></div>
    <div><span>Why do we do this now?</span><p>{frame.why ?? step.why ?? 'This line connects the physical observation to the next piece of mathematics.'}</p></div>
    <div><span>New symbol</span><p><b>{label}</b> is the part we are learning in this step.</p></div>
  </div>;
}

export function DerivationStudio() {
  const [selectedId, setSelectedId] = useState<StudioId>('venturi');
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const entry = studioEntries.find(item => item.id === selectedId) ?? studioEntries[0];
  const steps = useMemo(() => entry.build(), [entry]);
  const frames = useMemo(() => storyFor(selectedId, steps), [selectedId, steps]);
  const frame = frames[Math.min(stepIndex, frames.length - 1)];
  const active = findTerm(steps, frame.termId) ?? steps[0];
  const complete = stepIndex >= frames.length - 1;

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    update(); query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  useEffect(() => { setStepIndex(0); setPlaying(false); }, [selectedId]);
  useEffect(() => {
    if (!playing || reducedMotion || complete) return;
    const timer = window.setTimeout(() => setStepIndex(current => Math.min(current + 1, frames.length - 1)), 4200);
    return () => window.clearTimeout(timer);
  }, [playing, reducedMotion, complete, frames.length, stepIndex]);

  const select = (id: StudioId) => setSelectedId(id);
  const next = () => setStepIndex(current => Math.min(current + 1, frames.length - 1));
  const previous = () => setStepIndex(current => Math.max(0, current - 1));
  const replay = () => { setStepIndex(0); setPlaying(!reducedMotion); };
  const visualStep: VisualStep = { termId: active.termId, sceneTargetId: active.sceneTargetId, termLabel: active.termLabel ?? frame.title };

  return <main className="studio-page studio-guided-page">
    <section className="studio-guided-hero margin">
      <div><span className="studio-kicker"><Sparkles size={15}/> Derivation Studio / a teacher on the board</span><h1>See how the formula<br/><em>is born.</em></h1><p>We do not start by asking you to memorise symbols. First we watch what happens, then we name it, then we write only the line that explains it.</p></div>
      <div className="studio-guided-promise"><b>Use this lesson in three moves</b><ol><li>Look at the apparatus.</li><li>Read the sentence in plain words.</li><li>Press Next when the line makes sense.</li></ol></div>
    </section>
    <div className="studio-guided-shell margin">
      <aside className="studio-guided-lessons" aria-label="Choose a textbook derivation"><div className="studio-guided-lessons-head"><span>Chapter 5 lessons</span><small>{studioEntries.length} guided stories</small></div>{studioEntries.map((item, index) => <button type="button" key={item.id} className={item.id === selectedId ? 'is-selected' : ''} onClick={() => select(item.id)}><b>{String(index + 1).padStart(2, '0')}</b><span>{item.title}<small>{item.chapter.replace('Chapter 5 / ', '')}</small></span><ArrowRight size={15}/></button>)}</aside>
      <section className="studio-guided-lesson" aria-live="polite">
        <header className="studio-guided-lesson-head"><div><span className="studio-kicker">{entry.chapter}</span><h2>{entry.title}</h2><p>{entry.question}</p></div><a className="studio-open-experiment" href={`/lab?experiment=${entry.experiment}`}>Open the apparatus <ArrowRight size={16}/></a></header>
        <div className="studio-guided-grid">
          <section className="studio-guided-board" aria-label="Step-by-step derivation board">
            <div className="studio-guided-board-top"><span>Teacher&apos;s board</span><strong>Step {stepIndex + 1} / {frames.length}</strong></div>
            <div className="studio-guided-board-body"><span className="studio-guided-eyebrow">{stepIndex === 0 ? 'First, look at what is happening' : 'Now add one new idea'}</span><h3>{frame.title}</h3><p className="studio-guided-lead">{frame.explanation}</p><div className="studio-guided-equation"><StepEquation latex={frame.latex} termId={frame.termId} index={stepIndex}/></div><GuidedStepLanguage frame={frame} step={active}/>{active.calculationLatex && <div className="studio-guided-calculation"><span>Small calculation behind this line</span><StepEquation latex={active.calculationLatex} termId={active.termId} index={0}/></div>}</div>
            <div className="studio-guided-board-controls"><button type="button" onClick={previous} disabled={stepIndex === 0}><ChevronLeft size={16}/> Back</button><button type="button" className="studio-play" onClick={() => complete ? replay() : setPlaying(current => !current)}>{playing ? <Pause size={16}/> : <Play size={16}/>} {playing ? 'Pause lesson' : complete ? 'Replay the lesson' : 'Play lesson'}</button><button type="button" onClick={next} disabled={complete}>Next idea <ChevronRight size={16}/></button></div>
          </section>
          <aside className="studio-guided-scene" aria-label="Animated apparatus for this derivation step"><div className="studio-guided-scene-head"><span>Watch the physical cause</span><strong>{active.termLabel ?? frame.title}</strong></div><SynchronizedVisual id={entry.id} step={visualStep} index={stepIndex} total={frames.length}/><div className="studio-guided-scene-note"><b>What to notice</b><p>{frame.explanation}</p></div></aside>
        </div>
        <div className="studio-guided-timeline" aria-label="Lesson progress">{frames.map((item, index) => <button type="button" key={item.id} className={index === stepIndex ? 'is-active' : index < stepIndex ? 'is-done' : ''} onClick={() => { setStepIndex(index); setPlaying(false); }}><span>{index + 1}</span><b>{item.title}</b></button>)}</div>
        {complete && <section className="studio-guided-finish"><span>Now the whole story is visible</span><h3>{entry.title} — from observation to equation</h3><p>Replay the lesson to watch the apparatus and the board move together, or open the lab and try the relationship with your own values.</p><button type="button" className="studio-play" onClick={replay}><Play size={16}/> Replay from the beginning</button></section>}
      </section>
    </div>
  </main>;
}
