import { useState } from 'react';
import { environment } from '../config/environment';
import { readStorage, writeStorage } from '../lib/storage/safeStorage';

const notesKey = `${environment.storagePrefix}.journal-notes.v1`;
function restoreNotes(): Record<string,string> {
  const data = readStorage<unknown>(notesKey, {});
  if (data && typeof data === 'object') {
    return Object.fromEntries(Object.entries(data).filter(([,v]) => typeof v === 'string')) as Record<string,string>;
  }
  return {};
}

export function useLabNote(slug:string) {
  const [pages, savePages] = useState(restoreNotes);
  const [local, setLocal] = useState(true);
  function revise(text:string) {
    const copy = {...pages, [slug]:text};
    savePages(copy);
    setLocal(writeStorage(notesKey, copy));
  }
  return {value:pages[slug] ?? '', revise, local};
}
