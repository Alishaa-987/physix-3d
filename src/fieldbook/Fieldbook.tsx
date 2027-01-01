import { Component, lazy, Suspense, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ArrowUp, ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { lessonFor, type Lesson } from './lessons';
import { Home, Index, type ShelfProps } from './Shelf';
import { Notebook, Practice, Theory } from './Study';
import { Shards } from './Marks';
import { BeforeLab } from '../learning/BeforeLab';
import { leaveLab, pending, useJournal } from '../learning/journal';
import { LabMode, type Mode } from '../learning/mode';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import { TextbookReader } from '../components/textbook/TextbookReader';
import { bookChapters } from './bookChapters';
import { Prototype } from '../prototype/Prototype';
import { DerivationStudio } from '../derivations/DerivationStudio';

const Simulation = lazy(() => import('../App'));
const FallbackQuiz = lazy(() => import('../learning/Challenge').then(m => ({ default: m.Challenge })));
const pages = [
  ['/', 'Home'],
  ['/experiments', 'Experiments'],
  ['/theory', 'Theory'],
  ['/derivations', 'Derivations'],
  ['/textbook', 'Textbook'],
] as const;

function Brand() {
  return <a className="signature" href="/" aria-label="Physix 3D home">
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 42 42" focusable="false">
        <circle cx="21" cy="21" r="3.5" fill="currentColor" />
        <ellipse cx="21" cy="21" rx="17" ry="7.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <ellipse cx="21" cy="21" rx="17" ry="7.5" fill="none" stroke="currentColor" strokeWidth="1.7" transform="rotate(60 21 21)" />
        <ellipse cx="21" cy="21" rx="17" ry="7.5" fill="none" stroke="currentColor" strokeWidth="1.7" transform="rotate(-60 21 21)" />
      </svg>
    </span>
    Physix<sup>3D</sup>
  </a>;
}

function Masthead({path}: {path: string}) {
  const [open, toggle] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  useEffect(() => {
    if (!open) return;
    function dismiss(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        toggle(false);
        setChaptersOpen(false);
        menu.current?.focus();
      }
    }
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest('.masthead')) { toggle(false); setChaptersOpen(false); }
    };
    window.addEventListener('keydown', dismiss);
    window.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', dismiss);
      window.removeEventListener('pointerdown', outside);
    };
  }, [open]);

  return <header className={`masthead${scrolled ? ' is-scrolled' : ''}`}>
    <div className="margin mast-row" onClick={e => {
      if ((e.target as Element).closest('a')) { toggle(false); setChaptersOpen(false); }
    }}>
      <Brand />
      <nav aria-label="Main pages" id="chapters" data-open={open}>
        {pages.map(([to, label]) => <a key={to} href={to} aria-current={path === to ? 'page' : undefined}>
          {label}
          <svg viewBox="0 0 84 9" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 6Q39 -1 82 4C52 4 23 8 9 8Q58 3 81 7" />
          </svg>
        </a>)}
        <div className="chapter-menu-wrap">
          <button type="button" className="chapter-menu-trigger" aria-expanded={chaptersOpen} aria-controls="chapter-popover"
            onClick={() => setChaptersOpen(value => !value)}>Chapters <ChevronDown size={15}/></button>
          {chaptersOpen && <div className="chapter-popover" id="chapter-popover" role="menu" aria-label="Textbook chapters">
            <div className="chapter-popover-head"><span>Punjab Board Physics</span><small>12 chapters</small></div>
            <div className="chapter-popover-grid">
              {bookChapters.map(chapter => <a key={chapter.number} role="menuitem" href={`/textbook?page=${chapter.page}`}>
                <b>{String(chapter.number).padStart(2, '0')}</b><span>{chapter.title}</span><small>p. {chapter.page}</small>
              </a>)}
            </div>
            <div className="chapter-popover-foot"><span>Read a chapter, then open its model.</span><a href="/experiments">Go to 3D models <ArrowUpRight size={14}/></a></div>
          </div>}
        </div>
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
  return <footer className="footer-studio">
    <div className="footer-studio-field" aria-hidden="true"><span/><span/><span/><i/><i/></div>
    <div className="margin footer-studio-lede">
      <div><span className="smalltype">PHYSIX 3D / FIELD NOTE 00</span><h2>Keep asking<br/><em>why.</em></h2></div>
      <a className="press footer-cta" href="/experiments">Enter the lab <ArrowUpRight size={18}/></a>
    </div>
    <div className="margin footer-studio-grid">
      <div className="footer-studio-brand"><Brand/><p>A living Class 11 physics book: read the idea, move the apparatus, explain the result.</p></div>
      <nav aria-label="Footer navigation"><span className="footer-label">Explore</span>{pages.slice(1).map(([to, label]) => <a key={to} href={to}>{label}<ArrowUpRight size={14}/></a>)}</nav>
      <div className="footer-studio-note"><span className="footer-label">A quiet reminder</span><strong>Observe → disturb → explain.</strong><button className="return-top" onClick={() => { window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); document.querySelector<HTMLElement>('.masthead .signature')?.focus({preventScroll: true}); }}>Back to top <ArrowUp size={15}/></button></div>
    </div>
    <div className="footer-studio-bottom"><div className="margin"><span>Punjab Board Physics / Class 11</span><span>Built for curious minds</span></div></div>
  </footer>;
}

type WebGLBoundaryState = { error: Error | null };

class WebGLBoundary extends Component<{topic: Lesson; children: ReactNode}, WebGLBoundaryState> {
  state: WebGLBoundaryState = {error: null};
  static getDerivedStateFromError(error: unknown): WebGLBoundaryState {
    return {error: error instanceof Error ? error : new Error(String(error))};
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Keep the recovery screen friendly, but leave a useful diagnostic in DevTools.
    console.error('[Physix 3D] lab failed to initialise', error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    const message = this.state.error.message || 'Unknown startup error';
    const webglFailure = /webgl|graphics context|webglrenderer|error creating webgl/i.test(message);
    return <div className="lab-recovery margin">
      <h1>{webglFailure ? 'The 3D model could not open' : 'The experiment could not open'}</h1>
      <p>{webglFailure
        ? 'Your browser did not provide a WebGL graphics context. Turn on hardware acceleration, close remote-desktop mode, then reload this page.'
        : 'The experiment hit a startup error. Reload once; if it returns, open the technical details below and share that message.'}</p>
      <div className="lab-recovery-actions">
        <button type="button" className="study-action" onClick={() => window.location.reload()}>Reload experiment</button>
        <details open>
          <summary>Technical details</summary>
          <pre>{this.state.error.name}: {message}{this.state.error.stack && `\n\n${this.state.error.stack}`}</pre>
        </details>
      </div>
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
  const {run, session, saved} = useJournal();
  const [url, setUrl] = useState(() => {
    const active = pending();
    return active ? new URL('/lab?experiment=' + active.topic, location.href) : new URL(location.href);
  });
  const [mode, changeMode] = useState<Mode>(() => pending() ? 'challenge' : 'explore');
  const blocked = Boolean(run && (!run.submitted || !run.reflection.trim()));
  function setMode(next: Mode) {
    if (blocked && next !== 'challenge') return;
    changeMode(next);
  }
  function finishFirst() {
    changeMode('challenge');
  }
  const [bookmarks, mark] = useState(loadShelf);
  const [storageWarning, warn] = useState(false);
  const path = url.pathname.replace(/\/$/, '') || '/';
  const lab = path === '/lab';
  const isPrototype = path === '/prototype';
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
    case '/derivations': view = <DerivationStudio />; break;
    case '/textbook': view = <TextbookReader startPage={Number(url.searchParams.get('page')) || 1} />; break;
    case '/practice': view = <Practice/>; break;
    case '/notebook': view = <Notebook {...shelf} topic={topic}/>; break;
    case '/prototype': view = <Prototype/>; break;
    case '/lab':
      if (!session || session !== topic.slug) {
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

  const shellClass = lab ? 'fieldbook workroom' : isPrototype ? 'fieldbook prototype-shell' : path === '/' ? 'fieldbook home-shell' : 'fieldbook';
  return <div className={shellClass} onClick={follow}>
    <a className="skip" href="#reading">Skip to content</a>
    {!isPrototype && <Masthead path={path}/>}
    {!saved && <div className="save-warning" role="status">Browser storage is unavailable. Keep this page open to retain your progress.</div>}
    {storageWarning && <div className="save-warning" role="status">Storage is blocked. Bookmarks will last until this page reloads.</div>}
    <main id="reading" tabIndex={-1} ref={region}>
      <div key={path} className="page-face">{view}</div>
      {lab ? <Shards/> : null}
    </main>
    {!lab && !isPrototype && <Colophon />}
  </div>;
}
