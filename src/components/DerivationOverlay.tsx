import katex from 'katex';
import 'katex/dist/katex.min.css';
import { ChevronLeft, ChevronRight, Languages, Lightbulb, Pause, Play, Printer, SkipForward, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DerivationStep } from '../physics/derivations/types';
import { useDerivationAnimation } from '../hooks/useDerivationAnimation';
import './derivation.css';

export interface DerivationOverlayProps {
  steps: DerivationStep[];
  triggerKey: string;
  isOpen: boolean;
  title?: string;
  intro?: string;
  setupEquation?: string;
  setupText?: string;
  liveControls?: ReactNode;
  summary?: { assumptions: string[]; finalFormula: string; whatChanges: string };
  onClose: () => void;
  onActiveTermChange?: (termId: string) => void;
}

function displayValue(value: number | string): string {
  return typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 5 }) : value;
}

export function DerivationOverlay({
  steps,
  triggerKey,
  isOpen,
  title = 'Live derivation',
  intro = 'We will learn each symbol first, then put the pieces together one small step at a time.',
  setupEquation,
  setupText,
  liveControls,
  summary,
  onClose,
  onActiveTermChange,
}: DerivationOverlayProps) {
  const { activeIndex, activeStep, isPlaying, isComplete, replay, skip, nextStep, previousStep } = useDerivationAnimation(steps, triggerKey);
  const [language, setLanguage] = useState<'en' | 'roman'>('en');
  const [whyOpen, setWhyOpen] = useState(false);
  const [examMode, setExamMode] = useState(false);
  const [examAnswer, setExamAnswer] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && activeStep) onActiveTermChange?.(activeStep.termId);
  }, [activeStep, isOpen, onActiveTermChange]);

  const equationHtml = useMemo(() => {
    const latex = activeStep?.latex ?? steps[0]?.latex;
    if (!latex) return '';
    return katex.renderToString(latex, {
      displayMode: true,
      throwOnError: false,
      trust: context => context.command === '\\htmlClass' || context.command === '\\htmlId',
      strict: 'ignore',
    });
  }, [activeStep?.latex, steps]);

  const calculationHtml = useMemo(() => {
    if (!activeStep?.calculationLatex) return '';
    return katex.renderToString(activeStep.calculationLatex, {
      displayMode: false,
      throwOnError: false,
      trust: false,
      strict: 'ignore',
    });
  }, [activeStep?.calculationLatex]);

  const setupHtml = useMemo(() => setupEquation ? katex.renderToString(setupEquation, { displayMode: true, throwOnError: false, strict: 'ignore' }) : '', [setupEquation]);

  const examChoices = useMemo(() => {
    const correct = steps[Math.min(1, steps.length - 1)]?.termLabel ?? 'Use the next term';
    return [correct, 'Remove the ½ because it is small.', 'Skip the units because the symbols are enough.'];
  }, [steps]);

  if (!isOpen || !steps.length) return null;

  const activeClass = activeStep && !isComplete ? `term-active-${activeStep.termId}` : '';
  return (
    <div className="derivation-backdrop" role="presentation" onMouseDown={onClose}>
      <aside className="derivation-overlay" role="dialog" aria-modal="true" aria-labelledby="derivation-title" onMouseDown={event => event.stopPropagation()}>
        <header className="derivation-header">
          <div>
            <span className="derivation-eyebrow">LIVE DERIVATION / PARAMETER LINKED</span>
            <h2 id="derivation-title">{title}</h2>
          </div>
          <button type="button" className="derivation-icon-button" onClick={onClose} aria-label="Close derivation"><X size={17}/></button>
        </header>

        <section className="derivation-lesson-intro">
          <span className="derivation-step-label">Start here / no prior knowledge needed</span>
          <h3>First learn the symbols.</h3>
          <p>{intro}</p>
          {setupHtml && <div className="derivation-setup"><span>Rule we use before the main equation</span><div dangerouslySetInnerHTML={{ __html: setupHtml }} />{setupText && <p>{setupText}</p>}</div>}
          <div className="derivation-glossary">
            {steps.map(step => <div key={step.termId} className="derivation-glossary-item"><b>{step.termLabel ?? step.termId}</b><span>{language === 'roman' ? (step.simpleExplanationRoman ?? step.simpleExplanation ?? step.narration) : (step.simpleExplanation ?? step.narration)}</span></div>)}
          </div>
        </section>

        {liveControls && <section className="derivation-live-controls"><span className="derivation-step-label">Change the experiment here</span>{liveControls}</section>}

        <div className={`derivation-equation ${activeClass} ${activeStep && !isComplete ? 'has-active' : ''}`} aria-label="Animated governing equation" dangerouslySetInnerHTML={{ __html: equationHtml }} />

        <div className="derivation-progress" aria-label={`Step ${Math.max(1, activeIndex + 1)} of ${steps.length}`}>
          {steps.map((step, index) => <span key={step.termId} className={index <= activeIndex ? 'is-done' : ''} />)}
        </div>

        <section className="derivation-active" aria-live="polite">
          <span className="derivation-step-label">{isComplete ? 'Derivation complete' : `Step ${Math.max(1, activeIndex + 1)} / ${steps.length}`}</span>
          <strong>{activeStep?.termLabel ?? 'Preparing the first term…'}</strong>
          <p>{language === 'roman' ? (activeStep?.simpleExplanationRoman ?? activeStep?.simpleExplanation ?? activeStep?.narration) : (activeStep?.simpleExplanation ?? activeStep?.narration ?? 'Change a parameter to replay the derivation from the beginning.')}</p>
          {calculationHtml && <div className="derivation-calculation" aria-label="Current term calculation" dangerouslySetInnerHTML={{ __html: calculationHtml }} />}
          <div className="derivation-value"><b>{activeStep ? displayValue(activeStep.value) : '—'}</b><span>{activeStep?.unit ?? 'waiting for input'}</span></div>
          <div className="derivation-learning-actions">
            <button type="button" className={`derivation-mini-button ${whyOpen ? 'is-active' : ''}`} onClick={() => setWhyOpen(value => !value)}><Lightbulb size={14}/> Why?</button>
            <button type="button" className="derivation-mini-button" onClick={() => setLanguage(value => value === 'en' ? 'roman' : 'en')}><Languages size={14}/> {language === 'en' ? 'Roman Urdu' : 'English'}</button>
          </div>
          {whyOpen && <div className="derivation-why"><b>Why this step?</b><span>{language === 'roman' ? (activeStep?.whyRoman ?? activeStep?.why ?? 'Is step ka matlab experiment ke is hissa ko samajhna hai.') : (activeStep?.why ?? 'This step connects the symbol to what we can see in the apparatus.')}</span></div>}
          {activeStep?.commonTrap && <div className="derivation-trap"><b>Common exam trap</b><span>{activeStep.commonTrap}</span></div>}
        </section>

        <div className="derivation-terms" aria-label="Derivation term values">
          {steps.map((step, index) => <div key={step.termId} className={`derivation-term ${index === activeIndex ? 'is-active' : ''}`}><span>{step.termId}</span><b>{displayValue(step.value)}</b><small>{step.unit}</small></div>)}
        </div>

        {examMode && <section className="derivation-exam" aria-label="Practice mode">
          <div><span className="derivation-step-label">Practice / Exam Mode</span><h3>Which line should come next?</h3><p>Choose the line that keeps the physics and the units correct.</p></div>
          <div className="derivation-exam-options">{examChoices.map(choice => <button key={choice} type="button" className={examAnswer === choice ? (choice === examChoices[0] ? 'is-correct' : 'is-wrong') : ''} onClick={() => setExamAnswer(choice)}>{choice}</button>)}</div>
          {examAnswer && <strong className={examAnswer === examChoices[0] ? 'exam-feedback-good' : 'exam-feedback-bad'}>{examAnswer === examChoices[0] ? 'Correct. Keep the units and the ½ in the kinetic-energy term.' : 'Not quite. Check the units and read every factor before substituting.'}</strong>}
        </section>}

        {isComplete && summary && <section className="derivation-summary" aria-label="Printable derivation card">
          <div className="derivation-summary-head"><div><span className="derivation-step-label">One-screen summary</span><h3>Derivation Card</h3></div><button type="button" className="derivation-mini-button" onClick={() => window.print()}><Printer size={14}/> Print</button></div>
          <div className="derivation-summary-grid"><div><b>Assumptions</b><ul>{summary.assumptions.map(item => <li key={item}>{item}</li>)}</ul></div><div><b>Final formula</b><p className="derivation-summary-formula">{summary.finalFormula}</p><b>What changes what</b><p>{summary.whatChanges}</p></div></div>
        </section>}

        <footer className="derivation-footer">
          <button type="button" className="derivation-secondary" onClick={previousStep} disabled={activeIndex <= 0}><ChevronLeft size={15}/> Back</button>
          <button type="button" className="derivation-primary" onClick={nextStep} disabled={isComplete}>Next step <ChevronRight size={15}/></button>
          <button type="button" className="derivation-secondary" onClick={replay}>{isPlaying ? <Pause size={15}/> : <Play size={15}/>} Replay</button>
          <button type="button" className="derivation-secondary" onClick={() => setExamMode(value => !value)}>{examMode ? 'Close exam mode' : 'Practice mode'}</button>
          <button type="button" className="derivation-primary" onClick={skip}><SkipForward size={15}/> Skip animation</button>
        </footer>
      </aside>
    </div>
  );
}
