import { createContext, useContext } from 'react';
import type { WeddingConfig } from '../config/types';
import type { WeddingRow } from '../lib/api';
import type { MediaAsset, MediaKind } from '../lib/media';
import type { Selection } from '../invitation/context';

export interface PickOptions {
  kind?: MediaKind;
  accept?: 'image' | 'audio' | 'font' | 'any';
  multiple?: boolean;
}

export type SaveStatus = 'saved' | 'saving' | 'dirty' | 'error';

export interface EditorCtxValue {
  wedding: WeddingRow;
  setWedding: (w: WeddingRow) => void;
  config: WeddingConfig;
  update: (mutate: (draft: WeddingConfig) => void, group?: string) => void;
  replaceConfig: (c: WeddingConfig, group?: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  selection: Selection;
  setSelection: (s: Selection) => void;
  pickMedia: (opts: PickOptions) => Promise<MediaAsset[] | null>;
  saveStatus: SaveStatus;
  saveNow: () => Promise<void>;
  toast: (msg: string, kind?: 'ok' | 'error') => void;
}

export const EditorCtx = createContext<EditorCtxValue | null>(null);

export function useEditor() {
  const v = useContext(EditorCtx);
  if (!v) throw new Error('EditorCtx missing');
  return v;
}

// ---------------- Lịch sử hoàn tác ----------------
export interface HistoryState {
  present: WeddingConfig;
  past: WeddingConfig[];
  future: WeddingConfig[];
  lastGroup: string | null;
  lastAt: number;
  version: number; // tăng mỗi lần thay đổi → kích hoạt autosave
}

export type HistoryAction =
  | { type: 'set'; config: WeddingConfig; group?: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'reset'; config: WeddingConfig };

const LIMIT = 100;

export function historyReducer(s: HistoryState, a: HistoryAction): HistoryState {
  switch (a.type) {
    case 'reset':
      return { present: a.config, past: [], future: [], lastGroup: null, lastAt: 0, version: s.version };
    case 'set': {
      const now = Date.now();
      const coalesce = !!a.group && a.group === s.lastGroup && now - s.lastAt < 900;
      return {
        present: a.config,
        past: coalesce ? s.past : [...s.past, s.present].slice(-LIMIT),
        future: [],
        lastGroup: a.group || null,
        lastAt: now,
        version: s.version + 1,
      };
    }
    case 'undo': {
      if (!s.past.length) return s;
      const prev = s.past[s.past.length - 1];
      return { present: prev, past: s.past.slice(0, -1), future: [s.present, ...s.future], lastGroup: null, lastAt: 0, version: s.version + 1 };
    }
    case 'redo': {
      if (!s.future.length) return s;
      const [next, ...rest] = s.future;
      return { present: next, past: [...s.past, s.present], future: rest, lastGroup: null, lastAt: 0, version: s.version + 1 };
    }
  }
}
