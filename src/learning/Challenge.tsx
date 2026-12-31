import { Fragment, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Award, Check, SlidersHorizontal, X } from 'lucide-react';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import { lessonFor } from '../fieldbook/lessons';
import { goTo, guess, submit, useJournal } from './journal';
import { questionFor } from './questions';
import { comparison } from './comparison';
import { LabMode } from './mode';
import { ReflectionEditor } from './ReflectionEditor';
import './desk.css';

type Props = {
  id: ExperimentId;
  apply?: (values: Record<string, number | string>) => void;
  controls?: Record<string, ReactNode>;
  restoreSetup?: () => void;
};

export function Challenge({id, apply, controls, restoreSetup}: Props) {
  const {run} = useJournal();
  const {blocked} = useContext(LabMode);
  const scroll = useRef<HTMLDivElement>(null);
  const [review, setReview] = useState(0);
  const [preset, setPreset] = useState<number | null>(null);
  const index = run?.submitted ? review : run?.index ?? 0;
  const item = run?.items[index];
  const setup = item ? comparison(id, item) : null;

  // Restore the student's original Explore settings when the challenge panel closes.
  useLayoutEffect(() => restoreSetup, []);
  // Apply once on arrival. Moving a slider must not reapply the initial preset.
  useLayoutEffect(() => {
    if (!item || !setup) return;
    const initial = item.choice === null ? 0 : 1;
    setPreset(initial);
    apply?.(setup.presets[initial].values);
  }, [id, index, run?.submitted]);
  useLayoutEffect(() => {
    scroll.current?.scrollTo(0,0);
  }, [index, run?.submitted, blocked]);

  if (!run || !item || !setup || id !== run.topic) return null;
  const {items, submitted} = run;
  const total = items.length;
  const [, prompt, options, answer, why] = questionFor(id, item);
  const lesson = lessonFor(id);
  const results = submitted ? items.map(it => it.choice === questionFor(id,it)[3]) : [];
  const correct = results.filter(Boolean).length;
  const last = index === total - 1;
  const ready = items.every(it => it.choice !== null);

  function showSetting(i: number) {
    if (!setup) return;
    setPreset(i);
    apply?.(setup.presets[i].values);
  }

  const experiment = apply && controls && <div className="quiz-model" key={index}>
    <div className="model-title">{setup.title}</div>
    <div className="model-presets" role="group" aria-label={setup.title}>
      {setup.presets.map(({label},i) => <button key={i} type="button"
        aria-pressed={preset === i} onClick={() => showSetting(i)}>{label}</button>)}
    </div>
    <details className="quiz-settings">
      <summary><SlidersHorizontal size={14}/> Adjust parameters</summary>
      <div onChangeCapture={() => setPreset(null)} onClickCapture={e => {
        if ((e.target as Element).closest('button')) setPreset(null);
      }}>
        <p className="study-meta">Try your own values here. Use the settings in the question for your answer.</p>
        {Object.entries(controls).map(([key,control]) => <Fragment key={key}>{control}</Fragment>)}
      </div>
    </details>
  </div>;

  return <aside className="side-panel study-aside quiz-aside" aria-label="Challenge">
    <div className="challenge-header">
      <div><span>Live assessment</span><strong>10-question challenge</strong></div>
      <small><i aria-hidden="true"/>3D model active</small>
    </div>
    <div className="study-scroll" ref={scroll}>
      <div className="quiz-round">
        {submitted ? <>
          <div className="study-kicker"><Award size={18}/> Results <span>{correct * 10} points</span></div>
          <h2 role="status">{correct} of {total} correct</h2>
          <p className="study-meta">{correct === total ? 'Select a question to revisit its experiment.' :
            'Your next retest will cover the topics you missed.'}</p>
          {!run.reflection.trim() && <ReflectionEditor topic={id} onSaved={() => setReview(0)} />}
          {run.reflection.trim() && <>
            <p className="study-note" role="status">Your learning reflection is saved. You can leave the lab now.</p>
            <div className="quiz-navigation">
              <a className="study-action" href={'/notebook?topic=' + id}>Open Notebook <ArrowRight size={16}/></a>
              <a className="study-action" href="/experiments">Finish experiment <ArrowRight size={16}/></a>
            </div>
          </>}
          <h3>Review answers</h3>
          <div className="review-list">
            {items.map((entry,i) => <button type="button" key={entry.index} aria-pressed={i === index}
              aria-label={'Question ' + (i+1) + (results[i] ? ', correct' : ', incorrect')}
              onClick={() => setReview(i)}>
              {i+1}{results[i] ? <Check size={13}/> : <X size={13}/>}
            </button>)}
          </div>
          <article key={index} aria-live="polite" className="answer-review">
            <h3>Question {index+1} · {results[index] ? 'Correct' : 'Incorrect'}</h3>
            <p><strong>{prompt}</strong></p>
            <div className="study-note">
              <p>Your answer · <b>{options[item.choice!]}</b></p>
              {!results[index] && <p>Correct answer · <b>{options[answer]}</b></p>}
              <p>{why}</p>
            </div>
            {experiment}
          </article>
        </> : <>
          <div className="study-kicker"><Award size={18}/> {run.focused ? 'Retest' : 'Challenge'} <span>Question {index+1} of {total}</span></div>
          <div className="quiz-progress" aria-hidden="true">{items.map((entry,i) =>
            <i key={entry.index} data-state={i === index ? 'current' : entry.choice !== null ? 'done' : ''}/>)}</div>
          <p className="quiz-principle"><b>{lesson.concept}</b> · {lesson.principle}</p>
          {blocked && <p role="alert" className="study-note">Answer every question and submit to leave the lab.</p>}
          <h2 aria-live="polite">{prompt}</h2>
          {experiment}
          <div role="group" aria-label="Choose an answer">
            {options.map((text,i) => <button type="button" className="guess" key={text}
              aria-pressed={item.choice === i} onClick={() => {
                if (item.choice === null && preset === 0) showSetting(1);
                guess(i);
              }}><b>{'ABC'[i]}</b> {text}</button>)}
          </div>
          <div className="quiz-navigation">
            {index > 0 && <button type="button" className="previous" onClick={() => goTo(index - 1)}>
              <ArrowLeft size={15}/> Back
            </button>}
            <button className="study-action" type="button" disabled={last ? !ready : item.choice === null}
              onClick={() => last ? submit() : goTo(index + 1)}>
              {last ? 'Submit answers' : 'Next question'} <ArrowRight size={16}/>
            </button>
          </div>
          <p className="study-meta">You can change your answers until you submit. Results appear at the end.</p>
        </>}
      </div>
    </div>
  </aside>;
}
