import { useSyncExternalStore } from 'react';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import { questions, questionFor } from './questions';

type Item = { index: number; recall: boolean; choice: number | null };
export type Mistake = Item & { topic: ExperimentId; choice: number; resolved: boolean };
export type Run = { topic: ExperimentId; items: Item[]; index: number; focused: boolean; submitted: boolean };
type Journal = { run: Run | null; mistakes: Mistake[]; best: Partial<Record<ExperimentId,number>>; saved: boolean };
const key = 'physix.lab.journal.v1';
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
    return { topic, index: solved, focused: false, submitted: false,
      items: questions[topic].map((q,i) => ({index:i, recall:false, choice:i < solved ? q[3] : null})) };
  }
  if (!Array.isArray(items) || !Number.isInteger(index) || index < 0 || index >= items.length ||
    !items.every(i => validItem(topic,i) && typeof i.recall === 'boolean') ||
    new Set(items.map(i => i.index)).size !== items.length) return null;
  return {topic, items, index, focused: !!run.focused, submitted: run.submitted === true && items.every(i => i.choice !== null)};
}

function load(): Journal {
  const blank = { run: null, mistakes: [], best: {}, saved: true };
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null');
    if (!data) return blank;
    // Older journals contain a row for each incorrect click. Keep one per concept.
    const history = new Map<string, Mistake>();
    if (Array.isArray(data.mistakes)) {
      for (const m of data.mistakes) {
        if (m && validTopic(m.topic) && validItem(m.topic,m) && m.choice !== null) {
          history.set(m.topic + '-' + m.index, {...m, recall: !!m.recall, resolved: !!m.resolved});
        }
      }
    }
    const best: Journal['best'] = {};
    for (const id of Object.keys(questions) as ExperimentId[]) {
      const score = data.best?.[id];
      if (Number.isInteger(score) && score > 0 && score <= questions[id].length*10) best[id] = score;
    }
    return { run: restoreRun(data.run), mistakes: [...history.values()], best, saved: true };
  } catch { return { ...blank, saved: false }; }
}

let state = load();
export function pending() {
  return state.run?.submitted ? null : state.run;
}
function save(next: Journal) {
  state = { ...next, saved: true };
  try {
    localStorage.setItem(key, JSON.stringify({ run: state.run, mistakes: state.mistakes, best: state.best }));
  } catch { state = { ...state, saved: false }; }
  for (const update of listeners) update();
}
function subscribe(update: () => void) {
  listeners.add(update);
  return () => { listeners.delete(update); };
}
export function useJournal() {
  return useSyncExternalStore(subscribe, () => state);
}
export function weakTopics(topic: ExperimentId) {
  return state.mistakes.filter(m => m.topic === topic && !m.resolved);
}
export function startLab(topic: ExperimentId) {
  if (pending()) return;
  const weak = weakTopics(topic);
  const items = weak.length
    ? weak.map(({index, recall}) => ({ index, recall: !recall, choice: null }))
    : questions[topic].map((_, index) => ({ index, recall: false, choice: null }));
  save({ ...state, run: {topic, items, index: 0, focused: !!weak.length, submitted: false} });
}
export function leaveLab() {
  if (!pending() && state.run) save({ ...state, run: null });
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
