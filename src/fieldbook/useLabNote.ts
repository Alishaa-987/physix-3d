import { useState } from 'react';

const notesKey = 'physix.journal';
function restoreNotes(): Record<string,string> {
  try {
    const data = JSON.parse(localStorage.getItem(notesKey) || '{}');
    if (data && typeof data === 'object') {
      return Object.fromEntries(Object.entries(data).filter(([,v]) => typeof v === 'string')) as Record<string,string>;
    }
  } catch { /* The notebook can also run without browser storage. */ }
  return {};
}

export function useLabNote(slug:string) {
  const [pages, savePages] = useState(restoreNotes);
  const [local, setLocal] = useState(true);
  function revise(text:string) {
    const copy = {...pages, [slug]:text};
    savePages(copy);
    try {
      localStorage.setItem(notesKey, JSON.stringify(copy));
      setLocal(true);
    } catch { setLocal(false); }
  }
  return {value:pages[slug] ?? '', revise, local};
}
