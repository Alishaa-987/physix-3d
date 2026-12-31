import { ArrowRight, BookOpen, Check, LockKeyhole } from 'lucide-react';
import { Plate } from '../fieldbook/Marks';
import { lessons, openLab, type Lesson } from '../fieldbook/lessons';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import { enterLab, useJournal } from './journal';
import { questionFor } from './questions';
import './lesson.css';

type Preview = { question: string; introduction: string };
const previews: Record<ExperimentId, Preview> = {
  solids: {
    question: 'Why do salt, glass and polymers behave differently when they are heated?',
    introduction: 'This experiment compares the arrangement of particles inside three solids. A crystal has a repeating pattern, glass has no long-range repeating pattern, and a polymer is made from long chains. Heating changes the motion of these particles and helps us compare their structures.',
  },
  archimedes: {
    question: 'Why does one object float while another sinks?',
    introduction: 'A fluid exerts pressure on every surface under it. Pressure is greater at greater depth, so the pressure on the lower surface can produce an upward buoyant force. This experiment measures that force from the weight of the water displaced by the object.',
  },
  bernoulli: {
    question: 'How are pressure, speed and height connected in a moving fluid?',
    introduction: 'For steady flow with negligible friction, the energy per unit volume of a fluid is shared between pressure energy, kinetic energy and gravitational potential energy. When water speeds up or rises, another part of its energy must decrease.',
  },
  venturi: {
    question: 'How can a pressure difference tell us the speed of water?',
    introduction: 'In steady incompressible flow, the same volume of water passes every cross-section each second. A narrow section therefore makes the water move faster. Bernoulli’s principle then predicts a lower pressure at the narrow throat, which we read from the two connected tubes.',
  },
  torricelli: {
    question: 'What controls the speed and range of a water jet?',
    introduction: 'Water leaving a small opening in an open tank behaves like a projectile. The height of water above the opening supplies the pressure and sets the exit speed. The jet range also depends on how long the stream falls under gravity.',
  },
  searle: {
    question: 'How can we measure the stiffness of a metal wire?',
    introduction: 'A loaded wire extends by a small amount. By measuring the force, original length, diameter and extension, we can calculate Young’s modulus, which compares tensile stress with tensile strain. A second wire helps remove the effect of temperature changes.',
  },
};

export function BeforeLab({topic, begin}: {topic: Lesson; begin: () => void}) {
  const preview = previews[topic.slug];
  return <section className="before-lab margin">
    <figure><Plate item={topic}/><figcaption>{topic.title}</figcaption></figure>
    <article>
      <div className="smalltype"><BookOpen size={16}/> Before you begin · {topic.title}</div>
      <h1>{preview.question}</h1>
      <p>{preview.introduction}</p>
      <section className="textbook-preview" aria-label="Textbook context">
        <div className="smalltype">Textbook idea</div>
        <p><strong>{topic.principle}</strong></p>
        <p>{topic.explanation}</p>
        <h2>What you will observe</h2>
        <p>{topic.challenge}</p>
      </section>
      <p className="completion-rule"><LockKeyhole size={17}/> Explore the apparatus freely. Challenge mode is optional, but once you start it you must finish every question and save your learning reflection before leaving.</p>
      <div className="inline-actions">
        <button type="button" className="press inked" onClick={() => {begin(); enterLab(topic.slug);}}>Start experiment <ArrowRight size={17}/></button>
        <a href="/experiments" className="pen-link">Back to experiments</a>
      </div>
    </article>
  </section>;
}

export function MistakeBook() {
  const { mistakes, best } = useJournal();
  return <details className="mistake-book">
    <summary><BookOpen size={17}/> Mistake Book</summary>
    <p>Your best lab scores total {Object.values(best).reduce((sum, score) => sum + score, 0)} points.</p>
    {mistakes.length === 0 && <p>Topics to practise will appear here after a completed challenge.</p>}
    {lessons.map(lesson => {
      const entries = mistakes.filter(m => m.topic === lesson.slug).sort((a,b) => Number(a.resolved) - Number(b.resolved));
      if (!entries.length) return null;
      return <section key={lesson.slug} className="book-topic">
        <h2>{lesson.title}</h2>
        {entries.some(m => !m.resolved) && <a className="pen-link" href={openLab(lesson)}>Practise missed topics <ArrowRight size={15}/></a>}
        {entries.map(entry => {
          const [concept,prompt,options,answer,why] = questionFor(lesson.slug,entry);
          return <article key={entry.index}>
            <small>{entry.resolved ? 'Answered correctly on retest' : 'Needs practice'}</small>
            <h3>{concept}</h3>
            <p>{prompt}</p>
            <p>Your earlier answer &middot; <s>{options[entry.choice]}</s></p>
            <p><Check size={14}/> <b>{options[answer]}</b></p>
            <p>{why}</p>
          </article>;
        })}
      </section>;
    })}
  </details>;
}
