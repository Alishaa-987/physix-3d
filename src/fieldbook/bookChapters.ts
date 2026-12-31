export type BookChapter = {
  number: number;
  title: string;
  page: number;
  topics: string[];
};

export const bookChapters: BookChapter[] = [
  { number: 1, title: 'Measurements', page: 4, topics: ['Physical quantities and SI units', 'Measurement and uncertainty', 'Significant figures', 'Dimensions and applications'] },
  { number: 2, title: 'Force and Motion', page: 22, topics: ['Vectors and components', 'Equations of motion', 'Projectile motion', 'Momentum and collisions'] },
  { number: 3, title: 'Circular and Rotational Motion', page: 51, topics: ['Angular motion', 'Centripetal force', 'Torque and angular momentum', 'Rotational equilibrium'] },
  { number: 4, title: 'Work, Energy and Power', page: 72, topics: ['Work and kinetic energy', 'Potential energy', 'Conservation of energy', 'Power and efficiency'] },
  { number: 5, title: 'Solids and Fluid Dynamics', page: 90, topics: ['Elastic properties of solids', 'Pressure in fluids', 'Buoyancy and Archimedes’ principle', 'Continuity and Bernoulli’s equation'] },
  { number: 6, title: 'Heat and Thermodynamics', page: 115, topics: ['Temperature and heat', 'Thermal expansion', 'Heat capacity', 'Laws of thermodynamics'] },
  { number: 7, title: 'Waves and Vibrations', page: 135, topics: ['Simple harmonic motion', 'Wave motion', 'Sound and resonance', 'Interference of waves'] },
  { number: 8, title: 'Physical Optics and Gravitational Waves', page: 170, topics: ['Interference and diffraction', 'Polarization', 'Optical instruments', 'Gravitational waves'] },
  { number: 9, title: 'Electrostatics and Current Electricity', page: 188, topics: ['Electric charge and field', 'Potential and capacitance', 'Current and resistance', 'DC circuits'] },
  { number: 10, title: 'Electromagnetism', page: 225, topics: ['Magnetic fields', 'Force on a current', 'Electromagnetic induction', 'Alternating current'] },
  { number: 11, title: 'Special Theory of Relativity', page: 247, topics: ['Postulates of relativity', 'Time dilation', 'Length contraction', 'Mass and energy'] },
  { number: 12, title: 'Nuclear and Particle Physics', page: 257, topics: ['The atomic nucleus', 'Radioactivity and half-life', 'Nuclear fission and fusion', 'Particles and fundamental forces'] },
];
