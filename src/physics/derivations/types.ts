/** A single, inspectable line in a live physics derivation. */
export interface DerivationStep {
  termId: string;
  /** Full equation with one htmlClass/htmlId wrapper for every term. */
  latex: string;
  /** Beginner-friendly name for the symbol. */
  termLabel?: string;
  /** One-sentence explanation with no assumed physics vocabulary. */
  simpleExplanation?: string;
  /** Optional Roman Urdu version written like everyday text messages. */
  simpleExplanationRoman?: string;
  /** The reason this step is allowed or needed. */
  why?: string;
  whyRoman?: string;
  /** A short exam warning shown only when the learner asks for it. */
  commonTrap?: string;
  /** The small calculation shown while this term is being taught. */
  calculationLatex?: string;
  value: number | string;
  unit: string;
  /** Optional apparatus part used by the 3D scene highlight contract. */
  sceneTargetId: string;
  narration: string;
}

export type DerivationTeachingStep = Omit<DerivationStep, 'latex' | 'narration'>;

export function numeric(value: number, digits = 2): number {
  return Number.isFinite(value) ? Number(value.toFixed(digits)) : 0;
}

/** Wrap a term for both KaTeX class targeting and direct DOM lookup. */
export function term(id: string, latex: string): string {
  return `\\htmlClass{term-${id}}{\\htmlId{term-${id}}{${latex}}}`;
}

export function equation(...parts: Array<[string, string]>): string {
  return parts.map(([id, latex]) => term(id, latex)).join(' ');
}
