import type { ExperimentId } from '../components/ExperimentSwitcher';

export type Lesson = {
  slug: ExperimentId;
  title: string;
  category: 'Solids' | 'Fluids';
  level: 'Introductory' | 'Intermediate' | 'Advanced';
  teaser: string;
  concept: string;
  principle: string;
  explanation: string;
  challenge: string;
  question: string;
  options: string[];
  answer: number;
  reasoning: string;
};

// Sample editorial and practice copy. The illustration plate follows this order.
export const lessons: Lesson[] = [
  {
    slug: 'solids', title: 'Classification of Solids', category: 'Solids', level: 'Introductory',
    teaser: 'Look inside a crystal, a sheet of glass and a polymer.',
    concept: 'The patterns inside matter',
    principle: 'Crystalline · Amorphous · Polymeric',
    explanation: 'A crystal has a repeating arrangement of atoms or ions. Glass has order over short distances, but that pattern does not repeat throughout the solid. Polymers have long molecular chains and can contain both ordered and disordered regions.',
    challenge: 'Switch from a crystal to glass. Raise the temperature slowly and compare the shapes of the heating curves.',
    question: 'Which sample has a regular arrangement of ions that repeats throughout the solid?',
    options: ['Window glass', 'A salt crystal', 'An amorphous polymer'], answer: 1,
    reasoning: 'In a salt crystal, sodium and chloride ions form an ordered lattice. The same arrangement repeats across the crystal.',
  },
  {
    slug: 'bernoulli', title: 'Bernoulli’s Equation', category: 'Fluids', level: 'Intermediate',
    teaser: 'Follow the energy of water as a pipe rises and narrows.',
    concept: 'Energy along a streamline',
    principle: 'P + ½ρv² + ρgh = constant',
    explanation: 'For steady, incompressible flow with negligible friction, the sum of pressure, kinetic energy per unit volume and gravitational potential energy per unit volume stays constant along a streamline. Here ρ is density, v is speed and h is elevation.',
    challenge: 'Set the two heights equal. Narrow the outlet and look for a change in pressure as the water speeds up.',
    question: 'An ideal fluid gains speed along a horizontal pipe. What happens to its static pressure?',
    options: ['It falls', 'It rises', 'It stays the same'], answer: 0,
    reasoning: 'At constant height the gravitational term stays fixed. A rise in kinetic energy per unit volume must come with a fall in pressure.',
  },
  {
    slug: 'searle', title: 'Searle’s Apparatus', category: 'Solids', level: 'Advanced',
    teaser: 'Use a wire, a set of weights and a micrometer to measure stiffness.',
    concept: 'Stretching a wire',
    principle: 'Y = FL / (A ΔL)',
    explanation: 'Young’s modulus relates tensile stress to strain in the linear elastic region. F is the additional force, L the initial length, A the cross-sectional area and ΔL the corresponding extension. A second wire gives the measuring frame a reference.',
    challenge: 'Balance the spirit level and record the micrometer reading. Add one weight, rebalance and record again. Repeat within the proportional limit.',
    question: 'If the load doubles within the linear elastic region, what happens to the extension of the same wire?',
    options: ['It halves', 'It stays the same', 'It doubles'], answer: 2,
    reasoning: 'For a fixed wire in the linear elastic region, the extension is directly proportional to the added force.',
  },
  {
    slug: 'archimedes', title: 'Archimedes’ Principle', category: 'Fluids', level: 'Introductory',
    teaser: 'Find the point where a wooden block begins to sink.',
    concept: 'The weight of displaced water',
    principle: 'Fᵦ = ρgV',
    explanation: 'The buoyant force on an object equals the weight of the fluid it displaces. In the formula, ρ is fluid density, g is gravitational acceleration and V is the volume displaced. A floating block settles where the buoyant force balances its weight.',
    challenge: 'Keep the block unchanged and increase the liquid density. Watch how much of the block stays underwater.',
    question: 'A block floats at rest. How large is the upward buoyant force?',
    options: ['Equal to the block’s weight', 'Greater than its weight', 'Zero'], answer: 0,
    reasoning: 'The block has no vertical acceleration. The downward weight and upward buoyant force balance.',
  },
  {
    slug: 'venturi', title: 'Venturi Relation', category: 'Fluids', level: 'Intermediate',
    teaser: 'Compare the liquid levels on either side of a constriction.',
    concept: 'Measuring a pressure drop',
    principle: 'A₁v₁ = A₂v₂',
    explanation: 'The same volume passes every cross-section of a pipe each second during steady incompressible flow. A smaller area therefore means a higher speed. In an ideal horizontal Venturi tube, the pressure in the narrow throat is lower than in the wide section.',
    challenge: 'Keep inlet speed fixed and narrow the throat. Compare the two liquid levels with the pressure readings.',
    question: 'A tube’s area halves while its volume flow rate stays constant. What happens to the mean speed?',
    options: ['It halves', 'It doubles', 'It quadruples'], answer: 1,
    reasoning: 'Volume flow rate is area times mean speed. Halving the area requires twice the speed to carry the same volume each second.',
  },
  {
    slug: 'torricelli', title: 'Torricelli’s Theorem', category: 'Fluids', level: 'Intermediate',
    teaser: 'Move a tank opening and trace the changing arc of a water jet.',
    concept: 'Water leaving an open tank',
    principle: 'v = √(2gh)',
    explanation: 'For a small opening in a large open tank, the ideal exit speed depends on h, the vertical drop from the free surface to the opening. The model assumes atmospheric pressure at both points, negligible losses and a nearly stationary free surface.',
    challenge: 'Keep the hole in place. Increase the depth above it and compare the two exit speeds.',
    question: 'If the water depth above the opening becomes four times as large, how does the ideal exit speed change?',
    options: ['It stays the same', 'It quadruples', 'It doubles'], answer: 2,
    reasoning: 'Exit speed grows with the square root of depth. The square root of four is two.',
  },
];

export const lessonFor = (key: string | null) => lessons.find(({ slug }) => slug === key) ?? lessons[0];
export const numberOf = (item: Lesson) => String(lessons.indexOf(item) + 1).padStart(2, '0');
export const openLab = (item: Lesson) => '/lab?experiment=' + item.slug;
export const readTheory = (item: Lesson) => '/theory?topic=' + item.slug;
export const writeNote = (item: Lesson) => '/notebook?topic=' + item.slug;
