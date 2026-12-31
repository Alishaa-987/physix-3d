import { useEffect, useRef, useState } from 'react';
import HTMLFlipBook from 'react-pageflip';
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type PDFPageProxy } from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ArrowLeft, BookOpen, LoaderCircle } from 'lucide-react';
import { BookPage } from './BookPage';
import { BookToolbar } from './BookToolbar';
import { ChapterSidebar } from './ChapterSidebar';
import { environment } from '../../config/environment';
import './textbook.css';

GlobalWorkerOptions.workerSrc = workerSrc;
const PDF_URL = environment.textbookUrl;
type Props = { startPage?: number };
export function TextbookReader({startPage = 1}: Props) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState<(PDFPageProxy | undefined)[]>([]);
  const [page, setPage] = useState(() => Number.isInteger(startPage) && startPage > 0 ? startPage : 1);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(() => !window.matchMedia('(max-width: 760px)').matches);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  const [stageWidth, setStageWidth] = useState(900);
  const stage = useRef<HTMLDivElement>(null);
  const flipBook = useRef<any>(null);
  const requestedPage = useRef<number | null>(null);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 760px)');
    const update = () => setMobile(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new ResizeObserver(entries => setStageWidth(entries[0]?.contentRect.width ?? 900));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let disposed = false;
    setLoading(true);
    setError('');
    const task = getDocument({ url: PDF_URL });
    task.promise.then(document => {
      if (disposed) return;
      setPdf(document);
      setPages(Array.from({ length: document.numPages }));
      setLoading(false);
    }).catch(() => {
      if (!disposed) { setError('The textbook could not be opened. Check that the PDF is available in public/book.'); setLoading(false); }
    });
    return () => { disposed = true; void task.destroy(); };
  }, []);

  useEffect(() => {
    if (!pdf) return;
    const targets = mobile ? [page] : [page, Math.min(pdf.numPages, page + 1)];
    targets.filter(number => !pages[number - 1]).forEach(number => {
      pdf.getPage(number).then(result => setPages(previous => { const next = [...previous]; next[number - 1] = result; return next; })).catch(() => undefined);
    });
  }, [pdf, page, mobile, pages]);

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if ((event.target as HTMLElement).matches('input,textarea,select')) return;
      if (event.key === 'ArrowLeft') { event.preventDefault(); goPrevious(); }
      if (event.key === 'ArrowRight' || event.key === ' ') { event.preventDefault(); goNext(); }
      if (event.key === '+' || event.key === '=') setZoom(value => Math.min(2, value + .1));
      if (event.key === '-') setZoom(value => Math.max(.7, value - .1));
      if (event.key === '0') setZoom(1);
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });

  useEffect(() => {
    if (!pdf || !Number.isInteger(startPage) || startPage < 1) return;
    const target = Math.min(pdf.numPages, startPage);
    requestedPage.current = target;
    setPage(target);
    flipBook.current?.pageFlip()?.turnToPage(target - 1);
  }, [pdf, startPage]);

  const total = pdf?.numPages ?? 0;
  const bookWidth = Math.min(560, Math.max(310, mobile ? stageWidth - 34 : Math.min((stageWidth - 70) / 2, window.innerHeight * .64)));

  function goTo(next: number) {
    const target = Math.max(1, Math.min(total, next));
    requestedPage.current = target;
    setPage(target);
    flipBook.current?.pageFlip()?.turnToPage(target - 1);
  }
  function goPrevious() { goTo(Math.max(1, page - (mobile ? 1 : 2))); }
  function goNext() { goTo(Math.min(total, page + (mobile ? 1 : 2))); }
  function fullscreen() { void stage.current?.requestFullscreen?.(); }

  return <section className="textbook-reader margin">
    <div className="textbook-heading">
      <div>
        <div className="smalltype overline"><i/> Reading room <BookOpen size={14}/></div>
        <h1>Punjab Board Physics · Class 11</h1>
        <p>Read the scanned textbook beside the virtual laboratory.</p>
      </div>
      <a className="pen-link" href="/theory"><ArrowLeft size={17}/> Back to theory</a>
    </div>
    <div className="textbook-shell" ref={stage}>
      <div className="textbook-shell-top">
        <button type="button" className="textbook-sidebar-trigger" onClick={() => setSidebarOpen(open => !open)} aria-expanded={sidebarOpen}>Page navigator</button>
        <span className="textbook-source">Original PDF · {total || '…'} pages</span>
      </div>
      <div className="textbook-layout">
        {sidebarOpen && <ChapterSidebar page={page} total={total} onPage={goTo}/>} 
        <div className="textbook-stage">
          {loading && <div className="textbook-status"><LoaderCircle className="spin"/> Opening the textbook…</div>}
          {error && <div className="textbook-status textbook-error">{error}</div>}
          {!loading && !error && pdf && <HTMLFlipBook
            key={mobile ? 'mobile' : 'desktop'}
            ref={flipBook}
            className="realistic-book"
            style={{}}
            width={bookWidth}
            height={bookWidth * 1.322}
            minWidth={310}
            maxWidth={700}
            minHeight={410}
            maxHeight={926}
            startPage={page - 1}
            size="fixed"
            drawShadow
            flippingTime={650}
            usePortrait={mobile}
            startZIndex={0}
            autoSize={false}
            maxShadowOpacity={.36}
            showCover={false}
            mobileScrollSupport
            clickEventForward
            useMouseEvents
            swipeDistance={24}
            showPageCorners
            disableFlipByClick={false}
            onFlip={(event: any) => {
              setPage(requestedPage.current ?? event.data + 1);
              requestedPage.current = null;
            }}
          >
            {pages.map((pdfPage, index) => <BookPage key={index} pageNumber={index + 1} page={pdfPage} active={Math.abs(index + 1 - page) <= 2} displayWidth={bookWidth} zoom={zoom}/>) }
          </HTMLFlipBook>}
        </div>
      </div>
      {!loading && <BookToolbar page={page} total={total} zoom={zoom} onPrevious={goPrevious} onNext={goNext} onPage={goTo} onZoom={setZoom} onFullscreen={fullscreen}/>} 
    </div>
  </section>;
}
