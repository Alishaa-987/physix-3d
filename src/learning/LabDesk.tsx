import { useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Award, Film, Focus, SlidersHorizontal } from 'lucide-react';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import type { Inspectable } from '../three/pickPart';
import { parts, references } from './parts';
import { LabMode } from './mode';
import { Challenge } from './Challenge';
import { Walkthrough } from './Walkthrough';
import { ExploreActive } from './Controls';
import { startLab } from './journal';
import './desk.css';

const modes = [
  ['explore', 'Explore', SlidersHorizontal],
  ['inspect', 'Inspect', Focus],
  ['walkthrough', 'Walkthrough', Film],
  ['challenge', 'Challenge', Award],
] as const;

type DeskProps = {
  id: ExperimentId;
  host: RefObject<HTMLDivElement | null>;
  controller: RefObject<Inspectable | null>;
  children: ReactNode;
  onTry: (values: Record<string, number | string>, keepView?: boolean) => void;
  controls: Record<string, ReactNode>;
  restoreSetup: () => void;
  solid?: string;
};

function Pin({controller, part, name}: {controller: DeskProps['controller']; part: string; name: string}) {
  const pin = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = pin.current!;
    let frame: number;
    function follow() {
      frame = requestAnimationFrame(follow);
      const point = controller.current?.partAnchor(part);
      node.hidden = !point;
      if (!point) return;
      node.style.left = (point.x * 100).toFixed(2) + '%';
      node.style.top = (point.y * 100).toFixed(2) + '%';
      node.dataset.side = point.x > .5 ? 'left' : 'right';
    }
    follow();
    return () => cancelAnimationFrame(frame);
  }, [controller, part]);
  return <div className="focus-pin" aria-hidden="true" ref={pin} hidden><span>{name}</span></div>;
}

export function LabDesk({ id, host, controller, children, onTry, solid, controls, restoreSetup }: DeskProps) {
  const {mode, setMode, blocked} = useContext(LabMode);
  const [romanUrdu, setRomanUrdu] = useState(false);
  const [selection, setSelection] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const start = useRef([0, 0]);
  const entries = Object.entries(parts[id]).filter(([key]) => {
    if (!solid) return true;
    if (solid === 'polymeric') return ['chain', 'crys'].includes(key);
    if (solid === 'amorphous') return ['dis', 'bond'].includes(key);
    return !['chain', 'crys', 'dis'].includes(key);
  });
  const active = entries.find(([key]) => key === selection) ?? entries[0];
  const [name, formula, english, roman] = active[1];

  function selectPart(key: string) {
    setSelection(key);
    panel.current?.scrollTo(0, 0);
  }
  function chooseMode(next: typeof modes[number][0]) {
    if (blocked && next !== 'challenge') return;
    if (next === 'challenge' && mode !== 'challenge') startLab(id);
    setMode(next);
  }
  function inspect(event: MouseEvent<HTMLDivElement>) {
    if (mode !== 'inspect' || !(event.target instanceof HTMLCanvasElement)) return;
    if (Math.hypot(event.clientX-start.current[0], event.clientY-start.current[1]) > 6) return;
    const box = event.target.getBoundingClientRect();
    const key = controller.current?.pickPart((event.clientX-box.left)/box.width, (event.clientY-box.top)/box.height);
    if (key) selectPart(key);
  }
  useEffect(() => {
    const viewport = host.current;
    if (mode !== 'inspect') {
      controller.current?.clearAnchor();
      setRomanUrdu(false);
    }
    viewport?.toggleAttribute('data-video', mode === 'walkthrough');
    return () => viewport?.removeAttribute('data-video');
  }, [mode, host, controller]);
  return <section className="lab-desk" data-mode={mode}>
    <nav aria-label="Experiment modes" className="study-modes">
      {modes.map(([key, label, Icon]) =>
        <button key={key} type="button" disabled={blocked && key !== 'challenge'} aria-pressed={mode === key} onClick={() => chooseMode(key)}>
          <Icon size={17} />{label}
        </button>)}
    </nav>
    <div className="app-shell" onPointerDownCapture={e => { start.current = [e.clientX, e.clientY]; }} onClick={inspect}>
      <ExploreActive.Provider value={mode === 'explore'}>{children}</ExploreActive.Provider>
      {mode === 'inspect' && <>
        {host.current && createPortal(<Pin controller={controller} part={active[0]} name={name}/>,host.current)}
        <aside className="side-panel study-aside" aria-label="Inspect parts">
          <div className="study-scroll" ref={panel}>
            <div className="study-kicker"><Focus size={17}/> Inspect <span>One part at a time</span></div>
            <p className="study-meta">Tap the model or pick a part below.</p>
            <select aria-label="Part to inspect" value={active[0]} onChange={e => selectPart(e.target.value)}>
              {entries.map(([key, [title]]) => <option key={key} value={key}>{title}</option>)}
            </select>
            <div className="language-pick part-language" role="group" aria-label="Explanation language">
              <button type="button" aria-pressed={!romanUrdu} onClick={() => setRomanUrdu(false)}>English</button>
              <button type="button" aria-pressed={romanUrdu} onClick={() => setRomanUrdu(true)}>Roman Urdu</button>
            </div>
            <article aria-live="polite" key={active[0]}>
              <h3>{romanUrdu ? 'Ye kya karta hai?' : 'What it does'}</h3>
              <p lang={romanUrdu ? "ur-Latn" : "en"}>{romanUrdu ? roman : english}</p>
              <details className="part-fact">
                <summary>{romanUrdu ? 'Kitaab ka note' : 'Textbook note'}</summary>
                <div className="part-law">{formula}</div>
                <a className="study-source" target="_blank" rel="noreferrer"
                  href="https://bisegujranwalaresult.pk/wp-content/uploads/textbooks/class-11-physics.pdf">
                  Physics 11 · Ch. 5 · {references[id]} ↗
                </a>
              </details>
            </article>
          </div>
        </aside>
      </>}
      {mode === 'walkthrough' && <Walkthrough id={id} host={host} onTry={values => {
        onTry(values); setMode('explore');
      }}/>}
      {mode === 'challenge' && <Challenge id={id} apply={values => onTry(values, true)} controls={controls} restoreSetup={restoreSetup}/>}
    </div>
  </section>;
}
