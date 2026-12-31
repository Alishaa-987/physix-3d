import { useRef, useState, type PointerEvent } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';

const picture = '/plates/telescope-slate.png';
const directions: Record<string, [number, number]> = {
  ArrowUp: [0, -5],
  ArrowDown: [0, 5],
  ArrowLeft: [-5, 0],
  ArrowRight: [5, 0],
};

export function TelescopePlate() {
  const [open, setOpen] = useState(false);
  const plate = useRef<HTMLButtonElement>(null);
  const point = useRef({ x: 45, y: 44 });
  const lens = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  function place(x: number, y: number) {
    point.current = {
      x: Math.max(10, Math.min(90, x)),
      y: Math.max(12, Math.min(88, y)),
    };
    lens.current?.style.setProperty('--left', point.current.x + '%');
    lens.current?.style.setProperty('--top', point.current.y + '%');
  }

  function follow(event: PointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const start = drag.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) {
      start.moved = true;
    }
    place(
      (event.clientX - box.left) * 100 / box.width,
      (event.clientY - box.top) * 100 / box.height,
    );
  }

  return (
    <figure className="telescope">
      <button
        ref={plate}
        type="button"
        className="plate-window"
        aria-pressed={open}
        aria-describedby="plate-help"
        aria-label={open ? 'Close magnifier' : 'Magnify the telescope illustration'}
        onClick={event => {
          // A drag can dispatch a click on release. Only a tap should close the lens.
          if (event.detail === 0 || !drag.current?.moved) setOpen(!open);
          drag.current = null;
        }}
        onPointerDown={event => {
          drag.current = { x: event.clientX, y: event.clientY, moved: false };
          if (open) event.currentTarget.setPointerCapture(event.pointerId);
          follow(event);
        }}
        onPointerCancel={() => { drag.current = null; }}
        onPointerMove={event => { if (open) follow(event); }}
        onKeyDown={event => {
          if (event.key === 'Escape') setOpen(false);
          const step = directions[event.key];
          if (open && step) {
            event.preventDefault();
            place(point.current.x + step[0], point.current.y + step[1]);
          }
        }}
      >
        <img
          className="front-plate"
          src={picture}
          width="1536"
          height="1024"
          fetchPriority="high"
          draggable={false}
          alt="A slate observatory telescope beside an open physics notebook under a circular night-sky window"
        />
        <span aria-hidden="true" className="lens-light" />
        <svg className="tracings" viewBox="0 0 1536 1024" aria-hidden="true">
          <path d="M1184 564 Q1326 306 1465 551" />
          <path d="M540 643C247 685 8 599 20 489Q31 302 447 153" />
        </svg>
        <span className="loupe" hidden={!open} ref={lens} aria-hidden="true">
          <img src={picture} draggable={false} alt="" />
        </span>
      </button>
      <figcaption>
        <span>Fig. 1 &nbsp;·&nbsp; The refracting telescope</span>
        <button
          type="button"
          className="zoom-link"
          aria-pressed={open}
          onClick={() => {
            place(45, 44);
            setOpen(!open);
            if (!open) plate.current?.focus({ preventScroll: true });
          }}
        >
          {open ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
          {open ? 'Close' : 'Magnify'}
        </button>
      </figcaption>
      <span className="assist" id="plate-help">
        Activate the magnifier, then move the pointer, drag or use the arrow keys. Press Escape to close.
      </span>
    </figure>
  );
}
