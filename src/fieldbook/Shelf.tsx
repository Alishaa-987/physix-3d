import { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, Play, Search, X } from 'lucide-react';
import { lessons, numberOf, openLab, readTheory, type Lesson } from './lessons';
import { Plate, Rule, Spark, Underline } from './Marks';
import { TelescopePlate } from './TelescopePlate';
import { Inside, FloatChallenge } from './Discover';

export type ShelfProps = { bookmarks: string[]; save: (item: Lesson) => void };

export function Entry({item, bookmarks, save}: ShelfProps & {item: Lesson}) {
  const kept = bookmarks.includes(item.slug);
  const hint = (kept ? 'Remove bookmark for ' : 'Bookmark ') + item.title;
  return <article className="entry">
    <div className="engraving">
      <span className="fig">Fig. {numberOf(item)}</span>
      <button aria-label={hint} title={hint} aria-pressed={kept} onClick={() => save(item)} className="bookmark">
        <Bookmark size={22} fill={kept ? 'var(--gold)' : 'none'} strokeWidth={1.7}/>
      </button>
      <Plate item={item}/>
    </div>
    <div className="entry-details">
      <div className="smalltype">{item.category}<Spark/>{item.level}</div>
      <h3><a className="stretch" href={openLab(item)}>{item.title} <ArrowUpRight size={24}/></a></h3>
      <p>{item.teaser}</p>
      <a className="theory-link" href={readTheory(item)}>Read theory <ArrowRight size={16}/></a>
    </div>
  </article>;
}

const walkthrough = [
  ['Pick an experiment', 'Browse the illustrated collection and choose a topic. Use the bookmark in the corner to keep an experiment in your notebook.'],
  ['Make a prediction', 'Read the theory, then open the lab. Drag to look around and change one control at a time. Compare the readings with your prediction.'],
  ['Keep a record', 'Write a note about what changed. Try a practice question and use the explanation to check your reasoning.'],
];

function Tour() {
  const guide = useRef<HTMLDialogElement>(null);
  const [slide, setSlide] = useState(0);
  const last = slide === walkthrough.length - 1;
  return <>
    <button className="watch" onClick={() => { setSlide(0); guide.current?.showModal(); }}>
      <span><Play size={15} fill="currentColor"/></span>How it works
    </button>
    <dialog className="tour" ref={guide} aria-labelledby="tour-title" onClick={e => {
      if (e.target === guide.current) guide.current.close();
    }}>
      <section>
        <button className="dismiss" aria-label="Close tour" onClick={() => guide.current?.close()}><X/></button>
        <div aria-live="polite" key={slide} className="tour-copy">
          <Plate item={lessons[[0, 1, 3][slide]]}/>
          <div className="smalltype">Step {slide + 1} of 3</div>
          <h2 id="tour-title">{walkthrough[slide][0]}</h2>
          <p>{walkthrough[slide][1]}</p>
        </div>
        <div className="row">
          <button disabled={!slide} aria-label="Previous step" className="circle-button" onClick={() => setSlide(slide - 1)}><ArrowLeft/></button>
          {last ? <a className="press inked" href="/experiments">Browse experiments <ArrowRight size={18}/></a>
            : <button className="press inked" onClick={() => setSlide(slide + 1)}>Next <ArrowRight size={18}/></button>}
        </div>
      </section>
    </dialog>
  </>;
}

export function Home(shelf: ShelfProps) {
  return <>
    <section className="frontispiece margin">
      <div className="opening">
        <div className="smalltype overline"><i/>Class 11 <Spark/> Punjab Board</div>
        <h1>Virtual Physics<br/><em>Laboratory<Underline/></em></h1>
        <p>Explore the laws of physics through 3D experiments, illustrated lessons and your own laboratory notebook.</p>
        <div className="invitation">
          <button className="press inked" onClick={()=>{
            const destination=document.getElementById('inside');
            destination?.focus({preventScroll:true});
            destination?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
          }}>Explore Physix <ArrowDown size={19}/></button>
          <Tour/>
        </div>
      </div>
      <TelescopePlate />
    </section>
    <Rule/>
    <Inside/>
    <FloatChallenge/>
    <section className="margin highlights">
      <div className="row shelf-title">
        <h2>Featured Experiments</h2>
        <a className="pen-link" href="/experiments">View all <ArrowRight size={20}/></a>
      </div>
      <div className="shelf">{lessons.slice(0,3).map(item => <Entry key={item.slug} item={item} {...shelf}/>)}</div>
    </section>
  </>;
}

const normalize = (s: string) => s.toLowerCase().replace(/['’]/g, '').trim();

export function Index(shelf: ShelfProps) {
  const [phrase, search] = useState('');
  const [section, select] = useState('All');
  const [difficulty, setDifficulty] = useState('');
  const topics = lessons.filter(item =>
    (section === 'All' || item.category === section) &&
    (!difficulty || item.level === difficulty) &&
    normalize([item.title,item.category,item.teaser,item.concept,item.explanation].join(' ')).includes(normalize(phrase))
  );
  return <section className="margin inventory spread">
    <div className="smalltype overline"><i/> Chapter 5 <Spark/> Solids and Fluid Dynamics</div>
    <h1>Experiments</h1>
    <div className="tools">
      <div className="tabs" aria-label="Topic" role="group">
        {['All','Solids','Fluids'].map(name => <button key={name} aria-pressed={name === section}
          onClick={() => select(name)}>{name}</button>)}
      </div>
      <label className="control search-control"><Search size={19}/><input type="search" placeholder="Find an experiment"
        value={phrase} aria-label="Search experiments" onChange={e => search(e.target.value)}/></label>
      <label className="control level-control">
        <select aria-label="Difficulty" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
          <option value="">All levels</option>
          <option>Introductory</option><option>Intermediate</option><option>Advanced</option>
        </select>
        <ChevronDown size={17}/>
      </label>
    </div>
    <span className="assist" role="status">{topics.length} experiments</span>
    <div className="shelf">
      {topics.map(item => <Entry {...shelf} key={item.slug} item={item}/>)}
    </div>
    {!topics.length && <div className="notice">
      <h2>No experiments found</h2>
      <p>Try a different topic or search for an instrument.</p>
      <button className="press honey" onClick={() => { search(''); select('All'); setDifficulty(''); }}><Check size={17}/>Reset filters</button>
    </div>}
  </section>;
}
