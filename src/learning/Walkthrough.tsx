import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Captions, Check, Film, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import { lessonFor } from '../fieldbook/lessons';
import chapters from './chapters.json';

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

type Props = {
  id: ExperimentId;
  host: RefObject<HTMLDivElement | null>;
  onTry: (values: Record<string, number | string>) => void;
};

export function Walkthrough({ id, host, onTry }: Props) {
  const steps = chapters[id];
  const film = useRef<HTMLVideoElement>(null);
  const resume = useRef({ time: 0, playing: false });
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [captions, setCaptions] = useState(false);
  const [urdu, setUrdu] = useState(false);
  const transcript = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);
  const index = Math.max(0, steps.filter(s => s.start <= time).length - 1);
  const step = steps[index];
  const lesson = lessonFor(id);
  const title = lesson.title;
  const base = '/walkthroughs/' + id;
  const src = base + (urdu ? '-ur' : '');

  useEffect(() => {
    transcript.current?.scrollTo(0, 0);
  }, [index]);
  useEffect(() => {
    const player = film.current;
    return () => { player?.pause(); };
  }, [urdu]);

  function changeLanguage(next: boolean) {
    if (next === urdu) return;
    const player = film.current;
    if (player) {
      resume.current = {time: player.currentTime, playing: !player.paused};
      player.pause();
    }
    setError(false);
    setUrdu(next);
  }
  function seek(value: number) {
    if (film.current) film.current.currentTime = value;
    setTime(value);
  }
  function toggle() {
    const player = film.current;
    if (!player) return;
    if (player.paused) {
      if (player.ended) seek(0);
      player.play().catch(e => { if (e.name !== 'AbortError') setError(true); });
    } else player.pause();
  }
  return <>
    {host.current && createPortal(<div className="cinema">
      <video key={src} ref={film} src={src + '.mp4'} poster={base + '.jpg'} aria-label={title + ' video walkthrough'} playsInline
        preload="auto" muted={muted} onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={e => {
          const player = e.currentTarget;
          setDuration(player.duration);
          if (player.textTracks[0]) player.textTracks[0].mode = captions ? 'showing' : 'hidden';
          player.currentTime = resume.current.time;
          if (resume.current.playing) player.play().catch(() => setPlaying(false));
        }}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setError(true)}
        onClick={toggle}>
        <track kind="captions" label={urdu ? 'Roman Urdu' : 'English'} srcLang={urdu ? 'ur-Latn' : 'en'} src={src + '.vtt'} />
      </video>
      {error && <p role="alert">Video unavailable. Read the explanation or <a href={src+'.mp4'}>open the MP4</a>.</p>}
      <div className="player">
        <input type="range" aria-label="Seek walkthrough" min="0" max={duration} step="0.05"
          value={time} onChange={e => seek(e.currentTarget.valueAsNumber)} />
        <div>
          <button type="button" onClick={toggle}>{playing ? <><Pause/> Pause</> : <><Play/> Play</>}</button>
          <button type="button" onClick={() => { film.current?.pause(); seek(0); }}><RotateCcw/> Reset</button>
          <button type="button" aria-label={muted ? 'Unmute voice' : 'Mute voice'} onClick={() => setMuted(!muted)}>
            {muted ? <VolumeX/> : <Volume2/>}<span>Voice {muted ? 'off' : 'on'}</span>
          </button>
          <button type="button" aria-label="Captions" aria-pressed={captions} onClick={() => {
            const track = film.current?.textTracks[0];
            if (track) track.mode = captions ? 'hidden' : 'showing';
            setCaptions(!captions);
          }}><Captions/></button>
          <output>{clock(time)} / {clock(duration)}</output>
        </div>
      </div>
    </div>, host.current)}
    <aside className="side-panel study-aside film-aside" aria-label="Video chapters">
      <div className="language-pick" role="group" aria-label="Narration language">
        <Volume2 size={17}/>
        <button type="button" aria-pressed={!urdu} onClick={() => changeLanguage(false)}>English</button>
        <button type="button" aria-pressed={urdu} onClick={() => changeLanguage(true)}>Urdu</button>
        <span>{index+1} / {steps.length}</span>
      </div>
      <div className="study-scroll" ref={transcript}>
        <article aria-live="polite">
          <h2>{step.title}</h2>
          <div className="step-reading">{step.reading}</div>
          <details className="walkthrough-theory">
            <summary>Textbook connection</summary>
            <p><strong>{lesson.principle}</strong></p>
            <p>{lesson.explanation}</p>
          </details>
          <div className="story" lang={urdu ? 'ur-Latn' : 'en'}>
            <p>{urdu ? step.roman : step.caption}</p>
          </div>
          <h3>{urdu ? 'English' : 'Roman Urdu'}</h3>
          <p lang={urdu ? 'en' : 'ur-Latn'}>{urdu ? step.caption : step.roman}</p>
        </article>
        <button type="button" className="study-action" onClick={() => onTry(step.config)}>Try these settings <ArrowRight size={16}/></button>
        <h3><Film size={13}/> Jump to a scene</h3>
        {steps.map(({start, title}, i) => <button key={start} type="button" className="chapter"
          aria-current={i === index ? 'step' : undefined} onClick={() => seek(start)}>
          <time>{clock(start)}</time> {title} {i === index && <Check size={15}/>}
        </button>)}
      </div>
    </aside>
  </>;
}
