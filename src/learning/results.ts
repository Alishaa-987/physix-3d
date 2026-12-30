import type { ArchimedesResult } from '../physics/archimedesPhysics';
import type { BernoulliResult } from '../physics/bernoulliPhysics';
import type { WirePhysicsResult } from '../physics/searlePhysics';
import type { SolidsResult } from '../physics/solidsPhysics';
import type { TorricelliResult } from '../physics/torricelliPhysics';
import type { VenturiResult } from '../physics/venturiPhysics';

// Use the values that drive the scene for both the written and spoken account.
export function buoyancyNote(result: ArchimedesResult) {
  const state = {
    floats: `The block floats with ${(result.submergedFraction * 100).toFixed(1)} percent submerged.`,
    neutral: 'Matching densities let the block stay suspended.',
    sinks: 'The block sinks. Its weight exceeds the maximum upthrust.',
  };
  return `${state[result.state]} The displaced liquid weighs ${result.buoyantForceN.toFixed(2)} newtons, equal to the buoyant force.`;
}

export function flowNote(result: BernoulliResult) {
  const reading = `Outlet speed is ${result.v2Ms.toFixed(2)} metres per second and pressure is ${result.p2KPa.toFixed(2)} kilopascals.`;
  if (result.lowPressureWarning) return reading + ' This pressure is outside the realistic flow range. Widen the outlet.';
  if (result.v2Ms > result.v1Ms) return reading + ' The narrower outlet speeds up the fluid. Both speed and height affect pressure.';
  if (result.v2Ms < result.v1Ms) return reading + ' The wider outlet slows the flow, reducing its kinetic energy.';
  return reading + ' With equal speeds, the height difference alone sets the pressure change.';
}

export function throatNote(result: VenturiResult) {
  const speed = `Throat speed is ${result.v2Ms.toFixed(2)} metres per second.`;
  if (result.lowPressureWarning) return speed + ' Throat pressure is too low for reliable liquid flow. Widen the throat.';
  return speed + ` Pressure falls to ${result.p2KPa.toFixed(2)} kilopascals, giving a column gap of ${result.deltaHCm.toFixed(1)} centimetres.`;
}

export function jetNote(result: TorricelliResult) {
  const speed = `With ${result.depthHM.toFixed(2)} metres of water above the hole, the jet leaves at ${result.effluxSpeedMs.toFixed(2)} metres per second.`;
  return speed + (result.isMaxRange
    ? ' The opening is halfway up, giving maximum range.'
    : ` During the fall it travels ${result.rangeRM.toFixed(2)} metres horizontally.`);
}

export function sampleNote(result: SolidsResult, temperature: number) {
  const sample = `${result.spec.shortName} at ${temperature} degrees Celsius. `;
  if (result.phase === 'Molten Liquid') return sample + 'The sample has melted and its particles move freely.';
  if (result.phase === 'Softening (Viscoelastic)') return sample + 'The sample is softening over a range of temperatures.';
  if (result.spec.id === 'crystalline') return sample + 'The ions vibrate around fixed positions in a repeating pattern.';
  if (result.spec.id === 'polymeric') return sample + 'Look for aligned sections among the tangled chains.';
  return sample + 'The sample is rigid, with local order but no repeating lattice.';
}

export function wireNote(result: WirePhysicsResult, balanced: boolean) {
  if (result.isSnapped) return 'The wire has broken. Reset the apparatus to replace it.';
  const reading = `The added force is ${result.forceN.toFixed(1)} newtons. Extension is ${result.totalExtensionMm.toFixed(3)} millimetres.`;
  if (result.pastProportionalLimit) return reading + ' The stress exceeds the proportional limit.';
  return reading + (balanced ? ' The bubble is centred. You can record the reading.' : ' Rebalance the bubble before recording.');
}
