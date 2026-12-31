import type { ExperimentId } from '../components/ExperimentSwitcher';
import { environment } from '../config/environment';
import { readStorage, writeStorage } from '../lib/storage/safeStorage';

export type ReflectionRecord = { topic: ExperimentId; text: string; updatedAt: string };
const key = `${environment.storagePrefix}.learning-reflections.v1`;

function records() {
  const value = readStorage<unknown>(key, {});
  if (!value || typeof value !== 'object') return {} as Record<string, ReflectionRecord>;
  return Object.fromEntries(Object.entries(value).filter(([, item]) => {
    return !!item && typeof item === 'object' && typeof (item as ReflectionRecord).text === 'string';
  })) as Record<string, ReflectionRecord>;
}

export function getReflection(topic: ExperimentId) {
  return records()[topic]?.text || '';
}

export function saveReflectionRecord(topic: ExperimentId, text: string) {
  const cleaned = text.trim();
  if (!cleaned) return false;
  const next = records();
  next[topic] = { topic, text: cleaned, updatedAt: new Date().toISOString() };
  return writeStorage(key, next);
}
