import { describe, expect, it } from 'vitest';
import { computeVenturi, type VenturiConfig } from '../../venturiPhysics';
import { buildDerivationSteps } from '../venturi';

describe('Venturi derivation steps', () => {
  it('returns ordered, wrapped terms for the complete Bernoulli equation', () => {
    const params: VenturiConfig = { fluidId: 'water', r1Cm: 5, r2Cm: 2.6, v1Ms: 1.2, p1KPa: 110 };
    const steps = buildDerivationSteps(params, computeVenturi(params));
    const ids = ['p1', 'ke1', 'pe1', 'p2', 'ke2', 'pe2'];

    expect(steps.map(step => step.termId)).toEqual(ids);
    expect(steps).toHaveLength(6);
    for (const id of ids) {
      expect(steps[0].latex.match(new RegExp(`\\\\htmlClass\\{term-${id}\\}`, 'g'))).toHaveLength(1);
      expect(steps[0].latex.match(new RegExp(`\\\\htmlId\\{term-${id}\\}`, 'g'))).toHaveLength(1);
    }
    expect(steps[0].latex).toContain('P_1');
    expect(steps[0].latex).toContain('\\frac{1}{2}\\rho v_2^2');
  });
});
