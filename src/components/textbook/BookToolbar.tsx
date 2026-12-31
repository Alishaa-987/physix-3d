import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';

type Props = {
  page: number;
  total: number;
  zoom: number;
  onPrevious: () => void;
  onNext: () => void;
  onPage: (page: number) => void;
  onZoom: (zoom: number) => void;
  onFullscreen: () => void;
};

export function BookToolbar({
  page,
  total,
  zoom,
  onPrevious,
  onNext,
  onPage,
  onZoom,
  onFullscreen,
}: Props) {
  return <div className="textbook-toolbar" aria-label="Textbook controls">
    <div className="textbook-toolbar-group textbook-page-nav">
      <button type="button" className="book-control" onClick={onPrevious} disabled={page <= 1} aria-label="Previous page">←</button>
      <label>Page
        <input
          aria-label="Go to page"
          type="number"
          min={1}
          max={total}
          value={page}
          onChange={event => onPage(Math.max(1, Math.min(total, event.currentTarget.valueAsNumber || 1)))}
        />
        <span>of {total}</span>
      </label>
      <button type="button" className="book-control" onClick={onNext} disabled={page >= total} aria-label="Next page">→</button>
    </div>
    <div className="textbook-toolbar-group textbook-zoom" role="group" aria-label="Zoom controls">
      <button type="button" className="book-control" onClick={() => onZoom(Math.max(.7, zoom - .1))} aria-label="Zoom out"><Minus size={15}/></button>
      <span>{Math.round(zoom * 100)}%</span>
      <button type="button" className="book-control" onClick={() => onZoom(Math.min(2, zoom + .1))} aria-label="Zoom in"><Plus size={15}/></button>
      <button type="button" className="book-control" onClick={() => onZoom(1)} aria-label="Reset zoom"><RotateCcw size={14}/></button>
      <button type="button" className="book-control" onClick={onFullscreen} aria-label="Fullscreen"><Maximize2 size={14}/></button>
    </div>
  </div>;
}
