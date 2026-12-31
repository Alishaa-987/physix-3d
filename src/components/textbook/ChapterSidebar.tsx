import { useEffect, useState } from 'react';
import { BookOpen, ChevronRight } from 'lucide-react';
import { bookChapters as chapters } from '../../fieldbook/bookChapters';

type Props = { page: number; total: number; onPage: (page: number) => void };

export function ChapterSidebar({ page, total, onPage }: Props) {
  const activeChapter = chapters.reduce((active, chapter, index) => chapter.page <= page ? index : active, 0);
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set([activeChapter]));
  useEffect(() => {
    setExpanded(previous => new Set(previous).add(activeChapter));
  }, [activeChapter]);
  return <aside className="textbook-sidebar" aria-label="Textbook navigation">
    <div className="textbook-sidebar-heading"><BookOpen size={18}/><span>Physics · Class 11</span></div>
    <p className="textbook-sidebar-note">Choose a chapter, then open one of its topics to begin reading from the original page.</p>
    <div className="textbook-chapters">
      {chapters.map((chapter, index) => <details key={chapter.number} open={expanded.has(index)}>
        <summary onClick={event => {
          event.preventDefault();
          setExpanded(previous => {
            const next = new Set(previous);
            if (next.has(index)) next.delete(index); else next.add(index);
            return next;
          });
          onPage(chapter.page);
        }}>
          <span className="chapter-number">{chapter.number}</span>
          <span>{chapter.title}</span>
          <small>p. {chapter.page}</small>
        </summary>
        <div className="textbook-subtopics">
          {chapter.topics.map((topic, topicIndex) => <button type="button" key={topic} onClick={() => onPage(chapter.page + topicIndex)}>
            <ChevronRight size={13}/>{topic}
          </button>)}
        </div>
      </details>)}
    </div>
    <div className="textbook-sidebar-current">Reading page <strong>{page}</strong> of {total}</div>
  </aside>;
}
