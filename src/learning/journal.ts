import { useSyncExternalStore } from 'react';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import { environment } from '../config/environment';
import { readStorage, writeStorage } from '../lib/storage/safeStorage';
import { questions, questionFor } from './questions';

type Item = { index: number; recall: boolean; choice: number | null };
export type Mistake = Item & { topic: ExperimentId; choice: number; resolved: boolean };
export type Run = { topic: ExperimentId; items: Item[]; index: number; focused: boolean; submitted: boolean; reflection: string };
type Journal = { session: ExperimentId | null; run: Run | null; mistakes: Mistake[]; best: Partial<Record<ExperimentId,number>>; saved: boolean };
const key = `${environment.storagePrefix}.lab.journal.v1`;
const listeners = new Set<() => void>();

function validTopic(id: ExperimentId) {
  return Object.prototype.hasOwnProperty.call(questions, id);
}
function validItem(topic: ExperimentId, item: Item) {
  return item && Number.isInteger(item.index) && !!questions[topic][item.index] &&
    (item.choice === null || [0, 1, 2].includes(item.choice));
}

function restoreRun(run: Run & { solved?: number }): Run | null {
  if (!run || !validTopic(run.topic)) return null;
  const { topic, items, index } = run;
  // Upgrade a partly completed quiz from the old, immediate-feedback format.
  if (Number.isInteger(run.solved) && run.solved! >= 0 && run.solved! < questions[topic].length) {
    const solved = run.solved!;
    return { topic, index: solved, focused: false, submitted: false, reflection: '',
      items: questions[topic].map((q,i) => ({index:i, recall:false, choice:i < solved ? q[3] : null})) };
  }
  if (!Array.isArray(items) || items.length !== questions[topic].length || !Number.isInteger(index) || index < 0 || index >= items.length ||
    !items.every(i => validItem(topic,i) && typeof i.recall === 'boolean') ||
    new Set(items.map(i => i.index)).size !== items.length) return null;
  return {topic, items, index, focused: !!run.focused, submitted: run.submitted === true && items.every(i => i.choice !== null),
    reflection: typeof run.reflection === 'string' ? run.reflection : ''};
}

function load(): Journal {
  const blank = { session: null, run: null, mistakes: [], best: {}, saved: true };
  const data = readStorage<unknown>(key, null);
  if (!data || typeof data !== 'object') return blank;
  try {
    const source = data as Record<string, any>;
    // Older journals contain a row for each incorrect click. Keep one per concept.
    const history = new Map<string, Mistake>();
    if (Array.isArray(source.mistakes)) {
      for (const m of source.mistakes) {
        if (m && validTopic(m.topic) && validItem(m.topic,m) && m.choice !== null) {
          history.set(m.topic + '-' + m.index, {...m, recall: !!m.recall, resolved: !!m.resolved});
        }
      }
    }
    const best: Journal['best'] = {};
    for (const id of Object.keys(questions) as ExperimentId[]) {
      const score = source.best?.[id];
      if (Number.isInteger(score) && score > 0 && score <= questions[id].length*10) best[id] = score;
    }
    const restoredRun = restoreRun(source.run);
    const session = validTopic(source.session) ? source.session : restoredRun?.topic ?? null;
    return { session, run: restoredRun, mistakes: [...history.values()], best, saved: true };
  } catch { return { ...blank, saved: false }; }
}

let state = load();
export function pending() {
  if (!state.run) return null;
  return state.run.submitted && state.run.reflection.trim() ? null : state.run;
}
function save(next: Journal) {
  state = { ...next, saved: true };
  if (!writeStorage(key, { session: state.session, run: state.run, mistakes: state.mistakes, best: state.best })) {
    state = { ...state, saved: false };
  }
  for (const update of listeners) update();
}
function subscribe(update: () => void) {
  listeners.add(update);
  return () => { listeners.delete(update); };
}
export function useJournal() {
  return useSyncExternalStore(subscribe, () => state);
}
export function enterLab(topic: ExperimentId) {
  if (pending()) return false;
  save({ ...state, session: topic });
  return true;
}
export function weakTopics(topic: ExperimentId) {
  return state.mistakes.filter(m => m.topic === topic && !m.resolved);
}
export function startLab(topic: ExperimentId) {
  if (pending()) return;
  if (state.session !== topic) save({ ...state, session: topic });
  const weak = weakTopics(topic);
  const weakIndexes = new Set(weak.map(({index}) => index));
  const items = questions[topic]
    .map((_, index) => ({ index, recall: weakIndexes.has(index), choice: null as number | null }))
    .sort((a, b) => Number(weakIndexes.has(b.index)) - Number(weakIndexes.has(a.index)));
  save({ ...state, session: topic, run: {topic, items, index: 0, focused: !!weak.length, submitted: false, reflection: ''} });
}
export function leaveLab() {
  if (!pending() && (state.run || state.session)) save({ ...state, session: null, run: null });
}
export function guess(choice: number) {
  const run = pending();
  if (!run || ![0,1,2].includes(choice)) return;
  const items = run.items.map((item,i) => i === run.index ? {...item,choice} : item);
  save({ ...state, run: { ...run, items } });
}
export function goTo(index: number) {
  const run = pending();
  if (!run || !Number.isInteger(index) || !run.items[index]) return;
  save({ ...state, run: { ...run, index } });
}
export function submit() {
  const run = pending();
  if (!run || run.items.some(item => item.choice === null)) return;
  const {topic} = run;
  const mistakes = [...state.mistakes];
  for (const item of run.items) {
    const existing = mistakes.findIndex(m => m.topic === topic && m.index === item.index);
    if (item.choice === questionFor(topic,item)[3]) {
      if (existing >= 0) mistakes[existing] = { ...mistakes[existing], resolved: true };
    } else {
      const missed = { ...item, topic, choice: item.choice!, resolved: false };
      if (existing < 0) mistakes.push(missed);
      else mistakes[existing] = missed;
    }
  }
  const outstanding = mistakes.filter(m => m.topic === topic && !m.resolved).length;
  const points = (questions[topic].length - outstanding) * 10;
  const best = {...state.best, [topic]: Math.max(state.best[topic] ?? 0, points)};
  save({ ...state, best, mistakes, run: {...run, submitted: true} });
}

export function saveReflection(text: string) {
  const run = state.run;
  if (!run?.submitted || !text.trim()) return false;
  save({ ...state, run: { ...run, reflection: text.trim() } });
  return true;
}
