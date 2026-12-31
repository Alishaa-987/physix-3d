import { useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Bookmark, Check, Download, NotebookPen, RotateCcw, X } from 'lucide-react';
import { lessons, numberOf, openLab, readTheory, writeNote, type Lesson } from './lessons';
import { Plate, Spark } from './Marks';
import { Entry, type ShelfProps } from './Shelf';
import { useLabNote } from './useLabNote';
import { MistakeBook } from '../learning/BeforeLab';
import { ReflectionEditor } from '../learning/ReflectionEditor';
import { getReflection } from '../learning/reflection';

function Contents({current, notebook = false}: {current: Lesson; notebook?: boolean}) {
  return <nav aria-label="Choose a topic" className="contents">
    {lessons.map(item => <a href={notebook ? writeNote(item) : readTheory(item)}
      aria-current={item === current ? 'page' : undefined} key={item.slug}>
      <span>{numberOf(item)}</span>{item.title}
    </a>)}
  </nav>;
}

export function Theory({topic}: {topic: Lesson}) {
  return <section className="spread margin">
    <div className="smalltype overline"><i/> Chapter 5 <Spark/> Reading room</div>
    <h1>Theory</h1>
    <div className="columns">
      <Contents current={topic}/>
      <article key={topic.slug} className="reading">
        <figure>
          <Plate item={topic}/>
          <figcaption>Fig. {numberOf(topic)}</figcaption>
        </figure>
        <div className="smalltype">{topic.category} / {topic.level}</div>
        <h2>{topic.concept}</h2>
        <strong className="principle">{topic.principle}</strong>
        <p>{topic.explanation}</p>
        <div className="instruction"><h3>Try this in the lab</h3><p>{topic.challenge}</p></div>
        <div className="inline-actions">
          <a className="press inked" href={openLab(topic)}>Start experiment <ArrowUpRight size={18}/></a>
            <a className="pen-link" href="/textbook"><BookOpen size={17}/> Read textbook</a>
          <a className="pen-link" href={writeNote(topic)}><NotebookPen size={18}/>Write a note</a>
        </div>
      </article>
    </div>
  </section>;
}

const questions = [3,1,0,4,2,5].map(i => lessons[i]);

export function Practice() {
  const [step, move] = useState(0);
  const [responses, answer] = useState<number[]>([]);
  const count = questions.length;
  const total = responses.filter((choice,i) => choice === questions[i].answer).length;
  const finished = step === count;
  const topic = questions[step];
  const selection = responses[step];
  const checked = selection !== undefined;
  return <section className="spread margin practice">
    <div className="smalltype overline"><i/> Chapter 5 <Spark/> Quick quiz</div>
    <h1>Practice</h1>
    <div className="quiz" key={step}>
      {finished ? <div className="results">
        <Spark/>
        <h2>You got {total} out of {count}.</h2>
        <p>Review any topic before trying the questions again.</p>
        {questions.map((lesson, i) => <a key={lesson.slug} href={readTheory(lesson)}>
          {responses[i] === lesson.answer ? <Check aria-label="Correct" /> : <X aria-label="Incorrect"/>}
          {lesson.title} <ArrowUpRight size={18}/>
        </a>)}
        <button className="press inked" onClick={() => {move(0);answer([]);}}><RotateCcw size={18}/> Try again</button>
      </div> : <>
        <div className="quiz-copy">
          <div className="smalltype">Question {step+1} of {count}</div>
          <div className="progress">{questions.map((q,i) => <i key={q.slug} data-filled={i<=step}/>)}</div>
          <h2 aria-live="polite">{topic.question}</h2>
          <div className="choices">
            {topic.options.map((label,i) => <button key={label} disabled={checked} data-right={checked && topic.answer === i}
              data-wrong={checked && selection === i && i !== topic.answer} onClick={() => answer([...responses,i])}>
              <span>{'ABC'[i]}</span>{label}
              {checked && (i === topic.answer ? <Check/> : i === selection && <X/>)}
            </button>)}
          </div>
          <div role="status">
            {checked && <div className="feedback">
              <strong>{selection === topic.answer ? 'Correct!' : 'Answer ' + 'ABC'[topic.answer] + ' is correct.'}</strong> {topic.reasoning}
            </div>}
          </div>
          {checked && <button className="press inked" onClick={() => move(step + 1)}>
            {step === count - 1 ? 'View results' : 'Next question'}<ArrowRight size={17}/>
          </button>}
        </div>
        <figure><Plate item={topic}/><figcaption>{topic.title}</figcaption></figure>
      </>}
    </div>
  </section>;
}

function download(topic: Lesson, text: string) {
  const file = new Blob([topic.title + '\n\n', text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = topic.slug + '-notes.txt';
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Notebook({topic, ...shelf}: {topic: Lesson} & ShelfProps) {
  const { value, revise, local } = useLabNote(topic.slug);
  const marked = lessons.filter(item => shelf.bookmarks.includes(item.slug));
  return <section className="spread margin journal">
    <div className="smalltype overline"><i/> Personal notes <Spark/> This browser</div>
    <h1>Notebook</h1>
    <MistakeBook/>
    <div className="columns">
      <Contents current={topic} notebook/>
      <section className="paper-pad" key={topic.slug}>
        <div className="row">
          <h2>{topic.title}</h2>
          <a className="pen-link" href={openLab(topic)}>Open lab <ArrowUpRight size={17}/></a>
        </div>
        <textarea value={value} aria-label={'Notes for ' + topic.title} rows={8}
          onChange={event => revise(event.target.value)}
          placeholder="What did you predict? Write your observations here…"/>
        <div className="row">
          <small role="status">{!local ? 'Storage unavailable. Download your notes to keep them.' :
            value ? 'Saved in this browser' : 'Notes save as you type'}</small>
          <button className="pen-link" disabled={!value.trim()} onClick={() => download(topic,value)}><Download size={16}/> Download</button>
        </div>
      </section>
    </div>
    <ReflectionEditor key={'reflection-' + topic.slug} topic={topic.slug} initialValue={getReflection(topic.slug)} />
    <div className="row shelf-title">
      <h2>Bookmarks</h2>
      <a className="pen-link" href="/experiments">Browse <ArrowRight size={18}/></a>
    </div>
    {marked.length ? <div className="shelf">
      {marked.map(item => <Entry key={item.slug} {...shelf} item={item}/>)}
    </div> : <p className="blank"><Bookmark size={20}/> Bookmark an experiment to find it here.</p>}
  </section>;
}
