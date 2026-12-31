import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Move3d, Pause, Rotate3d, Sparkles } from 'lucide-react';
import './prototype.css';

type Mode = 'scene' | 'assembly';

const chapters = [
  {number: '01', title: 'Matter', subtitle: 'Particle arrangement', copy: 'A single 3D scene changes its state as the chapter changes. The object stays familiar; the explanation moves forward.', metric: '18 particles · stable field', tone: 'sage'},
  {number: '02', title: 'Motion', subtitle: 'Force and response', copy: 'The same object now carries a path and a force. Every movement has a reason the student can read.', metric: '2.4 m/s · live vector', tone: 'soft'},
  {number: '03', title: 'Fluids', subtitle: 'Pressure and flow', copy: 'A narrow passage reveals the relationship between speed and pressure without turning the page into a dashboard.', metric: '1.8 bar · steady flow', tone: 'butter'},
];

export function Prototype() {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('scene');
  const [split, setSplit] = useState(false);
  const chapter = chapters[chapterIndex];

  return <main className="instrument-page">
    <header className="instrument-header">
      <a href="/" className="instrument-brand">PHYSIX <span>3D</span></a>
      <div className="instrument-status"><i/> Light prototype / reference study</div>
      <a href="/" className="instrument-exit"><ArrowLeft size={14}/> Exit preview</a>
    </header>

    <section className="instrument-intro">
      <div><span className="instrument-kicker">REF / 03 · INTERACTIVE PHYSICS</span><h1>Physics,<br/><em>made visible.</em></h1></div>
      <div className="instrument-intro-note"><span>Two reference behaviours</span><p>One calm instrument surface. The chapter rail changes the scene; the mode switch changes how the student enters it.</p></div>
    </section>

    <section className="instrument-shell" aria-label="Interactive prototype">
      <aside className="chapter-dock">
        <div className="dock-heading"><span>CHAPTERS</span><small>03 / 12</small></div>
        <nav aria-label="Prototype chapters">{chapters.map((item, index) => <button type="button" key={item.number} className={index === chapterIndex ? 'active' : ''} onClick={() => { setChapterIndex(index); setSplit(false); }}><b>{item.number}</b><span>{item.title}<small>{item.subtitle}</small></span><ArrowRight size={14}/></button>)}</nav>
        <div className="dock-foot"><span>Next in the book</span><strong>Chapter {String(Math.min(chapterIndex + 2, 12)).padStart(2, '0')}</strong></div>
      </aside>

      <div className="scene-column">
        <div className="scene-toolbar"><div className="mode-switch" role="group" aria-label="Reference behaviour"><button type="button" aria-pressed={mode === 'scene'} onClick={() => setMode('scene')}><Sparkles size={14}/> Continuous scene</button><button type="button" aria-pressed={mode === 'assembly'} onClick={() => setMode('assembly')}><Move3d size={14}/> Assembly view</button></div><span className="scene-frame">FRAME 0{chapterIndex + 1} / LIVE</span></div>
        <div className={`instrument-stage ${mode} ${split ? 'is-split' : ''} tone-${chapter.tone}`} aria-label={mode === 'scene' ? 'Continuous 3D chapter scene' : 'Interactive assembly scene'}>
          <div className="stage-blueprint" aria-hidden="true"/>
          {mode === 'scene' ? <><div className="scene-rings scene-rings-one"/><div className="scene-rings scene-rings-two"/><div className="scene-orb"><span/><b/></div><div className="scene-particles"><i/><i/><i/><i/><i/></div></> : <><div className="assembly-shadow"/><button type="button" className="assembly-piece piece-a" onClick={() => setSplit(true)} aria-label="Separate upper piece"><span>01</span></button><button type="button" className="assembly-piece piece-b" onClick={() => setSplit(true)} aria-label="Separate left piece"><span>02</span></button><button type="button" className="assembly-piece piece-c" onClick={() => setSplit(true)} aria-label="Separate right piece"><span>03</span></button><button type="button" className="assembly-piece piece-d" onClick={() => setSplit(true)} aria-label="Separate base piece"><span>04</span></button></>}
          <span className="stage-label stage-label-top">{mode === 'scene' ? chapter.title.toUpperCase() : split ? 'PARTS REVEALED' : 'MODEL CLOSED'}</span><span className="stage-label stage-label-bottom"><Rotate3d size={12}/> {mode === 'scene' ? 'orbit / inspect' : 'click a piece'}</span>
        </div>
        <div className="scene-readout"><span><small>ACTIVE SCENE</small><strong>{chapter.title}</strong></span><span><small>MODEL STATE</small><strong>{mode === 'scene' ? 'Continuous' : split ? 'Separated' : 'Assembled'}</strong></span><span><small>READOUT</small><strong>{chapter.metric}</strong></span></div>
      </div>

      <aside className="lab-panel">
        <span className="panel-kicker">CHAPTER {chapter.number} / {chapter.subtitle.toUpperCase()}</span><h2>{chapter.title}</h2><p>{chapter.copy}</p>
        <div className="panel-divider"/>
        {mode === 'scene' ? <div className="panel-rule"><span>SCENE RULE</span><strong>One object, three states.</strong><p>Change the chapter and the model changes with it. The student never loses the physical reference.</p></div> : <div className="panel-rule"><span>ASSEMBLY RULE</span><strong>Four pieces, one gesture.</strong><p>Separate the object to expose how its parts relate, then rebuild it before entering the full lab.</p><button type="button" className="panel-action" aria-pressed={split} onClick={() => setSplit(value => !value)}>{split ? <Pause size={14}/> : <Move3d size={14}/>} {split ? 'Reassemble' : 'Separate model'}</button></div>}
        <a className="panel-link" href={`/lab?experiment=${chapterIndex === 0 ? 'solids' : chapterIndex === 1 ? 'searle' : 'bernoulli'}`}>Open this experiment <ArrowUpRight size={15}/></a>
      </aside>
    </section>

    <footer className="instrument-footer"><span>Prototype only · palette study</span><span>#37474f · #90a4ae · #cfd8dc · #f4f1ec</span></footer>
  </main>;
}
