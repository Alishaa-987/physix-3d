import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Activity, ArrowRight, ArrowUpRight, Atom, BookOpen, Bookmark, Check, ChevronDown, Gauge, Pause, Play, Search, Sparkles } from 'lucide-react';
import { lessons, numberOf, openLab, readTheory, type Lesson } from './lessons';
import { Plate, Spark } from './Marks';
import { bookChapters } from './bookChapters';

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

function LegacyOrbitStage() {
  const [angle, setAngle] = useState(26);
  const [scene, setScene] = useState<'orbit' | 'flow' | 'field'>('orbit');
  const dragging = useRef(false);
  const dragStart = useRef(0);
  const angleStart = useRef(26);
  const stage = useRef<HTMLDivElement>(null);
  const theta = angle * Math.PI / 180;
  const particles = Array.from({length: 18}, (_, index) => {
    const x = index % 6;
    const y = Math.floor(index / 6);
    return { x: 86 + x * 48 + Math.sin(theta + index) * 5, y: 112 + y * 48 + Math.cos(theta + index) * 4, r: index % 3 === 0 ? 8 : 5 };
  });
  function moveCamera(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - .5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - .5) * 2;
    event.currentTarget.style.setProperty('--camera-x', `${(x * 9).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--camera-y', `${(y * -7).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--glow-x', `${50 + x * 18}%`);
    event.currentTarget.style.setProperty('--glow-y', `${46 + y * 15}%`);
  }
  function resetCamera() {
    stage.current?.style.setProperty('--camera-x', '0deg');
    stage.current?.style.setProperty('--camera-y', '0deg');
    stage.current?.style.setProperty('--glow-x', '50%');
    stage.current?.style.setProperty('--glow-y', '46%');
  }
  return <div className="launch-stage" aria-label="Interactive 3D physics preview">
    <div className="stage-topline"><span><span className="live-dot"/> 3D OBSERVATORY / 01</span><small>Enter the scene</small></div>
    <div ref={stage} className={`stage-visual stage-${scene}`} onPointerLeave={resetCamera} onPointerDown={event => {
      dragStart.current = event.clientX;
      angleStart.current = angle;
      dragging.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }} onPointerMove={event => {
      moveCamera(event);
      if (!dragging.current) return;
      setAngle(Math.max(0, Math.min(180, angleStart.current + (event.clientX - dragStart.current) * .7)));
    }} onPointerUp={event => {
      dragging.current = false;
      event.currentTarget.releasePointerCapture(event.pointerId);
    }} onPointerCancel={() => { dragging.current = false; }}>
      <div className="stage-grid" aria-hidden="true"/>
      <div className="stage-depth-ring stage-depth-ring-one" aria-hidden="true"/>
      <div className="stage-depth-ring stage-depth-ring-two" aria-hidden="true"/>
      <div className="stage-entry-label"><span>FIELD NOTE 01</span><strong>{scene === 'orbit' ? 'Matter / in orbit' : scene === 'flow' ? 'Flow / under pressure' : 'Fields / in balance'}</strong></div>
      <div className="stage-corner-note" aria-hidden="true"><span>CLASS 11</span><span>LIVE MODEL</span></div>
      <div className="stage-svg-wrap"><svg viewBox="0 0 520 390" role="img" aria-label="Interactive 3D model preview">
        <defs>
          <radialGradient id="launch-orb" cx="30%" cy="22%"><stop stopColor="#f4f1ec"/><stop offset=".38" stopColor="#cfd8dc"/><stop offset="1" stopColor="#90a4ae"/></radialGradient>
          <linearGradient id="launch-pipe" x1="0" x2="1"><stop stopColor="#37474f"/><stop offset=".5" stopColor="#90a4ae"/><stop offset="1" stopColor="#cfd8dc"/></linearGradient>
          <filter id="launch-glow"><feGaussianBlur stdDeviation="8"/></filter>
        </defs>
        <g className="stage-world" transform={`rotate(${(angle - 26) / 3} 260 190)`}>
          <ellipse className="stage-orbit orbit-a" cx="260" cy="190" rx="178" ry="57" fill="none" stroke="#90a4ae" strokeOpacity=".72" strokeWidth="2" strokeDasharray="6 8"/>
          <ellipse className="stage-orbit orbit-b" cx="260" cy="190" rx="124" ry="178" fill="none" stroke="#f4f1ec" strokeOpacity=".38" strokeWidth="1.5" transform="rotate(48 260 190)"/>
          <ellipse className="stage-orbit orbit-c" cx="260" cy="190" rx="202" ry="92" fill="none" stroke="#cfd8dc" strokeOpacity=".28" strokeWidth="1" transform="rotate(-22 260 190)"/>
          <circle className="stage-glow" cx="260" cy="190" r="106" fill="#90a4ae" opacity=".25" filter="url(#launch-glow)"/>
          <path className="stage-constellation" d="M88 92L150 66L224 90L302 55L388 86L443 62M104 298L166 326L242 294L332 328L415 292" fill="none" stroke="#f4f1ec" strokeOpacity=".3" strokeWidth="1" strokeDasharray="2 7"/>
          {[[88,92],[150,66],[224,90],[302,55],[388,86],[443,62],[104,298],[166,326],[242,294],[332,328],[415,292]].map(([cx, cy], index) => <circle className="stage-star" key={index} cx={cx} cy={cy} r={index % 3 === 0 ? 3 : 2} fill="#cfd8dc"/>) }
        {scene === 'orbit' && <>
          <circle cx="260" cy="190" r="91" fill="url(#launch-orb)" stroke="#37474f" strokeWidth="2"/>
          <path d="M180 170Q260 210 340 170M190 220Q260 255 330 220" fill="none" stroke="#37474f" strokeOpacity=".42" strokeWidth="2"/>
          {particles.map(p => <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={p.r} fill="#f4f1ec" stroke="#37474f" strokeWidth="1.5" opacity=".8"/>)}
        </>}
        {scene === 'flow' && <>
          <path d="M62 170C125 170 125 125 190 125H330C395 125 395 170 458 170V255C395 255 395 210 330 210H190C125 210 125 255 62 255Z" fill="#cfd8dc" fillOpacity=".42" stroke="#37474f" strokeWidth="2"/>
          <path d="M73 212H448" stroke="url(#launch-pipe)" strokeWidth="6" strokeDasharray="12 17"/>
          {[0,1,2,3,4].map(i => <circle key={i} cx={112 + i * 76} cy={212} r="6" fill="#90a4ae"/>) }
          <path d="M196 120V70M324 120V70" stroke="#37474f" strokeWidth="2"/><path d="M188 78l8-13 8 13M316 78l8-13 8 13" fill="#90a4ae"/>
        </>}
        {scene === 'field' && <>
          <circle cx="260" cy="190" r="72" fill="url(#launch-orb)" stroke="#37474f" strokeWidth="2"/>
          {[0,1,2,3,4].map(i => <path key={i} d={`M${92 + i * 12} 95Q260 ${35 + i * 14} ${428 - i * 12} 95M${92 + i * 12} 285Q260 ${345 - i * 14} ${428 - i * 12} 285`} fill="none" stroke="#90a4ae" strokeOpacity={.2 + i * .12} strokeWidth="2"/>)}
          <path d="M260 105V275M175 190H345" stroke="#37474f" strokeDasharray="4 7" opacity=".6"/>
        </>}
        </g>
      </svg></div>
      <span className="stage-tag stage-tag-one">{scene === 'orbit' ? 'particles' : scene === 'flow' ? 'velocity' : 'field lines'}</span>
      <span className="stage-tag stage-tag-two">drag to inspect</span>
    </div>
    <div className="stage-controls">
      <div className="scene-tabs" role="group" aria-label="Preview scene">
        <button type="button" className={scene === 'orbit' ? 'active' : ''} onClick={() => setScene('orbit')}><Atom size={15}/> Matter</button>
        <button type="button" className={scene === 'flow' ? 'active' : ''} onClick={() => setScene('flow')}><Activity size={15}/> Flow</button>
        <button type="button" className={scene === 'field' ? 'active' : ''} onClick={() => setScene('field')}><Gauge size={15}/> Fields</button>
      </div>
      <label className="orbit-slider">Orbit <input type="range" min="0" max="180" value={angle} onChange={event => setAngle(event.currentTarget.valueAsNumber)}/></label>
    </div>
  </div>;
}

type StoryBeat = 'observe' | 'change' | 'explain';

const storyBeats: { key: StoryBeat; number: string; label: string; title: string; copy: string; note: string }[] = [
  { key: 'observe', number: '01', label: 'Set the scene', title: 'Every experiment begins at rest.', copy: 'The apparatus is quiet. Before we change a value, we name what is already true.', note: 'baseline / position' },
  { key: 'change', number: '02', label: 'Change one value', title: 'A small force changes the path.', copy: 'Move one variable and the model answers in real time. Cause enters first; motion follows.', note: 'input / force' },
  { key: 'explain', number: '03', label: 'Read the result', title: 'The pattern becomes visible.', copy: 'The trace is the lesson: an observation you can return to, explain, and remember.', note: 'output / evidence' },
];

function OrbitStage() {
  const [beatIndex, setBeatIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const beat = storyBeats[beatIndex];

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!playing || motion.matches) return;
    const timer = window.setInterval(() => setBeatIndex(index => (index + 1) % storyBeats.length), 5200);
    return () => window.clearInterval(timer);
  }, [playing]);

  function moveCamera(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - .5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - .5) * 2;
    event.currentTarget.style.setProperty('--camera-x', `${(x * 5).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--camera-y', `${(y * -4).toFixed(2)}deg`);
  }

  function resetCamera() {
    stage.current?.style.setProperty('--camera-x', '0deg');
    stage.current?.style.setProperty('--camera-y', '0deg');
  }

  function chooseBeat(index: number) {
    setBeatIndex(index);
    setPlaying(false);
  }

  return <div className="launch-stage story-stage" aria-label="Physics story: observe, change, explain">
    <div className="stage-topline"><span><span className="live-dot"/> FIELD NOTE / 01</span><button type="button" className="squash-toggle" aria-pressed={!playing} onClick={() => setPlaying(value => !value)}>{playing ? <><Pause size={13}/> Pause story</> : <><Play size={13}/> Play story</>}</button></div>
    <div ref={stage} className={`stage-visual story-${beat.key}`} onPointerMove={moveCamera} onPointerLeave={resetCamera}>
      <div className="stage-grid" aria-hidden="true"/>
      <div className="stage-story-copy" aria-live="polite"><span>{beat.number} / {beat.label}</span><strong>{beat.title}</strong><p>{beat.copy}</p></div>
      <div className="stage-story-note"><span>CLASS 11 / PHYSICS</span><b>{beat.note}</b></div>
      <div className="story-svg-wrap" aria-hidden="true"><svg viewBox="0 0 640 420" role="img" aria-label="A three-step physics apparatus story">
        <defs>
          <linearGradient id="story-mass" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#f4f1ec"/><stop offset=".56" stopColor="#cfd8dc"/><stop offset="1" stopColor="#90a4ae"/></linearGradient>
          <filter id="story-shadow"><feGaussianBlur stdDeviation="10"/></filter>
        </defs>
        <path className="story-axis" d="M90 338H560M130 82V338"/>
        <path className="story-frame" d="M130 338V82H510V338M130 118H510"/>
        <path className="story-base" d="M88 338H552"/>
        <ellipse className="story-shadow" cx="320" cy="340" rx="164" ry="17"/>
        <g className="story-apparatus">
          <circle className="story-pivot" cx="320" cy="118" r="10"/>
          <path className="story-arm" d="M320 118L320 255"/>
          <circle className="story-mass" cx="320" cy="270" r="31"/>
          <path className="story-force" d="M320 180V102M309 114L320 102L331 114"/>
          <path className="story-trace" d="M170 300C226 300 240 324 292 324C350 324 371 272 416 272C461 272 477 292 520 292"/>
        </g>
        <circle className="story-marker story-marker-one" cx="320" cy="270" r="5"/>
        <circle className="story-marker story-marker-two" cx="416" cy="272" r="5"/>
      </svg></div>
      <span className="story-tag story-tag-one">{beat.key === 'observe' ? 'rest' : beat.key === 'change' ? 'force applied' : 'result traced'}</span>
      <span className="story-tag story-tag-two">step {beat.number}</span>
    </div>
    <div className="story-controls">
      <div className="story-tabs" role="tablist" aria-label="Physics story steps">
        {storyBeats.map((item, index) => <button key={item.key} type="button" role="tab" aria-selected={index === beatIndex} className={index === beatIndex ? 'active' : ''} onClick={() => chooseBeat(index)}><b>{item.number}</b><span>{item.label}</span></button>)}
      </div>
      <button type="button" className="progress-button" onClick={() => { setBeatIndex(index => (index + 1) % storyBeats.length); setPlaying(false); }}><span>Next beat</span><ArrowRight size={15}/><i><em style={{width: `${((beatIndex + 1) / storyBeats.length) * 100}%`}}/></i></button>
    </div>
  </div>;
}

function FullScreenStory() {
  const [beatIndex, setBeatIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [scrollDepth, setScrollDepth] = useState(0);
  const beat = storyBeats[beatIndex];

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!playing || motion.matches) return;
    const timer = window.setInterval(() => setBeatIndex(index => (index + 1) % storyBeats.length), 6200);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    const updateDepth = () => {
      const viewport = Math.max(window.innerHeight, 1);
      setScrollDepth(Math.min(2, Math.floor(window.scrollY / (viewport * .56))));
    };
    updateDepth();
    window.addEventListener('scroll', updateDepth, { passive: true });
    return () => window.removeEventListener('scroll', updateDepth);
  }, []);

  function chooseBeat(index: number) {
    setBeatIndex(index);
    setPlaying(false);
  }

  return <section className={`full-story full-story-${beat.key}`} data-scroll-depth={scrollDepth} aria-label="Physics story">
    <div className="full-story-media" aria-hidden="true">
      <img src="/hero-observatory.png" alt="" width="2048" height="1152" fetchPriority="high" />
      <div className="full-story-veil"/>
      <div className="full-story-grid"/>
      <div className="full-story-lens full-story-lens-one"/>
      <div className="full-story-lens full-story-lens-two"/>
      <div className="full-story-vector"><span/><span/><span/></div>
      <div className="full-story-reading-line"/>
    </div>
    <div className="full-story-topline"><span>PHYSIX 3D / CLASS 11 PHYSICS</span><span>OBSERVATORY 01 — STORY MODE</span></div>
    <div className="full-story-copy" key={beat.key}>
      <span className="full-story-kicker">{beat.number} / {beat.label}</span>
      <h1>See the lesson<br/><em>move.</em></h1>
      <p>{beat.copy}</p>
      <div className="full-story-actions"><a className="story-enter-btn" href="/experiments">Enter the apparatus <ArrowUpRight size={17}/></a><span>{beat.title}</span></div>
    </div>
    <aside className="full-story-script" aria-live="polite"><span className="script-label">The observation</span><strong>{beat.title}</strong><p>{beat.note}</p><div className="full-story-equation" aria-label="Bernoulli equation"><span>BERNOULLI / FIG. 5.17</span><strong>P₁ + ½ρv₁² + ρgh₁</strong><i>=</i><strong>P₂ + ½ρv₂² + ρgh₂</strong></div></aside>
    <div className="full-story-controls">
      <div className="story-tabs" role="tablist" aria-label="Story steps">{storyBeats.map((item, index) => <button key={item.key} type="button" role="tab" aria-selected={index === beatIndex} className={index === beatIndex ? 'active' : ''} onClick={() => chooseBeat(index)}><b>{item.number}</b><span>{item.label}</span></button>)}</div>
      <button type="button" className="story-play-toggle" aria-pressed={!playing} onClick={() => setPlaying(value => !value)}>{playing ? <><Pause size={13}/> Pause story</> : <><Play size={13}/> Play story</>}</button>
      <button type="button" className="story-next-btn" onClick={() => { setBeatIndex(index => (index + 1) % storyBeats.length); setPlaying(false); }}>Next observation <ArrowRight size={15}/></button>
    </div>
    <div className="full-story-progress"><span style={{width: `${((beatIndex + 1) / storyBeats.length) * 100}%`}}/></div>
    <div className="full-story-scroll"><span>Scroll to enter the book</span><i/></div>
  </section>;
}

const homeStats = [
  ['12', 'book chapters'], ['06', '3D apparatus'], ['10', 'challenge questions'],
];

const landingModes = [
  { key: 'context', number: '01', label: 'Read first', title: 'Book context', copy: 'Start with the chapter idea in plain language, then carry that idea into the model.', href: '/textbook' },
  { key: 'model', number: '02', label: 'Move the model', title: '3D apparatus', copy: 'Change one parameter at a time and watch the physical relationship answer back.', href: '/experiments' },
  { key: 'challenge', number: '03', label: 'Prove it', title: 'Challenge mode', copy: 'Test what you retained, collect your mistakes, and write the explanation in your own words.', href: '/experiments' },
] as const;

function ModeGlyph({kind}: {kind: typeof landingModes[number]['key']}) {
  if (kind === 'context') return <BookOpen size={20} strokeWidth={1.7}/>;
  if (kind === 'model') return <Atom size={20} strokeWidth={1.7}/>;
  return <Check size={20} strokeWidth={1.9}/>;
}

export function Home(_shelf: ShelfProps) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 900);
    return () => window.clearTimeout(timer);
  }, []);

  return <main className={`home3d ${loading ? 'is-loading' : 'is-ready'}`}>
    <div className={`site-preloader${loading ? '' : ' is-done'}`} role="status" aria-live="polite" aria-label="Loading Physix 3D">
      <span className="preloader-mark" aria-hidden="true"><svg viewBox="0 0 42 42" focusable="false"><circle cx="21" cy="21" r="3.5" fill="currentColor"/><ellipse cx="21" cy="21" rx="17" ry="7.5" fill="none" stroke="currentColor" strokeWidth="1.7"/><ellipse cx="21" cy="21" rx="17" ry="7.5" fill="none" stroke="currentColor" strokeWidth="1.7" transform="rotate(60 21 21)"/><ellipse cx="21" cy="21" rx="17" ry="7.5" fill="none" stroke="currentColor" strokeWidth="1.7" transform="rotate(-60 21 21)"/></svg></span>
      <span className="preloader-wordmark">Physix <em>3D</em></span>
      <span className="preloader-line" aria-hidden="true"><i/></span>
    </div>
    <FullScreenStory/>
    <section className="home-modes margin" aria-labelledby="modes-title">
      <div className="home-section-head"><div><span className="smalltype"><Spark/> One lesson, three ways in</span><h2 id="modes-title">A field book that<br/><em>responds to you.</em></h2></div><p>Choose how you want to learn. The same chapter stays connected from page, to apparatus, to proof.</p></div>
      <div className="mode-grid">{landingModes.map((mode, index) => <a className={`mode-card mode-card-${mode.key}`} href={mode.href} key={mode.key}>
        <div className="mode-card-top"><span>{mode.number}</span><span>{mode.label}</span></div>
        <div className="mode-glyph"><ModeGlyph kind={mode.key}/><i/></div>
        <h3>{mode.title}</h3><p>{mode.copy}</p><span className="mode-link">Open {index === 0 ? 'the pages' : index === 1 ? 'the models' : 'a challenge'} <ArrowUpRight size={15}/></span>
      </a>)}</div>
    </section>
    <section className="home-chapters" aria-labelledby="chapters-title">
      <div className="margin chapter-interface">
        <div className="chapter-interface-copy"><span className="smalltype"><Spark/> The book at a glance</span><h2 id="chapters-title">Find the right<br/><em>question.</em></h2><p>Jump into a chapter when you know what you want to understand. The lab opens from the same place.</p><a className="button-link" href="/textbook">Browse the textbook <ArrowRight size={16}/></a></div>
        <div className="chapter-rail" aria-label="Featured textbook chapters">{bookChapters.slice(0, 5).map(chapter => <a href={`/textbook?page=${chapter.page}`} className="chapter-card" key={chapter.number}><span>{String(chapter.number).padStart(2, '0')}</span><strong>{chapter.title}</strong><small>p. {chapter.page}</small><i><ArrowUpRight size={14}/></i></a>)}</div>
      </div>
    </section>
    <section className="home-loop">
      <div className="margin loop-grid"><div><span className="smalltype"><Spark/> The learning loop</span><h2>Observe it.<br/><em>Disturb it.</em><br/>Explain it.</h2></div>
        <div className="loop-steps"><div><span>01</span><strong>Read</strong><p>Open the real chapter pages before you touch the apparatus.</p><i>chapter context</i></div><div><span>02</span><strong>Move</strong><p>Change one parameter and watch the 3D model respond.</p><i>live variables</i></div><div><span>03</span><strong>Explain</strong><p>Finish the challenge, then write what you learned.</p><i>your reflection</i></div></div>
      </div>
    </section>
    <section className="home-final margin"><div className="home-final-card"><div className="final-orbit" aria-hidden="true"><Sparkles size={25}/><span/></div><div><span className="smalltype">Begin with a question</span><h2>Choose a chapter.<br/>Let the apparatus answer.</h2></div><a className="press honey" href="/textbook">Open the textbook <ArrowUpRight size={18}/></a></div></section>
  </main>;
}

const normalize = (s: string) => s.toLowerCase().replace(/[\u0027\u2019]/g, '').trim();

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
