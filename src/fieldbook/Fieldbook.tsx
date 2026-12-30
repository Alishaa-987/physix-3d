import { Component, lazy, Suspense, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ArrowUp, ArrowUpRight, Menu, X } from 'lucide-react';
import { lessonFor, type Lesson } from './lessons';
import { Home, Index, type ShelfProps } from './Shelf';
import { Notebook, Practice, Theory } from './Study';
import { Shards } from './Marks';
import { BeforeLab } from '../learning/BeforeLab';
import { leaveLab, pending, useJournal } from '../learning/journal';
import { LabMode, type Mode } from '../learning/mode';
import type { ExperimentId } from '../components/ExperimentSwitcher';

const Simulation = lazy(() => import('../App'));
const FallbackQuiz = lazy(() => import('../learning/Challenge').then(m => ({ default: m.Challenge })));
const pages = [
  ['/', 'Home'],
  ['/experiments', 'Experiments'],
  ['/theory', 'Theory'],
  ['/practice', 'Practice'],
  ['/notebook', 'Notebook'],
] as const;

function Brand() {
  return <a className="signature" href="/" aria-label="Physix 3D home">
    <img src="/mark.svg" width="46" height="46" alt="" />
    Physix<sup>3D</sup>
  </a>;
}

function Masthead({path}: {path: string}) {
  const [open, toggle] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        toggle(false);
        menu.current?.focus();
      }
    }
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest('.masthead')) toggle(false);
    };
    window.addEventListener('keydown', dismiss);
    window.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', dismiss);
      window.removeEventListener('pointerdown', outside);
    };
  }, [open]);

  return <header className="masthead">
    <div className="margin mast-row" onClick={e => {
      if ((e.target as Element).closest('a')) toggle(false);
    }}>
      <Brand />
      <nav aria-label="Main pages" id="chapters" data-open={open}>
        {pages.map(([to, label]) => <a key={to} href={to} aria-current={path === to ? 'page' : undefined}>
          {label}
          <svg viewBox="0 0 84 9" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 6Q39 -1 82 4C52 4 23 8 9 8Q58 3 81 7" />
          </svg>
        </a>)}
      </nav>
      {path === '/lab'
        ? <a className="press honey" href="/experiments">Exit lab <X size={17} /></a>
        : <a className="press honey" href="/lab">Enter Lab <ArrowUpRight size={19} /></a>}
      <button ref={menu} className="menu-button" onClick={() => toggle(!open)} aria-controls="chapters"
        aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X/> : <Menu/>}</button>
    </div>
  </header>;
}

function Colophon() {
  return <footer className="colophon">
    <div className="margin endlinks">
      <Brand/>
      <nav aria-label="Footer">{pages.slice(1).map(([to, label]) => <a key={to} href={to}>{label}</a>)}</nav>
      <button className="return-top" onClick={() => {
        window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        document.querySelector<HTMLElement>('.masthead .signature')?.focus({preventScroll: true});
      }}>Back to top <ArrowUp size={16}/></button>
    </div>
    <img className="landscape" src="/plates/observatory.webp" loading="lazy" alt="A line and wash drawing of the observatory at sunset" width="2172" height="724" />
    <div className="imprint"><div className="margin">Physix 3D <span>Class 11 Physics · Punjab Board</span></div></div>
  </footer>;
}

class WebGLBoundary extends Component<{topic: Lesson; children: ReactNode}, {error: boolean}> {
  state = {error: false};
  static getDerivedStateFromError() { return {error: true}; }
  render() {
    if (!this.state.error) return this.props.children;
    return <div className="lab-recovery margin">
      <h1>The 3D model could not open</h1>
      <p>Enable WebGL and reload to use the model. You can still answer the questions below.</p>
      <Suspense fallback={<p>Loading questions…</p>}><FallbackQuiz id={this.props.topic.slug}/></Suspense>
    </div>;
  }
}

function loadShelf() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('physix.bookmarks') || '[]');
    return Array.isArray(saved) ? saved.filter((s): s is string => typeof s === 'string') : [];
  } catch { return []; }
}

export function Fieldbook() {
  const {run, saved} = useJournal();
  const [url, setUrl] = useState(() => {
    const active = pending();
    return active ? new URL('/lab?experiment=' + active.topic, location.href) : new URL(location.href);
  });
  const [mode, changeMode] = useState<Mode>(() => run ? 'challenge' : 'explore');
  const [blocked, block] = useState(false);
  function setMode(next: Mode) {
    changeMode(next);
    block(false);
  }
  function finishFirst() {
    block(true);
    changeMode('challenge');
  }
  const [bookmarks, mark] = useState(loadShelf);
  const [storageWarning, warn] = useState(false);
  const path = url.pathname.replace(/\/$/, '') || '/';
  const lab = path === '/lab';
  const topic = lessonFor(url.searchParams.get(lab ? 'experiment' : 'topic'));
  const region = useRef<HTMLElement>(null);
  const firstLoad = useRef(location.href);
  const shelf: ShelfProps = {
    bookmarks,
    save(item) {
      const next = bookmarks.includes(item.slug)
        ? bookmarks.filter(s => s !== item.slug)
        : [...bookmarks, item.slug];
      mark(next);
      try { localStorage.setItem('physix.bookmarks', JSON.stringify(next)); }
      catch { warn(true); }
    },
  };

  useEffect(() => {
    if (pending() && url.href !== location.href) history.replaceState(null, '', url.href);
    const sync = () => {
      const active = pending();
      if (active) {
        const current = '/lab?experiment=' + active.topic;
        if (location.pathname + location.search !== current) {
          history.replaceState(null, '', current);
          finishFirst();
        }
      } else leaveLab();
      setUrl(new URL(location.href));
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    const title = lab ? 'Virtual lab' : pages.find(([to]) => path === to)?.[1];
    document.title = (path === '/' ? 'Virtual Physics Laboratory' : title ?? 'Physix') + ' | Physix 3D';
    if (firstLoad.current !== url.href) {
      firstLoad.current = url.href;
      region.current?.focus({preventScroll:true});
      window.scrollTo(0, 0);
    }
  }, [url, path, lab]);

  function navigate(href: string) {
    if (pending()) { finishFirst(); return; }
    leaveLab();
    history.pushState(null, '', href);
    setUrl(new URL(location.href));
  }
  function switchLab(id: ExperimentId) {
    navigate('/lab?experiment=' + id);
  }
  function follow(event: MouseEvent<HTMLDivElement>) {
    const link = (event.target as Element).closest('a');
    if (!link || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey ||
      event.shiftKey || event.metaKey || link.target || link.hasAttribute('download') ||
      link.origin !== location.origin || link.hash) return;
    event.preventDefault();
    if (link.href === location.href) { window.scrollTo(0, 0); return; }
    navigate(link.href);
  }

  let view: ReactNode;
  switch (path) {
    case '/experiments': view = <Index {...shelf}/>; break;
    case '/theory': view = <Theory topic={topic} />; break;
    case '/practice': view = <Practice/>; break;
    case '/notebook': view = <Notebook {...shelf} topic={topic}/>; break;
    case '/lab':
      if (!run || run.topic !== topic.slug) {
        view = <BeforeLab topic={topic} begin={() => {
          setMode('explore');
          window.scrollTo(0, 0);
        }}/>;
        break;
      }
      view = <LabMode.Provider value={{mode, setMode, blocked}}><WebGLBoundary topic={topic}>
        <Suspense fallback={<p role="status" className="preparing">Setting up the apparatus…</p>}>
          <Simulation key={topic.slug} startAt={topic.slug} setExp={switchLab} />
        </Suspense>
      </WebGLBoundary></LabMode.Provider>;
      break;
    default: view = <Home {...shelf}/>;
  }

  return <div className={lab ? 'fieldbook workroom' : 'fieldbook'} onClick={follow}>
    <a className="skip" href="#reading">Skip to content</a>
    <Masthead path={path}/>
    {!saved && <div className="save-warning" role="status">Browser storage is unavailable. Keep this page open to retain your progress.</div>}
    {storageWarning && <div className="save-warning" role="status">Storage is blocked. Bookmarks will last until this page reloads.</div>}
    <main id="reading" tabIndex={-1} ref={region}>
      <div key={path} className="page-face">{view}</div>
      {lab ? <Shards/> : <div key={'wash' + path} className="page-edge" aria-hidden="true"/>}
    </main>
    {!lab && <Colophon />}
  </div>;
}
