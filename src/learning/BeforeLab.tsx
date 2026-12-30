import { ArrowRight, BookOpen, Check, LockKeyhole } from 'lucide-react';
import { Plate } from '../fieldbook/Marks';
import { lessons, openLab, type Lesson } from '../fieldbook/lessons';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import { startLab, useJournal, weakTopics } from './journal';
import { questions, questionFor } from './questions';
import './lesson.css';

export const overview: Record<ExperimentId, [string, string, string]> = {
  solids: ['Why do salt and glass melt differently?',
    'Salt has neat rows of tiny particles. Glass has small groups with no long rows. Polymers have long chains. Heat each sample and watch how its particles move.',
    'Namak mein particles line mein hotay hain. Glass mein aisi lambi lines nahi hoti. Polymer mein chains hoti hain. Heat barhao aur dekho kis mein kya change aata hai.'],
  archimedes: ['What keeps a block afloat?',
    'The block pushes water out of the way. The water pushes back up. Collect the water that spills out and weigh it. That weight tells you how strong the upward push is.',
    'Block ko pani mein daalo to kuch pani bahar niklega. Pani bhi block ko upar push karta hai. Jo pani bahar aaya us ka weight check karo. Itna hi push block ko milta hai.'],
  bernoulli: ['Why does pressure change in a pipe?',
    'Water speeds up when the pipe gets narrower. Moving faster or climbing higher takes energy. Watch how the pressure changes to supply that energy.',
    'Pipe patla ho to pani tez guzarta hai. Tez hone aur upar jane ke liye energy chahiye. Dekho is se pani ka pressure kaise change hota hai.'],
  venturi: ['Can two water levels tell us the speed?',
    'Water moves faster through the narrow middle of this pipe. There it pushes less on the pipe walls. Watch the levels in the two upright tubes. A bigger gap means faster flow in this pipe.',
    'Pipe beech se patla hai. Yahan pani tez hai aur pressure kam hai. Upar wali dono tubes ka level dekho. Isi pipe mein gap jitna bara hoga, flow utna tez hoga.'],
  torricelli: ['Where should the hole go?',
    'Water above a hole pushes the stream out. A low hole gives more speed, but a high hole gives the water more time to fall. Move the hole to see which stream reaches farthest.',
    'Hole ke upar jitna zyada pani hoga, pani utna tez niklega. Hole upar karo to pani ko girne ka time zyada milta hai. Dekho pani kab sab se door jata hai.'],
  searle: ['How much can a steel wire stretch?',
    'A small weight can stretch a wire by less than a millimetre. Add a disc and turn the screw until the bubble comes back to the middle. The change in the reading tells you how much the wire stretched.',
    'Weight lagao to wire thori si lambi hoti hai. Screw ghuma kar bubble ko dobara beech mein lao. Pehli aur doosri reading ka farq batayega ke wire kitni stretch hui.'],
};

export function BeforeLab({topic, begin}: {topic: Lesson; begin: () => void}) {
  const [title,english,roman] = overview[topic.slug];
  const weak = weakTopics(topic.slug);
  const count = weak.length || questions[topic.slug].length;
  return <section className="before-lab margin">
    <figure><Plate item={topic}/><figcaption>{topic.title}</figcaption></figure>
    <article>
      <div className="smalltype"><BookOpen size={16}/> Before you begin · {topic.title}</div>
      <h1>{title}</h1>
      <p>{english}</p>
      <div className="before-roman"><strong>Roman Urdu</strong><p lang="ur-Latn">{roman}</p></div>
      <p className="completion-rule"><LockKeyhole size={17}/> {weak.length ? 'This retest covers the topics you missed. ' : ''}Answer {count} {count === 1 ? 'question' : 'questions'} and submit to finish. You can review your answers at the end.</p>
      <div className="inline-actions">
        <button type="button" className="press inked" onClick={() => {begin(); startLab(topic.slug);}}>Start experiment <ArrowRight size={17}/></button>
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
