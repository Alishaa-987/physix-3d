import { createContext } from 'react';

export type Mode = 'explore' | 'inspect' | 'walkthrough' | 'challenge';
export const LabMode = createContext<{
  mode: Mode; setMode: (value: Mode) => void; blocked: boolean;
}>({mode: 'explore', setMode: () => {}, blocked: false});
