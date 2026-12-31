import { forwardRef, useEffect, useRef } from 'react';
import type { PDFPageProxy } from 'pdfjs-dist';

type Props = {
  pageNumber: number;
  page?: PDFPageProxy;
  active: boolean;
  displayWidth: number;
  zoom: number;
  className?: string;
};

export const BookPage = forwardRef<HTMLDivElement, Props>(function BookPage({ pageNumber, page, active, displayWidth, zoom, className = '' }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!page || !active || !canvasRef.current || displayWidth <= 0) return;
    const canvas = canvasRef.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const baseWidth = page.getViewport({ scale: 1 }).width;
    const viewport = page.getViewport({ scale: Math.max(.35, (displayWidth * zoom * dpr) / baseWidth) });
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return;
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.style.aspectRatio = `${viewport.width} / ${viewport.height}`;
    const task = page.render({ canvas, canvasContext: context, viewport });
    task.promise.catch(() => undefined);
    return () => {
      task.cancel();
    };
  }, [page, active, displayWidth, zoom]);

  return <div ref={ref} className={`book-page ${className}`} data-page={pageNumber}>
    {active && page ? <canvas ref={canvasRef} aria-label={`Textbook page ${pageNumber}`}/> : <div className="book-page-skeleton" aria-hidden="true"/>}
    <span className="book-page-number">{pageNumber}</span>
  </div>;
});
